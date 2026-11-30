import { describe, it, expect } from 'vitest';
import { Shell } from './shell';
import { isIncomplete, recallEntry } from './parser';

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

// ---------------------------------------------------------------------------
// Bash 7, "First day on a new server": here-documents, owners and modes,
// accounts, a real sudo, permissions that are enforced, sed -i, find -perm,
// xargs -0 and a pretend systemd
// ---------------------------------------------------------------------------

// A server (the `system` key): root owns the system folders and permissions count
const server = (scenario = {}) => new Shell({ now: '2026-11-30T09:00:00Z', hostname: 'studyapp-web-1', system: {}, ...scenario });
const mode = (s, path) => s.fs.stat(path).mode;

describe('here-documents', () => {
  it('the lines up to the closing word are the input, with $variables and $(commands) filled in', () => {
    const s = sh();
    expect(out(s, 'name=studyapp\ncat <<EOF\nUser=$name\nHome=${HOME}\nToday=$(date +%F)\nEOF')).toBe('User=studyapp\nHome=/home/learner\nToday=2026-10-29\n');
    expect(out(s, 'cat <<EOF\nEOF')).toBe('');
  });

  it('a quoted closing word keeps every line as typed', () => {
    const s = sh();
    expect(out(s, "x=1\ncat <<'EOF'\ncost: $x $(date)\nEOF")).toBe('cost: $x $(date)\n');
    expect(out(s, 'x=1\ncat <<"EOF"\n$x\nEOF')).toBe('$x\n');
    expect(out(s, 'x=1\ncat <<\\EOF\n$x\nEOF')).toBe('$x\n');
  });

  it('\\$ \\` and \\\\ give the character itself, and quotes stay', () => {
    const s = sh();
    expect(out(s, 'b=2\ncat <<EOF\na\\$b \\\\ \\` \'q\' "$b"\nEOF')).toBe('a$b \\ ` \'q\' "2"\n');
  });

  it('<<- drops the tabs in front of the lines and of the closing word, not the spaces', () => {
    const s = sh();
    expect(out(s, 'x=1\nif true; then\n\tcat <<-EOF\n\ttab $x\n\t  two spaces\n\tEOF\nfi\necho after')).toBe('tab 1\n  two spaces\nafter\n');
  });

  it('writes a file through cat > file and through tee', () => {
    const s = sh();
    s.run('APP=studyapp\ncat > unit.txt <<EOF\n[Service]\nUser=$APP\nEOF');
    expect(s.fs.read('unit.txt')).toBe('[Service]\nUser=studyapp\n');
    expect(out(s, 'tee copy.txt > /dev/null <<EOF\none\nEOF\ncat copy.txt')).toBe('one\n');
  });

  it('feeds a loop, a pipeline and a function', () => {
    const s = sh();
    expect(out(s, 'while read -r name port; do echo "$name on $port"; done <<EOF\nweb 80\napi 8080\nEOF')).toBe('web on 80\napi on 8080\n');
    expect(out(s, 'cat <<EOF | grep -c a\nalpha\nbeta\nxyz\nEOF')).toBe('2\n');
    expect(out(s, 'unit_text() {\n  cat <<EOF\nPort=$1\nEOF\n}\nunit_text 8080\n[ "$(unit_text 1)" = "Port=1" ] && echo same')).toBe('Port=8080\nsame\n');
  });

  it('two here-documents on one line are read in order, and the script goes on after them', () => {
    const s = sh();
    expect(out(s, 'cat <<A; cat <<B\none\nA\ntwo\nB\necho end')).toBe('one\ntwo\nend\n');
  });

  it('an apostrophe inside "$( )", and a ${ or ` that is never closed, are plain text', () => {
    const s = sh();
    expect(out(s, 'cat <<EOF\nmade by $(echo "the team\'s script") (don\'t edit)\nEOF')).toBe("made by the team's script (don't edit)\n");
    expect(out(s, 'echo "$(echo "it\'s (fine)")"')).toBe("it's (fine)\n");
    expect(out(s, 'cat <<EOF\nprice: ${ and a ` tick\nEOF')).toBe('price: ${ and a ` tick\n');
  });

  it('a closing word with spaces around it does not close', () => {
    const s = sh();
    expect(out(s, 'cat <<EOF\n EOF\nEOF \nEOF')).toBe(' EOF\nEOF \n');
  });

  it('the terminal waits for the closing line', () => {
    expect(isIncomplete('cat <<EOF')).toBe(true);
    expect(isIncomplete('cat <<EOF\nhello')).toBe(true);
    expect(isIncomplete('cat <<EOF\nhello\nEOF')).toBe(false);
    expect(isIncomplete("cat <<'END'\nhello\n  END")).toBe(true);
  });

  it('a script that never closes its here-document does not run: exit status 2', () => {
    const s = sh({ files: { 'broken.sh': { content: 'echo before\ncat <<EOF\nhello\n', mode: 0o755 } } });
    const r = s.run('./broken.sh');
    expect(r.status).toBe(2);
    expect(r.stdout).toBe('');
    expect(r.stderr).toContain('the here-document needs a closing line with only EOF');
  });
});

describe('owners and groups in ls -l', () => {
  it('on a server, root owns the system folders and the learner their home', () => {
    const s = server({ files: { 'notes.txt': 'hi\n', '/etc/studyapp/app.conf': 'PORT=3000\n' } });
    expect(out(s, 'ls -ld /etc /tmp /home/learner')).toMatch(/^drwxr-xr-x 1 root +root .* \/etc\ndrwxrwxrwt 1 root +root .* \/tmp\ndrwx------ 1 learner learner .* \/home\/learner\n$/);
    expect(out(s, 'ls -l notes.txt')).toMatch(/^-rw-r--r-- 1 learner learner 3 /);
    expect(out(s, 'ls -l /etc/studyapp')).toMatch(/\n-rw-r--r-- 1 root root 10 .* app\.conf\n$/);
  });

  it('a scenario can say who owns a file or a folder, and what its mode is', () => {
    const s = server({
      system: { users: [{ name: 'studyapp', system: true }] },
      files: {
        '/etc/studyapp/app.env': { content: 'DB_PASSWORD=x\n', mode: 0o640, owner: 'root', group: 'studyapp' },
        '/var/log/studyapp': { dir: true, mode: 0o750, owner: 'studyapp', group: 'studyapp' },
        '/opt/empty': null,
      },
    });
    expect(s.fs.stat('/etc/studyapp/app.env')).toEqual({ type: 'file', mode: '640', owner: 'root', group: 'studyapp', size: 14 });
    expect(s.fs.stat('/var/log/studyapp')).toMatchObject({ type: 'dir', mode: '750', owner: 'studyapp', group: 'studyapp' });
    expect(s.fs.stat('/opt/empty')).toMatchObject({ type: 'dir', mode: '755', owner: 'root', group: 'root' });
    expect(s.fs.stat('/tmp').mode).toBe('1777');
    expect(s.fs.stat('/nope')).toBe(null);
  });

  it('what is made under sudo belongs to root, and the columns line up', () => {
    const s = server();
    s.run('touch mine.txt; sudo touch roots.txt; sudo mkdir made');
    const rows = out(s, 'ls -l').split('\n');
    expect(rows[1]).toMatch(/^drwxr-xr-x 1 root {4}root {4}4096 .* made$/);
    expect(rows[2]).toMatch(/^-rw-r--r-- 1 learner learner {4}0 .* mine\.txt$/);
    expect(rows[3]).toMatch(/^-rw-r--r-- 1 root {4}root {7}0 .* roots\.txt$/);
  });

  it('cp gives the copy to whoever copied; mv keeps the owner', () => {
    const s = server({ files: { '/etc/motd': 'welcome\n' } });
    s.run('cp /etc/motd mine; sudo mv /etc/motd /home/learner/moved');
    expect(s.fs.stat('mine').owner).toBe('learner');
    expect(s.fs.stat('moved').owner).toBe('root');
  });
});

describe('chmod', () => {
  const file = (m = 0o644) => sh({ files: { f: { content: 'x', mode: m }, 'd/inner/g': 'y' } });

  it('a number sets the whole mode', () => {
    const s = file();
    s.run('chmod 640 f');
    expect(mode(s, 'f')).toBe('640');
    expect(out(s, 'ls -l f')).toMatch(/^-rw-r----- /);
    s.run('chmod 0750 f');
    expect(mode(s, 'f')).toBe('750');
  });

  it('letters change only the classes named: = no longer wipes the rest', () => {
    const s = file();
    s.run('chmod o= f');
    expect(mode(s, 'f')).toBe('640');
    s.run('chmod u=rwx,g=rx,o= f');
    expect(mode(s, 'f')).toBe('750');
    s.run('chmod g-x,o+r f');
    expect(mode(s, 'f')).toBe('744');
    s.run('chmod a-x f');
    expect(mode(s, 'f')).toBe('644');
    s.run('chmod go-rwx f');
    expect(mode(s, 'f')).toBe('600');
  });

  it('with no class letter the umask holds back w for group and others', () => {
    const s = file(0o444);
    s.run('chmod +w f');
    expect(mode(s, 'f')).toBe('644');
    s.run('chmod +x f');
    expect(mode(s, 'f')).toBe('755');
    s.run('chmod =r f');
    expect(mode(s, 'f')).toBe('444');
  });

  it('X means x for folders, and for files that can already be run', () => {
    const s = file(0o640);
    s.run('chmod 644 d; chmod a+X f d');
    expect(mode(s, 'f')).toBe('640');
    expect(mode(s, 'd')).toBe('755');
    s.run('chmod 740 f; chmod a+X f');
    expect(mode(s, 'f')).toBe('751');
  });

  it('-R goes through everything underneath', () => {
    const s = file();
    expect(s.run('chmod -R 640 d').status).toBe(0);
    expect([mode(s, 'd'), mode(s, 'd/inner'), mode(s, 'd/inner/g')]).toEqual(['640', '640', '640']);
    s.run('chmod -R u=rwX,g=rX,o= d');
    expect([mode(s, 'd'), mode(s, 'd/inner'), mode(s, 'd/inner/g')]).toEqual(['750', '750', '640']);
  });

  it('the sticky bit shows as t', () => {
    const s = file();
    s.run('mkdir shared; chmod 1777 shared');
    expect(out(s, 'ls -ld shared')).toMatch(/^drwxrwxrwt /);
    s.run('chmod o-x shared');
    expect(out(s, 'ls -ld shared')).toMatch(/^drwxrwxrwT /);
  });

  it('a mode that is not one: exit status 1', () => {
    const r = file().run('chmod abc f');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("chmod: invalid mode: 'abc'\nTry 'chmod --help' for more information.\n");
    expect(file().run('chmod 99 f').stderr).toContain("chmod: invalid mode: '99'");
  });

  it('a missing file name: exit status 1', () => {
    const s = file();
    const r = s.run('chmod 640');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("chmod: missing operand after '640'\nTry 'chmod --help' for more information.\n");
    expect(s.run('chmod').stderr).toContain('chmod: missing operand\n');
  });

  it('a file that is not there is reported, and the others are still changed', () => {
    const s = file();
    const r = s.run('chmod 600 nope f');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("chmod: cannot access 'nope': No such file or directory\n");
    expect(mode(s, 'f')).toBe('600');
  });

  it('only the owner, or root, may change a mode', () => {
    const s = server({ files: { '/etc/app.conf': 'PORT=1\n' } });
    const r = s.run('chmod 600 /etc/app.conf');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("chmod: changing permissions of '/etc/app.conf': Operation not permitted\n");
    expect(mode(s, '/etc/app.conf')).toBe('644');
    expect(s.run('sudo chmod 600 /etc/app.conf').status).toBe(0);
    expect(mode(s, '/etc/app.conf')).toBe('600');
  });
});

describe('chown', () => {
  const box = () => server({
    system: { users: [{ name: 'studyapp', system: true }], groups: [{ name: 'ops' }] },
    files: { '/opt/app/bin/start.sh': 'x', '/opt/app/readme': 'y' },
  });
  const owner = (s, path) => `${s.fs.stat(path).owner}:${s.fs.stat(path).group}`;

  it('user, user:group, user: (the login group) and :group', () => {
    const s = box();
    s.run('sudo chown studyapp /opt/app/readme');
    expect(owner(s, '/opt/app/readme')).toBe('studyapp:root');
    s.run('sudo chown root:ops /opt/app/readme');
    expect(owner(s, '/opt/app/readme')).toBe('root:ops');
    s.run('sudo chown studyapp: /opt/app/readme');
    expect(owner(s, '/opt/app/readme')).toBe('studyapp:studyapp');
    s.run('sudo chown :ops /opt/app/readme');
    expect(owner(s, '/opt/app/readme')).toBe('studyapp:ops');
  });

  it('-R hands over a whole tree', () => {
    const s = box();
    expect(s.run('sudo chown -R root:studyapp /opt/app').status).toBe(0);
    expect(['/opt/app', '/opt/app/bin', '/opt/app/bin/start.sh', '/opt/app/readme'].map((p) => owner(s, p))).toEqual(Array(4).fill('root:studyapp'));
  });

  it('an account or group that does not exist: exit status 1', () => {
    const s = box();
    expect(s.run('sudo chown nobodyhere /opt/app/readme')).toMatchObject({ status: 1, stderr: "chown: invalid user: 'nobodyhere'\n" });
    expect(s.run('sudo chown root:nogroup /opt/app/readme')).toMatchObject({ status: 1, stderr: "chown: invalid group: 'root:nogroup'\n" });
    expect(s.run('sudo chown :nogroup /opt/app/readme').stderr).toBe("chown: invalid group: ':nogroup'\n");
  });

  it('a missing file, and a missing file name', () => {
    const s = box();
    expect(s.run('sudo chown root /opt/nope')).toMatchObject({ status: 1, stderr: "chown: cannot access '/opt/nope': No such file or directory\n" });
    expect(s.run('sudo chown root')).toMatchObject({ status: 1, stderr: "chown: missing operand after 'root'\nTry 'chown --help' for more information.\n" });
  });

  it('giving a file away takes root', () => {
    const s = box();
    s.run('touch mine.txt');
    expect(s.run('chown studyapp mine.txt')).toMatchObject({ status: 1, stderr: "chown: changing ownership of 'mine.txt': Operation not permitted\n" });
    expect(s.run('chown root:studyapp /opt/app/readme').status).toBe(1);
    expect(owner(s, 'mine.txt')).toBe('learner:learner');
    // Your own file, to a group you are in: allowed
    expect(s.run('chown :wheel mine.txt').status).toBe(0);
    expect(owner(s, 'mine.txt')).toBe('learner:wheel');
  });
});

