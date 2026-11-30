// In-memory file system for the practice shell. Paths are Unix-style; every
// node keeps a modification time so `ls -l` and `find -mtime` have something
// to show, and a mode, an owner and a group so permissions can be taught.
// Nothing here touches the learner's real computer.
//
// Two kinds of scenario:
//  - the usual one: everything belongs to the learner and nothing is refused;
//  - "server mode" (the scenario has a `system` key): the system folders belong
//    to root and, while a command line runs, file permissions are enforced for
//    everyone but root. Code that calls the file system outside shell.run()
//    (checks, the editor, Tab completion) is never refused.

export const HOME = '/home/learner';

const now = () => Date.now();

const LEARNER = { user: 'learner', group: 'learner', groups: ['learner'], root: false };
const ROOT = { user: 'root', group: 'root', groups: ['root'], root: true };

const dirNode = (who, mode = 0o755) => ({ type: 'dir', children: {}, mtime: now(), mode, owner: who.user, group: who.group });
const fileNode = (who, content = '', mode = 0o644) => ({ type: 'file', content, mtime: now(), mode, owner: who.user, group: who.group });

const SHIFT = { u: 6, g: 3, o: 0 };
const BIT = { r: 4, w: 2, x: 1 };

export class FsError extends Error {}

export class VirtualFs {
  constructor({ server = false } = {}) {
    this.server = server;
    // True while a command line runs (shell.run); only then is anything refused
    this.enforcing = false;
    // Who is acting: new files and folders belong to them, and in server mode
    // their permissions are the ones checked. `sudo` swaps this for one command.
    this.who = { ...LEARNER };
    this.root = dirNode(server ? ROOT : LEARNER);
    this.cwd = HOME;
    const base = ['/home', HOME, '/tmp', '/var', '/var/log', '/etc', '/usr', '/usr/bin', '/bin'];
    if (server) base.push('/root', '/opt', '/etc/systemd', '/etc/systemd/system');
    for (const d of base) this.seedDir(d);
    if (server) {
      this.node('/tmp').mode = 0o1777;
      this.node(HOME).mode = 0o700;
      this.node('/root').mode = 0o550;
    }
  }

  // Who a seeded path belongs to: the learner under their home folder, and in
  // server mode root everywhere else
  seedOwner(abs) {
    return !this.server || abs === HOME || abs.startsWith(`${HOME}/`) ? LEARNER : ROOT;
  }

  // Makes a folder and the folders above it, the way a scenario describes them
  // (no permission is asked). `spec` sets the last folder's mode, owner, group, mtime.
  seedDir(abs, spec = {}) {
    let cur = this.root;
    let path = '';
    for (const part of abs.split('/').filter(Boolean)) {
      path += `/${part}`;
      if (!cur.children[part]) cur.children[part] = dirNode(this.seedOwner(path));
      else if (cur.children[part].type !== 'dir') throw new FsError(`cannot create directory '${abs}': Not a directory`);
      cur = cur.children[part];
    }
    for (const key of ['mode', 'owner', 'group', 'mtime']) if (spec[key] !== undefined) cur[key] = spec[key];
    return cur;
  }

  // Seed from { 'path': 'content' | { content, mtime, mode, owner, group }
  //   | { dir: true, mode, owner, group } | null (empty dir) }.
  // Relative paths are under the home directory.
  load(files = {}) {
    for (const [path, spec] of Object.entries(files)) {
      const abs = this.resolve(path.startsWith('/') ? path : `${HOME}/${path}`);
      if (spec === null || (typeof spec === 'object' && spec.dir)) {
        this.seedDir(abs, spec || {});
        continue;
      }
      const { content = '', mtime, mode, owner, group } = typeof spec === 'string' ? { content: spec } : spec;
      const parent = this.seedDir(parentOf(abs));
      const name = baseOf(abs);
      let node = parent.children[name];
      if (node?.type === 'dir') throw new FsError(`${path}: Is a directory`);
      if (node) {
        node.content = content;
        node.mtime = now();
      } else {
        node = parent.children[name] = fileNode(this.seedOwner(abs), content);
      }
      parent.mtime = now();
      if (mtime !== undefined) node.mtime = mtime;
      if (mode !== undefined) node.mode = mode;
      if (owner !== undefined) node.owner = owner;
      if (group !== undefined) node.group = group;
    }
  }

  resolve(path, base = this.cwd) {
    if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
    const parts = (path.startsWith('/') ? path : `${base}/${path}`).split('/');
    const out = [];
    for (const p of parts) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return '/' + out.join('/');
  }

