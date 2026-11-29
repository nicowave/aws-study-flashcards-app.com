import { describe, it, expect } from 'vitest';
import { Shell } from './shell';
import { isIncomplete } from './parser';

const LOG = [
  '10.0.0.1 - - [29/Oct/2026:02:14:01 +0000] "GET / HTTP/1.1" 200 512',
  '10.0.0.2 - - [29/Oct/2026:02:14:05 +0000] "GET /login HTTP/1.1" 500 128',
  '10.0.0.1 - - [29/Oct/2026:02:15:11 +0000] "GET /api HTTP/1.1" 500 64',
  '10.0.0.3 - - [29/Oct/2026:02:15:40 +0000] "GET / HTTP/1.1" 200 512',
  '10.0.0.1 - - [29/Oct/2026:02:16:02 +0000] "GET /api HTTP/1.1" 502 64',
].join('\n') + '\n';

const sh = (scenario) => new Shell({ now: '2026-10-29T06:00:00Z', ...scenario });
const out = (shell, cmd) => shell.run(cmd).stdout;

describe('basics', () => {
  it('echo, variables and quoting', () => {
    const s = sh();
    expect(out(s, 'echo hello world')).toBe('hello world\n');
    expect(out(s, 'name="Study Hub"; echo "Hi $name"')).toBe('Hi Study Hub\n');
    expect(out(s, "echo 'no $expansion here'")).toBe('no $expansion here\n');
    expect(out(s, 'echo ${name}!')).toBe('Study Hub!\n');
    expect(out(s, 'echo ${#name}')).toBe('9\n');
    expect(out(s, 'echo ${missing:-default}')).toBe('default\n');
    expect(out(s, 'f=report.tar.gz; echo ${f%.tar.gz} ${f##*.}')).toBe('report gz\n');
    expect(out(s, 'echo -n a; echo b')).toBe('ab\n');
  });

  it('command substitution and arithmetic', () => {
    const s = sh();
    expect(out(s, 'echo "Today is $(date +%F)"')).toBe('Today is 2026-10-29\n');
    expect(out(s, 'count=3; count=$((count + 1)); echo $count')).toBe('4\n');
    expect(out(s, 'n=5; ((n++)); echo $n')).toBe('6\n');
    expect(out(s, 'echo $(( 7 / 2 )) $(( 2 ** 10 ))')).toBe('3 1024\n');
  });

  it('exit codes, && and ||', () => {
    const s = sh();
    expect(out(s, 'false; echo $?')).toBe('1\n');
    expect(out(s, 'true && echo yes || echo no')).toBe('yes\n');
    expect(out(s, 'false && echo yes || echo no')).toBe('no\n');
    expect(s.run('nosuchcmd').status).toBe(127);
  });

  it('files, redirects and pipes', () => {
    const s = sh();
    s.run('mkdir -p logs && echo one > logs/a.txt && echo two >> logs/a.txt');
    expect(out(s, 'cat logs/a.txt')).toBe('one\ntwo\n');
    expect(out(s, 'cat logs/a.txt | wc -l')).toBe('2\n');
    expect(out(s, 'ls logs')).toBe('a.txt\n');
    expect(s.run('cat nope 2>/dev/null').stderr).toBe('');
    expect(out(s, 'cd logs && pwd')).toBe('/home/learner/logs\n');
    expect(out(s, 'echo *.txt')).toBe('a.txt\n');
    expect(out(s, 'cd ~; echo logs/*')).toBe('logs/a.txt\n');
  });
});

describe('control flow', () => {
  it('if / elif / else with [ ] and [[ ]]', () => {
    const s = sh();
    const script = 'usage=91\nif [ "$usage" -ge 90 ]; then\n  echo CRITICAL\nelif [ "$usage" -ge 80 ]; then\n  echo WARNING\nelse\n  echo OK\nfi';
    expect(out(s, script)).toBe('CRITICAL\n');
    expect(out(s, 'f=app.log; [[ $f == *.log ]] && echo log file')).toBe('log file\n');
    expect(out(s, '[ -d /tmp ] && echo dir')).toBe('dir\n');
    expect(out(s, 'x=; [ -z "$x" ] && echo empty')).toBe('empty\n');
  });

  it('for and while loops, functions, read', () => {
    const s = sh();
    expect(out(s, 'for site in cloud ai; do echo "$site.example.com"; done')).toBe('cloud.example.com\nai.example.com\n');
    expect(out(s, 'i=1; while [ $i -le 3 ]; do echo $i; i=$((i+1)); done')).toBe('1\n2\n3\n');
    expect(out(s, 'greet() { local who=$1; echo "hello $who"; }; greet Nico')).toBe('hello Nico\n');
    expect(out(s, 'printf "a b\\nc d\\n" | while read first second; do echo "$second-$first"; done')).toBe('b-a\nd-c\n');
    expect(out(s, 'for n in 1 2 3 4; do [ $n -eq 3 ] && break; echo $n; done')).toBe('1\n2\n');
  });

  it('scripts with arguments, chmod and set -e', () => {
    const s = sh({ files: { 'hello.sh': '#!/bin/bash\necho "Hello, $1 ($# args)"\n' } });
    expect(out(s, 'bash hello.sh Nico')).toBe('Hello, Nico (1 args)\n');
    expect(s.run('./hello.sh').stderr).toContain('Permission denied');
    s.run('chmod +x hello.sh');
    expect(out(s, './hello.sh you')).toBe('Hello, you (1 args)\n');
    s.fs.write('/home/learner/strict.sh', 'set -e\necho start\nfalse\necho never\n');
    const r = s.run('bash strict.sh');
    expect(r.stdout).toBe('start\n');
    expect(r.status).toBe(1);
    s.fs.write('/home/learner/exit.sh', 'echo bye\nexit 3\n');
    expect(s.run('bash exit.sh; echo "code $?"').stdout).toBe('bye\ncode 3\n');
  });

  it('knows when a line is unfinished', () => {
    expect(isIncomplete('if true; then')).toBe(true);
    expect(isIncomplete('for x in a b; do')).toBe(true);
    expect(isIncomplete('echo "open')).toBe(true);
    expect(isIncomplete('echo done')).toBe(false);
  });
});

describe('scripts that call scripts', () => {
  // A deploy script, and a pretend aws that a test puts in front of the real one
  const DEPLOY = '#!/bin/bash\nset -euo pipefail\naws s3 sync site/ s3://my-site/ --delete\naws cloudfront create-invalidation --distribution-id E123 --paths "/*" > /dev/null\necho deployed\n';
  const FAKE_AWS = '#!/bin/bash\necho "aws $*" >> "$FAKE_AWS_LOG"\nif [ "${1:-}" = "${FAKE_AWS_FAIL:-none}" ]; then exit 1; fi\nexit 0\n';
  const files = { 'deploy.sh': { content: DEPLOY, mode: 0o755 }, 'test/bin/aws': { content: FAKE_AWS, mode: 0o755 }, 'site/index.html': 'v2' };
  const account = { buckets: { 'my-site': { 'index.html': 'v1' } }, distributions: { E123: {} } };

  it('finds a command in the folders of PATH, first match first', () => {
    const s = sh({ files, aws: account });
    expect(out(s, 'command -v aws')).toBe('/usr/bin/aws\n');
    expect(out(s, 'PATH="$PWD/test/bin:$PATH" command -v aws')).toBe('/home/learner/test/bin/aws\n');
    expect(out(s, 'command -v aws')).toBe('/usr/bin/aws\n'); // the change lasted for one command
    expect(out(s, 'PATH="$PWD/test/bin:$PATH"; type aws; which aws')).toBe('aws is /home/learner/test/bin/aws\n/home/learner/test/bin/aws\n');
    expect(out(s, 'type echo; command -v cd')).toBe('echo is a shell builtin\ncd\n'); // builtins never come from PATH
  });

  it('runs a script against a pretend aws that logs its calls', () => {
    const s = sh({ files, aws: account });
    const r = s.run('PATH="$PWD/test/bin:$PATH" FAKE_AWS_LOG="$PWD/calls.log" ./deploy.sh');
    expect(r.stdout).toBe('deployed\n');
    expect(s.fs.read('/home/learner/calls.log')).toBe('aws s3 sync site/ s3://my-site/ --delete\naws cloudfront create-invalidation --distribution-id E123 --paths /*\n');
    // The practice account was never reached
    expect(s.aws.calls).toEqual([]);
    expect(s.aws.objects('my-site')['index.html'].body).toBe('v1');
    // Without the folder in front, the same script uses the practice account
    s.run('./deploy.sh');
    expect(s.aws.objects('my-site')['index.html'].body).toBe('v2');
  });

  it('lets a test make the pretend aws fail', () => {
    const s = sh({ files, aws: account });
    const r = s.run('FAKE_AWS_FAIL=cloudfront PATH="$PWD/test/bin:$PATH" FAKE_AWS_LOG="$PWD/calls.log" ./deploy.sh; echo "code $?"');
    expect(r.stdout).toBe('code 1\n');
    expect(s.fs.read('/home/learner/calls.log')).toContain('aws cloudfront create-invalidation');
    expect(out(s, 'echo "[${FAKE_AWS_FAIL:-unset}]"')).toBe('[unset]\n');
  });

  it('needs the file to be runnable, and the system folders to be on PATH', () => {
    const s = sh({ files: { ...files, 'test/bin/aws': FAKE_AWS } });
    expect(out(s, 'PATH="$PWD/test/bin:$PATH" command -v aws')).toBe('/usr/bin/aws\n');
    const r = s.run('PATH="$PWD/test/bin"; ls');
    expect(r.stderr).toBe('bash: ls: command not found\n');
    expect(r.status).toBe(127);
  });

  it('keeps what a function or read assigns when a variable is set in front of it', () => {
    const s = sh();
    expect(out(s, 'run() { code=7; }; MODE=test run; echo "$code [${MODE:-unset}]"')).toBe('7 [unset]\n');
    expect(out(s, 'echo "a:b" > pair.txt; IFS=: read -r left right < pair.txt; echo "$right $left"')).toBe('b a\n');
  });
});

