// Tutorial 7's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (doing nothing, the starter, the
// classic mistakes) and right answers written in other styles, which must.
// Each case: [step id, what it is, the verdict expected, the commands or the file's text].
import { describe, it, expect } from 'vitest';
import { Shell } from '../../../engine/shell/shell';
import tutorial, * as T from './07-first-day-new-server';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (script, from, to) => {
  if (!script.includes(from)) throw new Error(`"${from}" is not in the script`);
  return script.split(from).join(to);
};
const verdictOf = (v) => (v === true ? 'PASS' : v === null ? 'NULL' : `FAIL: ${v}`);
const judge = (s, shell, result) => verdictOf(s.check({ shell, fs: shell.fs, aws: shell.aws, result, history: shell.history }));

// A terminal step: the commands are typed one after the other, and the step's
// check gives its verdict on the last one
const typed = (id, commands) => {
  const s = step(id);
  const shell = new Shell(s.scenario());
  let result;
  for (const command of [].concat(commands)) result = shell.run(command);
  return judge(s, shell, result);
};

// An editor step: the file goes into a fresh practice server and the Run button's command runs
const edited = (id, text, command) => {
  const s = step(id);
  const shell = new Shell(s.scenario());
  const [file] = s.files;
  shell.fs.write(file.path, text);
  shell.fs.node(file.path).mode = 0o755;
  const result = shell.run(command || file.runCommand);
  return judge(s, shell, result);
};

const lines = (id) => step(id).solution.split('\n');
const ENV = '/etc/studyapp/app.env';
const CONF = '/etc/studyapp/app.conf';
const UNIT = '/etc/systemd/system/studyapp.service';
const START = '/opt/studyapp/bin/start.sh';
const GROUPADD = 'sudo groupadd --system studyapp';
const USERADD = 'sudo useradd --system --gid studyapp --home-dir /opt/studyapp --shell /sbin/nologin studyapp';
const LOG = ['sudo mkdir -p /var/log/studyapp', 'sudo chown studyapp:studyapp /var/log/studyapp', 'sudo chmod 750 /var/log/studyapp'];
const SED_PORT = `sudo sed -i 's/^PORT=.*/PORT=8080/' ${CONF}`;
const SED_DIR = `sudo sed -i 's|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|' ${CONF}`;
const ADD_ENV = `echo "ENV=production" | sudo tee -a ${CONF} > /dev/null`;
const ADD_ENV_ONCE = `grep -q '^ENV=' ${CONF} || ${ADD_ENV}`;
const CHOWN_TREE = 'sudo chown -R root:studyapp /opt/studyapp';
const DIRS = 'sudo find /opt/studyapp -type d -exec chmod 750 {} +';
const FILES = 'sudo find /opt/studyapp -type f -exec chmod 640 {} +';
const HERE = step('here-doc').solution;
// The same, with the tee -a of the step before: it adds to the file instead of replacing it
const HERE_APPEND = swap(HERE, 'sudo tee /etc', 'sudo tee -a /etc');
const RUNNING = [`sudo chmod 750 ${START}`, 'sudo systemctl enable --now studyapp'];
const DEAD = ['sudo systemctl start studyapp', 'systemctl status studyapp'];

