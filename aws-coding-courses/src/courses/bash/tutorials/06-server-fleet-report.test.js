// Tutorial 6's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (doing nothing, the starter, the
// classic mistakes) and right answers written in other styles, which must.
// Each case: [step id, what it is, the verdict expected, the commands or the file's text].
import { describe, it, expect } from 'vitest';
import { Shell } from '../../../engine/shell/shell';
import tutorial, * as T from './06-server-fleet-report';

const { ID } = T;
const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (script, from, to) => {
  if (!script.includes(from)) throw new Error(`"${from}" is not in the script`);
  return script.split(from).join(to);
};
const verdictOf = (v) => (v === true ? 'PASS' : v === null ? 'NULL' : `FAIL: ${v}`);

// A terminal step: the commands are typed one after the other, and the step's
// check gives its verdict on the last one
const typed = (id, commands) => {
  const s = step(id);
  const shell = new Shell(s.scenario());
  let result;
  for (const command of [].concat(commands)) result = shell.run(command);
  return verdictOf(s.check({ shell, fs: shell.fs, aws: shell.aws, result, history: shell.history }));
};

// An editor step: the file goes into a fresh practice server and the Run button's command runs
const edited = (id, text, command) => {
  const s = step(id);
  const shell = new Shell(s.scenario());
  const [file] = s.files;
  shell.fs.write(file.path, text);
  shell.fs.node(file.path).mode = 0o755;
  const result = shell.run(command || file.runCommand);
  return verdictOf(s.check({ shell, fs: shell.fs, aws: shell.aws, result, history: shell.history }));
};

const IDS = '--query "Reservations[].Instances[].InstanceId" --output text';
const RUNNING = '"Name=instance-state-name,Values=running"';