describe('functions under set -e', () => {
  it('ignores set -e inside a function called before || or as an if test', () => {
    const s = sh({ files: {
      'plain.sh': 'set -e\nbuild() { false; echo "carried on"; }\nbuild\necho end\n',
      'or.sh': 'set -e\nbuild() { false; echo "carried on"; }\nbuild || echo "build failed"\necho end\n',
      'if.sh': 'set -e\nbuild() { false; echo "carried on"; }\nif build; then echo ok; fi\n',
      'return.sh': 'set -e\nbuild() { false || return 1; echo "carried on"; }\nbuild || echo "build failed"\necho end\n',
    } });
    expect(s.run('bash plain.sh; echo "code $?"').stdout).toBe('code 1\n');
    expect(out(s, 'bash or.sh')).toBe('carried on\nend\n');
    expect(out(s, 'bash if.sh')).toBe('carried on\nok\n');
    expect(out(s, 'bash return.sh')).toBe('build failed\nend\n');
  });

  it('((failed++)) from 0 ends a script under set -e; failed=$((failed + 1)) does not', () => {
    const s = sh({ files: {
      'bad.sh': 'set -e\nfailed=0\nfalse || ((failed++))\necho "failed: $failed"\n',
      'good.sh': 'set -e\nfailed=0\nfalse || failed=$((failed + 1))\necho "failed: $failed"\n',
    } });
    const bad = s.run('bash bad.sh');
    expect(bad.stdout).toBe('');
    expect(bad.status).toBe(1);
    expect(out(s, 'bash good.sh')).toBe('failed: 1\n');
  });
});

describe('more Bash', () => {
  it("$'...' strings: a line break inside a command", () => {
    const s = sh();
    expect(out(s, `summary=""; summary="\${summary}✓ shop"$'\\n'; summary="\${summary}✗ blog"$'\\n'; printf '%s' "$summary"`)).toBe('✓ shop\n✗ blog\n');
    expect(out(s, `echo $'a\\tb' $'it\\'s' "$'kept'"`)).toBe("a\tb it's $'kept'\n");
    expect(isIncomplete("echo $'open")).toBe(true);
  });

  it('indexed arrays', () => {
    const s = sh({ files: { 'a.txt': '', 'b.txt': '' } });
    expect(out(s, 'sites=(shop blog docs); echo "${#sites[@]}: ${sites[0]} ${sites[-1]}"')).toBe('3: shop docs\n');
    expect(out(s, 'lines=(); lines+=("✓ shop"); lines+=("✗ the blog"); printf "%s\\n" "${lines[@]}"')).toBe('✓ shop\n✗ the blog\n');
    expect(out(s, 'for l in "${lines[@]}"; do echo "<$l>"; done')).toBe('<✓ shop>\n<✗ the blog>\n');
    expect(out(s, 'files=(*.txt); echo "${files[*]}"; n=1; files[n]=c.txt; echo "${files[1]} ${!files[@]}"')).toBe('a.txt b.txt\nc.txt 0 1\n');
    expect(out(s, 'f() { local mine=(); mine+=("a b"); echo "${#mine[@]}"; }; f; echo "[${#mine[@]}]"')).toBe('1\n[0]\n');
    expect(out(s, 'g() { local two=("a b" c) note="(draft)"; echo "${#two[@]} ${two[0]} $note"; }; g')).toBe('2 a b (draft)\n');
    // An empty list is no word at all, also for "$@"
    expect(out(s, 'none=(); for x in "${none[@]}"; do echo never; done; set --; for x in "$@"; do echo never; done; echo "$#"')).toBe('0\n');
    expect(out(s, 'for x in "" "a"; do echo "<$x>"; done')).toBe('<>\n<a>\n');
    expect(isIncomplete('sites=(shop blog')).toBe(true);
  });

  it('case ... esac', () => {
    const s = sh();
    const pick = 'pick() { case "$1" in all) echo every ;; shop|blog) echo "one: $1" ;; *.txt) echo text ;; *) echo "unknown: $1"; return 2 ;; esac; }';
    s.run(pick);
    expect(out(s, 'pick all; pick blog; pick notes/a.txt')).toBe('every\none: blog\ntext\n');
    expect(s.run('pick zzz').status).toBe(2);
    expect(out(s, 'case "$HOME" in\n  /home/*)\n    echo home\n    ;;\n  (*) echo other ;;\nesac')).toBe('home\n');
    expect(s.run('case x in y) echo no ;; esac').status).toBe(0);
    expect(isIncomplete('case "$1" in')).toBe(true);
    expect(isIncomplete('case "$1" in all) echo a ;; esac')).toBe(false);
  });
});

describe('text tools for log digging', () => {
  const s = sh({ files: { 'access.log': LOG } });

  it('grep', () => {
    expect(out(s, 'grep -c " 500 " access.log')).toBe('2\n');
    expect(out(s, 'grep -E "\\" 5[0-9]{2} " access.log | wc -l')).toBe('3\n');
    expect(out(s, 'grep -v " 200 " access.log | head -n 1')).toContain('/login');
    expect(s.run('grep -q teapot access.log').status).toBe(1);
  });

  it('awk, sort and uniq -c', () => {
    expect(out(s, "awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -n 1")).toBe('      3 10.0.0.1\n');
    expect(out(s, "awk '$9 >= 500 {print $7}' access.log")).toBe('/login\n/api\n/api\n');
    expect(out(s, "awk '{ bytes += $10 } END { print bytes }' access.log")).toBe('1280\n');
    expect(out(s, "awk '{ hits[$9]++ } END { for (code in hits) print code, hits[code] }' access.log | sort")).toBe('200 2\n500 2\n502 1\n');
    expect(out(s, "awk -F: '{print $2\":\"$3}' access.log | sort | uniq | head -n 1")).toBe('02:14\n');
    expect(out(s, 'awk \'NR==2 {printf "%s has %d fields\\n", $1, NF}\' access.log')).toBe('10.0.0.2 has 10 fields\n');
  });

  it('cut, tr, sed, head, tail', () => {
    expect(out(s, 'head -n 1 access.log | cut -d" " -f1')).toBe('10.0.0.1\n');
    expect(out(s, 'echo "85%" | tr -d "%"')).toBe('85\n');
    expect(out(s, 'echo hello | tr a-z A-Z')).toBe('HELLO\n');
    expect(out(s, "echo 'GET /api' | sed 's/GET/POST/'")).toBe('POST /api\n');
    expect(out(s, 'tail -n 1 access.log | grep -o "[0-9]*$"')).toBe('64\n');
    expect(out(s, 'seq 10 | tail -n +8')).toBe('8\n9\n10\n');
  });
});

describe('system and web', () => {
  it('df and the disk usage pipeline', () => {
    const s = sh({ disk: [{ fs: '/dev/xvda1', size: 20, used: 17, mount: '/' }] });
    expect(out(s, 'df -h /')).toContain('85% /');
    expect(out(s, "df -h / | awk 'NR==2 {print $5}' | tr -d '%'")).toBe('85\n');
  });

  it('curl status codes and failures', () => {
    const s = sh({ web: { 'https://example.com': { status: 200, body: '<title>Hi</title>' }, 'https://down.example.com': { status: 503 }, 'https://slow.example.com': { ms: 9000 } } });
    expect(out(s, 'curl -s -o /dev/null -w "%{http_code}" https://example.com')).toBe('200');
    expect(out(s, 'curl -s https://example.com | grep -c "<title>"')).toBe('1\n');
    expect(s.run('curl -sf https://down.example.com').status).toBe(22);
    expect(s.run('curl -s --max-time 5 https://slow.example.com').status).toBe(28);
    expect(s.run('curl -s https://nowhere.example').status).toBe(6);
  });

  it('tar and find', () => {
    const s = sh({ files: { 'projects/site/index.html': '<h1>hi</h1>', 'projects/notes.txt': 'notes' } });
    s.run('tar -czf backup.tar.gz projects');
    expect(out(s, 'tar -tzf backup.tar.gz')).toContain('projects/site/index.html');
    expect(out(s, 'find projects -name "*.html"')).toBe('projects/site/index.html\n');
    expect(out(s, 'find projects -type f | wc -l')).toBe('2\n');
  });

  it('crontab', () => {
    const s = sh();
    s.fs.write('/home/learner/jobs', '0 2 * * * /home/learner/backup.sh\n');
    expect(s.run('crontab jobs').status).toBe(0);
    expect(out(s, 'crontab -l')).toBe('0 2 * * * /home/learner/backup.sh\n');
    s.fs.write('/home/learner/bad', 'every night run it\n');
    expect(s.run('crontab bad').status).toBe(1);
  });
});