describe('accounts: id, getent, groupadd, useradd, usermod', () => {
  it('id: the whole line, one number, one name', () => {
    const s = server();
    expect(out(s, 'id')).toBe('uid=1000(learner) gid=1000(learner) groups=1000(learner),10(wheel)\n');
    expect(out(s, 'id -u; id -un; id -g; id -gn; id -Gn')).toBe('1000\nlearner\n1000\nlearner\nlearner wheel\n');
    expect(out(s, 'id root; id -u root')).toBe('uid=0(root) gid=0(root) groups=0(root)\n0\n');
  });

  it('id for an account that is not there: exit status 1', () => {
    const r = server().run('id studyapp');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("id: 'studyapp': no such user\n");
  });

  it('getent prints the line of an account, and answers 2 with no output when there is none', () => {
    const s = server();
    expect(out(s, 'getent passwd root')).toBe('root:x:0:0:root:/root:/bin/bash\n');
    expect(out(s, 'getent group wheel')).toBe('wheel:x:10:learner\n');
    expect(s.run('getent group studyapp')).toMatchObject({ status: 2, stdout: '', stderr: '' });
    expect(s.run('getent passwd studyapp')).toMatchObject({ status: 2, stdout: '' });
    expect(out(s, 'getent passwd | wc -l')).toBe('3\n');
    expect(s.run('getent')).toMatchObject({ status: 1 });
    expect(s.run('getent hosts x').stderr).toContain('Unknown database: hosts');
  });

  it('groupadd: a system group gets a number below 1000', () => {
    const s = server();
    expect(s.run('sudo groupadd --system studyapp').status).toBe(0);
    expect(s.accounts.group('studyapp')).toEqual({ name: 'studyapp', gid: 999, members: [] });
    expect(out(s, 'getent group studyapp')).toBe('studyapp:x:999:\n');
    s.run('sudo groupadd team');
    expect(s.accounts.group('team').gid).toBe(1001);
  });

  it('groupadd a second time fails with 9, unless -f', () => {
    const s = server();
    s.run('sudo groupadd -r studyapp');
    expect(s.run('sudo groupadd -r studyapp')).toMatchObject({ status: 9, stderr: "groupadd: group 'studyapp' already exists\n" });
    expect(s.run('sudo groupadd -f studyapp')).toMatchObject({ status: 0, stderr: '' });
  });

  it('useradd with a group, a home folder and a shell', () => {
    const s = server();
    s.run('sudo groupadd --system studyapp');
    expect(s.run('sudo useradd --system --gid studyapp --home-dir /opt/studyapp --shell /sbin/nologin studyapp').status).toBe(0);
    expect(s.accounts.user('studyapp')).toEqual({ name: 'studyapp', uid: 999, gid: 999, group: 'studyapp', groups: ['studyapp'], home: '/opt/studyapp', shell: '/sbin/nologin', comment: '' });
    expect(out(s, 'grep studyapp /etc/passwd')).toBe('studyapp:x:999:999::/opt/studyapp:/sbin/nologin\n');
    expect(out(s, 'id studyapp')).toBe('uid=999(studyapp) gid=999(studyapp) groups=999(studyapp)\n');
    // --system does not make the home folder
    expect(s.fs.exists('/opt/studyapp')).toBe(false);
  });

  it('useradd without -g makes a group of the same name; -m makes the home folder', () => {
    const s = server();
    s.run('sudo useradd -m -c "Maria Lopez" maria');
    expect(s.accounts.user('maria')).toMatchObject({ uid: 1001, group: 'maria', home: '/home/maria', shell: '/bin/bash', comment: 'Maria Lopez' });
    expect(s.accounts.group('maria').gid).toBe(1001);
    expect(s.fs.stat('/home/maria')).toMatchObject({ type: 'dir', mode: '700', owner: 'maria', group: 'maria' });
  });

  it('useradd a second time fails with 9', () => {
    const s = server();
    s.run('sudo useradd -r studyapp');
    expect(s.run('sudo useradd -r studyapp')).toMatchObject({ status: 9, stderr: "useradd: user 'studyapp' already exists\n" });
  });

  it('useradd with a group that does not exist fails with 6, and makes nothing', () => {
    const s = server();
    expect(s.run('sudo useradd -g studyapp studyapp')).toMatchObject({ status: 6, stderr: "useradd: group 'studyapp' does not exist\n" });
    expect(s.accounts.user('studyapp')).toBe(null);
  });

  it('useradd when only the group exists wants -g', () => {
    const s = server({ system: { groups: [{ name: 'studyapp', system: true }] } });
    expect(s.run('sudo useradd -r studyapp')).toMatchObject({ status: 9, stderr: 'useradd: group studyapp exists - if you want to add this user to that group, use -g.\n' });
    expect(s.run('sudo useradd -r -g studyapp studyapp').status).toBe(0);
  });

  it('the account commands take root', () => {
    const s = server();
    expect(s.run('useradd studyapp')).toMatchObject({ status: 1, stderr: 'useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.\n' });
    expect(s.run('groupadd studyapp')).toMatchObject({ status: 10, stderr: 'groupadd: Permission denied.\ngroupadd: cannot lock /etc/group; try again later.\n' });
    expect(s.accounts.group('studyapp')).toBe(null);
  });

  it('usermod -aG adds a group and is safe to run twice; the next command line has it', () => {
    const s = server({ system: { groups: [{ name: 'studyapp', system: true }] }, files: { '/etc/studyapp.env': { content: 'x\n', mode: 0o640, group: 'studyapp' } } });
    expect(s.run('cat /etc/studyapp.env').status).toBe(1);
    expect(s.run('sudo usermod -aG studyapp learner; sudo usermod -aG studyapp learner').status).toBe(0);
    expect(s.accounts.group('studyapp').members).toEqual(['learner']);
    expect(out(s, 'id -Gn; cat /etc/studyapp.env')).toBe('learner wheel studyapp\nx\n');
    expect(s.run('sudo usermod -aG nogroup learner')).toMatchObject({ status: 6, stderr: "usermod: group 'nogroup' does not exist\n" });
    expect(s.run('sudo usermod -aG studyapp ghost')).toMatchObject({ status: 6, stderr: "usermod: user 'ghost' does not exist\n" });
  });

  it('a scenario can start with accounts in place', () => {
    const s = server({ system: { users: [{ name: 'studyapp', group: 'studyapp', home: '/opt/studyapp', shell: '/sbin/nologin', system: true }], groups: [{ name: 'studyapp', system: true, members: [] }] } });
    expect(s.accounts.user('studyapp')).toMatchObject({ uid: 999, gid: 999, shell: '/sbin/nologin' });
    expect(s.accounts.user('ghost')).toBe(null);
  });
});

describe('sudo', () => {
  it('runs one command as root', () => {
    const s = server();
    expect(out(s, 'id -u; sudo id -u; id -u')).toBe('1000\n0\n1000\n');
    expect(out(s, 'whoami; sudo whoami')).toBe('learner\nroot\n');
    expect(out(s, 'sudo id')).toBe('uid=0(root) gid=0(root) groups=0(root)\n');
  });

  it('the command sees USER as root and SUDO_USER as the one who asked', () => {
    const s = server({ files: { 'who.sh': { content: 'echo "$USER $LOGNAME ${SUDO_USER:-none} $(id -u)"\n', mode: 0o755 } } });
    expect(out(s, './who.sh; sudo ./who.sh; echo "$USER ${SUDO_USER:-none}"')).toBe('learner learner none 1000\nroot root learner 0\nlearner none\n');
  });

  it('a whole script runs as root, so it can check for that first', () => {
    const script = 'if [ "$(id -u)" -ne 0 ]; then echo "run me with sudo" >&2; exit 1; fi\nmkdir -p /opt/studyapp\necho done\n';
    const s = server({ files: { 'setup.sh': { content: script, mode: 0o755 } } });
    expect(s.run('./setup.sh')).toMatchObject({ status: 1, stderr: 'run me with sudo\n' });
    expect(s.run('sudo ./setup.sh')).toMatchObject({ status: 0, stdout: 'done\n' });
    expect(s.fs.stat('/opt/studyapp').owner).toBe('root');
  });

  it('-u runs it as another account', () => {
    const s = server({ system: { users: [{ name: 'studyapp', system: true }] }, files: { '/etc/app.env': { content: 'k\n', mode: 0o640, group: 'studyapp' } } });
    expect(out(s, 'sudo -u studyapp whoami; sudo -u studyapp cat /etc/app.env')).toBe('studyapp\nk\n');
    expect(s.run('sudo -u studyapp test -w /etc/app.env').status).toBe(1);
    expect(s.run('sudo -u ghost whoami')).toMatchObject({ status: 1, stderr: 'sudo: unknown user ghost\n' });
    expect(s.run('sudo -u studyapp sudo whoami')).toMatchObject({ status: 1, stderr: 'studyapp is not in the sudoers file.\n' });
  });

  it('the redirect is opened by your own shell: sudo echo > file fails, | sudo tee works', () => {
    const s = server();
    const r = s.run('sudo echo PORT=8080 > /etc/app.conf');
    expect(r).toMatchObject({ status: 1, stderr: 'bash: /etc/app.conf: Permission denied\n' });
    expect(s.fs.exists('/etc/app.conf')).toBe(false);
    expect(s.run('echo PORT=8080 | sudo tee /etc/app.conf > /dev/null').status).toBe(0);
    expect(s.fs.read('/etc/app.conf')).toBe('PORT=8080\n');
    expect(s.fs.stat('/etc/app.conf').owner).toBe('root');
    s.run('echo LOG=info | sudo tee -a /etc/app.conf > /dev/null');
    expect(s.fs.read('/etc/app.conf')).toBe('PORT=8080\nLOG=info\n');
  });

  it('a here-document into sudo tee writes a root-owned file', () => {
    const s = server();
    s.run('APP=studyapp\nsudo tee /etc/systemd/system/$APP.service > /dev/null <<EOF\n[Service]\nUser=$APP\nEOF');
    expect(s.fs.read('/etc/systemd/system/studyapp.service')).toBe('[Service]\nUser=studyapp\n');
    expect(s.run('sudo cat > /etc/systemd/system/other.service <<EOF\nx\nEOF').stderr).toBe('bash: /etc/systemd/system/other.service: Permission denied\n');
  });

  it('starts programs, not parts of the shell, and one command at a time', () => {
    const s = server();
    expect(s.run('sudo cd /root')).toMatchObject({ status: 1, stderr: 'sudo: cd: command not found\n' });
    expect(s.run('sudo nosuchprogram')).toMatchObject({ status: 1, stderr: 'sudo: nosuchprogram: command not found\n' });
    expect(s.run('sudo -i').stderr).toContain('(practice shell) one command at a time');
    expect(s.run('su -').stderr).toContain('(practice shell) one command at a time');
    expect(s.run('sudo').status).toBe(1);
  });
});

describe('permissions are enforced on a server', () => {
  const box = () => server({
    system: { users: [{ name: 'studyapp', system: true }] },
    files: {
      '/etc/studyapp/app.conf': 'PORT=3000\n',
      '/etc/studyapp/app.env': { content: 'DB_PASSWORD=x\n', mode: 0o640, group: 'studyapp' },
      '/opt/closed/inside.txt': 'hidden\n',
      '/opt/closed': { dir: true, mode: 0o700 },
      '/opt/norun/tool.sh': { content: 'echo ran\n', mode: 0o644 },
      'mine.sh': { content: 'echo mine\n', mode: 0o644 },
    },
  });

  it('reading: the "others" bits decide for someone who is neither owner nor in the group', () => {
    const s = box();
    expect(out(s, 'cat /etc/studyapp/app.conf')).toBe('PORT=3000\n');
    expect(s.run('cat /etc/studyapp/app.env')).toMatchObject({ status: 1, stderr: 'cat: /etc/studyapp/app.env: Permission denied\n' });
    expect(s.run('grep x /etc/studyapp/app.env')).toMatchObject({ status: 2, stderr: 'grep: /etc/studyapp/app.env: Permission denied\n' });
    expect(out(s, 'sudo cat /etc/studyapp/app.env')).toBe('DB_PASSWORD=x\n');
  });

  it('a member of the file\'s group gets the group bits', () => {
    const s = box();
    expect(out(s, 'sudo -u studyapp cat /etc/studyapp/app.env')).toBe('DB_PASSWORD=x\n');
    expect(s.run('sudo -u studyapp tee /etc/studyapp/app.env < /dev/null')).toMatchObject({ status: 1, stderr: 'tee: /etc/studyapp/app.env: Permission denied\n' });
  });

  it('writing a file, and making one, need w', () => {
    const s = box();
    expect(s.run('echo PORT=1 >> /etc/studyapp/app.conf')).toMatchObject({ status: 1, stderr: 'bash: /etc/studyapp/app.conf: Permission denied\n' });
    expect(s.run('touch /etc/studyapp/new')).toMatchObject({ status: 1, stderr: "touch: cannot touch '/etc/studyapp/new': Permission denied\n" });
    expect(s.run('cp mine.sh /opt/')).toMatchObject({ status: 1, stderr: "cp: cannot create regular file '/opt/': Permission denied\n" });
    expect(s.fs.read('/etc/studyapp/app.conf')).toBe('PORT=3000\n');
    expect(s.run('echo ok > /tmp/scratch.txt').status).toBe(0);
  });

  it('mkdir names the folder it could not make', () => {
    const s = box();
    expect(s.run('mkdir /opt/studyapp')).toMatchObject({ status: 1, stderr: "mkdir: cannot create directory '/opt/studyapp': Permission denied\n" });
    expect(s.run('mkdir -p /opt/studyapp/bin')).toMatchObject({ status: 1, stderr: "mkdir: cannot create directory '/opt/studyapp': Permission denied\n" });
    expect(s.run('sudo mkdir -p /opt/studyapp/bin').status).toBe(0);
  });

  it('removing a file takes w on its folder', () => {
    const s = box();
    expect(s.run('rm /etc/studyapp/app.conf')).toMatchObject({ status: 1, stderr: "rm: cannot remove '/etc/studyapp/app.conf': Permission denied\n" });
    expect(s.run('rm -f /etc/studyapp/app.conf').status).toBe(1);
    expect(s.run('mv /etc/studyapp/app.conf /tmp/')).toMatchObject({ status: 1, stderr: "mv: cannot move '/etc/studyapp/app.conf' to '/tmp/': Permission denied\n" });
    expect(s.fs.exists('/etc/studyapp/app.conf')).toBe(true);
  });

  it('in /tmp (sticky) you remove only your own files', () => {
    const s = box();
    s.run('sudo touch /tmp/roots; touch /tmp/mine');
    expect(s.run('rm /tmp/roots').stderr).toBe("rm: cannot remove '/tmp/roots': Permission denied\n");
    expect(s.run('rm /tmp/mine').status).toBe(0);
  });

  it('a folder without x can not be entered, listed, or passed through', () => {
    const s = box();
    expect(s.run('cd /opt/closed')).toMatchObject({ status: 1, stderr: 'bash: cd: /opt/closed: Permission denied\n' });
    expect(s.run('ls /opt/closed')).toMatchObject({ status: 2, stderr: "ls: cannot open directory '/opt/closed': Permission denied\n" });
    expect(s.run('cat /opt/closed/inside.txt')).toMatchObject({ status: 1, stderr: 'cat: /opt/closed/inside.txt: Permission denied\n' });
    expect(s.run('ls -l /opt/closed/inside.txt')).toMatchObject({ status: 2, stderr: "ls: cannot access '/opt/closed/inside.txt': Permission denied\n" });
    expect(out(s, 'sudo ls /opt/closed')).toBe('inside.txt\n');
    // Folders at 640 (a chmod -R 640): r without x is not enough to reach what is inside
    s.run('sudo chmod 644 /opt/norun');
    expect(s.run('cat /opt/norun/tool.sh').stderr).toBe('cat: /opt/norun/tool.sh: Permission denied\n');
  });

  it('running a file takes x: 126', () => {
    const s = box();
    expect(s.run('./mine.sh')).toMatchObject({ status: 126, stderr: 'bash: ./mine.sh: Permission denied\n' });
    expect(s.run('/opt/norun/tool.sh').status).toBe(126);
    // root can run a file only if somebody may, and sudo has its own words for that
    expect(s.run('sudo /opt/norun/tool.sh')).toMatchObject({ status: 1, stderr: 'sudo: /opt/norun/tool.sh: command not found\n' });
    expect(s.run('sudo bash -c /opt/norun/tool.sh')).toMatchObject({ status: 126, stderr: 'bash: /opt/norun/tool.sh: Permission denied\n' });
    s.run('sudo chmod 750 /opt/norun/tool.sh');
    expect(s.run('/opt/norun/tool.sh').status).toBe(126);
    expect(out(s, 'sudo /opt/norun/tool.sh')).toBe('ran\n');
    s.run('sudo chmod 755 /opt/norun/tool.sh');
    expect(out(s, '/opt/norun/tool.sh')).toBe('ran\n');
  });

  it('test -r, -w and -x answer for whoever asks', () => {
    const s = box();
    const ask = (who, flag, path) => s.run(`${who}test ${flag} ${path}`).status === 0;
    expect([ask('', '-r', '/etc/studyapp/app.env'), ask('sudo -u studyapp ', '-r', '/etc/studyapp/app.env'), ask('sudo ', '-w', '/etc/studyapp/app.env')]).toEqual([false, true, true]);
    expect([ask('', '-w', '/etc/studyapp/app.conf'), ask('', '-w', 'mine.sh'), ask('', '-x', 'mine.sh'), ask('', '-x', '/etc/studyapp')]).toEqual([false, true, false, true]);
    expect(out(s, '[ -w /etc/studyapp/app.conf ] || echo "need sudo"')).toBe('need sudo\n');
  });

  it('input from /dev/null is empty input', () => {
    const s = box();
    expect(s.run('cat < /dev/null; wc -l < /dev/null')).toMatchObject({ status: 0, stdout: '0\n', stderr: '' });
  });

  it('a redirect that can not be opened fails that one command with 1, and the next one runs', () => {
    const s = box();
    const r = s.run('echo x > /etc/nope.conf; echo "status=$?"; cat < /etc/missing; echo "then=$?"');
    expect(r.stdout).toBe('status=1\nthen=1\n');
    expect(r.stderr).toBe('bash: /etc/nope.conf: Permission denied\nbash: /etc/missing: No such file or directory\n');
    // ... and under set -e the script stops there
    s.fs.load({ 'strict.sh': { content: 'set -e\necho x > /etc/nope.conf\necho never\n', mode: 0o755 } });
    expect(s.run('./strict.sh')).toMatchObject({ status: 1, stdout: '' });
  });

  it('shell.can answers for any account, and checks are never refused', () => {
    const s = box();
    expect(s.can('studyapp', '/etc/studyapp/app.env', 'r')).toBe(true);
    expect(s.can('learner', '/etc/studyapp/app.env', 'r')).toBe(false);
    expect(s.can('studyapp', '/etc/studyapp/app.env', 'w')).toBe(false);
    expect(s.can('root', '/etc/studyapp/app.env', 'w')).toBe(true);
    expect(s.can('root', '/opt/norun/tool.sh', 'x')).toBe(false);
    expect(s.can('learner', '/opt/closed/inside.txt', 'r')).toBe(false);
    expect(s.can('learner', '/nope', 'r')).toBe(false);
    expect(s.can('ghost', '/etc', 'r')).toBe(false);
    // A check reads and writes the disk directly, whoever owns it
    expect(s.fs.read('/etc/studyapp/app.env')).toBe('DB_PASSWORD=x\n');
    expect(s.fs.read('/opt/closed/inside.txt')).toBe('hidden\n');
    s.fs.write('/etc/studyapp/app.conf', 'PORT=1\n');
    expect(s.fs.walk('/opt/closed').length).toBe(2);
  });

  it('a scenario without `system` is as it always was', () => {
    const s = sh({ files: { '/etc/app.conf': 'PORT=1\n', 'run.sh': { content: 'echo ok\n', mode: 0o755 } } });
    expect(out(s, 'id')).toBe('uid=1000(learner) gid=1000(learner) groups=1000(learner)\n');
    expect(out(s, 'ls -ld /etc')).toMatch(/^drwxr-xr-x 1 learner learner /);
    expect(out(s, 'ls -l /etc/app.conf')).toMatch(/^-rw-r--r-- 1 learner learner 7 /);
    expect(s.run('echo LOG=1 >> /etc/app.conf; mkdir /opt; touch /var/log/app.log; rm /etc/app.conf').status).toBe(0);
    expect(out(s, './run.sh; whoami; ls /etc')).toBe('ok\nlearner\n');
    expect(s.fs.exists('/etc/passwd')).toBe(false);
  });
});

