// A pretend systemd for the practice shell: systemctl and journalctl, just
// enough to start a service, enable it for the next boot and read why it
// failed. No real process runs. A unit is a file on the pretend disk,
// /etc/systemd/system/NAME.service (then /usr/lib/systemd/system/); what the
// "program" does when it starts is a hook the scenario supplies:
//
//   system.services['app.service'] = {
//     start({ shell, fs, unit, env }) {},   // runs as the unit's User=, permissions enforced.
//                                           // Throw an FsError or return { fail: 'text' } to fail.
//     stop({ shell, fs, unit }) {},
//   }
//
// Wording follows systemd 252, the version Amazon Linux 2023 ships: the
// messages were read in its source (systemctl, job.c, execute.c, unit.c), not
// seen on a live server. Lines marked "(practice shell)" are ours. Left out of
// `status`: the "; 5s ago" after the date, and the Tasks, Memory and CGroup lines.
import { FsError, baseOf } from './fs';
import { formatDate, COMMANDS } from './commands';

const UNIT_DIRS = ['/etc/systemd/system', '/usr/lib/systemd/system'];
const SUFFIX = /\.(service|socket|timer|target|mount|path|slice|scope)$/;
const VERBS = 'start, stop, restart, enable, disable, status, is-active, is-enabled, daemon-reload';

const fullName = (name) => (SUFFIX.test(name) ? name : `${name}.service`);

// A program of the system (ExecStart=/bin/bash /opt/app/start.sh): not a file
// on the pretend disk, and there all the same. Returns its name, or null.
const SYSTEM_BIN = /^\/(?:usr\/(?:local\/)?)?s?bin\/([^/]+)$/;
const systemProgram = (path) => {
  const name = path.match(SYSTEM_BIN)?.[1];
  return name && (COMMANDS[name] || name === 'env') ? name : null;
};
const SHELLS = new Set(['bash', 'sh']);

// [Unit] Description=…  [Service] User=…  [Install] WantedBy=…
function parseUnit(text) {
  const def = { description: '', type: 'simple', user: '', group: '', envFiles: [], environment: {}, workingDirectory: '', execStart: '', wantedBy: '' };
  let section = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) { section = head[1]; continue; }
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = `${section}.${line.slice(0, eq).trim()}`;
    const value = line.slice(eq + 1).trim();
    switch (key) {
      case 'Unit.Description': def.description = value; break;
      case 'Service.Type': def.type = value; break;
      case 'Service.User': def.user = value; break;
      case 'Service.Group': def.group = value; break;
      case 'Service.WorkingDirectory': def.workingDirectory = value; break;
      case 'Service.ExecStart': def.execStart = value; break;
      case 'Service.EnvironmentFile': def.envFiles.push({ path: value.replace(/^-/, ''), optional: value.startsWith('-') }); break;
      case 'Service.Environment':
        for (const pair of value.match(/"[^"]*"|\S+/g) || []) {
          const m = pair.replace(/^"|"$/g, '').match(/^([^=]+)=(.*)$/s);
          if (m) def.environment[m[1]] = m[2];
        }
        break;
      case 'Install.WantedBy': def.wantedBy = value.split(/\s+/)[0]; break;
      default:
    }
  }
  return def;
}

// NAME=value lines, as EnvironmentFile= reads them
function parseEnv(text) {
  const env = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return env;
}

export class FakeSystemd {
  constructor(shell, system = {}) {
    this.shell = shell;
    this.services = system?.services || {};
    this.units = {};
    this.log = []; // { verb, unit }: every start, stop, restart, enable, disable, daemon-reload that was carried out
    this.entries = []; // the journal: { unit, line }
    this.nextPid = 1264;
    // The state the scenario starts in. An active unit is really started, so
    // the scenario's hook has run and a unit that can't start shows as failed.
    for (const [name, state] of Object.entries(system?.units || {})) {
      const u = this.load(fullName(name));
      if (!u) continue;
      u.enabled = !!state.enabled;
      if (state.active) this.start(u);
    }
  }

  // ------------------------------------------------------------------
  // For checks
  // ------------------------------------------------------------------

  // { name, file, description, enabled, active: 'active' | 'inactive' | 'failed',
  //   result: null | '203/EXEC' | '217/USER' | '216/GROUP' | '200/CHDIR' | '1/FAILURE' | '126/n/a' | '127/n/a' | 'resources',
  //   mainPid, starts, stale, journal: [lines], type, user, group, execStart } or null
  unit(name) {
    const u = this.load(fullName(name));
    return u ? this.view(u) : null;
  }