describe('pretend AWS', () => {
  it('s3 cp, ls, rm and sync', () => {
    const s = sh({ files: { 'site/index.html': 'v1', 'site/app.js': 'js', 'backup.tar.gz': 'zip' }, aws: { buckets: { 'study-backups': {}, 'my-site': { 'old.html': 'x' } } } });
    expect(out(s, 'aws s3 cp backup.tar.gz s3://study-backups/backups/')).toBe('upload: ./backup.tar.gz to s3://study-backups/backups/backup.tar.gz\n');
    expect(out(s, 'aws s3 ls s3://study-backups/backups/')).toMatch(/backup\.tar\.gz\n$/);
    expect(out(s, 'aws s3 ls s3://study-backups/')).toContain('PRE backups/');
    s.run('aws s3 sync site/ s3://my-site --delete');
    expect(s.aws.keys('my-site')).toEqual(['app.js', 'index.html']);
    expect(out(s, 'aws s3 rm s3://study-backups/backups/backup.tar.gz')).toBe('delete: s3://study-backups/backups/backup.tar.gz\n');
    expect(s.run('aws s3 ls s3://nope').status).toBe(1);
  });

  it('cloudfront and secrets manager', () => {
    const s = sh({ aws: { distributions: { E123: {} }, secrets: { 'deploy/config': '{"bucket":"my-site","distribution":"E123"}' } } });
    expect(out(s, 'aws cloudfront create-invalidation --distribution-id E123 --paths "/*" --query Invalidation.Status --output text')).toBe('InProgress\n');
    expect(s.aws.distributions.E123.invalidations).toHaveLength(1);
    expect(out(s, 'aws secretsmanager get-secret-value --secret-id deploy/config --query SecretString --output text | jq -r .bucket')).toBe('my-site\n');
    expect(s.run('aws secretsmanager get-secret-value --secret-id missing').status).toBe(254);
  });

  it('keep only the newest 7 backups', () => {
    const objects = {};
    for (let d = 1; d <= 10; d++) objects[`backups/projects-2026-10-${String(d).padStart(2, '0')}.tar.gz`] = { body: 'x', mtime: Date.UTC(2026, 9, d) };
    const s = sh({ aws: { buckets: { 'study-backups': objects } } });
    s.run("aws s3 ls s3://study-backups/backups/ | awk '{print $4}' | sort -r | tail -n +8 | while read old; do aws s3 rm \"s3://study-backups/backups/$old\"; done");
    expect(s.aws.keys('study-backups')).toHaveLength(7);
    expect(s.aws.keys('study-backups')[0]).toBe('backups/projects-2026-10-04.tar.gz');
  });
});

// Everything below was compared with real Bash 5.2, line for line.
describe('exported variables', () => {
  const CHILD = '#!/bin/bash\necho "A=${A:-unset} B=${B:-unset} C=${C:-unset}"\n';
  const files = { 'child.sh': { content: CHILD, mode: 0o755 } };

  it('hands a program only the variables that were exported', () => {
    const s = sh({ files });
    expect(out(s, 'A=1; export B=2; C=3 ./child.sh')).toBe('A=unset B=2 C=3\n');
    expect(out(s, './child.sh')).toBe('A=unset B=2 C=unset\n');
    expect(out(s, 'export A; ./child.sh')).toBe('A=1 B=2 C=unset\n');
    expect(out(s, 'bash child.sh; bash -c \'echo "${A:-unset} ${C:-unset}"\'')).toBe('A=1 B=2 C=unset\n1 unset\n');
  });

  it('export -n, unset and declare -x', () => {
    const s = sh({ files });
    expect(out(s, 'export A=1; export -n A; ./child.sh; echo "$A"')).toBe('A=unset B=unset C=unset\n1\n');
    expect(out(s, 'export B=2; unset B; B=again; ./child.sh')).toBe('A=unset B=unset C=unset\n');
    expect(out(s, 'declare -x C=3; ./child.sh')).toBe('A=unset B=unset C=3\n');
  });

  it('reaches a program two levels down, and a function called with a variable in front', () => {
    const s = sh({ files: { ...files, 'middle.sh': { content: '#!/bin/bash\n./child.sh\n', mode: 0o755 } } });
    expect(out(s, 'A=plain; ./middle.sh; export A; ./middle.sh')).toBe('A=unset B=unset C=unset\nA=plain B=unset C=unset\n');
    // B=2 in front of a function: the programs it starts see B, and B is gone afterwards
    expect(out(s, 'run() { ./middle.sh; }; B=2 run; ./middle.sh')).toBe('A=plain B=2 C=unset\nA=plain B=unset C=unset\n');
  });

  it('keeps plain variables in ( ), $( ) and pipes, which are copies of this shell', () => {
    const s = sh();
    expect(out(s, 'V=plain; ( echo "sub $V" ); echo "subst $(echo $V)"; echo x | while read _; do echo "pipe $V"; done')).toBe('sub plain\nsubst plain\npipe plain\n');
  });

  it('env and printenv list what a program would receive', () => {
    const s = sh();
    expect(out(s, 'ZZ_PLAIN=1; export ZZ_EXP=2; env | grep "^ZZ_"')).toBe('ZZ_EXP=2\n');
    expect(s.run('printenv ZZ_PLAIN').status).toBe(1);
    expect(out(s, 'printenv ZZ_EXP')).toBe('2\n');
  });

  it('a program does not inherit set -e, functions or arrays', () => {
    const s = sh({ files: { 'child.sh': { content: '#!/bin/bash\nfalse\necho "survived: $(type -t helper || echo no helper), ${#list[@]} items"\n', mode: 0o755 } } });
    expect(out(s, 'set -e; helper() { :; }; list=(a b); ./child.sh')).toBe('survived: no helper, 0 items\n');
    const t = sh();
    expect(out(t, 'set -e; V=plain; bash -c \'false; echo "survived [${V:-unset}]"\'')).toBe('survived [unset]\n');
  });
});

describe('set -e and compound commands', () => {
  const run = (script) => { const r = sh().run(script); return `${r.stdout}[${r.status}]`; };

  it('carries on after a loop, if, case or { } whose last command was an ignored failure', () => {
    expect(run('set -e\nfor x in a b; do [ "$x" = a ] && echo "is a"; done\necho "reached $?"')).toBe('is a\nreached 1\n[0]');
    expect(run('set -e\ni=0\nwhile [ $i -lt 2 ]; do i=$((i+1)); [ $i -eq 5 ] && echo five; done\necho "reached $?"')).toBe('reached 1\n[0]');
    expect(run('set -e\nif true; then [ 1 -eq 2 ] && echo x; fi\necho "reached $?"')).toBe('reached 1\n[0]');
    expect(run('set -e\n{ [ 1 -eq 2 ] && echo x; }\necho "reached $?"')).toBe('reached 1\n[0]');
    expect(run('set -e\ncase x in x) [ 1 -eq 2 ] && echo x ;; esac\necho "reached $?"')).toBe('reached 1\n[0]');
  });

  it('still stops for a plain failure inside them, for ( ) and for a function that ends that way', () => {
    expect(run('set -e\nfor x in a b; do echo $x; false; done\necho "not reached"')).toBe('a\n[1]');
    expect(run('set -e\nif true; then false; fi\necho "not reached"')).toBe('[1]');
    expect(run('set -e\n( [ 1 -eq 2 ] && echo x )\necho "not reached"')).toBe('[1]');
    expect(run('set -e\nf() { for x in a b; do [ "$x" = a ] && echo "is a"; done; }\nf\necho "not reached"')).toBe('is a\n[1]');
  });

  it('counts the ways to add one', () => {
    expect(run('set -e\nn=0\n((++n)); ((n += 1)); : $((n++)); ((n++)) || true; n=$((n + 1)); let "n += 1"; echo $n')).toBe('6\n[0]');
    expect(run('set -e\nn=0\n((n++))\necho "not reached"')).toBe('[1]');
    expect(run('set -e\nn=0\nlet n++\necho "not reached"')).toBe('[1]');
  });
});

describe('more Bash, second pass', () => {
  it('[[ ]] right before ; && || and )', () => {
    const s = sh();
    expect(out(s, 'if [[ -f nofile ]]; then echo y; else echo n; fi')).toBe('n\n');
    expect(out(s, 'set -- a b; while [[ $# -gt 0 ]]; do echo "$1"; shift; done')).toBe('a\nb\n');
    expect(out(s, 'x=abc; if [[ -n $x && $x != b* ]]; then echo and; fi; [[ $x == a* ]]&& echo tight; ( [[ a == a ]] ) && echo sub')).toBe('and\ntight\nsub\n');
    expect(isIncomplete('if [[ -f x ]]; then')).toBe(true);
  });

  it('let', () => {
    const s = sh();
    expect(out(s, 'n=0; let "n += 1"; echo "$? $n"; let n++; echo "$? $n"; z=0; let z++; echo "$? $z"')).toBe('0 1\n0 2\n1 1\n');
    expect(out(s, 'let "a = 3 * 4" "b = a + 1"; echo "$a $b"')).toBe('12 13\n');
    expect(s.run('let').status).toBe(1);
  });

  it('here-strings', () => {
    const s = sh();
    expect(out(s, 'line="shop shop-site-prod E1 E2"; read -r name bucket ids <<< "$line"; echo "$name $bucket [$ids]"')).toBe('shop shop-site-prod [E1 E2]\n');
    expect(out(s, 'while read -r w; do echo "w=$w"; done <<< "x"; grep -c o <<< "foo"')).toBe('w=x\n1\n');
  });

  it('says that here-documents are missing, instead of pointing at a stray <', () => {
    const r = sh().run('cat << EOF\nhello\nEOF');
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('here-documents (<< EOF) are not part of this practice shell');
  });

  it('a variable in front of a builtin lasts for that command only', () => {
    const s = sh();
    expect(out(s, 'IFS=, read -r a b <<< "1,2"; echo "$a-$b"; set -- x y; echo "$*"')).toBe('1-2\nx y\n');
  });

  it('"$*" and "${list[*]}" join with the first character of IFS', () => {
    const s = sh();
    expect(out(s, 'set -- a b c; list=(1 2 3); IFS=,; echo "$*" "${list[*]}"; unset IFS; echo "$*"')).toBe('a,b,c 1,2,3\na b c\n');
  });

  it('array defaults and slices', () => {
    const s = sh();
    expect(out(s, 'set -u; a=(); echo "[${a[@]:-none}] [${a[0]:-none}]"')).toBe('[none] [none]\n');
    expect(out(s, 'a=(x y z); echo "[${a[@]:-none}] [${a[@]:1}] [${a[@]:1:1}] [${a[@]:+some}] [${a[5]:-five}] [${a[1]:-def}]"')).toBe('[x y z] [y z] [y] [some] [five] [y]\n');
    expect(out(s, 'a=(x y z); for i in "${a[@]:1}"; do echo "i=$i"; done')).toBe('i=y\ni=z\n');
  });

  it("$'...' with octal, hex and unicode escapes", () => {
    const s = sh();
    expect(out(s, "RED=$'\\033[0;31m'; NC=$'\\e[0m'; printf '%s' \"${RED}x${NC}\"")).toBe('\u001b[0;31mx\u001b[0m');
    expect(out(s, "echo $'\\x41\\101\\u00e9'")).toBe('AAé\n');
  });

  it('type -t', () => {
    const s = sh();
    expect(out(s, 'f() { :; }; type -t f; type -t echo; type -t grep')).toBe('function\nbuiltin\nfile\n');
    expect(s.run('type -t nothing-here').status).toBe(1);
  });
});