describe('sed: in place, several -e, files it can not read', () => {
  const CONF = '# Study app settings\nPORT=3000\nTIMEOUT_MS=30000\n#LOG_LEVEL=debug\n';
  const box = (extra = {}) => server({ files: { 'app.conf': CONF, '/etc/studyapp/app.conf': { content: CONF, mode: 0o640 }, ...extra } });

  it('without -i the file stays as it is', () => {
    const s = box();
    expect(out(s, "sed 's/^PORT=.*/PORT=8080/' app.conf")).toBe(CONF.replace('PORT=3000', 'PORT=8080'));
    expect(s.fs.read('app.conf')).toBe(CONF);
  });

  it('-i changes the file and prints nothing', () => {
    const s = box();
    expect(s.run("sed -i 's/^PORT=.*/PORT=8080/' app.conf")).toMatchObject({ status: 0, stdout: '', stderr: '' });
    expect(s.fs.read('app.conf')).toBe(CONF.replace('PORT=3000', 'PORT=8080'));
    // A line that is not there: nothing changes, nothing is said, exit status 0
    expect(s.run("sed -i 's/^ENV=.*/ENV=production/' app.conf")).toMatchObject({ status: 0, stderr: '' });
    s.run("sed -i -E 's/^#? ?LOG_LEVEL=.*/LOG_LEVEL=info/' app.conf");
    expect(s.fs.read('app.conf')).toContain('\nLOG_LEVEL=info\n');
  });

  it('-i.bak and --in-place=.bak keep a copy of the old file', () => {
    const s = box();
    s.run("sed -i.bak 's/3000/8080/' app.conf");
    expect(s.fs.read('app.conf.bak')).toBe(CONF);
    expect(s.fs.read('app.conf')).toContain('PORT=8080');
    s.run("sed --in-place=.orig '/^#/d' app.conf");
    expect(s.fs.read('app.conf.orig')).toContain('# Study app settings');
    expect(s.fs.read('app.conf')).not.toContain('#');
    // The letters after -i are the suffix: -in is "in place, backup named ...n", not -i -n
    s.run("sed -in 's/8080/1/' app.conf");
    expect(s.fs.exists('app.confn')).toBe(true);
  });

  it('every -e is applied, in order', () => {
    const s = box();
    expect(out(s, "sed -e 's/PORT/P/' -e 's/P=3000/P=1/' -n -e '/^P=/p' app.conf")).toBe('P=1\n');
    expect(out(s, "echo abc | sed --expression='s/a/1/' --expression 's/b/2/'")).toBe('12c\n');
  });

  it('a file that is not there: exit status 2, and the other files are still done', () => {
    const s = box();
    const r = s.run("sed -n '/PORT/p' nope.conf app.conf");
    expect(r).toMatchObject({ status: 2, stdout: 'PORT=3000\n', stderr: "sed: can't read nope.conf: No such file or directory\n" });
    expect(s.run("sed -i 's/a/b/' nope.conf")).toMatchObject({ status: 2, stderr: "sed: can't read nope.conf: No such file or directory\n" });
  });

  it('-i with no file: exit status 4', () => {
    expect(box().run("sed -i 's/a/b/'")).toMatchObject({ status: 4, stderr: 'sed: no input files\n' });
  });

  it('a substitution sed can not read is refused with exit code 1, and no file is changed', () => {
    const s = box();
    // The third / ends the replacement, and "var/log/studyapp/" is not a flag (measured on GNU sed 4.9)
    const slash = s.run("sed -i 's/^PORT=.*/PORT=/var/log/studyapp/' app.conf");
    expect(slash).toMatchObject({ status: 1, stdout: '', stderr: "sed: -e expression #1, char 18: unknown option to `s'\n" });
    expect(s.fs.read('/home/learner/app.conf')).toBe(CONF);
    expect(s.run("sed 's/a/b/x' app.conf")).toMatchObject({ status: 1, stderr: "sed: -e expression #1, char 7: unknown option to `s'\n" });
    expect(s.run("sed 's/a/b' app.conf")).toMatchObject({ status: 1, stderr: "sed: -e expression #1, char 5: unterminated `s' command\n" });
    expect(s.run("sed '/a/s/b/y/z' app.conf").stderr).toBe("sed: -e expression #1, char 10: unknown option to `s'\n");
    // Another separator, a slash escaped, and the flags that exist still work
    expect(out(s, "echo 'LOG_DIR=/tmp' | sed 's|^LOG_DIR=.*|LOG_DIR=/var/log/app|'")).toBe('LOG_DIR=/var/log/app\n');
    expect(out(s, "echo 'a/b a/b' | sed 's/a\\/b/X/g'")).toBe('X X\n');
    expect(out(s, "echo 'AbC abc' | sed 's/b/x/gI'")).toBe('AxC axc\n');
    expect(out(s, "echo hi | sed -n 's/hi/ho/p'")).toBe('ho\n');
  });

  it("the Mac's sed -i '' is read as a script, the way GNU sed reads it, with a hint", () => {
    const s = box();
    const r = s.run("sed -i '' 's/3000/8080/' app.conf");
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("sed: can't read s/3000/8080/: No such file or directory\n");
    expect(r.stderr).toContain('(practice shell)');
    expect(s.fs.read('app.conf')).toBe(CONF);
  });

  it('in place needs to write in the folder: without sudo, exit status 4', () => {
    const s = box({ '/etc/studyapp/open.conf': 'PORT=3000\n' });
    const r = s.run("sed -i 's/3000/8080/' /etc/studyapp/open.conf");
    expect(r.status).toBe(4);
    expect(r.stderr).toMatch(/^sed: couldn't open temporary file \/etc\/studyapp\/sed[A-Za-z0-9]{6}: Permission denied\n$/);
    expect(s.run("sed 's/3000/8080/' /etc/studyapp/app.conf")).toMatchObject({ status: 2, stderr: "sed: can't read /etc/studyapp/app.conf: Permission denied\n" });
  });

  it('the file keeps its mode and its owner', () => {
    const s = box();
    expect(s.run("sudo sed -i.bak 's/^PORT=.*/PORT=8080/' /etc/studyapp/app.conf").status).toBe(0);
    expect(s.fs.read('/etc/studyapp/app.conf')).toContain('PORT=8080');
    expect(s.fs.stat('/etc/studyapp/app.conf')).toMatchObject({ mode: '640', owner: 'root', group: 'root' });
    expect(s.fs.stat('/etc/studyapp/app.conf.bak')).toMatchObject({ mode: '640', owner: 'root' });
  });

  it('an option it does not know, and no script at all: exit status 1', () => {
    const s = box();
    expect(s.run('sed -x app.conf')).toMatchObject({ status: 1 });
    expect(s.run('sed -x app.conf').stderr).toContain("sed: invalid option -- 'x'\nUsage: sed [OPTION]...");
    expect(s.run('sed').status).toBe(1);
    expect(s.run("sed 's/a/b/' /etc").stderr).toBe('sed: read error on /etc: Is a directory\n');
  });
});

describe('find: -perm, -user, -group, -print0, exit codes', () => {
  const box = () => server({
    system: { users: [{ name: 'studyapp', system: true }] },
    files: {
      '/opt/studyapp/bin/start.sh': { content: 'x', mode: 0o644 },
      '/opt/studyapp/bin/rotate logs.sh': { content: 'x', mode: 0o666 },
      '/opt/studyapp/public/index.html': { content: 'x', mode: 0o644, owner: 'studyapp', group: 'studyapp' },
      '/opt/studyapp/public/cards.json': { content: 'x', mode: 0o666 },
      '/opt/studyapp': { dir: true, mode: 0o777 },
    },
  });

  it('-perm MODE: exactly that mode', () => {
    const s = box();
    expect(out(s, 'find /opt/studyapp -type f -perm 666')).toBe('/opt/studyapp/bin/rotate logs.sh\n/opt/studyapp/public/cards.json\n');
    expect(out(s, 'find /opt/studyapp -perm 777')).toBe('/opt/studyapp\n');
    expect(out(s, 'find /opt/studyapp -type f ! -perm 644')).toBe('/opt/studyapp/bin/rotate logs.sh\n/opt/studyapp/public/cards.json\n');
  });

  it('-perm -MODE: at least these bits', () => {
    const s = box();
    // Anything "others" can write to
    expect(out(s, 'find /opt/studyapp -perm -002')).toBe('/opt/studyapp\n/opt/studyapp/bin/rotate logs.sh\n/opt/studyapp/public/cards.json\n');
    expect(out(s, 'find /opt/studyapp -type f -perm -600 | wc -l')).toBe('4\n');
  });

  it('a mode that is not a number', () => {
    const s = box();
    expect(s.run('find /opt/studyapp -perm abc')).toMatchObject({ status: 1, stderr: "find: invalid mode 'abc'\n" });
    expect(s.run('find /opt/studyapp -perm /222').stderr).toContain('(practice shell)');
  });

  it('-user and -group', () => {
    const s = box();
    expect(out(s, 'find /opt/studyapp -user studyapp')).toBe('/opt/studyapp/public/index.html\n');
    expect(out(s, 'find /opt/studyapp -type f -group root | wc -l')).toBe('3\n');
    expect(out(s, 'find /opt/studyapp -type f ! -user root')).toBe('/opt/studyapp/public/index.html\n');
    expect(s.run('find /opt/studyapp -user ghost')).toMatchObject({ status: 1, stderr: "find: 'ghost' is not the name of a known user\n" });
    expect(s.run('find /opt/studyapp -group ghosts')).toMatchObject({ status: 1, stderr: "find: 'ghosts' is not the name of an existing group\n" });
  });

  it('-print0 ends each name with a NUL, so a space in a name survives xargs -0', () => {
    const s = box();
    expect(out(s, "find /opt/studyapp -name '*.sh' -print0")).toBe('/opt/studyapp/bin/rotate logs.sh\0/opt/studyapp/bin/start.sh\0');
    expect(s.run("sudo find /opt/studyapp -type f -name '*.sh' -print0 | sudo xargs -0 chmod 750").status).toBe(0);
    expect([mode(s, '/opt/studyapp/bin/start.sh'), mode(s, '/opt/studyapp/bin/rotate logs.sh')]).toEqual(['750', '750']);
  });

  it('without -print0, xargs cuts the name with a space in two', () => {
    const s = box();
    const r = s.run("sudo find /opt/studyapp -type f -name '*.sh' | sudo xargs chmod 750");
    expect(r.status).toBe(123);
    expect(r.stderr).toBe("chmod: cannot access '/opt/studyapp/bin/rotate': No such file or directory\nchmod: cannot access 'logs.sh': No such file or directory\n");
    expect([mode(s, '/opt/studyapp/bin/start.sh'), mode(s, '/opt/studyapp/bin/rotate logs.sh')]).toEqual(['750', '666']);
  });

  it('-exec … {} + runs the command once with every name; \; once per name', () => {
    const s = box();
    expect(out(s, 'find /opt/studyapp/bin -type f -exec echo RUN {} +')).toBe('RUN /opt/studyapp/bin/rotate logs.sh /opt/studyapp/bin/start.sh\n');
    expect(out(s, 'find /opt/studyapp/bin -type f -exec echo RUN {} \\;')).toBe('RUN /opt/studyapp/bin/rotate logs.sh\nRUN /opt/studyapp/bin/start.sh\n');
    s.run('sudo find /opt/studyapp -type d -exec chmod 750 {} +; sudo find /opt/studyapp -type f -exec chmod 640 {} +');
    expect(s.fs.walk('/opt/studyapp').map(({ node }) => (node.mode & 0o777).toString(8))).toEqual(['750', '750', '640', '640', '750', '640', '640']);
  });

  it('exit status: a failing -exec … \; does not count, a failing -exec … + does', () => {
    const s = box();
    expect(s.run('find /opt/studyapp/bin -type f -exec false {} \\;').status).toBe(0);
    expect(s.run('find /opt/studyapp/bin -type f -exec false {} +').status).toBe(1);
    expect(s.run('find /opt/studyapp/bin -type f -exec true {} +').status).toBe(0);
    // chmod without sudo: every file is refused, find itself ends with 1
    expect(s.run('find /opt/studyapp/bin -type f -exec chmod 640 {} +').status).toBe(1);
  });

  it('exit status: a start folder that is not there is 1, and the others are still searched', () => {
    const s = box();
    const r = s.run("find /opt/nope /opt/studyapp/bin -name 'start*'");
    expect(r).toMatchObject({ status: 1, stdout: '/opt/studyapp/bin/start.sh\n', stderr: "find: '/opt/nope': No such file or directory\n" });
    expect(s.run('find /opt/studyapp -bogus')).toMatchObject({ status: 1, stderr: "find: unknown predicate `-bogus'\n" });
  });

  it('a folder it may not open is reported, exit status 1', () => {
    const s = box();
    s.run('sudo chmod 700 /opt/studyapp/bin');
    const r = s.run('find /opt/studyapp -type f');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe("find: '/opt/studyapp/bin': Permission denied\n");
    expect(r.stdout).toBe('/opt/studyapp/public/cards.json\n/opt/studyapp/public/index.html\n');
  });
});

describe('xargs', () => {
  const box = () => sh({ files: { 'a b.txt': '1', 'c.txt': '2' } });

  it('-0 splits on NUL only', () => {
    const s = box();
    expect(out(s, "printf 'a b.txt\\0c.txt\\0' | xargs -0 cat")).toBe('12');
    expect(out(s, "printf 'a b.txt\\0c.txt\\0' | xargs --null cat")).toBe('12');
    expect(out(s, "printf 'one two\\0three\\0' | xargs -0 -n 1 echo N")).toBe('N one two\nN three\n');
  });

  it('-n and --max-args: so many names per run', () => {
    const s = box();
    expect(out(s, 'echo a b c | xargs -n 2 echo got')).toBe('got a b\ngot c\n');
    expect(out(s, 'echo a b | xargs --max-args 1 echo got')).toBe('got a\ngot b\n');
    expect(out(s, 'echo a b | xargs -n1 echo')).toBe('a\nb\n');
  });

  it('-I puts each line where the placeholder is; with -0, each NUL-ended name', () => {
    const s = box();
    expect(out(s, "printf 'a b.txt\\nc.txt\\n' | xargs -I{} echo '[{}]'")).toBe('[a b.txt]\n[c.txt]\n');
    expect(out(s, "printf 'x y\\0z\\0' | xargs -0 -I NAME echo 'file NAME'")).toBe('file x y\nfile z\n');
  });

  it('with nothing to pass on the command still runs once: chmod then fails, xargs ends with 123', () => {
    const s = box();
    const r = s.run("printf '' | xargs chmod 640");
    expect(r.status).toBe(123);
    expect(r.stderr).toContain("chmod: missing operand after '640'");
    expect(out(s, "printf '' | xargs echo run")).toBe('run\n');
  });

  it('-r (--no-run-if-empty) does not run it then', () => {
    const s = box();
    expect(s.run("printf '' | xargs -r chmod 640")).toMatchObject({ status: 0, stderr: '' });
    expect(s.run("printf '' | xargs --no-run-if-empty chmod 640")).toMatchObject({ status: 0, stderr: '' });
    expect(s.run("printf '' | xargs -0r chmod 640").status).toBe(0);
  });

  it('a command that does not exist: 127', () => {
    expect(box().run('echo x | xargs nosuchcommand')).toMatchObject({ status: 127, stderr: 'xargs: nosuchcommand: No such file or directory\n' });
  });

  it('a failing run makes it 123; -t shows each command', () => {
    const s = box();
    expect(s.run('echo c.txt nope.txt | xargs ls').status).toBe(123);
    expect(s.run('echo a | xargs -t echo')).toMatchObject({ stdout: 'a\n', stderr: 'echo a\n' });
  });

  it('quotes are special without -0', () => {
    const s = box();
    expect(out(s, `echo '"a b.txt" c.txt' | xargs cat`)).toBe('12');
    const r = s.run(`echo "it's" | xargs echo`);
    expect(r).toMatchObject({ status: 1, stderr: 'xargs: unmatched single quote; by default quotes are special to xargs unless you use the -0 option\n' });
  });
});

describe('a pretend systemd: systemctl and journalctl', () => {
  const UNIT = '[Unit]\nDescription=Study app\nAfter=network.target\n\n[Service]\nUser=studyapp\nGroup=studyapp\nEnvironmentFile=/etc/studyapp/app.conf\nExecStart=/opt/studyapp/bin/start.sh\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n';
  const NAME = 'studyapp.service';
  // The pretend program: it writes its log (as the unit's user) and serves a page on $PORT
  const services = {
    [NAME]: {
      start({ shell, fs, env }) {
        fs.write(`${env.LOG_DIR}/app.log`, `listening on ${env.PORT} as ${fs.who.user}\n`, { append: true });
        shell.web[`http://localhost:${env.PORT}`] = { body: fs.read('/opt/studyapp/public/index.html') };
      },
      stop({ shell }) { for (const url of Object.keys(shell.web)) if (url.startsWith('http://localhost:')) delete shell.web[url]; },
    },
  };
  const box = ({ unit = UNIT, files = {}, units, withServices = services } = {}) => server({
    system: { users: [{ name: 'studyapp', group: 'studyapp', home: '/opt/studyapp', shell: '/sbin/nologin', system: true }], services: withServices, units },
    files: {
      '/etc/systemd/system/studyapp.service': unit,
      '/etc/studyapp/app.conf': { content: '# settings\nPORT=8080\nLOG_DIR=/var/log/studyapp\n', mode: 0o640, group: 'studyapp' },
      '/opt/studyapp/bin/start.sh': { content: '#!/usr/bin/env bash\n', mode: 0o750, group: 'studyapp' },
      '/opt/studyapp/public/index.html': { content: '<h1>Study Cards</h1>\n', mode: 0o640, group: 'studyapp' },
      '/opt/studyapp': { dir: true, mode: 0o750, group: 'studyapp' },
      '/opt/studyapp/bin': { dir: true, mode: 0o750, group: 'studyapp' },
      '/opt/studyapp/public': { dir: true, mode: 0o750, group: 'studyapp' },
      '/var/log/studyapp': { dir: true, mode: 0o750, owner: 'studyapp', group: 'studyapp' },
      ...files,
    },
  });
  const unit = (s) => s.systemd.unit('studyapp');

  it('start runs the service as the unit\'s user, with its EnvironmentFile', () => {
    const s = box();
    expect(unit(s)).toMatchObject({ name: NAME, file: '/etc/systemd/system/studyapp.service', description: 'Study app', enabled: false, active: 'inactive', result: null, mainPid: null, starts: 0, stale: false, journal: [] });
    expect(s.run('sudo systemctl start studyapp')).toMatchObject({ status: 0, stdout: '', stderr: '' });
    expect(unit(s)).toMatchObject({ active: 'active', starts: 1, result: null });
    expect(unit(s).mainPid).toBeGreaterThan(1);
    expect(s.fs.read('/var/log/studyapp/app.log')).toBe('listening on 8080 as studyapp\n');
    expect(s.fs.stat('/var/log/studyapp/app.log').owner).toBe('studyapp');
    expect(out(s, 'curl -s http://localhost:8080/')).toBe('<h1>Study Cards</h1>\n');
    expect(s.systemd.log).toEqual([{ verb: 'start', unit: NAME }]);
  });

  it('NAME and NAME.service are the same unit', () => {
    const s = box();
    s.run('sudo systemctl start studyapp.service');
    expect(out(s, 'systemctl is-active studyapp')).toBe('active\n');
  });

  it('start on a running service does nothing; restart always gives a new process', () => {
    const s = box();
    s.run('sudo systemctl start studyapp');
    const first = unit(s).mainPid;
    s.run('sudo systemctl start studyapp');
    expect(unit(s)).toMatchObject({ mainPid: first, starts: 1 });
    s.run('sudo systemctl restart studyapp');
    expect(unit(s).mainPid).not.toBe(first);
    expect(unit(s)).toMatchObject({ active: 'active', starts: 2 });
    expect(s.systemd.log.map((l) => l.verb)).toEqual(['start', 'start', 'restart']);
  });

  it('stop', () => {
    const s = box();
    s.run('sudo systemctl start studyapp; sudo systemctl stop studyapp');
    expect(unit(s)).toMatchObject({ active: 'inactive', mainPid: null });
    // Nothing listens on the port any more: curl's "connection refused", exit status 7
    expect(s.run('curl -s http://localhost:8080/')).toMatchObject({ status: 7, stderr: '' });
    expect(s.run('curl http://localhost:8080/').stderr).toBe("curl: (7) Failed to connect to localhost port 8080 after 0 ms: Couldn't connect to server\n");
    expect(s.run('sudo systemctl stop studyapp').status).toBe(0);
  });

  it('is-active: the word and the exit status (0 running, 3 not), --quiet for scripts', () => {
    const s = box();
    expect(s.run('systemctl is-active studyapp')).toMatchObject({ status: 3, stdout: 'inactive\n' });
    s.run('sudo systemctl start studyapp');
    expect(s.run('systemctl is-active studyapp')).toMatchObject({ status: 0, stdout: 'active\n' });
    expect(s.run('systemctl is-active --quiet studyapp')).toMatchObject({ status: 0, stdout: '' });
    expect(s.run('systemctl is-active nosuch')).toMatchObject({ status: 3, stdout: 'inactive\n' });
    expect(out(s, 'if systemctl is-active --quiet studyapp; then echo up; else echo down; fi')).toBe('up\n');
  });

  it('enable is for the next boot, not for now; the second time it says nothing', () => {
    const s = box();
    const r = s.run('sudo systemctl enable studyapp');
    expect(r).toMatchObject({ status: 0, stdout: '', stderr: 'Created symlink /etc/systemd/system/multi-user.target.wants/studyapp.service → /etc/systemd/system/studyapp.service.\n' });
    expect(unit(s)).toMatchObject({ enabled: true, active: 'inactive' });
    expect(s.run('sudo systemctl enable studyapp')).toMatchObject({ status: 0, stderr: '' });
    expect(s.run('systemctl is-enabled studyapp')).toMatchObject({ status: 0, stdout: 'enabled\n' });
  });

  it('enable --now also starts it; --quiet keeps the symlink line away', () => {
    const s = box();
    expect(s.run('sudo systemctl enable --now --quiet studyapp')).toMatchObject({ status: 0, stderr: '' });
    expect(unit(s)).toMatchObject({ enabled: true, active: 'active' });
    expect(s.systemd.log).toEqual([{ verb: 'enable', unit: NAME }, { verb: 'start', unit: NAME }]);
  });

  it('disable, and is-enabled answering 1', () => {
    const s = box({ units: { [NAME]: { enabled: true, active: true } } });
    expect(unit(s)).toMatchObject({ enabled: true, active: 'active', starts: 1 });
    expect(s.run('sudo systemctl disable studyapp').stderr).toBe('Removed "/etc/systemd/system/multi-user.target.wants/studyapp.service".\n');
    expect(s.run('systemctl is-enabled studyapp')).toMatchObject({ status: 1, stdout: 'disabled\n' });
    expect(unit(s).active).toBe('active');
    s.run('sudo systemctl disable --now studyapp');
    expect(unit(s).active).toBe('inactive');
  });

  it('a unit that does not exist: status 4, start 5, enable 1, is-enabled 1', () => {
    const s = box();
    expect(s.run('systemctl status nosuch')).toMatchObject({ status: 4, stderr: 'Unit nosuch.service could not be found.\n' });
    expect(s.run('sudo systemctl start nosuch')).toMatchObject({ status: 5, stderr: 'Failed to start nosuch.service: Unit nosuch.service not found.\n' });
    expect(s.run('sudo systemctl restart nosuch').status).toBe(5);
    expect(s.run('sudo systemctl enable nosuch')).toMatchObject({ status: 1, stderr: 'Failed to enable unit: Unit file nosuch.service does not exist.\n' });
    expect(s.run('systemctl is-enabled nosuch')).toMatchObject({ status: 1, stderr: 'Failed to get unit file state for nosuch.service: No such file or directory\n' });
    expect(s.run('systemctl start').stderr).toBe('Too few arguments.\n');
  });

  it('changing a service takes root; looking does not', () => {
    const s = box();
    const r = s.run('systemctl start studyapp');
    expect(r.status).toBe(4);
    expect(r.stderr).toContain('Failed to start studyapp.service: Access denied\n');
    expect(r.stderr).toContain('(practice shell)');
    expect(s.run('systemctl enable studyapp')).toMatchObject({ status: 1 });
    expect(s.run('systemctl daemon-reload').stderr).toContain('Reload daemon failed: Access denied\n');
    expect(unit(s)).toMatchObject({ active: 'inactive', enabled: false });
    expect(s.run('systemctl status studyapp').status).toBe(3);
    expect(s.systemd.log).toEqual([]);
  });

  it('status: the three states, and exit status 0 or 3', () => {
    const s = box();
    expect(s.run('systemctl status studyapp')).toMatchObject({
      status: 3,
      stdout: '○ studyapp.service - Study app\n     Loaded: loaded (/etc/systemd/system/studyapp.service; disabled; preset: disabled)\n     Active: inactive (dead)\n',
    });
    s.run('sudo systemctl enable --now -q studyapp');
    const r = s.run('systemctl status studyapp --no-pager');
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('● studyapp.service - Study app\n     Loaded: loaded (/etc/systemd/system/studyapp.service; enabled; preset: disabled)\n     Active: active (running) since Mon 2026-11-30 09:00:00 UTC\n');
    expect(r.stdout).toContain(`   Main PID: ${unit(s).mainPid} (start.sh)\n`);
    expect(r.stdout).toContain('studyapp-web-1 systemd[1]: Started studyapp.service - Study app.\n');
  });

  it('a program the unit\'s user may not run: start still answers 0, status tells (203/EXEC)', () => {
    const s = box({ files: { '/opt/studyapp/bin/start.sh': { content: 'x', mode: 0o640, group: 'studyapp' } } });
    expect(s.run('sudo systemctl start studyapp')).toMatchObject({ status: 0, stderr: '' });
    expect(unit(s)).toMatchObject({ active: 'failed', result: '203/EXEC', mainPid: null, starts: 0 });
    const r = s.run('systemctl status studyapp');
    expect(r.status).toBe(3);
    expect(r.stdout).toContain('× studyapp.service - Study app\n');
    expect(r.stdout).toContain('     Active: failed (Result: exit-code) since ');
    expect(r.stdout).toContain('(code=exited, status=203/EXEC)\n');
    expect(r.stdout).toContain('studyapp.service: Failed at step EXEC spawning /opt/studyapp/bin/start.sh: Permission denied\n');
    expect(s.run('systemctl is-active studyapp')).toMatchObject({ status: 3, stdout: 'failed\n' });
    // Fixed: the same start now works
    s.run('sudo chmod 750 /opt/studyapp/bin/start.sh; sudo systemctl start studyapp');
    expect(unit(s)).toMatchObject({ active: 'active', result: null });
  });

  it('a folder on the way that the user can not pass is the same failure', () => {
    const s = box({ files: { '/opt/studyapp': { dir: true, mode: 0o640, group: 'studyapp' } } });
    s.run('sudo systemctl start studyapp');
    expect(unit(s)).toMatchObject({ active: 'failed', result: '203/EXEC' });
  });

  it('a program that is not there: 203/EXEC, No such file or directory', () => {
    const s = box({ unit: UNIT.replace('start.sh', 'missing.sh') });
    s.run('sudo systemctl start studyapp');
    expect(unit(s).result).toBe('203/EXEC');
    expect(unit(s).journal.join('\n')).toContain('Failed at step EXEC spawning /opt/studyapp/bin/missing.sh: No such file or directory');
  });

  it('a User= that does not exist: 217/USER', () => {
    const s = box({ unit: UNIT.replace('User=studyapp', 'User=ghost') });
    expect(s.run('sudo systemctl start studyapp').status).toBe(0);
    expect(unit(s)).toMatchObject({ active: 'failed', result: '217/USER' });
    expect(out(s, 'journalctl -u studyapp')).toContain('studyapp.service: Failed at step USER spawning /opt/studyapp/bin/start.sh: No such process\n');
  });

  it('Type=exec makes start itself report that the program could not be run', () => {
    const s = box({ unit: UNIT.replace('[Service]\n', '[Service]\nType=exec\n'), files: { '/opt/studyapp/bin/start.sh': { content: 'x', mode: 0o640, group: 'studyapp' } } });
    const r = s.run('sudo systemctl start studyapp');
    expect(r.status).toBe(1);
    expect(r.stderr).toBe('Job for studyapp.service failed because the control process exited with error code.\nSee "systemctl status studyapp.service" and "journalctl -xeu studyapp.service" for details.\n');
    expect(unit(s)).toMatchObject({ active: 'failed', result: '203/EXEC', type: 'exec' });
  });

  it('the program itself fails (it can not write its log): 1/FAILURE, with its message in the journal', () => {
    const s = box({ files: { '/var/log/studyapp': { dir: true, mode: 0o755, owner: 'root', group: 'root' } } });
    expect(s.run('sudo systemctl start studyapp').status).toBe(0);
    expect(unit(s)).toMatchObject({ active: 'failed', result: '1/FAILURE' });
    expect(unit(s).journal.join('\n')).toMatch(/start\.sh\[\d+\]: \/var\/log\/studyapp\/app\.log: Permission denied/);
    expect(s.fs.exists('/var/log/studyapp/app.log')).toBe(false);
  });

  it('a hook can fail with its own words', () => {
    const s = box({ withServices: { [NAME]: { start: () => ({ fail: 'port 8080 is already in use' }) } } });
    s.run('sudo systemctl start studyapp');
    expect(unit(s).result).toBe('1/FAILURE');
    expect(out(s, 'journalctl -u studyapp -n 3')).toMatch(/^.*start\.sh\[\d+\]: port 8080 is already in use\n.*Main process exited, code=exited, status=1\/FAILURE\n.*Failed with result 'exit-code'\.\n$/);
  });

  it('a missing EnvironmentFile fails the start; with a - in front it is optional', () => {
    const s = box({ unit: UNIT.replace('/etc/studyapp/app.conf', '/etc/studyapp/missing.conf'), withServices: {} });
    const r = s.run('sudo systemctl start studyapp');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('Job for studyapp.service failed because of unavailable resources or another system error.\n');
    expect(unit(s)).toMatchObject({ active: 'failed', result: 'resources' });
    const t = box({ unit: UNIT.replace('EnvironmentFile=/etc/studyapp/app.conf', 'EnvironmentFile=-/etc/studyapp/missing.conf'), withServices: {} });
    expect(t.run('sudo systemctl start studyapp').status).toBe(0);
    expect(unit(t).active).toBe('active');
  });

  it('a changed unit file is not used until daemon-reload, and systemctl says so', () => {
    const s = box();
    s.run('sudo systemctl start studyapp');
    s.run("sudo sed -i 's/^Description=.*/Description=Study app v2/' /etc/systemd/system/studyapp.service");
    expect(unit(s)).toMatchObject({ stale: true, description: 'Study app' });
    const r = s.run('sudo systemctl restart studyapp');
    expect(r.stderr).toBe("Warning: The unit file, source configuration file or drop-ins of studyapp.service changed on disk. Run 'systemctl daemon-reload' to reload units.\n");
    expect(unit(s).description).toBe('Study app');
    expect(s.run('sudo systemctl daemon-reload')).toMatchObject({ status: 0, stderr: '' });
    expect(unit(s)).toMatchObject({ stale: false, description: 'Study app v2' });
    expect(s.run('sudo systemctl restart studyapp').stderr).toBe('');
    expect(s.systemd.log.map((l) => l.verb)).toEqual(['start', 'restart', 'daemon-reload', 'restart']);
  });

  it('enable and disable re-read the unit files, as daemon-reload does (systemctl(1))', () => {
    const s = box();
    s.run('sudo systemctl start studyapp');
    s.run("sudo sed -i 's/^Description=.*/Description=Study app v2/' /etc/systemd/system/studyapp.service");
    expect(unit(s).stale).toBe(true);
    expect(s.run('sudo systemctl enable --quiet studyapp')).toMatchObject({ status: 0, stderr: '' });
    expect(unit(s)).toMatchObject({ stale: false, description: 'Study app v2', enabled: true });
    s.run("sudo sed -i 's/^Description=.*/Description=Study app v3/' /etc/systemd/system/studyapp.service");
    expect(s.run('sudo systemctl disable --quiet studyapp').stderr).toBe('');
    expect(unit(s)).toMatchObject({ stale: false, description: 'Study app v3', enabled: false });
    // Only what was asked for is in the log
    expect(s.systemd.log.map((l) => l.verb)).toEqual(['start', 'enable', 'disable']);
  });

  it('a unit without [Install] can be started but not enabled', () => {
    const s = box({ unit: UNIT.replace('[Install]\nWantedBy=multi-user.target\n', '') });
    const r = s.run('sudo systemctl enable studyapp');
    expect(r.status).toBe(0);
    expect(r.stderr).toContain('The unit files have no installation config (WantedBy=, RequiredBy=, Also=,\n');
    expect(unit(s).enabled).toBe(false);
    expect(out(s, 'systemctl is-enabled studyapp')).toBe('static\n');
    expect(s.run('sudo systemctl start studyapp').status).toBe(0);
  });

  it('journalctl -u shows the unit\'s lines; -n the last ones', () => {
    const s = box();
    expect(out(s, 'journalctl -u studyapp')).toBe('-- No entries --\n');
    s.run('sudo systemctl start studyapp; sudo systemctl stop studyapp');
    expect(out(s, 'journalctl -u studyapp --no-pager')).toBe([
      'Nov 30 09:00:00 studyapp-web-1 systemd[1]: Started studyapp.service - Study app.',
      'Nov 30 09:00:00 studyapp-web-1 systemd[1]: Stopping studyapp.service - Study app...',
      'Nov 30 09:00:00 studyapp-web-1 systemd[1]: studyapp.service: Deactivated successfully.',
      'Nov 30 09:00:00 studyapp-web-1 systemd[1]: Stopped studyapp.service - Study app.',
    ].join('\n') + '\n');
    expect(out(s, 'journalctl -xeu studyapp.service -n 1')).toBe('Nov 30 09:00:00 studyapp-web-1 systemd[1]: Stopped studyapp.service - Study app.\n');
    expect(out(s, 'journalctl -u other')).toBe('-- No entries --\n');
  });

  it('reboot(): everything stops, and only what was enabled comes back', () => {
    const s = box();
    s.run('sudo systemctl start studyapp');
    s.systemd.reboot();
    expect(unit(s)).toMatchObject({ active: 'inactive', mainPid: null });
    expect(s.web['http://localhost:8080']).toBeUndefined();
    s.run('sudo systemctl enable --now -q studyapp');
    const before = unit(s).mainPid;
    s.systemd.reboot();
    expect(unit(s)).toMatchObject({ active: 'active', enabled: true });
    expect(unit(s).mainPid).not.toBe(before);
    expect(s.fs.read('/var/log/studyapp/app.log').trim().split('\n').length).toBe(3);
  });

  it('shell.clone(): a check can reboot a copy and leave the learner\'s server alone', () => {
    const s = box();
    s.run('sudo systemctl start studyapp; sudo touch /opt/studyapp/public/extra.html');
    const pid = unit(s).mainPid;
    const copy = s.clone();
    expect(copy.systemd.unit('studyapp')).toEqual(unit(s));
    expect(copy.fs.stat('/opt/studyapp/public/extra.html')).toEqual(s.fs.stat('/opt/studyapp/public/extra.html'));
    expect(copy.accounts.user('studyapp')).toEqual(s.accounts.user('studyapp'));
    copy.systemd.reboot();
    copy.run('sudo rm /opt/studyapp/public/extra.html');
    // Started, never enabled: it does not come back on the copy
    expect(copy.systemd.unit('studyapp').active).toBe('inactive');
    expect(copy.web['http://localhost:8080']).toBeUndefined();
    // ... and nothing happened to the original
    expect(unit(s)).toMatchObject({ active: 'active', mainPid: pid, starts: 1 });
    expect(s.web['http://localhost:8080']).toBeDefined();
    expect(s.fs.exists('/opt/studyapp/public/extra.html')).toBe(true);
    expect(s.systemd.log).toEqual([{ verb: 'start', unit: NAME }]);
    expect(s.history.length).toBe(1);
  });

  it('verbs it does not have say so', () => {
    const s = box();
    expect(s.run('systemctl list-units')).toMatchObject({ status: 1 });
    expect(s.run('systemctl list-units').stderr).toContain("(practice shell) 'list-units' is not part of this practice shell");
    expect(s.systemd.unit('nosuch')).toBe(null);
  });
});

describe('umask and help', () => {
  it('umask prints 0022', () => {
    expect(out(sh(), 'umask')).toBe('0022\n');
    expect(sh().run('umask 077').stderr).toContain('(practice shell)');
  });

  it('help lists the new commands', () => {
    const text = out(sh(), 'help');
    for (const name of ['chown', 'getent', 'useradd', 'groupadd', 'sudo', 'systemctl', 'journalctl', 'here-documents']) expect(text).toContain(name);
  });
});

// What the reviewers of Bash 7 tried, and real Bash and the GNU tools answer
// differently. The outputs of diff, cmp, find, xargs, cp and tar here were
// measured on diffutils 3.10, findutils 4.9, coreutils 9.4 and curl 8.5.
describe('found by the reviewers of Bash 7', () => {
  const box = (files = {}) => server({
    system: { users: [{ name: 'studyapp', system: true }], groups: [{ name: 'ops' }] },
    files: {
      '/opt/locked': { dir: true, mode: 0o700 },
      '/opt/locked/key': { content: 'secret\n', mode: 0o644 },
      '/opt/app/bin/start.sh': { content: 'echo started\n', mode: 0o755 },
      '/opt/app/secret.env': { content: 'PASSWORD=x\n', mode: 0o600 },
      '/opt/app/open.conf': { content: 'PORT=1\n', mode: 0o666 },
      'a.txt': 'one\ntwo\nthree\n',
      'b.txt': 'one\n2\nthree\nfour\n',
      ...files,
    },
  });

  describe('[[ ]]', () => {
    it('a quoted right side of == and != is plain text; unquoted, it is a pattern', () => {
      const s = box();
      expect(out(s, 'a="[Unit]"; b="[Unit]"; [[ "$a" != "$b" ]] && echo DIFFERENT || echo same')).toBe('same\n');
      expect(out(s, 'a="[Unit]"; b="[Unit]"; [[ $a == $b ]] && echo same || echo DIFFERENT')).toBe('DIFFERENT\n');
      expect(out(s, '[[ "a*c" == "a*c" ]] && echo yes; [[ abc == "a*c" ]] || echo no; [[ abc == a*c ]] && echo pattern')).toBe('yes\nno\npattern\n');
      expect(out(s, '[[ /var/log/app == *app ]] && echo across-slashes')).toBe('across-slashes\n');
      expect(out(s, 'text="[Unit]\nUser=app"; [[ "$text" == "$(printf "[Unit]\\nUser=app")" ]] && echo same-lines')).toBe('same-lines\n');
    });

    it('the part after || or && is not run once the answer is known', () => {
      const s = box();
      expect(s.run('[[ ! -f nosuch.txt || "$(cat nosuch.txt)" != x ]] && echo ok')).toMatchObject({ stdout: 'ok\n', stderr: '' });
      expect(s.run('[[ -f nosuch.txt && "$(cat nosuch.txt)" == x ]] || echo no')).toMatchObject({ stdout: 'no\n', stderr: '' });
      expect(s.run('[[ -f a.txt && "$(cat a.txt)" == one* ]] && echo read')).toMatchObject({ stdout: 'read\n', stderr: '' });
    });

    it('an empty variable is an empty text, not a missing word', () => {
      const s = box();
      expect(out(s, 'x=; [[ $x == "" ]] && echo empty; [[ -z $x ]] && echo z; [[ $x ]] || echo nothing; [[ -n $HOME && 3 -lt 5 ]] && echo both')).toBe('empty\nz\nnothing\nboth\n');
    });

    it('set -x shows the values it compared', () => {
      const s = box();
      expect(s.run('set -x; n=5; [[ $n -gt 3 && "$(whoami)" != "root" ]]').stderr).toBe('+ whoami\n+ [[ 5 -gt 3 && learner != root ]]\n');
    });

    it('the test in a script that compares two texts (Bash 7, part 3)', () => {
      const s = box({ unit: '[Unit]\nDescription=x\n' });
      const script = 'unit_text() {\n  cat <<EOF\n[Unit]\nDescription=x\nEOF\n}\nif [[ ! -f "$1" || "$(unit_text)" != "$(cat "$1")" ]]; then echo write; else echo keep; fi\n';
      s.fs.write('t.sh', script);
      expect(s.run('bash t.sh unit')).toMatchObject({ stdout: 'keep\n', stderr: '' });
      expect(s.run('bash t.sh nosuch')).toMatchObject({ stdout: 'write\n', stderr: '' });
      expect(s.run('bash t.sh a.txt')).toMatchObject({ stdout: 'write\n', stderr: '' });
    });
  });

  describe('$EUID and $UID', () => {
    it('are always set: 1000 for the learner, 0 under sudo', () => {
      const s = box();
      expect(out(s, 'echo "[$EUID] [$UID]"')).toBe('[1000] [1000]\n');
      expect(out(s, `sudo bash -c 'echo "[$EUID] [$UID]"'`)).toBe('[0] [0]\n');
      expect(out(s, `sudo -u studyapp bash -c 'echo $EUID'`)).toBe(`${s.accounts.user('studyapp').uid}\n`);
      expect(out(sh(), 'echo $EUID')).toBe('1000\n');
    });

    it('the usual root checks work under set -u, with and without sudo', () => {
      const s = box();
      for (const test of ['[ "$EUID" -ne 0 ]', '[[ $EUID -ne 0 ]]', '[ "$UID" != "0" ]', '(( EUID != 0 ))', '[ "${EUID:-$(id -u)}" -ne 0 ]']) {
        s.fs.write('check.sh', `set -euo pipefail\nif ${test}; then echo "not root"; exit 1; fi\necho root\n`);
        expect([test, s.run('bash check.sh')]).toEqual([test, expect.objectContaining({ status: 1, stdout: 'not root\n', stderr: '' })]);
        expect([test, s.run('sudo bash check.sh')]).toEqual([test, expect.objectContaining({ status: 0, stdout: 'root\n', stderr: '' })]);
      }
    });

    it('can not be assigned', () => {
      expect(box().run('EUID=0')).toMatchObject({ status: 1, stderr: 'bash: EUID: readonly variable\n' });
    });
  });

  describe('brace expansion', () => {
    it('lists, empty parts, ranges; nothing inside quotes, and {} stays', () => {
      const s = box();
      expect(out(s, 'echo a/{b,c} x{,.bak} {1..3} {c..a} {a,{b,c}}d')).toBe('a/b a/c x x.bak 1 2 3 c b a ad bd cd\n');
      expect(out(s, `echo {} {a} "{a,b}" '{c,d}' \\{e,f\\} \${HOME}{/x,/y}`)).toBe('{} {a} {a,b} {c,d} {e,f} /home/learner/x /home/learner/y\n');
      expect(out(s, 'for n in web-{1,2}; do echo $n; done; list=(p{1,2}); echo ${#list[@]}')).toBe('web-1\nweb-2\n2\n');
    });

    it('mkdir -p "$DIR"/{bin,public} makes two folders', () => {
      const s = box();
      expect(s.run('DIR=site; mkdir -p "$DIR"/{bin,public} logs').status).toBe(0);
      expect(out(s, 'ls site')).toBe('bin  public\n');
    });
  });

  describe('$(< file), cmp, diff, <( )', () => {
    it('$(< file) is the text of the file', () => {
      const s = box();
      expect(out(s, 'x=$(< a.txt); echo "[$x]"; f=b.txt; echo "$(< "$f")" | wc -l')).toBe('[one\ntwo\nthree]\n4\n');
      expect(s.run('x=$(< nosuch.txt); echo "[$x]"')).toMatchObject({ stdout: '[]\n', stderr: 'bash: nosuch.txt: No such file or directory\n' });
    });

    it('cmp: 0 for the same, 1 for different, 2 for trouble', () => {
      const s = box({ 'same.txt': 'one\ntwo\nthree\n', 'short.txt': 'one\ntwo\n', 'empty.txt': '' });
      expect(s.run('cmp a.txt same.txt')).toMatchObject({ status: 0, stdout: '', stderr: '' });
      expect(s.run('cmp a.txt b.txt')).toMatchObject({ status: 1, stdout: 'a.txt b.txt differ: byte 5, line 2\n' });
      expect(s.run('cmp -s a.txt b.txt')).toMatchObject({ status: 1, stdout: '', stderr: '' });
      expect(s.run('cmp a.txt short.txt')).toMatchObject({ status: 1, stderr: 'cmp: EOF on short.txt after byte 8, line 2\n' });
      expect(s.run('cmp empty.txt a.txt')).toMatchObject({ status: 1, stderr: 'cmp: EOF on empty.txt which is empty\n' });
      expect(s.run('cmp a.txt nosuch.txt')).toMatchObject({ status: 2, stderr: 'cmp: nosuch.txt: No such file or directory\n' });
      expect(s.run('cmp -s a.txt nosuch.txt')).toMatchObject({ status: 2, stderr: '' });
      expect(s.run('cat a.txt | cmp -s - same.txt').status).toBe(0);
      expect(s.run('cmp')).toMatchObject({ status: 2, stderr: "cmp: missing operand after 'cmp'\ncmp: Try 'cmp --help' for more information.\n" });
      expect(out(s, 'if ! cmp -s a.txt b.txt; then echo differs; fi')).toBe('differs\n');
    });

    it('diff: the plain format', () => {
      const s = box({ 'empty.txt': '', 'noend.txt': 'one\ntwo\nthree', 'l1': '1\n2\n3\n4\n5\n6\n', 'l3': '1\n2\n3\n4\n6\n' });
      expect(s.run('diff a.txt b.txt')).toMatchObject({ status: 1, stdout: '2c2\n< two\n---\n> 2\n3a4\n> four\n' });
      expect(s.run('diff a.txt a.txt')).toMatchObject({ status: 0, stdout: '' });
      expect(out(s, 'diff l1 l3')).toBe('5d4\n< 5\n');
      expect(out(s, 'diff l3 l1')).toBe('4a5\n> 5\n');
      expect(out(s, 'diff empty.txt a.txt')).toBe('0a1,3\n> one\n> two\n> three\n');
      expect(out(s, 'diff a.txt empty.txt')).toBe('1,3d0\n< one\n< two\n< three\n');
      expect(out(s, 'diff noend.txt a.txt')).toBe('3c3\n< three\n\\ No newline at end of file\n---\n> three\n');
      expect(out(s, 'cat a.txt | diff - b.txt | head -n 1')).toBe('2c2\n');
    });

    it('diff -q, -s, -u, and what it can not do', () => {
      const s = box({ 'empty.txt': '', 'l1': '1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\n12\n', 'l2': '1\n2\nx\n4\n5\n6\n7\n8\n9\n10\ny\n12\n' });
      expect(s.run('diff -q a.txt b.txt')).toMatchObject({ status: 1, stdout: 'Files a.txt and b.txt differ\n' });
      expect(s.run('diff -s a.txt a.txt')).toMatchObject({ status: 0, stdout: 'Files a.txt and a.txt are identical\n' });
      const unified = (cmd) => out(s, cmd).replace(/\t[^\n]*/g, '');
      expect(unified('diff -u a.txt b.txt')).toBe('--- a.txt\n+++ b.txt\n@@ -1,3 +1,4 @@\n one\n-two\n+2\n three\n+four\n');
      expect(unified('diff -u l1 l2')).toBe('--- l1\n+++ l2\n@@ -1,6 +1,6 @@\n 1\n 2\n-3\n+x\n 4\n 5\n 6\n@@ -8,5 +8,5 @@\n 8\n 9\n 10\n-11\n+y\n 12\n');
      expect(unified('diff -u empty.txt a.txt')).toBe('--- empty.txt\n+++ a.txt\n@@ -0,0 +1,3 @@\n+one\n+two\n+three\n');
      expect(unified('diff -u a.txt empty.txt')).toBe('--- a.txt\n+++ empty.txt\n@@ -1,3 +0,0 @@\n-one\n-two\n-three\n');
      expect(s.run('diff a.txt nosuch.txt')).toMatchObject({ status: 2, stderr: 'diff: nosuch.txt: No such file or directory\n' });
      expect(s.run('diff a.txt')).toMatchObject({ status: 2, stderr: "diff: missing operand after 'a.txt'\ndiff: Try 'diff --help' for more information.\n" });
      expect(s.run('diff -r /opt /etc').stderr).toContain('(practice shell)');
      expect(out(s, 'if ! diff -q a.txt b.txt > /dev/null 2>&1; then echo differs; fi')).toBe('differs\n');
    });

    it('<( ) says that the practice shell does not have it', () => {
      const s = box();
      expect(s.run('diff -q <(cat a.txt) b.txt')).toMatchObject({ status: 2 });
      expect(s.run('diff -q <(cat a.txt) b.txt').stderr).toContain('(practice shell) <( ... ) is not available here');
      // ... and a redirect from a file, or a comparison in (( )), is still what it was
      expect(out(s, 'wc -l < a.txt; (( 1 <(2) )) && echo less')).toBe('3\nless\n');
    });
  });

  describe('a closed folder', () => {
    it('test -e, -f, -d and -s do not see through it', () => {
      const s = box();
      expect(out(s, 'for t in -e -f -s -r; do test $t /opt/locked/key; echo $?; done; [[ -f /opt/locked/key ]]; echo $?; [ -d /opt/locked ]; echo $?')).toBe('1\n1\n1\n1\n1\n0\n');
      expect(out(s, 'sudo test -f /opt/locked/key; echo $?')).toBe('0\n');
    });

    it('find -maxdepth does not open what it will not list', () => {
      const s = box();
      expect(s.run('find /opt/locked -maxdepth 0')).toMatchObject({ status: 0, stdout: '/opt/locked\n', stderr: '' });
      expect(s.run('find /opt -maxdepth 1 -name locked')).toMatchObject({ status: 0, stdout: '/opt/locked\n', stderr: '' });
      expect(s.run('find /opt/locked -maxdepth 1')).toMatchObject({ status: 1, stdout: '/opt/locked\n', stderr: "find: '/opt/locked': Permission denied\n" });
    });

    it('cp -r leaves out what the one copying may not read, and says so', () => {
      const s = box();
      expect(s.run('cp /opt/app/secret.env stolen')).toMatchObject({ status: 1, stderr: "cp: cannot open '/opt/app/secret.env' for reading: Permission denied\n" });
      expect(s.run('cp -r /opt/app copy')).toMatchObject({ status: 1, stderr: "cp: cannot open '/opt/app/secret.env' for reading: Permission denied\n" });
      expect(out(s, 'ls copy copy/bin')).toBe('copy:\nbin  open.conf\n\ncopy/bin:\nstart.sh\n');
      expect(s.run('cp -r /opt copy2')).toMatchObject({ status: 1 });
      expect(s.run('cp -r /opt copy3').stderr).toContain("cp: cannot access '/opt/locked': Permission denied\n");
      expect(s.fs.exists('/home/learner/copy2/locked')).toBe(false);
      // root reads everything
      expect(s.run('sudo cp -r /opt/app /tmp/all')).toMatchObject({ status: 0, stderr: '' });
      expect(s.fs.exists('/tmp/all/secret.env')).toBe(true);
    });

    it('tar leaves it out too, and ends with 2', () => {
      const s = box();
      expect(s.run('tar -czf app.tgz /opt/app')).toMatchObject({ status: 2, stderr: 'tar: opt/app/secret.env: Cannot open: Permission denied\ntar: Exiting with failure status due to previous errors\n' });
      expect(out(s, 'tar -tzf app.tgz')).toBe('opt/app/\nopt/app/bin/\nopt/app/bin/start.sh\nopt/app/open.conf\n');
      expect(s.run('sudo tar -czf /tmp/all.tgz /opt/app')).toMatchObject({ status: 0, stderr: '' });
    });
  });

  describe('find', () => {
    it('-exec without its \\; or {} + is refused, and nothing runs', () => {
      const s = box();
      for (const cmd of ['find a.txt -exec chmod 600 {}', 'find a.txt -exec chmod 600 {} ;', 'find a.txt -exec chmod 600', 'find a.txt -exec', 'find a.txt -exec echo {} a +']) {
        expect([cmd, s.run(cmd)]).toEqual([cmd, expect.objectContaining({ status: 1, stdout: '', stderr: "find: missing argument to `-exec'\n" })]);
      }
      expect(mode(s, 'a.txt')).toBe('644');
      expect(out(s, 'find a.txt -exec echo got {} \\;')).toBe('got a.txt\n');
      expect(out(s, 'find a.txt b.txt -exec echo got {} +')).toBe('got a.txt b.txt\n');
    });

    it('with \\; a {} inside a word is replaced too', () => {
      const s = box();
      expect(out(s, 'find a.txt -exec echo "x{}y" \\;')).toBe('xa.txty\n');
      expect(s.run('find . -name "?.txt" -exec cp {} {}.bak \\;').status).toBe(0);
      expect(out(s, 'ls')).toBe('a.txt  a.txt.bak  b.txt  b.txt.bak\n');
    });

    it('-exec starts programs, not shell functions or builtins', () => {
      const s = box();
      expect(s.run('f() { echo F "$@"; }; find a.txt -exec f {} \\;')).toMatchObject({ status: 0, stdout: '', stderr: "find: 'f': No such file or directory\n" });
      expect(s.run('find /opt/app -maxdepth 0 -exec cd {} \\;').stderr).toBe("find: 'cd': No such file or directory\n");
    });

    it('-type knows its letters', () => {
      const s = box();
      expect(s.run('find . -type x')).toMatchObject({ status: 1, stdout: '', stderr: 'find: Unknown argument to -type: x\n' });
      expect(s.run('find . -type l')).toMatchObject({ status: 0, stdout: '' });
    });

    it('-user and -group take a number as well as a name', () => {
      const s = box();
      expect(out(s, 'sudo find /opt/app -maxdepth 1 -user 0')).toBe(out(s, 'sudo find /opt/app -maxdepth 1 -user root'));
      expect(out(s, 'sudo find /opt/app -maxdepth 1 -user 0')).toContain('/opt/app/open.conf\n');
      expect(out(s, 'find . -user 1000')).toBe('.\n./a.txt\n./b.txt\n');
      expect(out(s, 'find . -group 1000 -name a.txt')).toBe('./a.txt\n');
      expect(s.run('find . -user 4242')).toMatchObject({ status: 0, stdout: '', stderr: '' });
      expect(s.run('find . -user nobodyhere').status).toBe(1);
    });

    it('what it does not have says so in its own words; -a is plain "and"', () => {
      const s = box();
      expect(s.run("find . -name '*.txt' -o -name '*.sh'")).toMatchObject({ status: 1, stdout: '' });
      for (const extra of ['-o -name x', '-prune', "-printf '%p'", '-ls', '-quit']) expect(s.run(`find . ${extra}`).stderr).toContain('find: (practice shell)');
      expect(s.run('find . -nonsense').stderr).toBe("find: unknown predicate `-nonsense'\n");
      expect(out(s, 'find . -name a.txt -a -type f')).toBe('./a.txt\n');
    });
  });

  describe('xargs', () => {
    it('starts programs, not shell functions or builtins', () => {
      const s = box();
      expect(s.run('f() { echo F "$@"; }; echo a | xargs f')).toMatchObject({ status: 127, stdout: '', stderr: 'xargs: f: No such file or directory\n' });
      expect(s.run('echo /opt | xargs cd')).toMatchObject({ status: 127, stderr: 'xargs: cd: No such file or directory\n' });
      expect(out(s, 'echo a b | xargs echo got')).toBe('got a b\n');
    });

    it('-I reads quotes the way xargs always does', () => {
      const s = box();
      expect(s.run(`printf "it's\\n" | xargs -I{} echo '[{}]'`)).toMatchObject({ status: 1, stdout: '' });
      expect(s.run(`printf "it's\\n" | xargs -I{} echo '[{}]'`).stderr).toContain('xargs: unmatched single quote');
      expect(out(s, `printf '"a  b"\\nc\\n' | xargs -I{} echo '[{}]'`)).toBe('[a  b]\n[c]\n');
    });

    it('-d cuts at one character and nowhere else', () => {
      const s = box();
      expect(out(s, `printf 'rotate logs.sh\\nstart.sh\\n' | xargs -d '\\n' -n 1 echo got`)).toBe('got rotate logs.sh\ngot start.sh\n');
      expect(out(s, "printf 'a,b c,' | xargs -d , -n 1 echo got")).toBe('got a\ngot b c\n');
      expect(out(s, 'echo a | xargs -P 2 echo got')).toBe('got a\n');
    });

    it('options it does not have say so in its own words', () => {
      const s = box();
      expect(s.run('echo a | xargs -L 1 echo')).toMatchObject({ status: 1, stdout: '' });
      expect(s.run('echo a | xargs -L 1 echo').stderr).toContain('xargs: (practice shell) -L is not available here');
      expect(s.run('echo a | xargs -a names.txt echo').stderr).toContain('(practice shell)');
      expect(s.run('echo a | xargs -Z echo').stderr).toBe("xargs: invalid option -- 'Z'\nTry 'xargs --help' for more information.\n");
      expect(out(s, 'xargs --help')).toContain('(practice shell) Options here');
    });
  });

  describe('files', () => {
    it('cp: a new copy gets the mode less the umask, and no setuid bit', () => {
      const s = box({ '/opt/app/tool': { content: 'x', mode: 0o4755 } });
      s.run('cp /opt/app/open.conf mine.conf; sudo cp /opt/app/open.conf /tmp/roots.conf; cp /opt/app/tool tool');
      expect(s.fs.stat('mine.conf')).toMatchObject({ mode: '644', owner: 'learner', group: 'learner' });
      expect(s.fs.stat('/tmp/roots.conf')).toMatchObject({ mode: '644', owner: 'root', group: 'root' });
      expect(s.fs.stat('tool')).toMatchObject({ mode: '755', owner: 'learner' });
      // Copying onto a file that is there keeps that file's mode
      s.run('chmod 600 mine.conf; cp /opt/app/open.conf mine.conf');
      expect(mode(s, 'mine.conf')).toBe('600');
    });

    it('mkdir -m sets the mode of the new folder', () => {
      const s = box();
      expect(s.run('sudo mkdir -m 750 /var/log/app; mkdir -m u=rwx,g=,o= private; mkdir -p -m 700 deep/er').status).toBe(0);
      expect(mode(s, '/var/log/app')).toBe('750');
      expect(mode(s, 'private')).toBe('700');
      expect([mode(s, 'deep'), mode(s, 'deep/er')]).toEqual(['755', '700']);
      expect(s.run('mkdir -m rubbish x')).toMatchObject({ status: 2, stderr: "mkdir: invalid mode 'rubbish'\n" });
    });

    it('chgrp changes the group only, like chown :group', () => {
      const s = box();
      expect(s.run('sudo chgrp studyapp /opt/app/secret.env').status).toBe(0);
      expect(s.fs.stat('/opt/app/secret.env')).toMatchObject({ owner: 'root', group: 'studyapp' });
      expect(s.run('sudo chgrp -R ops /opt/app').status).toBe(0);
      expect(s.fs.stat('/opt/app/bin/start.sh').group).toBe('ops');
      expect(s.run('chgrp ops a.txt')).toMatchObject({ status: 1, stderr: "chgrp: changing group of 'a.txt': Operation not permitted\n" });
      expect(s.run('chgrp wheel a.txt').status).toBe(0);
      expect(s.run('sudo chgrp nogroup a.txt')).toMatchObject({ status: 1, stderr: "chgrp: invalid group: 'nogroup'\n" });
      expect(s.run('chgrp')).toMatchObject({ status: 1, stderr: "chgrp: missing operand\nTry 'chgrp --help' for more information.\n" });
      // chown names what it was asked to change
      expect(s.run('chown :root a.txt').stderr).toBe("chown: changing group of 'a.txt': Operation not permitted\n");
      expect(s.run('chown root a.txt').stderr).toBe("chown: changing ownership of 'a.txt': Operation not permitted\n");
    });

    it('ls -R goes into the folders', () => {
      const s = box();
      expect(out(s, 'sudo ls -R /opt/app')).toBe('/opt/app:\nbin  open.conf  secret.env\n\n/opt/app/bin:\nstart.sh\n');
      expect(out(s, 'sudo ls -lR /opt/app | grep -c "^-"')).toBe('3\n');
      expect(s.run('ls -R /opt')).toMatchObject({ status: 2, stderr: "ls: cannot open directory '/opt/locked': Permission denied\n" });
    });

    it('sed: s///2 is the second match, s///2g the second and the rest', () => {
      const s = box();
      expect(out(s, 'echo tatbtc | sed "s/t/T/2"; echo tttt | sed "s/t/T/2g"; echo tttt | sed "s/t/T/3"; echo one | sed "s/t/T/2"')).toBe('taTbtc\ntTTT\nttTt\none\n');
      expect(s.run('echo x | sed "s/x/y/e"').stderr).toContain('sed: (practice shell) the e flag');
    });

    it('sed -i as yourself on a file of root\'s, in your own folder: the new file is yours', () => {
      const s = box();
      s.run('sudo touch theirs.conf; echo PORT=1 | sudo tee theirs.conf > /dev/null');
      expect(s.fs.stat('theirs.conf').owner).toBe('root');
      expect(s.run("sed -i 's/1/2/' theirs.conf").status).toBe(0);
      expect(s.fs.stat('theirs.conf')).toMatchObject({ owner: 'learner', group: 'learner' });
      // root hands the file back to its owner
      s.run("sudo sed -i 's/2/3/' a.txt");
      expect(s.fs.stat('a.txt').owner).toBe('learner');
    });
  });

  describe('sudo and curl', () => {
    it('sudo ./script without x, or missing: "command not found", exit status 1', () => {
      const s = box({ 'setup.sh': { content: 'echo ran\n', mode: 0o644 } });
      expect(s.run('./setup.sh')).toMatchObject({ status: 126, stderr: 'bash: ./setup.sh: Permission denied\n' });
      expect(s.run('sudo ./setup.sh')).toMatchObject({ status: 1, stderr: 'sudo: ./setup.sh: command not found\n' });
      expect(s.run('sudo ./nosuch.sh')).toMatchObject({ status: 1, stderr: 'sudo: ./nosuch.sh: command not found\n' });
      expect(s.run('sudo /opt/app')).toMatchObject({ status: 1, stderr: 'sudo: /opt/app: command not found\n' });
      s.run('chmod +x setup.sh');
      expect(out(s, 'sudo ./setup.sh')).toBe('ran\n');
      expect(out(s, 'sudo bash setup.sh')).toBe('ran\n');
    });

    it('curl: a page the server does not have is 404; a local port nobody listens on is refused', () => {
      const s = server({ web: { 'http://localhost:8080': { body: 'home\n' }, 'https://example.com/health': { body: 'ok\n' } } });
      expect(s.run('curl -s http://localhost:8080/nope')).toMatchObject({ status: 0, stdout: 'Not Found\n' });
      expect(s.run('curl -sf http://localhost:8080/nope').status).toBe(22);
      expect(out(s, "curl -s -o /dev/null -w '%{http_code}' https://example.com/other")).toBe('404');
      expect(s.run('curl http://localhost:9090/')).toMatchObject({ status: 7, stderr: "curl: (7) Failed to connect to localhost port 9090 after 0 ms: Couldn't connect to server\n" });
      expect(s.run('curl http://127.0.0.1/')).toMatchObject({ status: 7, stderr: "curl: (7) Failed to connect to 127.0.0.1 port 80 after 0 ms: Couldn't connect to server\n" });
      expect(s.run('curl https://nowhere.example:8443/x')).toMatchObject({ status: 6, stderr: 'curl: (6) Could not resolve host: nowhere.example\n' });
    });
  });

  describe('systemd: ExecStart=/bin/bash script', () => {
    const unit = (execStart) => `[Service]\nUser=studyapp\nExecStart=${execStart}\n`;
    const started = [];
    const services = { 'app.service': { start: () => { started.push('app'); } } };
    const host = (execStart, scriptMode) => server({
      system: { users: [{ name: 'studyapp', system: true }], services },
      files: {
        '/etc/systemd/system/app.service': unit(execStart),
        '/opt/app/start.sh': { content: 'echo hi\n', mode: scriptMode, group: 'studyapp' },
      },
    });

    it('Bash only has to read the script: 640 with the group is enough', () => {
      const s = host('/bin/bash /opt/app/start.sh', 0o640);
      s.run('sudo systemctl start app');
      expect(s.systemd.unit('app')).toMatchObject({ active: 'active', result: null });
      // ... where running the file itself takes x
      const direct = host('/opt/app/start.sh', 0o640);
      direct.run('sudo systemctl start app');
      expect(direct.systemd.unit('app')).toMatchObject({ active: 'failed', result: '203/EXEC' });
    });

    it('a script the account may not read, or that is not there: Bash says so, 126 and 127', () => {
      const s = host('/usr/bin/bash /opt/app/start.sh', 0o600);
      s.run('sudo systemctl start app');
      expect(s.systemd.unit('app')).toMatchObject({ active: 'failed', result: '126/n/a' });
      expect(out(s, 'systemctl status app')).toContain('bash[1287]: /usr/bin/bash: /opt/app/start.sh: Permission denied\n');
      const gone = host('/bin/bash /opt/app/nosuch.sh', 0o640);
      gone.run('sudo systemctl start app');
      expect(gone.systemd.unit('app')).toMatchObject({ active: 'failed', result: '127/n/a' });
      // A program that is nowhere stays what it was: 203/EXEC
      const nowhere = host('/bin/nosuchprogram /opt/app/start.sh', 0o640);
      nowhere.run('sudo systemctl start app');
      expect(nowhere.systemd.unit('app')).toMatchObject({ active: 'failed', result: '203/EXEC' });
    });
  });

  describe('arrow-up in the terminal', () => {
    it('a command of several lines comes back as one line', () => {
      expect(recallEntry('ls -l')).toEqual({ line: 'ls -l', rest: '' });
      expect(recallEntry('for f in a b; do\necho $f\ndone')).toEqual({ line: 'for f in a b; do echo $f; done', rest: '' });
      expect(recallEntry('if true; then\necho yes\nelse\necho no\nfi')).toEqual({ line: 'if true; then echo yes; else echo no; fi', rest: '' });
    });

    it('a here-document keeps its lines: the first to edit, the rest sent with it', () => {
      const entry = 'sudo tee /etc/app.conf > /dev/null <<EOF\n[Unit]\nDescription=Study Cards app\nEOF';
      const { line, rest } = recallEntry(entry);
      expect(line).toBe('sudo tee /etc/app.conf > /dev/null <<EOF');
      expect(rest).toBe('[Unit]\nDescription=Study Cards app\nEOF');
      // Sent again as the terminal sends it, it is the same command, and it runs
      const again = `${line}\n${rest}`;
      expect(isIncomplete(again)).toBe(false);
      const s = box();
      expect(s.run(again)).toMatchObject({ status: 0, stderr: '' });
      expect(s.fs.read('/etc/app.conf')).toBe('[Unit]\nDescription=Study Cards app\n');
      // With the first line edited (the -a taken out, another file), the rest still belongs to it
      expect(s.run(`${line.replace('app.conf', 'other.conf')}\n${rest}`).status).toBe(0);
      expect(s.fs.read('/etc/other.conf')).toBe('[Unit]\nDescription=Study Cards app\n');
      // The Run button stores a whole block as one entry: nothing of it is joined with ";"
      expect(recallEntry("APP=studyapp\ncat <<'EOF'\n$APP; then\nEOF\necho done")).toEqual({ line: 'APP=studyapp', rest: "cat <<'EOF'\n$APP; then\nEOF\necho done" });
    });
  });
});

// trap, kill and mktemp: every expected output here was first measured with
// Bash 5.2.21 and GNU coreutils 9.4 (mktemp), on Linux
describe('trap, signals and mktemp (Bash 8)', () => {
  const s = () => sh({ now: '2026-11-30T15:00:00Z' });

  it('the EXIT trap runs after the last line, exit, a set -e stop, and keeps the exit status', () => {
    const shell = s();
    expect(shell.run('bash -c \'set -e; trap "echo trap sees \\$?" EXIT; echo a; false; echo never\'; echo "status=$?"').stdout).toBe('a\ntrap sees 1\nstatus=1\n');
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; exit 3\'; echo "status=$?"').stdout).toBe('cleanup\nstatus=3\n');
    expect(shell.run('bash -c \'trap "echo cleanup; exit 0" EXIT; exit 3\'; echo "status=$?"').stdout).toBe('cleanup\nstatus=0\n');
    expect(shell.run('bash -c \'trap "rc=\\$?; echo rc=\\$rc" EXIT; ( exit 7 )\'; echo "status=$?"').stdout).toBe('rc=7\nstatus=7\n');
    expect(shell.run('bash -c \'trap "echo one" EXIT; trap "echo two" EXIT\'').stdout).toBe('two\n');
    expect(shell.run('bash -c \'cleanup() { echo cleaning; }; trap cleanup EXIT; echo body\'').stdout).toBe('body\ncleaning\n');
  });

  it('set -e is on inside the trap: a failing command there sets the exit status', () => {
    expect(s().run('bash -c \'set -e; trap "echo t1; false; echo t2" EXIT; echo body\'; echo "status=$?"').stdout).toBe('body\nt1\nstatus=1\n');
  });

  it('a subshell starts without its parent\'s traps and runs its own', () => {
    expect(s().run('bash -c \'trap "echo outer" EXIT; ( echo in sub ); echo back\'').stdout).toBe('in sub\nback\nouter\n');
    expect(s().run('bash -c \'( trap "echo sub exit" EXIT; echo in sub ); echo back\'').stdout).toBe('in sub\nsub exit\nback\n');
  });

  it('INT and TERM: trapped, they run the trap; untrapped, the EXIT trap runs and the code is 128 + n; KILL skips it', () => {
    const shell = s();
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; trap "echo got INT; exit 130" INT; kill -INT $$; echo after\'; echo "status=$?"').stdout).toBe('got INT\ncleanup\nstatus=130\n');
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; kill -INT $$; echo after\'; echo "status=$?"').stdout).toBe('cleanup\nstatus=130\n');
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; kill -TERM $$; echo after\'; echo "status=$?"').stdout).toBe('cleanup\nstatus=143\n');
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; kill $$; echo after\'; echo "status=$?"').stdout).toBe('cleanup\nstatus=143\n');
    expect(shell.run('bash -c \'trap "echo cleanup" EXIT; kill -9 $$; echo after\'; echo "status=$?"').stdout).toBe('status=137\n');
    expect(shell.run('bash -c \'trap "echo caught" INT; kill -INT $$; echo carried on\'; echo "status=$?"').stdout).toBe('caught\ncarried on\nstatus=0\n');
    expect(shell.run('bash -c \'trap "" TERM; kill -TERM $$; echo still here\'').stdout).toBe('still here\n');
  });

  it('trap -p, trap -, invalid names, and kill\'s messages', () => {
    const r = s().run('bash -c \'tmp=/tmp/nothing; trap "echo hi" INT TERM HUP; trap "rm -f \\"\\$tmp\\"; echo done" EXIT; trap; echo ---; trap -p INT; trap "" QUIT; trap -p QUIT; trap - INT; trap -p INT; echo "rc=$?"; trap x FOO; echo "rc=$?"; kill -INT 999999; echo "rc=$?"\'');
    expect(r.stdout).toBe("trap -- 'rm -f \"$tmp\"; echo done' EXIT\ntrap -- 'echo hi' SIGHUP\ntrap -- 'echo hi' SIGINT\ntrap -- 'echo hi' SIGTERM\n---\ntrap -- 'echo hi' SIGINT\ntrap -- '' SIGQUIT\nrc=0\nrc=1\nrc=1\ndone\n");
    expect(r.stderr).toBe('bash: trap: FOO: invalid signal specification\nbash: kill: (999999) - No such process\n');
    expect(s().run('kill').stderr).toBe('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n');
    expect(s().run('kill -l 130').stdout).toBe('INT\n');
    expect(s().run('trap "echo x" ERR').stderr).toContain('(practice shell)');
  });

  it('the terminal itself is not ended by INT or TERM, and each script has its own $$', () => {
    const shell = s();
    expect(shell.run('kill -TERM $$; kill -INT $$; echo still here; echo $$').stdout).toBe('still here\n4242\n');
    const pids = shell.run('bash -c \'echo $$\'; bash -c \'echo $$\'').stdout.trim().split('\n');
    expect(pids[0]).not.toBe('4242');
    expect(pids[0]).not.toBe(pids[1]);
  });

  it('a check can press Ctrl+C as a command starts: the command ends with 130 and the script gets INT, also inside $( )', () => {
    const shell = sh({ files: { 'job.sh': { content: 'trap \'echo "Interrupted" >&2; exit 130\' INT\ntrap \'echo cleanup\' EXIT\nx=$(sleep 5; echo done)\necho "never: $x"\n', mode: 0o755 } } });
    shell.interrupt = { signal: 'INT', when: (words) => words[0] === 'sleep' };
    const r = shell.run('./job.sh');
    expect([r.stdout, r.stderr, r.status]).toEqual(['cleanup\n', 'Interrupted\n', 130]);
    expect(shell.interrupt).toBe(null);
  });

  it('$( ) runs with set -e off (Bash 5.2 without inherit_errexit)', () => {
    expect(s().run('bash -c \'set -e; x=$(false; echo hi); echo "[$x]"\'; echo "rc=$?"').stdout).toBe('[hi]\nrc=0\n');
  });

  it('mktemp: a new private file or folder, templates, and its errors', () => {
    const shell = s();
    const file = shell.run('mktemp').stdout.trim();
    expect(file).toMatch(/^\/tmp\/tmp\.[A-Za-z0-9]{10}$/);
    expect(shell.fs.stat(file).mode).toBe('600');
    const dir = shell.run('mktemp -d').stdout.trim();
    expect(shell.fs.stat(dir)).toMatchObject({ type: 'dir', mode: '700' });
    expect(shell.run('mktemp report.XXXXXX').stdout).toMatch(/^report\.[A-Za-z0-9]{6}\n$/);
    expect(shell.run('mktemp').stdout.trim()).not.toBe(file);
    const r = shell.run('mktemp foo');
    expect([r.stderr, r.status]).toEqual(["mktemp: too few X's in template 'foo'\n", 1]);
    expect(shell.run('export TMPDIR=/home/learner; mktemp').stdout).toMatch(/^\/home\/learner\/tmp\./);
    expect(shell.run('mktemp -p /nope x.XXX').stderr).toBe("mktemp: failed to create file via template '/nope/x.XXX': No such file or directory\n");
  });
});

