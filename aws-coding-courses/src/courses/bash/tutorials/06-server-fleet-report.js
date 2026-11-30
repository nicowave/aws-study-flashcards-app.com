// Tutorial 6: list every server (Amazon EC2 instance) in every Region, report the
// ones nobody owns or nobody remembers, and stop the dev ones for the night.
import { Shell } from '../../../engine/shell/shell';

// ---------------------------------------------------------------------------
// The practice company's servers on the evening of Thursday, October 29, 2026.
// Three Regions are switched on for the account.
// ---------------------------------------------------------------------------
const NOW = '2026-10-29T22:30:00Z';
const REGIONS = ['us-east-1', 'us-west-2', 'eu-west-1'];

export const ID = {
  web1: 'i-0a1b2c3d4e5f60001',
  web2: 'i-0a1b2c3d4e5f60002',
  api: 'i-0a1b2c3d4e5f60003',
  batch: 'i-0a1b2c3d4e5f60004',
  mystery: 'i-0a1b2c3d4e5f60005',
  oldReport: 'i-0a1b2c3d4e5f60006',
  ml: 'i-0b2c3d4e5f6a70001',
  demo: 'i-0b2c3d4e5f6a70002',
  docs: 'i-0c3d4e5f6a7b80001',
};

const fleet = () => ({
  'us-east-1': {
    instances: [
      { id: ID.web1, type: 't3.medium', state: 'running', launched: '2026-03-02T09:12:44Z', publicIp: '198.51.100.21', tags: { Name: 'web-prod-1', Env: 'prod', Owner: 'maria' } },
      { id: ID.web2, type: 't3.medium', state: 'running', launched: '2026-03-02T09:14:10Z', publicIp: '198.51.100.22', az: 'us-east-1b', tags: { Name: 'web-prod-2', Env: 'prod', Owner: 'maria' } },
      { id: ID.api, type: 't3.small', state: 'running', launched: '2026-10-26T08:03:21Z', tags: { Name: 'api-dev', Env: 'dev', Owner: 'sam' } },
      { id: ID.batch, type: 't3.large', state: 'running', launched: '2026-09-14T13:40:02Z', tags: { Name: 'batch-dev', Env: 'dev', Owner: 'sam' } },
      { id: ID.mystery, type: 't3.xlarge', state: 'running', launched: '2026-08-19T16:22:09Z', az: 'us-east-1c' },
      { id: ID.oldReport, type: 't3.small', state: 'stopped', launched: '2026-04-11T11:05:37Z', stoppedAt: '2026-06-30T17:48:12Z', tags: { Name: 'old-report', Env: 'dev', Owner: 'lee' } },
    ],
  },
  'us-west-2': {
    instances: [
      { id: ID.ml, type: 't3.xlarge', state: 'running', launched: '2026-10-27T10:15:00Z', tags: { Name: 'ml-dev', Env: 'dev', Owner: 'priya' } },
      { id: ID.demo, type: 't3.micro', state: 'running', launched: '2026-06-01T12:00:00Z', tags: { Name: 'demo', Env: 'prod' } },
    ],
  },
  'eu-west-1': {
    instances: [
      { id: ID.docs, type: 't3.small', state: 'running', launched: '2026-10-01T07:30:00Z', tags: { Name: 'docs-prod', Env: 'prod', Owner: 'maria' } },
    ],
  },
});

// The practice sign-in may stop an instance only when it is tagged Env=dev,
// and may never terminate one. `guard` and `down` are how a check stages a bad night.
const DEV_ONLY = { 'ec2:StopInstances': { Env: 'dev' }, 'ec2:TerminateInstances': false };

// `tagged`: the account as the tags step leaves it, with the mystery server owned by Lee and marked dev
const world = ({ files = {}, guard = DEV_ONLY, down = [], change, now = NOW, tagged = false } = {}) => {
  const ec2 = fleet();
  if (tagged) ec2['us-east-1'].instances.find((i) => i.id === ID.mystery).tags = { Owner: 'lee', Env: 'dev' };
  if (change) change(ec2);
  return { hostname: 'ops-server', now, files, aws: { regions: REGIONS, ec2, guard, down } };
};

const runnable = (content) => ({ content, mode: 0o755 });

// Replaces one piece of a script, and fails loudly if the piece isn't there
const swap = (script, from, to) => {
  if (!script.includes(from)) throw new Error(`Tutorial 6: "${from}" is not in the script`);
  return script.split(from).join(to);
};

// ---------------------------------------------------------------------------
// fleet.sh, stage by stage. Each step starts from the one before.
// ---------------------------------------------------------------------------
const SETTINGS = `set -euo pipefail

MAX_DAYS=30   # a server that isn't prod and has run longer than this gets reported
`;

const HEAD_REPORT = `#!/bin/bash
# fleet.sh: which running servers need a look? One line per finding, for every Region.
# Usage: ./fleet.sh
${SETTINGS}`;

const QUERY_ROWS = `--query "Reservations[].Instances[].[InstanceId, InstanceType, LaunchTime, Tags[?Key=='Env'] | [0].Value, Tags[?Key=='Owner'] | [0].Value]"`;

const REPORT_STARTER_FN = `
# report_region <region>: one line for each running instance that needs a look
report_region() {
  local r="$1" rows
  # TODO 1: finish this call. It should print one line per RUNNING instance of the Region,
  #         with five columns: InstanceId, InstanceType, LaunchTime, the Env tag, the Owner tag.
  rows=$(aws ec2 describe-instances --region "$r" --output text) || return 1
  [ -n "$rows" ] || return 0
  # TODO 2: the first rule reports a server with no Owner tag. Add a second rule: a server
  #         whose Env is not "prod" and whose LaunchTime is before the cutoff date prints
  #         the same first three words, then "running since" and the date (substr($3, 1, 10)).
  echo "$rows" | awk -F '\\t' -v region="$r" -v cutoff="$cutoff" '
    $5 == "None" || $5 == "" { print region, $1, $2, "no Owner tag" }
  '
}
`;

const REPORT_FN = `
# report_region <region>: one line for each running instance that needs a look
report_region() {
  local r="$1" rows
  rows=$(aws ec2 describe-instances --region "$r" \\
    --filters "Name=instance-state-name,Values=running" \\
    ${QUERY_ROWS} \\
    --output text) || return 1
  [ -n "$rows" ] || return 0
  echo "$rows" | awk -F '\\t' -v region="$r" -v cutoff="$cutoff" '
    $5 == "None" || $5 == ""    { print region, $1, $2, "no Owner tag" }
    $4 != "prod" && $3 < cutoff { print region, $1, $2, "running since " substr($3, 1, 10) }
  '
}
`;

const ALL_REGIONS = `names=$(aws ec2 describe-regions --query "Regions[].RegionName" --output text) || { echo "Can't list the Regions" >&2; exit 1; }
regions=($names)   # no quotes on purpose: each name becomes one item of the list
`;

const NO_REGIONS = `if [ "\${#regions[@]}" -eq 0 ]; then
  echo "No Regions to look at" >&2
  exit 1
fi
`;

// The date MAX_DAYS ago: the first form is the Mac's date, the second is Linux's
const CUTOFF = `cutoff=$(date -u -v-"$MAX_DAYS"d +%F 2>/dev/null || date -u -d "$MAX_DAYS days ago" +%F)
`;

const loop = (call) => `failed=0
summary=()
for r in "\${regions[@]}"; do
  if ${call} "$r"; then
    summary+=("✓ $r")
  else
    summary+=("✗ $r")
    failed=$((failed + 1))
  fi
done
`;

const ending = (title) => `echo
echo "${title}"
printf '%s\\n' "\${summary[@]}"
if [ "$failed" -gt 0 ]; then
  echo "$failed of \${#regions[@]} Regions failed" >&2
  exit 1
fi
`;

const reportScript = (fn) => `${HEAD_REPORT}${fn}
# 1. Which Regions? Every one that is switched on for the account.
${ALL_REGIONS}${NO_REGIONS}
# 2. One Region at a time. A Region that can't be read costs that Region, not the rest.
${CUTOFF}${loop('report_region')}
# 3. Tell the truth: to people in the summary, to programs in the exit code
${ending('Summary (report)')}`;

export const REPORT_STARTER = reportScript(REPORT_STARTER_FN);
export const REPORT_SOLUTION = reportScript(REPORT_FN);

// From here on the script takes options and a command word
const HEAD = `#!/bin/bash
# fleet.sh: report on the EC2 instances of every Region, and stop the dev ones for the night.
# Usage: ./fleet.sh [-n | -y] [-r region] report|stop
#   -r region   one Region only (default: every Region that is switched on for the account)
#   -n          dry run: ask AWS whether "stop" would be allowed, and change nothing
#   -y          yes, really stop. "stop" refuses to run without -n or -y
# Exit codes: 0 = done, 1 = a Region failed, 2 = wrong usage
${SETTINGS}
usage() {
  echo "Usage: $0 [-n | -y] [-r region] report|stop" >&2
  exit 2
}
`;

const STOP_STUB = `
# stop_region <region>: written in the next step. For now it only says what it was asked.
stop_region() {
  echo "$1: stop isn't written yet (dry_run=$dry_run)"
}
`;

const OPTIONS_TODO = `
# 1. Options first, then exactly one command word
dry_run=0
confirmed=0
region=""
# TODO 1: read the options with a getopts loop and a case: -n sets dry_run to 1, -y sets
#         confirmed to 1, -r puts its value in region. Call usage for an unknown option, for -r
#         without a value, and for -r with an empty value or one that starts with a dash.
# TODO 2: drop the options that were read (shift), then call usage unless exactly one word is left.
action="report"
# TODO 3: put that one word in action. Only "report" and "stop" are commands:
#         for anything else print "Unknown command: <word>" to the error stream and call usage.
# "stop" changes servers, so it has to be asked for clearly: -n to try it, -y to do it
if [ "$action" = "stop" ] && [ "$dry_run" -eq 0 ] && [ "$confirmed" -eq 0 ]; then
  echo "stop changes servers: try it with -n first, then run it with -y" >&2
  usage
fi
`;

const OPTIONS = `
# 1. Options first, then exactly one command word
dry_run=0
confirmed=0
region=""
while getopts ":nyr:" opt; do
  case "$opt" in
    n) dry_run=1 ;;
    y) confirmed=1 ;;
    r) region="$OPTARG"
       case "$region" in
         ""|-*) echo "Option -r needs a Region name" >&2; usage ;;
       esac ;;
    :) echo "Option -$OPTARG needs a value" >&2; usage ;;
    *) echo "Unknown option: -$OPTARG" >&2; usage ;;
  esac
done
shift $((OPTIND - 1))
if [ "$#" -ne 1 ]; then
  usage
fi
action="$1"
case "$action" in
  report|stop) ;;
  *) echo "Unknown command: $action" >&2; usage ;;
esac
# "stop" changes servers, so it has to be asked for clearly: -n to try it, -y to do it
if [ "$action" = "stop" ] && [ "$dry_run" -eq 0 ] && [ "$confirmed" -eq 0 ]; then
  echo "stop changes servers: try it with -n first, then run it with -y" >&2
  usage
fi
`;

const WHICH_REGIONS = `
# 2. Which Regions? The one given with -r, or every one that is switched on.
if [ -n "$region" ]; then
  regions=("$region")
else
  ${ALL_REGIONS.replace('\nregions', '\n  regions')}fi
${NO_REGIONS}`;

const MAIN = `
# 3. One Region at a time. A Region that fails costs that Region, not the rest.
${CUTOFF}${loop('"${action}_region"').replace('for r in', '# "${action}_region" is report_region or stop_region\nfor r in')}
# 4. Tell the truth: to people in the summary, to programs in the exit code
${ending('Summary ($action)')}`;

const STOP_HEAD = `
# stop_region <region>: stop the running instances tagged Env=dev, and leave a note on each
stop_region() {
  local r="$1" found ids out
  found=$(aws ec2 describe-instances --region "$r" \\
    --filters "Name=instance-state-name,Values=running" "Name=tag:Env,Values=dev" \\
    --query "Reservations[].Instances[].InstanceId" --output text) || return 1
  ids=($found)   # no quotes on purpose: each ID becomes one item of the list
`;

const STOP_STARTER_FN = `${STOP_HEAD}
  # TODO 1: nothing to stop? Print "<region>: nothing to stop" and return 0,
  #         before any other aws command.

  if [ "$dry_run" -eq 1 ]; then
    out=$(aws ec2 stop-instances --region "$r" --instance-ids "\${ids[@]}" --dry-run 2>&1) || true
    # TODO 2: when $out contains DryRunOperation, print "<region>: would stop <how many>: <the IDs>"
    #         and return 0. Anything else is a refusal: print $out to the error stream and return 1.
  fi

  # TODO 3: stop the instances for real, then tag each one StoppedBy=fleet.sh.
  #         If either command fails, return 1. Then print "<region>: stopped <how many>: <the IDs>".
}
`;