const TERMINAL = [
  // ---------------- query
  ['query', 'solution', 'PASS', step('query').solution],
  ['query', 'do nothing', 'NULL', 'ls'],
  ['query', 'the whole JSON', 'FAIL', 'aws ec2 describe-instances'],
  ['query', 'JSON list of IDs', 'FAIL', 'aws ec2 describe-instances --query "Reservations[].Instances[].InstanceId"'],
  ['query', 'the states', 'FAIL', 'aws ec2 describe-instances --query "Reservations[].Instances[].State.Name" --output text'],
  ['query', 'only the running ones', 'NULL', `aws ec2 describe-instances --filters ${RUNNING} ${IDS}`],
  ['query', 'IDs typed by hand', 'NULL', `echo ${ID.web1} ${ID.web2} ${ID.api} ${ID.batch} ${ID.mystery} ${ID.oldReport}`],
  ['query', 'style: [*]', 'PASS', 'aws ec2 describe-instances --query "Reservations[*].Instances[*].InstanceId" --output text'],
  ['query', 'style: one per line', 'PASS', 'aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId]" --output text'],
  ['query', 'style: single shell quotes', 'PASS', "aws ec2 describe-instances --output text --query 'Reservations[].Instances[].InstanceId'"],
  ['query', 'style: jq', 'PASS', "aws ec2 describe-instances | jq -r '.Reservations[].Instances[].InstanceId'"],
  ['query', 'as a table', 'FAIL', 'aws ec2 describe-instances --query "Reservations[].Instances[].InstanceId" --output table'],
  ['query', 'mistake: a name that is not there (InstanceID)', 'FAIL', 'aws ec2 describe-instances --query "Reservations[].Instances[].InstanceID" --output text'],
  ['query', 'style: options in front of the service', 'PASS', 'aws --output text ec2 describe-instances --query "Reservations[].Instances[].InstanceId"'],
  ['query', 'style: AWS_REGION in front', 'PASS', `AWS_REGION=us-east-1 aws ec2 describe-instances ${IDS}`],
  // ---------------- columns
  ['columns', 'solution', 'PASS', step('columns').solution],
  ['columns', 'mistake: no | [0], so the owner is a list', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'].Value]" --output text`],
  ['columns', 'mistake: JSON', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'] | [0].Value]"`],
  ['columns', 'mistake: four columns', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, InstanceType, State.Name, Tags[?Key=='Owner'] | [0].Value]" --output text`],
  ['columns', 'mistake: "Owner" in double quotes is a field name', 'FAIL', `aws ec2 describe-instances --query 'Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=="Owner"] | [0].Value]' --output text`],
  ['columns', 'mistake: only the running ones', 'FAIL', `aws ec2 describe-instances --filters ${RUNNING} --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'] | [0].Value]" --output text`],
  ['columns', 'style: braces with titles in a b c order', 'PASS', `aws ec2 describe-instances --query "Reservations[].Instances[].{a: InstanceId, b: State.Name, c: Tags[?Key=='Owner'] | [0].Value}" --output text`],
  ['columns', 'do nothing', 'NULL', 'ls'],
  ['columns', 'as a table', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].{ID: InstanceId, State: State.Name, Owner: Tags[?Key=='Owner'] | [0].Value}" --output table`],
  ['columns', 'the Name tag', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Name'] | [0].Value]" --output text`],
  ['columns', 'mistake: owner in lower case', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='owner'] | [0].Value]" --output text`],
  ['columns', 'mistake: wrong order', 'FAIL', `aws ec2 describe-instances --query "Reservations[].Instances[].[State.Name, InstanceId, Tags[?Key=='Owner'] | [0].Value]" --output text`],
  ['columns', 'mistake: two columns', 'NULL', 'aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name]" --output text'],
  ['columns', 'style: [0] after .Value', 'PASS', `aws ec2 describe-instances --query "Reservations[].Instances[].[InstanceId, State.Name, Tags[?Key=='Owner'].Value | [0]]" --output text`],
  ['columns', 'style: backticks in single quotes', 'PASS', 'aws ec2 describe-instances --query \'Reservations[*].Instances[*].[InstanceId, State.Name, Tags[?Key==`Owner`] | [0].Value]\' --output text'],
  // ---------------- filters
  ['filters', 'solution', 'PASS', step('filters').solution],
  ['filters', 'do nothing', 'NULL', 'ls'],
  ['filters', 'mistake: no state filter', 'FAIL', `ids=$(aws ec2 describe-instances --filters "Name=tag:Env,Values=dev" ${IDS})`],
  ['filters', 'mistake: no tag filter', 'FAIL', `ids=$(aws ec2 describe-instances --filters ${RUNNING} ${IDS})`],
  ['filters', 'mistake: Dev with a capital', 'FAIL', `ids=$(aws ec2 describe-instances --filters ${RUNNING} "Name=tag:Env,Values=Dev" ${IDS})`],
  ['filters', 'mistake: the JSON in ids', 'FAIL', `ids=$(aws ec2 describe-instances --filters ${RUNNING} "Name=tag:Env,Values=dev")`],
  ['filters', 'right answer without --filters', 'FAIL', `ids=$(aws ec2 describe-instances --query "Reservations[].Instances[?State.Name=='running' && Tags[?Key=='Env' && Value=='dev']][].InstanceId" --output text)`],
  ['filters', 'IDs typed by hand', 'FAIL', `ids="${ID.api} ${ID.batch}"`],
  ['filters', 'mistake: --filters written twice (the last one wins)', 'FAIL', `ids=$(aws ec2 describe-instances --filters ${RUNNING} --filters "Name=tag:Env,Values=dev" ${IDS}); echo "$ids"`],
  ['filters', 'mistake: two filters glued with a comma', 'FAIL', `ids=$(aws ec2 describe-instances --filters "Name=instance-state-name,Values=running,Name=tag:Env,Values=dev" ${IDS}); echo "$ids"`],
  ['filters', 'mistake: another Region', 'FAIL', `ids=$(aws ec2 describe-instances --region us-west-2 --filters ${RUNNING} "Name=tag:Env,Values=dev" ${IDS}); echo "$ids"`],
  ['filters', 'style: --filter, JSON, export', 'PASS', `export ids=$(aws ec2 describe-instances --filter '[{"Name":"instance-state-name","Values":["running"]},{"Name":"tag:Env","Values":["dev"]}]' ${IDS}); echo "$ids"`],
  ['filters', 'style: an array', 'PASS', `ids=($(aws ec2 describe-instances --filters ${RUNNING} "Name=tag:Env,Values=dev" ${IDS}))`],
  ['filters', 'style: one filter option, two filters, no quotes', 'PASS', `ids=$(aws ec2 describe-instances --filters Name=tag:Env,Values=dev Name=instance-state-name,Values=running --query "Reservations[].Instances[].[InstanceId]" --output text); echo "$ids"`],
  // ---------------- regions
  ['regions', 'solution', 'PASS', step('regions').solution],
  ['regions', 'do nothing', 'NULL', 'ls'],
  ['regions', 'mistake: no array', 'FAIL', `for r in $(aws ec2 describe-regions --query "Regions[].RegionName" --output text); do echo "$r $(aws ec2 describe-instances --region "$r" --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`],
  ['regions', 'mistake: names typed in', 'FAIL', `regions=(us-east-1 us-west-2 eu-west-1); for r in "\${regions[@]}"; do echo "$r $(aws ec2 describe-instances --region "$r" --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`],
  ['regions', 'mistake: no --region', 'FAIL', `regions=($(aws ec2 describe-regions --query "Regions[].RegionName" --output text)); for r in "\${regions[@]}"; do echo "$r $(aws ec2 describe-instances --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`],
  ['regions', 'mistake: stopped ones counted', 'FAIL', `regions=($(aws ec2 describe-regions --query "Regions[].RegionName" --output text)); for r in "\${regions[@]}"; do echo "$r $(aws ec2 describe-instances --region "$r" --query "length(Reservations[].Instances[])" --output text)"; done`],
  ['regions', 'mistake: no array, with while read', 'FAIL', `aws ec2 describe-regions --query "Regions[].[RegionName]" --output text | while read -r r; do echo "$r $(aws ec2 describe-instances --region "$r" --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`],
  ['regions', 'mistake: quotes around $names', 'FAIL', ['names=$(aws ec2 describe-regions --query "Regions[].RegionName" --output text)', 'regions=("$names")', `for r in "\${regions[@]}"; do echo "$r $(aws ec2 describe-instances --region "$r" --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`]],
  ['regions', 'mistake: the JSON list in the array', 'FAIL', ['regions=($(aws ec2 describe-regions --query "Regions[].RegionName"))', `for r in "\${regions[@]}"; do echo "$r $(aws ec2 describe-instances --region "$r" --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`]],
  ['regions', 'mistake: AWS_REGION set but not exported', 'FAIL', ['regions=($(aws ec2 describe-regions --query "Regions[].RegionName" --output text))', `for r in "\${regions[@]}"; do AWS_REGION="$r"; echo "$r $(aws ec2 describe-instances --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text)"; done`]],
  ['regions', 'style: read -ra, AWS_REGION in front, printf', 'PASS', ['read -ra regions <<< "$(aws ec2 describe-regions --query "Regions[].RegionName" --output text)"', `for r in "\${regions[@]}"; do n=$(AWS_REGION="$r" aws ec2 describe-instances --filters ${RUNNING} --query "length(Reservations[].Instances[])" --output text); printf '%s %s\n' "$r" "$n"; done`]],
  ['regions', 'numbers typed by hand', 'NULL', 'echo "us-east-1 5"; echo "us-west-2 2"; echo "eu-west-1 1"'],
  ['regions', 'style: counted with wc', 'PASS', `regions=($(aws ec2 describe-regions --query "Regions[].[RegionName]" --output text))\nfor region in "\${regions[@]}"; do\n  n=$(aws ec2 describe-instances --region "$region" --filters ${RUNNING} --query "Reservations[].Instances[].[InstanceId]" --output text | wc -l)\n  echo "$region $n"\ndone`],
  // ---------------- dry-run
  ['dry-run', 'solution', 'PASS', step('dry-run').solution.split('\n')],
  ['dry-run', 'do nothing', 'NULL', 'ls'],
  ['dry-run', 'the dry run only', 'FAIL', `aws ec2 stop-instances --instance-ids ${ID.batch} --dry-run`],
  ['dry-run', 'no dry run first', 'FAIL', [`aws ec2 stop-instances --instance-ids ${ID.batch}`, `aws ec2 describe-instances --instance-ids ${ID.batch} --query "Reservations[].Instances[].State.Name" --output text`]],
  ['dry-run', 'stopped another one too', 'FAIL', [`aws ec2 stop-instances --instance-ids ${ID.batch} ${ID.api} --dry-run`, `aws ec2 stop-instances --instance-ids ${ID.batch} ${ID.api}`]],
  ['dry-run', 'stopped, state not shown', 'FAIL', [`aws ec2 stop-instances --instance-ids ${ID.batch} --dry-run`, `aws ec2 stop-instances --instance-ids ${ID.batch} > /dev/null`]],
  ['dry-run', 'mistake: --dryrun, the spelling of aws s3 (the error says so)', 'NULL', `aws ec2 stop-instances --instance-ids ${ID.batch} --dryrun`],
  ['dry-run', 'stopped one in another Region too', 'FAIL', [`aws ec2 stop-instances --instance-ids ${ID.batch} --dry-run`, `aws ec2 stop-instances --instance-ids ${ID.batch}`, `aws ec2 stop-instances --region us-west-2 --instance-ids ${ID.ml}`]],
  ['dry-run', 'only tried the prod server', 'NULL', `aws ec2 stop-instances --instance-ids ${ID.web1} --dry-run`],
  ['dry-run', 'style: the stop\'s own answer shows the state', 'PASS', [`aws ec2 stop-instances --dry-run --instance-ids ${ID.batch}`, `aws ec2 stop-instances --instance-ids ${ID.batch}`, `aws ec2 describe-instances --instance-ids ${ID.batch} --query "Reservations[].Instances[].{ID: InstanceId, State: State.Name}" --output table`]],
  // ---------------- tags
  ['tags', 'solution', 'PASS', step('tags').solution.split('\n')],
  ['tags', 'do nothing', 'NULL', 'ls'],
  ['tags', 'only the lesson\'s box', 'NULL', `aws ec2 create-tags --resources ${ID.oldReport} --tags "Key=Review,Value=asked-lee-2026-10-29"`],
  ['tags', 'mistake: keys in lower case', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} --tags Key=owner,Value=lee Key=env,Value=dev`],
  ['tags', 'mistake: owner only', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee`],
  ['tags', 'mistake: Dev with a capital', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee Key=Env,Value=Dev`],
  ['tags', 'mistake: another server tagged as well', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} ${ID.web1} --tags Key=Owner,Value=lee Key=Env,Value=dev`],
  ['tags', 'tagged, not shown', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee Key=Env,Value=dev`],
  ['tags', 'mistake: Lee with a capital', 'FAIL', `aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=Lee Key=Env,Value=dev`],
  ['tags', 'tagged, then another server shown (it has the same owner)', 'FAIL', [`aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee Key=Env,Value=dev`, `aws ec2 describe-instances --instance-ids ${ID.oldReport} --query "Reservations[].Instances[].Tags[]" --output table`]],
  ['tags', 'tagged, then the answer typed with echo', 'FAIL', [`aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee Key=Env,Value=dev`, 'echo Owner lee Env dev']],
  ['tags', 'style: JSON tags, shown as columns', 'PASS', [`aws ec2 create-tags --resources ${ID.mystery} --tags '[{"Key":"Owner","Value":"lee"},{"Key":"Env","Value":"dev"}]'`, `aws ec2 describe-instances --instance-ids ${ID.mystery} --query "Reservations[].Instances[].[InstanceId, Tags[?Key=='Owner'] | [0].Value, Tags[?Key=='Env'] | [0].Value]" --output text`]],
  ['tags', 'style: two commands, text output', 'PASS', [`aws ec2 create-tags --resources ${ID.mystery} --tags Key=Owner,Value=lee`, `aws ec2 create-tags --resources ${ID.mystery} --tags Key=Env,Value=dev`, `aws ec2 describe-instances --instance-ids ${ID.mystery} --query "Reservations[].Instances[].Tags[].[Key, Value]" --output text`]],
  // ---------------- schedule
  ['schedule', 'solution', 'PASS', step('schedule').solution.split('\n')],
  ['schedule', 'do nothing', 'NULL', 'ls'],
  ['schedule', 'mistake: every day', 'FAIL', ['echo "0 20 * * * /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: 8 in the morning', 'FAIL', ['echo "0 8 * * 1-5 /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: the dry run', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -n stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: stop without -y, which the script refuses', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: -n and -y together', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -ny stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: the report', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh report >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: no log', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: errors not logged', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop >> /home/learner/fleet.log" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: 2>&1 written before >>', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop 2>&1 >> /home/learner/fleet.log" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'mistake: output thrown away', 'FAIL', ['echo "0 20 * * 1-5 /home/learner/fleet.sh -y stop >> /dev/null 2>&1" > jobs.txt', 'crontab jobs.txt']],
  ['schedule', 'style: 00 20, MON-FRI, piped to crontab -', 'PASS', ['echo "00 20 * * MON-FRI /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" | crontab -']],
  ['schedule', 'style: days listed', 'PASS', ['echo "0 20 * * 1,2,3,4,5 /home/learner/fleet.sh -y stop >> /home/learner/fleet.log 2>&1" > jobs.txt', 'crontab jobs.txt']],
];

// ---------------- the editor steps
const R = T.REPORT_SOLUTION;
const ROWS = `--query "Reservations[].Instances[].[InstanceId, InstanceType, LaunchTime, Tags[?Key=='Env'] | [0].Value, Tags[?Key=='Owner'] | [0].Value]"`;
const RULE_2 = '    $4 != "prod" && $3 < cutoff { print region, $1, $2, "running since " substr($3, 1, 10) }\n';
// The awk lines of report_region, up to the function's closing brace
const AWK = R.slice(R.indexOf('  echo "$rows" | awk'), R.indexOf("  '\n}") + 4);
const READ_LOOP = `  while read -r id type launched env owner; do
    if [ "$owner" = "None" ]; then echo "$r $id $type no Owner tag"; fi
    if [ "$env" != "prod" ] && [[ "$launched" < "$cutoff" ]]; then echo "$r $id $type running since \${launched:0:10}"; fi
  done <<< "$rows"
`;

const O = T.OPTIONS_SOLUTION;
const GETOPTS = O.slice(O.indexOf('while getopts'), O.indexOf('action="$1"'));
const ACTION_CASE = O.slice(O.indexOf('case "$action" in'), O.indexOf('# "stop" changes servers'));
// The lines that make "stop" ask for -n or -y, and the check of -r's value
const CONFIRM = O.slice(O.indexOf('# "stop" changes servers'), O.indexOf('\n# 2. Which Regions?'));
const R_CHECK = '\n       case "$region" in\n         ""|-*) echo "Option -r needs a Region name" >&2; usage ;;\n       esac ;;\n';

const F = T.FLEET_SOLUTION;
const GUARD = '  if [ "${#ids[@]}" -eq 0 ]; then\n    echo "$r: nothing to stop"\n    return 0\n  fi\n';
const DRY_CASE = F.slice(F.indexOf('    case "$out" in'), F.indexOf('  fi\n\n  aws ec2 stop-instances'));
const STOP_LINE = '  aws ec2 stop-instances --region "$r" --instance-ids "${ids[@]}" > /dev/null || return 1\n';
const TAG_LINE = '  aws ec2 create-tags --region "$r" --resources "${ids[@]}" --tags "Key=StoppedBy,Value=fleet.sh" || return 1\n';

const EDITOR = [
  // ---------------- report
  ['report', 'solution', 'PASS', R],
  ['report', 'starter', 'FAIL', T.REPORT_STARTER],
  ['report', 'do nothing', 'NULL', R, 'ls'],
  ['report', 'only read with cat', 'NULL', R, 'cat fleet.sh'],
  ['report', 'TODO 1 only', 'FAIL', swap(R, RULE_2, '')],
  ['report', 'mistake: no filter for running', 'FAIL', swap(R, '    --filters "Name=instance-state-name,Values=running" \\\n', '')],
  ['report', 'mistake: Owner and Env swapped', 'FAIL', swap(R, "Tags[?Key=='Env'] | [0].Value, Tags[?Key=='Owner'] | [0].Value", "Tags[?Key=='Owner'] | [0].Value, Tags[?Key=='Env'] | [0].Value")],
  ['report', 'mistake: prod servers reported as old', 'FAIL', swap(R, '$4 != "prod" && $3 < cutoff', '$3 < cutoff               ')],
  ['report', 'mistake: every non-prod server reported', 'FAIL', swap(R, '$4 != "prod" && $3 < cutoff', '$4 != "prod"               ')],
  ['report', 'mistake: the whole launch time printed', 'FAIL', swap(R, 'substr($3, 1, 10)', '$3')],
  ['report', 'mistake: no region on the line', 'FAIL', swap(R, '{ print region, $1, $2, "running since "', '{ print $1, $2, "running since "')],
  ['report', 'mistake: || return 1 removed', 'FAIL', swap(R, '    --output text) || return 1', '    --output text) || true')],
  ['report', 'mistake: unclosed quote', 'FAIL', swap(R, '--output text) || return 1', '--output text") || return 1')],
  ['report', 'the findings typed by hand', 'FAIL', swap(swap(R, AWK, '  true\n'), 'echo\necho "Summary (report)"', `echo "us-east-1 ${ID.batch} t3.large running since 2026-09-14"\necho "us-east-1 ${ID.mystery} t3.xlarge no Owner tag"\necho "us-east-1 ${ID.mystery} t3.xlarge running since 2026-08-19"\necho "us-west-2 ${ID.demo} t3.micro no Owner tag"\necho\necho "Summary (report)"`)],
  ['report', 'mistake: "dev" tested where "not prod" is meant', 'FAIL', swap(R, '$4 != "prod" && $3 < cutoff', '$4 == "dev" && $3 < cutoff ')],
  ['report', 'mistake: the cutoff date typed in', 'FAIL', swap(R, 'cutoff=$(date -u -v-"$MAX_DAYS"d +%F 2>/dev/null || date -u -d "$MAX_DAYS days ago" +%F)', 'cutoff=2026-09-29')],
  ['report', 'mistake: exit where return is meant', 'FAIL', swap(R, '    --output text) || return 1', '    --output text) || exit 1')],
  ['report', 'style: one awk block with if and printf, local rows=$(...)', 'PASS', swap(swap(R, AWK, `  echo "$rows" | awk -F '\t' -v region="$r" -v cutoff="$cutoff" '{
    if ($5 == "None") print region, $1, $2, "no Owner tag"
    if (!($4 == "prod") && substr($3, 1, 10) < cutoff) printf "%s %s %s running since %s\n", region, $1, $2, substr($3, 1, 10)
  }'\n`), '  [ -n "$rows" ] || return 0\n', '  local copy=$(echo "$rows")\n  [ -n "$copy" ] || return 0\n')],
  ['report', 'style: options in front of the service', 'PASS', swap(R, '  rows=$(aws ec2 describe-instances --region "$r" \\\n', '  rows=$(aws --region "$r" ec2 describe-instances \\\n')],
  ['report', 'style: running picked in the query', 'PASS', swap(swap(R, '    --filters "Name=instance-state-name,Values=running" \\\n', ''), 'Reservations[].Instances[].[InstanceId', "Reservations[].Instances[?State.Name=='running'][].[InstanceId")],
  ['report', 'style: a while read loop instead of awk', 'PASS', swap(R, AWK, READ_LOOP)],
  ['report', 'style: run with bash', 'PASS', R, 'bash fleet.sh'],
  // ---------------- options
  ['options', 'solution', 'PASS', O],
  ['options', 'starter', 'FAIL', T.OPTIONS_STARTER],
  ['options', 'do nothing', 'NULL', O, 'ls'],
  ['options', 'mistake: no shift', 'FAIL', swap(O, 'shift $((OPTIND - 1))\n', '')],
  ['options', 'mistake: action not checked', 'FAIL', swap(O, ACTION_CASE, '')],
  ['options', 'mistake: action still typed in', 'FAIL', swap(O, 'action="$1"', 'action="report"')],
  ['options', 'mistake: any number of words accepted', 'FAIL', swap(O, 'if [ "$#" -ne 1 ]; then\n  usage\nfi\n', '')],
  ['options', 'mistake: -r stored in the wrong variable', 'FAIL', swap(O, 'r) region="$OPTARG"\n', 'r) regions="$OPTARG"\n')],
  ['options', 'mistake: the value of -r is not checked', 'FAIL', swap(O, R_CHECK, ' ;;\n')],
  ['options', 'mistake: only an empty -r value is refused', 'FAIL', swap(O, '""|-*)', '"")')],
  ['options', 'mistake: -y forgotten', 'FAIL', swap(O, '    y) confirmed=1 ;;\n', '')],
  ['options', 'mistake: the rule that stop needs -n or -y taken out', 'FAIL', swap(O, CONFIRM, '')],
  ['options', 'mistake: -n forgotten', 'FAIL', swap(O, '    n) dry_run=1 ;;\n', '')],
  ['options', 'mistake: unknown options ignored', 'FAIL', swap(swap(O, '    :) echo "Option -$OPTARG needs a value" >&2; usage ;;\n', ''), '    *) echo "Unknown option: -$OPTARG" >&2; usage ;;\n', '    *) ;;\n')],
  ['options', 'mistake: options read by position', 'FAIL', swap(O, GETOPTS, 'if [ "${1:-}" = "-n" ]; then dry_run=1; shift; fi\nif [ "${1:-}" = "-r" ]; then region="${2:-}"; shift 2; fi\nif [ "$#" -ne 1 ]; then\n  usage\nfi\n')],
  ['options', 'mistake: word checked after the Regions are fetched', 'FAIL', swap(swap(O, ACTION_CASE, ''), '\n# 3. One Region at a time.', `\n${ACTION_CASE}\n# 3. One Region at a time.`)],
  ['options', 'style: getopts prints its own messages', 'PASS', swap(O, GETOPTS, 'while getopts "nyr:" opt; do\n  case "$opt" in\n    n) dry_run=1 ;;\n    y) confirmed=1 ;;\n    r) region="$OPTARG"; [ -n "$region" ] || usage; [ "${region#-}" = "$region" ] || usage ;;\n    *) usage ;;\n  esac\ndone\nshift $((OPTIND - 1))\n[ "$#" -eq 1 ] || usage\n')],
  ['options', 'style: if instead of the second case', 'PASS', swap(O, ACTION_CASE, 'if [ "$action" != "report" ] && [ "$action" != "stop" ]; then\n  echo "Unknown command: $action" >&2\n  usage\nfi\n')],
  ['options', 'style: checked with another call', 'PASS', O, './fleet.sh -n stop'],
  // ---------------- lights-out
  ['lights-out', 'solution', 'PASS', F],
  ['lights-out', 'starter', 'FAIL', T.STOP_STARTER],
  ['lights-out', 'do nothing', 'NULL', F, 'ls'],
  ['lights-out', 'mistake: no guard for the empty list', 'FAIL', swap(F, GUARD, '')],
  ['lights-out', 'mistake: guard after the dry run', 'FAIL', swap(swap(F, GUARD, ''), STOP_LINE, `${GUARD}${STOP_LINE}`)],
  ['lights-out', 'mistake: dry run falls through to the real stop', 'FAIL', swap(F, DRY_CASE, '    echo "$r: would stop ${#ids[@]}: ${ids[*]}"\n')],
  ['lights-out', 'mistake: any dry-run answer counts as yes', 'FAIL', swap(F, DRY_CASE, '    echo "$r: would stop ${#ids[@]}: ${ids[*]}"\n    return 0\n')],
  ['lights-out', 'mistake: a refused dry run returns 0', 'FAIL', swap(F, '*) echo "$out" >&2; return 1 ;;', '*) echo "$out" >&2; return 0 ;;')],
  ['lights-out', 'mistake: the refusal is not shown', 'FAIL', swap(F, '*) echo "$out" >&2; return 1 ;;', '*) return 1 ;;')],
  ['lights-out', 'mistake: stop without || return 1', 'FAIL', swap(F, STOP_LINE, '  aws ec2 stop-instances --region "$r" --instance-ids "${ids[@]}" > /dev/null || true\n')],
  ['lights-out', 'mistake: tag without || return 1', 'FAIL', swap(F, TAG_LINE, '  aws ec2 create-tags --region "$r" --resources "${ids[@]}" --tags "Key=StoppedBy,Value=fleet.sh" || true\n')],
  ['lights-out', 'mistake: no tag', 'FAIL', swap(F, TAG_LINE, '')],
  ['lights-out', 'mistake: tagged before the stop', 'FAIL', swap(swap(F, TAG_LINE, ''), STOP_LINE, `${TAG_LINE}${STOP_LINE}`)],
  ['lights-out', 'mistake: no --region on the stop', 'FAIL', swap(F, STOP_LINE, '  aws ec2 stop-instances --instance-ids "${ids[@]}" > /dev/null || return 1\n')],
  ['lights-out', 'mistake: the JSON answer left on the screen', 'FAIL', swap(F, STOP_LINE, '  aws ec2 stop-instances --region "$r" --instance-ids "${ids[@]}" || return 1\n')],
  ['lights-out', 'mistake: how many is missing', 'FAIL', swap(F, 'echo "$r: would stop ${#ids[@]}: ${ids[*]}"', 'echo "$r: would stop ${ids[*]}"')],
  ['lights-out', 'mistake: says "stopped" before the stop', 'FAIL', swap(swap(F, '  echo "$r: stopped ${#ids[@]}: ${ids[*]}"\n', ''), STOP_LINE, `  echo "$r: stopped \${#ids[@]}: \${ids[*]}"\n${STOP_LINE}`)],
  ['lights-out', 'mistake: tonight\'s IDs typed in', 'FAIL', swap(F, '  ids=($found)   # no quotes on purpose: each ID becomes one item of the list\n', `  case "$r" in us-east-1) ids=(${ID.api} ${ID.batch}) ;; us-west-2) ids=(${ID.ml}) ;; *) ids=() ;; esac\n`)],
  ['lights-out', 'style: [[ ]] and --output off', 'PASS', swap(swap(swap(F, GUARD, '  if [[ ${#ids[@]} -eq 0 ]]; then echo "$r: nothing to stop"; return 0; fi\n'), DRY_CASE, '    if [[ "$out" == *DryRunOperation* ]]; then\n      echo "$r: would stop ${#ids[@]}: ${ids[*]}"\n      return 0\n    fi\n    echo "$out" >&2\n    return 1\n'), STOP_LINE, '  aws ec2 stop-instances --region "$r" --instance-ids "${ids[@]}" --output off || return 1\n')],
  ['lights-out', 'style: grep instead of case', 'PASS', swap(F, DRY_CASE, '    if echo "$out" | grep -q "DryRunOperation"; then\n      echo "$r: would stop ${#ids[@]}: ${ids[*]}"\n      return 0\n    fi\n    echo "$out" >&2\n    return 1\n')],
  ['lights-out', 'style: one instance at a time', 'PASS', swap(swap(F, STOP_LINE, '  local id\n  for id in "${ids[@]}"; do\n    aws ec2 stop-instances --region "$r" --instance-ids "$id" > /dev/null || return 1\n    aws ec2 create-tags --region "$r" --resources "$id" --tags Key=StoppedBy,Value=fleet.sh || return 1\n  done\n'), TAG_LINE, '')],
  ['lights-out', 'style: checked with the dry run', 'PASS', F, './fleet.sh -n stop'],
];

describe('Tutorial 6: what the checks say to answers learners really give', () => {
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
});

describe('Tutorial 6: the scripts', () => {
  const run = (script, args, aws = {}) => {
    const scenario = step('lights-out').scenario();
    const shell = new Shell({ ...scenario, files: { 'fleet.sh': { content: script, mode: 0o755 } }, aws: { ...scenario.aws, ...aws } });
    const result = shell.run(`./fleet.sh ${args}`.trim());
    return { shell, result };
  };

  it('stick to what the Bash 3.2 on a Mac has', () => {
    for (const script of [T.REPORT_STARTER, T.REPORT_SOLUTION, T.OPTIONS_STARTER, T.OPTIONS_SOLUTION, T.STOP_STARTER, T.FLEET_SOLUTION]) {
      expect(script).not.toMatch(/declare\s+-A|typeset\s+-A|\bmapfile\b|\breadarray\b|\$\{\w+(,,?|\^\^?)\}|&>>|wait\s+-n|\|&|\bcoproc\b|\[\[\s+-v\s|local\s+-n|;;?&|<\(/);
      expect(script.startsWith('#!/bin/bash\n')).toBe(true);
    }
  });

  it('the finished script is safe to run twice, and reports a second run honestly', () => {
    const { shell, result } = run(T.FLEET_SOLUTION, '-y stop');
    expect(result.status).toBe(0);
    const again = shell.run('./fleet.sh -y stop');
    expect(again.stdout).toContain('us-east-1: nothing to stop');
    expect(again.status).toBe(0);
    expect(shell.aws.calls.filter((c) => c.command === 'stop-instances')).toHaveLength(2);
  });

  it('the finished script never touches a server that is not tagged Env=dev, even with a sign-in that could', () => {
    const { shell } = run(T.FLEET_SOLUTION, '-y stop', { guard: {} });
    for (const id of [ID.web1, ID.web2, ID.demo, ID.docs]) expect(shell.aws.instance(id).state).toBe('running');
    // The mystery server is dev by now: the tags step wrote that on it
    for (const id of [ID.api, ID.batch, ID.mystery, ID.ml]) expect(shell.aws.instance(id).state).toBe('stopped');
    expect(shell.aws.instance(ID.oldReport).tags.StoppedBy).toBeUndefined();
  });

  it('never takes an empty or dash-leading -r value for "every Region", and never stops without -n or -y', () => {
    for (const args of ['-r "" -y stop', '-r "" -n stop', '-r "" report', '-r -n stop', '-r -y stop', '-yr "" stop', 'stop', '-r us-east-1 stop', 'stop -y']) {
      const { shell, result } = run(T.FLEET_SOLUTION, args);
      expect([args, result.status]).toEqual([args, 2]);
      expect(result.stderr).toMatch(/Usage:/);
      expect(shell.aws.calls).toHaveLength(0);
    }
    expect(run(T.FLEET_SOLUTION, '-r ""').result.stderr).toContain('Option -r needs a Region name');
    expect(run(T.FLEET_SOLUTION, 'stop').result.stderr).toContain('try it with -n first');
    // -n and -y together: the dry run wins
    const both = run(T.FLEET_SOLUTION, '-ny stop');
    expect(both.result.stdout).toContain('would stop');
    expect(both.shell.aws.instance(ID.api).state).toBe('running');
  });

  it('stops with a message when the Regions can not be listed', () => {
    for (const script of [T.REPORT_SOLUTION, T.FLEET_SOLUTION]) {
      const { result } = run(script, script === T.REPORT_SOLUTION ? '' : 'report', { down: ['us-east-1'] });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Can't list the Regions");
      expect(result.stdout).not.toContain('Summary');
    }
  });

  it('splits the rows on tabs, so an empty tag value does not shift the columns', () => {
    const scenario = step('report').scenario();
    scenario.aws.ec2['eu-west-1'].instances.push(
      { id: 'i-0c3d4e5f6a7b80011', type: 't3.small', state: 'running', launched: '2026-10-28T07:30:00Z', tags: { Env: '' } },
      { id: 'i-0c3d4e5f6a7b80012', type: 't3.small', state: 'running', launched: '2026-10-28T07:30:00Z', tags: { Env: 'dev', Owner: '' } },
      { id: 'i-0c3d4e5f6a7b80013', type: 't3.small', state: 'running', launched: '2026-10-28T07:30:00Z', tags: { Name: 'two words', Env: 'load test', Owner: 'lee ann' } },
    );
    const shell = new Shell({ ...scenario, files: { 'fleet.sh': { content: T.REPORT_SOLUTION, mode: 0o755 } } });
    const out = shell.run('./fleet.sh').stdout;
    expect(out).toContain('eu-west-1 i-0c3d4e5f6a7b80011 t3.small no Owner tag');
    expect(out).toContain('eu-west-1 i-0c3d4e5f6a7b80012 t3.small no Owner tag');
    expect(out).not.toContain('i-0c3d4e5f6a7b80013');
    expect(out).not.toContain('i-0c3d4e5f6a7b80011 t3.small running since');
  });

  it('the download of the Build step is the finished script', () => {
    const [download] = step('build').downloads;
    expect(download.filename).toBe('fleet.sh');
    expect(download.content()).toBe(T.FLEET_SOLUTION);
  });
});