describe('commands found through PATH: the edges', () => {
  const tool = (text) => ({ content: `#!/bin/bash\necho "${text}"\n`, mode: 0o755 });

  it('skips a file that is not runnable, and a folder with the name', () => {
    const s = sh({ files: { 'bin/cat': '#!/bin/bash\necho fake\n', 'bin2/cat/keep': 'x', 'f.txt': 'real\n' } });
    expect(out(s, 'PATH="$PWD/bin:$PWD/bin2:$PATH" cat f.txt')).toBe('real\n');
  });

  it('a folder later in the list loses, a relative folder works', () => {
    const s = sh({ files: { 'bin/cat': tool('fake cat'), 'f.txt': 'real\n' } });
    expect(out(s, 'PATH="$PATH:$PWD/bin" cat f.txt')).toBe('real\n');
    expect(out(s, 'PATH="bin:$PATH" cat f.txt')).toBe('fake cat\n');
    expect(out(s, 'cd /tmp; PATH="bin:$PATH" cat /home/learner/f.txt')).toBe('real\n');
  });

  it('a function wins over a file, and a builtin can not be replaced', () => {
    const s = sh({ files: { 'bin/tool': tool('file'), 'bin/echo': { content: '#!/bin/bash\nprintf "FAKE\\n"\n', mode: 0o755 } } });
    expect(out(s, 'PATH="$PWD/bin:$PATH"; tool() { echo function; }; tool; unset -f tool; tool; echo real')).toBe('function\nfile\nreal\n');
  });

  it('passes the arguments and the exit code, also to the script that called it', () => {
    const s = sh({ files: { 'bin/date': { content: '#!/bin/bash\necho "fake date $*"\nexit 3\n', mode: 0o755 }, 'run.sh': { content: '#!/bin/bash\ndate +%F\necho "code $?"\n', mode: 0o755 } } });
    expect(out(s, 'PATH="$PWD/bin:$PATH" ./run.sh')).toBe('fake date +%F\ncode 3\n');
    expect(out(s, './run.sh')).toMatch(/^\d{4}-\d\d-\d\d\ncode 0\n$/);
  });

  it('with an empty PATH only builtins are left', () => {
    const s = sh();
    const r = s.run('PATH=""; echo builtin; ls; echo "code $?"; command -v grep; echo "code $?"');
    expect(r.stdout).toBe('builtin\ncode 127\ncode 1\n');
  });
});

describe('pretend AWS: failing the way the real command line does', () => {
  const account = { buckets: { 'my-site': { 'index.html': 'v1' } }, distributions: { E123: {} } };

  it('a wrong distribution ID is an error from the service: 254', () => {
    const s = sh({ aws: account });
    const r = s.run('aws cloudfront create-invalidation --distribution-id E12 --paths "/*"');
    expect(r.status).toBe(254);
    expect(r.stderr).toContain('An error occurred (NoSuchDistribution) when calling the CreateInvalidation operation');
    expect(r.stdout).toBe('');
  });

  it('a missing parameter is refused before AWS is asked: 252', () => {
    const s = sh({ aws: account });
    const noId = s.run('aws cloudfront create-invalidation --paths "/*"');
    expect(noId.status).toBe(252);
    expect(noId.stderr).toContain('the following arguments are required: --distribution-id');
    const noPaths = s.run('aws cloudfront create-invalidation --distribution-id E123');
    expect(noPaths.status).toBe(252);
    expect(noPaths.stderr).toContain('Missing required parameter in input: "InvalidationBatch"');
    expect(s.run('aws cloudfront get-invalidation --distribution-id E123').status).toBe(252);
    expect(s.run('aws').status).toBe(252);
    expect(s.aws.distributions.E123.invalidations).toHaveLength(0);
  });

  it('a local file that is not there: 255, and nothing is uploaded', () => {
    const s = sh({ aws: account });
    const r = s.run('aws s3 cp site/index.html s3://my-site/index.html');
    expect(r.status).toBe(255);
    expect(r.stderr).toContain('The user-provided path site/index.html does not exist.');
    expect(s.aws.objects('my-site')['index.html'].body).toBe('v1');
    expect(s.run('aws s3 sync nowhere/ s3://my-site/').status).toBe(255);
  });

  it('a bucket that does not exist stops sync and cp', () => {
    const s = sh({ files: { 'site/index.html': 'v2' }, aws: account });
    const r = s.run('aws s3 sync site/ s3://no-such-bucket/ --delete');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('(NoSuchBucket)');
    expect(s.run('aws s3 cp site/index.html s3://no-such-bucket/index.html').status).toBe(1);
  });

  it('several invalidation paths, and /* left without quotes', () => {
    const s = sh({ aws: account });
    s.run('aws cloudfront create-invalidation --distribution-id E123 --paths /index.html /prices.html > /dev/null');
    expect(s.aws.distributions.E123.invalidations[0].InvalidationBatch.Paths.Items).toEqual(['/index.html', '/prices.html']);
    // Without quotes the shell replaces /* with the top folders of the disk: not the path that was meant
    s.run('aws cloudfront create-invalidation --distribution-id E123 --paths /* > /dev/null');
    expect(s.aws.distributions.E123.invalidations[1].InvalidationBatch.Paths.Items).not.toContain('/*');
  });
});

describe('getopts', () => {
  const script = (body) => ({ files: { 'tool.sh': { content: `#!/bin/bash\n${body}\n`, mode: 0o755 } } });
  const LOOP = 'while getopts ":nr:" opt; do\n  case "$opt" in\n    n) echo "n" ;;\n    r) echo "r=$OPTARG" ;;\n    :) echo "missing value for -$OPTARG" ;;\n    *) echo "unknown -$OPTARG" ;;\n  esac\ndone\nshift $((OPTIND - 1))\necho "left: $# [$*]"';

  it('reads switches and values in any order, apart or grouped', () => {
    const s = sh(script(LOOP));
    expect(out(s, './tool.sh -n -r us-east-1 report')).toBe('n\nr=us-east-1\nleft: 1 [report]\n');
    expect(out(s, './tool.sh -r us-east-1 -n report')).toBe('r=us-east-1\nn\nleft: 1 [report]\n');
    expect(out(s, './tool.sh -nr us-east-1 stop')).toBe('n\nr=us-east-1\nleft: 1 [stop]\n');
    expect(out(s, './tool.sh -rus-west-2 -n x y')).toBe('r=us-west-2\nn\nleft: 2 [x y]\n');
  });

  it('stops at the first word that is not an option, and at --', () => {
    const s = sh(script(LOOP));
    expect(out(s, './tool.sh report -n')).toBe('left: 2 [report -n]\n');
    expect(out(s, './tool.sh -n -- -r')).toBe('n\nleft: 1 [-r]\n');
    expect(out(s, './tool.sh')).toBe('left: 0 []\n');
    expect(out(s, './tool.sh -')).toBe('left: 1 [-]\n');
  });

  it('with a leading colon: ? for an unknown letter, : for a missing value, the letter in OPTARG', () => {
    const s = sh(script(LOOP));
    expect(out(s, './tool.sh -x report')).toBe('unknown -x\nleft: 1 [report]\n');
    expect(out(s, './tool.sh -r')).toBe('missing value for -r\nleft: 0 []\n');
    expect(out(s, './tool.sh -nx -r a b')).toBe('n\nunknown -x\nr=a\nleft: 1 [b]\n');
  });

  it('without the colon it prints Bash\'s own messages and unsets OPTARG', () => {
    const s = sh(script('while getopts "nr:" opt; do echo "opt=$opt OPTARG=${OPTARG-unset}"; done; echo "OPTIND=$OPTIND"'));
    const r = s.run('./tool.sh -x -r');
    expect(r.stdout).toBe('opt=? OPTARG=unset\nopt=? OPTARG=unset\nOPTIND=3\n');
    expect(r.stderr).toBe('./tool.sh: illegal option -- x\n./tool.sh: option requires an argument -- r\n');
    expect(out(s, './tool.sh -n -r v')).toBe('opt=n OPTARG=unset\nopt=r OPTARG=v\nOPTIND=4\n');
  });

  it('OPTIND=1 starts again; a function reads its own arguments; type knows it', () => {
    const s = sh();
    expect(out(s, 'set -- -n stop; while getopts ":n" o; do echo "got $o"; done; echo $OPTIND')).toBe('got n\n2\n');
    expect(out(s, 'while getopts ":n" o; do echo "got $o"; done; echo "again: $?"')).toBe('again: 0\n');
    expect(out(s, 'OPTIND=1; while getopts ":n" o; do echo "got $o"; done')).toBe('got n\n');
    expect(out(s, 'f() { local OPTIND=1 o; while getopts "a" o; do echo "f got $o"; done; }; f -a; f -a')).toBe('f got a\nf got a\n');
    expect(out(s, 'OPTIND=1; getopts "a" o -a; echo "$? $o $OPTIND"; getopts "a" o -a; echo "$? $o"')).toBe('0 a 2\n1 ?\n');
    expect(out(s, 'type -t getopts')).toBe('builtin\n');
    expect(s.run('getopts').status).toBe(2);
  });
});

