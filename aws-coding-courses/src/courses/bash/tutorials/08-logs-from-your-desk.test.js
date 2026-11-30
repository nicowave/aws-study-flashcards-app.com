// Tutorial 8's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (doing nothing, the starter, the
// classic mistakes) and right answers written in other styles, which must.
// Each case: [step id, what it is, the verdict expected, the commands or the file's text].
import { describe, it, expect } from 'vitest';
import { Shell } from '../../../engine/shell/shell';
import tutorial, * as T from './08-logs-from-your-desk';

const { WEB, SIGNUP, REMINDERS, STREAM } = T;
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

// An editor step: the file goes into a fresh practice account and the Run button's command runs
const edited = (id, text, command) => {
  const s = step(id);
  const shell = new Shell(s.scenario());
  const [file] = s.files;
  shell.fs.write(file.path, text);
  shell.fs.node(file.path).mode = 0o755;
  const result = shell.run(command || file.runCommand);
  return judge(s, shell, result);
};

const NAMES = '--query "logStreams[].logStreamName" --output text';
const SINCE = 'since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)';
const MS = 'start=$((since * 1000))';
const FLE = `aws logs filter-log-events --log-group-name ${WEB} --start-time "$start" --filter-pattern ERROR`;
const JSON_ERROR = `'{ $.level = "ERROR" }'`;
const PUT = 'aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --unit Count';
const GET = 'aws cloudwatch get-metric-statistics --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --statistics Sum --period 3600 --start-time 2026-11-30T14:00:00Z --end-time 2026-11-30T16:00:00Z';
const SHOW = 'aws logs describe-log-groups --query "logGroups[].[logGroupName, retentionInDays]" --output text';
const KEEP = (group, days) => `aws logs put-retention-policy --log-group-name ${group} --retention-in-days ${days}`;