  // The server restarts: everything stops, unit files are read again, and the
  // enabled units start
  reboot() {
    for (const u of Object.values(this.units)) {
      if (u.active === 'active') this.services[u.name]?.stop?.({ shell: this.shell, fs: this.shell.fs, unit: this.view(u) });
      Object.assign(u, { active: 'inactive', result: null, mainPid: null });
    }
    this.reload();
    this.log.push({ verb: 'reboot', unit: null });
    for (const u of Object.values(this.units)) if (u.enabled) this.start(u);
  }

  // Takes over another systemd's units, journal and log (shell.clone())
  copyState(other) {
    this.units = structuredClone(other.units);
    this.entries = structuredClone(other.entries);
    this.log = other.log.map((entry) => ({ ...entry }));
    this.nextPid = other.nextPid;
  }

  // ------------------------------------------------------------------
  // Units
  // ------------------------------------------------------------------
  fileOf(name) {
    return UNIT_DIRS.map((dir) => `${dir}/${name}`).find((path) => this.shell.fs.isFile(path)) ?? null;
  }

  // The unit as systemd knows it: read from its file the first time it is
  // asked for, and again only at daemon-reload
  load(name) {
    if (this.units[name]) return this.units[name];
    const file = this.fileOf(name);
    if (!file) return null;
    const text = this.shell.fs.node(file).content;
    this.units[name] = { name, file, def: parseUnit(text), loaded: text, enabled: false, active: 'inactive', result: null, mainPid: null, lastPid: null, starts: 0, since: null, journal: [] };
    return this.units[name];
  }

  stale(u) {
    const node = this.shell.fs.node(u.file);
    return !node || node.content !== u.loaded;
  }

  reload() {
    for (const u of Object.values(this.units)) {
      const file = this.fileOf(u.name);
      if (!file) {
        if (u.active !== 'active') delete this.units[u.name];
        continue;
      }
      u.file = file;
      u.loaded = this.shell.fs.node(file).content;
      u.def = parseUnit(u.loaded);
    }
  }

  view(u) {
    return {
      name: u.name, file: u.file, description: u.def.description, enabled: u.enabled, active: u.active, result: u.result,
      mainPid: u.mainPid, starts: u.starts, stale: this.stale(u), journal: [...u.journal],
      type: u.def.type, user: u.def.user || 'root', group: u.def.group, execStart: u.def.execStart,
    };
  }

  label(u) { return `${u.name} - ${u.def.description || u.name}`; }

  // The program ExecStart names (prefixes such as - and + set aside)
  program(u) { return u.def.execStart.replace(/^[-@:+!]+/, '').split(/\s+/)[0]; }

  say(u, text, tag = 'systemd[1]') {
    const line = `${formatDate(this.shell.now(), '%b %d %T')} ${this.shell.vars.HOSTNAME} ${tag}: ${text}`;
    u.journal.push(line);
    this.entries.push({ unit: u.name, line });
  }