describe('found by the tester of Bash 6', () => {
  it('export NAME=$(...) and local NAME=$(...) keep the whole value, as a plain assignment does', () => {
    const s = sh({});
    expect(out(s, 'export v=$(printf "a\\tb c"); echo "[$v]"')).toBe('[a\tb c]\n');
    expect(out(s, 'f() { local x=$(printf "a b"); echo "[$x]"; }; f')).toBe('[a b]\n');
    expect(out(s, 'export w=$(echo "*"); echo "[$w]"')).toBe('[*]\n');
  });

  it('read -a puts the words of a line in an array', () => {
    const s = sh({});
    expect(out(s, 'read -ra parts <<< "us-east-1 us-west-2\teu-west-1"; echo "${#parts[@]} ${parts[2]}"')).toBe('3 eu-west-1\n');
    expect(out(s, 'read -r -a none <<< ""; echo "${#none[@]}"')).toBe('0\n');
  });

  it('getopts: OPTIND is 1 in a new shell, and setting it starts again even inside a group', () => {
    const s = sh({});
    expect(out(s, 'echo "$OPTIND"')).toBe('1\n');
    expect(out(s, 'set -- -abc; getopts ":abc" o; echo "$o"; OPTIND=1; getopts ":abc" o; echo "$o"; getopts ":abc" o; echo "$o"')).toBe('a\na\nb\n');
    expect(out(s, 'f() { local OPTIND=1 o; while getopts ":n" o; do :; done; }; OPTIND=1; f -n -n; echo "$OPTIND"')).toBe('1\n');
  });

  it('date -v with months and years stops at the end of a month, as the Mac does; -j is accepted', () => {
    const at = (now, cmd) => out(new Shell({ now }), cmd).trim();
    expect(at('2026-03-31T12:00:00Z', 'date -u -v-1m +%F')).toBe('2026-02-28');
    expect(at('2026-01-31T12:00:00Z', 'date -u -v+1m +%F')).toBe('2026-02-28');
    expect(at('2024-02-29T12:00:00Z', 'date -u -v+1y +%F')).toBe('2025-02-28');
    expect(at('2026-10-29T22:30:00Z', 'date -j -u -v-30d +%F')).toBe('2026-09-29');
  });

  it('aws only sees AWS_REGION when it is exported or written in front of the command', () => {
    const s = sh({ aws: FLEET });
    const count = 'aws ec2 describe-instances --query "length(Reservations)"';
    expect(out(s, `AWS_REGION=us-west-2; ${count}`).trim()).toBe('4');
    expect(out(s, `AWS_REGION=us-west-2 ${count}`).trim()).toBe('1');
    expect(out(s, `export AWS_REGION; ${count}`).trim()).toBe('1');
    expect(out(s, `${count} --region us-east-1`).trim()).toBe('4');
  });

  it('--output text writes a list that lands in a column the way Python does', () => {
    const s = sh({ aws: FLEET });
    const text = out(s, 'aws ec2 describe-instances --instance-ids i-0a1b2c3d4e5f60003 i-0a1b2c3d4e5f60005 --query "Reservations[].Instances[].{I: InstanceId, T: Tags[?Key==\'Env\']}" --output text');
    expect(text).toContain("i-0a1b2c3d4e5f60003\t[{'Key': 'Env', 'Value': 'dev'}]");
    expect(text).not.toContain('[object');
  });
});

describe('date -v (the Mac form) next to date -d (the Linux form)', () => {
  it('both give the date some days ago, so a script can try one and fall back to the other', () => {
    const s = sh();
    expect(out(s, 'date -u -v-30d +%F')).toBe('2026-09-29\n');
    expect(out(s, 'date -u -d "30 days ago" +%F')).toBe('2026-09-29\n');
    expect(out(s, 'date -u -v-30d +%F 2>/dev/null || date -u -d "30 days ago" +%F')).toBe('2026-09-29\n');
    expect(out(s, 'date -v+1d +%F; date -v-1m +%F; date -v+1y +%F; date -v-2w +%F; date -v-6H "+%F %H"')).toBe('2026-10-30\n2026-09-29\n2027-10-29\n2026-10-15\n2026-10-29 00\n');
    expect(s.run('date -v30d').status).toBe(1);
  });
});

describe('awk rules with && and ||', () => {
  it('several rules, a value handed in with -v, and text compared as text', () => {
    const s = sh({ files: { 'rows.txt': 'i-1 t3.small 2026-09-14T13:40:02+00:00 dev sam\ni-2 t3.large 2026-08-19T16:22:09+00:00 None None\ni-3 t3.micro 2026-06-01T12:00:00+00:00 prod None\ni-4 t3.micro 2026-10-27T10:15:00+00:00 dev lee\n' } });
    expect(out(s, `awk -v region="us-east-1" -v cutoff="2026-09-29" '\n  $5 == "None" { print region, $1, "no owner" }\n  $4 != "prod" && $3 < cutoff { print region, $1, "since " substr($3, 1, 10) }\n' rows.txt`))
      .toBe('us-east-1 i-1 since 2026-09-14\nus-east-1 i-2 no owner\nus-east-1 i-2 since 2026-08-19\nus-east-1 i-3 no owner\n');
    expect(out(s, `awk '$4 == "prod" || $5 == "lee" {print $1}' rows.txt`)).toBe('i-3\ni-4\n');
  });
});

// ---------------------------------------------------------------------------
// Amazon EC2 in the pretend account
// ---------------------------------------------------------------------------
const FLEET = {
  regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
  ec2: {
    'us-east-1': {
      instances: [
        { id: 'i-0a1b2c3d4e5f60001', type: 't3.medium', state: 'running', launched: '2026-03-02T09:12:44Z', publicIp: '198.51.100.21', tags: { Name: 'web-prod-1', Env: 'prod', Owner: 'maria' } },
        { id: 'i-0a1b2c3d4e5f60003', type: 't3.small', state: 'running', launched: '2026-10-26T08:03:21Z', tags: { Name: 'api-dev', Env: 'dev', Owner: 'sam' } },
        { id: 'i-0a1b2c3d4e5f60005', type: 't3.xlarge', state: 'running', launched: '2026-08-19T16:22:09Z' },
        { id: 'i-0a1b2c3d4e5f60006', type: 't3.small', state: 'stopped', launched: '2026-04-11T11:05:37Z', stoppedAt: '2026-06-30T17:48:12Z', tags: { Name: 'old report', Env: 'dev' } },
      ],
    },
    'us-west-2': { instances: [{ id: 'i-0b2c3d4e5f6a70001', type: 't3.xlarge', state: 'running', launched: '2026-10-27T10:15:00Z', tags: { Env: 'dev' } }] },
  },
};
const WEB = 'i-0a1b2c3d4e5f60001';
const API = 'i-0a1b2c3d4e5f60003';
const BARE = 'i-0a1b2c3d4e5f60005';
const OLD = 'i-0a1b2c3d4e5f60006';
const ML = 'i-0b2c3d4e5f6a70001';

