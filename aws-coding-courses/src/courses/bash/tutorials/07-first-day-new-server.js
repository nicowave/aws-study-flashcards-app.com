// Tutorial 7: a new server, half set up by hand. Finish the job in the terminal
// (permissions, owners, sed, find, xargs, here-documents, a service), then write
// setup.sh so the next server takes one command, and a second run changes nothing.
import { Shell } from '../../../engine/shell/shell';

// ---------------------------------------------------------------------------
// The practice company's new server on the morning of Monday, November 30, 2026.
// ---------------------------------------------------------------------------
const NOW = '2026-11-30T09:00:00Z';
const APP = 'studyapp';
const APP_DIR = '/opt/studyapp';
const CONF_DIR = '/etc/studyapp';
const CONF = '/etc/studyapp/app.conf';
const SECRET = '/etc/studyapp/app.env';
const LOG_DIR = '/var/log/studyapp';
const UNIT = '/etc/systemd/system/studyapp.service';
const START = '/opt/studyapp/bin/start.sh';
const ROTATE = '/opt/studyapp/bin/rotate logs.sh';

const START_TEXT = `#!/bin/bash
# Serves the folder it is started in, to this server only (127.0.0.1).
# PORT and LOG_DIR come from app.conf, through the service.
exec python3 -m http.server "$PORT" --bind 127.0.0.1 >> "$LOG_DIR/app.log" 2>&1
`;
const ROTATE_TEXT = `#!/bin/bash
# Deletes app logs older than a week.
find "$LOG_DIR" -name "*.log.*" -mtime +7 -delete
`;
const SECRET_TEXT = 'DB_PASSWORD=correct-horse-battery-staple\n';
export const CONF_MESSY = `# Study Cards app settings
PORT=3000
TIMEOUT_MS=30000
#LOG_LEVEL=debug
LOG_DIR=/tmp
`;
export const CONF_SET = `# Study Cards app settings
PORT=8080
TIMEOUT_MS=30000
#LOG_LEVEL=debug
LOG_DIR=/var/log/studyapp
ENV=production
`;

// The unit file of the here-document step, as the learner is asked to write it
// ($APP for the account) and as it ends up on the disk
const UNIT_TEMPLATE = `[Unit]
Description=Study Cards app
After=network.target

[Service]
User=$APP
Group=$APP
EnvironmentFile=/etc/$APP/app.conf
WorkingDirectory=/opt/$APP/public
ExecStart=/opt/$APP/bin/start.sh
Restart=on-failure

[Install]
WantedBy=multi-user.target
`;
export const UNIT_TEXT = UNIT_TEMPLATE.split('$APP').join(APP);

// What the pretend systemd "runs" for studyapp.service. It acts as the unit's
// User=, with permissions enforced, so a log folder the app may not write to,
// or a page it may not read, fails the service the way it would on a server.
// `broken`: a server where the app can't start (for a script's hidden trial).
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const services = ({ broken = false } = {}) => ({
  'studyapp.service': {
    start({ shell, fs, env }) {
      if (broken) return { fail: 'start.sh: port 8080 is already in use' };
      if (!/^\d+$/.test(env.PORT || '')) return { fail: 'start.sh: PORT is not set in the settings file' };
      if (!env.LOG_DIR) return { fail: 'start.sh: LOG_DIR is not set in the settings file' };
      fs.write(`${env.LOG_DIR}/app.log`, `serving on port ${env.PORT}\n`, { append: true });
      // It answers to this server only, under both names the server has for
      // itself, and serves the files of its folder (a page it has not: 404)
      const home = `${APP_DIR}/public`;
      const index = fs.read(`${home}/index.html`);
      const names = fs.can(home, 'r') ? fs.list(home).filter((name) => fs.isFile(`${home}/${name}`)) : [];
      for (const host of LOCAL_HOSTS) {
        const base = `http://${host}:${env.PORT}`;
        shell.web[base] = { body: index };
        for (const name of names) {
          const type = name.endsWith('.json') ? 'application/json' : name.endsWith('.html') ? 'text/html' : 'application/octet-stream';
          shell.web[`${base}/${name}`] = fs.can(`${home}/${name}`, 'r')
            ? { body: fs.read(`${home}/${name}`), headers: { 'content-type': type } }
            : { status: 404, body: 'File not found\n' };
        }
      }
      return undefined;
    },
    stop({ shell }) {
      for (const url of Object.keys(shell.web)) if (LOCAL_HOSTS.some((host) => url.startsWith(`http://${host}:`))) delete shell.web[url];
    },
  },
});

// The server of the terminal steps. Each step starts where the one before ended:
//   messy     as the colleague left it
//   secret    + app.env is 640
//   accounts  + the studyapp group and user, app.env's group, the log folder
//   settings  + app.conf edited
//   tree      + /opt/studyapp belongs to root:studyapp, folders 750, files 640
//   scripts   + the .sh files are 750
//   unit      + the unit file
const STAGES = ['messy', 'secret', 'accounts', 'settings', 'tree', 'scripts', 'unit'];
const world = ({ stage = 'messy', change } = {}) => {
  if (!STAGES.includes(stage)) throw new Error(`Tutorial 7: no stage called "${stage}"`);
  const done = (name) => STAGES.indexOf(stage) >= STAGES.indexOf(name);
  const group = done('tree') ? APP : 'root';
  const file = (content, messy) => ({ content, mode: done('tree') ? 0o640 : messy, owner: 'root', group });
  const script = (content, messy) => ({ content, mode: done('scripts') ? 0o750 : done('tree') ? 0o640 : messy, owner: 'root', group });
  const folder = (messy) => ({ dir: true, mode: done('tree') ? 0o750 : messy, owner: 'root', group });
  const files = {
    [START]: script(START_TEXT, 0o644),
    [ROTATE]: script(ROTATE_TEXT, 0o666),
    [`${APP_DIR}/public/index.html`]: file('<h1>Study Cards</h1>\n', 0o644),
    [`${APP_DIR}/public/cards.json`]: file('[{"front": "chmod 640", "back": "rw- r-- ---"}]\n', 0o666),
    [`${APP_DIR}/release notes.txt`]: file('Release 12: new flashcard decks.\n', 0o644),
    [APP_DIR]: folder(0o777),
    [`${APP_DIR}/bin`]: folder(0o755),
    [`${APP_DIR}/public`]: folder(0o755),
    [CONF]: { content: done('settings') ? CONF_SET : CONF_MESSY, mode: 0o644, owner: 'root', group: 'root' },
    [SECRET]: { content: SECRET_TEXT, mode: done('secret') ? 0o640 : 0o666, owner: 'root', group: done('accounts') ? APP : 'root' },
  };
  if (done('accounts')) files[LOG_DIR] = { dir: true, mode: 0o750, owner: APP, group: APP };
  if (done('unit')) files[UNIT] = { content: UNIT_TEXT, mode: 0o644, owner: 'root', group: 'root' };
  if (change) change(files);
  const system = { services: services() };
  if (done('accounts')) {
    system.groups = [{ name: APP, system: true, members: [] }];
    system.users = [{ name: APP, group: APP, home: APP_DIR, shell: '/sbin/nologin', system: true }];
  }
  return { hostname: 'studyapp-web-1', now: NOW, system, files };
};

// The server of the script steps: new and empty, the way EC2 hands it over
const fresh = ({ files = {}, broken = false } = {}) => ({
  hostname: 'studyapp-web-2', now: NOW, system: { services: services({ broken }) }, files,
});

const runnable = (content) => ({ content, mode: 0o755 });

// ---------------------------------------------------------------------------
// setup.sh, stage by stage. Each step starts from the one before.
// ---------------------------------------------------------------------------
const TOP = `#!/bin/bash
# setup.sh: set up a new server for the Study Cards app. Safe to run again at any time.
# Usage: sudo ./setup.sh
# Written for Amazon Linux (GNU tools and systemd). It is not meant to run on a Mac.
set -euo pipefail

APP=studyapp
APP_DIR=/opt/$APP
CONF_DIR=/etc/$APP
LOG_DIR=/var/log/$APP
`;

const VARS_SETTINGS = `PORT=8080
CONF=$CONF_DIR/app.conf
changed=0   # becomes 1 when this run changes something the running app reads
`;

const VARS_SERVICE = `UNIT=/etc/systemd/system/$APP.service
`;

const ROOT_GUARD_TODO = `
# 0. Root only
# TODO 1: when the script is not run as root, print a message that names sudo to the
#         error stream and exit with code 1, before anything else happens.
#         (id -u prints 0 for root.)
`;

const ROOT_GUARD = `
# 0. Root only
if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script as root: sudo $0" >&2
  exit 1
fi
`;

const ACCOUNTS_TODO = `
# 1. The account the app runs as
# TODO 2: these two lines work once. Run each one only when its account is missing:
#         "getent group NAME" and "id -u NAME" end with exit code 0 when the account is there.
groupadd --system "$APP"
useradd --system --gid "$APP" --home-dir "$APP_DIR" --shell /sbin/nologin "$APP"
`;

const ACCOUNTS = `
# 1. The account the app runs as: a system group and a system user, created only if missing
if ! getent group "$APP" > /dev/null; then
  groupadd --system "$APP"
  echo "created group $APP"
fi
if ! id -u "$APP" > /dev/null 2>&1; then
  useradd --system --gid "$APP" --home-dir "$APP_DIR" --shell /sbin/nologin "$APP"
  echo "created user $APP"
fi
`;

const FOLDERS_TODO = `
# 2. Folders
# TODO 3: mkdir fails when a folder is already there. Make these two lines safe to repeat.
mkdir "$APP_DIR" "$CONF_DIR" "$LOG_DIR"
mkdir "$APP_DIR/bin" "$APP_DIR/public"
`;

const FOLDERS = `
# 2. Folders: -p makes what is missing and is content with what is there
mkdir -p "$APP_DIR/bin" "$APP_DIR/public" "$CONF_DIR" "$LOG_DIR"
`;

const END_ACCOUNTS = `
echo "OK: the account and the folders for $APP are ready"
`;

const SET_CONF_TODO = `
# set_conf NAME VALUE: make the settings file say NAME=VALUE, exactly once
set_conf() {
  local name="$1" value="$2"
  # TODO 1: the line below adds the setting on every run. Handle the three cases instead:
  #         the file has the exact line NAME=VALUE: return, and leave "changed" alone;
  #         the file has a NAME= line with another value: edit that line in place (sed -i);
  #         the file has no NAME= line: add one at the end.
  #         In the last two cases set changed=1 and print "set NAME=VALUE".
  echo "$name=$value" >> "$CONF"
  changed=1
}
`;

const SET_CONF = `
# set_conf NAME VALUE: make the settings file say NAME=VALUE, exactly once
set_conf() {
  local name="$1" value="$2"
  if grep -q -x -F "$name=$value" "$CONF"; then
    return 0                                     # already right: touch nothing
  fi
  if grep -q "^$name=" "$CONF"; then
    sed -i "s|^$name=.*|$name=$value|" "$CONF"   # there, with another value: edit the line
  else
    echo "$name=$value" >> "$CONF"               # not there: add it
  fi
  changed=1
  echo "set $name=$value"
}
`;

const APP_FILES = `
# 3. The app's own files, written only when they are missing
if [ ! -f "$APP_DIR/bin/start.sh" ]; then
  cat > "$APP_DIR/bin/start.sh" <<'EOF'
#!/bin/bash
# Serves the folder it is started in, to this server only (127.0.0.1).
# PORT and LOG_DIR come from app.conf, through the service.
exec python3 -m http.server "$PORT" --bind 127.0.0.1 >> "$LOG_DIR/app.log" 2>&1
EOF
  changed=1
  echo "wrote $APP_DIR/bin/start.sh"
fi
if [ ! -f "$APP_DIR/public/index.html" ]; then
  echo "<h1>Study Cards is running</h1>" > "$APP_DIR/public/index.html"
fi
`;

const SETTINGS = `
# 4. Settings: a file with a first line if there is none, then one setting at a time
if [ ! -f "$CONF" ]; then
  cat > "$CONF" <<EOF
# Settings for $APP. Written by setup.sh: change them there, not here.
EOF
fi
set_conf PORT "$PORT"
set_conf LOG_LEVEL info
set_conf LOG_DIR "$LOG_DIR"
`;

const OWNERS_HEAD = `
# 5. Owners and modes: the app may read its files, and write only in its log folder
chown -R root:"$APP" "$APP_DIR" "$CONF_DIR"
chown "$APP:$APP" "$LOG_DIR"
chmod 750 "$LOG_DIR"
`;

const OWNERS_TODO = `${OWNERS_HEAD}# TODO 2: three find lines, each changing only what is not right yet (! -perm):
#         every folder under $APP_DIR and $CONF_DIR gets mode 750;
#         every file under them gets 640, except the .sh files;
#         every .sh file under $APP_DIR/bin gets 750.
#         File names may have spaces in them, and on a second run the lists are empty.
`;

const OWNERS = `${OWNERS_HEAD}find "$APP_DIR" "$CONF_DIR" -type d ! -perm 750 -exec chmod 750 {} +
find "$APP_DIR" "$CONF_DIR" -type f ! -name '*.sh' ! -perm 640 -print0 | xargs -0 -r chmod 640
find "$APP_DIR/bin" -type f -name '*.sh' ! -perm 750 -print0 | xargs -0 -r chmod 750
`;

const END_SETTINGS = `
echo "OK: files, settings and permissions are in place (changed this run: $changed)"
`;

const UNIT_FN = `
# unit_text: prints the unit file, so it can be compared with the one on the disk
unit_text() {
  cat <<EOF
[Unit]
Description=Study Cards app
After=network.target

[Service]
User=$APP
Group=$APP
EnvironmentFile=$CONF
WorkingDirectory=$APP_DIR/public
ExecStart=$APP_DIR/bin/start.sh
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF
}
`;

const SERVICE_TODO = `
# 6. The service
# TODO 1: these two lines rewrite the unit file on every run. Do it only when the file is
#         missing or its text differs from what unit_text prints, and then also set
#         changed=1 and print "wrote <the file's path>".
unit_text > "$UNIT"
systemctl daemon-reload

# TODO 2: make the service start at every boot (quietly), then: restart it when
#         "changed" is 1, and only start it otherwise.
systemctl restart "$APP"

# 7. Verify
sleep 2
# TODO 3: the line below says OK whatever happened. Ask systemd whether the service is active:
#         if it is, print this line. If not, print a line that starts with FAILED to the
#         error stream and exit with code 1.
echo "OK: $APP is running on port $PORT"
`;

const SERVICE = `
# 6. The service: write the unit file only when it differs, and tell systemd when it changed
if [ ! -f "$UNIT" ] || [ "$(unit_text)" != "$(cat "$UNIT")" ]; then
  unit_text > "$UNIT"
  systemctl daemon-reload
  changed=1
  echo "wrote $UNIT"
fi
systemctl enable --quiet "$APP"
if [ "$changed" -eq 1 ]; then
  systemctl restart "$APP"
else
  systemctl start "$APP"
fi

# 7. Verify: "start" answers as soon as the program was launched, so wait a moment, then ask
sleep 2
if systemctl is-active --quiet "$APP"; then
  echo "OK: $APP is running on port $PORT"
else
  echo "FAILED: $APP is not running. See: systemctl status $APP" >&2
  exit 1
fi
`;

export const ACCOUNTS_STARTER = `${TOP}${ROOT_GUARD_TODO}${ACCOUNTS_TODO}${FOLDERS_TODO}${END_ACCOUNTS}`;
export const ACCOUNTS_SOLUTION = `${TOP}${ROOT_GUARD}${ACCOUNTS}${FOLDERS}${END_ACCOUNTS}`;
const settingsScript = (setConf, owners) => `${TOP}${VARS_SETTINGS}${setConf}${ROOT_GUARD}${ACCOUNTS}${FOLDERS}${APP_FILES}${SETTINGS}${owners}${END_SETTINGS}`;
export const SETTINGS_STARTER = settingsScript(SET_CONF_TODO, OWNERS_TODO);
export const SETTINGS_SOLUTION = settingsScript(SET_CONF, OWNERS);
const serviceScript = (service) => `${TOP}${VARS_SETTINGS}${VARS_SERVICE}${SET_CONF}${UNIT_FN}${ROOT_GUARD}${ACCOUNTS}${FOLDERS}${APP_FILES}${SETTINGS}${OWNERS}${service}`;
export const SERVICE_STARTER = serviceScript(SERVICE_TODO);
export const SETUP_SOLUTION = serviceScript(SERVICE);

// ---------------------------------------------------------------------------
// Helpers for the checks. A check never trusts what happens to be on the
// learner's practice server: it runs the learner's file on fresh servers, twice,
// and on servers in states the learner may not have tried.
// ---------------------------------------------------------------------------
const HOME = '/home/learner';
const fileText = (fs, path) => (fs.isFile(`${HOME}/${path}`) ? fs.read(`${HOME}/${path}`) : '');
// Was the script run (./setup.sh, sudo ./setup.sh, bash setup.sh)? Reading it with cat doesn't count.
const ran = (history, name) => {
  const file = name.replace(/\./g, '\\.');
  const started = new RegExp(`(^|[\\s;&|("'])(\\./|~/|/\\S*/)${file}(?![\\w.-])|\\b(bash|sh|zsh|source)\\s+(-\\S+\\s+)*(\\S*/)?${file}(?![\\w.-])`);
  return history.some((h) => started.test(h.command));
};

// rw-r----- for 0o640
const modeText = (mode) => [0o400, 0o200, 0o100, 0o40, 0o20, 0o10, 0o4, 0o2, 0o1].map((bit, i) => (mode & bit ? 'rwx'[i % 3] : '-')).join('');
const octal = (mode) => (mode & 0o7777).toString(8).padStart(3, '0');
const lineCount = (text, re) => text.split('\n').filter((l) => re.test(l)).length;
const firstLine = (text) => text.trim().split('\n')[0] || '';