const STOP_FN = `${STOP_HEAD}
  if [ "\${#ids[@]}" -eq 0 ]; then
    echo "$r: nothing to stop"
    return 0
  fi

  if [ "$dry_run" -eq 1 ]; then
    out=$(aws ec2 stop-instances --region "$r" --instance-ids "\${ids[@]}" --dry-run 2>&1) || true
    case "$out" in
      *DryRunOperation*) echo "$r: would stop \${#ids[@]}: \${ids[*]}"; return 0 ;;
      *) echo "$out" >&2; return 1 ;;
    esac
  fi

  aws ec2 stop-instances --region "$r" --instance-ids "\${ids[@]}" > /dev/null || return 1
  aws ec2 create-tags --region "$r" --resources "\${ids[@]}" --tags "Key=StoppedBy,Value=fleet.sh" || return 1
  echo "$r: stopped \${#ids[@]}: \${ids[*]}"
}
`;

export const OPTIONS_STARTER = `${HEAD}${REPORT_FN}${STOP_STUB}${OPTIONS_TODO}${WHICH_REGIONS}${MAIN}`;
export const OPTIONS_SOLUTION = `${HEAD}${REPORT_FN}${STOP_STUB}${OPTIONS}${WHICH_REGIONS}${MAIN}`;
export const STOP_STARTER = `${HEAD}${REPORT_FN}${STOP_STARTER_FN}${OPTIONS}${WHICH_REGIONS}${MAIN}`;
export const FLEET_SOLUTION = `${HEAD}${REPORT_FN}${STOP_FN}${OPTIONS}${WHICH_REGIONS}${MAIN}`;

// ---------------------------------------------------------------------------
// Helpers for the checks. A check never trusts what happens to be in the
// learner's practice account: it runs the learner's file in a fresh practice
// account, on nights the learner may not have tried.
// ---------------------------------------------------------------------------
const HOME = '/home/learner';
const fileText = (fs, path) => (fs.isFile(`${HOME}/${path}`) ? fs.read(`${HOME}/${path}`) : '');
// Was the script run (./fleet.sh, bash fleet.sh)? Reading it with cat doesn't count.
const ran = (history, name) => {
  const file = name.replace(/\./g, '\\.');
  const started = new RegExp(`(^|[\\s;&|("'])(\\./|~/|/\\S*/)${file}(?![\\w.-])|\\b(bash|sh|zsh|source)\\s+(-\\S+\\s+)*(\\S*/)?${file}(?![\\w.-])`);
  return history.some((h) => started.test(h.command));
};

const trial = (script, args = '', situation = {}) => {
  const shell = new Shell(world({ ...situation, files: { 'fleet.sh': runnable(script) } }));
  const result = shell.run(`./fleet.sh ${args}`.trim());
  const output = result.transcript.map((c) => c.text).join('');
  return { aws: shell.aws, status: result.status, output, stdout: result.stdout, stderr: result.stderr };
};

// A script Bash can't even read: say so first, with Bash's own message
const unreadable = (t) => {
  const m = t.stderr.match(/^.*(syntax error|unexpected end of input)[^\n]*/m);
  return m ? `Bash can't read the script yet: ${m[0].trim()}` : null;
};