const TERMINAL = [
  // ---------------- streams
  ['streams', 'solution', 'PASS', step('streams').solution],
  ['streams', 'do nothing', 'NULL', 'ls'],
  ['streams', 'mistake: the default order (by name)', 'FAIL', `aws logs describe-log-streams --log-group-name ${SIGNUP} ${NAMES}`],
  ['streams', 'mistake: --descending alone', 'FAIL', `aws logs describe-log-streams --log-group-name ${SIGNUP} --descending ${NAMES}`],
  ['streams', 'mistake: oldest first', 'FAIL', `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime ${NAMES}`],
  ['streams', 'mistake: JSON', 'FAIL', `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime --descending --query "logStreams[].logStreamName"`],
  ['streams', 'mistake: the times too', 'FAIL', `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime --descending --query "logStreams[].[logStreamName, lastEventTimestamp]" --output text`],
  ['streams', 'mistake: the web group', 'FAIL', `aws logs describe-log-streams --log-group-name ${WEB} --order-by LastEventTime --descending ${NAMES}`],
  ['streams', 'mistake: prefix with LastEventTime is refused', 'NULL', `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime --descending --log-stream-name-prefix 2026/11/30 ${NAMES}`],
  ['streams', 'names typed by hand', 'NULL', `echo "${STREAM.early} ${STREAM.late} ${STREAM.older}"`],
  ['streams', 'names typed by hand after a command that only looks like aws', 'NULL', `: aws logs describe-log-streams; echo "${STREAM.early} ${STREAM.late} ${STREAM.older}"`],
  ['streams', 'style: = signs, options in front, [*]', 'PASS', `aws --output text logs describe-log-streams --log-group-name=${SIGNUP} --order-by=LastEventTime --descending --query "logStreams[*].logStreamName"`],
  ['streams', 'style: sorted in the query', 'PASS', `aws logs describe-log-streams --log-group-name ${SIGNUP} --query "reverse(sort_by(logStreams, &lastEventTimestamp))[].logStreamName" --output text`],
  ['streams', 'style: one per line', 'PASS', `aws logs describe-log-streams --log-group-name ${SIGNUP} --order-by LastEventTime --descending --query "logStreams[].[logStreamName]" --output text`],
  // ---------------- tail
  ['tail', 'solution', 'PASS', step('tail').solution],
  ['tail', 'do nothing', 'NULL', 'ls'],
  ['tail', 'mistake: error in lower case', 'FAIL', `aws logs tail ${WEB} --since 2h --format short --filter-pattern error`],
  ['tail', 'mistake: no --since (ten minutes)', 'FAIL', `aws logs tail ${WEB} --format short --filter-pattern ERROR`],
  ['tail', 'mistake: a whole day', 'FAIL', `aws logs tail ${WEB} --since 1d --format short --filter-pattern ERROR`],
  ['tail', 'mistake: the detailed format', 'FAIL', `aws logs tail ${WEB} --since 2h --filter-pattern ERROR`],
  ['tail', 'mistake: no filter', 'FAIL', `aws logs tail ${WEB} --since 2h --format short`],
  ['tail', 'mistake: grep instead of a filter pattern', 'FAIL', `aws logs tail ${WEB} --since 2h --format short | grep ERROR`],
  ['tail', 'mistake: 2 with no unit (refused)', 'NULL', `aws logs tail ${WEB} --since 2 --format short --filter-pattern ERROR`],
  ['tail', 'style: 120m, options first', 'PASS', `aws logs tail --since 120m --filter-pattern ERROR --format short ${WEB}`],
  ['tail', 'style: a time instead', 'PASS', `aws logs tail ${WEB} --since 2026-11-30T13:00:00Z --format short --filter-pattern ERROR`],
  ['tail', 'style: the term as a quoted phrase', 'PASS', `aws logs tail ${WEB} --since 2h --format short --filter-pattern '"ERROR"'`],
  // ---------------- patterns
  ['patterns', 'solution', 'PASS', step('patterns').solution],
  ['patterns', 'do nothing', 'NULL', 'ls'],
  ['patterns', 'mistake: the term ERROR (finds the warning too)', 'FAIL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern ERROR`],
  ['patterns', 'mistake: no pattern', 'FAIL', `aws logs tail ${SIGNUP} --since 3h`],
  ['patterns', 'mistake: no --since', 'FAIL', `aws logs tail ${SIGNUP} --filter-pattern ${JSON_ERROR}`],
  ['patterns', 'mistake: error in lower case', 'FAIL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.level = "error" }'`],
  ['patterns', 'mistake: no quotes around the pattern (refused)', 'NULL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern { $.level = "ERROR" }`],
  ['patterns', 'mistake: the right lines through the code field', 'FAIL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.code = 554 }'`],
  ['patterns', 'the right lines typed by hand, in an echo', 'NULL', `echo "aws logs tail ${SIGNUP} \\$.level ${'mail server refused the message '.repeat(2)}"`],
  ['patterns', 'the right lines typed by hand after a colon', 'NULL', `: aws logs tail ${SIGNUP} '$.level'; echo "mail server refused the message"; echo "mail server refused the message"`],
  ['patterns', 'mistake: the phrase "ERROR" (finds the warning too)', 'FAIL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern '"ERROR"'`],
  ['patterns', 'mistake: level is not INFO (finds the warning too)', 'FAIL', `aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.level != "INFO" }'`],
  ['patterns', 'style: the value without quotes', 'PASS', `aws logs tail ${SIGNUP} --since 3h --filter-pattern '{ $.level = ERROR }'`],
  ['patterns', 'style: filter-log-events, JSON format', 'PASS', `aws logs filter-log-events --log-group-name ${SIGNUP} --filter-pattern ${JSON_ERROR} --query "events[].message"`],
  ['patterns', 'style: double quotes with escapes, --format json', 'PASS', `aws logs tail ${SIGNUP} --since 3h --format json --filter-pattern "{ \\$.level = \\"ERROR\\" }"`],
  ['patterns', 'style: no spaces, a whole day', 'PASS', `aws logs tail ${SIGNUP} --since 1d --format short --filter-pattern '{$.level="ERROR"}'`],
  // ---------------- times
  ['times', 'solution', 'PASS', step('times').solution.split('\n')],
  ['times', 'do nothing', 'NULL', 'ls'],
  ['times', 'mistake: seconds', 'FAIL', [SINCE, 'start=$since', `${FLE} --query "events[].[message]" --output text`]],
  ['times', 'mistake: the number typed in', 'FAIL', ['start=1796047200000', `${FLE} --query "events[].[message]" --output text`]],
  ['times', 'mistake: start made, not passed', 'FAIL', [SINCE, MS, `aws logs filter-log-events --log-group-name ${WEB} --filter-pattern ERROR --query "events[].[message]" --output text`]],
  ['times', 'mistake: all on one line', 'FAIL', [SINCE, MS, `${FLE} --query "events[].message" --output text`]],
  ['times', 'mistake: no pattern', 'FAIL', [SINCE, MS, `aws logs filter-log-events --log-group-name ${WEB} --start-time "$start" --query "events[].[message]" --output text`]],
  ['times', 'mistake: JSON', 'FAIL', [SINCE, MS, `${FLE} --query "events[].message"`]],
  ['times', 'mistake: an ISO time (refused)', 'FAIL', ['start=2026-11-30T14:00:00Z', `${FLE} --query "events[].[message]" --output text`]],
  ['times', 'mistake: start in ms, but $since passed', 'FAIL', [SINCE, MS, `aws logs filter-log-events --log-group-name ${WEB} --start-time "$since" --filter-pattern ERROR --query "events[].[message]" --output text`]],
  ['times', 'style: GNU date +%s%3N (milliseconds)', 'PASS', ['start=$(date -u -d "1 hour ago" +%s%3N)', `${FLE} --query "events[].[message]" --output text`]],
  ['times', 'style: the tabs turned into lines with tr', 'PASS', [SINCE, MS, `${FLE} --query "events[].message" --output text | tr '\\t' '\\n'`]],
  ['times', 'style: Linux only, one line, jq', 'PASS', [`start=$(( $(date -d "1 hour ago" +%s) * 1000 )); ${FLE} | jq -r '.events[].message'`]],
  ['times', 'style: seconds minus 3600, then 000', 'PASS', ['start="$(( $(date +%s) - 3600 ))000"', `aws logs filter-log-events --log-group-name ${WEB} --start-time $start --filter-pattern ERROR --query "events[*].[message]" --output text`]],
  // ---------------- metric
  ['metric', 'solution', 'PASS', step('metric').solution.split('\n')],
  ['metric', 'do nothing', 'NULL', 'ls'],
  ['metric', 'mistake: Name=,Value= in put-metric-data (two dimensions, Name and Value)', 'FAIL', 'aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions Name=App,Value=studyapp --unit Count --value 7'],
  ['metric', 'mistake: the wrong value', 'FAIL', [`${PUT} --value 5`, GET]],
  ['metric', 'mistake: no unit', 'FAIL', ['aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions App=studyapp --value 7', GET]],
  ['metric', 'mistake: another namespace', 'FAIL', 'aws cloudwatch put-metric-data --namespace studycards --metric-name Errors --dimensions App=studyapp --unit Count --value 7'],
  ['metric', 'mistake: no dimension', 'FAIL', ['aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --unit Count --value 7', GET]],
  ['metric', 'mistake: the dimension in lower case', 'FAIL', 'aws cloudwatch put-metric-data --namespace StudyCards --metric-name Errors --dimensions app=studyapp --unit Count --value 7'],
  ['metric', 'mistake: an AWS/ namespace (refused)', 'NULL', 'aws cloudwatch put-metric-data --namespace AWS/StudyCards --metric-name Errors --dimensions App=studyapp --unit Count --value 7'],
  ['metric', 'sent, not read back', 'FAIL', `${PUT} --value 7`],
  ['metric', 'sent, the read-back typed by hand', 'FAIL', [`${PUT} --value 7`, 'echo get-metric-statistics Sum 7']],
  ['metric', 'mistake: sent twice, the sum is 14', 'FAIL: The sum read back is 14', [`${PUT} --value 7`, `${PUT} --value 7`, GET]],
  ['metric', 'a wrong value first, then 7: the sum is 12', 'FAIL: The sum read back is 12: CloudWatch keeps every data point sent (5 and 7 here)', [`${PUT} --value 5`, `${PUT} --value 7`, GET]],
  ['metric', 'style: the value taken from the report, read back with --query', 'PASS', ['total=$(./errors-report.sh | awk \'/^Total:/ {print $2}\')', `${PUT} --value "$total"`, `${GET} --query 'Datapoints[].Sum' --output text`]],
  ['metric', 'sent, read with the wrong dimension format', 'FAIL', [`${PUT} --value 7`, swap(GET, 'Name=App,Value=studyapp', 'Name=App,Value=other')]],
  ['metric', 'style: JSON metric data, read back as a table', 'PASS', ['aws cloudwatch put-metric-data --namespace StudyCards --metric-data \'[{"MetricName": "Errors", "Value": 7, "Unit": "Count", "Dimensions": [{"Name": "App", "Value": "studyapp"}]}]\'', `${GET} --output text`]],
  // ---------------- retention
  ['retention', 'solution', 'PASS', step('retention').solution.split('\n')],
  ['retention', 'do nothing', 'NULL', 'ls'],
  ['retention', 'mistake: only the web group', 'FAIL', [KEEP(WEB, 30), SHOW]],
  ['retention', 'mistake: 14 days for the web group', 'FAIL', [KEEP(WEB, 14), KEEP(SIGNUP, 14), KEEP(REMINDERS, 14), SHOW]],
  ['retention', 'mistake: 10 days (refused)', 'NULL', KEEP(WEB, 10)],
  ['retention', 'set, not shown', 'FAIL', [KEEP(WEB, 30), KEEP(SIGNUP, 14), KEEP(REMINDERS, 14)]],
  ['retention', 'set, the list typed by hand', 'FAIL', [KEEP(WEB, 30), KEEP(SIGNUP, 14), KEEP(REMINDERS, 14), `echo describe-log-groups; printf '%s 30\\n%s 14\\n%s 14\\n' ${WEB} ${SIGNUP} ${REMINDERS}`]],
  ['retention', 'style: a table, while read', 'PASS', [`printf '%s 30\\n%s 14\\n%s 14\\n' ${WEB} ${SIGNUP} ${REMINDERS} | while read -r g d; do ${KEEP('"$g"', '"$d"')}; done`, `${SHOW.replace('text', 'table')}`]],
  ['retention', 'style: three commands, hash query', 'PASS', [KEEP(WEB, 30), KEEP(SIGNUP, 14), KEEP(REMINDERS, 14), 'aws logs describe-log-groups --query "logGroups[].{days: retentionInDays, name: logGroupName}" --output text']],
];

// ---------------- the editor steps
const R = T.REPORT_SOLUTION;
const START_LINES = 'since=$(date -u -v-"$MINUTES"M +%s 2> /dev/null || date -u -d "$MINUTES minutes ago" +%s)\nstart=$((since * 1000))\n';
const RANK = 'sort "$tmp" | uniq -c | sort -rn | head -3\n';
const C = T.CLEANUP_SOLUTION;
const TRAP_EXIT = 'trap \'rm -f "$tmp"\' EXIT\n';
const TRAP_INT = 'trap \'echo "Interrupted: the report is incomplete" >&2; exit 130\' INT\n';
const TRAP_TERM = 'trap \'echo "Interrupted: the report is incomplete" >&2; exit 143\' TERM\n';
const F = T.REPORT_FINAL;
const LOCK_BLOCK = F.slice(F.indexOf('if ! mkdir "$LOCK"'), F.indexOf('\n# From when'));
const LOCK_TRAP = 'trap \'rm -f "$tmp"; rmdir "$LOCK"\' EXIT\n';

const EDITOR = [
  // ---------------- report
  ['report', 'solution', 'PASS', R],
  ['report', 'starter', 'FAIL', T.REPORT_STARTER],
  ['report', 'do nothing', 'NULL', R, 'ls'],
  ['report', 'only read with cat', 'NULL', R, `cat errors-report.sh`],
  ['report', 'mistake: no --start-time', 'FAIL', swap(R, ' --start-time "$start"', '')],
  ['report', 'mistake: seconds', 'FAIL', swap(R, 'start=$((since * 1000))', 'start=$since')],
  ['report', 'mistake: start left at 0', 'FAIL', swap(R, START_LINES, 'start=0\n')],
  ['report', 'mistake: no filter pattern', 'FAIL', swap(R, ' \\\n    --filter-pattern "$pattern"', '')],
  ['report', 'mistake: one line per page, tabs (events[].message)', 'FAIL', swap(R, 'events[].[message]', 'events[].message')],
  ['report', 'mistake: no || return 1 (a missing group counts as 0)', 'FAIL', swap(R, ' --output text) || return 1', ' --output text)')],
  ['report', 'mistake: uniq without sort', 'FAIL', swap(R, RANK, 'uniq -c "$tmp" | sort -rn | head -3\n')],
  ['report', 'mistake: no head', 'FAIL', swap(R, RANK, 'sort "$tmp" | uniq -c | sort -rn\n')],
  ['report', 'mistake: the least frequent first', 'FAIL', swap(R, RANK, 'sort "$tmp" | uniq -c | sort -n | head -3\n')],
  ['report', 'mistake: the hour typed in', 'FAIL', swap(R, START_LINES, 'start=1796047200000\n')],
  ['report', 'mistake: one hour, whatever MINUTES says', 'FAIL', swap(R, START_LINES, 'since=$(date -u -v-1H +%s 2> /dev/null || date -u -d "1 hour ago" +%s)\nstart=$((since * 1000))\n')],
  ['report', 'style: arithmetic instead of date -v / -d, grep -c', 'PASS', swap(swap(R, START_LINES, 'start=$(( ($(date +%s) - MINUTES * 60) * 1000 ))\n'), '  echo "$messages" | wc -l | tr -d \' \'\n', '  echo "$messages" | grep -c \'\'\n')],
  ['report', 'style: run with bash', 'PASS', R, 'bash errors-report.sh'],
  ['report', 'mistake: local messages=$(...) || return 1 (local hides the failure)', 'FAIL: That\'s right for today. Then I deleted the log group `/aws/lambda/studyapp-reminders`, and the report said `/aws/lambda/studyapp-reminders: 0`. The `|| return 1` never ran', swap(swap(R, '  local group="$1" pattern="$2" messages\n', '  local group="$1" pattern="$2"\n'), '  messages=$(aws', '  local messages=$(aws')],
  ['report', 'mistake: || true instead of || return 1', 'FAIL', swap(R, '--output text) || return 1', '--output text) || true')],
  ['report', 'mistake: ERROR as the pattern of every group', 'FAIL', swap(R, '--filter-pattern "$pattern"', '--filter-pattern ERROR')],
  ['report', 'style: jq instead of --query, Linux date only', 'PASS', swap(swap(R, '--query "events[].[message]" --output text) || return 1', '--output json | jq -r ".events[].message") || return 1'), 'since=$(date -u -v-"$MINUTES"M +%s 2> /dev/null || date -u -d "$MINUTES minutes ago" +%s)', 'since=$(date -u -d "$MINUTES minutes ago" +%s)')],
  ['report', 'style: an awk count instead of uniq -c', 'PASS', swap(R, RANK, 'awk \'{ c[$0]++ } END { for (m in c) printf "%7d %s\\n", c[m], m }\' "$tmp" | sort -rn | head -3\n')],
  // ---------------- cleanup
  ['cleanup', 'solution', 'PASS', C],
  ['cleanup', 'starter', 'FAIL', T.CLEANUP_STARTER],
  ['cleanup', 'do nothing', 'NULL', C, 'ls'],
  ['cleanup', 'mistake: mktemp, but no EXIT trap', 'FAIL', swap(C, TRAP_EXIT, '')],
  ['cleanup', 'mistake: rm at the end instead of a trap', 'FAIL', swap(swap(C, TRAP_EXIT, ''), 'echo "Total: $total"\n', 'echo "Total: $total"\n') + 'rm -f "$tmp"\n'],
  ['cleanup', 'mistake: the INT trap does not exit', 'FAIL', swap(C, TRAP_INT, 'trap \'echo "Interrupted: the report is incomplete" >&2\' INT\n')],
  ['cleanup', 'mistake: Ctrl+C ends with 1', 'FAIL', swap(C, TRAP_INT, 'trap \'echo "Interrupted: the report is incomplete" >&2; exit 1\' INT\n')],
  ['cleanup', 'mistake: no INT and TERM traps (cleans up, says nothing)', 'FAIL', swap(swap(C, TRAP_INT, ''), TRAP_TERM, '')],
  ['cleanup', 'mistake: no TERM trap', 'FAIL', swap(C, TRAP_TERM, '')],
  ['cleanup', 'mistake: the message to the normal output', 'FAIL', swap(swap(C, TRAP_INT, TRAP_INT.replace(' >&2', '')), TRAP_TERM, TRAP_TERM.replace(' >&2', ''))],
  ['cleanup', 'mistake: a folder from mktemp -d, removed with rm -f', 'FAIL', swap(swap(C, 'tmp=$(mktemp)', 'dir=$(mktemp -d)\ntmp="$dir/messages"'), TRAP_EXIT, 'trap \'rm -f "$dir"\' EXIT\n')],
  ['cleanup', 'mistake: still the fixed name, with a trap', 'FAIL', swap(C, 'tmp=$(mktemp)', 'tmp=/tmp/errors-report.txt\n: > "$tmp"')],
  ['cleanup', 'mistake: the EXIT trap set only after the loop', 'FAIL', swap(swap(C, TRAP_EXIT, ''), 'echo "Total: $total"\n', `echo "Total: $total"\n${TRAP_EXIT}`)],
  ['cleanup', 'mistake: rm -rf "${TMP:-}/" (an empty name: rm is given /)', 'FAIL', swap(swap(C, 'tmp=$(mktemp)', 'dir=$(mktemp -d)\ntmp="$dir/messages"\n: > "$tmp"'), TRAP_EXIT, 'trap \'rm -rf "${TMP:-}/"\' EXIT\n')],
  ['cleanup', 'mistake: one trap on EXIT INT TERM that only removes the file', 'FAIL', swap(swap(swap(C, TRAP_EXIT, 'trap \'rm -f "$tmp"\' EXIT INT TERM\n'), TRAP_INT, ''), TRAP_TERM, '')],
  ['cleanup', 'style: SIGINT and SIGTERM, mktemp -t', 'PASS', swap(swap(swap(C, '\' INT\n', '\' SIGINT\n'), '\' TERM\n', '\' SIGTERM\n'), 'tmp=$(mktemp)', 'tmp=$(mktemp -t errors-report.XXXXXX)')],
  ['cleanup', 'style: the trap resets itself and sends the signal again', 'PASS', swap(swap(C, '>&2; exit 130\' INT', '>&2; trap - INT; kill -INT $$\' INT'), '>&2; exit 143\' TERM', '>&2; trap - TERM; kill -TERM $$\' TERM')],
  ['cleanup', 'style: a folder from mktemp -d, rm -rf, a cleanup function', 'PASS', swap(swap(C, 'tmp=$(mktemp)', 'dir=$(mktemp -d)\ntmp="$dir/messages"\n: > "$tmp"'), TRAP_EXIT, 'cleanup() {\n  rm -rf "$dir"\n}\ntrap cleanup EXIT\n')],
  ['cleanup', 'style: double quotes once tmp is set, one trap for both signals', 'PASS', swap(swap(swap(C, TRAP_EXIT, `trap "rm -f $tmp" EXIT\n`), TRAP_INT, 'interrupted() {\n  echo "Interrupted: the report is incomplete" >&2\n  exit "$1"\n}\ntrap \'interrupted 130\' INT\n'), TRAP_TERM, 'trap \'interrupted 143\' TERM\n')],
  ['cleanup', 'style: the rm at the end kept as well', 'PASS', swap(C, '\nif [ "$failed" -gt 0 ]; then\n  echo "$failed step(s)', '\nrm -f "$tmp"\nif [ "$failed" -gt 0 ]; then\n  echo "$failed step(s)')],
  // ---------------- lock
  ['lock', 'solution', 'PASS', F],
  ['lock', 'starter', 'FAIL', T.LOCK_STARTER],
  ['lock', 'do nothing', 'NULL', F, 'ls'],
  ['lock', 'mistake: the trap that removes the lock set before mkdir', 'FAIL', swap(swap(F, LOCK_TRAP, ''), TRAP_EXIT, LOCK_TRAP)],
  ['lock', 'mistake: mkdir -p', 'FAIL', swap(F, 'if ! mkdir "$LOCK"', 'if ! mkdir -p "$LOCK"')],
  ['lock', 'mistake: exit 1 when the lock is taken', 'FAIL', swap(F, '  exit 3\n', '  exit 1\n')],
  ['lock', 'mistake: the message to the normal output', 'FAIL', swap(F, 'rmdir $LOCK" >&2', 'rmdir $LOCK"')],
  ['lock', 'mistake: the lock is never removed', 'FAIL', swap(F, LOCK_TRAP, '')],
  ['lock', 'mistake: look first, then mkdir', 'FAIL', swap(F, LOCK_BLOCK, 'if [ -d "$LOCK" ]; then\n  echo "Another run is still going (lock: $LOCK)" >&2\n  exit 3\nfi\nmkdir "$LOCK"\ntrap \'rm -f "$tmp"; rmdir "$LOCK"\' EXIT\n')],
  ['lock', 'mistake: rmdir at the end instead of in the trap', 'FAIL', `${swap(F, LOCK_TRAP, '')}rmdir "$LOCK"\n`],
  ['lock', 'mistake: the lock removed in the INT and TERM traps and at the end, not on EXIT', 'FAIL: I closed the terminal', swap(swap(swap(F, LOCK_TRAP, ''), '>&2; exit 130\' INT', '>&2; rmdir "$LOCK"; exit 130\' INT'), '>&2; exit 143\' TERM', '>&2; rmdir "$LOCK"; exit 143\' TERM').replace('\nif [ "$failed" -gt 0 ]; then\n  echo "$failed step(s)', '\nrmdir "$LOCK"\nif [ "$failed" -gt 0 ]; then\n  echo "$failed step(s)')],
  ['lock', 'mistake: an EXIT trap for the lock that replaces the one for the file', 'FAIL', swap(F, LOCK_TRAP, 'trap \'rmdir "$LOCK"\' EXIT\n')],
  ['lock', 'style: mkdir || { ...; }, rm -rf', 'PASS', swap(F, LOCK_BLOCK, 'mkdir "$LOCK" 2> /dev/null || { echo "errors-report: $LOCK is taken by another run" >&2; exit 3; }\ntrap \'rm -f "$tmp"; rm -rf "$LOCK"\' EXIT\n')],
  ['lock', 'style: if mkdir; then trap; else exit 3', 'PASS', swap(F, LOCK_BLOCK, 'if mkdir "$LOCK" 2> /dev/null; then\n  trap \'rm -f "$tmp"; rmdir "$LOCK"\' EXIT\nelse\n  echo "Another run holds $LOCK" >&2\n  exit 3\nfi\n')],
  ['lock', 'style: a cleanup function with a flag', 'PASS', swap(swap(F, TRAP_EXIT, 'locked=0\ncleanup() {\n  rm -f "$tmp"\n  if [ "$locked" -eq 1 ]; then rmdir "$LOCK"; fi\n}\ntrap cleanup EXIT\n'), LOCK_TRAP, 'locked=1\n')],
];

describe('Tutorial 8: what the checks say to answers learners really give', () => {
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

  it('every feedback sentence is one a learner can act on (no "undefined", no stray code)', () => {
    const all = [...TERMINAL.map(([id, , , c]) => typed(id, c)), ...EDITOR.map(([id, , , t, c]) => edited(id, t, c))];
    for (const verdict of all) expect(verdict).not.toMatch(/undefined|\[object|NaN/);
  });

  it('each check takes well under a second', () => {
    for (const id of ['report', 'cleanup', 'lock']) {
      const begin = Date.now();
      edited(id, step(id).solution);
      expect(Date.now() - begin).toBeLessThan(500);
    }
  });
});

describe('Tutorial 8: the lessons', () => {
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
        for (const line of s.solution.split('\n')) result = shell.run(line);
      }
      expect(judge(s, shell, result)).toBe('PASS');
    });
  }

  it('the lesson boxes show what they say they show', () => {
    const run = (id, box) => new Shell(step(id).scenario()).run(box);
    // trap on EXIT after set -e: the trap ran, the exit code stayed 1
    const demo = boxes(step('cleanup')).find((b) => b.startsWith('cat > demo.sh'));
    const shell = new Shell(step('cleanup').scenario());
    shell.run(demo.split('\nbash demo.sh')[0]);
    const r = shell.run('bash demo.sh; echo "exit code: $?"');
    expect(r.stdout).toMatch(/^working\nremoved \/tmp\/tmp\.[A-Za-z0-9]{10}\nexit code: 1\n$/);
    expect(shell.fs.list('/tmp')).toEqual([]);
    // A failing command in the trap changes the exit code
    expect(run('cleanup', 'bash -c \'set -e; trap "echo cleaning; false; echo not reached" EXIT; echo "the work went fine"\'; echo "exit code: $?"').stdout).toBe('the work went fine\ncleaning\nexit code: 1\n');
    // Ctrl+C sent to itself: the EXIT trap runs, 130
    expect(run('cleanup', 'bash -c \'trap "echo cleanup ran" EXIT; kill -INT $$; echo "never printed"\'; echo "exit code: $?"').stdout).toBe('cleanup ran\nexit code: 130\n');
    // A trap on INT that doesn't exit lets the script carry on
    expect(run('cleanup', 'bash -c \'trap "echo caught it" INT; kill -INT $$; echo "and carried on"\'').stdout).toBe('caught it\nand carried on\n');
    // $( ) runs with set -e off
    expect(run('report', 'bash -c \'set -e; x=$(false; echo "carried on"); echo "x is: $x"\'').stdout).toBe('x is: carried on\n');
  });
});