// Everything a second run must leave alone: every file and folder (mode, owner,
// group, text), the accounts (they live in /etc/passwd and /etc/group), and the
// service (enabled, running, and the same process as before)
const snapshot = (shell) => {
  const disk = {};
  for (const { path, node } of shell.fs.walk('/')) {
    disk[path] = [node.type, octal(node.mode), node.owner, node.group, node.type === 'file' ? node.content : ''].join('\u0000');
  }
  const unit = shell.systemd.unit(APP);
  return { disk, service: unit ? { enabled: unit.enabled, active: unit.active, pid: unit.mainPid, starts: unit.starts } : null };
};
export const digest = (shell) => JSON.stringify(snapshot(shell));

// In words, the first thing that differs between two snapshots. A restart
// comes first: it is the change that matters most, and the reason a log grew.
const whatChanged = (before, after) => {
  const a = before.service;
  const b = after.service;
  if (a && b && a.active === 'active' && b.active === 'active' && a.pid !== b.pid) return 'the service was restarted';
  const paths = [...new Set([...Object.keys(before.disk), ...Object.keys(after.disk)])].sort();
  for (const path of paths) {
    const was = before.disk[path];
    const is = after.disk[path];
    if (was === is) continue;
    if (was === undefined) return `\`${path}\` appeared`;
    if (is === undefined) return `\`${path}\` is gone`;
    const [, modeA, ownerA, groupA, textA] = was.split('\u0000');
    const [, modeB, ownerB, groupB, textB] = is.split('\u0000');
    if (textA !== textB) return `the text of \`${path}\` changed`;
    if (modeA !== modeB) return `the mode of \`${path}\` went from ${modeA} to ${modeB}`;
    if (ownerA !== ownerB || groupA !== groupB) return `\`${path}\` went from ${ownerA}:${groupA} to ${ownerB}:${groupB}`;
  }
  return JSON.stringify(a) === JSON.stringify(b) ? null : 'the state of the service changed';
};

// Every command a shell starts from here on, with the exit code it ended with.
// A check reads it to see what a run did that its output does not show.
const watch = (shell) => {
  const calls = [];
  const invoke = shell.invoke.bind(shell);
  shell.invoke = (words, io) => {
    const status = invoke(words, io);
    calls.push({ name: words[0], status });
    return status;
  };
  return calls;
};

const trial = (script, { scenario = fresh(), before = [], command = 'sudo ./setup.sh' } = {}) => {
  const shell = new Shell({ ...scenario, files: { ...scenario.files, 'setup.sh': runnable(script) } });
  for (const line of before) shell.run(line);
  const start = snapshot(shell);
  const logged = shell.systemd.log.length;
  const watcher = watch(shell);
  const result = shell.run(command);
  return { shell, start, logged, watcher, calls: [...watcher], status: result.status, stdout: result.stdout, stderr: result.stderr };
};
// One more run on the same server
const again = (t) => {
  const start = snapshot(t.shell);
  const logged = t.shell.systemd.log.length;
  t.watcher.length = 0;
  const result = t.shell.run('sudo ./setup.sh');
  return { shell: t.shell, start, logged, watcher: t.watcher, calls: [...t.watcher], status: result.status, stdout: result.stdout, stderr: result.stderr };
};

// A script Bash can't even read: say so first, with Bash's own message
const unreadable = (t) => {
  const m = t.stderr.match(/^.*(syntax error|unexpected end of input)[^\n]*/m);
  if (!m) return null;
  return /practice shell/.test(m[0]) ? `The practice server can't read the script: ${m[0].trim()}` : `Bash can't read the script yet: ${m[0].trim()}`;
};

// A command the practice server doesn't have. Left alone, the line that uses it
// fails on every run, and the feedback would blame something else.
const notACommand = (t) => {
  // Exit code 127 is Bash's "command not found", also when the message was sent to /dev/null
  const missing = t.stderr.match(/^bash: (\S+): command not found$/m)?.[1] ?? t.calls.find((c) => c.status === 127 && !c.name.includes('/'))?.name;
  if (missing) return `The script uses \`${missing}\`, and this practice server has no such command ("bash: ${missing}: command not found", exit code 127). The line that uses it fails every time, whatever the rest does. Use the commands from the lesson for that line.`;
  const limit = t.stderr.match(/^.*\(practice shell\).*$/m);
  return limit ? `One line of the script asks for something this practice server can't do: "${limit[0].trim()}". Use the form from the lesson for that line.` : null;
};

// The scripts keep `set -e` (the starter's set -euo pipefail): making the
// commands safe to repeat is the task, and switching the alarm off is not
const keepsSetE = (script) => script.split('\n').some((line) => /^\s*set\s+(-[A-Za-z]*e|-o\s+errexit\b|.*\s-o\s+errexit\b)/.test(line));
const SET_E_GONE = 'The line `set -euo pipefail` is gone from the top of the script, or lost its `e`. Put it back: it stops the script at the first command that fails, so a broken run can\'t carry on with a server that is half set up. The task is to make the commands safe to repeat while `set -e` is still watching.';

// A second run that ends with exit code 0 can still have gone wrong on the way:
// a command that failed where the script didn't stop for it (no `set -e`, a
// `|| true`), with or without a message. On a finished server nothing the
// script starts to change the server may fail.
const CHANGERS = new Set(['groupadd', 'useradd', 'usermod', 'mkdir', 'chmod', 'chown', 'chgrp', 'sed', 'xargs', 'tee', 'cp', 'mv', 'rm']);
const noisySecondRun = (second) => {
  const failed = second.calls.find((c) => CHANGERS.has(c.name) && c.status !== 0);
  const said = firstLine(second.stderr);
  if (!failed && !said) return null;
  const hidden = 'An error that the script ignores (with `|| true`, or `2> /dev/null`) is still an error, and the next one it hides may be a real one.';
  if (/groupadd: group .* already exists/.test(second.stderr) || failed?.name === 'groupadd') return `The second run ended with exit code 0, but on the way it ran \`groupadd\` again, and \`groupadd\` failed: the group is already there. ${hidden} Look first: run \`groupadd\` only when \`getent group "$APP"\` says the group is missing.`;
  if (/useradd: user .* already exists/.test(second.stderr) || failed?.name === 'useradd') return `The second run ended with exit code 0, but on the way it ran \`useradd\` again, and \`useradd\` failed: the user is already there. ${hidden} Look first: run \`useradd\` only when \`id -u "$APP"\` says the user is missing.`;
  if (/mkdir: cannot create directory .* File exists/.test(second.stderr) || failed?.name === 'mkdir') return `The second run ended with exit code 0, but on the way \`mkdir\` failed: the folders are already there. ${hidden} \`mkdir -p\` makes what is missing and is content with what exists, so it has nothing to complain about.`;
  if (/chmod: missing operand/.test(second.stderr)) return `The second run ended with exit code 0, but on the way \`chmod\` failed with "missing operand": everything already had the right mode, so \`find\` found nothing, and \`xargs\` started \`chmod\` anyway, with no file. ${hidden} Add \`-r\` to each \`xargs\`: then nothing is started for an empty list.`;
  if (failed) return `The second run ended with exit code 0, but on the way \`${failed.name}\` failed${said ? ` ("${said}")` : ''}. ${hidden} On a server that is already set up, every command the script starts should succeed.${['chmod', 'xargs'].includes(failed.name) ? ' (When `find` finds nothing, `xargs` still starts its command once, with no file: `-r` stops that.)' : ''}`;
  return `The second run ended with exit code 0, but it printed an error on the way: "${said}". On a server that is already set up, the script should have nothing to complain about.`;
};
const ended = (t) => `It ended with exit code ${t.status}${firstLine(t.stderr) ? `, saying: "${firstLine(t.stderr)}"` : ''}.`;

// Without sudo: a clear refusal, and nothing touched
const refusesWithoutRoot = (script) => {
  const plain = trial(script, { command: './setup.sh' });
  if (plain.status === 0) return 'Run without `sudo`, the script ended with exit code 0, as if it had worked. It should refuse: when `id -u` is not 0, print a message to the error stream and `exit 1`.';
  if (whatChanged(plain.start, snapshot(plain.shell)) || /groupadd|useradd|mkdir|chown|chmod|sed|systemctl|Permission denied/.test(plain.stderr)) return 'Run without `sudo`, the script got as far as trying to change the server before it failed. Put the check for root first, before any other command, so the script stops with one clear message.';
  if (!/sudo/i.test(plain.stderr)) return 'Run without `sudo`, the script should say what to do instead: print a message that names `sudo` to the error stream (`>&2`).';
  if (plain.status !== 1) return `Run without \`sudo\`, the script should end with exit code 1. It ended with ${plain.status}.`;
  return null;
};

// The account and the folders of stage 1, on a server after a first run
const accountProblems = (shell) => {
  const group = shell.accounts.group(APP);
  const user = shell.accounts.user(APP);
  if (!group) return 'After a run on a new server there is no group `studyapp`. Keep the `groupadd --system "$APP"` line, inside its `if`.';
  if (!user) return 'After a run on a new server there is no user `studyapp`. Keep the `useradd` line, inside its `if`.';
  if (user.uid >= 1000 || group.gid >= 1000) return 'The account should be a system account: keep `--system` on both `groupadd` and `useradd`.';
  if (user.group !== APP) return 'The user `studyapp` should have the group `studyapp` as its own group: keep `--gid "$APP"`.';
  if (!/nologin$/.test(user.shell)) return 'Nobody should be able to log in as `studyapp`: keep `--shell /sbin/nologin`.';
  const missing = [`${APP_DIR}/bin`, `${APP_DIR}/public`, CONF_DIR, LOG_DIR].find((d) => shell.fs.stat(d)?.type !== 'dir');
  if (missing) return `After a run on a new server the folder \`${missing}\` is missing. The script should create \`$APP_DIR/bin\`, \`$APP_DIR/public\`, \`$CONF_DIR\` and \`$LOG_DIR\`.`;
  return null;
};

// Owners and modes as stage 2 leaves them
const permissionProblems = (shell) => {
  const entries = [...shell.fs.walk(APP_DIR), ...shell.fs.walk(CONF_DIR)];
  const wrongOwner = entries.find(({ node }) => node.owner !== 'root' || node.group !== APP);
  if (wrongOwner) return `\`${wrongOwner.path}\` belongs to ${wrongOwner.node.owner}:${wrongOwner.node.group}. Everything under \`$APP_DIR\` and \`$CONF_DIR\` should belong to root, with the group \`studyapp\`: keep the \`chown -R\` line.`;
  const folder = entries.find(({ node }) => node.type === 'dir' && octal(node.mode) !== '750');
  if (folder) return `The folder \`${folder.path}\` has mode ${octal(folder.node.mode)} (\`${modeText(folder.node.mode)}\`). Every folder under \`$APP_DIR\` and \`$CONF_DIR\` should be 750${(folder.node.mode & 0o110) === 0 ? ': without `x`, nobody but root can go into it' : ''}. That is the first \`find\` line of TODO 2: \`-type d ! -perm 750 -exec chmod 750 {} +\`.`;
  const isScript = (path) => path.startsWith(`${APP_DIR}/bin/`) && path.endsWith('.sh');
  const plain = entries.find(({ path, node }) => node.type === 'file' && !isScript(path) && octal(node.mode) !== '640');
  if (plain) return `The file \`${plain.path}\` has mode ${octal(plain.node.mode)} (\`${modeText(plain.node.mode)}\`). Every file that is not a \`.sh\` file should be 640: \`find "$APP_DIR" "$CONF_DIR" -type f ! -name '*.sh' ! -perm 640 -print0 | xargs -0 -r chmod 640\`.`;
  const sh = entries.find(({ path, node }) => node.type === 'file' && isScript(path) && octal(node.mode) !== '750');
  if (sh) return `\`${sh.path}\` has mode ${octal(sh.node.mode)} (\`${modeText(sh.node.mode)}\`), and the service has to run it. The \`.sh\` files under \`$APP_DIR/bin\` should be 750: \`find "$APP_DIR/bin" -type f -name '*.sh' ! -perm 750 -print0 | xargs -0 -r chmod 750\`.`;
  const log = shell.fs.stat(LOG_DIR);
  if (!log || log.owner !== APP || log.group !== APP || log.mode !== '750') return 'The log folder should belong to `studyapp:studyapp` with mode 750: keep the `chown "$APP:$APP" "$LOG_DIR"` and `chmod 750 "$LOG_DIR"` lines.';
  return null;
};

const confLines = (shell) => (shell.fs.isFile(CONF) ? shell.fs.read(CONF).split('\n').filter(Boolean) : []);
const setting = (lines, name) => lines.filter((l) => l.startsWith(`${name}=`));