// The ✓ / ✗ lines under the "Summary" heading, as "✓ us-east-1" strings
const summaryOf = (output) => {
  const lines = output.split('\n');
  const at = lines.map((l) => /^\s*summary\b/i.test(l)).lastIndexOf(true);
  if (at === -1) return null;
  return lines.slice(at + 1).map((l) => l.match(/^\s*([✓✗])\s*([\w-]+)/)).filter(Boolean).map((m) => `${m[1]} ${m[2]}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const lineWith = (text, ...words) => text.split('\n').find((l) => words.every((w) => l.includes(w)));
const state = (aws, id) => aws.instance(id).state;
const stopCalls = (aws) => aws.calls.filter((c) => c.service === 'ec2' && c.command === 'stop-instances');
const realStops = (aws) => stopCalls(aws).filter((c) => !c.args.includes('--dry-run'));
const words = (text) => text.trim().split(/\s+/).filter(Boolean);
// aws ec2 describe-instances, also written with options in front: aws --output text ec2 describe-instances
const describes = (command) => /\baws\b[^|;&]*\bdescribe-instances\b/.test(command);

const tutorial = {
  slug: 'server-fleet-report',
  number: 6,
  title: 'Server fleet report, and lights out',
  situation: 'The AWS bill went up again, and finance has one question: "Whose servers are these?" Nobody knows. Some have no owner written on them, one has been running since August, and the dev servers hum along all night for nobody. You write the script that lists every server in every Region, reports the ones that need a look, and switches the dev ones off in the evening, after asking AWS whether it may.',
  level: 'Advanced',
  hours: 4,
  free: false,
  skills: ['--query (JMESPath)', 'arrays', 'getopts', 'case', 'dry runs', 'exit codes', 'cron'],
  aws: ['Amazon EC2', 'instance states and billing', 'tags', 'Regions', 'IAM tag conditions'],
  overview: 'You\'ll learn what an Amazon EC2 instance is and what it costs to leave one on, then read `aws ec2 describe-instances` the way scripts do: `--query` to pick fields, `--filters` to let AWS do the searching, `--output text` to hand the result to Bash. You build `fleet.sh` with options (`getopts`), commands (`case`) and lists (arrays): a report of servers with no owner or a long run behind them, and a `stop` for dev servers that does a dry run, leaves a tag on what it stopped, and ends with a summary and an exit code that are true.',
  steps: [
    {
      id: 'ec2-basics',
      kind: 'read',
      title: 'Amazon EC2 in five minutes: servers you pay for by the second',
      minutes: 8,
      body: `**Amazon EC2** (Elastic Compute Cloud) rents you servers. One rented server is called an **instance**. You choose its size (its **instance type**, such as \`t3.micro\`: 2 processors, 1 GB of memory) and the **Region** it lives in, and a minute later it's running.

That's also the problem. Starting one takes a minute. Remembering to switch it off takes a habit most teams don't have.

### What a running instance costs

You pay for every second an instance is in the **running** state, whether or not anybody uses it. An idle server still costs its full hourly price. At the time of writing (November 2026) a small one such as \`t3.micro\` costs about one US cent an hour in \`us-east-1\`, which is 7 to 8 dollars a month if it's never switched off. Larger types cost many times that, and nobody notices until the bill.

An instance is always in one of these **states**:

| State | What it means | Billed for the instance? |
|---|---|---|
| \`pending\` | starting up | no |
| \`running\` | on | **yes, per second** (at least one minute each time it starts) |
| \`stopping\` | shutting down | no |
| \`stopped\` | off. Its disk is kept, and it can be started again | no, but **the disk is still billed** |
| \`shutting-down\` | being deleted | no |
| \`terminated\` | deleted for good | no |

Two words that sound alike and aren't:

- **Stop** is switching the server off. Its disk (an Amazon **EBS volume**) stays, with everything on it, and you keep paying for that storage. Tomorrow you start it again and carry on. One thing changes: a public IP address that AWS assigned automatically is given back when the instance stops, and it gets a new one when it starts.
- **Terminate** is throwing the server away. It can't be started again, and by default its main disk is deleted with it.

So "stop the dev servers at night" is safe to automate for most servers: everything on the EBS disk is kept, and the hours they're off cost only their disks. What's in memory is gone, as with any shutdown, and so is anything on an *instance store* volume (a fast temporary disk that some instance types have: it is wiped at every stop). "Terminate" is a decision for a person.

### Tags: writing the owner on the server

An instance ID looks like \`${ID.api}\`. It tells you nothing. A **tag** is a label you attach yourself: a **key** and a **value**, such as \`Owner\` = \`sam\` or \`Env\` = \`dev\` (short for *environment*: is this a development server or the real thing, *production*?). Tags are how a team answers "whose is this?" months later. The \`Name\` tag is the one the console shows as the instance's name.

AWS doesn't write an owner on your servers, and doesn't check the tags you write. An instance nobody tagged is an instance nobody can ask about.

### Look around

The practice terminal is signed in to a pretend AWS account with nine instances in three Regions. Ask for the ones in the Region this terminal uses by default, \`us-east-1\`:

\`\`\`bash
aws ec2 describe-instances
\`\`\`

Scroll back up through the answer. That's six servers, and somewhere in those lines are the four things you want to know about each one: its ID, its state, when it started, and its tags. Nobody can read that by eye, and a script can't read it at all, yet. That's the next step.

> **For the Developer Associate exam:** Amazon EC2 and the AWS command line are both on the exam's list of in-scope services. Know the difference between stopping and terminating: a stopped instance isn't billed for instance time but its EBS volumes are, and terminating deletes the root volume unless its \`DeleteOnTermination\` setting says otherwise.`,
      scenario: () => world(),
    },
    {
      id: 'query',
      kind: 'try',
      title: 'Pick what you need with --query',
      minutes: 15,
      body: `The answer of \`describe-instances\` is JSON with the instances two levels down:

\`\`\`text
Reservations            a list: one entry per launch request
└─ Instances            a list inside each: the instances started by that request
   ├─ InstanceId        "${ID.api}"
   ├─ InstanceType      "t3.small"
   ├─ LaunchTime        "2026-10-26T08:03:21+00:00"
   ├─ State
   │  └─ Name           "running"
   └─ Tags              a list of Key / Value pairs (missing when there are none)
\`\`\`

A **reservation** is one launch request. Start three instances with one command and they share a reservation; start them one by one and each has its own. You almost never care, but the instances are always inside one.

In Tutorial 4 you used \`--query\` to pick one value: \`--query Invalidation.Id\`. The language behind \`--query\` is called **JMESPath** (say "James path"), and it can walk through lists too. The piece you need is \`[]\`:

| You write | You get |
|---|---|
| \`Reservations\` | the list of reservations, as it is |
| \`Reservations[]\` | *each* reservation: what comes next is done for every one |
| \`Reservations[].Instances[]\` | each instance of each reservation, as **one flat list** |
| \`Reservations[].Instances[].State.Name\` | the state of each instance |

A dot goes one level deeper, and \`[]\` means "for each item of this list, and put the results in one list". Try it:

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].State.Name"
\`\`\`

Still JSON, with brackets and quotes. For a script, add \`--output text\`: plain words with a tab between them.

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].State.Name" --output text
\`\`\`

> **Write the query inside double quotes.** It has brackets, and later spaces and single quotes: without quotes around all of it, Bash would take it apart before \`aws\` ever saw it.`,
      task: 'Print the **instance IDs** of all six instances in this Region, as plain text and nothing else.',
      hint: 'The same command as the last box, with `InstanceId` in place of `State.Name`.',
      solution: 'aws ec2 describe-instances --query "Reservations[].Instances[].InstanceId" --output text',
      scenario: () => world(),
      check: ({ result }) => {
        if (!describes(result.command)) return null;
        const got = words(result.stdout);
        const ids = [ID.web1, ID.web2, ID.api, ID.batch, ID.mystery, ID.oldReport];
        if (same([...got].sort(), ids)) return true;
        if (/^[-+|]/m.test(result.stdout) && ids.every((id) => result.stdout.includes(id))) return 'All six IDs are in there, in a table. A table is for people: for a script, use `--output text`.';
        if (!got.length && result.status === 0 && /--query/.test(result.command) && !/--(region|filters?)\b/.test(result.command)) return 'The answer is empty, and there was no error: a query that names something that isn\'t there finds nothing. Check the spelling, capitals included: `Reservations[].Instances[].InstanceId`.';
        if (/[[{"]/.test(result.stdout) && ids.every((id) => result.stdout.includes(id))) return 'All six IDs are in there, wrapped in JSON. Print just the IDs: `--query` to pick `InstanceId`, and `--output text`.';
        if (got.some((w) => /^(running|stopped)$/.test(w))) return 'Those are the states. Ask for `InstanceId` instead of `State.Name`.';
        return null;
      },
      success: 'Six IDs on one line, with tabs between them: exactly what a `for` loop or an array wants. You\'ll use that in a few steps.',
    },
    {
      id: 'columns',
      kind: 'try',
      title: 'Several columns, and the tag you want',
      minutes: 15,
      body: `One value per instance isn't a report. To get several, put a list in square brackets where the single name was. JMESPath calls it a *multiselect*:

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, InstanceType, State.Name]" --output text
\`\`\`

One line per instance, one column per name, in the order you wrote them. That's the shape \`awk\` and \`while read\` have wanted since Tutorial 2.

For people, there's \`--output table\`. Give each column a title by writing the list with braces, as \`Title: value\` pairs:

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].{ID: InstanceId, Type: InstanceType, State: State.Name}" --output table
\`\`\`

(The table puts the columns in alphabetical order of their titles. Text output with square brackets keeps your order, which is why scripts use that one.)

### The tag you want

Tags are harder, because \`Tags\` is itself a list, and you want one entry out of it: the one whose \`Key\` is \`Name\`. Look at one instance's tags:

\`\`\`bash
aws ec2 describe-instances --instance-ids ${ID.api} --query "Reservations[].Instances[].Tags[]" --output table
\`\`\`

Picking an entry out of a list takes three small pieces:

\`\`\`text
Tags[?Key=='Name'] | [0].Value
│                  │ └─ of that one, the Value
│                  └─ "|" hands the result on, and [0] takes the first item
└─ [? ] keeps the entries that pass a test: here, Key equals 'Name'
\`\`\`

Text values inside a query go in **single** quotes, which is one more reason the whole query sits in double quotes. Try it as a third column:

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Name'] | [0].Value]" --output text
\`\`\`

One line says \`None\`. That instance has no \`Name\` tag: in fact it has no tags at all. \`None\` is how text output writes "there's nothing here", and it's a word your script can test for.

> **Tag keys are case-sensitive.** \`Name\`, \`name\` and \`NAME\` are three different tags. \`Tags[?Key=='name']\` finds nothing here, without any error.`,
      task: 'Print one line per instance in this Region with three columns, in this order: the **instance ID**, its **state**, and the value of its **`Owner`** tag (`None` when it has none).',
      hint: 'Take the last box and change the tag\'s key from `Name` to `Owner`.',
      solution: `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'] | [0].Value]" --output text`,
      scenario: () => world(),
      check: ({ result }) => {
        if (!describes(result.command)) return null;
        const rows = result.stdout.trim().split('\n').map(words);
        const want = [[ID.web1, 'running', 'maria'], [ID.web2, 'running', 'maria'], [ID.api, 'running', 'sam'], [ID.batch, 'running', 'sam'], [ID.mystery, 'running', 'None'], [ID.oldReport, 'stopped', 'lee']];
        const sorted = (list) => [...list].map((r) => r.join(' ')).sort();
        if (same(sorted(rows), sorted(want))) return true;
        if (/[+|]/.test(result.stdout) && /maria/.test(result.stdout)) return 'A table is for people. This one is for a script: use `--output text`, with the three values in square brackets.';
        if (rows.length === 6 && rows.every((r) => r.length === 3) && rows.some((r) => /-(prod|dev)|report/.test(r[2]))) return 'Those are the `Name` tags. Ask for the tag whose key is `Owner`.';
        if (rows.length === 6 && rows.every((r) => r.length === 3) && rows.every((r) => r[2] === 'None')) return 'Every owner came out as `None`, so the test matched no tag. Check two things: the key is `Owner`, with a capital O, and it is written in single quotes, `\'Owner\'`.';
        if (rows.length === 6 && rows.every((r) => r.length === 3)) return 'Three columns, six lines. The order should be: instance ID, state, owner.';
        if (/^\s*[[{]/.test(result.stdout) && /maria/.test(result.stdout)) return 'The values are in there, wrapped in JSON. Add `--output text` to get one plain line per instance.';
        if (rows.length === 6 && rows.every((r) => r.length === rows[0].length) && /maria/.test(result.stdout)) return `Six lines, with ${rows[0].length} columns each. The task asks for three: the instance ID, the state and the owner.`;
        if (rows.length > 6 && /maria/.test(result.stdout)) return 'More than six lines: one of the three values is still a list or a group of values, and text output gives those lines of their own. The state is `State.Name`, and the tag ends with `| [0].Value`.';
        if (rows.length > 1 && rows.length < 6 && rows.every((r) => r.length === 3) && /maria/.test(result.stdout)) return `That's ${rows.length} of the six instances in this Region. Ask for all of them: no \`--filters\`, so the stopped one is listed too.`;
        if (/maria/.test(result.stdout) && rows.length < 6) return 'Each instance should get a line of its own: put the three values in square brackets, `[InstanceId, State.Name, ...]`, and use `--output text`.';
        return null;
      },
      success: `Five servers have an owner. \`${ID.mystery}\` has none, no name either, and it's a \`t3.xlarge\`: one of the big ones. Somebody is paying for that.`,
    },
    {
      id: 'filters',
      kind: 'try',
      title: 'Let AWS do the searching: --filters',
      minutes: 15,
      body: `\`--query\` works on your computer: AWS sends **everything**, and the command line throws away what you didn't ask for. With nine instances that's fine. With nine thousand it's slow.

\`--filters\` works at AWS: only the instances that match are sent at all. Each filter is a \`Name\` and one or more \`Values\`:

\`\`\`bash
aws ec2 describe-instances --filters "Name=instance-state-name,Values=running" --query "Reservations[].Instances[].InstanceId" --output text
\`\`\`

| Filter | Finds instances |
|---|---|
| \`Name=instance-state-name,Values=running\` | that are running |
| \`Name=instance-state-name,Values=stopped,stopping\` | that are stopped **or** stopping: several values mean "any of these" |
| \`Name=instance-type,Values=t3.*\` | whose type starts with \`t3.\` (\`*\` stands for any text) |
| \`Name=tag:Env,Values=dev\` | with a tag \`Env\` whose value is \`dev\` |
| \`Name=tag-key,Values=Owner\` | that have an \`Owner\` tag, whatever its value |

Write several filters one after the other, each in its own quotes, and an instance has to pass **all** of them. \`--filters\` itself goes in once, with every filter after it: written twice, the command line keeps only the last one, without a word.

\`\`\`bash
aws ec2 describe-instances --filters "Name=instance-state-name,Values=running" "Name=instance-type,Values=t3.medium" --query "Reservations[].Instances[].InstanceId" --output text
\`\`\`

The two work together, and the rule of thumb is: **\`--filters\` chooses which instances, \`--query\` chooses which fields.**

### What filters can't do

A filter can only find something that's there. "Instances with **no** \`Owner\` tag" is a search for something missing, and EC2 has no filter for that. Those you find on your side: ask for the \`Owner\` column, and look for \`None\`.

\`\`\`bash
aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, Tags[?Key=='Owner'] | [0].Value]" --output text | awk '$2 == "None" {print $1}'
\`\`\`

> **A filter that matches nothing is not an error.** Mistype a value (\`Values=Dev\`, \`Name=tag:env\`) and you get an empty answer and exit code 0, as if there were simply no such servers. Filter names and values are case-sensitive too. When a list comes back empty, check the spelling before you believe it.`,
      task: 'Using `--filters`, find the instances in this Region that are **running** and tagged **`Env` = `dev`**. Save their IDs in a variable called `ids`, then print it.',
      hint: 'Two filters: `"Name=instance-state-name,Values=running"` and `"Name=tag:Env,Values=dev"`. Wrap the whole command in `ids=$( ... )`, with `--query "Reservations[].Instances[].InstanceId" --output text`, then `echo "$ids"`.',
      solution: `ids=$(aws ec2 describe-instances --filters "Name=instance-state-name,Values=running" "Name=tag:Env,Values=dev" --query "Reservations[].Instances[].InstanceId" --output text)\necho "$ids"`,
      scenario: () => world(),
      check: ({ shell, history, result }) => {
        const saved = shell.arrays.ids ? shell.arrays.ids.join(' ') : shell.vars.ids;
        if (saved === undefined) return null;
        const got = words(saved).sort();
        const want = [ID.api, ID.batch];
        if (same(got, want)) {
          return history.some((h) => /--filters?\b/.test(h.command) && /tag:Env/.test(h.command)) ? true : 'Those are the right two. Find them with `--filters` this time (`Name=tag:Env,Values=dev`), so AWS does the searching.';
        }
        if (!got.length && /\[ERROR\]|Parameter validation failed/.test(result.stderr)) return '`ids` is empty, because the `aws` command was refused. Its error message is above: fix what it names and run the line again.';
        if (!got.length) return '`ids` is empty. A filter that matches nothing gives no error: check the spelling, capitals included (`tag:Env`, `dev`, `running`).';
        if (got.some((w) => !/^i-[0-9a-f]+$/.test(w))) return '`ids` should hold only instance IDs. Add `--query "Reservations[].Instances[].InstanceId" --output text`.';
        if (same(got, [ID.api, ID.batch, ID.oldReport]) && /--filters?\b.*\s--filters?\b/s.test(result.command)) return 'Three IDs: one of them is a dev server that is already stopped. `--filters` is written twice, and the command line only keeps the last one. Write it once, with both filters after it.';
        if (same(got, [ID.api, ID.batch, ID.oldReport])) return 'Three IDs: one of them is a dev server that is already stopped. Add the filter for running instances.';
        if (got.length > 2) return 'That\'s more than the dev servers. Add `"Name=tag:Env,Values=dev"` to the filters.';
        if (got.some((id) => !Object.values(ID).slice(0, 6).includes(id))) return 'Those IDs aren\'t from this Region. Ask the default Region (leave out `--region`).';
        return null;
      },
      success: 'Two dev servers are running in this Region tonight, and you found them without downloading the other four. Remember this pair of filters: it\'s the heart of the `stop` command you\'ll write.',
    },
    {
      id: 'regions',
      kind: 'try',
      title: 'Every Region, with an array',
      minutes: 15,
      body: `So far you've seen six instances. The account has nine.

AWS is split into **Regions**: groups of data centers in one part of the world, such as \`us-east-1\` (Northern Virginia) or \`eu-west-1\` (Ireland). Almost every AWS command talks to **one** Region: the default one of your sign-in, or the one you name with \`--region\`. An instance in another Region doesn't show up at all:

\`\`\`bash
aws ec2 describe-instances --region us-west-2 --query "Reservations[].Instances[].[InstanceId, Tags[?Key=='Name'] | [0].Value]" --output text
\`\`\`

This is how servers get forgotten: somebody tried something in another Region once, and nobody ever looked there again. A report that checks one Region is a report that lies by leaving things out. So ask AWS which Regions are switched on for the account:

\`\`\`bash
aws ec2 describe-regions --query "Regions[].RegionName" --output text
\`\`\`

(This practice account has three. A real account has many more switched on from the start.)

### A list that Bash can count: the array

Until now you kept lists as text with spaces in it. Bash has a real list type, the **array**, and for a list of Regions or instance IDs it's the right tool:

\`\`\`bash
names=$(aws ec2 describe-regions --query "Regions[].RegionName" --output text)
regions=($names)
echo "\${#regions[@]} Regions, the first is \${regions[0]}"
\`\`\`

| You write | Meaning |
|---|---|
| \`regions=($names)\` | make an array: Bash cuts \`$names\` at its spaces and tabs, one item per word. No quotes around \`$names\` here, on purpose |
| \`regions=("us-east-1" "eu-west-1")\` | make an array from words you type |
| \`"\${regions[@]}"\` | every item, each one kept whole. Like \`"$@"\` in Tutorial 5, and the quotes matter just as much |
| \`\${#regions[@]}\` | how many items |
| \`\${regions[0]}\` | the first item (counting starts at 0) |
| \`regions+=("ap-south-1")\` | add an item at the end |

The two lines could be one, \`regions=($(aws ...))\`. Two are easier to read, and easier to check: \`echo "$names"\` shows exactly what AWS answered before Bash cut it up.

Loop over an array the way you loop over \`"$@"\`:

\`\`\`bash
for r in "\${regions[@]}"; do echo "would check $r"; done
\`\`\`

One more piece of JMESPath: \`length(...)\` counts the items of a list. \`--query "length(Reservations[].Instances[])"\` answers with a number instead of the instances.

> **An empty Region is not an error either.** Ask a Region where you have nothing, or mistype \`us-east-2\` for \`us-east-1\`, and the answer is an empty list with exit code 0. "No servers" and "wrong Region" look the same.`,
      task: 'Put the Region names in an array called `regions`. Then loop over it and print one line per Region: the Region\'s name, a space, and the **number of running instances** in it.',
      hint: 'First the two lines from the lesson that fill `regions`. In the loop: `echo "$r $(aws ec2 describe-instances --region "$r" --filters "Name=instance-state-name,Values=running" --query "length(Reservations[].Instances[])" --output text)"`.',
      solution: `names=$(aws ec2 describe-regions --query "Regions[].RegionName" --output text)\nregions=($names)\nfor r in "\${regions[@]}"; do\n  echo "$r $(aws ec2 describe-instances --region "$r" --filters "Name=instance-state-name,Values=running" --query "length(Reservations[].Instances[])" --output text)"\ndone`,
      scenario: () => world(),
      check: ({ shell, result, history }) => {
        if (!/\b(for|while)\b/.test(result.command)) return null;
        const list = shell.arrays.regions;
        if (list && list.some((item) => /[[\]",]/.test(item))) return '`regions` has JSON brackets and quotes in it. Ask for the names with `--output text`, so the array gets plain words.';
        if (list && list.length === 1 && /\s/.test(list[0])) return '`regions` has one item with all the names in it. Leave out the quotes here, `regions=($names)`, so that Bash cuts the text into one item per name.';
        const lines = result.stdout.trim().split('\n').map((l) => words(l).join(' '));
        const want = ['us-east-1 5', 'us-west-2 2', 'eu-west-1 1'];
        if (!want.every((w) => lines.includes(w))) {
          if (['us-east-1 6', 'us-west-2 2', 'eu-west-1 1'].every((w) => lines.includes(w))) return 'Nearly: us-east-1 has 6 instances, but one of them is stopped. Count only the running ones, with `--filters "Name=instance-state-name,Values=running"`.';
          if (lines.filter((l) => /^(us-east-1|us-west-2|eu-west-1) 5$/.test(l)).length === 3) return 'Every Region says 5: each call asked the default Region. Pass the loop\'s Region to the command with `--region "$r"`.';
          if (REGIONS.every((r) => lines.some((l) => l.startsWith(r)))) return 'All three Regions are there. After each name should come the number of running instances: `--query "length(Reservations[].Instances[])" --output text`.';
          return null;
        }
        if (!shell.arrays.regions || !same([...shell.arrays.regions].sort(), [...REGIONS].sort())) return 'The numbers are right. Now keep the Regions in an array called `regions`, as the task asks (`regions=($names)`), and loop over `"${regions[@]}"`. The script in the next step is built on it.';
        return history.some((h) => /describe-regions/.test(h.command)) ? true : 'That works for tonight\'s three Regions. Get the names from `aws ec2 describe-regions` instead of typing them, so a Region switched on next month is checked too.';
      },
      success: 'Eight servers are running tonight, in three Regions, and the loop will find a ninth Region\'s servers the day someone switches one on.',
    },
    {
      id: 'report',
      kind: 'try',
      title: 'The report: no owner, or running for too long',
      minutes: 25,
      body: `Time to answer finance. The report lists every **running** instance that needs a look, for one of two reasons:

1. **It has no \`Owner\` tag.** Nobody can be asked whether it's still needed.
2. **It isn't production and it has been running for more than 30 days.** A production server runs for months, and that's its job. A dev or test server that hasn't been switched off since last month was probably forgotten.

\`fleet.sh\` is in the editor. Read it from the top: most of it is things you know, put to new use.

- **The Regions** go into an array, as in the last step. The \`if\` after it refuses to go on with an empty list.
- **\`report_region\`** is a function that handles one Region, called once per Region in a loop, like \`deploy_site\` in Tutorial 5. Its \`aws\` call ends with \`|| return 1\`, for the reason you learned there: called as the test of an \`if\`, a function has to report its own failures.
- **The summary** is Tutorial 5's idea too, kept in an array this time: \`summary=()\` starts it empty, \`summary+=("✓ $r")\` adds a line, and \`printf '%s\\n' "\${summary[@]}"\` prints one item per line.

### "More than 30 days ago", on a Mac and on Linux

\`LaunchTime\` looks like \`2026-09-14T13:40:02+00:00\`. Dates written year first sort like text (you used that for the backups in Tutorial 3), so "launched before the cutoff date" is a plain text comparison, as long as you have the cutoff date: today minus 30 days.

Here the two families of \`date\` disagree. Linux says \`date -d "30 days ago"\`, a Mac says \`date -v-30d\`, and neither understands the other. The script tries one and falls back to the other, with the \`||\` you know:

\`\`\`bash
date -u -v-30d +%F 2>/dev/null || date -u -d "30 days ago" +%F
\`\`\`

\`-u\` asks for the date in UTC (the world's reference clock, with no summer time), which is the clock AWS uses for \`LaunchTime\`. (This practice terminal understands both forms. A real computer understands one, and the error message of the other goes to \`/dev/null\`.)

One thing to know about \`LaunchTime\`: it's the last time the instance **started**, not the day it was created. Stop an instance and start it again, and its clock starts over. That suits this report: it measures how long a server has been running without a break.

### The two TODOs

**TODO 1** is the \`aws\` call. It needs the filter for running instances, and a \`--query\` with five columns: \`InstanceId\`, \`InstanceType\`, \`LaunchTime\`, the \`Env\` tag and the \`Owner\` tag. \`--output text\` puts a tab between columns, so the script tells \`awk\` to split on tabs (\`-F '\\t'\`): a value with a space in it, or an empty one, can't shift the columns.

**TODO 2** is the second \`awk\` rule. \`awk -v name=value\` hands a Bash value to \`awk\` as a variable of its own, which is how \`region\` and \`cutoff\` get in. A rule is a test and what to print when it's true, and one \`awk\` program can have several rules: each line of input is tried against every one. In a test, \`&&\` means "and", \`!=\` "is not", and \`<\` compares text in dictionary order when the values aren't numbers.`,
      task: 'Finish both TODOs in `fleet.sh` and run it. For every Region it should print one line per finding: `<region> <instance ID> <type> no Owner tag`, or `<region> <instance ID> <type> running since <date>` for a running instance that isn\'t `prod` and was launched more than 30 days ago. An instance can have both lines.',
      hint: `TODO 1: between \`--region "$r"\` and \`--output text\` add \`--filters "Name=instance-state-name,Values=running"\` and \`${QUERY_ROWS}\`. TODO 2: a new line inside the quotes of the awk program: \`$4 != "prod" && $3 < cutoff { print region, $1, $2, "running since " substr($3, 1, 10) }\`.`,
      solution: REPORT_SOLUTION,
      files: [{ path: 'fleet.sh', starter: REPORT_STARTER, executable: true, runCommand: './fleet.sh', runLabel: 'Run ./fleet.sh' }],
      scenario: () => world(),
      check: ({ fs, history }) => {
        if (!ran(history, 'fleet.sh')) return null;
        const script = fileText(fs, 'fleet.sh');
        const t = trial(script);
        const problem = unreadable(t);
        if (problem) return problem;
        const out = t.stdout;
        if (!lineWith(out, ID.mystery, 'no Owner tag') || !lineWith(out, ID.demo, 'no Owner tag')) return 'Two running servers have no `Owner` tag, one in us-east-1 and one in us-west-2, and the report should have a `no Owner tag` line for each. Is the `Owner` tag the fifth column of your `--query`?';
        if (out.includes(ID.oldReport)) return `\`${ID.oldReport}\` is in the report, and it's stopped. The report is about running servers: add \`--filters "Name=instance-state-name,Values=running"\` (the first TODO).`;
        const wrongOwner = [ID.web1, ID.web2, ID.api, ID.batch, ID.ml, ID.docs].find((id) => lineWith(out, id, 'no Owner tag'));
        if (wrongOwner) return `\`${wrongOwner}\` is reported as having no owner, and it has one. The columns must be in this order: InstanceId, InstanceType, LaunchTime, Env, Owner.`;
        if (!lineWith(out, ID.batch, 'running since')) return 'The servers without an owner are found. Now the second rule (the second TODO): `batch-dev` is a dev server that has been running since September 14.';
        if (!lineWith(out, ID.mystery, 'running since')) return `\`${ID.mystery}\` has been running since August 19. It has no \`Env\` tag at all, so it isn't a production server, and it should get a "running since" line too. Test for "not prod" (\`$4 != "prod"\`) and not for "dev".`;
        const endsWithDate = (id, date) => out.split('\n').some((l) => l.includes(id) && new RegExp(`running since ${date}\\s*$`).test(l));
        if (!endsWithDate(ID.batch, '2026-09-14') || !endsWithDate(ID.mystery, '2026-08-19')) return 'The "running since" lines should end with the launch date alone, like `running since 2026-09-14`: `substr($3, 1, 10)` is the first ten characters of the third column.';
        const prod = [ID.web1, ID.web2, ID.demo].find((id) => lineWith(out, id, 'running since'));
        if (prod) return `\`${prod}\` is a production server: running for months is its job. The second rule should skip servers whose \`Env\` is \`prod\` (\`$4 != "prod"\`).`;
        const young = [ID.api, ID.ml, ID.docs].find((id) => out.includes(id));
        if (young) return `\`${young}\` has an owner and was launched less than 30 days ago, so it shouldn't be in the report. Compare the launch time with the cutoff: \`$3 < cutoff\`.`;
        if (!lineWith(out, 'us-west-2', ID.demo) || !lineWith(out, 'us-east-1', ID.batch)) return 'Start each line with the Region, then the instance ID and the type: `print region, $1, $2, ...`.';
        if (t.status !== 0 || !same(summaryOf(t.output), ['✓ us-east-1', '✓ us-west-2', '✓ eu-west-1'])) return 'The findings are right. Keep the rest of the script as it was: the summary should show a ✓ for each of the three Regions, and the exit code should be 0.';
        // Another night: a forgotten test server in Ireland, and a Region that can't be reached
        const other = trial(script, '', { down: ['us-west-2'], change: (ec2) => { ec2['eu-west-1'].instances.push({ id: 'i-0c3d4e5f6a7b80002', type: 't3.large', state: 'running', launched: '2026-07-07T07:07:07Z', tags: { Env: 'test', Owner: 'lee' } }); } });
        if (other.status !== 1 || !same(summaryOf(other.output), ['✓ us-east-1', '✗ us-west-2', '✓ eu-west-1'])) return 'On a night when us-west-2 can\'t be reached, the script should carry on, show `✗ us-west-2` in the summary and end with exit code 1. Keep the `|| return 1` at the end of the `aws` call in `report_region`.';
        if (!lineWith(other.stdout, 'eu-west-1', 'i-0c3d4e5f6a7b80002', 'running since 2026-07-07')) return 'That\'s right for tonight. Then I added a test server in eu-west-1 that has been running since July, and the report missed it. The findings have to come from what `aws` answers, for whatever Region the loop is on.';
        // A month later: a server that is young tonight is old by then
        const later = trial(script, '', { now: '2026-12-05T22:30:00Z' });
        if (!lineWith(later.stdout, ID.api, 'running since 2026-10-26')) return 'That\'s right for tonight. Then I ran it a month later, and `api-dev`, by then running for 40 days, wasn\'t reported. The cutoff has to be worked out by `date` each time the script runs: keep the `cutoff=$(date ...)` line as it was.';
        return true;
      },
      success: `Four lines of evidence for finance about three servers, and one server is on two of them: \`${ID.mystery}\`, a \`t3.xlarge\` with no owner that has been running since August 19. The summary says all three Regions were read, so "nothing else" really means nothing else.`,
    },
    {
      id: 'dry-run',
      kind: 'try',
      title: 'Ask first: --dry-run',
      minutes: 15,
      body: `Reporting changes nothing. Stopping does, so slow down.

In Tutorials 3 and 4 a dry run was something *you* built (\`echo "would delete"\`) or something \`aws s3\` printed (\`--dryrun\`). The \`aws ec2\` commands have their own, spelled **\`--dry-run\`**, and it asks a more useful question: *would AWS let me do this?* The sign-in of this practice terminal follows least privilege (Tutorial 3): it may stop an instance only when the instance is tagged \`Env\` = \`dev\`. Ask about a production server:

\`\`\`bash
aws ec2 stop-instances --instance-ids ${ID.web1} --dry-run
\`\`\`

\`UnauthorizedOperation\`: no. Now a dev server:

\`\`\`bash
aws ec2 stop-instances --instance-ids ${ID.api} --dry-run; echo "exit code: $?"
\`\`\`

Read that one twice. The message says the request *would have succeeded*. And yet it's printed as an error, and the exit code is **254**, not 0.

That's how EC2's dry run is built: it never answers "yes". When the request itself is well formed, it answers with one of two errors:

| The answer contains | It means |
|---|---|
| \`DryRunOperation\` | allowed. The real command would have worked. Nothing was changed |
| \`UnauthorizedOperation\` | not allowed for this sign-in |

(A request that is wrong in itself, such as an instance ID that doesn't exist, gets its own error instead.)

So a script can't use the exit code to tell a good dry run from a bad one: both are failures. It has to read the words. Catch them in a variable, and compare them with patterns using **\`case\`**:

\`\`\`bash
out=$(aws ec2 stop-instances --instance-ids ${ID.api} --dry-run 2>&1) || true
case "$out" in
  *DryRunOperation*) echo "allowed" ;;
  *) echo "refused" ;;
esac
\`\`\`

- \`2>&1\` inside the \`$( )\` puts the error message into \`out\` as well: that's where the answer is.
- \`|| true\` says "a failure here is expected", so \`set -e\` won't stop a script on this line.
- \`case\` takes one piece of text and tries it against patterns, top to bottom. \`*\` stands for any text, so \`*DryRunOperation*\` means "contains DryRunOperation". Each choice ends with \`;;\`, and a last \`*)\` catches everything else. \`esac\` (case backwards) closes it, the way \`fi\` closes an \`if\`.

### Then, for real

Without \`--dry-run\` the same command stops the instance and answers with JSON that names the state it was in and the state it's moving to. A stop takes a little while on real AWS: the instance is \`stopping\` first, then \`stopped\`.

> **Stop, never terminate, from a script like this.** \`aws ec2 terminate-instances\` looks almost the same and deletes the server. This practice sign-in isn't allowed to terminate anything, and the sign-in you give a real nightly script shouldn't be either.`,
      task: `\`batch-dev\` (\`${ID.batch}\`) has been running since September. Its owner says it can be off at night. Do a **dry run** of stopping it, then stop it **for real**, and print its state.`,
      hint: `Three commands: \`aws ec2 stop-instances --instance-ids ${ID.batch} --dry-run\`, the same without \`--dry-run\`, then \`aws ec2 describe-instances --instance-ids ${ID.batch} --query "Reservations[].Instances[].State.Name" --output text\`.`,
      solution: `aws ec2 stop-instances --instance-ids ${ID.batch} --dry-run\naws ec2 stop-instances --instance-ids ${ID.batch}\naws ec2 describe-instances --instance-ids ${ID.batch} --query "Reservations[].Instances[].State.Name" --output text`,
      scenario: () => world(),
      check: ({ aws, result }) => {
        const mine = stopCalls(aws).filter((c) => c.args.includes(ID.batch));
        if (!mine.length) return null;
        const others = [ID.web1, ID.web2, ID.api, ID.mystery, ID.ml, ID.demo, ID.docs].filter((id) => state(aws, id) !== 'running');
        if (others.length) return `Careful: \`${others[0]}\` was stopped too, and nobody asked for that. Press "Reset the practice server" and stop only \`${ID.batch}\`.`;
        if (state(aws, ID.batch) !== 'stopped') return mine.some((c) => c.args.includes('--dry-run')) ? 'The dry run said it would work, and changed nothing: that\'s its job. Now run the same command without `--dry-run`.' : null;
        if (!mine[0].args.includes('--dry-run')) return 'It\'s stopped. But the habit is the lesson: press "Reset the practice server" and do it again with the dry run first. On a real account, that\'s the step that catches the wrong ID.';
        return /\bstopped\b/.test(result.stdout) ? true : `Stopped. Now ask for its state: \`aws ec2 describe-instances --instance-ids ${ID.batch} --query "Reservations[].Instances[].State.Name" --output text\`.`;
      },
      success: 'Off, with everything on its disk kept. Until someone starts it, the company pays for the disk and not for the server. The next person to look at it will wonder why it\'s stopped, though. Leave them a note.',
    },
    {
      id: 'tags',
      kind: 'try',
      title: 'Leave a note: create-tags',
      minutes: 10,
      body: `A stopped server with no explanation gets started again by the first person who finds it. A tag is the note on the door: who, why, when.

\`aws ec2 create-tags\` adds tags to one or more instances. Each tag is written \`Key=...,Value=...\`:

\`\`\`bash
aws ec2 create-tags --resources ${ID.oldReport} --tags "Key=Review,Value=asked-lee-2026-10-29"
\`\`\`

It prints nothing when it works (exit code 0 is the whole answer). Look at the result:

\`\`\`bash
aws ec2 describe-instances --instance-ids ${ID.oldReport} --query "Reservations[].Instances[].Tags[]" --output table
\`\`\`

Three things to know:

- **Several tags in one command:** write them one after the other, \`--tags "Key=A,Value=1" "Key=B,Value=2"\`. Several instances too: \`--resources ID1 ID2\`.
- **A key that already exists is overwritten** with the new value. There's no warning: that's how you correct a tag, and how you destroy one by accident.
- **Keys are case-sensitive.** \`Key=owner\` creates a second tag next to \`Owner\`, and your report would still say the server has no owner. A tag written wrong comes off with \`aws ec2 delete-tags --resources ID --tags "Key=owner"\`.

You asked around about the mystery server. It's Lee's load test from August, it should have been switched off weeks ago, and it counts as a dev server.`,
      task: `Write that down on the server: tag \`${ID.mystery}\` with **\`Owner\` = \`lee\`** and **\`Env\` = \`dev\`**, then show its tags.`,
      hint: `\`aws ec2 create-tags --resources ${ID.mystery} --tags "Key=Owner,Value=lee" "Key=Env,Value=dev"\`, then the \`describe-instances\` box from the lesson with this instance's ID.`,
      solution: `aws ec2 create-tags --resources ${ID.mystery} --tags "Key=Owner,Value=lee" "Key=Env,Value=dev"\naws ec2 describe-instances --instance-ids ${ID.mystery} --query "Reservations[].Instances[].Tags[]" --output table`,
      scenario: () => world(),
      check: ({ aws, result }) => {
        const tags = aws.instance(ID.mystery).tags;
        const keys = Object.keys(tags);
        if (!keys.length) return null;
        const other = Object.values(ID).filter((id) => id !== ID.mystery && id !== ID.oldReport).find((id) => JSON.stringify(aws.instance(id).tags) !== JSON.stringify(fleet()[aws.instance(id).region].instances.find((i) => i.id === id).tags || {}));
        if (other) return `The tags of \`${other}\` changed, and that isn't the mystery server. Press "Reset the practice server" and tag only \`${ID.mystery}\`.`;
        const miscased = keys.find((k) => !['Owner', 'Env'].includes(k) && ['owner', 'env'].includes(k.toLowerCase()));
        if (miscased) return `The server now has a tag called \`${miscased}\`. Keys are case-sensitive, and the team's tags are \`Owner\` and \`Env\`: a report that looks for \`Owner\` would still find nothing. Take it off with \`aws ec2 delete-tags --resources ${ID.mystery} --tags Key=${miscased}\` (or press "Reset the practice server"), then add the tags with the right capitals.`;
        if (tags.Owner === undefined) return 'Add the `Owner` tag: `"Key=Owner,Value=lee"`.';
        if (tags.Env === undefined) return 'The owner is on it. Now the second tag: `"Key=Env,Value=dev"`.';
        if (tags.Owner !== 'lee' || tags.Env !== 'dev') return `The tags are \`Owner\` = \`${tags.Owner}\` and \`Env\` = \`${tags.Env}\`. They should be exactly \`lee\` and \`dev\`, in lower case and with no spaces: values are case-sensitive too${tags.Env !== 'dev' ? `, and the filter \`tag:Env\` with value \`dev\` wouldn't find \`${tags.Env}\`` : ''}. Run the command again: it overwrites.`;
        // The last thing asked of AWS has to be a look at this instance
        const last = aws.calls[aws.calls.length - 1];
        const looked = last.command === 'describe-instances' && (last.args.some((a) => a.includes(ID.mystery)) || result.stdout.includes(ID.mystery));
        return looked && /\blee\b/.test(result.stdout) && /\bdev\b/.test(result.stdout) ? true : `Tagged. Now show the tags of \`${ID.mystery}\`, to see that what you wrote is what's there.`;
      },
      success: 'The server has an owner, and because it now says `Env` = `dev`, tonight\'s `stop` will switch it off with the other dev servers. Nobody had to decide that by hand: the tag did. (The steps that follow start with these two tags on it.)',
    },
    {
      id: 'options',
      kind: 'try',
      title: 'Options and commands: getopts and case',
      minutes: 20,
      body: `The script is about to get a second job, and jobs need a way to be chosen. You'll give \`fleet.sh\` the shape of the commands you use every day:

\`\`\`text
./fleet.sh [-n | -y] [-r region] report|stop
\`\`\`

Two **commands**, \`report\` and \`stop\`. Three **options**: \`-r us-west-2\` to look at one Region only, \`-n\` for a dry run (\`-n\` for "no changes" is an old habit of Unix tools), and \`-y\` for "yes, do it".

Why a \`-y\`? Because \`./fleet.sh stop\` is short, easy to type in the wrong terminal, and switches servers off. So this script makes the dangerous form the long one: \`stop\` refuses to run unless you said \`-n\` (try it) or \`-y\` (do it). The lines that enforce that are already at the end of the options block in the editor.

You could pick \`$1\`, \`$2\`, \`$3\` apart by hand. But people write \`-n -r us-west-2\`, and \`-r us-west-2 -n\`, and \`-nr us-west-2\`, and expect all three to work. Bash has a built-in command that reads options the standard way: **\`getopts\`**.

\`\`\`text
while getopts ":nyr:" opt; do
  case "$opt" in
    n) dry_run=1 ;;
    y) confirmed=1 ;;
    r) region="$OPTARG"
       case "$region" in
         ""|-*) echo "Option -r needs a Region name" >&2; usage ;;
       esac ;;
    :) echo "Option -$OPTARG needs a value" >&2; usage ;;
    *) echo "Unknown option: -$OPTARG" >&2; usage ;;
  esac
done
shift $((OPTIND - 1))
\`\`\`

- **\`":nyr:"\`** is the list of options. \`n\` and \`y\` are switches. \`r:\` has a colon after it: \`-r\` takes a value. The colon at the very **front** means "don't print your own error messages, I'll write mine".
- Each time round the loop, \`getopts\` puts the next option's letter in \`opt\`, and its value (if it takes one) in **\`OPTARG\`**. When the options run out, the loop ends.
- The \`case\` decides what each letter does. Two special results: \`:\` means an option that needs a value didn't get one, and anything else that isn't in your list arrives as \`?\`, which the last pattern, \`*\`, catches. In both, \`OPTARG\` holds the letter that caused it.
- **The small \`case\` inside \`r)\`** checks the value before it is trusted. Further down, an empty \`region\` means "every Region". So \`-r ""\` (a variable that turned out empty, say) must be an error, never a silent "everywhere", and so must \`-r -n\`, where \`getopts\` would take \`-n\` for the Region's name and the dry run you asked for would be lost. The pattern \`""|-*\` reads: empty, or starting with a dash.
- **\`shift $((OPTIND - 1))\`** throws away the options that were read. \`OPTIND\` is the number of the first argument that *wasn't* an option, so after the \`shift\`, \`$1\` is the command word and \`$#\` counts what's left.

\`getopts\` stops at the first word that isn't an option, so options come first: \`./fleet.sh -n stop\` works, and in \`./fleet.sh stop -n\` the \`-n\` is left over as a second word. Your script will count that as wrong usage, which is safer than guessing.

Try it in the terminal. \`set --\` gives your session arguments, as in Tutorial 5 (\`OPTIND=1\` makes \`getopts\` start from the first one again):

\`\`\`bash
set -- -n -r us-west-2 stop
OPTIND=1
while getopts ":nr:" opt; do echo "option: $opt, value: \${OPTARG:-none}"; done
shift $((OPTIND - 1))
echo "left: $#, first: $1"
\`\`\`

### One word, two choices

For the command word, \`case\` again. Patterns separated by \`|\` mean "any of these", and a choice with nothing to do is just \`;;\`:

\`\`\`text
case "$action" in
  report|stop) ;;
  *) echo "Unknown command: $action" >&2; usage ;;
esac
\`\`\`

In the editor, the script has grown a \`usage\` function (exit code 2, as in Tutorials 4 and 5) and a stand-in \`stop_region\` that only prints a line. The loop at the bottom calls \`"\${action}_region"\`: Bash puts the word in, so the command it runs is \`report_region\` or \`stop_region\`. That's why \`action\` must be checked first.`,
      task: 'Fill in the three TODOs. Then `./fleet.sh -r us-west-2 report` should report one Region only, `./fleet.sh -n stop` should reach the stand-in with `dry_run=1` and `./fleet.sh -y stop` with `dry_run=0`. Every wrong way of calling it (no command, two commands, an unknown command, an unknown option, `-r` without a value, with an empty one or with one that starts with a dash, `stop` without `-n` or `-y`) should print the usage line and end with exit code 2, **before any `aws` command runs**.',
      hint: 'TODO 1 is the `while getopts` loop from the lesson, as it stands, with the small `case` inside `r)`. TODO 2: `shift $((OPTIND - 1))`, then `if [ "$#" -ne 1 ]; then usage; fi`. TODO 3: change `action="report"` to `action="$1"`, then the `case "$action" in ... esac` from the lesson.',
      solution: OPTIONS_SOLUTION,
      files: [{ path: 'fleet.sh', starter: OPTIONS_STARTER, executable: true, runCommand: './fleet.sh -r us-west-2 report', runLabel: 'Run ./fleet.sh -r us-west-2 report' }],
      scenario: () => world({ tagged: true }),
      check: ({ fs, history }) => {
        if (!ran(history, 'fleet.sh')) return null;
        const script = fileText(fs, 'fleet.sh');
        const one = trial(script, '-r us-west-2 report');
        const problem = unreadable(one);
        if (problem) return problem;
        if (one.status !== 0 || !lineWith(one.stdout, ID.demo, 'no Owner tag')) return `\`./fleet.sh -r us-west-2 report\` should report us-west-2 and end with exit code 0. It ended with ${one.status}${one.stderr.trim() ? `, saying: "${one.stderr.trim().split('\n')[0]}"` : ''}.`;
        if (one.stdout.includes(ID.mystery) || one.aws.calls.some((c) => c.region !== 'us-west-2' || c.command === 'describe-regions')) return 'With `-r us-west-2`, only us-west-2 should be asked. The report still went through the other Regions: does `-r` put its value (`$OPTARG`) in `region`?';
        const all = trial(script, 'report');
        if (all.status !== 0 || !same(summaryOf(all.output), ['✓ us-east-1', '✓ us-west-2', '✓ eu-west-1'])) return `Without \`-r\`, \`./fleet.sh report\` should still check all three Regions and end with exit code 0. It ended with ${all.status}.`;
        const dry = trial(script, '-n stop');
        if (!/dry_run=1/.test(dry.stdout)) return /report/.test(dry.output) && /Summary \(report\)/.test(dry.output) ? '`./fleet.sh -n stop` ran the report: `action` still says "report" whatever the command word is. Take it from `$1` after the `shift`.' : '`./fleet.sh -n stop` should reach the stand-in `stop_region` with `dry_run=1`. Does `-n` set `dry_run` to 1?';
        const plain = trial(script, '-y stop');
        if (!/dry_run=0/.test(plain.stdout)) return '`./fleet.sh -y stop` should reach the stand-in `stop_region` with `dry_run=0`. Does `-y` set `confirmed` to 1, and is `y` in the list you give `getopts`?';
        const grouped = trial(script, '-nr eu-west-1 stop');
        if (!/eu-west-1.*dry_run=1/.test(grouped.stdout) || /us-east-1/.test(grouped.stdout)) return '`./fleet.sh -nr eu-west-1 stop` should work like `-n -r eu-west-1`. Let `getopts` do the reading, with `":nyr:"` as its list.';
        const wrong = [
          ['', 'with no command'],
          ['report stop', 'with two command words'],
          ['delete', 'with a command that doesn\'t exist'],
          ['-x report', 'with an unknown option'],
          ['-r', 'where `-r` has no value'],
          ['stop -n', 'where the option comes after the command'],
          ['stop', 'that would stop servers without `-n` or `-y`'],
          ['-r "" -n stop', 'where `-r` has an empty value'],
          ['-r -n report', 'where `-r` is followed by another option instead of a Region'],
          ['-r -n -y stop', 'where `-r` swallows the `-n` that asked for a dry run'],
        ];
        for (const [args, what] of wrong) {
          const t = trial(script, args);
          const call = `\`${`./fleet.sh ${args}`.trim()}\``;
          if (t.status !== 2) return `${call} is a call ${what}. It should end with exit code 2, and it ended with ${t.status}.`;
          if (t.aws.calls.length) return `${call} (a call ${what}) ended with exit code 2, but only after running \`aws ${t.aws.calls[0].service} ${t.aws.calls[0].command}\`. Check the options and the command word before anything else happens.`;
          if (!/usage/i.test(t.stderr)) return `${call} should print the usage line to the error stream. Call \`usage\`.`;
        }
        if (!/delete/.test(trial(script, 'delete').stderr)) return 'Say which word was wrong: print `Unknown command: delete` to the error stream before calling `usage`.';
        return true;
      },
      success: 'A script that reads like a real tool. Try the wrong ways too: `./fleet.sh`, `./fleet.sh -x report`, `./fleet.sh delete`, each followed by `echo $?`. Then `./fleet.sh -n stop`: the stand-in answers, with the dry run switched on. And `./fleet.sh stop` by itself refuses, which is the point. Next you write the real thing.',
    },
    {
      id: 'lights-out',
      kind: 'try',
      title: 'Lights out: stop the dev servers, safely',
      minutes: 25,
      body: `Now \`stop_region\`. Its first lines are in the editor and you've written them before: the two filters from the "filters" step find the running dev instances of one Region, and their IDs go into an array, \`ids\`.

EC2 won't stop instances "by tag": the stop command only takes IDs. So every script like this has two halves, **find the IDs, then act on the IDs**, and that's a good thing: between the two you can count them, print them, and decide not to go on.

Three things are left for you, and each is a place where scripts like this go wrong.

### 1. The empty list

In eu-west-1 there's no dev server tonight, so \`ids\` is empty. Now look at what the next command would become:

\`\`\`text
aws ec2 stop-instances --region eu-west-1 --instance-ids
\`\`\`

An option with nothing after it. Here \`aws\` refuses with an error, and your script would report a failed Region on a night when nothing was wrong. With other commands an empty list is worse than an error: a search with no filter left often means **everything**. So the rule is: **count before you act.** \`\${#ids[@]}\` is the number of items; when it's 0, say so and return.

> **On a Mac this guard does a second job.** The Bash that macOS ships, version 3.2, treats \`"\${ids[@]}"\` of an empty array as an unset variable, and \`set -u\` stops the script there. Checking the count first means that line is never reached with an empty list, on any version.

### 2. The dry run that "fails"

With \`-n\`, the function asks instead of acting. The line that runs the dry run and catches its answer in \`out\` is written. You add the \`case\` from the dry-run step: \`DryRunOperation\` in the answer means allowed, so print what would be stopped and return 0. Anything else is a refusal or a real error: print it to the error stream and return 1, so the summary shows \`✗\` for this Region.

Two ways to write a list inside a message: \`\${#ids[@]}\` is how many, and \`\${ids[*]}\` is all of them as one piece of text with spaces between.

### 3. Stop, then leave the note

For real: \`aws ec2 stop-instances\` with the IDs, then \`aws ec2 create-tags\` to put \`StoppedBy\` = \`fleet.sh\` on each one, so that tomorrow nobody has to guess. Both commands take the whole list at once: \`"\${ids[@]}"\` hands each ID over as its own argument.

Each of the two ends with \`|| return 1\`. The order matters: if the stop fails, the function returns before the tag, and no server ends up labelled "stopped by fleet.sh" while it's still running. Send the JSON answer of \`stop-instances\` to \`/dev/null\`; your own line says what happened.

Do a dry run in the terminal before you press Run:

\`\`\`bash
./fleet.sh -n stop
\`\`\``,
      task: 'Finish the three TODOs in `stop_region`. `./fleet.sh -n stop` must change nothing and print, per Region, `<region>: would stop <how many>: <the IDs>` or `<region>: nothing to stop`. `./fleet.sh -y stop` must stop every running dev instance, tag each `StoppedBy` = `fleet.sh`, and print `<region>: stopped <how many>: <the IDs>`. A Region where AWS refuses gets a `✗` and makes the exit code 1.',
      hint: 'TODO 1: `if [ "${#ids[@]}" -eq 0 ]; then echo "$r: nothing to stop"; return 0; fi`. TODO 2: `case "$out" in *DryRunOperation*) echo "$r: would stop ${#ids[@]}: ${ids[*]}"; return 0 ;; *) echo "$out" >&2; return 1 ;; esac`. TODO 3: `aws ec2 stop-instances --region "$r" --instance-ids "${ids[@]}" > /dev/null || return 1`, then `aws ec2 create-tags --region "$r" --resources "${ids[@]}" --tags "Key=StoppedBy,Value=fleet.sh" || return 1`, then the `echo`.',
      solution: FLEET_SOLUTION,
      files: [{ path: 'fleet.sh', starter: STOP_STARTER, executable: true, runCommand: './fleet.sh -y stop', runLabel: 'Run ./fleet.sh -y stop' }],
      scenario: () => world({ tagged: true }),
      check: ({ fs, history }) => {
        if (!ran(history, 'fleet.sh')) return null;
        const script = fileText(fs, 'fleet.sh');
        const dev = [ID.api, ID.batch, ID.mystery, ID.ml];
        const notDev = [ID.web1, ID.web2, ID.demo, ID.docs];
        // Every night of this check starts as the tags step left the account: the mystery server is Lee's, and dev
        const night = (args, situation = {}) => trial(script, args, { tagged: true, ...situation });

        // 1. The dry run
        const dry = night('-n stop');
        const problem = unreadable(dry);
        if (problem) return problem;
        if (dev.some((id) => state(dry.aws, id) !== 'running') || realStops(dry.aws).length) return '`./fleet.sh -n stop` stopped instances. With `-n` the function has to return before the real `stop-instances`: both choices of the `case` end with a `return`.';
        if (dry.aws.calls.some((c) => c.command === 'create-tags')) return '`./fleet.sh -n stop` tagged instances as stopped, and they\'re still running. A dry run changes nothing: return before the tagging.';
        if (dry.aws.calls.some((c) => c.command === 'stop-instances' && c.region === 'eu-west-1')) return 'In eu-west-1 there\'s no dev server, and the script still called `aws ec2 stop-instances` there, with an empty list. Count first (the first TODO): when `${#ids[@]}` is 0, print `<region>: nothing to stop` and return 0.';
        if (!lineWith(dry.stdout, 'eu-west-1', 'nothing to stop')) return 'For a Region with no running dev server, print `<region>: nothing to stop`.';
        const east = lineWith(dry.stdout, 'us-east-1', 'would stop');
        if (!east || !lineWith(dry.stdout, 'us-west-2', 'would stop')) return 'With `-n`, a Region where the stop would be allowed should print `<region>: would stop <how many>: <the IDs>` (the second TODO). The answer of the dry run is in `$out`: look for `DryRunOperation` in it with a `case`.';
        if (!east.includes(ID.api) || !east.includes(ID.batch) || !east.includes(ID.mystery) || !/would stop 3\b/.test(east)) return `The dry-run line for us-east-1 should say how many and which: \`us-east-1: would stop 3: ${ID.api} ${ID.batch} ${ID.mystery}\`. Use \`\${#ids[@]}\` and \`\${ids[*]}\`.`;
        if (dry.status !== 0 || !same(summaryOf(dry.output), ['✓ us-east-1', '✓ us-west-2', '✓ eu-west-1'])) return `A dry run in which everything would be allowed should end with three ✓ and exit code 0. It ended with ${dry.status}: does each choice of the \`case\` \`return\` the right number?`;

        // 2. For real
        const real = night('-y stop');
        const stillOn = dev.find((id) => state(real.aws, id) !== 'stopped');
        if (stillOn) return `After \`./fleet.sh -y stop\`, \`${stillOn}\` is still running. Stop the instances in \`"\${ids[@]}"\` with \`aws ec2 stop-instances\`, in the Region the function was given (\`--region "$r"\`).`;
        const victim = notDev.find((id) => state(real.aws, id) !== 'running');
        if (victim) return `\`${victim}\` was stopped, and it isn't a dev server. Only the IDs in \`ids\` may be stopped.`;
        const untagged = dev.find((id) => real.aws.instance(id).tags.StoppedBy !== 'fleet.sh');
        if (untagged) return `The dev servers are stopped. Now the note (the third TODO): \`${untagged}\` has no tag \`StoppedBy\` = \`fleet.sh\`. Use \`aws ec2 create-tags\` with \`--resources "\${ids[@]}"\`.`;
        const mislabelled = [...notDev, ID.oldReport].find((id) => real.aws.instance(id).tags.StoppedBy !== undefined);
        if (mislabelled) return `\`${mislabelled}\` got the \`StoppedBy\` tag, and this run didn't stop it. Tag only the instances in \`ids\`.`;
        if (!lineWith(real.stdout, 'us-east-1', 'stopped 3', ID.api, ID.batch, ID.mystery) || !lineWith(real.stdout, 'us-west-2', 'stopped 1', ID.ml)) return `Stopped and tagged. Say so, one line per Region: \`us-east-1: stopped 3: ${ID.api} ${ID.batch} ${ID.mystery}\`.`;
        if (/StoppingInstances/.test(real.stdout)) return 'It works. Send the JSON answer of `aws ec2 stop-instances` to `/dev/null`, so the output is your own lines and the summary.';
        if (real.status !== 0 || !same(summaryOf(real.output), ['✓ us-east-1', '✓ us-west-2', '✓ eu-west-1'])) return `On a night when everything works, \`./fleet.sh -y stop\` should end with three ✓ and exit code 0. It ended with ${real.status}.`;

        // 3. Nights when AWS says no
        const refused = { 'ec2:StopInstances': false };
        const dryNo = night('-n stop', { guard: refused });
        if (/would stop/.test(dryNo.stdout)) return 'I ran `./fleet.sh -n stop` with a sign-in that isn\'t allowed to stop anything, and the script still printed "would stop". Only an answer that contains `DryRunOperation` means yes. Anything else: print it to the error stream and return 1.';
        if (dryNo.status !== 1 || !same(summaryOf(dryNo.output), ['✗ us-east-1', '✗ us-west-2', '✓ eu-west-1'])) return 'With a sign-in that isn\'t allowed to stop anything, the dry run should show `✗` for the two Regions that have dev servers and end with exit code 1. A refused dry run has to `return 1`.';
        if (!/UnauthorizedOperation/.test(dryNo.stderr)) return 'When the dry run is refused, show why: print `$out` to the error stream (`echo "$out" >&2`).';
        // A dry run can fail for other reasons than "not allowed": here AWS says "too many requests"
        const busy = night('-n stop', { guard: { 'ec2:StopInstances': 'RequestLimitExceeded' } });
        if (/would stop/.test(busy.stdout) || busy.status !== 1) return 'I ran `./fleet.sh -n stop` on a night when AWS answered the dry run with a different error (`RequestLimitExceeded`: too many requests), and the script took that for a yes. "Not `UnauthorizedOperation`" isn\'t a yes. Only `DryRunOperation` is: make it the one pattern that prints "would stop", and let `*)` catch everything else.';
        const realNo = night('-y stop', { guard: refused });
        if (dev.some((id) => realNo.aws.instance(id).tags.StoppedBy !== undefined)) return 'With a sign-in that isn\'t allowed to stop anything, the stop failed, and the script still tagged the servers `StoppedBy` = `fleet.sh`. They\'re running, so that note is a lie. End the `stop-instances` line with `|| return 1`.';
        if (realNo.status !== 1 || !same(summaryOf(realNo.output), ['✗ us-east-1', '✗ us-west-2', '✓ eu-west-1'])) return 'When `aws ec2 stop-instances` fails, the Region should get a `✗` and the script should end with exit code 1: end that line with `|| return 1`.';
        if (/stopped \d/.test(realNo.stdout)) return 'With a sign-in that isn\'t allowed to stop anything, the stop was refused, and the script still printed "stopped". Print that line last, after both commands have worked.';
        const noNote = night('-y stop', { guard: { 'ec2:CreateTags': false } });
        if (noNote.status !== 1 || !same(summaryOf(noNote.output), ['✗ us-east-1', '✗ us-west-2', '✓ eu-west-1'])) return 'One line left. I let the stop work and made the tagging fail. The servers are off with no note on them, and the summary still says ✓. The `create-tags` line needs `|| return 1` too.';
        // Another night: a dev server nobody has seen before
        const newcomer = night('-y stop', { change: (ec2) => { ec2['eu-west-1'].instances.push({ id: 'i-0c3d4e5f6a7b80009', type: 't3.small', state: 'running', launched: '2026-10-28T07:30:00Z', tags: { Env: 'dev', Owner: 'lee' } }); } });
        if (newcomer.aws.instance('i-0c3d4e5f6a7b80009').state !== 'stopped') return 'That works for tonight\'s servers. Then I started a new dev server in eu-west-1, and it was left running. Stop the IDs that the search at the top of the function found, `"${ids[@]}"`, whatever they are.';
        return true;
      },
      success: 'Four dev servers are off, each with a note (Lee\'s load test among them, thanks to its new tags), and four servers that aren\'t yours to stop never noticed. Look at one: `aws ec2 describe-instances --instance-ids ' + ID.api + ' --query "Reservations[].Instances[].[State.Name, Tags[?Key==\'StoppedBy\'] | [0].Value]" --output text`. Run `./fleet.sh -y stop` again: nothing to stop, three ✓. A script you can run twice without harm is one you can schedule.',
    },
    {
      id: 'schedule',
      kind: 'try',
      title: 'Every weekday evening',
      minutes: 10,
      body: `"Outside working hours" is a schedule, and you've had a scheduler since Tutorial 1. The fifth cron field is the day of the week, and \`1-5\` is Monday to Friday:

\`\`\`text
0 20 * * 1-5   every weekday at 20:00
\`\`\`

Two things to get right before you trust it.

**Whose 8 p.m.?** Cron uses the clock of the computer it runs on, and servers are usually set to UTC. 20:00 UTC is the middle of the working day in California and late evening in Berlin. Check with \`date\` on the machine, and write the hour in *its* time.

\`\`\`bash
date
\`\`\`

**Say yes in advance.** Nobody is at the keyboard at night, so the scheduled line carries the \`-y\` itself: \`fleet.sh -y stop\`.

**Keep the output.** As in Tutorial 3, a job that runs at night needs \`>> file 2>&1\`, or its summary is printed to nobody. And because \`fleet.sh\` ends with exit code 1 when a Region failed, whatever watches your cron jobs can raise the alarm without reading a word.

**Cron's \`PATH\` is short.** A cron job starts with a much shorter list of folders than your terminal has (Tutorial 5), so it may not find \`aws\`. On a real machine, put a line like \`PATH=/usr/local/bin:/usr/bin:/bin\` at the top of the crontab.

Starting the servers again in the morning is the owners' job here: the \`StoppedBy\` tag tells them what happened, and a server nobody starts for a month was not needed.

### The same job without a server of your own

There's something odd about keeping one server running all night so it can switch the others off. AWS has a scheduler that needs no server: **Amazon EventBridge Scheduler**. A schedule there can call an AWS action directly, such as EC2's \`StopInstances\` with a list of instance IDs, at a time you give in a time zone you choose. It can't run a Bash script, so it fits a fixed list of servers. For "find whatever is tagged dev tonight", the schedule would start a small program instead, which is what AWS Lambda is for (the Python and JavaScript courses build those).`,
      task: 'Schedule `/home/learner/fleet.sh -y stop` for **20:00, Monday to Friday**, with its output and errors appended to `/home/learner/fleet.log`.',
      hint: '`echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" > jobs.txt`, then `crontab jobs.txt` and `crontab -l`.',
      solution: 'echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" > jobs.txt\ncrontab jobs.txt\ncrontab -l',
      scenario: () => world({ tagged: true, files: { 'fleet.sh': runnable(FLEET_SOLUTION) } }),
      check: ({ shell }) => {
        const tab = shell.crontab;
        if (!tab) return null;
        const line = tab.split('\n').find((l) => /fleet\.sh/.test(l) && !l.trim().startsWith('#'));
        if (!line) return null;
        const fields = line.trim().split(/\s+/);
        if (/\s-\w*n\w*\s/.test(line)) return 'With `-n` the job would only ever ask, and never stop anything. Schedule the real `stop`, with `-y`.';
        if (/fleet\.sh\s+stop\b/.test(line)) return 'Without `-y` the script refuses to stop anything (try `./fleet.sh stop; echo $?`), and nobody is there at night to read why. Schedule `/home/learner/fleet.sh -y stop`.';
        if (!/fleet\.sh\s+-y\s+stop\b/.test(line)) return 'Schedule the `stop` command: `/home/learner/fleet.sh -y stop`.';
        if (!/^0+$/.test(fields[0]) || fields[1] !== '20') return 'The schedule should start with `0 20`: minute 0 of hour 20.';
        if (fields[2] !== '*' || fields[3] !== '*') return 'Leave the day of the month and the month as `*`: every day of every month, and the fifth field narrows it to weekdays.';
        if (!/^(1-5|1,2,3,4,5|mon-fri)$/i.test(fields[4])) return 'The fifth field is the day of the week. Monday to Friday is `1-5`. With `*` the dev servers would also be stopped on Saturday and Sunday evenings, which is harmless here, but it isn\'t what was asked.';
        if (!/>>\s*\S+/.test(line)) return 'Scheduled. Add `>> /home/learner/fleet.log 2>&1` so each night\'s summary is kept.';
        if (!/>>\s*\S*fleet\.log(\s|$)/.test(line)) return 'Append the output to `/home/learner/fleet.log`, as the task asks: `>> /home/learner/fleet.log 2>&1`.';
        if (/2>&1.*>>/.test(line)) return 'Put `2>&1` after `>> /home/learner/fleet.log`. The line is read left to right: written first, `2>&1` sends the errors to where the output went before it was pointed at the file.';
        return /2>&1/.test(line) ? true : 'Add `2>&1`, so the error messages (a refused stop, a Region that failed) go to the log too.';
      },
      success: 'From tomorrow, the dev servers go dark at eight on weekdays, and `fleet.log` grows by one summary a night. Every hour they are off is an hour of instance time nobody pays for.',
    },
    {
      id: 'guard-rails',
      kind: 'read',
      title: 'Guard rails: a sign-in that can only stop dev servers',
      minutes: 10,
      body: `Your script only stops instances tagged \`Env\` = \`dev\`. That's a promise made by a filter on one line, and a typo can break it. The practice account refused to stop \`web-prod-1\` for a different reason: its sign-in **couldn't**. Give your real nightly job the same kind of sign-in, and the worst bug you can write stops a dev server.

In Tutorial 3 a policy limited actions to one bucket. EC2 lets a policy go further and look at the **tags of the instance** being acted on:

\`\`\`json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "LookAtEverything",
      "Effect": "Allow",
      "Action": ["ec2:DescribeInstances", "ec2:DescribeRegions"],
      "Resource": "*"
    },
    {
      "Sid": "StopOnlyDev",
      "Effect": "Allow",
      "Action": "ec2:StopInstances",
      "Resource": "arn:aws:ec2:*:111122223333:instance/*",
      "Condition": {
        "StringEquals": { "aws:ResourceTag/Env": "dev" }
      }
    },
    {
      "Sid": "LeaveANoteOnDev",
      "Effect": "Allow",
      "Action": "ec2:CreateTags",
      "Resource": "arn:aws:ec2:*:111122223333:instance/*",
      "Condition": {
        "StringEquals": { "aws:ResourceTag/Env": "dev" },
        "ForAllValues:StringEquals": { "aws:TagKeys": ["StoppedBy"] }
      }
    }
  ]
}
\`\`\`

Read it as three sentences:

- **Look at everything.** The \`Describe\` actions can't be limited to certain instances, so their resource is \`"*"\`. That's normal for read-only EC2 actions.
- **Stop an instance, but only one whose \`Env\` tag is \`dev\`.** \`aws:ResourceTag/Env\` is the value of the \`Env\` tag on the instance the request is about. \`111122223333\` stands for your account number, and the \`*\` after \`ec2:\` means any Region.
- **Tag a dev instance, but only with the key \`StoppedBy\`.** \`aws:TagKeys\` is the list of keys in the request. Without that last condition, the job could rewrite the \`Env\` tag, and whoever can change \`Env\` decides what counts as a dev server.

There's no \`ec2:TerminateInstances\` anywhere, and what isn't allowed is denied. With this policy, \`--dry-run\` on a production server answers \`UnauthorizedOperation\`, as you saw.

The same thought, the other way round: **the tags are now part of your security.** Anyone who may tag instances can put \`Env\` = \`dev\` on a production server and have it switched off at eight. Keep the permission to set \`Env\` with few people.

### Things this script doesn't know

- **Servers in an Auto Scaling group.** Amazon EC2 Auto Scaling keeps a set number of instances running. Stop one, and the group treats it as unhealthy, **terminates** it and starts a new one, so its disk is gone. For those, change the group's size instead of stopping its members.
- **Instance store volumes.** Some instance types come with a temporary disk that is erased at every stop. Before you tag such a server \`Env\` = \`dev\`, make sure nothing on that disk matters.
- **A very large fleet.** \`describe-instances\` answers in pages. The command line fetches all the pages for you, but with \`--output text\` it runs your \`--query\` once per page, so \`length(...)\` would print one number per page. At that size, print one line per instance and count with \`wc -l\`.
- **Elastic IP addresses** (a public address you reserve and keep). A stopped instance stops costing instance time. An Elastic IP address attached to it is still billed.

### In the console

*EC2* → *Instances* shows one Region at a time: the Region menu is at the top right. **AWS Global View** (search for it in the console) lists instances from every Region on one page. It can look, and it can't change anything. For money, the *Billing and Cost Management* console can split the bill by tag, once a tag has been **activated** there as a cost allocation tag: one more reason to tag every server with its owner.

> **For the Developer Associate exam:** know that \`--filters\` runs at the service and \`--query\` on your computer, that a policy's \`Condition\` can compare a tag of the resource (\`aws:ResourceTag/key\`), and that a request with \`DryRun\` answers \`DryRunOperation\` when you have the permission and \`UnauthorizedOperation\` when you don't.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'You stop an instance on Friday evening and start it on Monday morning. What were you billed for over the weekend?', options: ['Nothing at all', 'The instance, at half price', 'Its EBS volumes (the disk), but no instance time', 'The instance at full price: stopping doesn\'t change the bill'], answer: 2, explain: 'A stopped instance isn\'t billed for instance time. Its disks are kept, and storage is still billed. Terminating is what ends everything, including the server.' },
        { q: 'What does `--query "Reservations[].Instances[].InstanceId"` give you?', options: ['One flat list with the ID of every instance in every reservation', 'The ID of the first instance only', 'A list of reservations', 'An error: IDs need a filter'], answer: 0, explain: '`[]` means "for each item of this list", and it merges the results into one list. Instances sit two levels down, inside reservations.' },
        { q: 'Where does the work happen for `--filters` and for `--query`?', options: ['Both on your computer', 'Both at AWS', '`--filters` at AWS, which sends only what matches; `--query` on your computer, after everything was sent', '`--query` at AWS, `--filters` on your computer'], answer: 2, explain: 'Filters choose which instances AWS sends. The query then picks fields out of what arrived. Use filters for the choosing, and the query for the shaping.' },
        { q: 'Why can\'t `--filters` find the instances that have **no** `Owner` tag?', options: ['Tags can\'t be filtered at all', 'It can, with `tag-key`', 'You need `--filters Name=tag:Owner,Values=None`', 'A filter can only match something that is there; for something missing you check on your side, for example for `None` in text output'], answer: 3, explain: '`tag-key` finds instances that *have* the key. EC2 has no filter for "doesn\'t have". Ask for the column and test for `None`.' },
        { q: '`aws ec2 stop-instances --instance-ids i-0abc... --dry-run` prints an error with `DryRunOperation` and ends with exit code 254. What happened?', options: ['The instance was stopped, with a warning', 'You aren\'t allowed to stop it', 'Nothing was changed, and the real command would have been allowed', 'The instance ID doesn\'t exist'], answer: 2, explain: 'EC2\'s dry run always answers with an error: `DryRunOperation` for "you may", `UnauthorizedOperation` for "you may not". A script reads the words, because the exit code is non-zero both times.' },
        { q: 'In `getopts ":nr:" opt`, what does the colon after `r` mean?', options: ['`-r` takes a value, which arrives in `OPTARG`', '`-r` is required', '`-r` may be repeated', '`-r` must come last'], answer: 0, explain: 'A letter followed by a colon takes a value. The colon at the very front is different: it tells `getopts` to stay quiet so you can print your own messages.' },
        { q: 'A function fills `ids` from a search that found nothing, then runs `aws ec2 stop-instances --instance-ids "${ids[@]}"`. What should the script have done first?', options: ['Sorted the array', 'Checked `${#ids[@]}` and returned when it\'s 0', 'Used `$ids` without quotes', 'Run the command twice'], answer: 1, explain: 'An empty list turns the command into one with a missing value. Here that\'s an error; in other tools an empty list can mean "everything". Count before you act. On a Mac\'s Bash 3.2 the same check also avoids an "unbound variable" stop under `set -u`.' },
        { q: 'Your filter is `Name=tag:env,Values=dev`. The servers are tagged `Env` = `dev`. What do you get?', options: ['The dev servers', 'An error about the tag name', 'An empty list and exit code 0', 'Every server'], answer: 2, explain: 'Tag keys are case-sensitive, and a filter that matches nothing isn\'t an error. An empty answer always deserves a second look at the spelling, and at the Region.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'b6-stop-term', front: 'Stop vs terminate an EC2 instance', back: '**Stop**: switched off, disk kept, can be started again; no instance charge, storage still billed. **Terminate**: deleted for good, and its root volume with it by default.', tags: ['ec2'], difficulty: 'easy' },
        { id: 'b6-ids', front: 'Print the IDs of all instances in the Region, as text', back: '`aws ec2 describe-instances --query "Reservations[].Instances[].InstanceId" --output text`', hint: 'instances are inside reservations', tags: ['ec2', 'query'], difficulty: 'medium' },
        { id: 'b6-rows', front: 'One line per instance with its ID and state', back: '`--query "Reservations[].Instances[].[InstanceId, State.Name]" --output text` — square brackets make columns', tags: ['query'], difficulty: 'medium' },
        { id: 'b6-tag', front: 'In `--query`, the value of an instance\'s `Owner` tag', back: '`Tags[?Key==\'Owner\'] | [0].Value` — text output prints `None` when there is no such tag', tags: ['query', 'tags'], difficulty: 'hard' },
        { id: 'b6-filters', front: 'Only the running instances tagged `Env` = `dev`', back: '`--filters "Name=instance-state-name,Values=running" "Name=tag:Env,Values=dev"` — several filters: all must match; several values: any may match', tags: ['ec2', 'filters'], difficulty: 'medium' },
        { id: 'b6-dry', front: 'What does `--dry-run` answer on an `aws ec2` command?', back: 'Never a plain yes: `DryRunOperation` = it would have worked, `UnauthorizedOperation` = not allowed. Nothing is changed either way.', tags: ['ec2', 'dry run'], difficulty: 'medium' },
        { id: 'b6-array', front: 'Make an array from text, count it, and pass every item to a command', back: '`ids=($found)`, `${#ids[@]}`, `"${ids[@]}"`', hint: 'check the count before using it', tags: ['arrays'], difficulty: 'medium' },
        { id: 'b6-getopts', front: 'Read the options `-n` (a switch) and `-r value`', back: '`while getopts ":nr:" opt; do case "$opt" in n) ... ;; r) region="$OPTARG" ;; *) usage ;; esac; done; shift $((OPTIND - 1))`. Then check the value: an empty one, or one that starts with `-`, is wrong usage.', tags: ['getopts', 'case'], difficulty: 'hard' },
        { id: 'b6-case', front: 'Test whether `$out` contains the word DryRunOperation', back: '`case "$out" in *DryRunOperation*) echo yes ;; *) echo no ;; esac`', tags: ['case'], difficulty: 'medium' },
        { id: 'b6-date', front: 'The date 30 days ago, on a Mac and on Linux', back: '`date -u -v-30d +%F 2>/dev/null || date -u -d "30 days ago" +%F`', hint: 'try one, fall back to the other', tags: ['date'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 45,
      body: `Run \`fleet.sh\` against your own AWS account, on **one** small instance that you launch for the purpose and delete at the end. You never log in to it: it only has to exist, be tagged, be stopped, and go away. You need the AWS command line and the admin sign-in from *Start here*.

> **Only on an account that is yours alone.** \`./fleet.sh -y stop\` stops *every* running instance tagged \`Env\` = \`dev\` in the Regions it's given. On a study account that's the one you're about to create. On an account you share with anyone, don't run \`stop\` at all.

1. **The project folder.** The button at the bottom of this page downloads the finished script.

\`\`\`sh
mkdir -p ~/aws-study-projects/bash/fleet
cd ~/aws-study-projects/bash/fleet
\`\`\`

Move the downloaded \`fleet.sh\` into this folder, then:

\`\`\`sh
chmod +x fleet.sh
\`\`\`

2. **Pick your Region and an instance type.** Use the Region of your sign-in (\`aws configure get region\` prints it; if it prints nothing, write \`REGION=us-east-1\` instead of the first line below). Then ask which instance types count as Free Tier eligible there today:

\`\`\`sh
REGION=$(aws configure get region)
aws ec2 describe-instance-types --region "$REGION" --filters Name=free-tier-eligible,Values=true --query "InstanceTypes[].[InstanceType]" --output text | sort
\`\`\`

The steps below use \`t3.micro\`. If it isn't in your list, use one that is, with \`x86_64\` processors (a type whose name has a \`g\` after the number, like \`t4g\`, needs a different image).

3. **Launch one instance**, tagged from its first second, and keep its ID. An *image* (AWS calls it an AMI) is the ready-made disk an instance starts from: here, Amazon Linux for Intel/AMD (\`x86_64\`) processors. The \`--image-id\` line asks for the current Amazon Linux 2023 image by its public name, so there's no image ID to look up or to go stale:

\`\`\`sh
ID=$(aws ec2 run-instances --region "$REGION" \\
  --image-id resolve:ssm:/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64 \\
  --instance-type t3.micro \\
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=fleet-practice},{Key=Env,Value=dev}]' \\
  --query "Instances[0].InstanceId" --output text)
echo "$ID"
aws ec2 wait instance-running --region "$REGION" --instance-ids "$ID"
\`\`\`

If \`echo "$ID"\` prints nothing later on (a new terminal forgets variables), find the instance again by its name: \`ID=$(aws ec2 describe-instances --region us-east-1 --filters "Name=tag:Name,Values=fleet-practice" "Name=instance-state-name,Values=pending,running,stopping,stopped" --query "Reservations[].Instances[].InstanceId" --output text)\`, with your own Region.

There's no key pair (the key you'd log in with) and no security group (the firewall rules) in that command, on purpose. Nobody can log in to this server, and it gets the default security group, which lets nothing in from the internet unless you've changed it. \`aws ec2 wait\` returns when the instance is running. (An instance lives in a private network called a VPC, and AWS gives every Region a *default VPC*. If the launch fails because yours was deleted, \`aws ec2 create-default-vpc --region "$REGION"\` creates one.)

4. **The report.** Your instance has no \`Owner\` tag, so it should be on it:

\`\`\`sh
./fleet.sh -r "$REGION" report
\`\`\`

Then run \`./fleet.sh report\` with no \`-r\`. It asks every Region that is switched on for your account, which takes a little while, and it's the first time you see all of them at once. Anything in there you didn't expect?

5. **Write the owner on it**, and run the report again. The line is gone:

\`\`\`sh
aws ec2 create-tags --region "$REGION" --resources "$ID" --tags "Key=Owner,Value=me"
./fleet.sh -r "$REGION" report
\`\`\`

6. **Lights out.** Dry run first, and read the ID it names. Then for real:

\`\`\`sh
./fleet.sh -n -r "$REGION" stop
./fleet.sh -y -r "$REGION" stop; echo "exit code: $?"
aws ec2 wait instance-stopped --region "$REGION" --instance-ids "$ID"
aws ec2 describe-instances --region "$REGION" --instance-ids "$ID" --query "Reservations[].Instances[].[State.Name, Tags[?Key=='StoppedBy'] | [0].Value]" --output text
\`\`\`

It should say \`stopped\` and \`fleet.sh\`. Run the stop once more: \`nothing to stop\`.

7. **Optional: see the wrong-usage exits.** \`./fleet.sh; echo $?\`, \`./fleet.sh -x report; echo $?\` and \`./fleet.sh delete; echo $?\` each print the usage line and \`2\`, without calling AWS.

8. **Clean up: terminate the instance.** This is the one time in this tutorial you terminate, by hand, with the ID in front of you:

\`\`\`sh
echo "$ID"
aws ec2 terminate-instances --region "$REGION" --instance-ids "$ID"
aws ec2 wait instance-terminated --region "$REGION" --instance-ids "$ID"
aws ec2 describe-instances --region "$REGION" --filters "Name=tag:Name,Values=fleet-practice" --query "Reservations[].Instances[].[InstanceId, State.Name]" --output text
\`\`\`

The last command should say \`terminated\`. A terminated instance stays in the list for a while (usually less than an hour) and then disappears by itself. Its disk was deleted with it. To be sure nothing is left behind, this should print nothing:

\`\`\`sh
aws ec2 describe-volumes --region "$REGION" --filters Name=status,Values=available --query "Volumes[].VolumeId" --output text
\`\`\`

If you created a default VPC in step 3, it can stay: a VPC by itself costs nothing.

9. **Push \`fleet.sh\` to GitHub** with a README that shows a report and a summary. The script holds no account number, no IDs and no keys.

**On a Mac,** the built-in \`/bin/bash\` is version 3.2. The script sticks to what that version has, and its \`date\` line tries the Mac form first. If the cutoff ever looks wrong, run that line by itself.

**Cost.** On a new account, the instance's time is paid from your Free Tier credits while they last. Without credits, at the time of writing (November 2026) a \`t3.micro\` costs about one US cent an hour in \`us-east-1\` (today's prices are on the [EC2 On-Demand pricing page](https://aws.amazon.com/ec2/pricing/on-demand/)), and AWS also bills by the hour for its public IP address and by the month for its disk; for the hour this exercise takes, that's a few cents at most. The commands themselves (\`describe\`, \`stop\`, \`create-tags\`) are free. What costs money is forgetting step 8.

**Don't schedule it** on your own computer unless you really have dev servers to stop. If you do: \`crontab -e\`, the line from the lesson with your full path and the hour in your computer's time zone, and above it a line \`PATH=/usr/local/bin:/usr/bin:/bin\` so cron can find \`aws\`. The sign-in from *Start here* expires after a few hours, so a job that runs every night needs credentials of its own: on an EC2 server, an IAM role (Tutorial 3) with the policy from the guard-rails step.`,
      downloads: [
        { label: 'Download fleet.sh', filename: 'fleet.sh', content: () => FLEET_SOLUTION },
      ],
      checklist: [
        'The report showed my instance with "no Owner tag", and stopped showing it once I tagged it',
        'The dry run named my instance and changed nothing',
        '`./fleet.sh -y stop` stopped it and tagged it StoppedBy = fleet.sh, with exit code 0',
        'I terminated the instance, and the last two commands of step 8 show nothing left running or stored',
        'fleet.sh is on GitHub',
      ],
    },
  ],
};

export default tutorial;
