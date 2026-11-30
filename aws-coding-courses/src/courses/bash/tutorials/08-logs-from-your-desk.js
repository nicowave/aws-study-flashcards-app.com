// Tutorial 8: the logs of the app's servers and of its Lambda function are in
// Amazon CloudWatch Logs. Read and search them from the terminal (aws logs tail,
// filter patterns, filter-log-events and times in milliseconds), count the errors
// of the last hour in a report that publishes a CloudWatch metric, then make the
// script safe: mktemp, trap, a lock, exit codes that tell the truth.
import { Shell } from '../../../engine/shell/shell';

// ---------------------------------------------------------------------------
// The practice account on the afternoon of Monday, November 30, 2026. Since a
// little after two o'clock, Study Cards has been failing now and then.
// ---------------------------------------------------------------------------
const NOW = '2026-11-30T15:00:00Z';
export const WEB = '/studyapp/web';
export const SIGNUP = '/aws/lambda/studyapp-signup';
export const REMINDERS = '/aws/lambda/studyapp-reminders';
const DAY = '2026-11-30';
const at = (time) => `${DAY}T${time}Z`;

// The Lambda function's log streams: one per execution environment, named by date
export const STREAM = {
  older: '2026/11/29/[$LATEST]9f02b6e1c4d84a7f9e3b5c2a1d0e8f37',
  early: '2026/11/30/[$LATEST]3c41d7a09b2e4f5d8a6c1e0b9f7d2a46',
  late: '2026/11/30/[$LATEST]e27a5c9d1b3f4e6a8c0d2b4f6a8e1c35',
};
const REMINDER_STREAM = '2026/11/30/[$LATEST]5b8d0f2a4c6e48a1b3d5f7092e4c6a81';

export const DB_TIMEOUT = 'ERROR database timeout after 5000 ms';
export const NO_DECK = 'ERROR deck "aws-saa" not found';
export const MAIL_REFUSED = '{"level":"ERROR","msg":"mail server refused the message","code":554}';
export const MAIL_RETRY = '{"level":"WARN","msg":"mail server answered ERROR 421, retrying","code":421}';

// One invocation of a Lambda function, as it appears in its log stream: START,
// the lines the code printed, END and REPORT (the format of the Lambda guide)
const invocation = (time, id, lines, ms) => {
  const t = new Date(at(time)).getTime();
  return [
    [t, `START RequestId: ${id} Version: $LATEST`],
    ...lines.map((line, i) => [t + 40 + i * 20, line]),
    [t + ms, `END RequestId: ${id}`],
    [t + ms, `REPORT RequestId: ${id}\tDuration: ${ms - 0.6} ms\tBilled Duration: ${ms} ms\tMemory Size: 128 MB\tMax Memory Used: 74 MB\t`],
  ];
};

const logs = () => ({
  // Sent by the CloudWatch agent on each web server: one stream per server
  [WEB]: {
    created: '2026-11-02T10:00:00Z',
    streams: {
      'studyapp-web-1': [
        ['2026-11-29T21:10:00Z', 'INFO GET /api/cards 200'],
        ['2026-11-29T22:40:00Z', 'ERROR disk /var is 91% full'],
        [at('13:20:00'), 'ERROR session store unreachable'],
        [at('13:45:10'), 'INFO GET /api/cards 200'],
        [at('14:12:03'), DB_TIMEOUT],
        [at('14:12:40'), 'INFO retrying after a database error'],
        [at('14:31:15'), NO_DECK],
        [at('14:47:52'), DB_TIMEOUT],
        [at('14:58:30'), 'INFO GET / 200'],
      ],
      'studyapp-web-2': [
        [at('13:05:00'), 'WARN slow request: GET /api/cards took 2300 ms'],
        [at('14:05:11'), 'INFO GET /api/cards 200'],
        [at('14:20:44'), DB_TIMEOUT],
        [at('14:39:09'), 'WARN slow request: GET /api/decks took 4100 ms'],
        [at('14:52:27'), NO_DECK],
      ],
    },
  },
  // Written by Lambda itself. The function prints one JSON object per line.
  [SIGNUP]: {
    created: '2026-10-12T08:00:00Z',
    streams: {
      [STREAM.older]: invocation('23:50:00', 'b1c2d3e4-0001-4a5b-8c9d-0e1f2a3b4c5d', ['{"level":"INFO","msg":"welcome email sent","user":"u-1029"}'], 212)
        .map(([t, m]) => [t - 864e5, m]),
      [STREAM.early]: [
        ...invocation('14:10:00', 'b1c2d3e4-0002-4a5b-8c9d-0e1f2a3b4c5d', ['{"level":"INFO","msg":"welcome email sent","user":"u-1040"}'], 188),
        ...invocation('14:56:00', 'b1c2d3e4-0005-4a5b-8c9d-0e1f2a3b4c5d', [MAIL_REFUSED], 1934),
        ...invocation('14:58:00', 'b1c2d3e4-0006-4a5b-8c9d-0e1f2a3b4c5d', ['{"level":"INFO","msg":"welcome email sent","user":"u-1045"}'], 201),
      ],
      [STREAM.late]: [
        ...invocation('14:38:00', 'b1c2d3e4-0003-4a5b-8c9d-0e1f2a3b4c5d', [MAIL_REFUSED], 2011),
        ...invocation('14:40:00', 'b1c2d3e4-0004-4a5b-8c9d-0e1f2a3b4c5d', [MAIL_RETRY, '{"level":"INFO","msg":"welcome email sent","user":"u-1043"}'], 3480),
      ],
    },
  },
  [REMINDERS]: {
    created: '2026-10-12T08:00:00Z',
    streams: {
      [REMINDER_STREAM]: [
        ...invocation('06:00:00', 'c7d8e9f0-0001-4b5c-9d0e-1f2a3b4c5d6e', ['{"level":"ERROR","msg":"reminder template missing","code":500}', '{"level":"INFO","msg":"412 reminders sent"}'], 5210),
      ],
    },
  },
});

// `change` edits the log groups before the account opens (another afternoon);
// `metrics` and `alarms` seed CloudWatch; `files` go into the home folder
const world = ({ files = {}, change, metrics = [], alarms = [], now = NOW } = {}) => {
  const groups = logs();
  if (change) change(groups);
  return { hostname: 'ops-laptop', now, files, aws: { logs: groups, metrics, alarms } };
};

const runnable = (content) => ({ content, mode: 0o755 });

// What the practice account holds: the right answers, worked out from the data
const ms = (t) => new Date(t).getTime();
const NOW_MS = ms(NOW);
const eventsIn = (group, from, test = () => true, groups = logs()) => Object.values(groups[group].streams).flat()
  .map(([t, m]) => [typeof t === 'number' ? t : ms(t), m]).filter(([t, m]) => t >= from && test(m)).sort((a, b) => a[0] - b[0]);
const isJsonError = (m) => { try { return JSON.parse(m).level === 'ERROR'; } catch { return false; } };
const shortLine = ([t, m]) => `${new Date(t).toISOString().slice(0, 19)} ${m}`;

// ---------------------------------------------------------------------------
// errors-report.sh, stage by stage. Each step starts from the one before.
// ---------------------------------------------------------------------------
const head = (codes) => `#!/bin/bash
# errors-report.sh: count the errors of the last N minutes in each log group,
# and show the ones seen most often.
# Usage: ./errors-report.sh [minutes]      (default: 60)
# Exit codes: ${codes}
set -euo pipefail

MINUTES="\${1:-60}"
# The log groups to read, one per line: the group's name|the filter pattern that finds its errors.
# To read other groups, set WATCH in front of the command.
DEFAULT_WATCH='${WEB}|ERROR
${SIGNUP}|{ $.level = "ERROR" }
${REMINDERS}|{ $.level = "ERROR" }'
WATCH="\${WATCH:-$DEFAULT_WATCH}"
`;

const CODES_REPORT = `0 = every log group was read, 1 = a log group could not be read,
#             2 = wrong usage`;
const CODES_CLEANUP = `0 = every log group was read and the metric published,
#             1 = a log group could not be read, or the metric could not be published,
#             2 = wrong usage, 130 = stopped with Ctrl+C, 143 = stopped with kill`;
const CODES_LOCK = `0 = every log group was read and the metric published,
#             1 = a log group could not be read, or the metric could not be published,
#             2 = wrong usage, 3 = another run is still going,
#             130 = stopped with Ctrl+C, 143 = stopped with kill`;

const USAGE = `
case "$MINUTES" in
  ''|*[!0-9]*) echo "Usage: $0 [minutes]" >&2; exit 2 ;;
esac
`;

const FIXED_TMP = `
# A file for the messages of every group (they are ranked at the end)
tmp=/tmp/errors-report.txt
: > "$tmp"
`;

const START_TODO = `
# From when: MINUTES minutes ago, in milliseconds since 1970
# TODO 1: put that number in "start". date +%s prints seconds; ask date for "MINUTES minutes
#         ago" the way the times step did, so that it works on a Mac and on Linux.
start=0
`;

const START = `
# From when: MINUTES minutes ago, in milliseconds since 1970 (the Mac's date first, then Linux's)
since=$(date -u -v-"$MINUTES"M +%s 2> /dev/null || date -u -d "$MINUTES minutes ago" +%s)
start=$((since * 1000))
`;

const COUNT_TODO = `
# count_group GROUP PATTERN: print how many events of GROUP match PATTERN since $start,
# and add their messages to $tmp
count_group() {
  local group="$1" pattern="$2" messages
  # TODO 2: fill "messages" with the message of each event of $group that matches $pattern
  #         since $start, one per line (filter-log-events, --query, --output text).
  #         When the aws command fails, the function must return 1.
  messages=""
  if [ -z "$messages" ]; then
    echo 0
    return 0
  fi
  echo "$messages" >> "$tmp"
  echo "$messages" | wc -l | tr -d ' '
}
`;

export const COUNT_CALL = `  messages=$(aws logs filter-log-events --log-group-name "$group" --start-time "$start" \\
    --filter-pattern "$pattern" --query "events[].[message]" --output text) || return 1
`;