  // Starts a unit that is not running. Returns null when it runs, or
  // { stage: 'resources' | 'exec' | 'run' } for where it failed.
  start(u) {
    const { shell } = this;
    const { fs, accounts } = shell;
    const d = u.def;
    const exe = this.program(u);
    const pid = (this.nextPid += 23);
    u.since = shell.now();
    u.lastPid = pid;
    u.mainPid = null;
    u.result = null;

    // systemd itself reads the EnvironmentFile= files before anything is started
    const env = { ...d.environment };
    for (const f of d.envFiles) {
      if (fs.isFile(f.path)) Object.assign(env, parseEnv(fs.node(f.path).content));
      else if (!f.optional) {
        this.say(u, `${u.name}: Failed to load environment files: No such file or directory`);
        this.say(u, `${u.name}: Failed to run 'start' task: No such file or directory`);
        this.say(u, `${u.name}: Failed with result 'resources'.`);
        this.say(u, `Failed to start ${this.label(u)}.`);
        Object.assign(u, { active: 'failed', result: 'resources', lastPid: null });
        return { stage: 'resources' };
      }
    }

    // The rest happens in the new process, before the program takes over
    const typeExec = d.type === 'exec';
    if (!typeExec) this.say(u, `Started ${this.label(u)}.`);
    const spawnFailed = (step, code, lines) => {
      for (const text of lines) this.say(u, `${u.name}: ${text}`, `systemd[${pid}]`);
      this.say(u, `${u.name}: Failed at step ${step} spawning ${exe}: ${lines.reason}`, `systemd[${pid}]`);
      this.say(u, `${u.name}: Main process exited, code=exited, status=${code}/${step}`);
      this.say(u, `${u.name}: Failed with result 'exit-code'.`);
      if (typeExec) this.say(u, `Failed to start ${this.label(u)}.`);
      Object.assign(u, { active: 'failed', result: `${code}/${step}` });
      return { stage: 'exec' };
    };
    const because = (reason, lines = []) => Object.assign(lines, { reason });

    const user = d.user || 'root';
    const who = accounts.who(user);
    if (!who) return spawnFailed('USER', 217, because('No such process', ['Failed to determine user credentials: No such process']));
    if (d.group) {
      if (!accounts.group(d.group)) return spawnFailed('GROUP', 216, because('No such process', ['Failed to determine group credentials: No such process']));
      who.group = d.group;
      who.groups = [...new Set([d.group, ...who.groups])];
    }
    const cwd = d.workingDirectory.replace(/^-/, '');
    if (cwd && !d.workingDirectory.startsWith('-')) {
      if (!fs.isDir(cwd)) return spawnFailed('CHDIR', 200, because('No such file or directory', ['Changing to the requested working directory failed: No such file or directory']));
      if (!fs.can(cwd, 'x', who)) return spawnFailed('CHDIR', 200, because('Permission denied', ['Changing to the requested working directory failed: Permission denied']));
    }
    const node = fs.node(exe);
    const system = node ? null : systemProgram(exe);
    if (!node && !system) return spawnFailed('EXEC', 203, because('No such file or directory', [`Failed to locate executable ${exe}: No such file or directory`]));
    if (node && (node.type === 'dir' || !fs.can(exe, 'x', who))) return spawnFailed('EXEC', 203, because('Permission denied', [`Failed to locate executable ${exe}: Permission denied`]));
    if (typeExec) this.say(u, `Started ${this.label(u)}.`);

    // The program runs: the scenario says what it does, as the unit's user
    let failure = null;
    let exitCode = '1/FAILURE';
    // ExecStart=/bin/bash /path/script.sh: Bash only has to read the script, so
    // r is enough where running the file itself would take x
    // (bash -c '...' names no file: the words after it are the commands themselves)
    const given = d.execStart.replace(/^[-@:+!]+/, '').split(/\s+/).slice(1);
    const script = system && SHELLS.has(system) && !given.includes('-c') ? given.find((word) => !word.startsWith('-')) : null;
    if (script && !fs.node(script)) { failure = `${exe}: ${script}: No such file or directory`; exitCode = '127/n/a'; }
    else if (script && !fs.can(script, 'r', who)) { failure = `${exe}: ${script}: Permission denied`; exitCode = '126/n/a'; }
    const hook = this.services[u.name]?.start;
    if (hook && failure === null) {
      const enforcing = fs.enforcing;
      fs.enforcing = true;
      try {
        const answer = shell.withIdentity(who, () => hook({ shell, fs, unit: this.view(u), env }));
        if (answer && answer.fail) failure = String(answer.fail);
      } catch (e) {
        if (!(e instanceof FsError)) throw e;
        failure = e.message;
      } finally {
        fs.enforcing = enforcing;
      }
    }
    if (failure !== null) {
      this.say(u, failure, `${baseOf(exe)}[${pid}]`);
      this.say(u, `${u.name}: Main process exited, code=exited, status=${exitCode}`);
      this.say(u, `${u.name}: Failed with result 'exit-code'.`);
      Object.assign(u, { active: 'failed', result: exitCode });
      return { stage: 'run' };
    }
    Object.assign(u, { active: 'active', mainPid: pid, starts: u.starts + 1 });
    return null;
  }

  stop(u) {
    if (u.active !== 'active') return;
    this.say(u, `Stopping ${this.label(u)}...`);
    this.services[u.name]?.stop?.({ shell: this.shell, fs: this.shell.fs, unit: this.view(u) });
    Object.assign(u, { active: 'inactive', mainPid: null, result: null, since: this.shell.now() });
    this.say(u, `${u.name}: Deactivated successfully.`);
    this.say(u, `Stopped ${this.label(u)}.`);
  }