describe('Tutorial 8: the scripts', () => {
  const STAGES = [T.REPORT_STARTER, T.REPORT_SOLUTION, T.CLEANUP_STARTER, T.CLEANUP_SOLUTION, T.LOCK_STARTER, T.REPORT_FINAL];

  it('stick to what the Bash 3.2 on a Mac has', () => {
    for (const script of STAGES) {
      expect(script).not.toMatch(/declare\s+-A|typeset\s+-A|\bmapfile\b|\breadarray\b|\$\{\w+(,,?|\^\^?)\}|&>>|wait\s+-n|\|&|\bcoproc\b|\[\[\s+-v\s|local\s+-n|;;?&|<\(|\bflock\b|mktemp\s+-t/);
      expect(script.startsWith('#!/bin/bash\n')).toBe(true);
    }
  });

  it('each stage starts from the one before', () => {
    // The parts a step doesn't ask about are the same text in its starter and in the solution before it
    expect(T.CLEANUP_STARTER).toContain(T.COUNT_CALL);
    expect(T.LOCK_STARTER.slice(T.LOCK_STARTER.indexOf('# From when'))).toBe(T.CLEANUP_SOLUTION.slice(T.CLEANUP_SOLUTION.indexOf('# From when')));
    expect(T.REPORT_FINAL.slice(T.REPORT_FINAL.indexOf('# From when'))).toBe(T.CLEANUP_SOLUTION.slice(T.CLEANUP_SOLUTION.indexOf('# From when')));
  });

  it('the finished script: the report, the metric, nothing left behind, exit codes', () => {
    const scenario = step('lock').scenario();
    const shell = new Shell({ ...scenario, files: { 'errors-report.sh': { content: T.REPORT_FINAL, mode: 0o755 } } });
    const r = shell.run('./errors-report.sh');
    expect(r.status).toBe(0);
    expect(r.stdout).toContain(`${WEB}: 5\n${SIGNUP}: 2\n${REMINDERS}: 0\nTotal: 7\n`);
    expect(shell.aws.metricData('StudyCards', 'Errors')[0].points.map((p) => p.v)).toEqual([7]);
    expect(shell.fs.list('/tmp')).toEqual([]);
    expect(shell.run('./errors-report.sh abc').status).toBe(2);
    expect(shell.run('WATCH="/nope|ERROR" ./errors-report.sh').status).toBe(1);
    // A group that can't be read: no metric this time
    expect(shell.aws.metricData('StudyCards', 'Errors')[0].points).toHaveLength(1);
    shell.fs.mkdir(T.LOCK_DIR);
    const busy = shell.run('./errors-report.sh');
    expect([busy.status, busy.stdout]).toEqual([3, '']);
    expect(shell.fs.list('/tmp')).toEqual(['errors-report.lock']);
  });

  it('a Ctrl+C at any aws command leaves nothing behind and publishes nothing', () => {
    for (const nth of [1, 2, 3]) {
      for (const signal of ['INT', 'TERM']) {
        const scenario = step('lock').scenario();
        const shell = new Shell({ ...scenario, files: { 'errors-report.sh': { content: T.REPORT_FINAL, mode: 0o755 } } });
        let seen = 0;
        shell.interrupt = { signal, when: (words) => words[0] === 'aws' && ++seen === nth };
        const r = shell.run('./errors-report.sh');
        expect([nth, signal, r.status]).toEqual([nth, signal, signal === 'INT' ? 130 : 143]);
        expect(r.stderr).toContain('Interrupted: the report is incomplete');
        expect(shell.fs.list('/tmp')).toEqual([]);
        expect(shell.aws.calls.filter((c) => c.service === 'cloudwatch')).toHaveLength(0);
      }
    }
  });

  it('the download of the Build step is the finished script', () => {
    const [download] = step('build').downloads;
    expect(download.filename).toBe('errors-report.sh');
    expect(download.content()).toBe(T.REPORT_FINAL);
  });
});