  node(path) {
    const abs = this.resolve(path);
    let cur = this.root;
    for (const part of abs.split('/').filter(Boolean)) {
      if (cur.type !== 'dir' || !cur.children[part]) return null;
      cur = cur.children[part];
    }
    return cur;
  }

  exists(path) { return !!this.node(path); }
  isDir(path) { return this.node(path)?.type === 'dir'; }
  isFile(path) { return this.node(path)?.type === 'file'; }

  // What a check reads: { type, mode: '640', owner, group, size } ('1777' with the sticky bit)
  stat(path) {
    const n = this.node(path);
    if (!n) return null;
    return { type: n.type, mode: (n.mode & 0o7777).toString(8).padStart(3, '0'), owner: n.owner, group: n.group, size: n.type === 'file' ? n.content.length : 4096 };
  }

  // ------------------------------------------------------------------
  // Permissions
  // ------------------------------------------------------------------

  // True when the next operation has to ask: server mode, a command line is
  // running, and the one acting is not root
  restricted() {
    return this.server && this.enforcing && !this.who.root;
  }

  // Runs fn with nothing refused (the shell's own bookkeeping, e.g. the system log)
  unrestricted(fn) {
    const was = this.enforcing;
    this.enforcing = false;
    try { return fn(); } finally { this.enforcing = was; }
  }

  // Does `node` give `who` this right ('r', 'w' or 'x')? The owner's three
  // bits decide for the owner, the group's for its members, the last three for
  // everyone else. root may do anything, except run a file nobody may run.
  access(node, want, who = this.who) {
    if (who.root) return want !== 'x' || node.type === 'dir' || !!(node.mode & 0o111);
    const cls = node.owner === who.user ? 'u' : who.groups.includes(node.group) ? 'g' : 'o';
    return !!((node.mode >> SHIFT[cls]) & BIT[want]);
  }

  // Can `who` get as far as `path`? Every folder on the way needs x.
  reach(path, who = this.who) {
    let cur = this.root;
    for (const part of this.resolve(path).split('/').filter(Boolean)) {
      if (cur.type !== 'dir') return true;
      if (!this.access(cur, 'x', who)) return false;
      cur = cur.children[part];
      if (!cur) return true;
    }
    return true;
  }

  // The whole answer for one path: it exists, `who` can get to it, and it
  // grants the right. Never depends on enforcement: `test -w` and checks use it.
  can(path, want, who = this.who) {
    const n = this.node(path);
    return !!n && this.reach(path, who) && this.access(n, want, who);
  }

  // For commands: is this operation refused right now? Without `want`, only
  // the way to the path is checked.
  denied(path, want) {
    if (!this.restricted()) return false;
    if (!this.reach(path)) return true;
    const n = this.node(path);
    return !!(want && n && !this.access(n, want));
  }

  // ------------------------------------------------------------------
  // Reading and writing
  // ------------------------------------------------------------------

  read(path) {
    if (this.denied(path)) throw new FsError(`${path}: Permission denied`);
    const n = this.node(path);
    if (!n) throw new FsError(`${path}: No such file or directory`);
    if (n.type === 'dir') throw new FsError(`${path}: Is a directory`);
    if (this.denied(path, 'r')) throw new FsError(`${path}: Permission denied`);
    return n.content;
  }

  write(path, content, { append = false } = {}) {
    const abs = this.resolve(path);
    if (this.denied(abs)) throw new FsError(`${path}: Permission denied`);
    const parent = this.node(parentOf(abs));
    if (!parent || parent.type !== 'dir') throw new FsError(`${path}: No such file or directory`);
    const name = baseOf(abs);
    const existing = parent.children[name];
    if (existing?.type === 'dir') throw new FsError(`${path}: Is a directory`);
    if (existing) {
      if (this.denied(abs, 'w')) throw new FsError(`${path}: Permission denied`);
      existing.content = append ? existing.content + content : content;
      existing.mtime = now();
    } else {
      // A new file is an entry in its folder: the folder is what must be writable
      if (this.restricted() && !this.access(parent, 'w')) throw new FsError(`${path}: Permission denied`);
      parent.children[name] = fileNode(this.who, content);
    }
    parent.mtime = now();
  }

  touch(path) {
    const n = this.node(path);
    const refused = () => new FsError(`cannot touch '${path}': Permission denied`);
    if (this.denied(path)) throw refused();
    if (n) {
      if (this.restricted() && n.owner !== this.who.user && !this.access(n, 'w')) throw refused();
      n.mtime = now();
      return;
    }
    const parent = this.node(parentOf(this.resolve(path)));
    if (parent?.type === 'dir' && this.restricted() && !this.access(parent, 'w')) throw refused();
    try {
      this.write(path, '');
    } catch (e) {
      if (e instanceof FsError) throw new FsError(`cannot touch '${e.message.replace(/: ([^:]*)$/, "': $1")}`);
      throw e;
    }
  }