  // ------------------------------------------------------------------
  // systemctl
  // ------------------------------------------------------------------
  run(ctx) {
    const { err, out } = ctx;
    const opts = { now: false, quiet: false };
    const words = [];
    const args = [...ctx.args];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '--now') opts.now = true;
      else if (a === '-q' || a === '--quiet') opts.quiet = true;
      else if (['--no-pager', '-l', '--full', '--no-block', '--system', '--no-ask-password'].includes(a)) continue;
      else if (a === '-n' || a === '--lines') i++;
      else if (/^(-n\d+|--lines=\d+)$/.test(a)) continue;
      else if (a.startsWith('-')) { err(`systemctl: unrecognized option '${a}'\n`); return 1; }
      else words.push(a);
    }
    const [verb, ...given] = words;
    const root = ctx.fs.who.root;
    const sudoHint = () => err(`systemctl: (practice shell) changing a service takes root. Run it with sudo: sudo systemctl ${words.join(' ')}\n`);

    if (verb === undefined) {
      err(`systemctl: (practice shell) say what to do and to which service, e.g. systemctl status NAME. Here: ${VERBS}\n`);
      return 1;
    }
    if (verb === 'daemon-reload') {
      if (!root) { err('Reload daemon failed: Access denied\n'); sudoHint(); return 1; }
      this.reload();
      this.log.push({ verb, unit: null });
      return 0;
    }
    if (!['start', 'stop', 'restart', 'enable', 'disable', 'status', 'is-active', 'is-enabled'].includes(verb)) {
      err(`systemctl: (practice shell) '${verb}' is not part of this practice shell. Here: ${VERBS}\n`);
      return 1;
    }
    if (!given.length) { err('Too few arguments.\n'); return 1; }

    const names = given.map(fullName);
    const warnStale = (u) => {
      if (this.stale(u)) err(`Warning: The unit file, source configuration file or drop-ins of ${u.name} changed on disk. Run 'systemctl daemon-reload' to reload units.\n`);
    };
    // start / restart for one unit; the exit status systemctl would give
    const begin = (u, action) => {
      if (!this.program(u).startsWith('/')) {
        err(`Failed to ${action} ${u.name}: Unit ${u.name} has a bad unit file setting.\nSee system logs and 'systemctl status ${u.name}' for details.\n`);
        err(`systemctl: (practice shell) the [Service] section needs an ExecStart= line with the full path of the program\n`);
        return 1;
      }
      if (action === 'restart') this.stop(u);
      if (u.active === 'active') return 0;
      const failed = this.start(u);
      if (failed?.stage === 'resources') {
        err(`Job for ${u.name} failed because of unavailable resources or another system error.\nSee "systemctl status ${u.name}" and "journalctl -xeu ${u.name}" for details.\n`);
        return 1;
      }
      // Type=exec waits until the program has taken over; Type=simple (the
      // default) reports success as soon as the new process exists
      if (failed?.stage === 'exec' && u.def.type === 'exec') {
        err(`Job for ${u.name} failed because the control process exited with error code.\nSee "systemctl status ${u.name}" and "journalctl -xeu ${u.name}" for details.\n`);
        return 1;
      }
      return 0;
    };

    let status = 0;
    switch (verb) {
      case 'start': case 'stop': case 'restart':
        for (const name of names) {
          const u = this.load(name);
          if (!u) { err(`Failed to ${verb} ${name}: Unit ${name} not found.\n`); status = 5; continue; }
          if (!root) { err(`Failed to ${verb} ${name}: Access denied\nSee system logs and 'systemctl status ${name}' for details.\n`); sudoHint(); status = 4; continue; }
          warnStale(u);
          this.log.push({ verb, unit: name });
          if (verb === 'stop') this.stop(u);
          else status = begin(u, verb) || status;
        }
        return status;

      case 'enable': case 'disable':
        for (const name of names) {
          const u = this.load(name);
          if (!u) { err(`Failed to ${verb} unit: Unit file ${name} does not exist.\n`); status = 1; continue; }
          if (!root) { err(`Failed to ${verb} unit: Access denied\n`); sudoHint(); status = 1; continue; }
          // systemctl(1): enable and disable reload the manager configuration
          // (as daemon-reload does) once they are done, so a unit file that
          // changed on disk is read again here, without a warning
          this.reload();
          this.log.push({ verb, unit: name });
          const link = `/etc/systemd/system/${u.def.wantedBy || 'multi-user.target'}.wants/${name}`;
          if (verb === 'enable') {
            if (!u.def.wantedBy) {
              err('The unit files have no installation config (WantedBy=, RequiredBy=, Also=,\nAlias= settings in the [Install] section, and DefaultInstance= for template\nunits). This means they are not meant to be enabled using systemctl.\n');
              err(`systemctl: (practice shell) ${name} has no [Install] section with WantedBy=, so it will not start at boot\n`);
            }
            else if (!u.enabled) {
              u.enabled = true;
              if (!opts.quiet) err(`Created symlink ${link} → ${u.file}.\n`);
            }
            if (opts.now) { this.log.push({ verb: 'start', unit: name }); status = begin(u, 'start') || status; }
          } else {
            if (u.enabled) {
              u.enabled = false;
              if (!opts.quiet) err(`Removed "${link}".\n`);
            }
            if (opts.now) { this.log.push({ verb: 'stop', unit: name }); this.stop(u); }
          }
        }
        return status;

      case 'status':
        names.forEach((name, i) => {
          const u = this.load(name);
          if (!u) { err(`Unit ${name} could not be found.\n`); status = 4; return; }
          warnStale(u);
          out(`${i ? '\n' : ''}${this.statusText(u)}`);
          if (u.active !== 'active' && status === 0) status = 3;
        });
        return status;

      case 'is-active': {
        const states = names.map((name) => this.load(name)?.active ?? 'inactive');
        if (!opts.quiet) out(states.map((s) => `${s}\n`).join(''));
        return states.includes('active') ? 0 : 3;
      }

      default: { // is-enabled
        let any = false;
        for (const name of names) {
          const u = this.load(name);
          if (!u) { err(`Failed to get unit file state for ${name}: No such file or directory\n`); continue; }
          const state = !u.def.wantedBy ? 'static' : u.enabled ? 'enabled' : 'disabled';
          if (!opts.quiet) out(`${state}\n`);
          if (state !== 'disabled') any = true;
        }
        return any ? 0 : 1;
      }
    }
  }

  statusText(u) {
    const when = u.since ? formatDate(u.since, '%a %Y-%m-%d %T UTC') : '';
    const loaded = `     Loaded: loaded (${u.file}; ${!u.def.wantedBy ? 'static' : `${u.enabled ? 'enabled' : 'disabled'}; preset: disabled`})`;
    const lines = [];
    if (u.active === 'active') {
      lines.push(`● ${this.label(u)}`, loaded, `     Active: active (running) since ${when}`, `   Main PID: ${u.mainPid} (${baseOf(this.program(u))})`);
    } else if (u.active === 'failed') {
      lines.push(`× ${this.label(u)}`, loaded, `     Active: failed (Result: ${u.result === 'resources' ? 'resources' : 'exit-code'}) since ${when}`);
      if (u.result !== 'resources') {
        lines.push(`    Process: ${u.lastPid} ExecStart=${u.def.execStart} (code=exited, status=${u.result})`, `   Main PID: ${u.lastPid} (code=exited, status=${u.result})`);
      }
    } else {
      lines.push(`○ ${this.label(u)}`, loaded, '     Active: inactive (dead)');
    }
    const recent = u.journal.slice(-10);
    if (recent.length) lines.push('', ...recent);
    return `${lines.join('\n')}\n`;
  }

  // ------------------------------------------------------------------
  // journalctl -u NAME
  // ------------------------------------------------------------------
  journalctl(ctx) {
    const args = [...ctx.args];
    let unit = null;
    let count = null;
    let follow = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '--no-pager' || a === '--system') continue;
      if (a.startsWith('--unit')) { unit = a.includes('=') ? a.slice(a.indexOf('=') + 1) : args[++i]; continue; }
      if (a.startsWith('--lines')) { count = Number(a.includes('=') ? a.slice(a.indexOf('=') + 1) : args[++i]); continue; }
      if (a === '--follow') { follow = true; continue; }
      if (a === '--since' || a === '--until') { i++; continue; }
      if (/^--(since|until)=/.test(a)) continue;
      if (!a.startsWith('-') || a.startsWith('--')) { ctx.err(`journalctl: (practice shell) only a service's log is kept here. Use: journalctl -u NAME\n`); return 1; }
      // -xeu NAME, -n 20, -n20
      for (let j = 1; j < a.length; j++) {
        const f = a[j];
        if ('xerbqa'.includes(f)) continue;
        if (f === 'f') { follow = true; continue; }
        if (f === 'u' || f === 'n') {
          const value = a.slice(j + 1) || args[++i];
          if (value === undefined) { ctx.err(`journalctl: option requires an argument -- '${f}'\n`); return 1; }
          if (f === 'u') unit = value;
          else count = Number(value);
          break;
        }
        ctx.err(`journalctl: invalid option -- '${f}'\n`);
        return 1;
      }
    }
    let found = unit === null ? this.entries : this.entries.filter((e) => e.unit === fullName(unit));
    if (count !== null && !Number.isNaN(count)) found = count > 0 ? found.slice(-count) : [];
    ctx.out(found.length ? found.map((e) => `${e.line}\n`).join('') : '-- No entries --\n');
    if (follow) ctx.err('journalctl: (practice shell) -f would keep watching the log here; press Ctrl+C on a real server to stop\n');
    return 0;
  }
}