describe('pretend AWS: ec2 describe-instances', () => {
  it('answers in the real shape: reservations, instances, and no Tags key on an untagged instance', () => {
    const s = sh({ aws: FLEET });
    const answer = JSON.parse(out(s, 'aws ec2 describe-instances'));
    expect(Object.keys(answer)).toEqual(['Reservations']);
    expect(answer.Reservations).toHaveLength(4);
    expect(Object.keys(answer.Reservations[0])).toEqual(['Groups', 'Instances', 'OwnerId', 'ReservationId']);
    const [web] = answer.Reservations[0].Instances;
    expect(web).toMatchObject({ InstanceId: WEB, InstanceType: 't3.medium', LaunchTime: '2026-03-02T09:12:44+00:00', State: { Code: 16, Name: 'running' }, PublicIpAddress: '198.51.100.21', Placement: { AvailabilityZone: 'us-east-1a' } });
    expect(web.Tags).toEqual([{ Key: 'Name', Value: 'web-prod-1' }, { Key: 'Env', Value: 'prod' }, { Key: 'Owner', Value: 'maria' }]);
    const bare = answer.Reservations[2].Instances[0];
    expect('Tags' in bare).toBe(false);
    const old = answer.Reservations[3].Instances[0];
    expect(old.State).toEqual({ Code: 80, Name: 'stopped' });
    expect(old.StateTransitionReason).toBe('User initiated (2026-06-30 17:48:12 GMT)');
    expect('PublicIpAddress' in old).toBe(false);
  });

  it('--region, AWS_REGION and AWS_DEFAULT_REGION choose the Region; an empty Region is not an error', () => {
    const s = sh({ aws: FLEET });
    const ids = '--query "Reservations[].Instances[].InstanceId" --output text';
    expect(out(s, `aws ec2 describe-instances --region us-west-2 ${ids}`)).toBe(`${ML}\n`);
    expect(out(s, `aws --region=us-west-2 ec2 describe-instances ${ids}`)).toBe(`${ML}\n`);
    expect(out(s, `AWS_DEFAULT_REGION=us-west-2 aws ec2 describe-instances ${ids}`)).toBe(`${ML}\n`);
    expect(out(s, `AWS_REGION=us-west-2 AWS_DEFAULT_REGION=eu-west-1 aws ec2 describe-instances ${ids}`)).toBe(`${ML}\n`);
    const empty = s.run(`aws ec2 describe-instances --region eu-west-1 ${ids}`);
    expect([empty.stdout, empty.status]).toEqual(['', 0]);
    expect(s.run(`aws ec2 describe-instances --region us-east-2 ${ids}`).stdout).toBe('');
    expect(JSON.parse(out(s, 'aws ec2 describe-instances --region eu-west-1'))).toEqual({ Reservations: [] });
    const typo = s.run('aws ec2 describe-instances --region us-east1');
    expect(typo.status).toBe(255);
    expect(typo.stderr).toContain('Could not connect to the endpoint URL: "https://ec2.us-east1.amazonaws.com/"');
    expect(s.aws.calls[0]).toMatchObject({ service: 'ec2', command: 'describe-instances', region: 'us-west-2' });
  });

  it('--filters: state, type with a wildcard, tag:key, tag-key; all filters must match, any value may', () => {
    const s = sh({ aws: FLEET });
    const ids = (filters) => out(s, `aws ec2 describe-instances --filters ${filters} --query "Reservations[].Instances[].InstanceId" --output text`).trim().split(/\s+/).filter(Boolean);
    expect(ids('"Name=instance-state-name,Values=running"')).toEqual([WEB, API, BARE]);
    expect(ids('Name=instance-state-name,Values=stopped,stopping')).toEqual([OLD]);
    expect(ids('"Name=instance-state-name,Values=running" "Name=tag:Env,Values=dev"')).toEqual([API]);
    expect(ids('Name=tag:Env,Values=dev,prod')).toEqual([WEB, API, OLD]);
    expect(ids('Name=tag-key,Values=Owner')).toEqual([WEB, API]);
    expect(ids('"Name=instance-type,Values=t3.*" Name=instance-type,Values=*large')).toEqual([BARE]);
    expect(ids('Name=instance-type,Values=t3.smal?')).toEqual([API, OLD]);
    expect(ids("'Name=tag:Name,Values=old report'")).toEqual([OLD]);
    expect(ids('Name=launch-time,Values=2026-10-26T*')).toEqual([API]);
    expect(ids(`'[{"Name": "instance-id", "Values": ["${BARE}"]}]'`)).toEqual([BARE]);
    // Names and values are case-sensitive, and a filter that matches nothing is not an error
    expect(ids('Name=tag:env,Values=dev')).toEqual([]);
    expect(ids('Name=tag:Env,Values=Dev')).toEqual([]);
  });

  it('refuses a filter it does not know, and filters that are written wrong', () => {
    const s = sh({ aws: FLEET });
    const unknown = s.run('aws ec2 describe-instances --filters Name=colour,Values=red');
    expect(unknown.status).toBe(254);
    expect(unknown.stderr).toContain("An error occurred (InvalidParameterValue) when calling the DescribeInstances operation: The filter 'colour' is invalid");
    const shape = s.run('aws ec2 describe-instances --filters Name=tag:Env,Value=dev');
    expect(shape.status).toBe(252);
    expect(shape.stderr).toContain('Unknown parameter in Filters[0]: "Value", must be one of: Name, Values');
    expect(s.run('aws ec2 describe-instances --filters instance-state-name=running').status).toBe(252);
    expect(s.run('aws ec2 describe-instances --filters running').status).toBe(252);
    // Two filters glued together with a comma, a filter split by a space, a filter without values
    const glued = s.run('aws ec2 describe-instances --filters "Name=tag:Env,Values=dev,Name=instance-state-name,Values=running"');
    expect(glued.status).toBe(252);
    expect(glued.stderr).toContain('Second instance of key "Name" encountered');
    expect(s.run('aws ec2 describe-instances --filters Name=tag:Env Values=dev').status).toBe(252);
    expect(s.run('aws ec2 describe-instances --filters Name=tag:Env').stderr).toContain('(practice shell) the filter tag:Env has no Values');
    // The real command line (argparse) takes the start of an option's name when only one option starts that way
    const singular = s.run('aws ec2 describe-instances --filter Name=tag:Env,Values=dev --query "length(Reservations)"');
    expect(singular.status).toBe(0);
    expect(singular.stdout.trim()).toBe(s.run('aws ec2 describe-instances --filters Name=tag:Env,Values=dev --query "length(Reservations)"').stdout.trim());
    expect(s.run('aws ec2 describe-instances --filterz Name=tag:Env,Values=dev').stderr).toContain('Unknown options: --filterz');
    // ... and an option written twice keeps its last value only
    const count = (filters) => Number(s.run(`aws ec2 describe-instances ${filters} --query "length(Reservations)"`).stdout);
    expect(count('--filters Name=instance-state-name,Values=running --filters Name=tag:Env,Values=dev')).toBe(count('--filters Name=tag:Env,Values=dev'));
    expect(count('--filters Name=instance-state-name,Values=running Name=tag:Env,Values=dev')).toBeLessThan(count('--filters Name=tag:Env,Values=dev'));
    expect(s.run('aws ec2 describe-instances --max-items 5').stderr).toContain('(practice shell)');
    expect(s.run('aws ec2 describe-instances extra').stderr).toContain('Unknown options: extra');
    expect(s.run('aws ec2 describe-instances --filters').stderr).toContain('argument --filters: expected at least one argument');
  });

  it('--instance-ids: the instances asked for, or the service\'s error for an ID that is wrong', () => {
    const s = sh({ aws: FLEET });
    expect(out(s, `aws ec2 describe-instances --instance-ids ${API} ${OLD} --query "Reservations[].Instances[].State.Name" --output text`)).toBe('running\tstopped\n');
    const missing = s.run('aws ec2 describe-instances --instance-ids i-0a1b2c3d4e5f6ffff');
    expect(missing.status).toBe(254);
    expect(missing.stderr).toContain("aws: [ERROR]: An error occurred (InvalidInstanceID.NotFound) when calling the DescribeInstances operation: The instance ID 'i-0a1b2c3d4e5f6ffff' does not exist");
    const malformed = s.run('aws ec2 describe-instances --instance-ids web-prod-1');
    expect(malformed.status).toBe(254);
    expect(malformed.stderr).toContain('(InvalidInstanceID.Malformed)');
    // The right ID in the wrong Region does not exist there
    const elsewhere = s.run(`aws ec2 describe-instances --instance-ids ${ML}`);
    expect(elsewhere.status).toBe(254);
    expect(elsewhere.stderr).toContain('--region us-west-2');
  });

  it('describe-regions lists the Regions that are switched on', () => {
    const s = sh({ aws: FLEET });
    expect(out(s, 'aws ec2 describe-regions --query "Regions[].RegionName" --output text')).toBe('us-east-1\tus-west-2\teu-west-1\n');
    expect(out(s, 'aws ec2 describe-regions --query "Regions[].[RegionName]" --output text')).toBe('us-east-1\nus-west-2\neu-west-1\n');
    expect(JSON.parse(out(s, 'aws ec2 describe-regions --region-names eu-west-1')).Regions).toEqual([{ Endpoint: 'ec2.eu-west-1.amazonaws.com', RegionName: 'eu-west-1', OptInStatus: 'opt-in-not-required' }]);
    expect(out(s, 'aws ec2 describe-regions --filters "Name=region-name,Values=us-*" --query "length(Regions)"')).toBe('2\n');
    // An account without ec2 in its scenario still has its default Region
    expect(out(sh(), 'aws ec2 describe-regions --query "Regions[].RegionName" --output text')).toBe('us-east-1\n');
  });
});