  mkdir(path, { parents = false } = {}) {
    const abs = this.resolve(path);
    let cur = this.root;
    const parts = abs.split('/').filter(Boolean);
    // The folder named in a "Permission denied": the first one that could not be made
    const shown = (i) => {
      if (path.startsWith('/')) return `/${parts.slice(0, i + 1).join('/')}`;
      const given = path.replace(/\/+$/, '').split('/');
      const cut = parts.length - 1 - i;
      return cut > 0 && cut < given.length ? given.slice(0, given.length - cut).join('/') : path;
    };
    parts.forEach((part, i) => {
      const last = i === parts.length - 1;
      if (this.restricted() && !this.access(cur, 'x')) throw new FsError(`cannot create directory '${shown(i)}': Permission denied`);
      if (!cur.children[part]) {
        if (!last && !parents) throw new FsError(`cannot create directory '${path}': No such file or directory`);
        if (this.restricted() && !this.access(cur, 'w')) throw new FsError(`cannot create directory '${shown(i)}': Permission denied`);
        cur.children[part] = dirNode(this.who);
      } else if (cur.children[part].type !== 'dir') {
        throw new FsError(`cannot create directory '${path}': Not a directory`);
      } else if (last && !parents) {
        throw new FsError(`cannot create directory '${path}': File exists`);
      }
      cur = cur.children[part];
    });
  }

  list(path) {
    if (this.denied(path)) throw new FsError(`cannot access '${path}': Permission denied`);
    const n = this.node(path);
    if (!n) throw new FsError(`cannot access '${path}': No such file or directory`);
    if (n.type === 'file') return [baseOf(this.resolve(path))];
    if (this.denied(path, 'r')) throw new FsError(`cannot open directory '${path}': Permission denied`);
    return Object.keys(n.children).sort();
  }

  // May the one acting add or remove a name in this folder? (w on the folder;
  // in a sticky folder such as /tmp, only your own files)
  mayUnlink(parent, node) {
    if (!this.restricted()) return true;
    if (!this.access(parent, 'w')) return false;
    return !(parent.mode & 0o1000) || node.owner === this.who.user || parent.owner === this.who.user;
  }

  remove(path, { recursive = false } = {}) {
    const abs = this.resolve(path);
    const refused = () => new FsError(`cannot remove '${path}': Permission denied`);
    if (this.denied(abs)) throw refused();
    const n = this.node(abs);
    if (!n) throw new FsError(`cannot remove '${path}': No such file or directory`);
    if (n.type === 'dir' && !recursive) throw new FsError(`cannot remove '${path}': Is a directory`);
    if (abs === '/') throw new FsError(`it is dangerous to operate recursively on '/'`);
    const parent = this.node(parentOf(abs));
    if (!this.mayUnlink(parent, n)) throw refused();
    // Emptying a folder first needs w and x on that folder too
    if (n.type === 'dir' && Object.keys(n.children).length && this.restricted() && !(this.access(n, 'w') && this.access(n, 'x'))) throw refused();
    delete parent.children[baseOf(abs)];
  }