describe('pretend AWS: CloudWatch Logs and metrics (Bash 8)', () => {
  const LOGS = {
    '/app/web': { created: '2026-11-02T10:00:00Z', streams: {
      'web-1': [['2026-11-30T13:50:00Z', 'INFO GET / 200'], ['2026-11-30T14:12:03.120Z', 'ERROR database timeout'], ['2026-11-30T14:40:00Z', 'INFO retrying after a database error']],
      'web-2': [['2026-11-30T14:20:00Z', 'ERROR database timeout'], ['2026-11-30T14:55:00Z', 'ERROR "card not found" id=42']],
    } },
    '/aws/lambda/fn': { streams: { s: [['2026-11-30T14:30:00Z', '{"level":"ERROR","msg":"refused","code":554}'], ['2026-11-30T14:31:00Z', '{"level":"WARN","msg":"ERROR 421, retrying","code":421}'], ['2026-11-30T14:32:00Z', 'START RequestId: x Version: $LATEST']] } },
  };
  const s = () => sh({ now: '2026-11-30T15:00:00Z', aws: { logs: structuredClone(LOGS) } });

  it('describe-log-groups and describe-log-streams', () => {
    const shell = s();
    expect(out(shell, 'aws logs describe-log-groups --query "logGroups[].logGroupName" --output text')).toBe('/app/web\t/aws/lambda/fn\n'.replace('/app/web\t/aws/lambda/fn', '/app/web\t/aws/lambda/fn'.split('\t').sort().join('\t')));
    const g = JSON.parse(out(shell, 'aws logs describe-log-groups --log-group-name-prefix /app')).logGroups[0];
    expect(g).toMatchObject({ logGroupName: '/app/web', creationTime: Date.parse('2026-11-02T10:00:00Z'), metricFilterCount: 0, arn: 'arn:aws:logs:us-east-1:123456789012:log-group:/app/web:*', logGroupArn: 'arn:aws:logs:us-east-1:123456789012:log-group:/app/web' });
    expect(g.retentionInDays).toBeUndefined();
    expect(out(shell, 'aws logs describe-log-streams --log-group-name /app/web --order-by LastEventTime --descending --query "logStreams[].logStreamName" --output text')).toBe('web-2\tweb-1\n');
    expect(out(shell, 'aws logs describe-log-streams --log-group-name /app/web --query "logStreams[].logStreamName" --output text')).toBe('web-1\tweb-2\n');
  });

  it('tail: ten minutes by default, the three formats, --since', () => {
    const shell = s();
    expect(out(shell, 'aws logs tail /app/web')).toBe('2026-11-30T14:55:00.000000+00:00 web-2 ERROR "card not found" id=42\n');
    expect(out(shell, 'aws logs tail /app/web --since 1h --format short --filter-pattern ERROR')).toBe('2026-11-30T14:12:03 ERROR database timeout\n2026-11-30T14:20:00 ERROR database timeout\n2026-11-30T14:55:00 ERROR "card not found" id=42\n');
    expect(out(shell, 'aws logs tail /app/web --since 2026-11-30T14:12:00Z')).toContain('2026-11-30T14:12:03.120000+00:00 web-1 ERROR database timeout\n');
    expect(out(shell, `aws logs tail /aws/lambda/fn --since 1h --format json --filter-pattern '{ $.code = 554 }'`)).toBe('2026-11-30T14:30:00+00:00 s \n{\n    "level": "ERROR",\n    "msg": "refused",\n    "code": 554\n}\n');
    const r = shell.run('aws logs tail /app/web --since 5h30m');
    expect([r.status, r.stderr]).toEqual([252, expect.stringContaining('(practice shell)')]);
  });

  it('filter patterns: case sensitive terms, ?, -, phrases, regex and JSON', () => {
    const shell = s();
    const msgs = (pattern, group = '/app/web') => out(shell, `aws logs filter-log-events --log-group-name ${group} --filter-pattern '${pattern}' --query "events[].[message]" --output text`).trim().split('\n').filter(Boolean);
    expect(msgs('ERROR')).toHaveLength(3);
    expect(msgs('error')).toEqual(['INFO retrying after a database error']);
    expect(msgs('ERROR database')).toEqual(['ERROR database timeout', 'ERROR database timeout']);
    expect(msgs('ERROR -database')).toEqual(['ERROR "card not found" id=42']);
    expect(msgs('?INFO ?card')).toHaveLength(3);
    expect(msgs('?INFO ?card GET')).toEqual(['INFO GET / 200']);
    expect(msgs('"card not found"')).toEqual(['ERROR "card not found" id=42']);
    expect(msgs('%time.ut%')).toHaveLength(2);
    expect(msgs('" "')).toHaveLength(5);
    expect(msgs('ERROR', '/aws/lambda/fn')).toHaveLength(2);
    expect(msgs('{ $.level = "ERROR" }', '/aws/lambda/fn')).toHaveLength(1);
    expect(msgs('{ $.code >= 400 && $.level != "ERROR" }', '/aws/lambda/fn')).toEqual(['{"level":"WARN","msg":"ERROR 421, retrying","code":421}']);
    expect(msgs('{ $.msg = "ref*" || $.code = 421 }', '/aws/lambda/fn')).toHaveLength(2);
    expect(msgs('{ $.missing NOT EXISTS }', '/aws/lambda/fn')).toHaveLength(2);
    expect(shell.run(`aws logs filter-log-events --log-group-name /app/web --filter-pattern '[ip, user]'`).status).toBe(252);
  });

  it('filter-log-events: milliseconds only, pages with NextToken, errors from the service', () => {
    const shell = s();
    const r = shell.run('aws logs filter-log-events --log-group-name /app/web --start-time 2026-11-30');
    expect([r.status, r.stderr]).toEqual([252, expect.stringContaining('milliseconds')]);
    expect(out(shell, `aws logs filter-log-events --log-group-name /app/web --start-time ${Date.parse('2026-11-30T14:15:00Z')} --end-time ${Date.parse('2026-11-30T14:50:00Z')} --query "events[].[message]" --output text`)).toBe('ERROR database timeout\nINFO retrying after a database error\n');
    const page = JSON.parse(out(shell, 'aws logs filter-log-events --log-group-name /app/web --max-items 2'));
    expect(page.events).toHaveLength(2);
    expect(atob(page.NextToken)).toBe('{"nextToken": null, "boto_truncate_amount": 2}');
    expect(JSON.parse(out(shell, `aws logs filter-log-events --log-group-name /app/web --starting-token ${page.NextToken}`)).events.map((e) => e.message)[0]).toBe('ERROR database timeout');
    const missing = shell.run('aws logs filter-log-events --log-group-name /nope');
    expect([missing.status, missing.stderr]).toEqual([254, '\naws: [ERROR]: An error occurred (ResourceNotFoundException) when calling the FilterLogEvents operation: The specified resource does not exist.\n']);
    expect(shell.run('aws logs filter-log-events --log-group-name /app/web --nope').status).toBe(252);
  });

  it('create, write, keep and delete a log group of your own', () => {
    const shell = s();
    expect(shell.run('aws logs create-log-group --log-group-name /me/practice && aws logs create-log-stream --log-group-name /me/practice --log-stream-name run-1').status).toBe(0);
    expect(shell.run('aws logs create-log-group --log-group-name /me/practice').stderr).toContain('(ResourceAlreadyExistsException)');
    expect(shell.run('aws logs create-log-group --log-group-name aws/mine').stderr).toContain('(InvalidParameterException)');
    const now = Date.parse('2026-11-30T15:00:00Z');
    const put = JSON.parse(out(shell, `aws logs put-log-events --log-group-name /me/practice --log-stream-name run-1 --log-events "timestamp=${now / 1000},message=seconds" "timestamp=${now},message=ERROR one"`));
    expect(put.rejectedLogEventsInfo).toEqual({ tooOldLogEventEndIndex: 1 });
    expect(shell.aws.eventsOf('/me/practice').map((e) => e.message)).toEqual(['ERROR one']);
    expect(shell.run(`aws logs put-log-events --log-group-name /me/practice --log-stream-name run-1 --log-events "timestamp=${now},message=b" "timestamp=${now - 5},message=a"`).status).toBe(254);
    expect(shell.run('aws logs put-retention-policy --log-group-name /me/practice --retention-in-days 10').status).toBe(254);
    shell.run('aws logs put-retention-policy --log-group-name /me/practice --retention-in-days 7');
    expect(shell.aws.logGroupOf('/me/practice').retention).toBe(7);
    expect(shell.run('aws logs delete-log-group --log-group-name /me/practice; aws logs delete-log-group --log-group-name /me/practice').status).toBe(254);
  });

  it('cloudwatch: put-metric-data, list-metrics, get-metric-statistics, alarms', () => {
    const shell = s();
    expect(shell.run('aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 4').status).toBe(0);
    shell.run('aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 3');
    expect(JSON.parse(out(shell, 'aws cloudwatch list-metrics --namespace StudyCards')).Metrics).toEqual([{ Namespace: 'StudyCards', MetricName: 'Errors', Dimensions: [{ Name: 'App', Value: 'studyapp' }] }]);
    const stats = JSON.parse(out(shell, 'aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistics Sum Maximum SampleCount --period 3600 --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z'));
    expect(stats).toEqual({ Label: 'Errors', Datapoints: [{ Timestamp: '2026-11-30T15:00:00+00:00', Sum: 7, Maximum: 4, SampleCount: 2, Unit: 'Count' }] });
    // Another set of dimensions is another metric
    expect(JSON.parse(out(shell, 'aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --statistics Sum --period 3600 --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z')).Datapoints).toEqual([]);
    expect(shell.run('aws cloudwatch put-metric-data --namespace AWS/EC2 --metric-name X --value 1').status).toBe(252);
    expect(shell.run('aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --value 1 --unit count').status).toBe(252);
    shell.run('aws cloudwatch put-metric-alarm --alarm-name e --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistic Sum --period 300 --evaluation-periods 1 --threshold 0 --comparison-operator GreaterThanThreshold --treat-missing-data notBreaching');
    expect(out(shell, 'aws cloudwatch describe-alarms --alarm-names e --query "MetricAlarms[].[AlarmName, StateValue, TreatMissingData]" --output text')).toBe('e\tINSUFFICIENT_DATA\tnotBreaching\n');
    shell.run('aws cloudwatch delete-alarms --alarm-names e nope');
    expect(out(shell, 'aws cloudwatch describe-alarms --query "length(MetricAlarms)"')).toBe('0\n');
  });
});