describe('pretend AWS: --query (JMESPath) and --output', () => {
  const q = (s, query, output = 'json') => out(s, `aws ec2 describe-instances --query "${query}" --output ${output}`);

  it('projections, flattening, multiselect lists and hashes', () => {
    const s = sh({ aws: FLEET });
    expect(JSON.parse(q(s, 'Reservations[].Instances[].InstanceId'))).toEqual([WEB, API, BARE, OLD]);
    expect(JSON.parse(q(s, 'Reservations[*].Instances[*].InstanceId'))).toEqual([[WEB], [API], [BARE], [OLD]]);
    expect(JSON.parse(q(s, 'Reservations[].Instances[].[InstanceId, State.Name]'))[3]).toEqual([OLD, 'stopped']);
    expect(JSON.parse(q(s, 'Reservations[].Instances[].{ID: InstanceId, State: State.Name}'))[0]).toEqual({ ID: WEB, State: 'running' });
    expect(JSON.parse(q(s, 'Reservations[0].Instances[0].InstanceId'))).toBe(WEB);
    expect(JSON.parse(q(s, 'Reservations[-1].Instances[0].Tags[0].Value'))).toBe('old report');
    expect(JSON.parse(q(s, 'Reservations[].Instances[] | [1:3].InstanceId'))).toEqual([API, BARE]);
    expect(q(s, 'Reservations[].Instances[].NoSuchField')).toBe('[]\n');
    expect(q(s, 'NoSuchField')).toBe('null\n');
  });

  it('filters, pipes, comparisons and functions', () => {
    const s = sh({ aws: FLEET });
    const list = (query) => JSON.parse(q(s, query));
    expect(list("Reservations[].Instances[].Tags[?Key=='Name'].Value[]")).toEqual(['web-prod-1', 'api-dev', 'old report']);
    expect(list("Reservations[].Instances[].[InstanceId, Tags[?Key=='Owner'] | [0].Value]")).toEqual([[WEB, 'maria'], [API, 'sam'], [BARE, null], [OLD, null]]);
    expect(list("Reservations[].Instances[?State.Name=='running'][].InstanceId")).toEqual([WEB, API, BARE]);
    expect(list("Reservations[].Instances[?State.Name!='running' || InstanceType=='t3.xlarge'][].InstanceId")).toEqual([BARE, OLD]);
    // Dates written year first compare as text: AWS's own examples filter on them this way
    expect(list("Reservations[].Instances[?LaunchTime<='2026-09-29'][].InstanceId")).toEqual([WEB, BARE, OLD]);
    expect(list("Reservations[].Instances[?(LaunchTime>='2026-09-29') && (State.Name=='running')][].[InstanceId]")).toEqual([[API]]);
    // A missing Tags key is null, and null is false in a filter
    expect(list('Reservations[].Instances[?!Tags][].InstanceId')).toEqual([BARE]);
    expect(list("Reservations[].Instances[?!not_null(Tags[?Key=='Owner'].Value | [0])][].InstanceId")).toEqual([BARE, OLD]);
    expect(list("Reservations[].Instances[?!(Tags[?Key=='Owner'])][].InstanceId")).toEqual([BARE, OLD]);
    expect(list('length(Reservations[].Instances[])')).toBe(4);
    expect(list("length(Reservations[].Instances[?State.Name=='running'][])")).toBe(3);
    expect(list('sort_by(Reservations[].Instances[], &LaunchTime)[0].InstanceId')).toBe(WEB);
    expect(list("Reservations[].Instances[?contains(InstanceType, 'small')][].InstanceId")).toEqual([API, OLD]);
    expect(list("Reservations[].Instances[?starts_with(InstanceType, 't3.x')][].InstanceId")).toEqual([BARE]);
    expect(list("join(', ', sort(Reservations[].Instances[].InstanceType))")).toBe('t3.medium, t3.small, t3.small, t3.xlarge');
    // Older examples write text between backticks; inside single shell quotes that still works
    expect(out(s, "aws ec2 describe-instances --query 'Reservations[].Instances[?State.Name==`stopped`][].InstanceId' --output text")).toBe(`${OLD}\n`);
    expect(out(s, `aws ec2 describe-instances --query 'Reservations[].Instances[].{ID: InstanceId, Name: Tags[?Key==\`"Name"\`]|[0].Value} | [0]'`)).toBe(`{\n    "ID": "${WEB}",\n    "Name": "web-prod-1"\n}\n`);
  });

  it('--output text: one line for a flat list, one line per inner list, None for nothing', () => {
    const s = sh({ aws: FLEET });
    expect(q(s, 'Reservations[].Instances[].InstanceId', 'text')).toBe(`${WEB}\t${API}\t${BARE}\t${OLD}\n`);
    expect(q(s, 'Reservations[].Instances[].[InstanceId]', 'text')).toBe(`${WEB}\n${API}\n${BARE}\n${OLD}\n`);
    expect(q(s, "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'] | [0].Value]", 'text')).toBe(`${WEB}\trunning\tmaria\n${API}\trunning\tsam\n${BARE}\trunning\tNone\n${OLD}\tstopped\tNone\n`);
    expect(q(s, 'Reservations[*].Instances[*].[InstanceId, InstanceType]', 'text').split('\n')[1]).toBe(`${API}\tt3.small`);
    // Objects print their plain values in the alphabetical order of their keys
    expect(q(s, 'Reservations[].Instances[].{Type: InstanceType, ID: InstanceId}', 'text').split('\n')[0]).toBe(`${WEB}\tt3.medium`);
    expect(q(s, 'Reservations[0].Instances[0].State', 'text')).toBe('16\trunning\n');
    expect(q(s, 'Reservations[0].Instances[0].EbsOptimized', 'text')).toBe('False\n');
    expect(q(s, 'length(Reservations)', 'text')).toBe('4\n');
    expect(q(s, 'NoSuchField', 'text')).toBe('None\n');
    expect(q(s, "Reservations[].Instances[?State.Name=='pending'][].InstanceId", 'text')).toBe('');
    // Without --query, nested lists start their lines with the key in capitals
    const full = out(s, `aws ec2 describe-instances --instance-ids ${API} --output text`).split('\n');
    expect(full[0]).toBe('RESERVATIONS\t123456789012\tr-0' + full[0].split('r-0')[1]);
    expect(full.some((l) => l === 'TAGS\tEnv\tdev')).toBe(true);
    expect(full.some((l) => l === 'STATE\t16\trunning')).toBe(true);
  });

  it('--output table: a title, headers in alphabetical order, one row per item', () => {
    const s = sh({ aws: FLEET });
    expect(out(s, `aws ec2 describe-instances --instance-ids ${API} --query "Reservations[].Instances[].Tags[]" --output table`)).toBe([
      '-----------------------',
      '|  DescribeInstances  |',
      '+---------+-----------+',
      '|   Key   |   Value   |',
      '+---------+-----------+',
      '|  Name   |  api-dev  |',
      '|  Env    |  dev      |',
      '|  Owner  |  sam      |',
      '+---------+-----------+',
      '',
    ].join('\n'));
    const rows = q(s, 'Reservations[].Instances[].[InstanceId, State.Name]', 'table').split('\n');
    expect(rows[3]).toBe(`|  ${WEB}  |  running  |`);
    const nested = s.run('aws ec2 describe-instances --output table');
    expect(nested.status).toBe(255);
    expect(nested.stderr).toContain('(practice shell) --output table needs rows of plain values');
  });

  it('refuses a query it cannot read (252, before AWS is asked) and says what is wrong', () => {
    const s = sh({ aws: FLEET });
    const calls = () => s.aws.calls.length;
    const bad = s.run('aws ec2 describe-instances --query "Reservations[.Instances"');
    expect(bad.status).toBe(252);
    expect(bad.stderr).toContain('Bad value for --query Reservations[.Instances');
    expect(calls()).toBe(0);
    expect(s.run(`aws ec2 describe-instances --query "Reservations[].Instances[?State.Name='running']"`).stderr).toContain('to compare, write ==');
    expect(s.run('aws ec2 describe-instances --query "Reservations[].Instances[].{ID}"').status).toBe(252);
    expect(s.run('aws ec2 describe-instances --query').status).toBe(252);
    // A function that is not there, or one given the wrong kind of value: the command ran, the query failed
    const noFn = s.run('aws ec2 describe-instances --query "count(Reservations)"');
    expect([noFn.status, noFn.stdout]).toEqual([255, '']);
    expect(noFn.stderr).toContain('Unknown function: count()');
    expect(s.run('aws ec2 describe-instances --query "length(NoSuchField)"').stderr).toContain('In function length(), invalid type for value: null');
    expect(s.run('aws ec2 describe-instances --query "Reservations[].Instances[?LaunchTime < \\`5\\`]"').stderr).toContain("can't compare a string with a number");
    expect(s.run('aws ec2 describe-instances --output yaml').stderr).toContain('(practice shell) --output yaml');
    expect(s.run('aws ec2 describe-instances --output csv').status).toBe(252);
    expect(out(s, 'aws ec2 describe-instances --output off')).toBe('');
  });

  it('the same --query and --output work for the other services', () => {
    const s = sh({ aws: { distributions: { E123: { aliases: ['www.example.com'] }, E456: {} }, secrets: { 'deploy/staging': '{"bucket":"b"}' } } });
    expect(out(s, 'aws sts get-caller-identity --query Account --output text')).toBe('123456789012\n');
    expect(out(s, 'aws configure get region')).toBe('us-east-1\n');
    expect(out(s, 'AWS_DEFAULT_REGION=eu-west-1 aws configure get region')).toBe('eu-west-1\n');
    expect(out(s, 'aws sts get-caller-identity --output text')).toBe('123456789012\tarn:aws:iam::123456789012:user/learner\tAIDAPRACTICELEARNER\n');
    expect(out(s, 'aws cloudfront list-distributions --query "DistributionList.Items[].[Id,DomainName]" --output text')).toBe('E123\te123.cloudfront.net\nE456\te456.cloudfront.net\n');
    expect(out(s, 'aws cloudfront list-distributions --query "DistributionList.Items[].Id" --output text')).toBe('E123\tE456\n');
    expect(out(s, 'aws secretsmanager get-secret-value --secret-id deploy/staging --query SecretString --output text')).toBe('{"bucket":"b"}\n');
    expect(out(s, 'aws cloudfront create-invalidation --distribution-id E123 --paths "/*" --query Invalidation.Status --output text')).toBe('InProgress\n');
  });
});