const tutorial = {
  slug: 'first-day-new-server',
  number: 7,
  title: 'First day on a new server',
  situation: 'Study Cards is moving its app to a new server. A colleague started setting it up by hand on Friday and left it half done: a password file that every account can read, a folder that anyone can write to, a script that isn\'t allowed to run, settings that still say "debug". You finish the job in the terminal, one fix at a time. Then you write the script that does all of it, so the next server takes one command, and running that command a second time changes nothing.',
  level: 'Advanced',
  hours: 4.5,
  free: false,
  skills: ['file permissions', 'users and groups', 'sudo', 'sed', 'find', 'xargs', 'here-documents', 'systemd services', 'scripts that are safe to run twice'],
  aws: ['Amazon EC2', 'Amazon Linux 2023', 'user data', 'Systems Manager Session Manager', 'IAM instance profiles'],
  overview: 'You\'ll learn to read `ls -l` and set who may read, write and run a file (`chmod`, `chown`), give an app its own account, edit a settings file with `sed`, fix a whole folder tree with `find` and `xargs`, write files from a script with here-documents, and run the app as a service with `systemctl`. Then you build `setup.sh`, a script that looks before it changes anything, so it can be run on a new server, a half-finished one or a finished one, and always ends in the same place. Last, you hand that script to a real Amazon EC2 instance as its user data.',
  steps: [
    {
      id: 'first-look',
      kind: 'read',
      title: 'A server that isn\'t yours yet',
      minutes: 8,
      body: `Until now your scripts ran on a computer that was already set up: your own, or an ops server someone else looked after. Today the server is new, and looking after it is the job.

The server is an Amazon EC2 instance running **Amazon Linux**, AWS's own version of Linux. The app, Study Cards, is a small website that should run on it day and night, as a **service**: a program the server starts by itself and keeps running with nobody logged in.

### Who are you here?

\`\`\`bash
whoami
id
\`\`\`

\`id\` prints your **user** (a name and a number, the *uid*), your **group**, and the other groups you belong to. Every file on the server belongs to one user and one group, and every program runs as some user. That is all "permissions" will turn out to be: comparing who is asking with who owns the thing.

On a real Amazon Linux server the account you log in with is called \`ec2-user\`. In this practice terminal it's called \`learner\`. Everything else is the same.

One account is different from all others: **root**, with uid 0. Root may read, change and delete everything, and the system's own files belong to it. You are not root, and that's on purpose: most mistakes are stopped by a "Permission denied" before they do harm. Try to leave a file where the system keeps its settings:

\`\`\`bash
touch /etc/studyapp/test.txt
\`\`\`

Denied. When a command really needs root, you put **\`sudo\`** in front of it. It runs that one command as root, and the next command is yours again:

\`\`\`bash
sudo touch /etc/studyapp/test.txt
ls -l /etc/studyapp
sudo rm /etc/studyapp/test.txt
\`\`\`

(On a server, \`sudo\` works only for accounts that were allowed to use it. \`ec2-user\` is.)

### Where things live

| Folder | What's in it |
|---|---|
| \`/etc\` | settings, one folder or file per program. Ours: \`/etc/studyapp\` |
| \`/opt\` | software that isn't part of the operating system. Ours: \`/opt/studyapp\` |
| \`/var/log\` | logs (you read \`/var/log/nginx\` in Tutorial 2) |
| \`/home\` | one folder per person. Yours: \`/home/learner\` |

Look at what your colleague left:

\`\`\`bash
ls -l /opt/studyapp /etc/studyapp
cat /etc/studyapp/app.env
\`\`\`

That last one should worry you. \`app.env\` holds the database password, and you just read it without \`sudo\`. So can every other account on this server, and every program that runs on it.

### Why this ends in a script

You'll fix this server by hand, because that's how you learn what each command does. But a setup that lives in someone's memory is a setup nobody can repeat: the next server will be a little different, and so will the one after it.

So the second half of this tutorial is \`setup.sh\`, with one rule: **it must be safe to run twice.** Run it on a new server and it sets everything up. Run it again and it changes nothing. Run it on a server that someone half broke and it repairs what's wrong and leaves the rest alone. A script like that is a tool: you never have to ask "did this already run?" before you use it. (The long word for it is *idempotent*.)

### Two honest notes

- **This tutorial is about the server, not your laptop.** The server runs Linux with the GNU versions of the tools. A Mac has other versions of some of them, and doesn't have \`useradd\` or \`systemctl\` at all. Where a command you also use on a Mac behaves differently there, the step says so.
- **The practice server is a pretend one.** There is no real system behind it: the accounts, the permissions and the service are simulated closely enough to learn on. Where it's simpler than the real thing, the step says that too.

> **For the Developer Associate exam:** Amazon EC2 is on the exam's list of in-scope services, and so is AWS Systems Manager, which you'll use to log in to your server at the end. Know that an instance can be handed a script at launch (its **user data**), and that such a script runs as root.`,
      scenario: () => world(),
    },
    {
      id: 'permissions',
      kind: 'try',
      title: 'Who may do what: reading ls -l, and chmod',
      minutes: 15,
      body: `Ask for the long listing of the password file:

\`\`\`bash
ls -l /etc/studyapp/app.env
\`\`\`

The first ten characters are the file's **mode**: who may do what with it.

\`\`\`text
- rw- rw- rw-   1 root root  ...  /etc/studyapp/app.env
│  │   │   │       │    │
│  │   │   │       │    └─ the file's group
│  │   │   │       └─ the file's owner
│  │   │   └─ what everyone else may do
│  │   └─ what members of the group may do
│  └─ what the owner may do
└─ "-" is a file, "d" is a folder
\`\`\`

(The real line has no spaces inside the mode. The number after it is a count you can ignore.)

Each of the three groups of letters answers the same three questions, in the same order: may they **r**ead, may they **w**rite, may they e**x**ecute? A letter means yes, a dash means no. The server checks them in order: are you the owner? Then the first three letters decide, and the rest is never looked at. If not, are you in the file's group? Then the middle three. Otherwise the last three.

The letters mean different things for a file and for a folder:

| | On a file | On a folder |
|---|---|---|
| \`r\` | read what's in it | list the names in it |
| \`w\` | change what's in it | add, delete and rename what's **in** it |
| \`x\` | run it as a program | go into it, and reach anything inside it |

Two things in that table catch everyone once:

- **A folder without \`x\` is a locked door.** It doesn't matter what the files inside allow: nobody gets to them.
- **Deleting a file is decided by the folder, not by the file.** A file you can't even read can still be deleted by you, if the folder it's in gives you \`w\`.

Now read this one:

\`\`\`bash
ls -ld /opt/studyapp
\`\`\`

(\`-d\` shows the folder itself, not what's in it.) \`drwxrwxrwx\`: every account may add and delete files in the app's folder. Somebody had a permission problem on Friday and "fixed" it by allowing everything.

### Modes as numbers

Nobody says "rw-r-----" out loud. Each letter has a value, **r = 4, w = 2, x = 1**, and you add them up, once for the owner, once for the group, once for everyone else:

| Number | Letters | Read it as |
|---|---|---|
| \`644\` | \`rw-r--r--\` | the owner may change it, everyone may read it. The usual mode of a file |
| \`640\` | \`rw-r-----\` | the owner may change it, the group may read it, others get nothing |
| \`600\` | \`rw-------\` | the owner only |
| \`755\` | \`rwxr-xr-x\` | the usual mode of a folder, and of a program everyone may run |
| \`750\` | \`rwxr-x---\` | the owner everything, the group may enter (or run), others get nothing |
| \`777\` | \`rwxrwxrwx\` | everyone may do everything. Almost never the right answer |

### chmod

\`chmod\` ("change mode") sets a mode. Give it the number:

\`\`\`text
chmod 640 file
\`\`\`

or say what to change, with letters: \`u\` is the owner (the *user*), \`g\` the group, \`o\` the others, and \`+\` adds, \`-\` takes away, \`=\` sets exactly:

\`\`\`text
chmod o-rw file        take read and write away from the others
chmod u=rw,g=r,o= file  exactly rw for the owner, r for the group, nothing for the others
chmod +x file           add x for everyone (you did this to your scripts in Tutorial 1)
\`\`\`

Numbers set the whole mode at once and are what you'll write in scripts. Letters change one thing and leave the rest.

Only the file's owner, or root, may change its mode. \`app.env\` belongs to root, so here \`chmod\` needs \`sudo\`.

> **A password in a file is the old way.** You met the better home for secrets in Tutorial 4: AWS Secrets Manager. But servers with files like this one are everywhere, and the least you can do for such a file is close it.`,
      task: 'Close `/etc/studyapp/app.env`: its owner may read and write it, its group may read it, and everyone else gets nothing. Then show its line with `ls -l`.',
      hint: '`sudo chmod 640 /etc/studyapp/app.env`, then `ls -l /etc/studyapp/app.env`.',
      solution: 'sudo chmod 640 /etc/studyapp/app.env\nls -l /etc/studyapp/app.env',
      scenario: () => world(),
      check: ({ shell, result }) => {
        const st = shell.fs.stat(SECRET);
        if (!st) return 'The file `/etc/studyapp/app.env` is gone. Press "Reset the practice server", and change its mode with `chmod`.';
        if (st.owner !== 'root' || st.group !== 'root') return 'This step changes only the mode (`chmod`). The owner and the group come in the next step: press "Reset the practice server" and try again.';
        const mode = parseInt(st.mode, 8);
        if (st.mode === '666') {
          if (/\bchmod\b/.test(result.command) && /Operation not permitted/.test(result.stderr)) return 'Only a file\'s owner, or root, may change its mode. This file belongs to root: put `sudo` in front.';
          return null;
        }
        if (st.mode !== '640') {
          if (st.mode === '600') return 'Now only root can read it. The app will run under an account of its own and reach this file through the **group**, so the group needs to read: the middle digit should be 4. Set 640.';
          if (mode & 0o004) return `The mode is now ${st.mode} (\`${modeText(mode)}\`): the last three characters still give everyone else \`r\`, so every account can read the password. The last digit should be 0.`;
          if (mode & 0o003) return `The mode is now ${st.mode} (\`${modeText(mode)}\`): everyone else still has something. The last digit should be 0.`;
          if (st.mode === '660') return 'Close, but the group may write too (`rw-rw----`). The app only has to read its password: the middle digit should be 4, not 6. Set 640.';
          return `The mode is now ${st.mode} (\`${modeText(mode)}\`). Wanted: \`rw-\` for the owner, \`r--\` for the group, \`---\` for everyone else, which is 640.`;
        }
        return /-rw-r-----/.test(result.stdout) ? true : 'The mode is right. Now show it: `ls -l /etc/studyapp/app.env`.';
      },
      success: '`-rw-r-----`. Try `cat /etc/studyapp/app.env` now: Permission denied, and `sudo cat` still works. The file\'s group is `root`, though, so that middle `r` helps nobody yet. The app needs an account and a group of its own.',
    },
    {
      id: 'owners',
      kind: 'try',
      title: 'An account for the app: users, groups and chown',
      minutes: 20,
      body: `A program runs as a user, and it can do whatever that user can do. Run the app as root and a bug in the app is a bug with root's powers. Run it as \`ec2-user\` and the app can read your files and use \`sudo\`. So every service gets **an account of its own that can do almost nothing**: read its own files, write its own logs.

Such an account is called a **system account**. It's a user like any other, with three differences: nobody can log in as it (its "shell" is a program called \`/sbin/nologin\` that says no), it has no password, and its number comes from a low range kept for the system.

### Where accounts are written down

Two plain text files: \`/etc/passwd\` for users and \`/etc/group\` for groups, one line each. (The name is historical: no passwords are in \`/etc/passwd\` any more.) Ask for one line with \`getent\`:

\`\`\`bash
getent passwd learner
getent passwd studyapp; echo "exit code: $?"
\`\`\`

The first prints your line: name, uid, gid, home folder, shell, with colons between. The second prints nothing and ends with exit code 2: there is no such user. Remember that exit code. A script can ask "does this account exist?" without reading any text.

\`id NAME\` asks the same about a user, with an error message when there is none.

### Creating a group and a user

\`\`\`text
sudo groupadd --system studyapp
sudo useradd --system --gid studyapp --home-dir /opt/studyapp --shell /sbin/nologin studyapp
\`\`\`

| Piece | Meaning |
|---|---|
| \`groupadd --system studyapp\` | a new group, with a number from the system range |
| \`useradd --system\` | a system account: low number, and no home folder is created for it |
| \`--gid studyapp\` | its group is the one you just made |
| \`--home-dir /opt/studyapp\` | where its files are (written down only: \`useradd\` doesn't create the folder for a system account) |
| \`--shell /sbin/nologin\` | nobody can log in as this account |

### chown: who owns the file

\`chown\` ("change owner") sets a file's owner and group. Only root may give a file to somebody else.

\`\`\`text
sudo chown studyapp file              the owner
sudo chown studyapp:studyapp file     the owner and the group
sudo chown root:studyapp file         owner root, group studyapp
sudo chown :studyapp file             only the group
sudo chown -R root:studyapp folder    the folder and everything in it (-R: recursive)
\`\`\`

Which of those is right for the password file? The app has to **read** it, and should never be able to change it. So the owner stays \`root\`, the group becomes \`studyapp\`, and the mode you set (640) does the rest: root \`rw-\`, the group \`r--\`, everyone else nothing. This pattern, **owner root, group the app, mode 640**, is how a service gets files it can read and can't rewrite.

A log folder is the opposite case: the app has to create files in it, so there the app is the owner.

### Prove it

Don't believe a mode: try it. \`sudo -u NAME command\` runs one command as that account:

\`\`\`text
sudo -u studyapp cat /etc/studyapp/app.env
\`\`\`

### Adding a person to a group

To let a colleague read what the group may read, you add them to it:

\`\`\`text
sudo usermod -aG studyapp maria
\`\`\`

\`-G\` names the group and \`-a\` means *add*. Never leave the \`-a\` out: without it, \`-G\` **replaces** all the other groups the person had. On a real server the new membership counts from the person's next login. (In this practice server it counts at once.)`,
      task: 'Three things. **1.** Create the system group `studyapp` and the system user `studyapp` (its group `studyapp`, its home `/opt/studyapp`, its shell `/sbin/nologin`). **2.** Give `/etc/studyapp/app.env` the group `studyapp`, and leave root as its owner. **3.** Create the folder `/var/log/studyapp`, owned by `studyapp:studyapp`, with mode 750.',
      hint: 'The two commands from the lesson create the group and the user. Then `sudo chown root:studyapp /etc/studyapp/app.env`, `sudo mkdir -p /var/log/studyapp`, `sudo chown studyapp:studyapp /var/log/studyapp` and `sudo chmod 750 /var/log/studyapp`.',
      solution: 'sudo groupadd --system studyapp\nsudo useradd --system --gid studyapp --home-dir /opt/studyapp --shell /sbin/nologin studyapp\nsudo chown root:studyapp /etc/studyapp/app.env\nsudo mkdir -p /var/log/studyapp\nsudo chown studyapp:studyapp /var/log/studyapp\nsudo chmod 750 /var/log/studyapp\nsudo -u studyapp cat /etc/studyapp/app.env',
      scenario: () => world({ stage: 'secret' }),
      check: ({ shell, result }) => {
        const group = shell.accounts.group(APP);
        const user = shell.accounts.user(APP);
        if (!group && !user) {
          if (/\b(groupadd|useradd)\b/.test(result.command) && /Permission denied/.test(result.stderr)) return 'Creating accounts takes root: put `sudo` in front.';
          if (/\buseradd\b/.test(result.command) && /group .* does not exist/.test(result.stderr)) return '`useradd` was told to use the group `studyapp`, and there is no such group yet. Create the group first: `sudo groupadd --system studyapp`.';
          return null;
        }
        if (!user) return /\buseradd\b/.test(result.command) && result.status !== 0 ? `The group is there, but \`useradd\` didn't work: "${firstLine(result.stderr)}". Give it the group with \`--gid studyapp\`.` : null;
        const redo = ' There is no command here to take an account away again: press "Reset the practice server" and create it once more.';
        if (user.uid >= 1000) return `\`studyapp\` was created as an ordinary user (uid ${user.uid}), the kind people log in with. A service gets a system account: \`useradd --system\`.${redo}`;
        if (user.group !== APP) return `The user's group is \`${user.group}\`. It should be the group \`studyapp\`: \`--gid studyapp\`.${redo}`;
        if (!/nologin$/.test(user.shell)) return `The account's shell is \`${user.shell}\`, so someone could log in as the app. Give it \`--shell /sbin/nologin\`.${redo}`;
        if (user.home !== APP_DIR) return `The account's home is \`${user.home}\`. The task asks for \`--home-dir /opt/studyapp\`.${redo}`;
        const secret = shell.fs.stat(SECRET);
        if (!secret) return 'The file `/etc/studyapp/app.env` is gone. Press "Reset the practice server".';
        if (secret.owner === APP) return 'The app now **owns** its password file, and an owner may change the file and its mode. The app only has to read it: owner root, group studyapp. `sudo chown root:studyapp /etc/studyapp/app.env`.';
        if (secret.owner !== 'root') return 'The owner of `app.env` should stay root: `sudo chown root:studyapp /etc/studyapp/app.env`.';
        if (secret.group !== APP) return 'The account is there. Now part 2: give `app.env` the group `studyapp`, so the middle `r--` of its mode is for the app. `sudo chown root:studyapp /etc/studyapp/app.env`.';
        if (secret.mode !== '640') return `The mode of \`app.env\` is ${secret.mode} now. Keep it at 640: \`sudo chmod 640 /etc/studyapp/app.env\`.`;
        const log = shell.fs.stat(LOG_DIR);
        if (!log) return 'Part 3: the folder `/var/log/studyapp` isn\'t there yet. `sudo mkdir -p /var/log/studyapp`.';
        if (log.type !== 'dir') return '`/var/log/studyapp` should be a folder. Remove it and use `sudo mkdir -p /var/log/studyapp`.';
        if (log.owner !== APP || log.group !== APP) return `The log folder belongs to ${log.owner}:${log.group}, so the app can't create its log file in it. \`sudo chown studyapp:studyapp /var/log/studyapp\`.`;
        if (log.mode !== '750') return `The log folder's mode is ${log.mode}. The task asks for 750: the app everything, its group may look, others nothing. \`sudo chmod 750 /var/log/studyapp\`.`;
        if (!shell.can(APP, SECRET, 'r') || !shell.can(APP, LOG_DIR, 'w')) return 'Almost: the account `studyapp` still can\'t read `app.env` or write in its log folder. Check the modes of the folders on the way there with `ls -ld`.';
        return true;
      },
      success: 'The app has an account that can read its password, write its logs, and do nothing else. Check both halves: `sudo -u studyapp cat /etc/studyapp/app.env` works, and `cat /etc/studyapp/app.env` as yourself is still denied.',
    },
    {
      id: 'sed',
      kind: 'try',
      title: 'Change text without opening it: sed',
      minutes: 15,
      body: `The settings file still says what it said on the developer's laptop:

\`\`\`bash
cat /etc/studyapp/app.conf
\`\`\`

On a server there's often no comfortable editor, and in a script there's nobody to use one. The tool for changing text from a command is **\`sed\`**, the *stream editor*: it reads text line by line, does something to each line, and prints the result.

Its most used command is \`s\`, for *substitute*: \`s/old/new/\`.

\`\`\`bash
sed 's/debug/info/' /etc/studyapp/app.conf
\`\`\`

Look at the file again with \`cat\`: nothing changed. \`sed\` printed an edited **copy**. That's what makes it safe to experiment with: until you ask for it (next step), the file is never touched.

### Say exactly which line

The port should be 8080. The obvious command:

\`\`\`bash
sed 's/3000/8080/' /etc/studyapp/app.conf
\`\`\`

Read the output slowly. The port is right, and \`TIMEOUT_MS\` went from \`30000\` to \`80800\`: \`sed\` replaced the first "3000" it found on **every** line, and "30000" starts with one. Nothing warned you.

The "old" part is a pattern, the same kind \`grep\` uses, so you can pin it down:

| In the pattern | Means |
|---|---|
| \`^\` | the start of the line |
| \`$\` | the end of the line |
| \`.\` | any one character |
| \`.*\` | any text, as much as there is |

\`s/^PORT=.*/PORT=8080/\` reads: on a line that **starts** with \`PORT=\`, replace that and everything after it with \`PORT=8080\`. It names the setting, not its old value, so it works whatever the port was before.

### When the text has a slash in it

The log folder should become \`/var/log/studyapp\`, and that value is full of slashes, the character \`s\` uses to separate its parts:

\`\`\`bash
sed 's/^LOG_DIR=.*/LOG_DIR=/var/log/studyapp/' /etc/studyapp/app.conf
\`\`\`

\`sed\` refuses: it took the third slash for the end of the command. The fix is easy, because **the character right after \`s\` is the separator, whatever it is**. Use one that isn't in your text:

\`\`\`bash
sed 's|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|' /etc/studyapp/app.conf
\`\`\`

### Three more you'll meet

\`\`\`bash
sed -n '/PORT/p' /etc/studyapp/app.conf
sed '/^#/d' /etc/studyapp/app.conf
sed -E 's/^#? ?LOG_LEVEL=.*/LOG_LEVEL=info/' /etc/studyapp/app.conf
\`\`\`

- \`-n\` means "print nothing by yourself", and \`/PORT/p\` prints the lines that match: together they work like \`grep\`.
- \`/^#/d\` deletes the lines that start with \`#\`: the file without its comments.
- \`-E\` switches on the fuller pattern language, where \`?\` means "the thing before me is optional". That third command finds the setting whether or not it's commented out, and writes it switched on.`,
      task: 'Print `/etc/studyapp/app.conf` with the port set to `8080`. Every other line must come out as it is in the file, and the file itself must stay unchanged.',
      hint: '`sed \'s/^PORT=.*/PORT=8080/\' /etc/studyapp/app.conf`',
      solution: "sed 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf",
      scenario: () => world({ stage: 'accounts' }),
      check: ({ shell, result }) => {
        if (!shell.fs.isFile(CONF) || shell.fs.read(CONF) !== CONF_MESSY) return 'The file itself was changed, and this step only prints. Press "Reset the practice server" and use `sed` without `-i`.';
        if (!/\bsed\b/.test(result.command)) return null;
        const want = CONF_MESSY.replace('PORT=3000', 'PORT=8080');
        if (result.stdout === want) return true;
        if (result.stdout.includes('TIMEOUT_MS=80800')) return 'Look at `TIMEOUT_MS`: it went from 30000 to 80800. The pattern `3000` matches inside other numbers too. Name the setting instead of its value: `s/^PORT=.*/PORT=8080/`.';
        if (result.stdout === CONF_MESSY) return 'The file was printed unchanged: the pattern matched no line, and `sed` doesn\'t say so. Check the spelling: `s/^PORT=.*/PORT=8080/`.';
        // The lesson asks for the LOG_DIR command that sed refuses, and explains it right after
        if (/unknown option to/.test(result.stderr)) return /PORT/.test(result.command) ? '`sed` took a `/` inside your text for the end of the command, and couldn\'t read what came after it. The port needs no slash: `s/^PORT=.*/PORT=8080/`.' : null;
        if (/unterminated/.test(result.stderr)) return '`sed` couldn\'t read the command: its end is missing. A substitution has three separators: `s/old/new/`.';
        if (lineCount(result.stdout, /^PORT=8080$/) === 1 && result.stdout.split('\n').length < want.split('\n').length) return 'The port is right, but lines are missing. Print the whole file: no `-n`, and no `d`.';
        if (lineCount(result.stdout, /^PORT=8080$/) === 1) return 'The port line is right, but another line changed with it. Every other line should come out as it is in the file.';
        return null;
      },
      success: 'One line changed, the rest untouched, and the file on the disk still says 3000. That was the rehearsal. Next you let `sed` write.',
    },
    {
      id: 'sed-in-place',
      kind: 'try',
      title: 'Edit the file itself: sed -i, and the line that isn\'t there',
      minutes: 15,
      body: `To change the file instead of printing a copy, add **\`-i\`** (for *in place*):

\`\`\`text
sudo sed -i 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf
\`\`\`

It prints nothing. \`sudo\`, because the file is root's. (Try it once without: the error talks about a *temporary file*. \`sed -i\` writes a new file next to the old one and swaps them, so what it needs is permission to write in the **folder**.)

There's no undo. When that matters, give \`-i\` an ending, directly attached, and \`sed\` keeps the old version under that name:

\`\`\`text
sudo sed -i.bak 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf     (the old file is kept as app.conf.bak)
\`\`\`

> **On a Mac, \`-i\` is written differently.** The Mac's \`sed\` always wants an ending after \`-i\`, so "no backup" is written with an empty one, as a word of its own: \`sed -i '' 's/old/new/' file\`. Type that on a Linux server and \`sed\` takes \`''\` for the command and your command for a file name. Type the Linux form on a Mac and you get an error too. The attached form, \`sed -i.bak\`, is the one spelling both understand. This server runs Linux (GNU \`sed\`), and so will your script, so this tutorial writes plain \`-i\`.

### sed never tells you whether it found anything

The app also needs a line \`ENV=production\`, and there's no \`ENV\` line in the file. Watch what \`sed\` does about that:

\`\`\`bash
sudo sed -i 's/^ENV=.*/ENV=production/' /etc/studyapp/app.conf; echo "exit code: $?"
grep ENV /etc/studyapp/app.conf
\`\`\`

Exit code 0, no message, and no \`ENV\` line. For \`sed\`, "replace every match" was done perfectly: there were none. **A substitution can't add a line that isn't there**, and it won't tell you it did nothing.

So "make sure the file says X" is always two cases: the line is there (edit it), or it isn't (add it).

### Adding a line, as root

To add a line you'd reach for \`>>\`. With \`sudo\` in front that fails, for a reason worth understanding once:

\`\`\`bash
sudo echo "TEST=1" >> /etc/studyapp/app.conf
\`\`\`

Permission denied, even with \`sudo\`. The \`>>\` isn't part of the command: your own shell opens the file **before** it starts \`sudo\`, and your shell is still you. \`sudo\` only ever covered \`echo\`.

The way round is a program that opens the file itself, started as root: **\`tee\`**. It copies what it reads to a file and to the screen, and \`-a\` (for *append*) makes it add to the end. Don't forget the \`-a\`: without it, \`tee\` **replaces** the whole file with what it was given, the way \`>\` does.

\`\`\`text
echo "ENV=production" | sudo tee -a /etc/studyapp/app.conf > /dev/null
\`\`\`

(\`> /dev/null\` throws away the copy for the screen. That redirect is yours too, and \`/dev/null\` is open to everyone.)

### And now run it twice

Run a line like that again and the file has two \`ENV\` lines. Here that's untidy. In other files it's worse: a second entry that overrides the first, a job scheduled twice. This is the simplest example of a command that is **not safe to repeat**.

The cure is the habit this whole tutorial is about: **look first, and act only if it's needed.**

\`\`\`text
grep -q '^ENV=' /etc/studyapp/app.conf || echo "ENV=production" | sudo tee -a /etc/studyapp/app.conf > /dev/null
\`\`\`

\`grep -q\` prints nothing: it only answers through its exit code, 0 for "found". With \`||\` (Tutorial 5), the part after it runs only when \`grep\` found nothing. Run that line ten times and the file has one \`ENV\` line.`,
      task: 'Make three changes to `/etc/studyapp/app.conf` itself: the port becomes `8080`, `LOG_DIR` becomes `/var/log/studyapp`, and there is a line `ENV=production`, **exactly once** (run your line for it twice to be sure). Then show the file.',
      hint: '`sudo sed -i \'s/^PORT=.*/PORT=8080/\' /etc/studyapp/app.conf`, then `sudo sed -i \'s|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|\' /etc/studyapp/app.conf`, then the `grep -q ... ||` line from the lesson, then `cat /etc/studyapp/app.conf`.',
      solution: "sudo sed -i 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf\nsudo sed -i 's|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|' /etc/studyapp/app.conf\ngrep -q '^ENV=' /etc/studyapp/app.conf || echo \"ENV=production\" | sudo tee -a /etc/studyapp/app.conf > /dev/null\ngrep -q '^ENV=' /etc/studyapp/app.conf || echo \"ENV=production\" | sudo tee -a /etc/studyapp/app.conf > /dev/null\ncat /etc/studyapp/app.conf",
      scenario: () => world({ stage: 'accounts' }),
      check: ({ shell, result }) => {
        if (!shell.fs.isFile(CONF)) return 'The file `/etc/studyapp/app.conf` is gone. Press "Reset the practice server".';
        const text = shell.fs.read(CONF);
        if (text === CONF_MESSY) {
          if (/\bsed\b.*\s-i/.test(result.command) && /temporary file/.test(result.stderr)) return '`sed -i` writes a new file into `/etc/studyapp`, and that folder is root\'s: put `sudo` in front.';
          if (/\bsed\b.*\s-i/.test(result.command) && /unknown option to/.test(result.stderr)) return '`sed` took a slash in your text for the end of the command. Use another separator: `s|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|`.';
          if (/\bsed\b.*\s-i/.test(result.command) && /PORT|LOG_DIR/.test(result.command) && result.status === 0) return 'The file is unchanged: the pattern matched no line, and `sed` ended with exit code 0 as if all were well. Check the spelling of the pattern.';
          return null;
        }
        const lines = text.split('\n').filter(Boolean);
        // Lines that are gone (not changed): the file was written anew, by tee without -a or by >
        const kept = ['# Study Cards app settings', '#LOG_LEVEL=debug'].filter((l) => lines.includes(l)).length + ['PORT', 'TIMEOUT_MS', 'LOG_DIR'].filter((name) => setting(lines, name).length).length;
        if (kept <= 2) return `The file has lost most of its lines: it now has ${lines.length === 1 ? 'one line' : `${lines.length} lines`}. That is what \`tee\` without \`-a\` does (and \`>\`): it replaces the whole file with what it was given. Your \`sed\` commands were not the cause. Press "Reset the practice server", and add the line with \`tee -a\`.`;
        if (!lines.includes('TIMEOUT_MS=30000')) return 'The line `TIMEOUT_MS=30000` was changed, and nobody asked for that: a pattern without `^` and the setting\'s name matches too much. Press "Reset the practice server" and use `s/^PORT=.*/PORT=8080/`.';
        if (!lines.includes('# Study Cards app settings') || !lines.includes('#LOG_LEVEL=debug')) return 'A line that should have stayed as it was is gone or changed (the comment at the top, or `#LOG_LEVEL=debug`). Press "Reset the practice server" and change only the three settings.';
        const test = setting(lines, 'TEST');
        if (test.length) return 'There is a `TEST=1` line in the file, from trying out the lesson. Take it out: `sudo sed -i \'/^TEST=/d\' /etc/studyapp/app.conf`.';
        const port = setting(lines, 'PORT');
        if (port.length !== 1 || port[0] !== 'PORT=8080') return port.length > 1 ? 'There is more than one `PORT=` line now. Press "Reset the practice server" and edit the line in place with `sed -i`, without adding one.' : `The port line says \`${port[0] || 'nothing'}\`. Set it with \`sudo sed -i 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf\`.`;
        const dir = setting(lines, 'LOG_DIR');
        if (dir.length !== 1 || dir[0] !== 'LOG_DIR=/var/log/studyapp') return dir.length > 1 ? 'There is more than one `LOG_DIR=` line now. Press "Reset the practice server" and edit the line in place with `sed -i`.' : `The port is done. Now the log folder: the line says \`${dir[0] || 'nothing'}\`, and it should say \`LOG_DIR=/var/log/studyapp\`. The value has slashes in it, so use another separator: \`s|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|\`.`;
        const env = setting(lines, 'ENV');
        if (!env.length) return 'Two done. Now the line `ENV=production`: `sed` can\'t add a line that isn\'t there. Add it with `echo "ENV=production" | sudo tee -a /etc/studyapp/app.conf > /dev/null`, behind a `grep -q \'^ENV=\' ... ||`.';
        if (env.length > 1) return `There are ${env.length} \`ENV=\` lines: the line that adds it ran more than once without looking first. Delete the last line with \`sudo sed -i '$d' /etc/studyapp/app.conf\`, then use the form that checks: \`grep -q '^ENV=' /etc/studyapp/app.conf || echo ...\`.`;
        if (env[0] !== 'ENV=production') return `The line says \`${env[0]}\`. It should say \`ENV=production\`: \`sudo sed -i 's/^ENV=.*/ENV=production/' /etc/studyapp/app.conf\` (now that the line exists, \`sed\` can edit it).`;
        if (lines.length !== CONF_SET.split('\n').filter(Boolean).length) return 'The three settings are right, but the file has a line that wasn\'t asked for. Compare it with the original: six lines are wanted, the five from before and `ENV=production`.';
        const st = shell.fs.stat(CONF);
        if (st.owner !== 'root' || st.mode !== '644') return 'The settings are right, but the file\'s owner or mode changed on the way. Press "Reset the practice server" and use `sudo sed -i` and `sudo tee -a`, which leave both alone.';
        return /ENV=production/.test(result.stdout) && /PORT=8080/.test(result.stdout) ? true : 'All three are in the file. Now show it: `cat /etc/studyapp/app.conf`.';
      },
      success: 'Port 8080, logs in `/var/log/studyapp`, production, each said once. You just did by hand what `setup.sh` will do with a small function: look whether the line is right, edit it if it isn\'t, add it if it\'s missing.',
    },
    {
      id: 'find',
      kind: 'try',
      title: 'The whole folder tree: find',
      minutes: 15,
      body: `One file is fixed. \`/opt/studyapp\` has two folders and five files in it, a real app has thousands, and you can't \`chmod\` them one by one. **\`find\`** walks through a folder and everything below it, and prints each path that passes your tests:

\`\`\`bash
find /opt/studyapp
find /opt/studyapp -type f
find /opt/studyapp -type d
find /opt/studyapp -name '*.sh'
\`\`\`

| Test | Passes when |
|---|---|
| \`-type f\` | it's a file |
| \`-type d\` | it's a folder (a *directory*) |
| \`-name '*.sh'\` | its name matches. Keep the quotes: without them your shell tries to fill in the \`*\` before \`find\` ever sees it |
| \`-perm 666\` | its mode is exactly 666 |
| \`-user root\` | it belongs to root |
| \`! -perm 640\` | \`!\` turns a test round: its mode is **not** 640 |

Several tests in a row must all pass. So this is the question you actually have, "which files here can anyone rewrite?":

\`\`\`bash
find /opt/studyapp -type f -perm 666
\`\`\`

### From finding to doing: -exec

\`-exec\` hands what was found to a command:

\`\`\`text
find /opt/studyapp -type f -exec chmod 640 {} +
\`\`\`

\`{}\` is where the found paths go, and the \`+\` at the end means "all of them in one go": \`chmod\` is started once, with every path as an argument. (Written with \`\\;\` instead of \`+\`, the command is started once per file. Slower, and now and then what you need.)

### Owners first, with -R

For the owner, one command does the whole tree, because every entry gets the same answer:

\`\`\`text
sudo chown -R root:studyapp /opt/studyapp
\`\`\`

### Why not chmod -R for the modes?

Because files and folders need **different** modes, and \`-R\` gives everything the same one. \`chmod -R 640 /opt/studyapp\` looks reasonable and locks the app out of its own home: a folder with mode 640 has no \`x\`, and a folder without \`x\` can't be entered. \`chmod -R 750\` is wrong the other way round: every file becomes a program that may be run.

So: folders 750, files 640, each with its own \`find\`.

Changing modes of root's files takes root. One \`sudo\` in front of \`find\` covers the commands that \`find\` starts through \`-exec\`.`,
      task: 'Three commands. Give `/opt/studyapp` and everything in it the owner `root` and the group `studyapp`. Then, with `find`, give every **folder** there (including `/opt/studyapp` itself) the mode 750, and every **file** the mode 640.',
      hint: '`sudo chown -R root:studyapp /opt/studyapp`, then `sudo find /opt/studyapp -type d -exec chmod 750 {} +` and `sudo find /opt/studyapp -type f -exec chmod 640 {} +`.',
      solution: 'sudo chown -R root:studyapp /opt/studyapp\nsudo find /opt/studyapp -type d -exec chmod 750 {} +\nsudo find /opt/studyapp -type f -exec chmod 640 {} +',
      scenario: () => world({ stage: 'settings' }),
      check: ({ shell, history, result }) => {
        const entries = shell.fs.walk(APP_DIR);
        const names = entries.map((e) => e.path);
        const wanted = [APP_DIR, `${APP_DIR}/bin`, START, ROTATE, `${APP_DIR}/public`, `${APP_DIR}/public/index.html`, `${APP_DIR}/public/cards.json`, `${APP_DIR}/release notes.txt`];
        const lost = wanted.find((p) => !names.includes(p));
        if (lost) return `\`${lost}\` is gone. Press "Reset the practice server": this step changes owners and modes, and deletes nothing.`;
        const start = world({ stage: 'settings' }).files;
        const untouched = wanted.every((p) => {
          const st = shell.fs.stat(p);
          return st.owner === 'root' && st.group === 'root' && parseInt(st.mode, 8) === start[p].mode;
        });
        if (untouched) {
          if (/\b(chown|chmod|find)\b/.test(result.command) && /Operation not permitted|Permission denied/.test(result.stderr)) return 'These are root\'s files: put `sudo` in front of the command.';
          return null;
        }
        const folders = entries.filter((e) => e.node.type === 'dir');
        const files = entries.filter((e) => e.node.type === 'file');
        const locked = folders.find((e) => (e.node.mode & 0o100) === 0);
        if (locked) return `The folder \`${locked.path}\` has mode ${octal(locked.node.mode)} (\`${modeText(locked.node.mode)}\`): no \`x\`, so nobody but root can go into it, whatever the files inside allow. That's what \`chmod -R\` with a file's mode does. Repair it with the folders' own command: \`sudo find /opt/studyapp -type d -exec chmod 750 {} +\`.`;
        const owner = entries.find((e) => e.node.owner !== 'root' || e.node.group !== APP);
        if (owner) return owner.node.owner !== 'root' ? `\`${owner.path}\` now belongs to the user \`${owner.node.owner}\`. The app should be able to read its files, not to change them: owner root, group studyapp. \`sudo chown -R root:studyapp /opt/studyapp\`.` : `\`${owner.path}\` still has the group \`${owner.node.group}\`. Give the whole tree to root:studyapp in one command: \`sudo chown -R root:studyapp /opt/studyapp\`.`;
        const folder = folders.find((e) => octal(e.node.mode) !== '750');
        if (folder) return `The folder \`${folder.path}\` has mode ${octal(folder.node.mode)}. Every folder should be 750, \`/opt/studyapp\` itself included: \`sudo find /opt/studyapp -type d -exec chmod 750 {} +\`.`;
        const file = files.find((e) => octal(e.node.mode) !== '640');
        if (file) return `The file \`${file.path}\` has mode ${octal(file.node.mode)}${(file.node.mode & 0o111) ? ' (it may be run as a program)' : ''}. Every file should be 640: \`sudo find /opt/studyapp -type f -exec chmod 640 {} +\`.`;
        return history.some((h) => /\bfind\b/.test(h.command)) ? true : 'Every owner and mode is right. Do the modes with `find` this time (press "Reset the practice server" first): the next app has ten thousand files.';
      },
      success: 'Eight entries, three commands. Try `ls /opt/studyapp` as yourself: denied, because you are "everyone else" here. `sudo -u studyapp ls /opt/studyapp/public` works: the app can read its files and can\'t change one of them. One thing is now too strict, though: `start.sh` is 640 like every other file, and a file without `x` can\'t be run.',
    },
    {
      id: 'xargs',
      kind: 'try',
      title: 'From a list to a command: xargs',
      minutes: 12,
      body: `Since Tutorial 1 you've sent text from one command to the next with a pipe. But some commands don't read text from a pipe at all: \`chmod\`, \`chown\`, \`rm\` and \`mkdir\` want their file names as **arguments**, after the command's name.

**\`xargs\`** is the adapter. It reads text, cuts it into pieces, and starts a command with those pieces as arguments:

\`\`\`bash
echo "one two three" | xargs echo "got:"
echo "one two three" | xargs -n 1 echo "got:"
\`\`\`

The first starts \`echo\` once with three arguments. With \`-n 1\`, each piece gets a command of its own.

So \`find ... | xargs chmod ...\` does what \`-exec ... +\` did in the last step. Try it for looking, on the scripts. (Both sides of the pipe need \`sudo\` now: each side is a command of its own, and you locked yourself out of this folder in the last step.)

\`\`\`bash
sudo find /opt/studyapp -name '*.sh' | sudo xargs ls -l
\`\`\`

Two errors, about files called \`rotate\` and \`logs.sh\`. There are no such files. There is one, called \`rotate logs.sh\`, with a space in its name, and \`xargs\` **cuts at spaces**. Had the command been \`rm\`, and had there been a file called \`logs.sh\` in the folder you were standing in, it would be gone now.

### Names that survive: -print0 and -0

A file name can contain almost anything: spaces, quotes, even line breaks. What \`find\` prints is a path, and one character can never be in a path: the *NUL* character, a byte with the value zero. So the two tools agree to use that as the separator:

\`\`\`bash
sudo find /opt/studyapp -name '*.sh' -print0 | sudo xargs -0 ls -l
\`\`\`

\`-print0\` makes \`find\` end each path with NUL instead of a line break, and \`-0\` makes \`xargs\` cut there and nowhere else. **Whenever \`find\` feeds \`xargs\`, write this pair.**

### The empty list

What if \`find\` finds nothing?

\`\`\`bash
sudo find /opt/studyapp -name '*.bak' -print0 | sudo xargs -0 chmod 600; echo "exit code: $?"
\`\`\`

On Linux, \`xargs\` starts the command anyway, once, with no file names: \`chmod\` complains about a missing operand and the pipeline fails with exit code 123. In a script with \`set -e\`, that's the end of the script, on the day there's nothing to do. **\`-r\`** ("don't run if empty") is the cure:

\`\`\`bash
sudo find /opt/studyapp -name '*.bak' -print0 | sudo xargs -0 -r chmod 600; echo "exit code: $?"
\`\`\`

(The \`xargs\` on a Mac behaves the other way: it doesn't start the command for an empty list. Your script runs on the server, so it writes \`-r\`.)

Keep this one in mind. A setup script that fixes "every file with the wrong mode" finds a list on its first run, and an **empty** list on its second.

### -exec or xargs?

For "do this to every file \`find\` found", \`-exec ... {} +\` is the simpler tool: no pipe, and spaces are never a problem. \`xargs\` earns its place when the list comes from somewhere else (a file of names, the output of \`grep -l\`), or when you want its options, such as \`-n\`. You'll meet both in other people's scripts.`,
      task: 'Make every `.sh` file under `/opt/studyapp` runnable by its owner and its group: mode 750. Use `find` with `-print0`, piped into `xargs -0`.',
      hint: '`sudo find /opt/studyapp -type f -name \'*.sh\' -print0 | sudo xargs -0 chmod 750`',
      solution: "sudo find /opt/studyapp -type f -name '*.sh' -print0 | sudo xargs -0 chmod 750",
      scenario: () => world({ stage: 'tree' }),
      check: ({ shell, history, result }) => {
        const entries = shell.fs.walk(APP_DIR);
        const mode = (path) => shell.fs.stat(path)?.mode;
        if (!mode(START) || !mode(ROTATE)) return 'One of the two scripts is gone. Press "Reset the practice server": this step only changes modes.';
        const others = entries.filter((e) => e.path !== START && e.path !== ROTATE);
        const other = others.find((e) => octal(e.node.mode) !== (e.node.type === 'dir' ? '750' : '640'));
        if (other) return `The mode of \`${other.path}\` changed to ${octal(other.node.mode)}, and it isn't a \`.sh\` file. Press "Reset the practice server" and let \`find\` choose with \`-type f -name '*.sh'\`.`;
        if (mode(START) === '640' && mode(ROTATE) === '640') {
          if (/\bxargs\b/.test(result.command) && /Permission denied|Operation not permitted/.test(result.stderr)) return 'Each side of the pipe is its own command, and each needs root here: `sudo find ... | sudo xargs ...`.';
          return null;
        }
        if (mode(START) === '750' && mode(ROTATE) !== '750') return '`start.sh` is 750, and `rotate logs.sh` was left out: its name has a space in it, so `xargs` cut it in two and `chmod` looked for files called `rotate` and `logs.sh`. Add `-print0` to `find` and `-0` to `xargs`.';
        if (mode(START) !== '750' || mode(ROTATE) !== '750') return `The scripts have the modes ${mode(START)} and ${mode(ROTATE)}. Both should be 750: owner and group may run them, everyone else nothing.`;
        return history.some((h) => /\bxargs\b/.test(h.command) && /\s(-\w*0|--null)\b/.test(h.command) && /-print0/.test(h.command)) ? true : 'Both scripts are 750. Do it with the pair this step is about (press "Reset the practice server" first): `find ... -print0 | xargs -0 ...`.';
      },
      success: 'Both scripts, the one with the space included. Check: `sudo ls -l /opt/studyapp/bin`. Files 640, scripts and folders 750, everything root:studyapp. The app\'s home is the way it should be, and you can say how it got there in four commands.',
    },
    {
      id: 'here-doc',
      kind: 'try',
      title: 'Whole files from a script: here-documents',
      minutes: 15,
      body: `A setup script has to **write files**: a settings file, a small start script, the file that describes the service. With \`echo ... >> file\`, one line at a time, a ten-line file is ten commands nobody can read.

A **here-document** hands a block of lines to a command, right there in the script:

\`\`\`bash
cat <<EOF
Server: $HOSTNAME
Date:   $(date +%F)
EOF
\`\`\`

\`<<EOF\` means: "your input is the lines that follow, up to a line that says only \`EOF\`". The word is your choice (\`EOF\`, for *end of file*, is the habit). The closing line must be that word **alone**, at the very start of the line, with nothing before or after it.

In this terminal, the prompt turns into \`>\` after the first line and stays that way until you type the closing line.

### Filled in, or as written

Look at what \`cat\` printed: the server's name and today's date. Bash **fills in** \`$variables\` and \`$( )\` inside a here-document, the way it does inside double quotes. That's what you want for a settings file that carries this server's values.

Sometimes it's exactly what you don't want. The file you're writing may be a script itself, and its \`$PORT\` has to arrive in the file exactly as \`"$PORT"\`, to be filled in later, when *that* script runs. Put the word in single quotes and Bash leaves the lines alone:

\`\`\`bash
cat <<'EOF'
exec python3 -m http.server "$PORT"
EOF
\`\`\`

| You write | Inside the lines |
|---|---|
| \`<<EOF\` | \`$name\` and \`$( )\` are filled in |
| \`<<'EOF'\` | nothing is touched: every character arrives as written |
| \`<<-EOF\` | filled in, and **tabs** at the start of each line are removed, so the block can be indented inside an \`if\`. Spaces are not removed, and many editors type spaces when you press Tab, so this tutorial's scripts leave the lines at the left edge instead |

### Into a file, as root

To write the block to a file, send \`cat\`'s output there: \`cat > file <<EOF\`. For a file in \`/etc\` you'd add \`sudo\`, and meet the problem from the \`sed -i\` step again: in \`sudo cat > /etc/file\`, the \`>\` is done by your own shell, not by root. The answer is the same as then, \`tee\`:

\`\`\`text
sudo tee /etc/some/file > /dev/null <<EOF
the lines
EOF
\`\`\`

\`tee\` runs as root and opens the file itself. The here-document is its input, and \`> /dev/null\` drops the copy it would print. There's no \`-a\` this time: the file should hold these lines and nothing else, so \`tee\` replaces whatever was there, and running the command again gives the same file.

(Inside \`setup.sh\` none of this is needed: the whole script runs as root, so a plain \`cat > file <<EOF\` works there.)

### The file to write

The server starts and watches services with a program called **systemd**, and systemd learns about a service from a small text file, its **unit file**. The next step is about what the lines mean. This step is about getting them onto the disk. Here is the unit file for the app, with \`$APP\` wherever the account's name belongs:

\`\`\`text
${UNIT_TEMPLATE}\`\`\``,
      task: 'Set `APP=studyapp`. Then, with one here-document, write the unit file from the lesson to `/etc/systemd/system/$APP.service`, so that Bash fills in `$APP` in the path and in every line. Show the result with `cat`.',
      hint: 'First `APP=studyapp`. Then `sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF`, the lines of the unit file as they are in the lesson, and a last line `EOF`. Then `cat /etc/systemd/system/$APP.service`.',
      solution: `APP=studyapp\nsudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF\n${UNIT_TEMPLATE}EOF\ncat /etc/systemd/system/$APP.service`,
      scenario: () => world({ stage: 'scripts' }),
      check: ({ shell, result }) => {
        const dir = '/etc/systemd/system';
        const tee = '`sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF`';
        if (!shell.fs.isFile(UNIT)) {
          const stray = shell.fs.walk(dir).find((e) => e.node.type === 'file');
          if (stray && stray.path === `${dir}/.service`) return 'The file was written as `/etc/systemd/system/.service`: `$APP` was empty when the path was built. Remove it (`sudo rm /etc/systemd/system/.service`), set `APP=studyapp` on a line of its own, and run the here-document again.';
          if (stray) return `There's a file \`${stray.path}\`, and the task asks for \`/etc/systemd/system/studyapp.service\`. Remove it with \`sudo rm\`, set \`APP=studyapp\`, and use \`$APP.service\` in the path.`;
          if (/>\s*\/etc\/systemd/.test(result.command) && /Permission denied/.test(result.stderr)) {
            return /\bsudo\b/.test(result.command)
              ? `Permission denied, even with \`sudo\`: the \`>\` is done by your own shell, before \`sudo\` starts. Let a program that runs as root open the file: ${tee}.`
              : `Permission denied: \`/etc/systemd/system\` is root's folder, and the \`>\` was done by your own shell. Putting \`sudo\` in front of \`cat\` would not help, because \`sudo\` never covers a redirect. Let a program that runs as root open the file: ${tee}.`;
          }
          if (/\btee\b/.test(result.command) && /Permission denied/.test(result.stderr)) return '`tee` has to run as root to write in `/etc`: `sudo tee ...`.';
          return null;
        }
        const node = shell.fs.node(UNIT);
        const text = node.content;
        if (text.includes('$APP')) return 'The file has the characters `$APP` in it: Bash didn\'t fill them in. That happens when the word after `<<` is in quotes (`<<\'EOF\'`), or when the lines came from somewhere other than a here-document. Write `<<EOF`, without quotes.';
        if (/^(User|Group)=\s*$/m.test(text)) return 'The `User=` and `Group=` lines are empty: `$APP` had no value when the file was written. Set `APP=studyapp` on a line of its own, then run the here-document again.';
        const got = text.split('\n').map((l) => l.trim()).filter(Boolean);
        const want = UNIT_TEXT.split('\n').filter(Boolean);
        if (got.includes('EOF')) return 'There is a line `EOF` inside the file: the closing line wasn\'t recognised, so it became part of the text. It must be `EOF` alone, at the very start of its line.';
        const missing = want.find((l) => !got.includes(l));
        if (missing) return `The file is there, but this line is missing or different: \`${missing}\`. Compare your lines with the lesson's and run the command again: \`tee\` (without \`-a\`) writes the whole file anew.`;
        const extra = got.find((l) => !want.includes(l));
        if (extra) return `The file has a line that isn't in the lesson's: \`${extra}\`. Run the command again with exactly those lines.`;
        // The same lines more than once: the block was added to a file that already had it
        const twice = got.find((l) => got.filter((x) => x === l).length > want.filter((x) => x === l).length);
        if (twice) return `The file has its lines more than once: \`${twice}\` is in it ${got.filter((x) => x === twice).length} times. That is what \`tee -a\` (or \`>>\`) does when it runs again: it adds to what is there, and systemd refuses a service with two \`ExecStart=\` lines. Here the whole file should be replaced: run the command once more with ${tee}, without \`-a\`.`;
        if (text.split('\n').some((l) => /^\s+\S/.test(l))) return 'The lines are right but indented. In a unit file every line starts at the left edge: take the spaces in front away and run the command again.';
        if (shell.fs.stat(UNIT).owner !== 'root') return 'The unit file should belong to root. Write it with `sudo tee`.';
        return /ExecStart=\/opt\/studyapp\/bin\/start\.sh/.test(result.stdout) ? true : 'The file is written. Now show it: `cat /etc/systemd/system/$APP.service`.';
      },
      success: 'A whole file written by one command, with the account\'s name filled in five times from one variable. Change `APP` and the same lines describe another service. That\'s the piece of `setup.sh` that will write this file on every new server.',
    },
    {
      id: 'service',
      kind: 'try',
      title: 'Keep it running: systemctl',
      minutes: 15,
      body: `Start a program in your terminal and it stops when you log out, and stays stopped after the server restarts. A **service** is a program the server itself looks after: started at boot, started again if it falls over, with nobody logged in. On Amazon Linux the program in charge of that is **systemd**, and \`systemctl\` is how you talk to it.

The unit file you wrote tells systemd what to do:

| Line | Meaning |
|---|---|
| \`User=studyapp\`, \`Group=studyapp\` | run the program as this account, not as root |
| \`EnvironmentFile=/etc/studyapp/app.conf\` | read \`NAME=value\` lines from this file and hand them to the program as variables. That's how \`start.sh\` gets \`$PORT\` and \`$LOG_DIR\` |
| \`WorkingDirectory=/opt/studyapp/public\` | start the program in this folder |
| \`ExecStart=/opt/studyapp/bin/start.sh\` | the program to run. Write its full path (systemd also accepts a bare program name, which it looks up in a fixed list of folders, but never a path like \`./start.sh\`) |
| \`Restart=on-failure\` | if it ends with an error, start it again |
| \`WantedBy=multi-user.target\` | when **enabled**, start it during a normal boot |

(The password file \`app.env\` is deliberately not on the \`EnvironmentFile\` line. systemd's own manual says variables handed to a service are not a safe place for secrets.)

### The words

| Command | Does |
|---|---|
| \`sudo systemctl start NAME\` | start it now |
| \`sudo systemctl stop NAME\` | stop it now |
| \`sudo systemctl restart NAME\` | stop and start: needed after its settings changed |
| \`sudo systemctl enable NAME\` | start it at every boot from now on. **Doesn't start it now** |
| \`sudo systemctl enable --now NAME\` | both: at every boot, and now |
| \`systemctl status NAME\` | what state it's in, and its last log lines |
| \`systemctl is-active NAME\` | one word, and exit code 0 only when it's running: the form for scripts |
| \`sudo systemctl daemon-reload\` | "read the unit files again": needed after you **edit** a unit file |

**Start** and **enable** are two different things, and forgetting one of them is the classic mistake. A service that was started and not enabled works fine until the first reboot, often months later, at night.

### "start" worked. Did it?

Here is the second thing to know, and it surprises people who have used servers for years. For a simple service like this one, \`systemctl start\` reports success **as soon as systemd has launched the process**. It doesn't wait to see whether the program could really be run. So \`start\` can print nothing, end with exit code 0, and leave you with a service that is dead.

The rule: **after \`start\`, always ask.** \`systemctl status NAME\` for a person, \`systemctl is-active NAME\` for a script.

In \`status\`, look at the \`Active:\` line first, then at the log lines under it. When systemd couldn't run the program at all, it says so with a code: \`status=203/EXEC\` is systemd's way of saying "I could not execute the file", and most of the time the reason is that the file is missing or may not be run.

### This morning

Since your last step, a colleague copied a new release of \`start.sh\` onto the server. The app has never been started.`,
      task: 'Start the service `studyapp`, and use `systemctl status studyapp` to find out why it isn\'t running. Fix the cause. Then make sure the service is running **and** will start again after a reboot, and prove that the app answers: `curl -s http://localhost:8080/`.',
      hint: '`sudo systemctl start studyapp`, then `systemctl status studyapp`: it could not execute `/opt/studyapp/bin/start.sh`. Look at the file with `sudo ls -l /opt/studyapp/bin`: its mode is 640 again. `sudo chmod 750 /opt/studyapp/bin/start.sh`, then `sudo systemctl enable --now studyapp`, then the `curl`.',
      solution: 'sudo systemctl start studyapp\nsystemctl status studyapp\nsudo chmod 750 /opt/studyapp/bin/start.sh\nsudo systemctl enable --now studyapp\nsystemctl is-active studyapp\ncurl -s http://localhost:8080/',
      scenario: () => world({ stage: 'unit', change: (files) => { files[START].mode = 0o640; } }),
      check: ({ shell, result, history }) => {
        const unit = shell.systemd.unit(APP);
        if (!unit) return 'The unit file `/etc/systemd/system/studyapp.service` is gone. Press "Reset the practice server".';
        if (unit.starts === 0 && !unit.enabled && unit.active !== 'failed') {
          if (/\bsystemctl\b/.test(result.command) && /Access denied/.test(result.stderr)) return 'Starting, stopping and enabling a service takes root: `sudo systemctl ...`. Looking (`status`, `is-active`) doesn\'t.';
          return null;
        }
        const start = shell.fs.stat(START);
        if (!start) return '`/opt/studyapp/bin/start.sh` is gone. Press "Reset the practice server".';
        const mode = parseInt(start.mode, 8);
        if (mode & 0o007) return `\`start.sh\` now has mode ${start.mode} (\`${modeText(mode)}\`): every account on the server may ${mode & 0o002 ? 'rewrite' : 'read or run'} the program that runs the app. The service runs as \`studyapp\`, which is in the file's group: 750 is enough. \`sudo chmod 750 /opt/studyapp/bin/start.sh\`.`;
        if (start.owner !== 'root') return `\`start.sh\` now belongs to \`${start.owner}\`. Leave it with root, so the app can't rewrite its own program: \`sudo chown root:studyapp /opt/studyapp/bin/start.sh\`, and mode 750.`;
        // The account can start the program when it may run the file, or when
        // the unit hands the file to Bash (ExecStart=/bin/bash ...) and the account may read it
        const viaBash = /^ExecStart=\S*\/(ba)?sh\s/m.test(shell.fs.isFile(UNIT) ? shell.fs.read(UNIT) : '');
        const canStart = shell.can(APP, START, 'x') || (viaBash && shell.can(APP, START, 'r'));
        if (unit.active !== 'active') {
          if (!canStart) {
            // Enabled only: nothing was started yet, so there is nothing to find out yet
            if (unit.active !== 'failed') return unit.enabled ? 'The service is enabled, so it will start at the next boot. It isn\'t running **now**: `sudo systemctl start studyapp`.' : null;
            // Finding the reason is the learner's part of this step: point at
            // `status` first, and say what it showed only once they have looked
            const looked = history.some((h) => /\bsystemctl\b[^|;&]*\bstatus\b|\bjournalctl\b/.test(h.command));
            if (!looked) return 'systemd was told to start the service and reported no error, and the service is not running: that\'s the surprise from the lesson. Ask what happened: `systemctl status studyapp`.';
            if (/\b(chmod|chown|chgrp)\b/.test(result.command)) return `\`start.sh\` now has mode ${start.mode} (\`${modeText(mode)}\`) and belongs to ${start.owner}:${start.group}, and the account \`studyapp\` still may not run it. The service runs as \`studyapp\`, which is in the file's group, so the group needs \`x\`: mode 750.`;
            if (/\bsystemctl\b[^|;&]*\b(start|restart|enable)\b|\bcurl\b/.test(result.command)) return 'Still not running, and starting it again won\'t change that. `status` named the reason: `status=203/EXEC` and "Permission denied". systemd, acting as `studyapp`, may not run `start.sh`. The fix is to the file: look at its mode with `sudo ls -l /opt/studyapp/bin`.';
            return null;
          }
          return unit.enabled ? 'The service is enabled, so it will start at the next boot. It isn\'t running **now**: `sudo systemctl start studyapp`.' : 'The cause is fixed: `studyapp` may run `start.sh` again. Now start the service, and enable it: `sudo systemctl enable --now studyapp`.';
        }
        if (!unit.enabled) return 'The app is running. But it was only started, not enabled: after the next reboot it stays off, and nobody will know why. `sudo systemctl enable studyapp`.';
        const later = shell.clone();
        later.systemd.reboot();
        if (later.systemd.unit(APP)?.active !== 'active') return 'The service runs now, but I restarted a copy of the server and it didn\'t come back. Check `systemctl status studyapp` and the mode of `start.sh`.';
        // The proof is the page itself, fetched from port 8080. The words "Study
        // Cards" are also in the unit's description, so `status` shows them too.
        if (!shell.web['http://localhost:8080']) return 'The service is running and enabled, but nothing answers on port 8080: the app listens on the port that `PORT=` names in `/etc/studyapp/app.conf`. Put it back (`sudo sed -i \'s/^PORT=.*/PORT=8080/\' /etc/studyapp/app.conf`), then `sudo systemctl restart studyapp`.';
        const asked = /\bcurl\b/.test(result.command) && /\b(localhost|127\.0\.0\.1):8080\b/.test(result.command);
        if (asked && result.stdout.includes('<h1>Study Cards</h1>')) return true;
        if (asked && result.status === 0 && /\s(-\w*[IoO]|--head|--output)\b/.test(result.command)) return 'The app answered. Show the page itself, as the proof: `curl -s http://localhost:8080/`, without `-I` or `-o`.';
        return 'Running, and enabled. Now prove that the app answers: `curl -s http://localhost:8080/`.';
      },
      success: 'The app answers on port 8080, as the account `studyapp`, and it will be back after a reboot. This server is done. It took you nine steps, and the only record of them is your memory. Time to write them down in a form that can be run.',
    },
    {
      id: 'accounts-script',
      kind: 'try',
      title: 'setup.sh, part 1: safe to run twice',
      minutes: 20,
      body: `A second server arrived this morning, \`studyapp-web-2\`: new, empty, nothing on it. You could repeat this morning's commands from memory. You'll write \`setup.sh\` instead, in three parts, and hold it to one rule from its first line: **running it again must be harmless.**

Why insist, if a server is only set up once? Because it never is:

- The script stops halfway (a typo, a full disk). You fix the cause and run it again, on a server that is now half set up.
- Next month you add a setting. The servers that already exist need it too, so the script runs on finished servers.
- Somebody "quickly fixed" something by hand. Running the script is how you put it back.

A script that can only run on a new server is a list of commands. One that can run on any server, in any state, and always ends in the same place, is a tool.

### Three kinds of commands

Go through this morning's commands and ask of each: *what happens the second time?*

**1. Safe by nature.** They describe an end state, and say nothing when it's already reached:

\`\`\`text
chmod 640 file          chown root:studyapp file          mkdir -p folder
\`\`\`

**2. They fail the second time.** They describe an action, and the action can't be done twice:

\`\`\`text
groupadd studyapp       useradd studyapp                  mkdir folder
\`\`\`

Try the first one twice in the terminal:

\`\`\`bash
sudo groupadd --system demo; echo "exit code: $?"
sudo groupadd --system demo; echo "exit code: $?"
\`\`\`

"already exists", exit code 9. In a script with \`set -e\` (Tutorial 3), that error ends the script: the second run would stop at its first line and do none of the rest.

**3. They work the second time, and do damage.** \`echo ... >> file\` adds its line again, every time. These are the dangerous ones, because nothing fails. They come in part 2.

### Look first

For kind 2, you know the cure from the \`ENV\` line: ask whether the thing is there, and act only when it isn't. The questions for accounts:

\`\`\`bash
getent group demo > /dev/null; echo "exit code: $?"
id -u learner > /dev/null 2>&1; echo "exit code: $?"
id -u nobody-here > /dev/null 2>&1; echo "exit code: $?"
\`\`\`

Both commands answer through their exit code: 0 means "exists". The redirects throw away what they print, because the script only wants the answer. In an \`if\`, \`!\` turns the answer round:

\`\`\`text
if ! getent group "$APP" > /dev/null; then
  groupadd --system "$APP"
fi
\`\`\`

"If there is no such group, create it." Used as the test of an \`if\`, a command that fails doesn't stop a \`set -e\` script: asking is not an error.

For folders there's nothing to write: \`mkdir -p\` already means "make sure this folder exists".

### Root or nothing

Every line of this script needs root. Without it, the script would fail somewhere in the middle with whatever error comes first. Better to check at the top and say what to do. \`id -u\` prints the number of whoever is running the script, and root is always 0:

\`\`\`text
if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script as root: sudo $0" >&2
  exit 1
fi
\`\`\`

Notice what's **not** in the script: the word \`sudo\`. A script that needs root everywhere is started with \`sudo ./setup.sh\`, once, and every command inside it then runs as root.

The file in the editor has three TODOs. The Run button starts it the way you would: \`sudo ./setup.sh\`. Press it twice.`,
      task: 'Finish the three TODOs in `setup.sh`. On a new server, `sudo ./setup.sh` must create the system group and user `studyapp` and the four folders, and end with exit code 0. A **second** run must also end with exit code 0, and change nothing. Without `sudo`, the script must stop at once with a message that names `sudo`, and exit code 1.',
      hint: 'TODO 1: the `if [ "$(id -u)" -ne 0 ]` block from the lesson. TODO 2: wrap `groupadd` in `if ! getent group "$APP" > /dev/null; then ... fi`, and `useradd` in `if ! id -u "$APP" > /dev/null 2>&1; then ... fi`. TODO 3: one line, `mkdir -p "$APP_DIR/bin" "$APP_DIR/public" "$CONF_DIR" "$LOG_DIR"`.',
      solution: ACCOUNTS_SOLUTION,
      files: [{ path: 'setup.sh', starter: ACCOUNTS_STARTER, executable: true, runCommand: 'sudo ./setup.sh', runLabel: 'Run sudo ./setup.sh' }],
      scenario: () => fresh(),
      check: ({ fs, history }) => {
        if (!ran(history, 'setup.sh')) return null;
        const script = fileText(fs, 'setup.sh');
        const first = trial(script);
        const problem = unreadable(first) || notACommand(first);
        if (problem) return problem;
        if (!keepsSetE(script)) return SET_E_GONE;
        if (first.status !== 0) return `On a new server, \`sudo ./setup.sh\` should end with exit code 0. ${ended(first)}`;
        const accounts = accountProblems(first.shell);
        if (accounts) return accounts;
        // The second run
        const second = again(first);
        if (second.status !== 0) {
          if (/groupadd: group .* already exists/.test(second.stderr)) return 'The first run worked. The second stopped at its first command: `groupadd: group \'studyapp\' already exists`, and with `set -e` nothing after it ran. Create the group only when `getent group "$APP"` says it isn\'t there (TODO 2).';
          if (/useradd: user .* already exists/.test(second.stderr)) return 'The group is handled. The second run now stops at `useradd: user \'studyapp\' already exists`. Create the user only when `id -u "$APP"` says it isn\'t there (TODO 2).';
          if (/mkdir: cannot create directory .* File exists/.test(second.stderr)) return 'The accounts are handled. The second run now stops at `mkdir`: the folders are already there. `mkdir -p` makes what is missing and is content with what exists (TODO 3).';
          return `The first run worked. The second one should end with exit code 0 too. ${ended(second)}`;
        }
        const noisy = noisySecondRun(second);
        if (noisy) return noisy;
        const changed = whatChanged(second.start, snapshot(second.shell));
        if (changed) return `The second run should change nothing, and ${changed}.`;
        if (/studyapp:x:/.test(second.stdout)) return 'It works, twice. One thing to tidy: on the second run the script prints a line like `studyapp:x:999:`. That\'s `getent` showing what it found. The script only wants its exit code: send the output to `/dev/null`.';
        // A server someone started on: the group is there, the user isn't
        const half = trial(script, { before: ['sudo groupadd --system studyapp'] });
        if (half.status !== 0 || !half.shell.accounts.user(APP)) return `I ran it on a server where the group \`studyapp\` already existed and the user didn't, and the user wasn't created.${half.status !== 0 ? ` ${ended(half)}` : ''} Each account needs its own question: one \`if\` for the group, one for the user.`;
        const folders = trial(script, { before: ['sudo mkdir -p /opt/studyapp/bin'] });
        if (folders.status !== 0 || accountProblems(folders.shell)) return `I ran it on a server where \`/opt/studyapp/bin\` already existed and the other folders didn't. ${folders.status !== 0 ? ended(folders) : 'Some folders were not created.'} \`mkdir -p\` with all four paths handles every mix.`;
        return refusesWithoutRoot(script) || true;
      },
      success: 'Run it a third time, and a tenth: `OK`, exit code 0, nothing changed. Try `./setup.sh` without `sudo` too. You\'ve got the frame every setup script needs: refuse without root, ask before creating, and prefer commands that describe an end state.',
    },
    {
      id: 'settings-script',
      kind: 'try',
      title: 'setup.sh, part 2: files, settings and permissions',
      minutes: 25,
      body: `Part 2 puts the app's files in place, writes its settings, and sets every owner and mode. The file in the editor has grown: read it from the top.

### Files: write them when they're missing

Section 3 writes \`start.sh\` with a here-document, behind \`if [ ! -f ... ]\` ("if there is no such file"). Two details:

- The word is quoted, \`<<'EOF'\`, because the file is a script whose \`$PORT\` and \`$LOG_DIR\` must arrive as written. They're filled in each time the service starts, from \`app.conf\`.
- "Only when missing" is a choice. It means the script never overwrites a newer \`start.sh\` that a release put there. For a file that only this script owns, the other choice is better: compare, and rewrite when it differs. Part 3 does that for the unit file.

Section 4 gives the settings file a first line if it doesn't exist. That here-document is **not** quoted, so \`$APP\` is filled in.

### Settings: the function set_conf

Then come three lines that read like a list of wishes:

\`\`\`text
set_conf PORT "$PORT"
set_conf LOG_LEVEL info
set_conf LOG_DIR "$LOG_DIR"
\`\`\`

\`set_conf NAME VALUE\` should make the file say \`NAME=VALUE\`, exactly once, whatever it said before. You did this by hand in the \`sed -i\` step, and found there are three cases. **TODO 1** is to write them down:

| The file has | Do |
|---|---|
| the exact line \`NAME=VALUE\` | nothing at all |
| a \`NAME=\` line with another value | edit that line in place: \`sed -i\` |
| no \`NAME=\` line | add the line at the end: \`>>\` |

The pieces:

- **Is the exact line there?** \`grep -q -x -F "$name=$value" "$CONF"\`. \`-x\` means the *whole line* must match, and \`-F\` means "this is plain text, not a pattern", so a dot or a slash in the value means only itself.
- **Is there a line for this name at all?** \`grep -q "^$name=" "$CONF"\`.
- **Edit it:** \`sed -i "s|^$name=.*|$name=$value|" "$CONF"\`. Double quotes, so Bash fills in the two variables before \`sed\` sees the command. And \`|\` as the separator, because one of the values is \`/var/log/studyapp\`. (No \`sudo\` anywhere: the script is root.)

The starter's version just adds the line. On a first run you can't tell the difference. Run it twice and look at the file.

### The variable "changed"

A running app doesn't notice that its settings file was edited: it read the file when it started. So part 3 will have to **restart** the service when a setting changed, and must **not** restart it when nothing did: a restart cuts off whoever is using the app at that moment.

That's what \`changed\` is for. It starts at 0, and \`set_conf\` sets it to 1 when it edits or adds a line (and only then). The script's last line prints it, so you can watch it: 1 on the first run, 0 on the second.

### Owners and modes: only what's wrong

Section 5 starts with the \`chown\` lines, which are safe by nature. **TODO 2** is the modes, with the tools from this morning and one refinement: each \`find\` looks only for entries whose mode is **not yet right**, with \`! -perm\`:

\`\`\`text
find "$APP_DIR" "$CONF_DIR" -type d ! -perm 750 -exec chmod 750 {} +
\`\`\`

"Folders that aren't 750: make them 750." On a server that's already right this finds nothing, runs nothing and changes nothing, which is the definition of a second run.

For the files, use the \`xargs\` form, so you have written it once in a real script:

- every file that is **not** a \`.sh\` file and not yet 640 becomes 640: the tests are \`-type f ! -name '*.sh' ! -perm 640\`;
- every \`.sh\` file under \`$APP_DIR/bin\` that is not yet 750 becomes 750.

Remember the two lessons of that step. Names can have spaces: \`-print0\` and \`-0\`. And on the second run the list is **empty**: without \`-r\`, \`xargs\` starts \`chmod\` with no file, \`chmod\` fails, and with \`set -euo pipefail\` at the top (Tutorial 3) the script dies. This is the most common way a setup script works once and breaks on its second run.`,
      task: 'Finish the two TODOs. After `sudo ./setup.sh` on a new server, `/etc/studyapp/app.conf` has the lines `PORT=8080`, `LOG_LEVEL=info` and `LOG_DIR=/var/log/studyapp`, each exactly once; everything under `/opt/studyapp` and `/etc/studyapp` belongs to root:studyapp, folders 750, files 640, the `.sh` files in `bin` 750. A second run must end with exit code 0, print `changed this run: 0`, and change nothing.',
      hint: 'TODO 1, in place of the two lines after the comment: `if grep -q -x -F "$name=$value" "$CONF"; then return 0; fi`, then `if grep -q "^$name=" "$CONF"; then sed -i "s|^$name=.*|$name=$value|" "$CONF"; else echo "$name=$value" >> "$CONF"; fi`, then `changed=1` and `echo "set $name=$value"`. TODO 2: the `find ... -type d` line from the lesson, then `find "$APP_DIR" "$CONF_DIR" -type f ! -name \'*.sh\' ! -perm 640 -print0 | xargs -0 -r chmod 640` and `find "$APP_DIR/bin" -type f -name \'*.sh\' ! -perm 750 -print0 | xargs -0 -r chmod 750`.',
      solution: SETTINGS_SOLUTION,
      files: [{ path: 'setup.sh', starter: SETTINGS_STARTER, executable: true, runCommand: 'sudo ./setup.sh', runLabel: 'Run sudo ./setup.sh' }],
      scenario: () => fresh(),
      check: ({ fs, history }) => {
        if (!ran(history, 'setup.sh')) return null;
        const script = fileText(fs, 'setup.sh');
        const first = trial(script);
        const problem = unreadable(first) || notACommand(first);
        if (problem) return problem;
        if (!keepsSetE(script)) return SET_E_GONE;
        if (first.status !== 0) {
          if (/chmod: missing operand/.test(first.stderr)) return `On a new server the script stopped with "${firstLine(first.stderr)}": one of the \`find\` lines found nothing, and \`xargs\` started \`chmod\` anyway, with no file. Add \`-r\` to each \`xargs\`.`;
          if (/chmod: cannot access/.test(first.stderr)) return `On a new server the script stopped with "${firstLine(first.stderr)}". A path was cut into pieces on its way to \`chmod\`: use \`-print0\` with \`find\` and \`-0\` with \`xargs\`.`;
          return `On a new server, \`sudo ./setup.sh\` should end with exit code 0. ${ended(first)}`;
        }
        const accounts = accountProblems(first.shell);
        if (accounts) return accounts;
        // The settings
        const wanted = [['PORT', '8080'], ['LOG_LEVEL', 'info'], ['LOG_DIR', LOG_DIR]];
        const settingsProblem = (shell, when) => {
          const lines = confLines(shell);
          for (const [name, value] of wanted) {
            const found = setting(lines, name);
            if (!found.length) return `${when}, \`/etc/studyapp/app.conf\` has no \`${name}=\` line. \`set_conf\` should add the line when it's missing.`;
            if (found.length > 1) return `${when}, \`/etc/studyapp/app.conf\` has ${found.length} lines for \`${name}\`. \`set_conf\` should add a line only when there is no \`${name}=\` line yet, and otherwise edit the one that's there (TODO 1).`;
            if (found[0] !== `${name}=${value}`) return `${when}, the file says \`${found[0]}\`, and it should say \`${name}=${value}\`.`;
          }
          return null;
        };
        const settings = settingsProblem(first.shell, 'After a run on a new server');
        if (settings) return settings;
        if (!first.shell.fs.isFile(START) || !first.shell.fs.isFile(`${APP_DIR}/public/index.html`)) return 'After a run on a new server, `start.sh` or `index.html` is missing. Keep section 3 as it was.';
        const permissions = permissionProblems(first.shell);
        if (permissions) return permissions;
        if (!first.shell.can(APP, START, 'x') || !first.shell.can(APP, CONF, 'r') || first.shell.can(APP, CONF, 'w') || !first.shell.can(APP, LOG_DIR, 'w') || first.shell.can('learner', CONF, 'r')) return 'The modes look right, but the account `studyapp` can\'t do what it should (run `start.sh`, read `app.conf`, write in its log folder), or can do more. Check the folders on the way with `sudo ls -ld`.';
        // The second run
        const second = again(first);
        if (second.status !== 0) {
          if (/chmod: missing operand/.test(second.stderr)) return 'The first run worked. The second one died with `chmod: missing operand`: everything already had the right mode, so `find` found nothing, and `xargs` started `chmod` anyway, with no file. That\'s what `-r` is for: add it to each `xargs`.';
          return `The first run worked. The second one should end with exit code 0 too. ${ended(second)}`;
        }
        const noisy = noisySecondRun(second);
        if (noisy) return noisy;
        const twice = settingsProblem(second.shell, 'After a second run');
        if (twice) return twice;
        const changed = whatChanged(second.start, snapshot(second.shell));
        if (changed) return `The second run should change nothing, and ${changed}.`;
        if (!/changed this run: 0/.test(second.stdout)) return 'The second run changed nothing on the disk, and still reported `changed this run: 1`. Part 3 would restart the app for no reason on every run. `set_conf` should return **before** `changed=1` when the exact line is already there.';
        // On a finished server, one setting is changed by hand, and one is deleted
        const drift = trial(script, { before: ['sudo ./setup.sh', `sudo sed -i 's/^PORT=.*/PORT=9999/' ${CONF}`] });
        if (drift.status !== 0 || settingsProblem(drift.shell, 'x')) return `I changed the port to 9999 by hand on a finished server and ran the script again. ${drift.status !== 0 ? ended(drift) : 'The file wasn\'t put back: it should say `PORT=8080` once.'} \`set_conf\` should edit the line that's there with \`sed -i\`.`;
        if (!/changed this run: 1/.test(drift.stdout)) return 'I changed the port to 9999 by hand on a finished server and ran the script again. It put `PORT=8080` back, and reported `changed this run: 0`: part 3 wouldn\'t restart the app, which would go on with the wrong port. `set_conf` should set `changed=1` whenever it edits or adds a line.';
        const gone = trial(script, { before: ['sudo ./setup.sh', `sudo sed -i '/^LOG_LEVEL=/d' ${CONF}`] });
        if (gone.status !== 0 || settingsProblem(gone.shell, 'x') || !/changed this run: 1/.test(gone.stdout)) return `I deleted the \`LOG_LEVEL\` line by hand on a finished server and ran the script again. ${gone.status !== 0 ? ended(gone) : 'The line should be back, once, and the script should report `changed this run: 1`.'} \`set_conf\` should add a missing line and set \`changed=1\`.`;
        // A server that already has a settings file, with other values and a setting of its own
        const old = trial(script, { scenario: fresh({ files: { [CONF]: { content: '# moved from the old server\nPORT=3000\nENV=staging\nLOG_DIR=/tmp\n', mode: 0o644 } } }) });
        if (old.status !== 0) return `I ran it on a server that already had an \`app.conf\`, with \`PORT=3000\` and \`LOG_DIR=/tmp\` in it. ${ended(old)}${/unknown option to/.test(old.stderr) ? ' The new value of `LOG_DIR` has slashes in it, which end a `s/.../.../` early: use another separator, `s|...|...|`.' : ''}`;
        const moved = settingsProblem(old.shell, 'On a server that already had an `app.conf` with `PORT=3000` and `LOG_DIR=/tmp`');
        if (moved) return moved;
        const kept = confLines(old.shell);
        if (!kept.includes('ENV=staging') || !kept.includes('# moved from the old server')) return 'I ran it on a server whose `app.conf` also had a line `ENV=staging` and a comment, and they\'re gone. `set_conf` should touch only the line of the setting it was given: edit with `sed -i`, add with `>>`, and never write the whole file with `>`.';
        // A file with a space in its name, and a mode nobody should have
        const spaced = trial(script, { scenario: fresh({ files: { [`${APP_DIR}/public/old cards.json`]: { content: '[]\n', mode: 0o666 } } }) });
        const spacedFile = spaced.shell.fs.stat(`${APP_DIR}/public/old cards.json`);
        if (spaced.status !== 0 || spacedFile?.mode !== '640') return `I ran it on a server that had a file \`/opt/studyapp/public/old cards.json\` with mode 666. ${spaced.status !== 0 ? ended(spaced) : `Its mode is still ${spacedFile?.mode}.`} A name with a space in it is cut in two on its way to \`chmod\`, unless \`find\` ends its paths with \`-print0\` and \`xargs\` cuts with \`-0\`.`;
        return refusesWithoutRoot(script) || true;
      },
      success: 'First run: three `set` lines and `changed this run: 1`. Second run: `changed this run: 0`, and not a byte different. Look at the result with `sudo cat /etc/studyapp/app.conf` and `sudo ls -l /opt/studyapp/bin`. (A setting that shows up twice there is left over from runs of the unfinished script: press "Reset the practice server" and run the finished one on a clean server.) The script now knows, by itself, whether it did anything. Part 3 puts that knowledge to use.',
    },
    {
      id: 'service-script',
      kind: 'try',
      title: 'setup.sh, part 3: the service, and an honest ending',
      minutes: 25,
      body: `Last part: the unit file, the service, and a last line that is true.

### Write a file only when it differs

The unit file belongs to this script alone, so the script should make it say exactly what the script wants: on a new server (no file), and on a server where someone edited it by hand. But **rewriting it on every run** would be wrong: systemd would have to re-read it, and the script couldn't tell "something changed" from "nothing changed".

So the script compares first. The text the file should have comes from a small function, \`unit_text\`, which is already in the editor: it's the here-document you wrote this morning, with \`cat\` printing it. Putting it in a function gives the text a name you can use twice, once to compare and once to write:

\`\`\`text
if [ ! -f "$UNIT" ] || [ "$(unit_text)" != "$(cat "$UNIT")" ]; then
  unit_text > "$UNIT"
  systemctl daemon-reload
  changed=1
  echo "wrote $UNIT"
fi
\`\`\`

- \`[ ! -f "$UNIT" ]\`: there's no such file. \`||\` between two tests means "or", and the second test only runs when the first was false, so \`cat\` never meets a missing file.
- \`"$(unit_text)" != "$(cat "$UNIT")"\`: what the file should say is not what it says.
- \`systemctl daemon-reload\` belongs with the write: systemd keeps unit files in memory, and uses the old version until it's told to read them again. (\`systemctl enable\` makes systemd re-read its files too, as a side effect. A script shouldn't lean on a side effect: say what you need, where you need it.)
- \`changed=1\`: a new unit file is a change the running app should feel.

This is the general recipe for any file a script owns: **say what it should be, compare, write only on a difference.**

### Enable always, restart only when needed

\`systemctl enable\` is safe by nature: enabling an enabled service does nothing. \`--quiet\` stops it from printing a line the first time.

Then the decision \`changed\` was kept for:

| | Command | Why |
|---|---|---|
| something changed | \`systemctl restart\` | the app must read its new settings |
| nothing changed | \`systemctl start\` | starts the service if it's stopped, and does **nothing** if it's running |

\`start\` on a running service is safe by nature. \`restart\` never is: it stops the app, and every person using it at that moment gets an error. A setup script that restarts on every run is one nobody dares to run during the day.

### Tell the truth at the end

You saw this morning that \`start\` can end with exit code 0 and leave a dead service behind. So the script waits a moment and **asks**:

\`\`\`text
sleep 2
if systemctl is-active --quiet "$APP"; then
  echo "OK: $APP is running on port $PORT"
else
  echo "FAILED: $APP is not running. See: systemctl status $APP" >&2
  exit 1
fi
\`\`\`

\`is-active --quiet\` prints nothing and answers through its exit code. The \`sleep 2\` gives a program that falls over right after starting the time to do so. (On a real server it's two seconds. The practice terminal doesn't make you wait.)

It's Tutorial 5's rule again: a summary for people, an exit code for programs, and both true. Whatever starts this script (you, a colleague, AWS at the first boot of a new server) can trust "OK", because the script looked.`,
      task: 'Finish the three TODOs. On a new server, `sudo ./setup.sh` must leave the service running, enabled, and answering on port 8080, and end with `OK: ...` and exit code 0. A second run must change nothing, and must **not restart** the service. A stopped service is started again; a changed setting or unit file is put back, and then the service is restarted. If the app can\'t start, the script says `FAILED` on the error stream and ends with exit code 1.',
      hint: 'TODO 1: the `if [ ! -f "$UNIT" ] || [ "$(unit_text)" != "$(cat "$UNIT")" ]` block from the lesson, in place of the two lines. TODO 2: `systemctl enable --quiet "$APP"`, then `if [ "$changed" -eq 1 ]; then systemctl restart "$APP"; else systemctl start "$APP"; fi`. TODO 3: the `if systemctl is-active --quiet "$APP"` block from the lesson, in place of the `echo`.',
      solution: SETUP_SOLUTION,
      files: [{ path: 'setup.sh', starter: SERVICE_STARTER, executable: true, runCommand: 'sudo ./setup.sh', runLabel: 'Run sudo ./setup.sh' }],
      scenario: () => fresh(),
      check: ({ fs, history }) => {
        if (!ran(history, 'setup.sh')) return null;
        const script = fileText(fs, 'setup.sh');
        const first = trial(script);
        const problem = unreadable(first) || notACommand(first);
        if (problem) return problem;
        if (!keepsSetE(script)) return SET_E_GONE;
        if (first.status !== 0) return `On a new server, \`sudo ./setup.sh\` should end with exit code 0. ${ended(first)}`;
        const basics = accountProblems(first.shell) || permissionProblems(first.shell);
        if (basics) return basics;
        const serving = (shell) => Boolean(shell.web['http://localhost:8080']);
        const unit = first.shell.systemd.unit(APP);
        if (!unit || !first.shell.fs.isFile(UNIT)) return 'After a run on a new server there is no unit file `/etc/systemd/system/studyapp.service`. Write it with `unit_text > "$UNIT"`.';
        if (first.shell.fs.read(UNIT) !== UNIT_TEXT) return 'The unit file on the disk isn\'t what `unit_text` prints. Write it with `unit_text > "$UNIT"`, and leave the function as it was.';
        if (unit.active !== 'active' || !serving(first.shell)) return 'After a run on a new server the service isn\'t running. When `changed` is 1 (and on a new server it is), the script should `systemctl restart "$APP"`, which also starts a service that was never started.';
        if (!unit.enabled) return 'The service runs, but it isn\'t enabled: after the first reboot the app stays off. Add `systemctl enable --quiet "$APP"` (TODO 2).';
        const rebooted = first.shell.clone();
        rebooted.systemd.reboot();
        if (rebooted.systemd.unit(APP)?.active !== 'active') return 'The service runs and is enabled, but I restarted a copy of the server and the app didn\'t come back. Check the unit file and the mode of `start.sh`.';
        if (!/^OK\b/m.test(first.stdout)) return 'When the service is running, the script should say so on a line that starts with `OK`.';
        // The second run
        const second = again(first);
        if (second.status !== 0) return `The first run worked. The second one should end with exit code 0 too. ${ended(second)}`;
        const noisy = noisySecondRun(second);
        if (noisy) return noisy;
        const after = snapshot(second.shell);
        const changed = whatChanged(second.start, after);
        if (changed === 'the service was restarted') return 'The second run found nothing to change, and restarted the service anyway. Every restart cuts off the people using the app. Restart only when `changed` is 1, and use `systemctl start` otherwise: it does nothing to a service that\'s running. (If the unit file is rewritten on every run, `changed` is always 1: that\'s TODO 1.)';
        if (changed) return `The second run should change nothing, and ${changed}.`;
        // Someone stopped the service
        const stopped = trial(script, { before: ['sudo ./setup.sh', 'sudo systemctl stop studyapp'] });
        if (stopped.status !== 0 || stopped.shell.systemd.unit(APP).active !== 'active') return `I stopped the service by hand and ran the script again, and the service is still off.${stopped.status !== 0 ? ` ${ended(stopped)}` : ''} When nothing changed, the script should still \`systemctl start "$APP"\`: that starts a stopped service and leaves a running one alone.`;
        // Someone edited the unit file by hand
        const edited = trial(script, { before: ['sudo ./setup.sh', `echo "Nice=19" | sudo tee -a ${UNIT} > /dev/null`, 'sudo systemctl daemon-reload', 'sudo systemctl restart studyapp'] });
        const editedUnit = edited.shell.systemd.unit(APP);
        if (edited.status !== 0 || edited.shell.fs.read(UNIT) !== UNIT_TEXT) return `I added a line to the unit file by hand and ran the script again, and the file wasn't put back.${edited.status !== 0 ? ` ${ended(edited)}` : ''} Compare what the file says with what it should say: \`[ "$(unit_text)" != "$(cat "$UNIT")" ]\`, and write it when they differ.`;
        if (editedUnit.stale) return 'I added a line to the unit file by hand and ran the script again. The script put the file back, but systemd still uses the version it had in memory: after writing the unit file, run `systemctl daemon-reload`.';
        if (editedUnit.active !== 'active' || editedUnit.mainPid === edited.start.service.pid) return 'I added a line to the unit file by hand and ran the script again. The script put the file back, but didn\'t restart the service, so the app still runs with the old settings. Set `changed=1` when the unit file was written.';
        // Someone changed a setting and restarted the app on it
        const drifted = trial(script, { before: ['sudo ./setup.sh', `sudo sed -i 's/^PORT=.*/PORT=9999/' ${CONF}`, 'sudo systemctl restart studyapp'] });
        if (drifted.status !== 0 || !serving(drifted.shell) || drifted.shell.web['http://localhost:9999']) return `I changed the port to 9999 by hand, restarted the app, and ran the script again. ${drifted.status !== 0 ? ended(drifted) : 'The settings file says 8080 again, but the app still answers on 9999: it wasn\'t restarted.'} When \`changed\` is 1, the script should \`systemctl restart "$APP"\`.`;
        // A server where the app can't start
        const broken = trial(script, { scenario: fresh({ broken: true }) });
        if (/^OK\b/m.test(broken.stdout) || broken.status === 0) return 'I ran it on a server where the app can\'t start (something else is using port 8080). `systemctl start` ended with exit code 0 all the same, and the script printed OK. Ask before you say it: `if systemctl is-active --quiet "$APP"; then ... else ... exit 1; fi` (TODO 3).';
        if (!/FAILED/.test(broken.stderr)) return 'On a server where the app can\'t start, the script ended with an error code, which is right. It should also say what happened: a line that starts with `FAILED`, on the error stream (`>&2`).';
        if (broken.status !== 1) return `On a server where the app can't start, the script should end with exit code 1. It ended with ${broken.status}.`;
        return refusesWithoutRoot(script) || true;
      },
      success: 'A new server, one command, and the app answers: `curl -s http://localhost:8080/`. Now be the colleague who breaks things: `sudo systemctl stop studyapp`, or `sudo chmod 777 /opt/studyapp/public/index.html`, or `sudo sed -i \'s/^PORT=.*/PORT=9999/\' /etc/studyapp/app.conf`. Then `sudo ./setup.sh`, and read what it says it did. Run it once more: `OK`, and nothing else.',
    },
    {
      id: 'on-aws',
      kind: 'read',
      title: 'On AWS: the script that runs before you arrive',
      minutes: 10,
      body: `You have a script that turns an empty Linux server into a running app. On AWS, you don't even have to log in to run it.

### User data: a script handed over at launch

When you launch an EC2 instance you can give it **user data**: a piece of text that the instance receives at its first start. On Amazon Linux, when that text begins with \`#!\`, it's run as a script. Three facts decide how you write such a script:

- **It runs as root.** That's why \`setup.sh\` has no \`sudo\` inside it, and why its check for root passes there.
- **By default it runs once**, during the first boot of the instance. Not at later restarts.
- **Nobody is watching.** There's no terminal, so the script can't ask questions, and what it prints goes to a log file: \`/var/log/cloud-init-output.log\`. When a new server didn't come up the way you expected, that's the first file to read.

Two limits: user data can be at most 16 KB before it's encoded for sending (your script is a fraction of that), and it is **not secret**. Anyone who can log in to the instance can read it, so a password never belongs in user data. That's one more job for Secrets Manager.

If user data runs only once, why did the script have to be safe to run twice? Because the first boot is the easy day. The same script is how you bring a change to servers that are already running, how you repair one, and how you find out whether one still is what it should be. In the Build step you'll do all three on a real instance.

### Getting in without a key

The classic way to log in to a Linux server is SSH: a key file on your computer, and a port (22) on the server open to the internet, where strangers knock all day. AWS has a way that needs neither: **Session Manager**, a part of AWS Systems Manager.

A small program on the instance, the SSM Agent, connects **out** to AWS, and your terminal session travels through that connection. Nothing on the server listens for visitors, so the firewall can stay closed to incoming traffic. What it takes:

- **The agent.** It comes preinstalled on Amazon Linux 2023 images.
- **Permission for the instance** to talk to Systems Manager: an IAM role that carries the AWS managed policy \`AmazonSSMManagedInstanceCore\`.
- **A way out** to the internet, or to AWS's private endpoints, for the agent's connection.

An instance gets an IAM role through an **instance profile**: a container for one role, which you name when you launch the instance. Programs on the instance then get temporary credentials for that role by themselves. This is how software on a server should reach AWS. An access key in a file on a server is a secret waiting to leak.

One surprise when you arrive through Session Manager: you're not \`ec2-user\`. The session runs as an account called \`ssm-user\`, which the agent creates, and which may use \`sudo\`. Its shell is the plain \`sh\`, so the first thing to type is \`bash\`.

For one server, you connect and run the script. For fifty, Systems Manager has **Run Command**, which sends a shell script to many instances at once and collects what each printed. Either way, a script that is safe to run twice is what makes "send it to all of them" a calm sentence.

### What setup.sh doesn't do

- **Install software.** The app here is one line of Python, which Amazon Linux 2023 already has. A real app needs packages (\`dnf install\` on Amazon Linux), and package managers are safe to run twice by nature: installing what's installed does nothing.
- **Open the firewall.** Who may reach port 8080 from outside is decided by the instance's **security group**, in AWS, not on the server.
- **Handle secrets.** It doesn't write the password file, on purpose.
- **SELinux.** Amazon Linux 2023 ships with this extra layer of access rules switched to "permissive": it writes down what it would have refused, and refuses nothing. On a server where it is set to "enforcing", a service started from \`/opt\` can need more than file modes.
- **Many servers at once.** A fleet is usually started from a *launch template* that carries the user data, and bigger setups use tools made for the job (Ansible, AWS CloudFormation). The idea they're all built on is the one you practised: describe the end state, and change only what differs.

### What the practice server left out

It was close enough to learn on, and simpler in a few places: \`sudo\` never asks for a password, a new group membership counts at once, and "enabling" a service doesn't create the link file a real systemd makes. Its \`systemctl status\` shows fewer lines than the real one. And \`setup.sh\` never used \`~\` or \`$HOME\`, on purpose: under \`sudo\` those can still point to the home of whoever typed the command.

> **For the Developer Associate exam:** know that user data scripts run as root and, by default, only at the first boot; that their output is in \`/var/log/cloud-init-output.log\`; that user data is limited to 16 KB and is not a place for secrets; and that code on an instance should get AWS credentials from an IAM role attached through an instance profile, never from access keys stored on the instance.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: '`ls -l` shows `-rw-r----- 1 root studyapp ... app.env`. Who can read the file?', options: ['Everyone', 'Only root', 'root, and every account in the group `studyapp`. Nobody else', 'Only accounts in the group `studyapp`: root is locked out too'], answer: 2, explain: 'Owner `rw-`, group `r--`, others `---`. That is mode 640: root may change it, the group may read it, and everyone else gets nothing.' },
        { q: 'Someone runs `sudo chmod -R 640 /opt/studyapp`. What goes wrong?', options: ['Nothing: 640 is a safe mode', 'The folders lose their `x`, so nobody but root can go into them or reach the files inside', 'The files become programs', 'The owner of the files changes'], answer: 1, explain: 'On a folder, `x` means "may enter". `-R` gives folders and files the same mode, and they need different ones: folders 750, files 640, each with its own `find`.' },
        { q: 'A setup script with `set -e` contains the line `useradd --system studyapp`. What happens on its second run?', options: ['A second user called studyapp2 is created', 'Nothing: `useradd` notices and carries on', 'The user is deleted and created again', '`useradd` fails because the user exists, and the script stops there'], answer: 3, explain: 'Creating is an action that can\'t be done twice. Ask first: `if ! id -u studyapp > /dev/null 2>&1; then useradd ...; fi`.' },
        { q: 'A file has no `ENV=` line. You run `sed -i \'s/^ENV=.*/ENV=production/\' file`. What happens?', options: ['Nothing changes, there is no message, and the exit code is 0', 'The line `ENV=production` is added at the end', '`sed` prints "no match" and ends with exit code 1', 'The first line of the file is replaced'], answer: 0, explain: 'A substitution only changes lines that match, and `sed` doesn\'t report how many did. "Make sure the file says X" needs two cases: edit the line if it\'s there, add it if it isn\'t.' },
        { q: 'A setup script contains `echo "PORT=8080" >> /etc/studyapp/app.conf`. It is run three times. What is in the file?', options: ['One `PORT=8080` line: `>>` checks first', 'An error on the second run', 'Three `PORT=8080` lines', 'One line, because `>>` overwrites'], answer: 2, explain: '`>>` adds, every time, and nothing fails. This is the dangerous kind of command in a script: it works twice and does damage. Look first, with `grep -q`.' },
        { q: '`find . -name \'*.sh\' | xargs chmod 750` meets a file called `rotate logs.sh`. What does `chmod` receive?', options: ['The name `rotate logs.sh`', 'Two names, `./rotate` and `logs.sh`', 'Nothing: `xargs` skips names with spaces', 'An empty name'], answer: 1, explain: '`xargs` cuts its input at spaces. Use the pair `find ... -print0 | xargs -0 ...`: the paths are separated by a character that can\'t be in a file name.' },
        { q: 'You write a start script with a here-document, and the line `exec python3 -m http.server "$PORT"` must arrive in the file exactly as written. Which opening do you use?', options: ['`cat > start.sh <<EOF`', '`cat > start.sh <<-EOF`', '`cat > start.sh <<\'EOF\'`', '`cat > start.sh <<$EOF`'], answer: 2, explain: 'With the word in quotes, nothing inside the lines is filled in. Without quotes, Bash would replace `$PORT` with its value at the moment the file is written (or with nothing).' },
        { q: '`sudo systemctl start studyapp` printed nothing and ended with exit code 0. What do you know?', options: ['The app is running and will start at every boot', 'The app is running, but won\'t start at boot', 'Nothing was done, because the service wasn\'t enabled', 'systemd launched the service. Whether the app is running, you still have to ask: `systemctl status` or `is-active`'], answer: 3, explain: 'For a simple service, `start` reports success once the process was launched, even if the program couldn\'t be run. And starting says nothing about the next boot: that\'s `enable`.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'b7-ls', front: 'Read `drwxr-x--- root studyapp`', back: 'A folder (`d`). Owner root: everything. Group studyapp: list it and go in. Everyone else: nothing. As a number: 750.', tags: ['permissions'], difficulty: 'easy' },
        { id: 'b7-modes', front: 'The usual modes for a service\'s files, folders and scripts', back: 'Files **640**, folders **750**, scripts **750**, all owned by `root` with the service\'s group: the service can read and run them, and can\'t change them.', hint: 'r = 4, w = 2, x = 1', tags: ['permissions'], difficulty: 'medium' },
        { id: 'b7-chown', front: 'Give a folder and everything in it to root, group studyapp', back: '`sudo chown -R root:studyapp /opt/studyapp`', tags: ['permissions', 'chown'], difficulty: 'easy' },
        { id: 'b7-useradd', front: 'Create a system user for a service, only if it doesn\'t exist', back: '`if ! id -u studyapp > /dev/null 2>&1; then useradd --system --gid studyapp --shell /sbin/nologin studyapp; fi`', hint: 'the group first, with getent group', tags: ['accounts', 'safe to run twice'], difficulty: 'hard' },
        { id: 'b7-sed-i', front: '`sed -i` on Linux and on a Mac', back: 'Linux (GNU): `sed -i \'s/old/new/\' file`. Mac: `sed -i \'\' \'s/old/new/\' file`. Both understand `sed -i.bak ...`, which keeps the old file.', tags: ['sed'], difficulty: 'medium' },
        { id: 'b7-set', front: 'Make a settings file say `PORT=8080`, exactly once, whatever it said before', back: 'Three cases: the exact line is there (do nothing); a `PORT=` line is there (`sed -i "s|^PORT=.*|PORT=8080|" file`); no such line (`echo "PORT=8080" >> file`).', hint: 'grep -q answers through its exit code', tags: ['sed', 'safe to run twice'], difficulty: 'hard' },
        { id: 'b7-find', front: 'Every folder 750 and every file 640 under a folder', back: '`find DIR -type d -exec chmod 750 {} +` and `find DIR -type f -exec chmod 640 {} +`. Never `chmod -R` with one mode for both.', tags: ['find', 'permissions'], difficulty: 'medium' },
        { id: 'b7-xargs', front: '`find` into `xargs`, safe for names with spaces and for an empty list', back: '`find DIR -name \'*.sh\' -print0 | xargs -0 -r chmod 750`', hint: '-print0 and -0 go together; -r is for the day nothing is found', tags: ['find', 'xargs'], difficulty: 'hard' },
        { id: 'b7-heredoc', front: 'Write several lines to a file that belongs to root, from the terminal', back: '`sudo tee /etc/app/file > /dev/null <<EOF` … lines … `EOF`. With `<<\'EOF\'`, nothing in the lines is filled in.', hint: 'sudo cat > file fails: the > is yours', tags: ['here-documents', 'sudo'], difficulty: 'medium' },
        { id: 'b7-systemctl', front: 'Start a service now and at every boot, then check it from a script', back: '`systemctl enable --now NAME`, then `if systemctl is-active --quiet NAME; then ...`. After editing its unit file: `systemctl daemon-reload`, then `restart`.', tags: ['systemd'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 45,
      body: `Hand \`setup.sh\` to a real Amazon EC2 instance as its user data, log in without a key to see what it did, then run it a second time and after breaking something. You need the AWS command line and the admin sign-in from *Start here*. Everything you create here is deleted in the last step.

**\`setup.sh\` never runs on your own computer.** It's written for the server: a Mac has no \`useradd\` and no \`systemctl\`, and its \`sed\` and \`xargs\` differ. The commands below that start with \`aws\` run on your computer. The ones in step 5 and after run on the instance, in a terminal in your browser.

1. **The project folder.** The button at the bottom of this page downloads the finished script.

\`\`\`sh
mkdir -p ~/aws-study-projects/bash/first-day
cd ~/aws-study-projects/bash/first-day
\`\`\`

Move the downloaded \`setup.sh\` into this folder.

2. **Your Region.** Use the Region of your sign-in (if the second line prints nothing, write \`REGION=us-east-1\` instead of the first):

\`\`\`sh
REGION=$(aws configure get region)
echo "$REGION"
\`\`\`

3. **A role for the instance**, so that Session Manager can reach it. An IAM role says *who may use it* (here: the EC2 service) and *what it may do* (here: one AWS managed policy). The instance profile is the container that hands the role to an instance. The first command is a here-document, with the word in quotes because the lines are JSON and must arrive as written:

\`\`\`sh
cat > trust.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Principal": { "Service": "ec2.amazonaws.com" }, "Action": "sts:AssumeRole" }
  ]
}
EOF
aws iam create-role --role-name first-day-practice --assume-role-policy-document file://trust.json
aws iam attach-role-policy --role-name first-day-practice --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam create-instance-profile --instance-profile-name first-day-practice
aws iam add-role-to-instance-profile --instance-profile-name first-day-practice --role-name first-day-practice
\`\`\`

Run those twice and the \`create\` commands fail with "already exists": the AWS command line creates, it doesn't "make sure". You know what that means for a script.

4. **Launch one instance, with the script as its user data.** Same shape as Tutorial 6: the current Amazon Linux 2023 image by its public name, a small instance type, a \`Name\` tag. New are the instance profile and \`--user-data file://setup.sh\`, which sends the file along:

\`\`\`sh
ID=$(aws ec2 run-instances --region "$REGION" \\
  --image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \\
  --instance-type t3.micro \\
  --iam-instance-profile Name=first-day-practice \\
  --user-data file://setup.sh \\
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=first-day-practice}]' \\
  --query "Instances[0].InstanceId" --output text)
echo "$ID"
aws ec2 wait instance-status-ok --region "$REGION" --instance-ids "$ID"
\`\`\`

If the launch answers with an error about the instance profile, wait ten seconds and run it again: a new IAM role takes a moment to be known everywhere in AWS. If your account may not launch a \`t3.micro\`, use the instance type you found in step 2 of Tutorial 6's Build. The \`wait\` returns when the instance has passed its start-up checks, which takes a few minutes. If \`echo "$ID"\` prints nothing later on (a new terminal forgets variables), find the instance by its name, as in Tutorial 6.

There's no key pair and no security group in that command, on purpose. Nobody can log in to this server with SSH, and it gets the default security group, which lets nothing in from the internet unless you've changed it. The instance does get a public address, which is how its SSM Agent reaches AWS. (If the launch fails because your Region has no default VPC, \`aws ec2 create-default-vpc --region "$REGION"\` creates one.)

5. **Log in without a key.** In the AWS console, open *EC2*, choose *Instances*, select \`first-day-practice\`, choose **Connect**, pick **Session Manager**, and choose **Connect**. If Session Manager isn't offered yet, give the agent another minute or two and reload the page. A terminal opens in your browser. You're \`ssm-user\`, in a plain \`sh\`, so first:

\`\`\`sh
bash
cd ~
whoami
\`\`\`

6. **Read what happened before you arrived.** The script ran as root during the first boot, and what it printed is in the log:

\`\`\`sh
sudo tail -n 15 /var/log/cloud-init-output.log
systemctl status studyapp --no-pager
curl -s http://localhost:8080/
id studyapp
sudo ls -l /opt/studyapp /opt/studyapp/bin /etc/studyapp
sudo cat /etc/studyapp/app.conf
\`\`\`

Near the end of the log are the script's own lines: \`created group studyapp\`, the three \`set\` lines, and \`OK: studyapp is running on port 8080\`. (The very last line is not the script's: it is cloud-init, the program that runs user data, saying that it has finished.) \`curl\` answers with the page, served by a real web server this time. If \`systemctl\` says the unit could not be found, the script is still running or it failed: the log says which.

7. **The second run.** The instance can hand you its own user data. These are the two requests from the EC2 guide: the first asks the instance's metadata service for a short-lived token, the second uses it to fetch the user data:

\`\`\`sh
TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 21600")
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/user-data > setup.sh
chmod +x setup.sh
./setup.sh; echo "exit code: $?"
sudo ./setup.sh; echo "exit code: $?"
\`\`\`

The first run refuses and names \`sudo\`. The second prints one line, \`OK\`, and changes nothing. (If you skip the \`chmod +x\`, \`sudo ./setup.sh\` answers \`sudo: ./setup.sh: command not found\`. That is \`sudo\`'s way of saying the file isn't marked as runnable, not that it's missing.)

8. **Break it, and let the script repair it.** Three "quick fixes" by a colleague:

\`\`\`sh
sudo systemctl stop studyapp
sudo chmod 777 /opt/studyapp/public/index.html
sudo sed -i 's/^PORT=.*/PORT=9999/' /etc/studyapp/app.conf
sudo ./setup.sh; echo "exit code: $?"
curl -s http://localhost:8080/
sudo ls -l /opt/studyapp/public
\`\`\`

The script says \`set PORT=8080\` and \`OK\`, the page answers on 8080 again, and \`index.html\` is back to \`-rw-r-----\`.

9. **Optional: the reboot test.** \`sudo reboot\` ends your session. Wait a minute, connect again as in step 5, and ask \`systemctl is-active studyapp\`. It says \`active\`: that's \`enable\`, doing its job with nobody there. The script didn't run again: user data runs at the first boot only.

10. **Clean up.** Close the browser terminal. Back on your computer: terminate the instance, then remove the role and its profile (a role has to be taken out of the profile and freed of its policy before it can be deleted):

\`\`\`sh
aws ec2 terminate-instances --region "$REGION" --instance-ids "$ID"
aws ec2 wait instance-terminated --region "$REGION" --instance-ids "$ID"
aws iam remove-role-from-instance-profile --instance-profile-name first-day-practice --role-name first-day-practice
aws iam delete-instance-profile --instance-profile-name first-day-practice
aws iam detach-role-policy --role-name first-day-practice --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam delete-role --role-name first-day-practice
aws ec2 describe-instances --region "$REGION" --filters "Name=tag:Name,Values=first-day-practice" --query "Reservations[].Instances[].[InstanceId, State.Name]" --output text
\`\`\`

The last command should say \`terminated\` (the line disappears by itself later). The instance's disk was deleted with it.

11. **Push \`setup.sh\` to GitHub** with a README that shows a first run, a second run and a repair. The script holds no account number, no IDs and no keys.

**Cost.** On a new account, the instance's time is paid from your Free Tier credits while they last. Without credits, at the time of writing (November 2026) a \`t3.micro\` costs about one US cent an hour in \`us-east-1\` (today's prices are on the [EC2 On-Demand pricing page](https://aws.amazon.com/ec2/pricing/on-demand/)), and AWS also bills by the hour for its public IP address and by the month for its disk; for the hour this exercise takes, that's a few cents at most. The IAM role and the instance profile cost nothing, and Session Manager has no extra charge for EC2 instances. What costs money is forgetting step 10.`,
      downloads: [
        { label: 'Download setup.sh', filename: 'setup.sh', content: () => SETUP_SOLUTION },
      ],
      checklist: [
        'The log on the instance shows the script\'s own lines, the last of them "OK: studyapp is running on port 8080"',
        'I logged in through Session Manager, with no key pair and no open port',
        'A second run printed only the OK line, and `./setup.sh` without sudo refused',
        'After I broke three things, one run put them back and the page answered on port 8080',
        'I terminated the instance and deleted the role and the instance profile',
        'setup.sh is on GitHub',
      ],
    },
  ],
};

export default tutorial;