  // cp: a new copy belongs to whoever made it, and its mode is the source's
  // less what the umask (022) holds back and without setuid, setgid or the
  // sticky bit. Copying onto an existing file replaces its content and leaves
  // its owner and mode alone. In a folder copied with -r, a file or folder the
  // one acting may not read is left out, and onDenied(path, 'file' | 'dir')
  // hears about it (path as it would be written under `src`).
  copy(src, dest, { recursive = false, onDenied } = {}) {
    if (this.denied(src)) throw new FsError(`cannot stat '${src}': Permission denied`);
    const from = this.node(src);
    if (!from) throw new FsError(`cannot stat '${src}': No such file or directory`);
    if (from.type === 'dir' && !recursive) throw new FsError(`-r not specified; omitting directory '${src}'`);
    if (this.denied(src, 'r')) throw new FsError(`cannot open '${src}' for reading: Permission denied`);
    let target = this.resolve(dest);
    if (this.isDir(target)) target = `${target}/${baseOf(this.resolve(src))}`;
    const parent = this.node(parentOf(target));
    if (!parent || parent.type !== 'dir') throw new FsError(`cannot create '${dest}': No such file or directory`);
    const name = baseOf(target);
    const existing = parent.children[name];
    const refused = () => new FsError(`cannot create ${from.type === 'dir' ? 'directory' : 'regular file'} '${dest}': Permission denied`);
    if (this.denied(target)) throw refused();
    if (existing?.type === 'file' && from.type === 'file') {
      if (existing === from) throw new FsError(`'${src}' and '${dest}' are the same file`);
      if (this.denied(target, 'w')) throw refused();
      existing.content = from.content;
      existing.mtime = now();
      return;
    }
    if (this.restricted() && !this.access(parent, 'w')) throw refused();
    const restricted = this.restricted();
    const shownSrc = src.replace(/\/+$/, '') || '/';
    const claimed = (node) => ({ mode: node.mode & 0o777 & ~0o022, owner: this.who.user, group: this.who.group });
    const clone = (node, shown) => {
      if (node.type === 'file') {
        if (restricted && !this.access(node, 'r')) { onDenied?.(shown, 'file'); return null; }
        return { ...node, ...claimed(node) };
      }
      if (restricted && !(this.access(node, 'r') && this.access(node, 'x'))) { onDenied?.(shown, 'dir'); return null; }
      const dir = { ...node, ...claimed(node), children: {} };
      for (const [child, inner] of Object.entries(node.children)) {
        const made = clone(inner, `${shown === '/' ? '' : shown}/${child}`);
        if (made) dir.children[child] = made;
      }
      return dir;
    };
    const copy = clone(from, shownSrc);
    if (!copy) return;
    copy.mtime = now();
    parent.children[name] = copy;
  }

  // mv: the same file under a new name, so owner and mode stay
  move(src, dest) {
    const from = this.resolve(src);
    const node = this.node(from);
    if (!node) throw new FsError(`cannot stat '${src}': No such file or directory`);
    if (from === '/') throw new FsError(`it is dangerous to operate recursively on '/'`);
    let target = this.resolve(dest);
    if (this.isDir(target)) target = `${target}/${baseOf(from)}`;
    if (target === from) throw new FsError(`'${src}' and '${dest}' are the same file`);
    if (target.startsWith(`${from}/`)) throw new FsError(`cannot move '${src}' to a subdirectory of itself, '${dest}'`);
    const toParent = this.node(parentOf(target));
    if (!toParent || toParent.type !== 'dir') throw new FsError(`cannot create '${dest}': No such file or directory`);
    const fromParent = this.node(parentOf(from));
    const refused = () => new FsError(`cannot move '${src}' to '${dest}': Permission denied`);
    if (this.denied(from) || this.denied(target) || !this.mayUnlink(fromParent, node)) throw refused();
    if (this.restricted() && !this.access(toParent, 'w')) throw refused();
    delete fromParent.children[baseOf(from)];
    toParent.children[baseOf(target)] = node;
    node.mtime = now();
  }

  // Every path under `path` (itself included), depth first. A folder the one
  // acting may not open is listed but not entered; onDenied(path) hears about
  // it. maxDepth: how far down to go (0: only `path` itself); a folder at that
  // depth is listed and never opened, so it is never refused either.
  walk(path, { onDenied, maxDepth = Infinity } = {}, depth = 0) {
    const abs = this.resolve(path);
    const n = this.node(abs);
    if (!n) throw new FsError(`'${path}': No such file or directory`);
    const out = [{ path: abs, node: n }];
    if (n.type === 'dir' && depth < maxDepth) {
      if (this.restricted() && !(this.access(n, 'r') && this.access(n, 'x'))) {
        onDenied?.(abs);
        return out;
      }
      for (const name of Object.keys(n.children).sort()) {
        out.push(...this.walk(abs === '/' ? `/${name}` : `${abs}/${name}`, { onDenied, maxDepth }, depth + 1));
      }
    }
    return out;
  }

  // Bytes in a file or a whole tree (what `du` reports)
  size(path) {
    return this.walk(path).reduce((sum, { node }) => sum + (node.type === 'file' ? node.content.length : 0), 0);
  }
}

export const parentOf = (abs) => abs.replace(/\/[^/]*$/, '') || '/';
export const baseOf = (abs) => abs.split('/').filter(Boolean).pop() || '/';

// Shell-style wildcard (* ? [abc]) to a regular expression
export const globToRegex = (glob) => {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '\\' && i + 1 < glob.length) re += glob[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else if (c === '[') {
      const end = glob.indexOf(']', i + 1);
      if (end === -1) re += '\\[';
      else {
        re += '[' + glob.slice(i + 1, end).replace(/^!/, '^') + ']';
        i = end;
      }
    } else re += c.replace(/[.+^${}()|\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
};

export const hasGlob = (s) => /[*?[]/.test(s);