describe('pretend AWS: ec2 stop, start, terminate and tags', () => {
  const stateOf = (s, id) => s.aws.instance(id).state;

  it('stop-instances answers with the state before and the state it moves to, and the instance ends up stopped', () => {
    const s = sh({ aws: FLEET });
    const answer = JSON.parse(out(s, `aws ec2 stop-instances --instance-ids ${API}`));
    expect(answer).toEqual({ StoppingInstances: [{ InstanceId: API, CurrentState: { Code: 64, Name: 'stopping' }, PreviousState: { Code: 16, Name: 'running' } }] });
    expect(stateOf(s, API)).toBe('stopped');
    expect(out(s, `aws ec2 describe-instances --instance-ids ${API} --query "Reservations[].Instances[].[State.Name, StateTransitionReason]" --output text`)).toBe('stopped\tUser initiated (2026-10-29 06:00:00 GMT)\n');
    // Stopping what is already stopped changes nothing
    expect(JSON.parse(out(s, `aws ec2 stop-instances --instance-ids ${API} ${OLD}`)).StoppingInstances.map((x) => x.CurrentState.Name)).toEqual(['stopped', 'stopped']);
    expect(s.run(`aws ec2 wait instance-stopped --instance-ids ${API}`).status).toBe(0);
    expect(s.run(`aws ec2 wait instance-running --instance-ids ${API}`).status).toBe(255);
  });

  it('start-instances starts it again, with a new launch time', () => {
    const s = sh({ aws: FLEET });
    expect(JSON.parse(out(s, `aws ec2 start-instances --instance-ids ${OLD}`)).StartingInstances[0]).toEqual({ InstanceId: OLD, CurrentState: { Code: 0, Name: 'pending' }, PreviousState: { Code: 80, Name: 'stopped' } });
    expect(out(s, `aws ec2 describe-instances --instance-ids ${OLD} --query "Reservations[].Instances[].[State.Name, LaunchTime]" --output text`)).toBe('running\t2026-10-29T06:00:00+00:00\n');
  });

  it('--dry-run changes nothing and answers with an error, exit code 254', () => {
    const s = sh({ aws: FLEET });
    const dry = s.run(`aws ec2 stop-instances --instance-ids ${API} --dry-run`);
    expect(dry.status).toBe(254);
    expect(dry.stdout).toBe('');
    expect(dry.stderr).toBe('\naws: [ERROR]: An error occurred (DryRunOperation) when calling the StopInstances operation: Request would have succeeded, but DryRun flag is set.\n');
    expect(stateOf(s, API)).toBe('running');
    expect(s.run('aws ec2 describe-instances --dry-run').stderr).toContain('(DryRunOperation) when calling the DescribeInstances operation');
    expect(s.run(`aws ec2 create-tags --resources ${API} --tags Key=A,Value=b --dry-run`).status).toBe(254);
    expect(s.aws.instance(API).tags.A).toBeUndefined();
    // A wrong ID is still a wrong ID, and --no-dry-run is the real thing
    expect(s.run('aws ec2 stop-instances --instance-ids i-0a1b2c3d4e5f6ffff --dry-run').stderr).toContain('(InvalidInstanceID.NotFound)');
    expect(s.run(`aws ec2 stop-instances --instance-ids ${API} --no-dry-run`).status).toBe(0);
    expect(stateOf(s, API)).toBe('stopped');
    // A script reads the words, because both answers are failures
    expect(out(s, `out=$(aws ec2 stop-instances --instance-ids ${WEB} --dry-run 2>&1) || true; case "$out" in *DryRunOperation*) echo allowed ;; *) echo refused ;; esac`)).toBe('allowed\n');
  });

  it('a sign-in limited by tags: UnauthorizedOperation, with or without --dry-run', () => {
    const s = sh({ aws: { ...FLEET, guard: { 'ec2:StopInstances': { Env: 'dev' }, 'ec2:TerminateInstances': false } } });
    const no = s.run(`aws ec2 stop-instances --instance-ids ${WEB} --dry-run`);
    expect(no.status).toBe(254);
    expect(no.stderr).toContain('An error occurred (UnauthorizedOperation) when calling the StopInstances operation: You are not authorized to perform this operation.');
    expect(no.stderr).toContain(`is not authorized to perform: ec2:StopInstances on resource: arn:aws:ec2:us-east-1:123456789012:instance/${WEB}`);
    expect(s.run(`aws ec2 stop-instances --instance-ids ${API} --dry-run`).stderr).toContain('(DryRunOperation)');
    // One refused instance refuses the whole request: nothing is stopped
    expect(s.run(`aws ec2 stop-instances --instance-ids ${API} ${BARE}`).status).toBe(254);
    expect(stateOf(s, API)).toBe('running');
    expect(s.run(`aws ec2 terminate-instances --instance-ids ${API}`).stderr).toContain('(UnauthorizedOperation)');
    expect(stateOf(s, API)).toBe('running');
  });

  it('a list with nothing in it, a wrong ID, a missing option', () => {
    const s = sh({ aws: FLEET });
    const empty = s.run('ids=(); aws ec2 stop-instances --instance-ids "${ids[@]}"');
    expect(empty.status).toBe(252);
    expect(empty.stderr).toContain('argument --instance-ids: expected at least one argument');
    expect(s.run('aws ec2 stop-instances').stderr).toContain('the following arguments are required: --instance-ids');
    // One wrong ID in the list: the request fails and nothing is stopped
    const mixed = s.run(`aws ec2 stop-instances --instance-ids ${API} i-0a1b2c3d4e5f6ffff`);
    expect(mixed.status).toBe(254);
    expect(mixed.stderr).toContain("The instance ID 'i-0a1b2c3d4e5f6ffff' does not exist");
    expect(stateOf(s, API)).toBe('running');
    expect(s.run(`aws ec2 stop-instances --instance-ids ${API} --force`).stderr).toContain('(practice shell) --force');
    expect(s.run(`aws ec2 stop-instances --instance ${API} --dry`).stderr).toContain('(DryRunOperation)');
    expect(s.run(`aws ec2 stop-instances --instanceids ${API}`).stderr).toContain('Unknown options: --instanceids');
    expect(s.run('aws ec2 run-instances --image-id ami-1').stderr).toContain('(practice shell) "aws ec2 run-instances" isn\'t in this pretend account');
    expect(s.run('aws ec2 run-instances --image-id ami-1').status).toBe(252);
  });

  it('terminate-instances deletes for good: it cannot be started again', () => {
    const s = sh({ aws: FLEET });
    expect(JSON.parse(out(s, `aws ec2 terminate-instances --instance-ids ${API}`)).TerminatingInstances[0].CurrentState).toEqual({ Code: 32, Name: 'shutting-down' });
    expect(stateOf(s, API)).toBe('terminated');
    const again = s.run(`aws ec2 start-instances --instance-ids ${API}`);
    expect(again.status).toBe(254);
    expect(again.stderr).toContain('(IncorrectInstanceState)');
    expect(s.run(`aws ec2 wait instance-terminated --instance-ids ${API}`).status).toBe(0);
  });

  it('create-tags adds and overwrites, on several instances at once, and prints nothing', () => {
    const s = sh({ aws: FLEET });
    const r = s.run(`aws ec2 create-tags --resources ${BARE} ${API} --tags "Key=Owner,Value=lee" Key=Env,Value=dev "Key=Note,Value=load test in August"`);
    expect([r.stdout, r.stderr, r.status]).toEqual(['', '', 0]);
    expect(s.aws.instance(BARE).tags).toEqual({ Owner: 'lee', Env: 'dev', Note: 'load test in August' });
    expect(s.aws.instance(API).tags).toEqual({ Name: 'api-dev', Env: 'dev', Owner: 'lee', Note: 'load test in August' });
    expect(out(s, `aws ec2 describe-instances --instance-ids ${BARE} --query "Reservations[].Instances[].Tags[?Key=='Owner'].Value[]" --output text`)).toBe('lee\n');
    // Keys are case-sensitive: this is a second tag, not a correction
    s.run(`aws ec2 create-tags --resources ${BARE} --tags Key=owner,Value=sam`);
    expect(s.aws.instance(BARE).tags).toMatchObject({ Owner: 'lee', owner: 'sam' });
    s.run(`aws ec2 create-tags --resources ${BARE} --tags '[{"Key": "Empty"}]'`);
    expect(s.aws.instance(BARE).tags.Empty).toBe('');
    s.run(`aws ec2 delete-tags --resources ${BARE} --tags Key=owner Key=Owner,Value=someone-else`);
    expect(Object.keys(s.aws.instance(BARE).tags)).toEqual(['Owner', 'Env', 'Note', 'Empty']);
  });

  it('create-tags written wrong, or on something that is not there', () => {
    const s = sh({ aws: FLEET });
    expect(s.run(`aws ec2 create-tags --resources ${BARE}`).stderr).toContain('the following arguments are required: --tags');
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags Name=Owner,Value=lee`).stderr).toContain('Unknown parameter in Tags[0]: "Name", must be one of: Key, Value');
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags Owner`).status).toBe(252);
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags Key=Owner,Value=lee,Key=Env,Value=dev`).stderr).toContain('Second instance of key "Key" encountered');
    // A comma starts the next part of a tag, so a value can't hold one as it stands
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags "Key=Note,Value=load test, August"`).stderr).toContain("Error parsing parameter '--tags'");
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags Value=lee`).stderr).toContain('Missing required parameter in Tags[0]: "Key"');
    expect(s.run(`aws ec2 create-tags --resources ${ML} --tags Key=A,Value=b`).stderr).toContain('(InvalidInstanceID.NotFound) when calling the CreateTags operation');
    expect(s.run(`aws ec2 create-tags --resources ${BARE} --tags Key=aws:made,Value=up`).stderr).toContain('(InvalidParameterValue)');
    expect(s.run('aws ec2 create-tags --resources vol-0123456789abcdef0 --tags Key=A,Value=b').stderr).toContain('(practice shell)');
    expect(s.aws.instance(BARE).tags).toEqual({});
    expect(s.run(`aws ec2 create-tags --region us-west-2 --resources ${ML} --tags Key=A,Value=b`).status).toBe(0);
  });

  it('a Region that can not be reached fails every call there, and only there', () => {
    const s = sh({ aws: { ...FLEET, down: ['us-west-2'] } });
    expect(s.run('aws ec2 describe-instances --region us-west-2').status).toBe(255);
    expect(s.run('aws ec2 describe-instances --region us-east-1 --output off').status).toBe(0);
  });
});

describe('for (( )) loops', () => {
  it('counts with three arithmetic parts, and works over an array by index', () => {
    const s = sh();
    expect(out(s, 'for ((i = 0; i < 3; i++)); do echo "i=$i"; done')).toBe('i=0\ni=1\ni=2\n');
    expect(out(s, 'ids=(a b c); for ((n=0; n<${#ids[@]}; n++)); do echo "$n ${ids[n]}"; done')).toBe('0 a\n1 b\n2 c\n');
    expect(out(s, 'for ((i=5; i>0; i-=2))\ndo\n  if [ "$i" -eq 3 ]; then continue; fi\n  echo $i\ndone')).toBe('5\n1\n');
    expect(out(s, 'for ((i=0; ; i++)); do [ "$i" -ge 2 ] && break; echo $i; done')).toBe('0\n1\n');
    expect(s.run('for ((i=0; i<3)); do echo x; done').stderr).toContain('needs three parts');
  });
});