const COUNT = COUNT_TODO
  .replace(/ {2}# TODO 2:[^\n]*\n(?: {2}#[^\n]*\n)*/, '')
  .replace('  messages=""\n', COUNT_CALL);

const LOOP = `
echo "Errors in the last $MINUTES minutes"
total=0
failed=0
while IFS='|' read -r group pattern; do
  if n=$(count_group "$group" "$pattern"); then
    echo "$group: $n"
    total=$((total + n))
  else
    echo "✗ $group: could not be read" >&2
    failed=$((failed + 1))
  fi
done <<< "$WATCH"
echo "Total: $total"
`;

const METRIC = `
# The total, as a CloudWatch metric that an alarm can watch. Only when every group was
# read: a total that is too low would tell the alarm that all is well.
if [ "$failed" -eq 0 ]; then
  aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors \\
    --dimensions App=studyapp --unit Count --value "$total" \\
    || { echo "✗ the metric could not be published" >&2; failed=$((failed + 1)); }
fi
`;

const RANK_TODO = `
echo
echo "Most frequent:"
# TODO 3: print the three messages that are in $tmp most often, each with how many times,
#         the most frequent first.
`;

const RANK = `
echo
echo "Most frequent:"
sort "$tmp" | uniq -c | sort -rn | head -3
`;

const END_REPORT = `
rm -f "$tmp"
if [ "$failed" -gt 0 ]; then
  echo "$failed log group(s) could not be read: the total is too low" >&2
  exit 1
fi
`;

const END = `
if [ "$failed" -gt 0 ]; then
  echo "$failed step(s) failed: the total is too low, or it was not published" >&2
  exit 1
fi
`;

const CLEANUP_TODO = `
# A file for the messages of every group (they are ranked at the end)
# TODO 1: this name is the same for every run and every user, and the file stays behind
#         when the script stops early. Make a new file with mktemp instead, its name in tmp.
tmp=/tmp/errors-report.txt
: > "$tmp"
# TODO 2: remove that file whenever the script ends, however it ends (trap ... EXIT).
# TODO 3: on Ctrl+C (INT) print "Interrupted: the report is incomplete" to the error
#         stream and exit 130; on kill (TERM) the same, and exit 143.
`;

const TRAPS = `
# A new, private file for the messages of every group, removed however the script ends
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
trap 'echo "Interrupted: the report is incomplete" >&2; exit 130' INT
trap 'echo "Interrupted: the report is incomplete" >&2; exit 143' TERM
`;

const LOCK_VAR = `LOCK="\${TMPDIR:-/tmp}/errors-report.lock"
`;

const LOCK_TODO = `
# One run at a time
# TODO 1: take the lock with mkdir "$LOCK". When that fails, another run holds it: print a
#         line that names the lock to the error stream, exit 3, and leave the lock alone.
# TODO 2: once this run holds the lock, make the EXIT trap remove the lock too (rmdir).
`;

const LOCK = `
# One run at a time: mkdir either makes the folder or fails because it is there.
# The lock is removed on exit only once this run holds it.
if ! mkdir "$LOCK" 2> /dev/null; then
  echo "Another run is still going (lock: $LOCK). If none is, remove it: rmdir $LOCK" >&2
  exit 3
fi
trap 'rm -f "$tmp"; rmdir "$LOCK"' EXIT
`;

export const REPORT_STARTER = `${head(CODES_REPORT)}${USAGE}${FIXED_TMP}${START_TODO}${COUNT_TODO}${LOOP}${RANK_TODO}${END_REPORT}`;
export const REPORT_SOLUTION = `${head(CODES_REPORT)}${USAGE}${FIXED_TMP}${START}${COUNT}${LOOP}${RANK}${END_REPORT}`;
export const CLEANUP_STARTER = `${head(CODES_CLEANUP)}${USAGE}${CLEANUP_TODO}${START}${COUNT}${LOOP}${METRIC}${RANK}${END_REPORT}`;
export const CLEANUP_SOLUTION = `${head(CODES_CLEANUP)}${USAGE}${TRAPS}${START}${COUNT}${LOOP}${METRIC}${RANK}${END}`;
export const LOCK_STARTER = `${head(CODES_LOCK)}${LOCK_VAR}${USAGE}${TRAPS}${LOCK_TODO}${START}${COUNT}${LOOP}${METRIC}${RANK}${END}`;
export const REPORT_FINAL = `${head(CODES_LOCK)}${LOCK_VAR}${USAGE}${TRAPS}${LOCK}${START}${COUNT}${LOOP}${METRIC}${RANK}${END}`;

// ---------------------------------------------------------------------------
// Helpers for the checks. A check never trusts what happens to be in the
// learner's practice account: it runs the learner's file in a fresh one, on
// afternoons the learner may not have tried.
// ---------------------------------------------------------------------------
const HOME = '/home/learner';
const fileText = (fs, path) => (fs.isFile(`${HOME}/${path}`) ? fs.read(`${HOME}/${path}`) : '');
// Was the script run (./errors-report.sh, bash errors-report.sh)? Reading it with cat doesn't count.
const ran = (history, name) => {
  const file = name.replace(/\./g, '\\.');
  const started = new RegExp(`(^|[\\s;&|("'])(\\./|~/|/\\S*/)${file}(?![\\w.-])|\\b(bash|sh|zsh|source)\\s+(-\\S+\\s+)*(\\S*/)?${file}(?![\\w.-])`);
  return history.some((h) => started.test(h.command));
};
const SCRIPT = 'errors-report.sh';
export const LOCK_DIR = '/tmp/errors-report.lock';

// Runs the script in a fresh account. `situation` is passed to world(); `before`
// prepares the shell; `interrupt` is a Ctrl+C (or kill) that lands on a command.
const trial = (script, { situation = {}, command = `./${SCRIPT}`, before, interrupt } = {}) => {
  const shell = new Shell(world({ ...situation, files: { ...(situation.files || {}), [SCRIPT]: runnable(script) } }));
  if (before) before(shell);
  if (interrupt) shell.interrupt = interrupt;
  const result = shell.run(command);
  return { shell, aws: shell.aws, status: result.status, stdout: result.stdout, stderr: result.stderr };
};
// A Ctrl+C (INT) or a kill (TERM) that arrives while the nth aws logs command is running
const during = (nth, signal = 'INT') => {
  let seen = 0;
  return { signal, when: (words) => words[0] === 'aws' && words.includes('logs') && ++seen === nth };
};
// Files and folders a run left in /tmp (the lock of another run, put there by a check, is not the run's)
const leftovers = (shell, keep = []) => [...shell.fs.walk('/tmp')].map((x) => x.path).filter((p) => p !== '/tmp' && !keep.includes(p));
const published = (aws) => aws.calls.filter((c) => c.service === 'cloudwatch' && c.command === 'put-metric-data');
const logsCalls = (aws) => aws.calls.filter((c) => c.service === 'logs');
const lineIs = (text, re) => text.split('\n').some((l) => re.test(l.trim()));
const countLine = (text, group, n) => lineIs(text, new RegExp(`^${group.replace(/[/$.]/g, '\\$&')}:\\s*${n}$`));

// The command line with the text inside quotes left out (a double-quoted $( ) is kept):
// "aws logs tail" inside an echo is not a call to aws
const unquoted = (command) => command.replace(/'[^']*'/g, "''").replace(/"(?:[^"\\$]|\\.|\$(?!\())*"/g, '""');
const runs = (command, re) => re.test(unquoted(command));
// The newest aws call: an answer must come from AWS, not from a line typed in after it
const lastCall = (aws) => aws.calls[aws.calls.length - 1];
const lastIs = (aws, service, commands) => {
  const c = lastCall(aws);
  return !!c && c.service === service && [].concat(commands).includes(c.command);
};
const argOf = (call, name) => {
  const i = call.args.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i === -1) return undefined;
  return call.args[i].includes('=') ? call.args[i].slice(name.length + 3) : call.args[i + 1];
};

// The script without its comments, for the few checks that read the text itself
const code = (script) => script.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');

// A script Bash can't even read: say so first, with Bash's own message
const unreadable = (t) => {
  const m = t.stderr.match(/^.*(syntax error|unexpected end of input)[^\n]*/m);
  return m ? `Bash can't read the script yet: ${m[0].trim()}` : null;
};

// The report's numbers on this afternoon: 5 in the web group, 2 in the sign-up function, 0 in the reminders
const reportProblems = (t, { web = 5, signup = 2, reminders = 0 } = {}) => {
  const out = t.stdout;
  const total = web + signup + reminders;
  if (!logsCalls(t.aws).length) return 'The script didn\'t ask CloudWatch Logs anything yet. TODO 2: the `aws logs filter-log-events` call that fills `messages`.';
  const startTimes = logsCalls(t.aws).map((c) => { const i = c.args.indexOf('--start-time'); return i === -1 ? null : Number(c.args[i + 1]); });
  if (logsCalls(t.aws).length && startTimes.every((s) => s === null)) return 'The `aws logs filter-log-events` call has no `--start-time`, so it counts every error the log groups ever kept, not only the last hour\'s. Pass `--start-time "$start"`.';
  if (startTimes.some((s) => s === 0)) return '`start` is still 0, which is January 1, 1970: the report counted every error ever kept. Work it out from `date` (TODO 1).';
  if (startTimes.some((s) => s !== null && s > 0 && s < 1e11)) return `The start time is ${startTimes.find((s) => s > 0 && s < 1e11)}: that is seconds since 1970, and CloudWatch Logs reads it as milliseconds, so it means a day in January 1970 and every error ever kept was counted. Multiply by 1000: \`start=$((since * 1000))\`.`;
  if (!logsCalls(t.aws).some((c) => c.args.includes('--filter-pattern'))) return 'Every event was counted, errors or not. Pass the group\'s pattern to AWS: `--filter-pattern "$pattern"`.';
  if (!countLine(out, WEB, web) && countLine(out, WEB, web + 1)) return `${WEB} shows ${web + 1}. One of those errors is from 13:20, more than an hour ago: the start time should be MINUTES minutes before now, worked out by \`date\` when the script runs.`;
  if (!countLine(out, WEB, web) || !countLine(out, SIGNUP, signup) || !countLine(out, REMINDERS, reminders)) {
    if (/\t/.test(out) || !countLine(out, REMINDERS, reminders)) return `The counts should be ${web} for ${WEB}, ${signup} for ${SIGNUP} and ${reminders} for ${REMINDERS}. Each message must be on a line of its own for \`wc -l\` to count it: ask for \`--query "events[].[message]"\` (the square brackets around \`message\` give one line per event) with \`--output text\`.`;
    return `The counts should be ${web} for ${WEB}, ${signup} for ${SIGNUP} and ${reminders} for ${REMINDERS}. Check the \`aws logs filter-log-events\` line: \`--log-group-name "$group"\`, \`--start-time "$start"\`, \`--filter-pattern "$pattern"\`.`;
  }
  if (!lineIs(out, new RegExp(`^Total:\\s*${total}$`))) return `Keep the \`Total:\` line as it was: it should say ${total}.`;
  return null;
};

// "3 ERROR database timeout after 5000 ms" as the first line under "Most frequent:"
const ranking = (out) => {
  const lines = out.split('\n');
  const atLine = lines.findIndex((l) => /^Most frequent:/.test(l));
  return atLine === -1 ? [] : lines.slice(atLine + 1).map((l) => l.trim()).filter(Boolean).filter((l) => /^\d+\s/.test(l));
};

