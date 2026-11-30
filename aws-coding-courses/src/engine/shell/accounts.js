// Pretend user and group accounts for the practice shell (id, getent,
// groupadd, useradd, usermod, sudo -u, chown). No real system is involved.
//
// In server mode (the scenario has a `system` key) /etc/passwd and /etc/group
// on the pretend disk are the source of truth, in the real format:
//   name:x:uid:gid:comment:home:shell        name:x:gid:member,member
// Other scenarios keep the same two texts in memory, with root and learner.

const SERVER_PASSWD = [
  'root:x:0:0:root:/root:/bin/bash',
  'nobody:x:65534:65534:Kernel Overflow User:/:/sbin/nologin',
  'learner:x:1000:1000::/home/learner:/bin/bash',
];
const SERVER_GROUP = ['root:x:0:', 'wheel:x:10:learner', 'nobody:x:65534:', 'learner:x:1000:'];
const PLAIN_PASSWD = ['root:x:0:0:root:/root:/bin/bash', 'learner:x:1000:1000::/home/learner:/bin/bash'];
const PLAIN_GROUP = ['root:x:0:', 'learner:x:1000:'];

const FILES = { passwd: '/etc/passwd', group: '/etc/group' };
const rows = (text) => text.split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split(':'));

export class AccountError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

export class Accounts {
  /** system: { users: [{ name, group, groups, home, shell, system, uid, comment }], groups: [{ name, system, gid, members }] } */
  constructor(fs, system) {
    this.fs = fs;
    this.server = !!system;
    this.mem = { passwd: `${PLAIN_PASSWD.join('\n')}\n`, group: `${PLAIN_GROUP.join('\n')}\n` };
    if (this.server) {
      this.save('passwd', `${SERVER_PASSWD.join('\n')}\n`);
      this.save('group', `${SERVER_GROUP.join('\n')}\n`);
    }
    for (const g of system?.groups || []) this.addGroup(g.name, g);
    for (const u of system?.users || []) {
      // A scenario may name a user's group without listing it
      if (u.group !== undefined && !this.group(String(u.group))) this.addGroup(String(u.group), { system: u.system });
      this.addUser(u.name, u);
    }
  }

  text(which) {
    return this.server ? this.fs.node(FILES[which])?.content ?? '' : this.mem[which];
  }

  save(which, text) {
    if (!this.server) { this.mem[which] = text; return; }
    const node = this.fs.node(FILES[which]);
    if (node) node.content = text;
    else this.fs.load({ [FILES[which]]: { content: text, mode: 0o644, owner: 'root', group: 'root' } });
  }

  // ------------------------------------------------------------------
  // Reading
  // ------------------------------------------------------------------
  groups() {
    return rows(this.text('group')).map(([name, , gid, members = '']) => ({ name, gid: Number(gid), members: members.split(',').filter(Boolean) }));
  }

  // By name, or by number written as text ("0")
  group(name) {
    return this.groups().find((g) => g.name === name) ?? (/^\d+$/.test(name) ? this.groups().find((g) => g.gid === Number(name)) : undefined) ?? null;
  }

  users() {
    const groups = this.groups();
    return rows(this.text('passwd')).map(([name, , uid, gid, comment = '', home = '', shell = '']) => {
      const primary = groups.find((g) => g.gid === Number(gid))?.name ?? String(gid);
      const others = groups.filter((g) => g.members.includes(name) && g.name !== primary).map((g) => g.name);
      return { name, uid: Number(uid), gid: Number(gid), group: primary, groups: [primary, ...others], home, shell, comment };
    });
  }

  user(name) {
    return this.users().find((u) => u.name === name) ?? (/^\d+$/.test(name) ? this.users().find((u) => u.uid === Number(name)) : undefined) ?? null;
  }

  // The identity the file system checks: { user, group, groups, root }
  who(name) {
    const u = this.user(name);
    return u ? { user: u.name, group: u.group, groups: [...u.groups], root: u.uid === 0 } : null;
  }

  passwdLine(name) {
    return this.text('passwd').split('\n').find((line) => line.startsWith(`${name}:`)) ?? null;
  }

  groupLine(name) {
    return this.text('group').split('\n').find((line) => line.startsWith(`${name}:`)) ?? null;
  }

  // ------------------------------------------------------------------
  // Changing (the commands check for root; these only keep the books)
  // ------------------------------------------------------------------

  // A free number: system accounts count down from 999, the others up from 1000
  freeId(taken, system) {
    if (system) {
      for (let id = 999; id > 200; id--) if (!taken.includes(id)) return id;
    }
    const regular = taken.filter((id) => id >= 1000 && id < 60000);
    return regular.length ? Math.max(...regular) + 1 : 1000;
  }

  addGroup(name, { system = false, gid, members = [] } = {}) {
    if (this.group(name)) throw new AccountError(`group '${name}' already exists`, 9);
    const id = gid ?? this.freeId(this.groups().map((g) => g.gid), system);
    this.save('group', `${this.text('group')}${name}:x:${id}:${members.join(',')}\n`);
    return id;
  }

  addUser(name, { system = false, uid, group, groups = [], home, shell, comment = '' } = {}) {
    if (this.passwdLine(name)) throw new AccountError(`user '${name}' already exists`, 9);
    let primary;
    if (group !== undefined) {
      primary = this.group(String(group));
      if (!primary) throw new AccountError(`group '${group}' does not exist`, 6);
    } else if (this.group(name)) {
      throw new AccountError(`group ${name} exists - if you want to add this user to that group, use -g.`, 9);
    }
    for (const g of groups) if (!this.group(g)) throw new AccountError(`group '${g}' does not exist`, 6);
    const id = uid ?? this.freeId(this.users().map((u) => u.uid), system);
    if (!primary) {
      // No group named: one of the same name is made, with the same number when it is free
      const taken = this.groups().map((g) => g.gid);
      this.addGroup(name, { system, gid: taken.includes(id) ? undefined : id });
      primary = this.group(name);
    }
    this.save('passwd', `${this.text('passwd')}${name}:x:${id}:${primary.gid}:${comment}:${home ?? `/home/${name}`}:${shell ?? '/bin/bash'}\n`);
    for (const g of groups) this.addToGroup(name, g);
    return id;
  }

  // usermod -aG group user: one more group, the others kept
  addToGroup(user, group) {
    if (!this.passwdLine(user)) throw new AccountError(`user '${user}' does not exist`, 6);
    const g = this.group(group);
    if (!g) throw new AccountError(`group '${group}' does not exist`, 6);
    if (g.members.includes(user)) return;
    const text = this.text('group').split('\n').map((line) => {
      if (!line.startsWith(`${g.name}:`)) return line;
      const parts = line.split(':');
      parts[3] = [...g.members, user].join(',');
      return parts.join(':');
    }).join('\n');
    this.save('group', text);
  }
}