// Found by the tester of Bash 8. Expected outputs measured with Bash 5.2.21 and
// GNU coreutils 9.4 on Linux; the CloudWatch Logs rules are the user guide's and
// the API reference's, read on 2026-11-30.
describe('found by the tester of Bash 8', () => {
  const LOGS = { '/app/web': { streams: { 'web-1': [['2026-11-30T14:00:00Z', 'ERROR (db) timeout'], ['2026-11-30T14:10:00Z', 'ERROR deck gone']] } } };
  const s = () => sh({ now: '2026-11-30T15:00:00Z', aws: { logs: structuredClone(LOGS) } });

  it('an empty name is no file: rm and rmdir leave the current folder alone', () => {
    const shell = s();
    shell.run('mkdir -p /tmp/work/sub && cd /tmp/work');
    let r = shell.run('rm -f ""; echo "rc=$?"; x=; rm -rf "$x"; echo "rc=$?"');
    expect([r.stdout, r.stderr]).toEqual(['rc=0\nrc=0\n', '']);
    r = shell.run('rm ""; echo "rc=$?"; rmdir ""; echo "rc=$?"');
    expect([r.stdout, r.stderr]).toEqual(['rc=1\nrc=1\n', "rm: cannot remove '': No such file or directory\nrmdir: failed to remove '': No such file or directory\n"]);
    expect(shell.fs.isDir('/tmp/work/sub')).toBe(true);
    r = shell.run('x=; rm -rf "$x/"; echo "rc=$?"');
    expect([r.stdout, r.stderr]).toEqual(['rc=1\n', "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n"]);
  });

  it('kill -0 sends nothing and only says whether the process is there', () => {
    const r = s().run('kill -0 $$; echo "rc=$?"; kill -s 0 $$; echo "rc=$?"; kill -0 999999; echo "rc=$?"');
    expect([r.stdout, r.stderr]).toEqual(['rc=0\nrc=0\nrc=1\n', 'bash: kill: (999999) - No such process\n']);
  });

  it('date: %N is nanoseconds, %3N milliseconds (GNU date)', () => {
    expect(s().run('date -u -d @1796050800 +%s%3N; date -u -d @1796050800 +%N').stdout).toBe('1796050800000\n000000000\n');
  });

  it('a regex in a filter pattern: no ( ) and only the symbols the user guide lists', () => {
    const shell = s();
    expect(shell.run('aws logs filter-log-events --log-group-name /app/web --filter-pattern "%deck|db%" --query "events[].[message]" --output text').stdout).toBe('ERROR (db) timeout\nERROR deck gone\n');
    const r = shell.run('aws logs filter-log-events --log-group-name /app/web --filter-pattern "%\\(db\\)%"');
    expect([r.status, r.stderr]).toEqual([expect.any(Number), expect.stringContaining("( can't be used in a filter pattern's regular expression")]);
    expect(r.status).not.toBe(0);
    expect(shell.run('aws logs filter-log-events --log-group-name /app/web --filter-pattern "%\\x28db\\x29%" --query "events[].[message]" --output text').stdout).toBe('ERROR (db) timeout\n');
  });

  it('tail --since with no unit says what the real CLI would do with it', () => {
    expect(s().run('aws logs tail /app/web --since 2').stderr).toContain('seconds since 1970');
  });

  it('put-log-events: the events kept by one call can\'t be more than 24 hours apart', () => {
    const shell = s();
    shell.run('aws logs create-log-stream --log-group-name /app/web --log-stream-name t');
    const now = Date.parse('2026-11-30T15:00:00Z');
    const r = shell.run(`aws logs put-log-events --log-group-name /app/web --log-stream-name t --log-events timestamp=${now - 26 * 36e5},message=a timestamp=${now},message=b`);
    expect([r.status, r.stderr]).toEqual([254, expect.stringContaining('(InvalidParameterException)')]);
    expect(shell.run(`aws logs put-log-events --log-group-name /app/web --log-stream-name t --log-events timestamp=1796050,message=old timestamp=${now},message=b`).stdout).toContain('"tooOldLogEventEndIndex": 1');
  });
});