const tutorial = {
  slug: 'logs-from-your-desk',
  number: 8,
  title: 'Logs from your desk, and scripts that clean up',
  situation: 'Study Cards has been failing now and then since a little after two o\'clock. The app runs on two servers and sends its sign-up emails from an AWS Lambda function, and nobody can log in to a Lambda function to read a file. The logs of all of them are in Amazon CloudWatch Logs. You find the errors from your desk, write a report that counts them for the last hour and hands the number to CloudWatch, where an alarm can watch it. Then you make the script safe to leave running: no temporary file left behind, and no second run started on top of the first.',
  level: 'Advanced',
  hours: 4,
  free: false,
  skills: ['aws logs tail', 'filter patterns', 'times in milliseconds', 'mktemp', 'trap', 'locks with mkdir', 'exit codes'],
  aws: ['Amazon CloudWatch Logs', 'log groups and log streams', 'Amazon CloudWatch metrics', 'CloudWatch alarms', 'AWS Lambda logs', 'log retention'],
  overview: 'You\'ll learn where AWS keeps logs (log groups and log streams) and how they get there from a server and from a Lambda function, then read them with `aws logs tail`, search them with filter patterns for text and for JSON, and ask for a time window with `filter-log-events`, in the milliseconds it expects. You build `errors-report.sh`, which counts the last hour\'s errors in several log groups with the tools of Tutorial 2 and publishes the total as a CloudWatch metric that an alarm can watch. Then you make it safe: a temporary file from `mktemp`, removed by a `trap` however the script ends (Ctrl+C included), a lock so two runs never overlap, and exit codes that say what happened. Last, you keep logs only as long as you need them.',
  steps: [
    {
      id: 'logs-in-the-cloud',
      kind: 'read',
      title: 'Where the logs went: log groups and log streams',
      minutes: 10,
      body: `In Tutorial 2 you dug through a log file on a server's disk. That works for one server you can log in to. It stops working the day there are two servers, and it never worked for AWS Lambda: a Lambda function runs your code on machines you never see, so there is no disk to look at and nothing to log in to.

So on AWS, logs are sent away from where they are written, to **Amazon CloudWatch Logs**: a service that stores log lines from many places, keeps them after the server is gone, and lets you search all of them from your own desk. This tutorial is about reading them there with the AWS command line, and then about a habit every script that runs on its own needs: cleaning up after itself.

### Three words

- A **log event** is one line of a log: a **timestamp** (when it happened) and a **message** (the text). CloudWatch Logs keeps the two apart.
- A **log stream** is the events of one source, in time order: the app log of one server, say.
- A **log group** is a set of log streams that belong together, such as the app logs of all the web servers. Settings live on the group: how long the events are kept, and who may read them.

\`\`\`text
log group   /studyapp/web
├─ log stream   studyapp-web-1     the app log of the first server
└─ log stream   studyapp-web-2     the app log of the second
\`\`\`

A group's name can contain slashes. They have no meaning to CloudWatch, but they let a name tell you where its logs come from.

### How logs get there

**From a server (EC2):** nothing is sent until you set it up. AWS's program for it is the **CloudWatch agent**: you install it on the instance, give the instance an IAM role that allows it to write logs (AWS has a managed policy for it, \`CloudWatchAgentServerPolicy\`), and tell the agent in its configuration file which log files to send, to which log group. Then it follows each file and sends new lines as they are written. The app from Tutorial 7 writes \`/var/log/studyapp/app.log\`: a colleague has set up the agent to send that file to the group \`/studyapp/web\`, one stream per server. The agent's configuration file is a topic of its own and not part of this tutorial.

**From a Lambda function:** by itself. Lambda sends whatever your function prints, by default, to a log group called \`/aws/lambda/<the function's name>\`, as long as the function's role allows it to write logs (the managed policy \`AWSLambdaBasicExecutionRole\` does). Each copy of the function that Lambda starts writes to a stream of its own, named after the date. The Lambda guide warns that logs can take 5 to 10 minutes to appear after an invocation.

### Look around

The practice terminal is signed in to a pretend AWS account with three log groups. List them:

\`\`\`bash
aws logs describe-log-groups --query "logGroups[].logGroupName" --output text
\`\`\`

\`--query\` and \`--output text\` work as in Tutorial 6. Without them you'd get the whole answer, with each group's creation time, its size in bytes (\`storedBytes\`) and, once one is set, its \`retentionInDays\`:

\`\`\`bash
aws logs describe-log-groups --log-group-name-prefix /studyapp
\`\`\`

\`creationTime\` is a number such as \`1793613600000\`. That's how CloudWatch Logs writes every time: **milliseconds** since January 1, 1970, in UTC. You'll meet those numbers again.

### This afternoon

Users say Study Cards fails "sometimes", and the sign-up emails don't always arrive. Three log groups might know why: \`/studyapp/web\` (both servers), \`/aws/lambda/studyapp-signup\` (the function that sends the welcome email) and \`/aws/lambda/studyapp-reminders\` (one that runs every morning). By the end of this tutorial a script will count their errors every few minutes, hand the number to CloudWatch, and clean up after itself, whatever happens to it.

> **For the Developer Associate exam:** Amazon CloudWatch is on the exam's list of in-scope services, and its fourth domain, Troubleshooting and Optimization, is about logs, metrics and alarms. Know that a Lambda function's logs go to \`/aws/lambda/<function name>\` when its execution role allows \`logs:CreateLogGroup\`, \`logs:CreateLogStream\` and \`logs:PutLogEvents\` (all three are in \`AWSLambdaBasicExecutionRole\`), and that an EC2 instance sends logs only through an agent, such as the CloudWatch agent, with a role that allows it.`,
      scenario: () => world(),
    },
    {
      id: 'streams',
      kind: 'try',
      title: 'Which stream? describe-log-streams',
      minutes: 12,
      body: `A log group can have thousands of streams: one for every copy of a Lambda function that ever started. Usually you want the one that wrote last.

\`\`\`bash
aws logs describe-log-streams --log-group-name ${WEB}
\`\`\`

Each stream comes with its name, its \`creationTime\`, and the times of its first and last events (\`firstEventTimestamp\`, \`lastEventTimestamp\`), all in milliseconds. The streams come in the order of their names. Two options change that:

| Option | What it does |
|---|---|
| \`--order-by LastEventTime\` | in the order of each stream's newest event (\`LogStreamName\` is the default) |
| \`--descending\` | reverse the order: the newest first |
| \`--log-stream-name-prefix 2026/11/30\` | only the streams whose names start with that. It can't be used together with \`--order-by LastEventTime\` |

Look at the Lambda function's group: three streams, one from yesterday and two from today.

\`\`\`bash
aws logs describe-log-streams --log-group-name ${SIGNUP} --query "logStreams[].[logStreamName, lastEventTimestamp]" --output text
\`\`\`

Each name starts with the date, then \`[$LATEST]\` (the version of the function that ran) and a long ID of the copy that wrote it. The names are sorted as text, and that isn't the order they wrote in: the second stream of today wrote its last line before the first one did.

> **\`lastEventTimestamp\` can lag.** The reference says it updates "on an eventual consistency basis", typically within an hour. Good for finding the stream that's active today; don't use it to decide whether something happened in the last minute.

### Why you'll rarely need streams

This step is the long way round, and it's worth knowing that it is. The next commands, \`aws logs tail\` and \`filter-log-events\`, read **every stream of a group at once**, in time order. You pick a stream only when you want one server's lines alone.`,
      task: `Print the names of the log streams of \`${SIGNUP}\`, **the one with the newest event first**, as plain text and nothing else.`,
      hint: 'The command from the last box, with `--order-by LastEventTime --descending`, and `--query "logStreams[].logStreamName" --output text`.',
      solution: `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime --descending --query "logStreams[].logStreamName" --output text`,
      scenario: () => world(),
      check: ({ result, aws }) => {
        if (!runs(result.command, /\baws\b[^|;&]*\bdescribe-log-streams\b/) || !lastIs(aws, 'logs', 'describe-log-streams')) return null;
        const got = result.stdout.trim().split(/\s+/).filter(Boolean);
        const want = [STREAM.early, STREAM.late, STREAM.older];
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        if (same(got, want)) return true;
        if (!/--log-group-name[= ]\S*studyapp-signup|--log-group-identifier[= ]\S*studyapp-signup/.test(result.command)) return /describe-log-streams/.test(result.command) && result.status === 0 ? `Those are the streams of another group. Ask for \`--log-group-name ${SIGNUP}\`.` : null;
        if (result.status !== 0) return null;
        if (/[[{"]/.test(result.stdout)) return 'The names are in there, wrapped in JSON. Ask for just the names: `--query "logStreams[].logStreamName" --output text`.';
        if (got.some((w) => /^\d{13}$/.test(w))) return 'The names are there, with a timestamp next to each. Print only the names: `--query "logStreams[].logStreamName"`.';
        if (same(got, [STREAM.older, STREAM.early, STREAM.late])) return 'That\'s the order of the names, the default. Order them by their newest event: `--order-by LastEventTime`, and `--descending` to get the newest first.';
        if (same(got, [STREAM.late, STREAM.early, STREAM.older])) return 'That\'s the names in reverse: `--descending` alone reverses the order of the names. Add `--order-by LastEventTime`.';
        if (same(got, [STREAM.older, STREAM.late, STREAM.early])) return 'Ordered by their newest event, the oldest first. Add `--descending` to turn it round.';
        return null;
      },
      success: `The newest line came from the stream ending in \`${STREAM.early.slice(-4)}\`, the first one created today: a copy of the function writes to the same stream for as long as it lives, and that one is still busy. From here on you read every stream at once.`,
    },
    {
      id: 'tail',
      kind: 'try',
      title: 'Read the latest lines: aws logs tail',
      minutes: 15,
      body: `\`aws logs tail\` is the command you'll use most. It prints the events of a whole log group, every stream mixed together in time order, one line each:

\`\`\`bash
aws logs tail ${WEB}
\`\`\`

Two lines. By default \`tail\` shows only **the last ten minutes**. Ask for more with \`--since\`:

\`\`\`bash
aws logs tail ${WEB} --since 1h
\`\`\`

Each line is the time (to the microsecond, with \`+00:00\` for UTC), the stream it came from, and the message. Now you can see both servers in one list.

| Option | What it does |
|---|---|
| \`--since 1h\` | from one hour ago. A number and **one** unit: \`s\`, \`m\`, \`h\`, \`d\` or \`w\` (\`90m\`, not \`1h30m\`). Or a time: \`--since 2026-11-30T14:00:00Z\` |
| \`--format short\` | only the time (to the second) and the message, no stream name |
| \`--filter-pattern ERROR\` | only the events that match a **filter pattern**: here, the ones with the word \`ERROR\` |
| \`--log-stream-names studyapp-web-2\` | only these streams |
| \`--follow\` | keep watching and print new lines as they arrive, until you press Ctrl+C |

\`\`\`bash
aws logs tail ${WEB} --since 1h --format short --filter-pattern WARN
\`\`\`

\`--follow\` is the one you'll keep open in a window during a deploy. It doesn't end by itself:

\`\`\`text
aws logs tail /studyapp/web --follow --format short
\`\`\`

(In this practice account nothing new arrives, so it prints what is there and stops.)

### Why not grep?

\`aws logs tail ${WEB} --since 1h | grep ERROR\` gives the same lines. The difference is where the work is done. With \`| grep\`, AWS sends **every** event of the hour to your computer, and \`grep\` throws most of them away. With \`--filter-pattern\`, CloudWatch does the searching and sends only the matches. It's the same rule as Tutorial 6's \`--filters\`: let AWS do the choosing, and keep \`grep\` and \`awk\` for shaping what arrives.

> **Filter patterns are case sensitive.** \`ERROR\` and \`error\` are two different words. The pattern \`error\` finds the line "retrying after a database error", and none of the real errors.`,
      task: `Show the events of \`${WEB}\` from the **last 2 hours** that contain the word **ERROR**, in the **short** format. Let CloudWatch do the filtering.`,
      hint: `\`aws logs tail ${WEB} --since 2h --format short --filter-pattern ERROR\``,
      solution: `aws logs tail ${WEB} --since 2h --format short --filter-pattern ERROR`,
      scenario: () => world(),
      check: ({ result, aws }) => {
        if (!runs(result.command, /\baws\b[^|;&]*\blogs\s+tail\b/) || !result.command.includes(WEB) || !lastIs(aws, 'logs', 'tail')) return null;
        if (result.status !== 0) return null;
        const got = result.stdout.trim().split('\n').map((l) => l.trim()).filter(Boolean);
        const want = eventsIn(WEB, NOW_MS - 2 * 36e5, (m) => m.includes('ERROR')).map(shortLine);
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const messages = got.map((l) => l.replace(/^\S+\s+(studyapp-web-\d\s+)?/, ''));
        const wantMessages = want.map((l) => l.replace(/^\S+\s+/, ''));
        if (same(got, want)) return /--filter-pattern/.test(result.command) ? true : 'Those are the right lines. Now let CloudWatch find them, so that only the errors are sent to you: `--filter-pattern ERROR` instead of `grep`.';
        if (!got.length && /--filter-pattern[= ]+["']?error/.test(result.command)) return 'Nothing came back for `error`: filter patterns are case sensitive, and the app writes `ERROR` in capitals.';
        if (got.length === 1 && /database error/.test(got[0])) return 'That one line says "error" in lower case, and it isn\'t an error: filter patterns are case sensitive. Use `ERROR`, the way the app writes it.';
        if (same(messages, wantMessages)) return 'The right events, in the default format, with the stream name and the microseconds. Add `--format short`.';
        if (messages.some((m) => /^(INFO|WARN)\b/.test(m))) return 'There are INFO and WARN lines in there. Keep only the events with ERROR in them: `--filter-pattern ERROR`.';
        if (got.length < want.length && wantMessages.join('\n').endsWith(messages.join('\n'))) return `That's only the last part: ${got.length ? 'the newest errors' : 'nothing'}. Without \`--since\`, \`tail\` looks back ten minutes. Two hours is \`--since 2h\` (or \`--since 120m\`).`;
        if (got.length > want.length) return 'That goes back more than two hours: it has errors from before 13:00. Two hours is `--since 2h`.';
        return null;
      },
      success: 'Six errors in two hours, from both servers. One at 13:20 that nobody mentioned, and then a pattern from 14:12 on: database timeouts, and a deck that can\'t be found. The servers are only half the story: the sign-up emails come from a Lambda function.',
    },
    {
      id: 'patterns',
      kind: 'try',
      title: 'Filter patterns: words, phrases, OR, NOT, and JSON',
      minutes: 15,
      body: `A filter pattern is a little search language of its own, the same one CloudWatch uses in several places (metric filters, subscription filters, Live Tail in the console). The CloudWatch Logs user guide describes these forms for logs that are plain text:

| Pattern | Matches the events that |
|---|---|
| \`ERROR\` | contain \`ERROR\` |
| \`ERROR database\` | contain both: several terms all have to be there |
| \`"not found"\` | contain that exact phrase. Quotes are also needed for a term with anything but letters and digits in it |
| \`?ERROR ?WARN\` | contain either one: \`?\` means "any of these" |
| \`ERROR -database\` | contain \`ERROR\` and not \`database\`: \`-\` leaves out |
| \`%timeout|unreachable%\` | match a regular expression, written between two \`%\` |

Two rules from the guide to know: the patterns are **case sensitive**, and \`?\` terms can't be combined with other terms. In \`?ERROR ?WARN REQUEST\`, the guide says, the two \`?\` terms are ignored and only \`REQUEST\` counts.

In the terminal, the pattern is one argument, so put it in quotes. A pattern with a phrase in double quotes goes in single quotes:

\`\`\`bash
aws logs tail ${WEB} --since 2h --format short --filter-pattern '"not found"'
\`\`\`

\`\`\`bash
aws logs tail ${WEB} --since 2h --format short --filter-pattern "?ERROR ?WARN"
\`\`\`

### Logs that are JSON

The sign-up function doesn't write plain text. Each line it prints is a small JSON object:

\`\`\`bash
aws logs tail ${SIGNUP} --since 3h --format short
\`\`\`

Among them are Lambda's own lines: \`START\`, \`END\` and \`REPORT\` for each invocation (how long it ran, and how much memory it used). The function's lines have a \`level\`, a \`msg\` and sometimes a \`code\`. For logs like these, a pattern can look **inside** the JSON: it goes in braces, and \`$.\` followed by a name points at a field:

| Pattern | Matches the events whose |
|---|---|
| \`{ $.level = "ERROR" }\` | field \`level\` is \`ERROR\` |
| \`{ $.level != "INFO" }\` | field \`level\` isn't \`INFO\` |
| \`{ $.code >= 500 }\` | field \`code\` is a number of at least 500 |
| \`{ $.level = "ERROR" && $.code = 554 }\` | both are true. \`||\` means either |
| \`{ $.msg = "mail*" }\` | \`msg\` starts with "mail": \`*\` is a wildcard |

A line that isn't JSON at all, such as \`START RequestId: ...\`, never matches a JSON pattern. The whole pattern has \`$\` and double quotes in it, so it goes in single quotes:

\`\`\`bash
aws logs tail ${SIGNUP} --since 3h --format short --filter-pattern '{ $.code >= 500 }'
\`\`\`

\`--format json\` prints each JSON message spread over several lines, which is easier to read by eye.

> **Why not just \`ERROR\`?** Try it on this group. One of the lines it finds is a warning whose text happens to contain the word ERROR. A term matches the text anywhere in the line. A JSON pattern matches the one field you mean.`,
      task: `Show the events of \`${SIGNUP}\` from the **last 3 hours** whose **\`level\` is \`ERROR\`**, using a JSON filter pattern.`,
      hint: `\`aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.level = "ERROR" }'\`. Single quotes around the whole pattern, double quotes around ERROR.`,
      solution: `aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.level = "ERROR" }'`,
      scenario: () => world(),
      check: ({ result, aws }) => {
        const reads = runs(result.command, /\baws\b[^|;&]*\blogs\s+(tail|filter-log-events)\b/) && lastIs(aws, 'logs', ['tail', 'filter-log-events']);
        if (!reads || !result.command.includes(SIGNUP) || result.status !== 0) return null;
        const out = result.stdout;
        const refused = (out.match(/mail server refused the message/g) || []).length;
        if (out.includes('mail server answered ERROR 421')) return 'One of those lines is a warning (`"level":"WARN"`) that has the word ERROR in its text. A term matches the text anywhere. Match the field instead: `--filter-pattern \'{ $.level = "ERROR" }\'`.';
        if (/(START|END|REPORT) RequestId/.test(out) || /welcome email sent/.test(out)) return 'Every event came back: the pattern didn\'t filter. Write it in single quotes, with the braces: `\'{ $.level = "ERROR" }\'`.';
        if (refused === 1 && !/--since/.test(result.command)) return 'Only the newest one: without `--since`, `tail` looks back ten minutes. Ask for three hours: `--since 3h`.';
        if (refused === 2) {
          if (!/\$\.level/.test(argOf(lastCall(aws), 'filter-pattern') ?? '')) return 'Those are the two errors. Find them by the field the task names: `{ $.level = "ERROR" }`.';
          return true;
        }
        if (!refused && /level/.test(result.command)) return 'Nothing matched. Check the pattern letter by letter: braces, then `$.level`, then `=`, then `"ERROR"` in capitals, inside single quotes.';
        return null;
      },
      success: 'Two sign-ups at 14:38 and 14:56 failed: the mail server refused the message (code 554). The warning at 14:40 was a retry that worked. That is the difference between finding a word and finding a field.',
    },
    {
      id: 'times',
      kind: 'try',
      title: 'Times in milliseconds: filter-log-events',
      minutes: 15,
      body: `\`aws logs tail\` is made for people. For a script there's the command it's built on, **\`aws logs filter-log-events\`**: the same search, with an answer in JSON that \`--query\` can pick from, like every other \`aws\` command. Its events have a \`message\`, a \`timestamp\`, the \`logStreamName\`, an \`ingestionTime\` (when CloudWatch received it) and an \`eventId\`.

\`\`\`bash
aws logs filter-log-events --log-group-name ${WEB} --filter-pattern ERROR --query "events[].[logStreamName, message]" --output text
\`\`\`

That is every error the group has kept, yesterday's too. To ask for a time window there are \`--start-time\` and \`--end-time\`, and here the command is strict: both take **a number of milliseconds since January 1, 1970, UTC**, the way CloudWatch Logs writes its times. No "1h", no dates.

### Milliseconds from \`date\`

\`date +%s\` prints the **seconds** since 1970 (the "epoch"). Milliseconds are that times 1000, which Bash's arithmetic does:

\`\`\`bash
now=$(date +%s)
echo "$now seconds, $((now * 1000)) milliseconds"
\`\`\`

"One hour ago" is where the two families of \`date\` disagree again, as in Tutorial 6. Linux says \`date -d "1 hour ago"\`, a Mac says \`date -v-1H\` (\`H\` for hours, \`M\` for minutes, \`d\` for days). Try one and fall back to the other:

\`\`\`bash
since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)
start=$((since * 1000))
echo "$start"
\`\`\`

(You could also write \`$((now - 3600))\`. For "one hour ago" that's the same number. For "a month ago" it isn't, which is why the habit is to ask \`date\`.)

> **The classic mistake: seconds where milliseconds are expected.** CloudWatch Logs reads \`--start-time 1796047200\` as 1,796,047,200 milliseconds: about three weeks into January 1970. There's no error. You simply get every event the group has, as if you had asked for no time window at all.

### Pages, and what the command line does about them

A search can find more events than fit in one answer. The service answers in **pages** (at most 10,000 events or 1 MB each), and the command line asks for the next page by itself until there are none left, so you get them all. Two options take over when you want less:

- \`--max-items 50\`: stop after 50 events. The answer then has a \`NextToken\`.
- \`--starting-token <that NextToken>\`: carry on from there in the next command.

\`\`\`bash
aws logs filter-log-events --log-group-name ${WEB} --max-items 2 --query "{messages: events[].message, next: NextToken}"
\`\`\`

For a report you want everything, so you leave both out. One more thing from the reference: with \`--output text\`, \`--query\` is applied to each page separately. A query that picks a field from \`events\`, as all of these do, gives the same lines either way.

### One message per line

\`--query "events[].message" --output text\` puts all the messages on **one** line, with tabs between them: text output prints a list of plain values that way. Put the field in square brackets, \`events[].[message]\`, and each event becomes a list of its own, which text output prints on a line of its own. That's the shape \`wc -l\` and \`sort | uniq -c\` want.`,
      task: `Put the time **one hour ago, in milliseconds**, in a variable called \`start\` (worked out by \`date\`). Then use \`filter-log-events\` with \`--start-time "$start"\` to print the **message** of each event of \`${WEB}\` with the word **ERROR** since then, **one per line**.`,
      hint: `\`since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)\`, \`start=$((since * 1000))\`, then \`aws logs filter-log-events --log-group-name ${WEB} --start-time "$start" --filter-pattern ERROR --query "events[].[message]" --output text\`.`,
      solution: `since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)\nstart=$((since * 1000))\naws logs filter-log-events --log-group-name ${WEB} --start-time "$start" --filter-pattern ERROR --query "events[].[message]" --output text`,
      scenario: () => world(),
      check: ({ shell, result, history, aws }) => {
        if (!runs(result.command, /\bfilter-log-events\b/) || !result.command.includes(WEB)) return null;
        const target = NOW_MS - 36e5;
        const start = Number(shell.vars.start);
        if (shell.vars.start === undefined) return 'Keep the start time in a variable called `start`, and pass it on: `--start-time "$start"`.';
        if (Number.isNaN(start) || !String(shell.vars.start).trim()) return `\`start\` is "${shell.vars.start}". \`--start-time\` takes a whole number: milliseconds since 1970, worked out with \`date +%s\` and \`$(( ... * 1000 ))\`.`;
        if (Math.abs(start * 1000 - target) <= 5 * 6e4) return `\`start\` is ${start}: seconds. CloudWatch Logs wants milliseconds: \`start=$((since * 1000))\`.`;
        if (Math.abs(start - target) > 5 * 6e4) return `\`start\` is ${start}, which isn't one hour ago (that would be about ${target}). Work it out from \`date\`: one hour ago in seconds, times 1000.`;
        const typedIn = history.some((h) => /(^|[\s;])start=\d{6,}/.test(h.command)) && !history.some((h) => /\bdate\b/.test(h.command));
        if (typedIn) return 'The number is right for now, but it was typed in. Have `date` work it out, so the same lines still mean "an hour ago" tomorrow.';
        if (!/--start-time/.test(result.command)) return 'Now pass it to the search: `--start-time "$start"`.';
        if (result.status !== 0 || !lastIs(aws, 'logs', 'filter-log-events')) return null;
        const passed = Number(argOf(lastCall(aws), 'start-time'));
        if (passed !== start) return `\`start\` is right, but the search was given \`--start-time ${argOf(lastCall(aws), 'start-time')}\`${passed > 0 && passed < 1e11 ? ', a number of seconds' : ''}. Pass the variable itself: \`--start-time "$start"\`.`;
        const want = eventsIn(WEB, target, (m) => m.includes('ERROR')).map(([, m]) => m);
        const got = result.stdout.trim().split('\n').filter(Boolean);
        if (JSON.stringify(got) === JSON.stringify(want)) return true;
        if (got.length === 1 && got[0].split('\t').length === want.length) return 'All five messages are there, on one line with tabs between them. One per line: `--query "events[].[message]"`, with square brackets around `message`.';
        if (got.some((l) => /^(INFO|WARN)/.test(l))) return 'INFO and WARN lines are in there. Add `--filter-pattern ERROR`.';
        if (/[{[]/.test(result.stdout)) return 'The messages are in there, wrapped in JSON. Add `--query "events[].[message]" --output text`.';
        if (got.length && got.every((l) => want.includes(l))) return null;
        return 'Print only the message of each event: `--query "events[].[message]" --output text`.';
      },
      success: 'Five errors in the last hour on the web servers: three database timeouts and two missing decks. The 13:20 error is outside the window, as it should be. You now have every piece of the report: a time in milliseconds, a pattern, and one message per line.',
    },
    {
      id: 'report',
      kind: 'try',
      title: 'The report: every group, counted and ranked',
      minutes: 25,
      body: `\`errors-report.sh\` is in the editor. It reads the three log groups, counts each one's errors in the last hour, adds them up, and ranks the messages seen most often. Read it from the top: most of it is things you know.

- **\`WATCH\`** is the list of groups, one per line, each with the pattern that finds its errors, separated by \`|\`. The web servers write plain text, the two functions write JSON. \`WATCH="\${WATCH:-$DEFAULT_WATCH}"\` takes that list unless a \`WATCH\` was given in front of the command: in the Build step you'll point the script at a group of your own without editing it.
- **The loop** reads that list with \`while IFS='|' read -r group pattern\`: \`IFS='|'\` makes \`read\` split each line at the \`|\`, so a pattern with spaces in it arrives whole. \`<<< "$WATCH"\` hands the text to the loop (a here-string: the text after \`<<<\` becomes the loop's input).
- **\`count_group\`** prints one number. The loop catches it with \`n=$(count_group ...)\`, inside an \`if\`, so a group that can't be read costs that group and not the rest: Tutorial 5's rule.
- **The messages** go into a file as well, \`/tmp/errors-report.txt\`, to be ranked at the end with the pipeline from Tutorial 2. (The next steps will have things to say about that file.)
- **\`MINUTES\`** is the first argument, 60 when there is none. The \`case\` refuses anything that isn't a whole number, with exit code 2: \`''\` is an empty argument, and \`*[!0-9]*\` is any text with a character that isn't a digit.

### A rule to know before TODO 2

Tutorial 5 showed that \`set -e\` is switched off inside a function called in an \`if\` test or before \`||\`. There's another place: **inside \`$( )\`**. In Bash 5.2, a command substitution runs with \`set -e\` off. See it:

\`\`\`bash
bash -c 'set -e; x=$(false; echo "carried on"); echo "x is: $x"'
\`\`\`

\`count_group\` runs inside \`$( )\`. So when its \`aws\` command fails (a log group that was deleted, a sign-in that expired), nothing stops it: without help it would carry on, find no messages, print \`0\`, and the report would say "no errors" for a group it never read. A report that can say "0" when it means "I don't know" is worse than no report. That's why TODO 2 ends with \`|| return 1\`.

### The three TODOs

**TODO 1:** \`start\`, as in the last step, but \`MINUTES\` minutes ago: \`-v-"$MINUTES"M\` on a Mac, \`-d "$MINUTES minutes ago"\` on Linux.

**TODO 2:** the \`filter-log-events\` call, with the group, the start time and the pattern from the function's arguments, one message per line, and \`|| return 1\`. Split a long line with \`\\\` at the end of the first part.

**TODO 3:** the three messages seen most often, with their counts: Tutorial 2's \`sort | uniq -c | sort -rn | head -3\`, reading \`"$tmp"\`.`,
      task: 'Finish the three TODOs in `errors-report.sh` and run it. It should print one line per log group (`<group>: <number of errors in the last hour>`), then `Total: <sum>`, then the three most frequent messages under `Most frequent:`, each with its count. A group that can\'t be read must be reported with ✗ and end the script with exit code 1.',
      hint: `TODO 1: \`since=$(date -u -v-"$MINUTES"M +%s 2> /dev/null || date -u -d "$MINUTES minutes ago" +%s)\` and \`start=$((since * 1000))\`. TODO 2: \`messages=$(aws logs filter-log-events --log-group-name "$group" --start-time "$start" --filter-pattern "$pattern" --query "events[].[message]" --output text) || return 1\`. TODO 3: \`sort "$tmp" | uniq -c | sort -rn | head -3\`.`,
      solution: REPORT_SOLUTION,
      files: [{ path: SCRIPT, starter: REPORT_STARTER, executable: true, runCommand: `./${SCRIPT}`, runLabel: `Run ./${SCRIPT}` }],
      scenario: () => world(),
      check: ({ fs, history }) => {
        if (!ran(history, SCRIPT)) return null;
        const script = fileText(fs, SCRIPT);
        const t = trial(script);
        const problem = unreadable(t) || reportProblems(t);
        if (problem) return problem;
        const top = ranking(t.stdout);
        if (!top.length) return 'The counts are right. Now TODO 3: under `Most frequent:`, the three messages seen most often, each with its count: `sort "$tmp" | uniq -c | sort -rn | head -3`.';
        if (top.length > 3) return `Three lines under \`Most frequent:\`, not ${top.length}: end the pipeline with \`head -3\`.`;
        if (top.every((l) => /^1\s/.test(l))) return 'Every message is counted once: `uniq -c` only merges identical lines that are next to each other. Sort first: `sort "$tmp" | uniq -c | sort -rn`.';
        if (!/^3\s+ERROR database timeout after 5000 ms$/.test(top[0])) return 'The most frequent message, the database timeout (3 times), should come first: sort the counts as numbers, largest first, with `sort -rn`.';
        if (t.status !== 0) return `The report is right, and the script ended with exit code ${t.status}. When every group was read it should end with 0: keep the end of the script as it was.`;
        // Another afternoon: the reminders function was deleted, and its log group with it
        const gone = trial(script, { situation: { change: (g) => { delete g[REMINDERS]; } } });
        if (countLine(gone.stdout, REMINDERS, 0) && /\blocal\s+(\w+=\S*\s+)*messages=\$\(/.test(code(script))) return `That's right for today. Then I deleted the log group \`${REMINDERS}\`, and the report said \`${REMINDERS}: 0\`. The \`|| return 1\` never ran: in \`local messages=$(...)\` the exit code is the one of \`local\`, which worked. Keep \`local messages\` on a line of its own (as the starter had it) and write \`messages=$(aws ...) || return 1\`.`;
        if (countLine(gone.stdout, REMINDERS, 0)) return `That's right for today. Then I deleted the log group \`${REMINDERS}\`, and the report said \`${REMINDERS}: 0\`: "no errors" for a group it couldn't read. Inside \`$( )\` set -e is off, so the function has to say it failed: end the \`aws\` line with \`|| return 1\`.`;
        if (gone.status !== 1 || !/✗.*studyapp-reminders/.test(gone.stderr)) return `With the group \`${REMINDERS}\` deleted, the report should carry on with the others, print \`✗ ${REMINDERS}: could not be read\` and end with exit code 1. Keep the \`if\` in the loop and the end of the script as they were.`;
        // Two hours later, with a new error, and a report over two hours
        const later = trial(script, { situation: { now: '2026-11-30T17:00:00Z', change: (g) => { g[WEB].streams['studyapp-web-2'].push(['2026-11-30T16:30:00Z', DB_TIMEOUT]); } } });
        if (!countLine(later.stdout, WEB, 1) || !countLine(later.stdout, SIGNUP, 0)) return 'That\'s right at 15:00. Then I ran it at 17:00, with one new error at 16:30, and the counts were off. The start time has to be worked out by `date` each time the script runs.';
        const twoHours = trial(script, { command: `./${SCRIPT} 120` });
        if (!countLine(twoHours.stdout, WEB, 6)) return `\`./${SCRIPT} 120\` should count two hours (6 errors in ${WEB}, with the one at 13:20). Use \`$MINUTES\` in the \`date\` line, not a fixed hour.`;
        if (ranking(twoHours.stdout).length !== 3) return `Over two hours there are four different error messages, and \`Most frequent:\` should list three of them: end the pipeline with \`head -3\`.`;
        return true;
      },
      success: 'Seven errors in the last hour: five on the web servers, two in the sign-up function, none in the reminders. The database timeout leads with three. Run it with `120` for two hours, or `abc` to see exit code 2. Then one question: who reads this report at three in the morning?',
    },
    {
      id: 'metric',
      kind: 'try',
      title: 'A number CloudWatch can watch: put-metric-data',
      minutes: 15,
      body: `The report prints \`Total: 7\` to whoever is looking. Nobody is looking at three in the morning. What you want is for **CloudWatch** to look, every few minutes, and to raise the alarm when the number goes up. CloudWatch can't read your report, but it can watch a **metric**: a series of numbers over time, which you send it.

That's the difference between grepping and measuring. A count printed to a terminal is gone when the terminal closes. A metric is kept, drawn as a graph in the console, and an **alarm** can watch it and act on its own.

### What a metric is made of

| Part | Here | Meaning |
|---|---|---|
| namespace | \`StudyCards\` | a folder of metrics, your own. AWS's services use names that start with \`AWS/\` (\`AWS/EC2\`); the reference says not to use that start for yours |
| metric name | \`Errors\` | what is measured |
| dimension | \`App=studyapp\` | a name and a value that say which thing it is about. Each different set of dimensions is a separate metric |
| value | \`7\` | the number |
| unit | \`Count\` | what the number counts (\`Count\`, \`Seconds\`, \`Bytes\`, \`Percent\`, ...) |

Send one value with **\`aws cloudwatch put-metric-data\`** (it answers with nothing):

\`\`\`text
aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors \\
  --dimensions App=studyapp --unit Count --value 7
\`\`\`

If the metric doesn't exist yet, CloudWatch creates it. Then ask for it back, as statistics over a period (here the sum per hour). These options take times in ISO 8601, in UTC:

\`\`\`text
aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors \\
  --dimensions Name=App,Value=studyapp --statistics Sum --period 3600 \\
  --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z
\`\`\`

> **Look at \`--dimensions\` twice.** \`put-metric-data\` writes a dimension as \`App=studyapp\`. \`get-metric-statistics\`, \`list-metrics\` and \`put-metric-alarm\` write it \`Name=App,Value=studyapp\`. The CloudWatch user guide points this out itself. And a metric is found only with **exactly** the dimensions it was sent with.

On a real account, a new metric can take up to 2 minutes to show in \`get-metric-statistics\` and up to 15 minutes to appear in \`aws cloudwatch list-metrics\`. Here it's at once.

### Send zero too

When an hour has no errors, the script should still send \`0\`. The user guide suggests that for anything that reports on health: for an alarm, "no data" and "no errors" are different things, and a script that only speaks when something is wrong can't be told apart from a script that stopped running.

### The alarm

An alarm watches one metric and compares it with a threshold, period after period. "More than 0 errors in 5 minutes" is:

\`\`\`text
aws cloudwatch put-metric-alarm --alarm-name studycards-errors \\
  --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp \\
  --statistic Sum --period 300 --evaluation-periods 1 \\
  --threshold 0 --comparison-operator GreaterThanThreshold \\
  --treat-missing-data notBreaching
\`\`\`

A new alarm starts in the state \`INSUFFICIENT_DATA\` and moves to \`OK\` or \`ALARM\` once it has looked at data. \`--treat-missing-data\` says what a period with no data counts as. \`notBreaching\` (fine) is right for a metric that is sent only when something goes wrong. This report sends a number every run, 0 included, so a period with no data means it stopped or couldn't read a group. On a real project, use \`breaching\` so that silence raises the alarm too. In the Build step you'll use \`notBreaching\`, so the alarm settles once you stop sending. An alarm can also **act** when it goes to \`ALARM\`: send an email or a text through Amazon SNS (\`--alarm-actions\` with a topic's ARN). In the Build step you'll create this alarm on your own account and watch it change. (This practice account keeps alarms, but never checks them: they stay \`INSUFFICIENT_DATA\`.)

The next version of \`errors-report.sh\` has the \`put-metric-data\` lines built in. First, do it by hand.`,
      task: `Run \`./${SCRIPT}\` to see today's total. Publish it as **one data point**: namespace \`StudyCards\`, metric name \`Errors\`, dimension \`App=studyapp\`, unit \`Count\`. Then read it back with \`get-metric-statistics\` (statistic \`Sum\`, period 3600 seconds, from 14:00 to 16:00 UTC today).`,
      hint: `\`aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 7\`, then \`aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistics Sum --period 3600 --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z\`.`,
      solution: `./${SCRIPT}\naws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 7\naws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistics Sum --period 3600 --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z`,
      scenario: () => world({ files: { [SCRIPT]: runnable(REPORT_SOLUTION) } }),
      check: ({ aws, history, result }) => {
        const sent = aws.metrics.filter((m) => m.points.length);
        if (!sent.length) return null;
        const ours = sent.filter((m) => m.namespace === 'StudyCards' && m.name === 'Errors');
        if (!ours.length) {
          const m = sent[0];
          if (m.name === 'Errors') return `The metric went to the namespace \`${m.namespace}\`. Send it to \`StudyCards\`, written exactly like that: the alarm in the Build step looks for it there.`;
          return `CloudWatch now has a metric called \`${m.name}\`. The task asks for \`Errors\`, in the namespace \`StudyCards\`.`;
        }
        const right = ours.find((m) => m.dimensions.length === 1 && m.dimensions[0].Name === 'App' && m.dimensions[0].Value === 'studyapp');
        if (!right) {
          const d = ours[0].dimensions.map((x) => `${x.Name}=${x.Value}`).join(',') || 'no dimension';
          return `The data point was sent with ${d === 'no dimension' ? 'no dimension' : `the dimension \`${d}\``}. Each set of dimensions is a separate metric, and the one asked for is exactly \`App=studyapp\`: \`--dimensions App=studyapp\`.`;
        }
        const values = right.points.map((p) => p.v);
        if (!values.includes(7)) return `The value sent was ${values.join(', ')}. The report says \`Total: 7\` today: send \`--value 7\`.`;
        if (!right.points.some((p) => p.v === 7 && p.unit === 'Count')) return 'Send it with its unit: `--unit Count`. A metric sent without a unit has the unit `None`, and data points with different units are counted separately.';
        const readBack = history.filter((h) => runs(h.command, /\baws\b[^|;&]*\bcloudwatch\s+get-metric-statistics\b/) && /\bSum\b/.test(h.command));
        if (!readBack.some((h) => /\b7(\.0)?\b/.test(h.stdout))) {
          // Read back, but more than one point was sent (a wrong value first, or 7 twice): Sum adds them all
          const sum = readBack.length && readBack[readBack.length - 1].stdout.match(/"Sum": (\d+(?:\.\d+)?)|^\s*(\d+(?:\.\d+)?)\s*$/m);
          if (sum && right.points.length > 1) return `The sum read back is ${sum[1] ?? sum[2]}: CloudWatch keeps every data point sent (${values.join(' and ')} here), and Sum adds them up. Click "Reset the practice server" under the terminal, then send 7 once and read it back.`;
          if (/get-metric-statistics/.test(result.command) && /"Datapoints": \[\]/.test(result.stdout)) return 'The answer has no data points. Check that the dimensions are written `Name=App,Value=studyapp` here, and that the time window, 14:00 to 16:00 UTC, includes 15:00, when you sent it.';
          return 'Sent. Now read it back: `aws cloudwatch get-metric-statistics` with `--statistics Sum --period 3600` and the time window from 14:00 to 16:00 UTC today.';
        }
        return true;
      },
      success: 'CloudWatch now holds the number, with a time and a unit. Run the report again in five minutes and send the new total, and the graph has two points. That\'s a job for the script, and for a scheduler, which brings two new problems.',
    },
    {
      id: 'cleanup',
      kind: 'try',
      title: 'Clean up on every exit: mktemp and trap',
      minutes: 20,
      body: `The report runs from cron every few minutes, with nobody watching. Look at how it treats its file:

\`\`\`text
tmp=/tmp/errors-report.txt
: > "$tmp"
...
rm -f "$tmp"
\`\`\`

Three things are wrong with those lines.

1. **The name is the same for everyone.** \`/tmp\` is shared by every account on the machine. Two runs at once write into the same file, and another account can create a file of that name before your script does. The GNU coreutils manual calls predictable names like this "a race condition" an attacker can use (a race: two things happen at once, and the result depends on which comes first).
2. **The file stays behind** whenever the script doesn't reach its last line: \`set -e\` stopped it, someone pressed Ctrl+C, the system stopped it with \`kill\`. That file holds lines from your logs, which can contain user names, addresses and worse.
3. **\`rm\` on the last line is a hope, not a cleanup.** It runs only on the one path where nothing went wrong.

### mktemp: a new file nobody can guess

\`mktemp\` creates a new, empty file with a random name, readable and writable by you only (mode 600), and prints its name:

\`\`\`bash
tmp=$(mktemp)
echo "$tmp"
ls -l "$tmp"
\`\`\`

It goes into the folder named by \`$TMPDIR\`, or \`/tmp\` when that isn't set. \`mktemp -d\` creates a folder instead (mode 700), for a script that needs several files. Both work the same on Linux and on a Mac (Apple's manual adds that a plain \`mktemp\` there uses a temporary folder the system keeps for your account). Avoid \`mktemp -t\` in scripts that run on both: it means different things on the two.

### trap: run this when the script ends

\`trap 'commands' EXIT\` tells Bash: whenever this shell ends, run these commands first. *Whenever* is the point: at the last line, at an \`exit\`, and when \`set -e\` stops the script. Watch it in a small script:

\`\`\`bash
cat > demo.sh <<'EOF'
set -e
tmp=$(mktemp)
trap 'rm -f "$tmp"; echo "removed $tmp"' EXIT
echo "working"
false
echo "never printed"
EOF
bash demo.sh
echo "exit code: $?"
\`\`\`

\`false\` failed, \`set -e\` ended the script, the trap ran, and the exit code is still 1: the trap doesn't change it, unless it calls \`exit\` itself.

Three rules that matter:

- **Single quotes.** \`trap 'rm -f "$tmp"' EXIT\` keeps \`$tmp\` as text until the trap runs. With double quotes, \`$tmp\` would be filled in when the \`trap\` line runs, and with \`set -u\` before \`tmp\` is set, that line itself stops the script.
- **One trap per signal.** A second \`trap ... EXIT\` replaces the first. Put everything the cleanup needs in one trap. \`trap -p\` prints the traps that are set.
- **\`set -e\` is still on inside the trap.** If a command in it fails, the trap stops there, and the script ends with that command's code, not its own. So clean up with commands that can't fail: \`rm -f\` (with \`-f\`, a file that is already gone is not an error).

\`\`\`bash
bash -c 'set -e; trap "echo cleaning; false; echo not reached" EXIT; echo "the work went fine"'
echo "exit code: $?"
\`\`\`

The work went fine, and the exit code is 1, because the trap's \`false\` failed.

### Ctrl+C and kill

Pressing **Ctrl+C** sends the script a **signal** called \`INT\` (interrupt). \`kill\` sends \`TERM\` (terminate) unless you name another. A script that doesn't trap them ends at once. Bash 5.2 still runs the EXIT trap first, and the script ends with the code 128 + the signal's number: **130** for INT (2), **143** for TERM (15):

\`\`\`bash
bash -c 'trap "echo cleanup ran" EXIT; kill -INT $$; echo "never printed"'
echo "exit code: $?"
\`\`\`

(\`kill -INT $$\` is the script sending Ctrl+C to itself: \`$$\` is the number of the running shell, its *process ID*.)

You can also trap INT and TERM yourself: to say something before stopping. Your trap then **replaces** the stopping, so it has to end with \`exit\`, or the script carries on after Ctrl+C as if nothing happened:

\`\`\`bash
bash -c 'trap "echo caught it" INT; kill -INT $$; echo "and carried on"'
\`\`\`

With \`exit 130\` in it, the trap ends the script, the EXIT trap still runs (an \`exit\` always runs it), and the code tells whatever started the script what happened.

One signal can't be trapped at all: \`kill -9\` (\`KILL\`) ends a process with no cleanup. Use it only on something that doesn't answer a plain \`kill\`.`,
      task: 'In `errors-report.sh`: (1) replace the fixed file name with a new file from `mktemp`; (2) make the script remove it however it ends; (3) on Ctrl+C (INT) print `Interrupted: the report is incomplete` to the error stream and exit 130, and on kill (TERM) the same with 143. The report itself, and the metric lines that are new in this version, stay as they are.',
      hint: 'Replace the two lines `tmp=/tmp/errors-report.txt` and `: > "$tmp"` with `tmp=$(mktemp)`, then `trap \'rm -f "$tmp"\' EXIT`, then `trap \'echo "Interrupted: the report is incomplete" >&2; exit 130\' INT` and the same for `TERM` with `143`. The `rm -f "$tmp"` near the end can go.',
      solution: CLEANUP_SOLUTION,
      files: [{ path: SCRIPT, starter: CLEANUP_STARTER, executable: true, runCommand: `./${SCRIPT}`, runLabel: `Run ./${SCRIPT}` }],
      scenario: () => world(),
      check: ({ fs, history }) => {
        if (!ran(history, SCRIPT)) return null;
        const script = fileText(fs, SCRIPT);
        const t = trial(script);
        const problem = unreadable(t) || reportProblems(t);
        if (problem) return problem;
        if (t.status !== 0) return `The script ended with exit code ${t.status}${t.stderr.trim() ? `, saying: "${t.stderr.trim().split('\n')[0]}"` : ''}. On an afternoon when everything can be read it should end with 0.`;
        if (!published(t.aws).length) return 'The report no longer publishes its total. Keep the `aws cloudwatch put-metric-data` lines as they were.';
        if (/\/tmp\/errors-report\.txt/.test(code(script))) return 'The script still writes `/tmp/errors-report.txt`, a name every run and every account shares. TODO 1: `tmp=$(mktemp)`.';
        if (!/\bmktemp\b/.test(code(script))) return 'Make the file with `mktemp` (TODO 1): `tmp=$(mktemp)`.';
        const left = leftovers(t.shell);
        if (left.length) return `After a run that went well, \`${left[0]}\` is still there. ${t.shell.fs.isDir(left[0]) ? '`rm -f` doesn\'t remove a folder: make a file with `mktemp` (no `-d`).' : 'Remove it in a trap: `trap \'rm -f "$tmp"\' EXIT`.'}`;
        // Ctrl+C while the second log group is being read
        const ctrlC = trial(script, { interrupt: during(2) });
        const leftC = leftovers(ctrlC.shell);
        if (leftC.length) return `I pressed Ctrl+C while the second log group was being read, and \`${leftC[0]}\` was left behind. The cleanup belongs in a trap that runs however the script ends: \`trap 'rm -f "$tmp"' EXIT\`.`;
        if (published(ctrlC.aws).length || /^Total:/m.test(ctrlC.stdout)) return 'After Ctrl+C the script carried on: it went on to the other groups and printed a total, with one group unread. A trap on INT replaces the stopping, so end it with `exit 130`.';
        if (ctrlC.status !== 130) return `After Ctrl+C the script ended with exit code ${ctrlC.status}. It should be 130 (128 + 2, the number of INT): end the INT trap with \`exit 130\`.`;
        if (!/Interrupted/.test(ctrlC.stderr)) return 'After Ctrl+C the script stopped and cleaned up. It should also say so: the INT trap prints `Interrupted: the report is incomplete` to the error stream (`>&2`) before `exit 130`.';
        if (/Interrupted/.test(ctrlC.stdout)) return 'The "Interrupted" line went to the normal output. Send it to the error stream: `>&2`.';
        // kill (TERM) during the first group
        const killed = trial(script, { interrupt: during(1, 'TERM') });
        if (leftovers(killed.shell).length) return `When the script was stopped with \`kill\` (TERM), \`${leftovers(killed.shell)[0]}\` was left behind. The EXIT trap should remove it.`;
        if (killed.status !== 143 || !/Interrupted/.test(killed.stderr)) return `Stopped with \`kill\`, the script ended with exit code ${killed.status}${/Interrupted/.test(killed.stderr) ? '' : ' and said nothing'}. Trap TERM like INT: the same message to the error stream, then \`exit 143\`.`;
        // A group that can't be read: exit 1, and still nothing left behind
        const gone = trial(script, { situation: { change: (g) => { delete g[REMINDERS]; } } });
        if (gone.status !== 1 || leftovers(gone.shell).length) return 'With a log group that can\'t be read, the script should end with exit code 1 and leave nothing in /tmp. Keep the end of the script as it was.';
        return true;
      },
      success: 'Now the file has a name nobody can guess, and it\'s gone however the script ends: at the last line, at `exit 1`, when `set -e` stops it, after Ctrl+C and after `kill`. Only `kill -9` can still leave it, and then the file waits for the system\'s own cleanup of temporary files. One problem is left: two runs at the same time.',
    },
    {
      id: 'lock',
      kind: 'try',
      title: 'One run at a time: a lock with mkdir',
      minutes: 20,
      body: `In Tutorial 1 you scheduled a script with cron. The report will run every five minutes:

\`\`\`text
*/5 * * * * /home/learner/errors-report.sh 5 >> /home/learner/errors-report.log 2>&1
\`\`\`

Most days a run takes a few seconds. On a bad day, CloudWatch answers slowly, the run takes six minutes, and cron starts the next one on top of it. Now two runs publish the same five minutes, the alarm sees the errors twice, and on a really bad day, runs pile up faster than they finish.

The usual answer is a **lock**: something the first run takes, and the second finds taken.

### Why mkdir

The lock has to be taken in **one step that either works or fails**. "Look whether the lock is there, then make it" is two steps, and two runs can both look, both see nothing, and both make it. \`mkdir\` is one step: it creates the folder, or it fails because the folder is already there. The coreutils manual relies on exactly that: "mkdir will fail if the target already exists".

\`\`\`bash
mkdir /tmp/demo.lock && echo "got it"
mkdir /tmp/demo.lock; echo "exit code: $?"
rmdir /tmp/demo.lock
\`\`\`

So the test *is* the action:

\`\`\`text
if ! mkdir "$LOCK" 2> /dev/null; then
  echo "Another run is still going (lock: $LOCK)" >&2
  exit 3
fi
\`\`\`

\`2> /dev/null\` hides \`mkdir\`'s own message, because the script says it better.

### Remove it, but only if it's yours

The lock has to go when the run ends, however it ends: that's the EXIT trap from the last step. The order matters. A run that **didn't** get the lock must not remove it: that lock belongs to the run that is still going, and removing it would let a third run start beside it. So the trap that removes the lock is set **after** \`mkdir\` worked. A second \`trap ... EXIT\` replaces the first, so the new one removes both:

\`\`\`text
trap 'rm -f "$tmp"; rmdir "$LOCK"' EXIT
\`\`\`

Where does the lock live? In \`\${TMPDIR:-/tmp}\`, like the temporary file: \`$TMPDIR\` if it's set, \`/tmp\` otherwise. It's a folder, so \`rmdir\` removes it, and refuses if something was put inside it.

Two warnings. On a server other accounts use, anyone can make a folder in \`/tmp\` with that name and block the report; the coreutils manual says a predictable \`mkdir\` name "allows for denial of service attacks". So there, put the lock in a folder only you can write to (\`LOCK="$HOME/.errors-report.lock"\`). And \`$TMPDIR\` can differ between a run from cron and a run from your terminal: then the two use different locks and can overlap. A lock somewhere fixed, such as your home folder, is the same for both.

### When the lock stays behind

After \`kill -9\`, or a power cut, nothing removes the lock, and every run from then on stops with "another run is still going". That's why the message names the lock: a person reads it, checks that nothing is running (\`ps aux | grep errors-report\` on a real machine: \`ps aux\` lists every running process), and removes it with \`rmdir\`. A script that removes "old" locks by itself can be written, and is easy to get wrong.

### On Linux there's also flock

Linux servers have \`flock\`, from util-linux, the standard Linux tools. It locks a file for as long as a command runs, and by default waits until the lock is free. For a cron line on a Linux server it's the simplest tool:

\`\`\`text
*/5 * * * * flock -n /tmp/errors-report.flock /home/ec2-user/errors-report.sh 5
\`\`\`

\`-n\` means "fail at once if the lock is taken, don't wait". \`flock\` is not part of macOS, which is why the script itself uses \`mkdir\`: it works on both.

### Exit codes, in the header

The script now ends in six different ways, and the comment at its top lists them: 0, 1, 2, 3, 130 and 143. Whatever runs it (cron's log, a monitoring tool, another script) can tell "nothing to report" from "couldn't read a group" from "skipped, another run is going" without reading a word.`,
      task: `Finish the two TODOs in \`errors-report.sh\`: take the lock \`$LOCK\` with \`mkdir\`; when that fails, print a line that names the lock to the error stream and exit with code 3, leaving the lock alone; once the run holds the lock, make the EXIT trap remove it too.`,
      hint: 'TODO 1: `if ! mkdir "$LOCK" 2> /dev/null; then echo "Another run is still going (lock: $LOCK)" >&2; exit 3; fi`. TODO 2, right after it: `trap \'rm -f "$tmp"; rmdir "$LOCK"\' EXIT`.',
      solution: REPORT_FINAL,
      files: [{ path: SCRIPT, starter: LOCK_STARTER, executable: true, runCommand: `./${SCRIPT}`, runLabel: `Run ./${SCRIPT}` }],
      scenario: () => world(),
      check: ({ fs, history }) => {
        if (!ran(history, SCRIPT)) return null;
        const script = fileText(fs, SCRIPT);
        const t = trial(script);
        const problem = unreadable(t) || reportProblems(t);
        if (problem) return problem;
        if (t.status !== 0) return `The script ended with exit code ${t.status}${t.stderr.trim() ? `, saying: "${t.stderr.trim().split('\n')[0]}"` : ''}. With no other run going it should end with 0.`;
        if (t.shell.fs.exists(LOCK_DIR)) return `After a run that went well, the lock \`${LOCK_DIR}\` is still there, so the next run would refuse to start. Remove it in the EXIT trap: \`trap 'rm -f "$tmp"; rmdir "$LOCK"' EXIT\`, after the \`mkdir\`.`;
        if (!/\bmkdir\b[^\n]*\$\{?LOCK\b/.test(code(script))) return 'Take the lock with `mkdir "$LOCK"` (TODO 1).';
        if (leftovers(t.shell).length) return `After a run that went well, \`${leftovers(t.shell)[0]}\` is still in /tmp. The EXIT trap should remove the file and the lock: \`trap 'rm -f "$tmp"; rmdir "$LOCK"' EXIT\`.`;
        // Another run is going: its lock is there
        const busy = trial(script, { before: (shell) => shell.fs.mkdir(LOCK_DIR) });
        if (logsCalls(busy.aws).length || published(busy.aws).length) return 'I started the script while another run held the lock, and it went ahead and read the logs anyway. When `mkdir` fails, stop: `exit 3`. (`mkdir -p` never fails for a folder that\'s there, so it can\'t be the lock.)';
        if (!busy.shell.fs.exists(LOCK_DIR)) return 'I started the script while another run held the lock. It stopped, and on its way out it removed the other run\'s lock. Set the trap that removes the lock only after `mkdir` worked: a run that didn\'t get the lock must leave it alone.';
        if (busy.status !== 3) return `With the lock taken, the script stopped (good) with exit code ${busy.status}. Use 3, as the header says: whatever started it can then tell "skipped" from "failed".`;
        if (!busy.stderr.includes(LOCK_DIR) && !busy.stderr.includes('$LOCK')) return `With the lock taken, the script should say so on the error stream and name the lock (\`$LOCK\`, here \`${LOCK_DIR}\`), so a person knows what to remove if no run is going.`;
        if (busy.stdout.trim()) return 'With the lock taken, the message should go to the error stream (`>&2`), not the normal output.';
        if (leftovers(busy.shell, [LOCK_DIR]).length) return `With the lock taken, the script stopped, and left \`${leftovers(busy.shell, [LOCK_DIR])[0]}\` behind. Keep the EXIT trap that removes \`$tmp\` before the \`mkdir\`.`;
        // Ctrl+C in the middle: the lock goes too
        const ctrlC = trial(script, { interrupt: during(2) });
        if (ctrlC.shell.fs.exists(LOCK_DIR)) return 'I pressed Ctrl+C in the middle of a run, and the lock stayed behind: every run after it would refuse to start. The EXIT trap has to remove the lock too.';
        if (ctrlC.status !== 130 || leftovers(ctrlC.shell).length) return `After Ctrl+C the script should end with exit code 130 and leave nothing in /tmp. Keep the traps from the last step.`;
        // The terminal closed in the middle (HUP, which no trap here catches): only the EXIT trap runs
        const hup = trial(script, { interrupt: during(2, 'HUP') });
        if (hup.shell.fs.exists(LOCK_DIR)) return 'I closed the terminal in the middle of a run (that sends the signal HUP, which the script doesn\'t trap), and the lock stayed behind. The EXIT trap runs however the script ends: remove the lock there, `trap \'rm -f "$tmp"; rmdir "$LOCK"\' EXIT`, right after the `mkdir`.';
        // The test and the action must be one step
        if (!/(\bif\s+!?\s*mkdir\b|\bmkdir\b[^\n]*(\|\||&&))/.test(code(script))) return 'It works, one run after another. But "look first, then mkdir" is two steps, and two runs can both look before either one makes the folder. Let `mkdir` be the test: `if ! mkdir "$LOCK" 2> /dev/null; then ... fi`.';
        // Two runs in a row: the second must not be refused
        const twice = trial(script, { command: `./${SCRIPT}; ./${SCRIPT}` });
        if (twice.status !== 0) return 'Two runs one after the other: the second should find the lock free, because the first removed it.';
        return true;
      },
      success: 'Now cron can start the report every five minutes, and a slow run simply makes the next one step aside with exit code 3. The script tells the truth to people (the report and its messages), to programs (six exit codes) and to CloudWatch (a metric only when every group was read).',
    },
    {
      id: 'retention',
      kind: 'try',
      title: 'Keep logs as long as you need them: retention',
      minutes: 10,
      body: `Logs cost money twice: once when they arrive (**ingestion**, per GB), and every month for as long as they're kept (**storage**, per GB a month). How long is that? Unless you say otherwise: **forever**. That's the default for a new log group, Lambda's included, and it's why old AWS accounts sometimes pay more for logs nobody reads than for the servers that wrote them.

At the time of writing (November 2026), the AWS Free Tier includes 5 GB of log data a month (ingestion, storage and the data that Logs Insights queries scan, together), and the rest is billed per GB at the prices on the [CloudWatch pricing page](https://aws.amazon.com/cloudwatch/pricing/). A small app stays inside that. A busy one, or a forgotten debug setting, does not.

### Retention

The setting is called **retention**, and it belongs to the log group: events older than that many days are deleted.

\`\`\`text
aws logs put-retention-policy --log-group-name /studyapp/web --retention-in-days 30
\`\`\`

Only certain numbers are allowed: 1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288 and 3653. \`10\` is refused. To go back to "never expire" there's \`aws logs delete-retention-policy\`. Check the result in the \`retentionInDays\` of each group:

\`\`\`bash
aws logs describe-log-groups --query "logGroups[].[logGroupName, retentionInDays]" --output text
\`\`\`

\`None\` means no retention is set: kept forever.

Three details from the user guide:

- **Deletion isn't instant.** Events usually go within 72 hours after they pass the retention, and stop counting toward storage costs once they're marked for deletion.
- **\`storedBytes\`** in \`describe-log-groups\` is how much a group holds now. Sort your groups by it to find the expensive ones.
- **An account-level retention policy**, if your organisation sets one, overrides what you set on a group. \`describe-log-groups\` then shows the policy's retention and its name.

How long is right? Long enough to investigate a problem someone reports late. Two weeks to a month is common for app logs; logs you must keep for audits have rules of their own, often for years, often somewhere cheaper (Amazon S3).`,
      task: `Give the three log groups a retention: **30 days** for \`${WEB}\`, **14 days** for both Lambda groups. Then print each group's name and its retention, one group per line.`,
      hint: `Three \`aws logs put-retention-policy --log-group-name ... --retention-in-days ...\` (or a \`for\` loop over the two Lambda groups), then \`aws logs describe-log-groups --query "logGroups[].[logGroupName, retentionInDays]" --output text\`.`,
      solution: `aws logs put-retention-policy --log-group-name ${WEB} --retention-in-days 30\nfor g in ${SIGNUP} ${REMINDERS}; do aws logs put-retention-policy --log-group-name "$g" --retention-in-days 14; done\naws logs describe-log-groups --query "logGroups[].[logGroupName, retentionInDays]" --output text`,
      scenario: () => world(),
      check: ({ aws, result }) => {
        const days = (name) => aws.logGroupOf(name)?.retention ?? null;
        const set = [WEB, SIGNUP, REMINDERS].filter((g) => days(g) !== null);
        if (!set.length) return null;
        if (days(WEB) !== 30) return days(WEB) === null ? `\`${WEB}\` still keeps its events forever. Give it 30 days.` : `\`${WEB}\` keeps its events for ${days(WEB)} days. The task asks for 30.`;
        const lambda = [SIGNUP, REMINDERS].find((g) => days(g) !== 14);
        if (lambda) return days(lambda) === null ? `\`${lambda}\` still keeps its events forever. Give both Lambda groups 14 days.` : `\`${lambda}\` keeps its events for ${days(lambda)} days. Both Lambda groups get 14.`;
        if (!runs(result.command, /\baws\b[^|;&]*\bdescribe-log-groups\b/) || !lastIs(aws, 'logs', 'describe-log-groups') || result.status !== 0) return 'All three are set. Now show them: `aws logs describe-log-groups --query "logGroups[].[logGroupName, retentionInDays]" --output text`.';
        // text or table output: the words of each line, without the table's | borders
        const lines = result.stdout.trim().split('\n').map((l) => l.replace(/\|/g, ' ').trim().split(/\s+/));
        const shown = (group, n) => lines.some((words) => words.length === 2 && words.includes(group) && words.includes(String(n)));
        if (!(shown(WEB, 30) && shown(SIGNUP, 14) && shown(REMINDERS, 14))) return 'Print each group on a line of its own, its name and then its retention: `--query "logGroups[].[logGroupName, retentionInDays]" --output text`.';
        return true;
      },
      success: 'From now on, events older than a month (two weeks for the functions) go away by themselves, and so does what they cost. Put the same line in the setup script of every new log group, and it\'s never forgotten.',
    },
    {
      id: 'on-aws',
      kind: 'read',
      title: 'Beyond the terminal: Logs Insights, Live Tail, and what this script doesn\'t do',
      minutes: 10,
      body: `### CloudWatch Logs Insights

\`filter-log-events\` finds lines. When the question is "how many, per hour, per server?", CloudWatch has a query language for logs: **Logs Insights**. In the console it's *CloudWatch* → *Logs Insights*: pick one or more log groups, a time range, and write a query such as:

\`\`\`text
filter @message like /ERROR/
| stats count(*) by bin(1h)
\`\`\`

\`@message\` is the event's text, \`filter ... like /.../\` keeps the matching ones, and \`stats count(*) by bin(1h)\` counts them per hour. From the command line it takes two steps: \`aws logs start-query\` returns a \`queryId\`, and \`aws logs get-query-results --query-id ...\` fetches the results once the query has finished. Mind one difference: \`start-query\` takes its \`--start-time\` and \`--end-time\` in **seconds** since 1970, not milliseconds like \`filter-log-events\`. Queries are billed by the amount of log data they scan, so give them the shortest time range that answers the question. (This practice account doesn't have Logs Insights: try it in the console of your own.)

### Live Tail

In the console, **Live Tail** shows new log events as they arrive, filtered and highlighted: the \`--follow\` of the console. It's billed per minute of use (at the time of writing, the Free Tier includes 1,800 minutes a month). Stop a session when you're done looking.

### Things this tutorial left out

- **Metric filters.** CloudWatch Logs can count matching events itself and turn the count into a metric, without a script. If all you want is "errors per five minutes", that's the managed way. Your script still earns its place when the count needs logic: several groups, a report for people, a rule of your own.
- **The CloudWatch agent's configuration**, which decides which files a server sends. Its own guide covers it.
- **Dashboards**, which put metrics and log queries on one page in the console.
- **Running the report on AWS itself.** The script needs credentials that don't expire after a few hours. On an EC2 server, that's an IAM role (Tutorial 7), with permission for \`logs:FilterLogEvents\` on the groups and \`cloudwatch:PutMetricData\`.

### What the practice account left out

It searches with the filter-pattern forms of this tutorial (terms, phrases, \`?\`, \`-\`, \`%regex%\` and JSON), and not the space-delimited form (\`[ip, user, ...]\`). It answers in one page, keeps the events you send at once, and never checks alarms. A real \`filter-log-events\` can need a moment before new events show up, and an error message can name the thing that's missing more precisely than the practice account does.

> **For the Developer Associate exam:** know log groups, log streams and retention (the default is never expire); that \`put-metric-data\` publishes custom metrics in your own namespace, with dimensions that are part of the metric's identity, at standard (1 minute) or high (1 second) resolution; that metrics can't be deleted and expire 15 months after their last data point; that an alarm starts in \`INSUFFICIENT_DATA\`, and that \`TreatMissingData\` decides what a period without data counts as; and that Logs Insights queries logs with a query language and is billed by the data scanned.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A Lambda function called `signup` prints a line. Where does it end up, if the function\'s role allows it?', options: ['In `/var/log/lambda.log` on the function\'s server, which you read over SSH like any other log file', 'In the log group `/aws/lambda/signup`, in a stream of the copy of the function that ran', 'Nowhere: Lambda keeps no logs', 'Only in the invoke command\'s answer'], answer: 1, explain: 'Lambda sends what the function prints to `/aws/lambda/<function name>`. Each copy (execution environment) writes a stream of its own. The role needs `logs:CreateLogGroup`, `logs:CreateLogStream` and `logs:PutLogEvents`.' },
        { q: 'You run `aws logs filter-log-events --log-group-name app --start-time $(date +%s)`. What do you get?', options: ['The events of the last second', 'An error: --start-time takes a date such as 2026-11-30T14:00:00Z, not a number', 'Nothing: the time is in the future', 'Every event: the seconds are read as milliseconds, in January 1970'], answer: 3, explain: '`--start-time` takes milliseconds since 1970. A number of seconds is a thousand times too small, and no error says so. Multiply by 1000.' },
        { q: 'Which filter pattern finds the JSON events whose `level` is `ERROR`, and not a warning whose text mentions ERROR?', options: ['`ERROR`', '`{ $.level = "ERROR" }`', '`"level" ERROR`', '`?ERROR ?level`'], answer: 1, explain: 'A term matches the text anywhere in the event. A JSON pattern, in braces, compares one field.' },
        { q: '`trap \'rm -f "$tmp"\' EXIT` is set, and then `set -e` stops the script at a failed command. What happens?', options: ['The trap runs and removes the file; the exit code stays the failed command\'s', 'The trap doesn\'t run: set -e ends the script at once, before any trap gets a turn', 'The trap runs, and the exit code becomes 0', 'The script carries on after the trap'], answer: 0, explain: 'The EXIT trap runs however the shell ends. It doesn\'t change the exit code unless it calls `exit` itself, or a command in it fails.' },
        { q: 'A script has `trap \'echo "caught"\' INT` and nothing else. You press Ctrl+C in the middle. What happens?', options: ['It prints "caught", then stops with exit code 130, as Ctrl+C always does', 'It stops without printing anything', 'It prints "caught" and carries on with the next command', 'Ctrl+C can\'t be trapped'], answer: 2, explain: 'A trap replaces what the signal would have done. To stop, the trap has to say so: `trap \'echo "caught" >&2; exit 130\' INT`.' },
        { q: 'Why does the lock use `if ! mkdir "$LOCK"` and not `if [ -d "$LOCK" ]` followed by `mkdir "$LOCK"`?', options: ['`mkdir` is faster than `[ -d ]`, which matters when cron starts runs every minute', '`[ -d ]` doesn\'t work on folders', 'Checking first is not allowed under `set -e`', 'Two runs can both check before either makes the folder; `mkdir` checks and makes in one step, and fails if the folder is there'], answer: 3, explain: 'A lock must be taken in one step that either works or fails. `mkdir` is such a step: it fails when the target already exists.' },
        { q: 'The report couldn\'t read one of its log groups. What should it do with the total?', options: ['Skip publishing, report the group with ✗ and exit with code 1', 'Publish it anyway: most of it is right', 'Publish 0', 'Publish the total of the last run, so the graph has no gap in it'], answer: 0, explain: 'A total that is too low tells the alarm all is well. Publishing nothing leaves a gap, which an alarm set to treat missing data as `breaching` reports. The exit code tells the scheduler something went wrong.' },
        { q: 'You published a custom metric by mistake. How do you get rid of it?', options: ['`aws cloudwatch delete-metric`', 'You can\'t. Stop sending: it expires 15 months after its last point', 'Delete its namespace', 'Set its retention to 1 day with `put-retention-policy`, as for a log group'], answer: 1, explain: 'CloudWatch metrics can\'t be deleted. Once you stop sending, it no longer appears in `list-metrics` after two weeks, and it expires 15 months after its last data point. A metric costs money only in hours when data is sent to it, so stopping is enough.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'b8-group-stream', front: 'Log group, log stream, log event', back: 'An **event** is one line: a timestamp and a message. A **stream** is the events of one source, in time order. A **group** holds streams that share retention and permissions.', tags: ['cloudwatch logs'], difficulty: 'easy' },
        { id: 'b8-lambda-logs', front: 'Where a Lambda function\'s logs go', back: 'The log group `/aws/lambda/<function name>`, one stream per execution environment. Its role needs `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents` (in `AWSLambdaBasicExecutionRole`).', tags: ['lambda', 'cloudwatch logs'], difficulty: 'medium' },
        { id: 'b8-tail', front: 'The last 2 hours of a log group\'s errors, short format', back: '`aws logs tail GROUP --since 2h --format short --filter-pattern ERROR`', hint: 'without --since: 10 minutes', tags: ['aws logs'], difficulty: 'easy' },
        { id: 'b8-patterns', front: 'Filter patterns: both words, either word, one but not the other, a JSON field', back: '`ERROR database` · `?ERROR ?WARN` · `ERROR -database` · `{ $.level = "ERROR" }`. Case sensitive.', tags: ['filter patterns'], difficulty: 'medium' },
        { id: 'b8-ms', front: 'One hour ago in milliseconds, on a Mac and on Linux', back: '`since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)`, then `start=$((since * 1000))`', hint: 'filter-log-events wants ms; start-query wants seconds', tags: ['date', 'aws logs'], difficulty: 'hard' },
        { id: 'b8-lines', front: 'One message per line from filter-log-events', back: '`--query "events[].[message]" --output text` — the square brackets around `message` give each event its own line', tags: ['query'], difficulty: 'medium' },
        { id: 'b8-metric', front: 'Publish the number 7 as a custom metric', back: '`aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 7`', hint: 'elsewhere dimensions are Name=App,Value=studyapp', tags: ['cloudwatch'], difficulty: 'medium' },
        { id: 'b8-mktemp-trap', front: 'A temporary file that is removed however the script ends', back: '`tmp=$(mktemp)` then `trap \'rm -f "$tmp"\' EXIT` — single quotes, so `$tmp` is read when the trap runs', tags: ['mktemp', 'trap'], difficulty: 'medium' },
        { id: 'b8-signals', front: 'Exit codes after Ctrl+C and after kill, and how to trap them', back: '130 (INT, 2) and 143 (TERM, 15): 128 + the signal\'s number. `trap \'echo "Interrupted" >&2; exit 130\' INT` — a trap that doesn\'t `exit` lets the script carry on. `kill -9` can\'t be trapped.', tags: ['trap', 'exit codes'], difficulty: 'hard' },
        { id: 'b8-lock', front: 'Make sure only one run of a script goes at a time', back: '`if ! mkdir "$LOCK" 2> /dev/null; then echo "another run is going" >&2; exit 3; fi`, then `trap \'...; rmdir "$LOCK"\' EXIT` — after the mkdir, never before. On Linux: `flock -n`.', tags: ['locks', 'trap'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 45,
      body: `Run the finished \`errors-report.sh\` against a log group of your own: you create it, write a few events into it, count them, publish the count as a metric, put an alarm on it, and delete everything at the end. No server and no Lambda function are needed. You need the AWS command line and the admin sign-in from *Start here*. Every command runs on your own computer: a Mac, Linux, or Ubuntu on Windows (WSL).

1. **The project folder.** The button at the bottom of this page downloads the finished script. Make the folder and move the downloaded \`errors-report.sh\` into it, then make it runnable:

\`\`\`sh
mkdir -p ~/aws-study-projects/bash/errors-report
cd ~/aws-study-projects/bash/errors-report
chmod +x errors-report.sh
\`\`\`

2. **Your Region and a log group.** Use the Region of your sign-in; if the second line prints an empty line, run \`export AWS_REGION=us-east-1\` and carry on. If you open a new terminal later, run that \`export\` line again and \`cd\` back into your project folder: a new terminal forgets both. The group gets a retention of one day from the start, so even a forgotten group cleans itself out:

\`\`\`sh
export AWS_REGION=$(aws configure get region)
echo "$AWS_REGION"
aws logs create-log-group --log-group-name /study/errors-practice
aws logs put-retention-policy --log-group-name /study/errors-practice --retention-in-days 1
aws logs create-log-stream --log-group-name /study/errors-practice --log-stream-name laptop
\`\`\`

\`export\` matters here: the script is a program of its own, and it only sees exported variables (Tutorial 5).

3. **Write four events.** Each one is a timestamp in milliseconds and a message. The events of one call must be in time order, so each gets one millisecond more:

\`\`\`sh
now=$(( $(date +%s) * 1000 ))
aws logs put-log-events --log-group-name /study/errors-practice --log-stream-name laptop --log-events "timestamp=$now,message=INFO started" "timestamp=$((now + 1)),message=ERROR database timeout" "timestamp=$((now + 2)),message=ERROR database timeout" "timestamp=$((now + 3)),message=ERROR deck not found"
\`\`\`

The answer may contain a \`nextSequenceToken\`. The reference says the sequence token is now ignored, so you never pass it back. If the answer has \`rejectedLogEventsInfo\`, some events were too old or too new to be taken: check that you multiplied by 1000. (Don't put a comma inside a message in this short form: commas separate the fields.)

4. **Read them back**, the way the lesson did:

\`\`\`sh
aws logs tail /study/errors-practice --since 1h --format short
aws logs tail /study/errors-practice --since 1h --format short --filter-pattern ERROR
\`\`\`

If nothing shows yet, wait a minute and try again: new events can take a moment to be searchable. The events are kept for a day (the retention), so \`--since 1h\` still finds them later.

5. **Run the report on your group.** \`WATCH\` in front of the command replaces the list of groups for that one run:

\`\`\`sh
WATCH='/study/errors-practice|ERROR' ./errors-report.sh 120; echo "exit code: $?"
\`\`\`

It should say \`/study/errors-practice: 3\`, \`Total: 3\`, and rank the database timeout first, with exit code 0. That run also published \`3\` to the metric \`Errors\` in the namespace \`StudyCards\`.

6. **The exit codes.** Wrong usage, a group that isn't there, and a run while another one "holds" the lock:

\`\`\`sh
./errors-report.sh abc; echo "exit code: $?"
WATCH='/study/no-such-group|ERROR' ./errors-report.sh 120; echo "exit code: $?"
mkdir "\${TMPDIR:-/tmp}/errors-report.lock"
WATCH='/study/errors-practice|ERROR' ./errors-report.sh 120; echo "exit code: $?"
rmdir "\${TMPDIR:-/tmp}/errors-report.lock"
\`\`\`

2, then 1 (with ✗ and no metric), then 3. The last line gives the lock back.

7. **Ctrl+C.** Run the report on your group again, this time on a line of its own, so that the next block can read its exit code:

\`\`\`sh
WATCH='/study/errors-practice|ERROR' ./errors-report.sh 120
\`\`\`

Press Ctrl+C while it waits for AWS (each group takes a second or two; if it finishes first, run it again). It should print \`Interrupted: the report is incomplete\` and exit with 130. Then check that nothing was left behind:

\`\`\`sh
echo "exit code: $?"
ls -d "\${TMPDIR:-/tmp}/errors-report.lock"
\`\`\`

\`ls\` should answer that there is no such file: the trap removed the lock.

8. **The metric, and an alarm on it.** Read the metric back (allow up to two minutes after step 5), then create the alarm from the lesson:

\`\`\`sh
aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistics Sum --period 300 --start-time "$(date -u -v-1H +%Y-%m-%dT%H:%M:%SZ 2> /dev/null || date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%SZ)" --end-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
aws cloudwatch put-metric-alarm --alarm-name studycards-errors-practice --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistic Sum --period 300 --evaluation-periods 1 --threshold 0 --comparison-operator GreaterThanThreshold --treat-missing-data notBreaching
aws cloudwatch describe-alarms --alarm-names studycards-errors-practice --query "MetricAlarms[].[AlarmName, StateValue]" --output text
\`\`\`

The alarm starts as \`INSUFFICIENT_DATA\`. Run the report once more (step 5), then ask again within five minutes: it should say \`ALARM\`, because the last five minutes had a total above 0. If it already went back to \`OK\`, the history shows the change:

\`\`\`sh
aws cloudwatch describe-alarm-history --alarm-name studycards-errors-practice --history-item-type StateUpdate --query "AlarmHistoryItems[].HistorySummary" --output text
\`\`\`

In the console, *CloudWatch* → *Alarms* shows the same, with a graph. This alarm has no action, so nobody is notified: adding an SNS topic with your email is the next step on a real project.

9. **Clean up.** The alarm and the log group are deleted by hand; the metric can't be:

\`\`\`sh
aws cloudwatch delete-alarms --alarm-names studycards-errors-practice
aws logs delete-log-group --log-group-name /study/errors-practice
aws logs describe-log-groups --log-group-name-prefix /study --query "logGroups[].logGroupName" --output text
aws cloudwatch describe-alarms --alarm-name-prefix studycards --query "MetricAlarms[].AlarmName" --output text
\`\`\`

The last two commands should print nothing. **The metric** \`StudyCards\` / \`Errors\` stays: CloudWatch metrics can't be deleted. Once no data is sent, \`list-metrics\` stops showing it after two weeks, and it expires 15 months after its last data point. It costs nothing in the hours when nothing is sent to it.

10. **Push \`errors-report.sh\` to GitHub** with a README that shows a report, the six exit codes, and the cron line you would use. The script holds no account number and no keys.

**Cost.** At the time of writing (November 2026), the AWS Free Tier includes 5 GB of CloudWatch log data a month, 10 custom metrics and 10 alarm metrics, so this exercise costs nothing on most accounts. Beyond the Free Tier, a custom metric costs about 30 US cents a month, billed by the hour only in hours when data is sent, and a standard alarm about 10 cents a month; today's prices are on the [CloudWatch pricing page](https://aws.amazon.com/cloudwatch/pricing/). What costs money is an alarm, or a busy log group with no retention, that nobody deleted.

**Schedule it** only if you have log groups worth watching: \`crontab -e\`, the line from the lock step with your own path and minutes, \`WATCH=...\` in front of the command if needed, and a line \`PATH=/usr/local/bin:/usr/bin:/bin\` above it so cron finds \`aws\`. The sign-in from *Start here* expires after a few hours: a job that runs all day needs credentials of its own, such as an IAM role on an EC2 server (Tutorial 7).`,
      downloads: [
        { label: 'Download errors-report.sh', filename: SCRIPT, content: () => REPORT_FINAL },
      ],
      checklist: [
        'I created a log group with a retention of one day, and wrote four events into it with timestamps in milliseconds',
        'The report counted 3 errors in my group, ranked them, and ended with exit code 0',
        'I saw exit codes 2, 1 and 3, and after Ctrl+C the lock was gone',
        'The metric Errors showed my count, and the alarm went from INSUFFICIENT_DATA to ALARM',
        'I deleted the alarm and the log group, and the last two commands of step 9 printed nothing',
        'errors-report.sh is on GitHub',
      ],
    },
  ],
};

export default tutorial;
