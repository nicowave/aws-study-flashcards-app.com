// Bash for AWS: bash.levelupstudyhub.com
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import startHere from '../../shared/startHere';
import { pricingFaq } from '../../shared/pricingFaq';
import serverHealthCheck from './tutorials/01-server-health-check';
import logDetective from './tutorials/02-log-detective';
import nightlyBackup from './tutorials/03-nightly-backup';
import websiteDeploy from './tutorials/04-website-deploy';
import deployManySites from './tutorials/05-deploy-many-sites';
import serverFleetReport from './tutorials/06-server-fleet-report';
import firstDayNewServer from './tutorials/07-first-day-new-server';
import logsFromYourDesk from './tutorials/08-logs-from-your-desk';

const course = {
  ...meta,
  mark: '$_',
  accent: '#89d185',
  eyebrow: 'Coding course · Bash',
  headline: 'Automate the work you already do by hand.',
  lede: 'Bash for AWS teaches the command-line scripting IT teams use every day: health checks, log digging, backups to Amazon S3, one-command deploys for one website or many, a report that finds forgotten Amazon EC2 servers in every Region and switches the dev ones off at night, a setup script that turns a new server into a running service and is safe to run twice, and a report that counts the errors in Amazon CloudWatch Logs, hands the number to an alarm and cleans up after itself, however it ends. No programming background needed.',
  heroNote: 'Start here and Tutorial 1 are free. Nothing to install to begin: the practice terminal runs in your browser.',
  heroTerminal: `$ ./health-check.sh
2026-10-29 07:00:01 OK disk is 62% full
2026-10-29 07:00:02 OK https://www.example.com 200
2026-10-29 07:00:02 WARNING https://api.example.com 503

$ ./backup.sh
packing ~/projects into projects-2026-10-29.tar.gz
upload: projects-2026-10-29.tar.gz to s3://team-backups/
keeping the newest 7 backups

$ ./deploy.sh production
Deploying site to production (s3://www-example)
Cache clear started: I2J7Q8EXAMPLE
Live at https://www.example.com`,
  outcomes: [
    'Read and write Bash scripts with variables, `if` checks, loops and functions',
    'Find the cause of an outage in thousands of log lines with `grep`, `awk`, `sort` and `uniq`',
    'Run jobs on a schedule with cron, with logs you can trust',
    'Upload, list and clean up files in **Amazon S3** with the AWS command line',
    'Deploy a website to **S3 and CloudFront** with the right cache headers, settings in **Secrets Manager**',
    'Deploy many sites with one script that carries on after a failure and reports the truth: a summary line per site, and exit codes other tools can act on',
    'Test a deploy script without touching AWS, with a pretend `aws` that records every call and fails when you tell it to',
    'Find every **Amazon EC2** server in every Region, report the ones with no owner, and stop the dev ones at night: `--query`, `--filters`, tags, and a dry run before anything changes',
    'Give a script options and commands the standard way, with `getopts`, `case` and arrays',
    'Set up a new Linux server from a script: an account for the app, file permissions and owners (`chmod`, `chown`), settings edited with `sed`, whole folder trees fixed with `find` and `xargs`, files written with here-documents, a service run by `systemctl`',
    'Write setup scripts that are safe to run twice: they look before they change anything, restart a service only when something changed, and end with an exit code that is true',
    'Read and search the logs of servers and Lambda functions in **Amazon CloudWatch Logs** from the terminal: `aws logs tail`, filter patterns for text and JSON, time windows in milliseconds',
    'Turn a count into a **CloudWatch metric** with `put-metric-data`, and put an alarm on it',
    'Write scripts that clean up however they end: `mktemp`, `trap` on EXIT, Ctrl+C and kill, a lock so two runs never overlap',
    'Write safe scripts: `set -euo pipefail`, input checks, dry runs and least-privilege permissions',
  ],
  pricingLede: 'All eight tutorials with every practice task, quiz, flashcard deck and real-AWS project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know how to code?', a: 'No. If you\'re comfortable with computers (IT support, sysadmin, help desk, a technical hobby), you\'re ready. Tutorial 1 starts from your very first command.' },
    { q: 'Do I need an AWS account?', a: 'Not to start: every lesson has a practice terminal with a pretend AWS account, right in your browser. The **Build it** step at the end of each tutorial uses your own free AWS account, and *Start here* shows how to set one up with a budget alert so it can\'t surprise you.' },
    { q: 'Will the real AWS projects cost money?', a: 'Almost nothing. Everything fits in the AWS Free Tier or costs a few cents, except AWS Secrets Manager in Tutorial 4: $0.40 a month per secret, which the Free Tier credits of a new AWS account pay for while they last. Tutorials 6 and 7 each run one small Amazon EC2 server for about an hour and end by deleting it: at the prices of November 2026 that is a few cents each time without credits ([current EC2 prices](https://aws.amazon.com/ec2/pricing/on-demand/)). Tutorial 8 writes a few log lines, one custom metric and one alarm, which the CloudWatch Free Tier covered at the time of writing ([current CloudWatch prices](https://aws.amazon.com/cloudwatch/pricing/)). Each Build step ends with cleanup steps.' },
    { q: 'Mac, Windows or Linux?', a: 'All three. Mac and Linux have a terminal built in. On Windows, *Start here* shows how to install the Windows Subsystem for Linux, which gives you a real Ubuntu terminal.' },
    { q: 'Does this help with the AWS Certified Developer – Associate exam?', a: 'Yes. The exam expects you to work with the AWS command line, S3, EC2, CloudFront, IAM policies, Secrets Manager, Systems Manager and CloudWatch, and each tutorial ends with exam tips. Pair it with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com) for full exam practice.' },
    pricingFaq(),
    { q: 'Is this an official AWS course?', a: 'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. AWS is a trademark of Amazon.com, Inc.' },
  ],
  afterCourse: `**You've finished Bash for AWS.** Eight scripts, each one tested in the practice terminal and then run for real: they check, search, back up, deploy, report, switch off, set up and watch, and they tell the truth when something fails.

**Next steps:**
- Put the eight scripts on your résumé as a "Bash automation" project, linking to your GitHub.
- Practice for the exam with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).
- Continue with [Python for AWS](https://python.aws-study-flashcards-app.com): the language AWS automation runs on, with boto3, Lambda and DynamoDB.`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, serverHealthCheck, logDetective, nightlyBackup, websiteDeploy, deployManySites, serverFleetReport, firstDayNewServer, logsFromYourDesk],
};

export default course;