const TERMINAL = [
  // ---------------- permissions
  ['permissions', 'solution', 'PASS', step('permissions').solution],
  ['permissions', 'do nothing', 'NULL', 'ls'],
  ['permissions', 'only looking', 'NULL', ['ls -l /etc/studyapp/app.env', 'ls -ld /opt/studyapp', `cat ${ENV}`]],
  ['permissions', 'mistake: no sudo', 'FAIL', `chmod 640 ${ENV}`],
  ['permissions', 'mistake: 600, the group is shut out', 'FAIL', [`sudo chmod 600 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'mistake: 644, others still read', 'FAIL', [`sudo chmod 644 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'mistake: 660, the group may write', 'FAIL', [`sudo chmod 660 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'mistake: 641', 'FAIL', [`sudo chmod 641 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'mistake: 240, the owner can no longer read', 'FAIL', [`sudo chmod 240 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'mistake: the owner changed too', 'FAIL', [`sudo chown learner ${ENV}`, `chmod 640 ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'right mode, not shown yet', 'FAIL', `sudo chmod 640 ${ENV}`],
  ['permissions', 'style: letters, exact', 'PASS', [`sudo chmod u=rw,g=r,o= ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'style: letters, taking away', 'PASS', [`sudo chmod o-rw,g-w ${ENV}`, `ls -l ${ENV}`]],
  ['permissions', 'style: the whole folder listed', 'PASS', [`sudo chmod 0640 ${ENV}`, 'ls -l /etc/studyapp']],
  // ---------------- owners
  ['owners', 'solution', 'PASS', step('owners').solution],
  ['owners', 'do nothing', 'NULL', 'ls'],
  ['owners', 'only the lesson\'s questions', 'NULL', ['getent passwd learner', 'getent passwd studyapp; echo "exit code: $?"', 'id studyapp']],
  ['owners', 'mistake: no sudo', 'FAIL', 'groupadd --system studyapp'],
  ['owners', 'the group only, so far', 'NULL', GROUPADD],
  ['owners', 'mistake: useradd names a group that is not there', 'FAIL', USERADD],
  ['owners', 'mistake: an ordinary user', 'FAIL', ['sudo groupadd studyapp', 'sudo useradd --gid studyapp --home-dir /opt/studyapp --shell /sbin/nologin studyapp']],
  ['owners', 'mistake: a shell to log in with', 'FAIL', [GROUPADD, 'sudo useradd --system --gid studyapp --home-dir /opt/studyapp studyapp']],
  ['owners', 'mistake: another home', 'FAIL', [GROUPADD, 'sudo useradd --system --gid studyapp --shell /sbin/nologin studyapp']],
  ['owners', 'the account only, so far', 'FAIL', [GROUPADD, USERADD]],
  ['owners', 'mistake: the app owns its password file', 'FAIL', [GROUPADD, USERADD, `sudo chown studyapp:studyapp ${ENV}`, ...LOG]],
  ['owners', 'mistake: the mode of app.env opened up again', 'FAIL', [GROUPADD, USERADD, `sudo chown root:studyapp ${ENV}`, `sudo chmod 644 ${ENV}`, ...LOG]],
  ['owners', 'mistake: no log folder', 'FAIL', [GROUPADD, USERADD, `sudo chown root:studyapp ${ENV}`]],
  ['owners', 'mistake: the log folder is still root\'s', 'FAIL', [GROUPADD, USERADD, `sudo chown root:studyapp ${ENV}`, 'sudo mkdir /var/log/studyapp']],
  ['owners', 'mistake: the log folder is 755', 'FAIL', [GROUPADD, USERADD, `sudo chown root:studyapp ${ENV}`, 'sudo mkdir /var/log/studyapp', 'sudo chown studyapp:studyapp /var/log/studyapp']],
  ['owners', 'style: short options, :group', 'PASS', ['sudo groupadd -r studyapp', 'sudo useradd -r -g studyapp -d /opt/studyapp -s /sbin/nologin studyapp', `sudo chown :studyapp ${ENV}`, ...LOG]],
  ['owners', 'style: useradd makes the group of the same name', 'PASS', ['sudo useradd --system --home-dir /opt/studyapp --shell /sbin/nologin studyapp', `sudo chown root:studyapp ${ENV}`, ...LOG]],
  ['owners', 'style: owner with a trailing colon', 'PASS', [GROUPADD, USERADD, `sudo chown root:studyapp ${ENV}`, 'sudo mkdir /var/log/studyapp', 'sudo chown studyapp: /var/log/studyapp', 'sudo chmod u=rwx,g=rx,o= /var/log/studyapp']],
  ['owners', 'style: chgrp, mkdir -m', 'PASS', [GROUPADD, USERADD, `sudo chgrp studyapp ${ENV}`, 'sudo mkdir -m 750 /var/log/studyapp', 'sudo chown studyapp:studyapp /var/log/studyapp']],
  ['owners', 'after it: a colleague added to the group', 'PASS', [...lines('owners'), 'sudo usermod -aG studyapp learner', `cat ${ENV}`]],
  // ---------------- sed
  ['sed', 'solution', 'PASS', step('sed').solution],
  ['sed', 'do nothing', 'NULL', 'ls'],
  ['sed', 'only cat', 'NULL', `cat ${CONF}`],
  ['sed', 'mistake: the value, not the name', 'FAIL', `sed 's/3000/8080/' ${CONF}`],
  ['sed', 'mistake: a pattern that matches nothing', 'FAIL', `sed 's/^port=.*/PORT=8080/' ${CONF}`],
  ['sed', 'mistake: only the changed line', 'FAIL', `sed -n 's/^PORT=.*/PORT=8080/p' ${CONF}`],
  ['sed', 'mistake: the comments dropped too', 'FAIL', `sed -e 's/^PORT=.*/PORT=8080/' -e '/^#/d' ${CONF}`],
  ['sed', 'mistake: another line changed too', 'FAIL', `sed -e 's/^PORT=.*/PORT=8080/' -e 's/debug/info/' ${CONF}`],
  ['sed', 'mistake: the file itself was changed', 'FAIL', `sudo sed -i 's/^PORT=.*/PORT=8080/' ${CONF}`],
  ['sed', 'mistake: no closing separator', 'FAIL', `sed 's/^PORT=.*/PORT=8080' ${CONF}`],
  ['sed', 'the lesson\'s own example of a command sed refuses', 'NULL', `sed 's/^LOG_DIR=.*/LOG_DIR=/var/log/studyapp/' ${CONF}`],
  ['sed', 'mistake: one slash too many in the port command', 'FAIL', `sed 's/^PORT=.*/PORT=8080//' ${CONF}`],
  ['sed', 'another lesson command', 'NULL', `sed 's/debug/info/' ${CONF}`],
  ['sed', 'style: the old value in the pattern', 'PASS', `sed 's/^PORT=3000$/PORT=8080/' ${CONF}`],
  ['sed', 'style: another separator, from a pipe', 'PASS', `cat ${CONF} | sed 's|^PORT=.*|PORT=8080|'`],
  ['sed', 'style: by line number', 'PASS', `sed '2s/.*/PORT=8080/' ${CONF}`],
  // ---------------- sed-in-place
  ['sed-in-place', 'solution', 'PASS', step('sed-in-place').solution],
  ['sed-in-place', 'do nothing', 'NULL', 'ls'],
  ['sed-in-place', 'the lesson\'s commands', 'NULL', [`sudo sed -i 's/^ENV=.*/ENV=production/' ${CONF}; echo "exit code: $?"`, `grep ENV ${CONF}`, `sudo echo "TEST=1" >> ${CONF}`]],
  ['sed-in-place', 'mistake: no sudo', 'FAIL', `sed -i 's/^PORT=.*/PORT=8080/' ${CONF}`],
  ['sed-in-place', 'mistake: a slash in the text', 'FAIL', `sudo sed -i 's/^LOG_DIR=.*/LOG_DIR=/var/log/studyapp/' ${CONF}`],
  ['sed-in-place', 'mistake: a pattern that matches nothing', 'FAIL', `sudo sed -i 's/^port=.*/PORT=8080/' ${CONF}`],
  ['sed-in-place', 'mistake: the value, not the name', 'FAIL', [`sudo sed -i 's/3000/8080/' ${CONF}`, SED_DIR, ADD_ENV_ONCE, `cat ${CONF}`]],
  ['sed-in-place', 'the port only, so far', 'FAIL', SED_PORT],
  ['sed-in-place', 'no ENV line yet', 'FAIL', [SED_PORT, SED_DIR, `sudo sed -i 's/^ENV=.*/ENV=production/' ${CONF}`, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: the ENV line added twice', 'FAIL', [SED_PORT, SED_DIR, ADD_ENV, ADD_ENV, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: ENV with another value', 'FAIL', [SED_PORT, SED_DIR, `echo "ENV=dev" | sudo tee -a ${CONF} > /dev/null`, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: a port line added instead of edited', 'FAIL', [`echo "PORT=8080" | sudo tee -a ${CONF} > /dev/null`, SED_DIR, ADD_ENV_ONCE, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: the comments deleted on the way', 'FAIL', [SED_PORT, SED_DIR, `sudo sed -i '/^#/d' ${CONF}`, ADD_ENV_ONCE, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: a line left over from the lesson', 'FAIL', [SED_PORT, SED_DIR, ADD_ENV_ONCE, `echo "TEST=1" | sudo tee -a ${CONF} > /dev/null`, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: tee without -a replaces the whole file', 'FAIL', [SED_PORT, SED_DIR, `echo "ENV=production" | sudo tee ${CONF} > /dev/null`, `cat ${CONF}`]],
  ['sed-in-place', 'mistake: > through sudo bash -c replaces the whole file', 'FAIL', [SED_PORT, SED_DIR, `sudo bash -c 'echo ENV=production > ${CONF}'`, `cat ${CONF}`]],
  ['sed-in-place', 'right, not shown yet', 'FAIL', [SED_PORT, SED_DIR, ADD_ENV_ONCE]],
  ['sed-in-place', 'repair: the doubled line deleted again', 'PASS', [SED_PORT, SED_DIR, ADD_ENV, ADD_ENV, `sudo sed -i '$d' ${CONF}`, `cat ${CONF}`]],
  ['sed-in-place', 'style: one sed, a backup kept', 'PASS', [`sudo sed -i.bak -e 's/^PORT=.*/PORT=8080/' -e 's|^LOG_DIR=.*|LOG_DIR=/var/log/studyapp|' ${CONF}`, ADD_ENV_ONCE, `cat ${CONF}`]],
  ['sed-in-place', 'style: add first, then edit', 'PASS', [`echo "ENV=x" | sudo tee -a ${CONF}`, `sudo sed -i 's/^ENV=.*/ENV=production/' ${CONF}`, SED_PORT, SED_DIR, `cat ${CONF}`]],
  // ---------------- find
  ['find', 'solution', 'PASS', step('find').solution],
  ['find', 'do nothing', 'NULL', 'ls'],
  ['find', 'only looking', 'NULL', ['find /opt/studyapp -type f', 'find /opt/studyapp -type f -perm 666', "find /opt/studyapp -name '*.sh'"]],
  ['find', 'mistake: no sudo', 'FAIL', 'find /opt/studyapp -type f -exec chmod 640 {} +'],
  ['find', 'mistake: chmod -R 640', 'FAIL', [CHOWN_TREE, 'sudo chmod -R 640 /opt/studyapp']],
  ['find', 'mistake: chmod -R 750', 'FAIL', [CHOWN_TREE, 'sudo chmod -R 750 /opt/studyapp']],
  ['find', 'mistake: no chown', 'FAIL', [DIRS, FILES]],
  ['find', 'mistake: the app owns its files', 'FAIL', ['sudo chown -R studyapp:studyapp /opt/studyapp', DIRS, FILES]],
  ['find', 'the folders only, so far', 'FAIL', [CHOWN_TREE, DIRS]],
  ['find', 'mistake: the top folder left out', 'FAIL', [CHOWN_TREE, 'sudo find /opt/studyapp -mindepth 1 -type d -exec chmod 750 {} +', FILES]],
  ['find', 'mistake: something deleted', 'FAIL', [CHOWN_TREE, DIRS, FILES, "sudo rm '/opt/studyapp/release notes.txt'"]],
  ['find', 'mistake: -exec without its + at the end', 'FAIL', [CHOWN_TREE, 'sudo find /opt/studyapp -type d -exec chmod 750 {}', 'sudo find /opt/studyapp -type f -exec chmod 640 {}']],
  ['find', 'mistake: -exec with a ; the shell takes away', 'FAIL', [CHOWN_TREE, 'sudo find /opt/studyapp -type d -exec chmod 750 {} ;', 'sudo find /opt/studyapp -type f -exec chmod 640 {} ;']],
  ['find', 'right, but one chmod per file by hand', 'FAIL', [CHOWN_TREE, 'sudo chmod 750 /opt/studyapp /opt/studyapp/bin /opt/studyapp/public', "sudo chmod 640 /opt/studyapp/bin/start.sh '/opt/studyapp/bin/rotate logs.sh' /opt/studyapp/public/index.html /opt/studyapp/public/cards.json '/opt/studyapp/release notes.txt'"]],
  ['find', 'repair: after chmod -R 640', 'PASS', [CHOWN_TREE, 'sudo chmod -R 640 /opt/studyapp', DIRS, FILES]],
  ['find', 'style: one command per file', 'PASS', [CHOWN_TREE, 'sudo find /opt/studyapp -type d -exec chmod 750 {} \\;', 'sudo find /opt/studyapp -type f -exec chmod 640 {} \\;']],
  ['find', 'style: xargs', 'PASS', [CHOWN_TREE, 'sudo find /opt/studyapp -type d -print0 | sudo xargs -0 chmod 750', 'sudo find /opt/studyapp -type f -print0 | sudo xargs -0 chmod 640']],
  ['find', 'style: chgrp -R for the group', 'PASS', ['sudo chgrp -R studyapp /opt/studyapp', DIRS, FILES]],
  ['find', 'style: modes first, letters', 'PASS', ['sudo find /opt/studyapp -type f -exec chmod u=rw,g=r,o= {} +', 'sudo find /opt/studyapp -type d -exec chmod u=rwx,g=rx,o= {} +', 'sudo chown -R root:studyapp /opt/studyapp']],
  // ---------------- xargs
  ['xargs', 'solution', 'PASS', step('xargs').solution],
  ['xargs', 'do nothing', 'NULL', 'ls'],
  ['xargs', 'the lesson\'s commands', 'NULL', ["sudo find /opt/studyapp -name '*.sh' | sudo xargs ls -l", "sudo find /opt/studyapp -name '*.sh' -print0 | sudo xargs -0 ls -l", "sudo find /opt/studyapp -name '*.bak' -print0 | sudo xargs -0 chmod 600; echo \"exit code: $?\"", "sudo find /opt/studyapp -name '*.bak' -print0 | sudo xargs -0 -r chmod 600"]],
  ['xargs', 'mistake: cut at the space', 'FAIL', "sudo find /opt/studyapp -type f -name '*.sh' | sudo xargs chmod 750"],
  ['xargs', 'mistake: sudo on one side only', 'FAIL', "sudo find /opt/studyapp -type f -name '*.sh' -print0 | xargs -0 chmod 750"],
  ['xargs', 'mistake: every file, not only the scripts', 'FAIL', 'sudo find /opt/studyapp -type f -print0 | sudo xargs -0 chmod 750'],
  ['xargs', 'mistake: 755', 'FAIL', "sudo find /opt/studyapp -type f -name '*.sh' -print0 | sudo xargs -0 chmod 755"],
  ['xargs', 'right modes, with -exec', 'FAIL', "sudo find /opt/studyapp -type f -name '*.sh' -exec chmod 750 {} +"],
  ['xargs', 'style: -r and letters', 'PASS', "sudo find /opt/studyapp -name '*.sh' -print0 | sudo xargs -0 -r chmod ug+x"],
  ['xargs', 'style: --null', 'PASS', "sudo find /opt/studyapp/bin -type f -name '*.sh' -print0 | sudo xargs --null chmod 750"],
  ['xargs', 'style: one chmod per file', 'PASS', "sudo find /opt/studyapp -name '*.sh' -print0 | sudo xargs -0 -n 1 chmod 750"],
  // ---------------- here-doc
  ['here-doc', 'solution', 'PASS', HERE],
  ['here-doc', 'do nothing', 'NULL', 'ls'],
  ['here-doc', 'the lesson\'s commands', 'NULL', ['cat <<EOF\nServer: $HOSTNAME\nDate:   $(date +%F)\nEOF', "cat <<'EOF'\nexec python3 -m http.server \"$PORT\"\nEOF"]],
  ['here-doc', 'mistake: the word in quotes', 'FAIL', swap(HERE, '<<EOF', "<<'EOF'")],
  ['here-doc', 'mistake: APP never set', 'FAIL', swap(HERE, 'APP=studyapp\n', '')],
  ['here-doc', 'mistake: sudo cat >', 'FAIL', swap(HERE, 'sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF', 'sudo cat > /etc/systemd/system/$APP.service <<EOF')],
  ['here-doc', 'mistake: tee without sudo', 'FAIL', swap(HERE, 'sudo tee', 'tee')],
  ['here-doc', 'mistake: a line left out', 'FAIL', swap(HERE, 'Restart=on-failure\n', '')],
  ['here-doc', 'mistake: a line mistyped', 'FAIL', swap(HERE, 'ExecStart=/opt/$APP/bin/start.sh', 'ExecStart=/opt/$APP/start.sh')],
  ['here-doc', 'mistake: an extra line', 'FAIL', swap(HERE, 'Restart=on-failure\n', 'Restart=on-failure\nType=exec\n')],
  ['here-doc', 'mistake: the lines indented', 'FAIL', swap(swap(HERE, '\nUser=', '\n  User='), '\nGroup=', '\n  Group=')],
  ['here-doc', 'mistake: another file name', 'FAIL', swap(HERE, '$APP.service', 'app.service')],
  ['here-doc', 'mistake: cat > with no sudo at all', 'FAIL', swap(HERE, 'sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF', 'cat > /etc/systemd/system/$APP.service <<EOF')],
  ['here-doc', 'mistake: tee -a, run twice: every line is there twice', 'FAIL', [HERE_APPEND, HERE_APPEND]],
  ['here-doc', 'mistake: tee -a again after a line was left out', 'FAIL', [swap(HERE_APPEND, 'Restart=on-failure\n', ''), HERE_APPEND]],
  ['here-doc', 'repair: after tee -a twice, tee once', 'PASS', [HERE_APPEND, HERE_APPEND, HERE]],
  ['here-doc', 'style: tee -a, once, on a file that is not there yet', 'PASS', HERE_APPEND],
  ['here-doc', 'written, not shown yet', 'FAIL', swap(HERE, '\ncat /etc/systemd/system/$APP.service', '')],
  ['here-doc', 'style: another word', 'PASS', swap(swap(HERE, '<<EOF', '<<UNIT'), '\nEOF\n', '\nUNIT\n')],
  ['here-doc', 'style: written at home, copied as root', 'PASS', swap(swap(HERE, 'sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF', 'cat > unit.txt <<EOF'), '\nEOF\n', '\nEOF\nsudo cp unit.txt /etc/systemd/system/$APP.service\n')],
  ['here-doc', 'style: the name typed out, braces', 'PASS', swap(swap(HERE, '/etc/systemd/system/$APP.service > /dev/null', `${UNIT} > /dev/null`), 'User=$APP', 'User=${APP}')],
  // ---------------- service
  ['service', 'solution', 'PASS', step('service').solution],
  ['service', 'do nothing', 'NULL', 'ls'],
  ['service', 'only looking', 'NULL', ['systemctl status studyapp', 'systemctl is-active studyapp']],
  ['service', 'mistake: no sudo', 'FAIL', 'systemctl start studyapp'],
  ['service', 'started, and it is dead', 'FAIL', 'sudo systemctl start studyapp'],
  ['service', 'mistake: 777', 'FAIL', ['sudo systemctl start studyapp', `sudo chmod 777 ${START}`, 'sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'mistake: 755', 'FAIL', [`sudo chmod 755 ${START}`, 'sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'mistake: +x for everyone', 'FAIL', [`sudo chmod +x ${START}`, 'sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'mistake: the app owns its program', 'FAIL', [`sudo chown studyapp ${START}`, `sudo chmod 700 ${START}`, 'sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'fixed, not started yet', 'FAIL', ['sudo systemctl start studyapp', `sudo chmod 750 ${START}`]],
  ['service', 'mistake: started, not enabled', 'FAIL', [`sudo chmod 750 ${START}`, 'sudo systemctl start studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'mistake: enabled, not started', 'FAIL', [`sudo chmod 750 ${START}`, 'sudo systemctl enable studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'mistake: enabled while it can not run', 'FAIL', ['sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'running and enabled, no proof yet', 'FAIL', [`sudo chmod 750 ${START}`, 'sudo systemctl enable --now studyapp']],
  ['service', 'running and enabled, then status: its text is no proof', 'FAIL', [...RUNNING, 'systemctl status studyapp']],
  ['service', 'running and enabled, then the journal: no proof either', 'FAIL', [...RUNNING, 'journalctl -u studyapp']],
  ['service', 'mistake: the words typed, not fetched', 'FAIL', [...RUNNING, 'echo "<h1>Study Cards</h1>"']],
  ['service', 'mistake: the unit file shown', 'FAIL', [...RUNNING, `cat ${UNIT}`]],
  ['service', 'mistake: only the headers', 'FAIL', [...RUNNING, 'curl -sI http://localhost:8080/']],
  ['service', 'mistake: the app moved to port 9090, status shown', 'FAIL', [`sudo sed -i 's/^PORT=.*/PORT=9090/' ${CONF}`, ...RUNNING, 'systemctl status studyapp']],
  ['service', 'mistake: the app moved to port 9090, and curl asks there', 'FAIL', [`sudo sed -i 's/^PORT=.*/PORT=9090/' ${CONF}`, ...RUNNING, 'curl -s http://localhost:9090/']],
  ['service', 'dead, and looking: status', 'NULL', DEAD],
  ['service', 'dead, and looking: the file', 'NULL', [...DEAD, 'sudo ls -l /opt/studyapp/bin']],
  ['service', 'dead, looked, started again', 'FAIL', [...DEAD, 'sudo systemctl start studyapp']],
  ['service', 'dead, looked, a mode that still shuts the group out', 'FAIL', [...DEAD, `sudo chmod 700 ${START}`]],
  ['service', 'enabled only, never started', 'FAIL', 'sudo systemctl enable studyapp'],
  ['service', 'style: 127.0.0.1, the address start.sh names', 'PASS', [...RUNNING, 'curl http://127.0.0.1:8080/']],
  ['service', 'style: the page by its file name', 'PASS', [...RUNNING, 'curl -s http://localhost:8080/index.html']],
  ['service', 'style: the unit hands the script to bash, which only reads it', 'PASS', [...DEAD, `sudo sed -i 's|^ExecStart=.*|ExecStart=/bin/bash /opt/studyapp/bin/start.sh|' ${UNIT}`, 'sudo systemctl daemon-reload', 'sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'style: two commands, restart', 'PASS', ['sudo systemctl start studyapp', `sudo chmod u=rwx,g=rx,o= ${START}`, 'sudo systemctl enable studyapp', 'sudo systemctl restart studyapp', 'curl -s http://localhost:8080/']],
  ['service', 'style: g+x, unit name with .service', 'PASS', [`sudo chmod g+x,u+x ${START}`, 'sudo systemctl enable --now studyapp.service', 'curl -s localhost:8080']],
];

const A = T.ACCOUNTS_SOLUTION;
const GROUP_IF = A.slice(A.indexOf('if ! getent group'), A.indexOf('if ! id -u'));
const USER_IF = A.slice(A.indexOf('if ! id -u'), A.indexOf('\n# 2. Folders'));
const GUARD = A.slice(A.indexOf('if [ "$(id -u)" -ne 0 ]'), A.indexOf('\n# 1. The account'));
const MKDIR = 'mkdir -p "$APP_DIR/bin" "$APP_DIR/public" "$CONF_DIR" "$LOG_DIR"\n';
const GROUPADD_LINE = '  groupadd --system "$APP"\n';
const USERADD_LINE = '  useradd --system --gid "$APP" --home-dir "$APP_DIR" --shell /sbin/nologin "$APP"\n';

// The starter's unsafe commands with the root check done: plain groupadd, useradd and mkdir
const UNSAFE_LINES = ['groupadd --system "$APP"', 'useradd --system --gid "$APP" --home-dir "$APP_DIR" --shell /sbin/nologin "$APP"', 'mkdir "$APP_DIR" "$CONF_DIR" "$LOG_DIR"', 'mkdir "$APP_DIR/bin" "$APP_DIR/public"'];
const unsafe = (tail = '') => swap(swap(swap(A, GROUP_IF, `${UNSAFE_LINES[0]}${tail}\n`), USER_IF, `${UNSAFE_LINES[1]}${tail}\n`), MKDIR, `${UNSAFE_LINES[2]}${tail}\n${UNSAFE_LINES[3]}${tail}\n`);
const SET_E = 'set -euo pipefail\n';
const ROOT_TEST = 'if [ "$(id -u)" -ne 0 ]; then';

const S = T.SETTINGS_SOLUTION;
const SET_CONF = S.slice(S.indexOf('set_conf() {'), S.indexOf('\n# 0. Root only'));
const FIND_DIRS = 'find "$APP_DIR" "$CONF_DIR" -type d ! -perm 750 -exec chmod 750 {} +\n';
const FIND_FILES = "find \"$APP_DIR\" \"$CONF_DIR\" -type f ! -name '*.sh' ! -perm 640 -print0 | xargs -0 -r chmod 640\n";
const FIND_SH = "find \"$APP_DIR/bin\" -type f -name '*.sh' ! -perm 750 -print0 | xargs -0 -r chmod 750\n";
const FINDS = `${FIND_DIRS}${FIND_FILES}${FIND_SH}`;
// xargs without -r, the classic second-run failure
const noR = (tail = '') => swap(S, `${FIND_FILES}${FIND_SH}`, `${FIND_FILES.replace(' -r ', ' ').trimEnd()}${tail}\n${FIND_SH.replace(' -r ', ' ').trimEnd()}${tail}\n`);
const NAIVE_SET_CONF = 'set_conf() {\n  local name="$1" value="$2"\n  echo "$name=$value" >> "$CONF"\n  changed=1\n}\n';
const SED_LINE = '    sed -i "s|^$name=.*|$name=$value|" "$CONF"   # there, with another value: edit the line\n';

const F = T.SETUP_SOLUTION;
const UNIT_IF = F.slice(F.indexOf('if [ ! -f "$UNIT" ]'), F.indexOf('systemctl enable --quiet'));
const ENABLE = 'systemctl enable --quiet "$APP"\n';
const START_OR_RESTART = F.slice(F.indexOf('if [ "$changed" -eq 1 ]; then\n  systemctl restart'), F.indexOf('\n# 7. Verify'));
const VERIFY = F.slice(F.indexOf('if systemctl is-active --quiet "$APP"; then'));
const COMPARE = 'if [ ! -f "$UNIT" ] || [ "$(unit_text)" != "$(cat "$UNIT")" ]; then';

const EDITOR = [
  // ---------------- accounts-script
  ['accounts-script', 'solution', 'PASS', A],
  ['accounts-script', 'starter', 'FAIL', T.ACCOUNTS_STARTER],
  ['accounts-script', 'do nothing', 'NULL', A, 'ls'],
  ['accounts-script', 'only read with cat', 'NULL', A, 'cat setup.sh'],
  ['accounts-script', 'mistake: the group is asked about, the user is not', 'FAIL', swap(A, USER_IF, USERADD_LINE.trimStart())],
  ['accounts-script', 'mistake: plain mkdir', 'FAIL', swap(A, MKDIR, 'mkdir "$APP_DIR" "$CONF_DIR" "$LOG_DIR"\nmkdir "$APP_DIR/bin" "$APP_DIR/public"\n')],
  ['accounts-script', 'mistake: one question for both accounts', 'FAIL', swap(swap(A, USER_IF, ''), GROUPADD_LINE, `${GROUPADD_LINE}${USERADD_LINE}`)],
  ['accounts-script', 'mistake: getent prints what it found', 'FAIL', swap(A, 'if ! getent group "$APP" > /dev/null; then', 'if ! getent group "$APP"; then')],
  ['accounts-script', 'mistake: no check for root', 'FAIL', swap(A, GUARD, '')],
  ['accounts-script', 'mistake: the check for root comes last', 'FAIL', `${swap(A, GUARD, '')}${GUARD}`],
  ['accounts-script', 'mistake: refuses with exit code 0', 'FAIL', swap(A, '  exit 1\n', '  exit 0\n')],
  ['accounts-script', 'mistake: refuses with exit code 2', 'FAIL', swap(A, '  exit 1\n', '  exit 2\n')],
  ['accounts-script', 'mistake: the refusal does not name sudo', 'FAIL', swap(A, 'echo "Run this script as root: sudo $0" >&2', 'echo "Not allowed" >&2')],
  ['accounts-script', 'mistake: the refusal goes to the output', 'FAIL', swap(A, 'echo "Run this script as root: sudo $0" >&2', 'echo "Run this script as root: sudo $0"')],
  ['accounts-script', 'mistake: an ordinary account', 'FAIL', swap(swap(A, 'groupadd --system', 'groupadd'), 'useradd --system', 'useradd')],
  ['accounts-script', 'mistake: a folder forgotten', 'FAIL', swap(A, MKDIR, 'mkdir -p "$APP_DIR/bin" "$APP_DIR/public" "$CONF_DIR"\n')],
  ['accounts-script', 'mistake: an if without fi', 'FAIL', swap(A, '  echo "created group $APP"\nfi\n', '  echo "created group $APP"\n')],
  ['accounts-script', 'mistake: set -e deleted, the unsafe commands left in', 'FAIL', swap(unsafe(), SET_E, '')],
  ['accounts-script', 'mistake: only the e of set -euo dropped', 'FAIL', swap(unsafe(), 'set -euo pipefail', 'set -uo pipefail')],
  ['accounts-script', 'mistake: the unsafe commands with || true', 'FAIL', unsafe(' || true')],
  ['accounts-script', 'mistake: the unsafe commands silenced with 2> /dev/null || true', 'FAIL', unsafe(' 2> /dev/null || true')],
  ['accounts-script', 'mistake: the right commands, and set -e deleted', 'FAIL', swap(A, SET_E, '')],
  ['accounts-script', 'style: $EUID', 'PASS', swap(A, ROOT_TEST, 'if [ "$EUID" -ne 0 ]; then')],
  ['accounts-script', 'style: [[ $EUID -ne 0 ]]', 'PASS', swap(A, ROOT_TEST, 'if [[ $EUID -ne 0 ]]; then')],
  ['accounts-script', 'style: $UID, compared as text', 'PASS', swap(A, ROOT_TEST, 'if [ "$UID" != "0" ]; then')],
  ['accounts-script', 'style: (( EUID != 0 ))', 'PASS', swap(A, ROOT_TEST, 'if (( EUID != 0 )); then')],
  ['accounts-script', 'style: braces in mkdir -p', 'PASS', swap(A, MKDIR, 'mkdir -p "$APP_DIR"/{bin,public} "$CONF_DIR" "$LOG_DIR"\n')],
  ['accounts-script', 'style: set -e and the rest on lines of their own', 'PASS', swap(A, SET_E, 'set -e\nset -u\nset -o pipefail\n')],
  ['accounts-script', 'style: || on one line', 'PASS', swap(swap(A, GROUP_IF, 'getent group "$APP" > /dev/null || groupadd --system "$APP"\n'), USER_IF, 'id -u "$APP" > /dev/null 2>&1 || useradd --system --gid "$APP" --home-dir "$APP_DIR" --shell /sbin/nologin "$APP"\n')],
  ['accounts-script', 'style: getent passwd, whoami, [[ ]]', 'PASS', swap(swap(A, 'if ! id -u "$APP" > /dev/null 2>&1; then', 'if ! getent passwd "$APP" > /dev/null; then'), 'if [ "$(id -u)" -ne 0 ]; then', 'if [[ "$(whoami)" != "root" ]]; then')],
  ['accounts-script', 'style: groupadd -f, &> /dev/null', 'PASS', swap(swap(A, GROUP_IF, 'groupadd -f --system "$APP"\n'), 'id -u "$APP" > /dev/null 2>&1', 'id "$APP" &> /dev/null')],
  ['accounts-script', 'style: two mkdir -p lines', 'PASS', swap(A, MKDIR, 'mkdir -p "$APP_DIR" "$CONF_DIR" "$LOG_DIR"\nmkdir -p "$APP_DIR/bin" "$APP_DIR/public"\n')],
  ['accounts-script', 'style: run with sudo bash', 'PASS', A, 'sudo bash setup.sh'],
  // ---------------- settings-script
  ['settings-script', 'solution', 'PASS', S],
  ['settings-script', 'starter', 'FAIL', T.SETTINGS_STARTER],
  ['settings-script', 'do nothing', 'NULL', S, 'ls'],
  ['settings-script', 'only TODO 1 done', 'FAIL', swap(S, FINDS, '')],
  ['settings-script', 'only TODO 2 done', 'FAIL', swap(S, SET_CONF, NAIVE_SET_CONF)],
  ['settings-script', 'mistake: xargs without -r', 'FAIL', swap(S, FINDS, FINDS.split(' -r ').join(' '))],
  ['settings-script', 'mistake: xargs without -r, and set -e deleted', 'FAIL', swap(noR(), SET_E, '')],
  ['settings-script', 'mistake: xargs without -r, with || true', 'FAIL', noR(' || true')],
  ['settings-script', 'mistake: xargs without -r, silenced with 2> /dev/null || true', 'FAIL', noR(' 2> /dev/null || true')],
  ['settings-script', 'mistake: the right commands, and set -e deleted', 'FAIL', swap(S, SET_E, '')],
  ['settings-script', 'mistake: no -print0 and -0', 'FAIL', swap(S, FINDS, FINDS.split(' -print0').join('').split(' -0').join(''))],
  ['settings-script', 'mistake: chmod -R 640', 'FAIL', swap(S, FINDS, 'chmod -R 640 "$APP_DIR" "$CONF_DIR"\n')],
  ['settings-script', 'mistake: the .sh files end up 640', 'FAIL', swap(swap(S, FIND_SH, ''), " ! -name '*.sh'", '')],
  ['settings-script', 'mistake: every file 750', 'FAIL', swap(S, `${FIND_FILES}${FIND_SH}`, 'find "$APP_DIR" "$CONF_DIR" -type f ! -perm 750 -print0 | xargs -0 -r chmod 750\n')],
  ['settings-script', 'mistake: / as the separator', 'FAIL', swap(S, SED_LINE, '    sed -i "s/^$name=.*/$name=$value/" "$CONF"\n')],
  ['settings-script', 'mistake: always edits, so "changed" is always 1', 'FAIL', swap(S, '  if grep -q -x -F "$name=$value" "$CONF"; then\n    return 0                                     # already right: touch nothing\n  fi\n', '')],
  ['settings-script', 'mistake: "changed" never set', 'FAIL', swap(S, '  changed=1\n  echo "set $name=$value"\n', '  echo "set $name=$value"\n')],
  ['settings-script', 'mistake: the whole file rewritten', 'FAIL', swap(S, SED_LINE, '    echo "$name=$value" > "$CONF"\n')],
  ['settings-script', 'mistake: sed only, no line added', 'FAIL', swap(S, '    echo "$name=$value" >> "$CONF"               # not there: add it\n', '    sed -i "s|^$name=.*|$name=$value|" "$CONF"\n')],
  ['settings-script', 'mistake: the log folder left with root', 'FAIL', swap(S, 'chown "$APP:$APP" "$LOG_DIR"\n', '')],
  ['settings-script', 'style: -exec for all three', 'PASS', swap(S, FINDS, `${FIND_DIRS}find "$APP_DIR" "$CONF_DIR" -type f ! -name '*.sh' ! -perm 640 -exec chmod 640 {} +\nfind "$APP_DIR/bin" -type f -name '*.sh' ! -perm 750 -exec chmod 750 {} +\n`)],
  ['settings-script', 'style: no ! -perm, files then scripts', 'PASS', swap(S, FINDS, 'find "$APP_DIR" "$CONF_DIR" -type d -exec chmod 750 {} +\nfind "$APP_DIR" "$CONF_DIR" -type f -exec chmod 640 {} +\nfind "$APP_DIR/bin" -type f -name "*.sh" -print0 | xargs -0 --no-run-if-empty chmod 750\n')],
  ['settings-script', 'style: one if with elif, patterns', 'PASS', swap(S, SET_CONF, 'set_conf() {\n  local name="$1" value="$2"\n  if grep -q "^$name=$value\\$" "$CONF"; then\n    return\n  elif grep -q "^$name=" "$CONF"; then\n    sed -i "s#^$name=.*#$name=$value#" "$CONF"\n  else\n    echo "$name=$value" >> "$CONF"\n  fi\n  changed=1\n  echo "set $name=$value"\n}\n')],
  // ---------------- service-script
  ['service-script', 'solution', 'PASS', F],
  ['service-script', 'starter', 'FAIL', T.SERVICE_STARTER],
  ['service-script', 'do nothing', 'NULL', F, 'ls'],
  ['service-script', 'mistake: the unit file rewritten on every run', 'FAIL', swap(F, UNIT_IF, 'unit_text > "$UNIT"\nsystemctl daemon-reload\nchanged=1\n')],
  ['service-script', 'style: daemon-reload on every run', 'PASS', swap(swap(F, '  systemctl daemon-reload\n', ''), ENABLE, `systemctl daemon-reload\n${ENABLE}`)],
  ['service-script', 'mistake: written only when missing', 'FAIL', swap(F, 'if [ ! -f "$UNIT" ] || [ "$(unit_text)" != "$(cat "$UNIT")" ]; then', 'if [ ! -f "$UNIT" ]; then')],
  ['service-script', 'style: no daemon-reload, and the enable after the write re-reads the files', 'PASS', swap(F, '  systemctl daemon-reload\n', '')],
  ['service-script', 'mistake: no daemon-reload, and enable only when not yet enabled', 'FAIL', swap(swap(F, '  systemctl daemon-reload\n', ''), ENABLE, 'if ! systemctl is-enabled --quiet "$APP"; then\n  systemctl enable --quiet "$APP"\nfi\n')],
  ['service-script', 'mistake: enable before the unit file exists', 'FAIL', swap(swap(F, ENABLE, ''), '\n# 6. The service', `\n${ENABLE}\n# 6. The service`)],
  ['service-script', 'mistake: a new unit file does not count as a change', 'FAIL', swap(F, '  systemctl daemon-reload\n  changed=1\n', '  systemctl daemon-reload\n')],
  ['service-script', 'mistake: not enabled', 'FAIL', swap(F, ENABLE, '')],
  ['service-script', 'mistake: restart on every run', 'FAIL', swap(F, START_OR_RESTART, 'systemctl restart "$APP"\n')],
  ['service-script', 'mistake: start only, never restart', 'FAIL', swap(F, START_OR_RESTART, 'systemctl start "$APP"\n')],
  ['service-script', 'mistake: restart only when changed, never start', 'FAIL', swap(F, START_OR_RESTART, 'if [ "$changed" -eq 1 ]; then\n  systemctl restart "$APP"\nfi\n')],
  ['service-script', 'mistake: says OK without asking', 'FAIL', swap(F, VERIFY, 'echo "OK: $APP is running on port $PORT"\n')],
  ['service-script', 'mistake: FAILED, with exit code 0', 'FAIL', swap(F, '  exit 1\nfi\n', 'fi\n').replace('#!/bin/bash', '#!/bin/bash\n# (no exit 1 after FAILED)')],
  ['service-script', 'mistake: FAILED on the output stream', 'FAIL', swap(F, 'echo "FAILED: $APP is not running. See: systemctl status $APP" >&2', 'echo "FAILED: $APP is not running. See: systemctl status $APP"')],
  ['service-script', 'mistake: fails with exit code 3', 'FAIL', swap(F, VERIFY, 'systemctl is-active --quiet "$APP"\necho "OK: $APP is running on port $PORT"\n')],
  ['service-script', 'style: [[ ]] for both tests', 'PASS', swap(F, COMPARE, 'if [[ ! -f "$UNIT" || "$(unit_text)" != "$(cat "$UNIT")" ]]; then')],
  ['service-script', 'style: [ ] for the file, [[ ]] for the texts', 'PASS', swap(F, COMPARE, 'if [ ! -f "$UNIT" ] || [[ "$(unit_text)" != "$(cat "$UNIT")" ]]; then')],
  ['service-script', 'style: $(< file)', 'PASS', swap(F, '"$(cat "$UNIT")"', '"$(< "$UNIT")"')],
  ['service-script', 'style: cmp -s against a copy', 'PASS', swap(F, COMPARE, 'unit_text > /tmp/unit.new\nif ! cmp -s /tmp/unit.new "$UNIT"; then')],
  ['service-script', 'style: diff -q from a pipe', 'PASS', swap(F, COMPARE, 'if ! unit_text | diff -q - "$UNIT" > /dev/null 2>&1; then')],
  ['service-script', 'mistake: <( ), which the practice shell does not have', 'FAIL', swap(F, COMPARE, 'if ! diff -q <(unit_text) "$UNIT" > /dev/null; then')],
  ['service-script', 'mistake: a command that does not exist', 'FAIL', swap(F, COMPARE, 'if ! same_text "$UNIT" 2> /dev/null; then')],
  ['service-script', 'mistake: the right commands, and set -e deleted', 'FAIL', swap(F, SET_E, '')],
  ['service-script', 'style: fail first, then OK', 'PASS', swap(F, VERIFY, 'if ! systemctl is-active --quiet "$APP"; then\n  echo "FAILED: $APP did not start" >&2\n  exit 1\nfi\necho "OK: $APP is running on port $PORT"\n')],
  ['service-script', 'style: the word, compared', 'PASS', swap(F, 'if systemctl is-active --quiet "$APP"; then', 'if [ "$(systemctl is-active "$APP")" = "active" ]; then')],
  ['service-script', 'style: enable --now, then the same decision', 'PASS', swap(F, ENABLE, 'systemctl enable --now --quiet "$APP"\n')],
  ['service-script', 'style: && and ||', 'PASS', swap(F, START_OR_RESTART, '[ "$changed" -eq 1 ] && systemctl restart "$APP" || systemctl start "$APP"\n')],
];

describe('Tutorial 7: what the checks say to answers learners really give', () => {
  for (const [id, what, expected, commands] of TERMINAL) {
    it(`${id}: ${what} → ${expected}`, () => {
      const verdict = typed(id, commands);
      expect(verdict.startsWith(expected), `${id} / ${what}: ${verdict}`).toBe(true);
    });
  }
  for (const [id, what, expected, text, command] of EDITOR) {
    it(`${id}: ${what} → ${expected}`, () => {
      const verdict = edited(id, text, command);
      expect(verdict.startsWith(expected), `${id} / ${what}: ${verdict}`).toBe(true);
    });
  }

  // A wrong answer has to fail for the right reason: these say what the learner
  // did, and not something that would send them the wrong way
  const says = (verdict, wanted, unwanted = []) => {
    for (const text of [].concat(wanted)) expect(verdict).toContain(text);
    for (const text of [].concat(unwanted)) expect(verdict).not.toContain(text);
  };

  it('service: the reason is the learner\'s to find; the feedback names it only after they looked', () => {
    const before = typed('service', 'sudo systemctl start studyapp');
    says(before, 'systemctl status studyapp', ['203/EXEC', 'Permission denied', 'ls -l', 'mode']);
    says(typed('service', ['sudo systemctl enable --now studyapp', 'curl -s http://localhost:8080/']), 'systemctl status studyapp', ['203/EXEC', 'ls -l']);
    says(typed('service', [...DEAD, 'sudo systemctl start studyapp']), ['203/EXEC', 'sudo ls -l /opt/studyapp/bin']);
    says(typed('service', [...DEAD, `sudo chmod 700 ${START}`]), ['700', '750']);
  });

  it('service: the page from port 8080 is the proof, and nothing else is', () => {
    for (const last of ['systemctl status studyapp', 'journalctl -u studyapp', `cat ${UNIT}`]) says(typed('service', [...RUNNING, last]), 'curl -s http://localhost:8080/', 'answers on port 8080');
    says(typed('service', [...RUNNING, 'curl -sI http://localhost:8080/']), 'without `-I`');
    const moved = [`sudo sed -i 's/^PORT=.*/PORT=9090/' ${CONF}`, ...RUNNING];
    for (const last of ['systemctl status studyapp', 'curl -s http://localhost:9090/', 'curl -s http://localhost:8080/']) says(typed('service', [...moved, last]), ['nothing answers on port 8080', 'PORT=']);
  });

  it('sed-in-place: a file wiped by tee without -a is not blamed on the sed pattern', () => {
    says(typed('sed-in-place', [SED_PORT, SED_DIR, `echo "ENV=production" | sudo tee ${CONF} > /dev/null`]), ['`tee` without `-a`', 'one line'], ['pattern without', 'matches too much']);
    // ... and a pattern that did match too much still is
    says(typed('sed-in-place', [`sudo sed -i 's/3000/8080/' ${CONF}`]), 'matches too much', 'tee');
  });

  it('here-doc: what the feedback says is true of what was typed', () => {
    const plainCat = swap(HERE, 'sudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF', 'cat > /etc/systemd/system/$APP.service <<EOF');
    says(typed('here-doc', plainCat), ['Permission denied', 'sudo tee'], 'even with `sudo`');
    says(typed('here-doc', swap(plainCat, 'cat >', 'sudo cat >')), 'even with `sudo`');
    says(typed('here-doc', [HERE_APPEND, HERE_APPEND]), ['more than once', 'without `-a`', '2 times']);
    says(typed('here-doc', swap(HERE_APPEND, 'Restart=on-failure\n', '')), '`tee` (without `-a`) writes the whole file anew');
  });

  it('sed: a slash too many is explained, the lesson\'s own example is left alone', () => {
    says(typed('sed', `sed 's/^PORT=.*/PORT=8080//' ${CONF}`), 'took a `/` inside your text');
    says(typed('sed', `sed 's/^PORT=.*/PORT=8080' ${CONF}`), 'its end is missing');
  });

  it('the scripts: an error that is ignored on the second run is named, however it was hidden', () => {
    says(edited('accounts-script', swap(unsafe(), SET_E, '')), '`set -euo pipefail` is gone');
    says(edited('accounts-script', swap(A, SET_E, '')), '`set -euo pipefail` is gone');
    says(edited('accounts-script', unsafe(' || true')), ['ran `groupadd` again', 'getent group']);
    says(edited('accounts-script', unsafe(' 2> /dev/null || true')), ['ran `groupadd` again', 'getent group']);
    // The group and the user asked about, the folders not
    const mkdirOnly = swap(A, MKDIR, `${UNSAFE_LINES[2]} || true\n${UNSAFE_LINES[3]} || true\n`);
    says(edited('accounts-script', mkdirOnly), ['`mkdir` failed', 'mkdir -p']);
    says(edited('settings-script', noR(' || true')), ['missing operand', '`-r`']);
    says(edited('settings-script', noR(' 2> /dev/null || true')), ['`chmod` failed', '`-r`']);
    says(edited('settings-script', swap(noR(), SET_E, '')), '`set -euo pipefail` is gone');
  });

  it('the scripts: a command or a form the practice server lacks is named, not blamed on the restart', () => {
    says(edited('service-script', swap(F, COMPARE, 'if ! same_text "$UNIT" 2> /dev/null; then')), ['`same_text`', 'command not found'], 'restarted the service anyway');
    says(edited('service-script', swap(F, COMPARE, 'if ! diff -q <(unit_text) "$UNIT" > /dev/null; then')), ['practice', '<( ... ) is not available here'], 'restarted the service anyway');
  });

  it('every feedback sentence is one a learner can act on (no "undefined", no stray code)', () => {
    const all = [...TERMINAL.map(([id, , , c]) => typed(id, c)), ...EDITOR.map(([id, , , t, c]) => edited(id, t, c))];
    for (const verdict of all) expect(verdict).not.toMatch(/undefined|\[object|NaN/);
  });
});

describe('Tutorial 7: the lessons', () => {
  // The ```bash boxes of a lesson have a Run button. Each must work in the
  // practice shell, and a learner who ran all of them can still do the task.
  const boxes = (s) => [...s.body.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1].trimEnd());

  for (const s of tutorial.steps.filter((x) => x.body && x.scenario)) {
    it(`${s.id}: every runnable box works, and the task can still be done after them`, () => {
      const shell = new Shell(s.scenario());
      for (const box of boxes(s)) {
        const result = shell.run(box);
        expect([box, result.stderr]).toEqual([box, expect.not.stringMatching(/command not found|syntax error|unexpected|practice shell|not supported|internal error/)]);
      }
      if (s.kind !== 'try') return;
      let result;
      if (s.files) {
        const [file] = s.files;
        shell.fs.write(file.path, s.solution);
        shell.fs.node(file.path).mode = 0o755;
        result = shell.run(file.runCommand);
      } else {
        result = shell.run(s.solution);
      }
      expect(judge(s, shell, result)).toBe('PASS');
    });
  }

  it('each terminal step starts where the one before it ended', () => {
    // Running a step's solution on its own server gives the server the next step starts with
    const state = (shell) => JSON.parse(T.digest(shell)).disk;
    const chain = ['permissions', 'owners', 'sed-in-place', 'find', 'xargs', 'here-doc'];
    const next = { permissions: 'owners', owners: 'sed', 'sed-in-place': 'find', find: 'xargs', xargs: 'here-doc', 'here-doc': 'service' };
    for (const id of chain) {
      const done = new Shell(step(id).scenario());
      done.run(step(id).solution);
      const after = state(done);
      const start = state(new Shell(step(next[id]).scenario()));
      // The service step begins after a new release of start.sh was copied over: its mode is 640 again
      if (id === 'here-doc') after[START] = after[START].replace('\u0000750\u0000', '\u0000640\u0000');
      expect([id, after]).toEqual([id, start]);
    }
  });
});

describe('Tutorial 7: the scripts', () => {
  const server = (script, scenario = step('service-script').scenario()) => new Shell({ ...scenario, files: { ...scenario.files, 'setup.sh': { content: script, mode: 0o755 } } });
  const STAGES = [T.ACCOUNTS_STARTER, T.ACCOUNTS_SOLUTION, T.SETTINGS_STARTER, T.SETTINGS_SOLUTION, T.SERVICE_STARTER, T.SETUP_SOLUTION];

  it('stick to what the Bash 3.2 on a Mac has, although they are written for the server', () => {
    for (const script of STAGES) {
      expect(script).not.toMatch(/declare\s+-A|typeset\s+-A|\bmapfile\b|\breadarray\b|\$\{\w+(,,?|\^\^?)\}|&>>|wait\s+-n|\|&|\bcoproc\b|\[\[\s+-v\s|local\s+-n|;;?&|<\(/);
      expect(script.startsWith('#!/bin/bash\n')).toBe(true);
    }
  });

  it('never say sudo, ~ or $HOME inside: the script is started as root, and sudo keeps the caller\'s HOME', () => {
    for (const script of STAGES) {
      const code = script.split('\n').filter((l) => !l.trim().startsWith('#') && !/echo "Run this script as root/.test(l)).join('\n');
      expect(code).not.toMatch(/\bsudo\b|~\/|\$HOME\b/);
    }
  });

  for (const [name, script] of [['part 1', T.ACCOUNTS_SOLUTION], ['part 2', T.SETTINGS_SOLUTION], ['part 3', T.SETUP_SOLUTION]]) {
    it(`${name}: a second and a third run end with exit code 0 and change nothing`, () => {
      const shell = server(script);
      expect(shell.run('sudo ./setup.sh').status).toBe(0);
      const after = T.digest(shell);
      for (let i = 0; i < 2; i += 1) {
        const again = shell.run('sudo ./setup.sh');
        expect(again.status).toBe(0);
        expect(again.stderr).toBe('');
        expect(T.digest(shell)).toBe(after);
      }
    });

    it(`${name}: without sudo it refuses with exit code 1 and touches nothing`, () => {
      const shell = server(script);
      const before = T.digest(shell);
      const result = shell.run('./setup.sh');
      expect(result.status).toBe(1);
      expect(result.stderr).toBe('Run this script as root: sudo ./setup.sh\n');
      expect(result.stdout).toBe('');
      expect(T.digest(shell)).toBe(before);
    });
  }

  it('the finished script says what it did on a new server, and only OK on the second run', () => {
    const shell = server(T.SETUP_SOLUTION);
    expect(shell.run('sudo ./setup.sh').stdout).toBe([
      'created group studyapp',
      'created user studyapp',
      'wrote /opt/studyapp/bin/start.sh',
      'set PORT=8080',
      'set LOG_LEVEL=info',
      'set LOG_DIR=/var/log/studyapp',
      'wrote /etc/systemd/system/studyapp.service',
      'OK: studyapp is running on port 8080',
      '',
    ].join('\n'));
    expect(shell.run('sudo ./setup.sh').stdout).toBe('OK: studyapp is running on port 8080\n');
    expect(shell.run('curl -s http://localhost:8080/').stdout).toBe('<h1>Study Cards is running</h1>\n');
  });

  it('the finished script never restarts a healthy service, and restarts one whose settings changed', () => {
    const shell = server(T.SETUP_SOLUTION);
    shell.run('sudo ./setup.sh');
    const pid = shell.systemd.unit('studyapp').mainPid;
    shell.run('sudo ./setup.sh');
    shell.run('sudo ./setup.sh');
    expect(shell.systemd.unit('studyapp').mainPid).toBe(pid);
    expect(shell.systemd.log.filter((e) => e.verb === 'restart')).toHaveLength(1);
    expect(shell.systemd.log.filter((e) => e.verb === 'daemon-reload')).toHaveLength(1);
    shell.run(`sudo sed -i 's/^PORT=.*/PORT=9999/' ${CONF}`);
    const repair = shell.run('sudo ./setup.sh');
    expect(repair.stdout).toBe('set PORT=8080\nOK: studyapp is running on port 8080\n');
    expect(shell.systemd.unit('studyapp').mainPid).not.toBe(pid);
  });

  it('the finished script repairs what was broken by hand and leaves the rest alone', () => {
    const shell = server(T.SETUP_SOLUTION);
    shell.run('sudo ./setup.sh');
    const good = JSON.parse(T.digest(shell)).disk;
    shell.run('sudo systemctl stop studyapp');
    shell.run('sudo chmod 777 /opt/studyapp/public/index.html');
    shell.run('sudo chmod 644 /opt/studyapp/bin/start.sh');
    shell.run('sudo chown learner:learner /etc/studyapp/app.conf');
    shell.run('sudo chmod 755 /var/log/studyapp');
    expect(shell.run('sudo ./setup.sh').status).toBe(0);
    // Only the app's log grew: the service was started again
    const now = JSON.parse(T.digest(shell)).disk;
    for (const path of Object.keys(good)) if (path !== '/var/log/studyapp/app.log') expect([path, now[path]]).toEqual([path, good[path]]);
    expect(shell.systemd.unit('studyapp')).toMatchObject({ active: 'active', enabled: true });
  });

  it('the finished script keeps settings and files it does not own', () => {
    const scenario = step('service-script').scenario();
    scenario.files[CONF] = { content: '# moved from the old server\nPORT=3000\nENV=staging\nLOG_DIR=/tmp\n', mode: 0o644 };
    scenario.files['/opt/studyapp/public/index.html'] = { content: '<h1>Release 12</h1>\n', mode: 0o600 };
    scenario.files['/opt/studyapp/public/old cards.json'] = { content: '[]\n', mode: 0o666 };
    const shell = server(T.SETUP_SOLUTION, scenario);
    expect(shell.run('sudo ./setup.sh').status).toBe(0);
    expect(shell.fs.read(CONF)).toBe('# moved from the old server\nPORT=8080\nENV=staging\nLOG_DIR=/var/log/studyapp\nLOG_LEVEL=info\n');
    expect(shell.run('curl -s http://localhost:8080/').stdout).toBe('<h1>Release 12</h1>\n');
    expect(shell.fs.stat('/opt/studyapp/public/old cards.json')).toMatchObject({ mode: '640', owner: 'root', group: 'studyapp' });
  });

  it('the finished script ends with exit code 1 and FAILED when the app can not start', () => {
    const scenario = step('service-script').scenario();
    scenario.system.services['studyapp.service'].start = () => ({ fail: 'start.sh: port 8080 is already in use' });
    const shell = server(T.SETUP_SOLUTION, scenario);
    const result = shell.run('sudo ./setup.sh');
    expect(result.status).toBe(1);
    expect(result.stderr).toBe('FAILED: studyapp is not running. See: systemctl status studyapp\n');
    expect(result.stdout).not.toMatch(/^OK/m);
  });

  it('writes the unit file and the start script that the terminal steps use', () => {
    const shell = server(T.SETUP_SOLUTION);
    shell.run('sudo ./setup.sh');
    expect(shell.fs.read(UNIT)).toBe(T.UNIT_TEXT);
    const byHand = new Shell(step('service').scenario());
    expect(shell.fs.read(START)).toBe(byHand.fs.read(START));
    expect(byHand.fs.read(UNIT)).toBe(T.UNIT_TEXT);
    // ...and survives a reboot, because it enabled the service
    const later = shell.clone();
    later.systemd.reboot();
    expect(later.systemd.unit('studyapp').active).toBe('active');
  });

  it('each part starts from the one before: the starter is the last solution plus its new section', () => {
    const body = (script) => script.slice(script.indexOf('# 0. Root only'));
    expect(T.SETTINGS_STARTER).toContain(body(T.ACCOUNTS_SOLUTION).replace(/\necho "OK: the account[^\n]*\n$/, ''));
    expect(T.SERVICE_STARTER).toContain(body(T.SETTINGS_SOLUTION).replace(/\necho "OK: files, settings[^\n]*\n$/, ''));
  });

  it('the download of the Build step is the finished script, small enough to be user data', () => {
    const [download] = step('build').downloads;
    expect(download.filename).toBe('setup.sh');
    expect(download.content()).toBe(T.SETUP_SOLUTION);
    expect(new TextEncoder().encode(T.SETUP_SOLUTION).length).toBeLessThan(16 * 1024);
    expect(T.SETUP_SOLUTION.startsWith('#!')).toBe(true);
  });
});
