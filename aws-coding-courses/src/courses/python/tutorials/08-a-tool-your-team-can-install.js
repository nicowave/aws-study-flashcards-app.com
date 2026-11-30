// Tutorial 8: the scripts of Tutorials 1 to 7 become one package with one
// command, "ops", that a colleague can install: modules and imports, argparse
// subcommands, settings from flags / environment / a file, pyproject.toml,
// virtual environments, tests run against the package, and the same package
// on Lambda.
import { account } from './02-aws-bill';

// ---------------------------------------------------------------------------
// The practice set-up
//   - The folder holds the package ops/ (with __init__.py and __main__.py) and
//     tickets.csv, a small help desk export.
//   - The pretend AWS account is Tutorial 2's (forgotten volumes and old
//     snapshots in four Regions), and the pretend internet has five sites.
//   - A file with a `command` gets a command line above its editor: Run runs
//     that line the way a terminal would ("python -m ops bill --days 30",
//     "OPS_DAYS=30 python -m ops bill", or "ops --help" once pyproject.toml has
//     [project.scripts]).
// The checks never read what was printed. Their probes import the learner's
// modules and call them: main([...]) with many command lines, resolve() with
// many combinations of settings, the learner's tests against planted bugs.
// ---------------------------------------------------------------------------

const D = '$'; // a dollar sign inside String.raw Python code: ${D}{total:.2f}

// ---- The help desk export (Tutorial 1's columns), small enough to read -----

const TICKETS_CSV = `ticket_id,opened,closed,team,priority
HD-1201,2026-11-23 08:10,2026-11-23 11:40,Network,P2
HD-1202,2026-11-23 09:02,,network ,High
HD-1203,11/23/2026 10:15 AM,11/24/2026 9:00 AM,Desktop Support,low
HD-1204,2026-11-24 07:55,,ACCOUNTS, Urgent
HD-1205,2026-11-24 13:20,2026-11-24 15:05,desktop support,p3
HD-1202,2026-11-23 09:02,,network ,High
HD-1206,2026-11-25 16:45,,Security,p2
HD-1207,11/26/2026 8:30 AM,,security,1
`;

// What report_text("tickets.csv") gives with the one, fixed copy of the cleaning functions
const REPORT_EXPECTED = `Tickets: 7
  Accounts: 1
  Desktop Support: 2
  Network: 2
  Security: 2
Open P1 tickets: 3
  HD-1202 Network, opened 2026-11-23 09:02
  HD-1204 Accounts, opened 2026-11-24 07:55
  HD-1207 Security, opened 2026-11-26 08:30`;

// ---- The pretend internet for check-sites ----------------------------------

const UP = 'https://www.example.com';
const SLOW = 'https://shop.example.com'; // up, but takes 1.2 s
const ERROR = 'https://api.example.com'; // answers 503
const HANGS = 'https://status.example.com';
const GONE = 'https://old-promo.example.com';

const WEB = {
  [UP]: { status: 200, body: '<title>Example Store</title>', ms: 180 },
  [SLOW]: { status: 200, body: '<title>Shop</title>', ms: 1200 },
  [ERROR]: { status: 503, body: 'Service Unavailable', ms: 90 },
  [HANGS]: { hang: true },
  [GONE]: { error: 'dns' },
};

// ---------------------------------------------------------------------------
// The ops package
// ---------------------------------------------------------------------------

const PRIORITIES = (urgent) => `PRIORITY_NAMES = {
    "p1": "P1", "1": "P1", "high": "P1",${urgent ? ' "urgent": "P1",' : ''}
    "p2": "P2", "2": "P2", "medium": "P2",
    "p3": "P3", "3": "P3", "low": "P3",
}`;

const CLEANING_FUNCTIONS = String.raw`FORMATS = ["%Y-%m-%d %H:%M", "%m/%d/%Y %I:%M %p"]


def clean_team(text):
    """' NETWORK ' -> 'Network'"""
    return text.strip().title()


def clean_priority(text):
    """'High' -> 'P1', ' p3 ' -> 'P3', anything unknown -> None"""
    return PRIORITY_NAMES.get(text.strip().lower())


def parse_time(text):
    """Turn export text into a datetime, or None when it's empty."""
    text = text.strip()
    if text == "":
        return None
    for fmt in FORMATS:
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            pass  # not this format: try the next one
    raise ValueError(f"unknown date format: {text!r}")`;

export const CLEANING_PY = `# ops/cleaning.py: tidy up values typed by hand (Tutorial 1).
# The one copy: every part of ops imports these from here.
from datetime import datetime

${PRIORITIES(true)}
${CLEANING_FUNCTIONS}
`;

const REPORT_BODY = String.raw`

def load_tickets(path):
    """Read the export and clean every row. A ticket listed twice counts once."""
    tickets, seen = [], set()
    with open(path, newline="") as f:
        for row in csv.DictReader(f):
            if row["ticket_id"] in seen:
                continue
            seen.add(row["ticket_id"])
            tickets.append({
                "id": row["ticket_id"],
                "opened": parse_time(row["opened"]),
                "closed": parse_time(row["closed"]),
                "team": clean_team(row["team"]),
                "priority": clean_priority(row["priority"]),
            })
    return tickets


def report_text(path, sort="team"):
    """Tickets per team (by name, or most tickets first), then the open P1 tickets."""
    tickets = load_tickets(path)
    counts = {}
    for t in tickets:
        counts[t["team"]] = counts.get(t["team"], 0) + 1
    if sort == "tickets":
        teams = sorted(counts.items(), key=lambda pair: (-pair[1], pair[0]))
    else:
        teams = sorted(counts.items())
    lines = [f"Tickets: {len(tickets)}"]
    for team, n in teams:
        lines.append(f"  {team}: {n}")
    p1 = sorted((t for t in tickets if t["priority"] == "P1" and t["closed"] is None), key=lambda t: t["opened"])
    lines.append(f"Open P1 tickets: {len(p1)}")
    for t in p1:
        lines.append(f"  {t['id']} {t['team']}, opened {t['opened']:%Y-%m-%d %H:%M}")
    return "\n".join(lines)


if __name__ == "__main__":
    print(report_text("tickets.csv"))
`;

export const REPORT_PY = `# ops/report.py: the weekly help desk numbers (Tutorial 1), as part of ops
import csv

from ops.cleaning import clean_priority, clean_team, parse_time
${REPORT_BODY}`;

const REPORT_STARTER = `# ops/report.py: the weekly help desk numbers (Tutorial 1), as part of ops
import csv
from datetime import datetime

# TODO: these are copies, pasted in from weekly_report.py in March. Since then
#       ops/cleaning.py learnt that "urgent" means P1, and this copy didn't.
#       Delete the copies (the dictionary, FORMATS and the three functions)
#       and import the three functions from ops/cleaning.py instead.

${PRIORITIES(false)}
${CLEANING_FUNCTIONS}
${REPORT_BODY}`;

export const COSTS_PY = String.raw`# ops/costs.py: what looks forgotten in one Region (Tutorial 2, cut down to
# two checks). It only reads: describe calls change nothing.
import logging
from datetime import datetime, timezone

import boto3

logger = logging.getLogger(__name__)

# About what each costs per month in us-east-1, at the time of writing
PRICE_PER_GB = {"gp3": 0.08, "gp2": 0.10, "io1": 0.125, "io2": 0.125, "st1": 0.045, "sc1": 0.015, "standard": 0.05}
SNAPSHOT_PER_GB = 0.05


def forgotten(region, days):
    """Unattached volumes, and your own snapshots older than days. A list of rows."""
    ec2 = boto3.client("ec2", region_name=region)
    now = datetime.now(timezone.utc)
    rows = []
    for page in ec2.get_paginator("describe_volumes").paginate():
        for v in page["Volumes"]:
            if v["State"] == "available":
                rows.append({"kind": "volume", "id": v["VolumeId"],
                             "detail": f"{v['Size']} GB {v['VolumeType']}, unattached",
                             "monthly_usd": v["Size"] * PRICE_PER_GB.get(v["VolumeType"], 0.10)})
    for page in ec2.get_paginator("describe_snapshots").paginate(OwnerIds=["self"]):
        for s in page["Snapshots"]:
            age = (now - s["StartTime"]).days
            if age > days:
                rows.append({"kind": "snapshot", "id": s["SnapshotId"],
                             "detail": f"{s['VolumeSize']} GB, {age} days old",
                             "monthly_usd": s["VolumeSize"] * SNAPSHOT_PER_GB})
    logger.info("%s: %d forgotten (snapshots older than %d days)", region, len(rows), days)
    return rows
`;

export const SITES_PY = String.raw`# ops/sites.py: is a site up, and how fast does it answer? (Tutorial 3)
import logging
import time
import urllib.error
import urllib.request

logger = logging.getLogger(__name__)


def check_site(url, timeout=10):
    """Returns ok, the status (or the error) and the time it took."""
    logger.info("Checking %s (timeout %s s)", url, timeout)
    start = time.monotonic()
    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            status = resp.status
    except urllib.error.HTTPError as e:
        status = e.code  # the site answered, with an error status
    except (urllib.error.URLError, TimeoutError) as e:
        ms = round((time.monotonic() - start) * 1000)
        return {"url": url, "ok": False, "error": str(getattr(e, "reason", e)), "ms": ms}
    ms = round((time.monotonic() - start) * 1000)
    return {"url": url, "ok": 200 <= status < 400, "status": status, "ms": ms}
`;

const INIT_PY = '"""ops: the team\'s AWS chores, in one command."""\n';
const MAIN_PY = `# ops/__main__.py: what "python -m ops" runs
import sys

from ops.cli import main

sys.exit(main())
`;

// ---- ops/cli.py -------------------------------------------------------------

const CLI_HEAD = String.raw`# ops/cli.py: the "ops" command. One command, one subcommand per job.
import argparse
import logging
import sys

from botocore.exceptions import BotoCoreError, ClientError

from ops import costs, report, sites
`;

const RUN_REPORT = String.raw`

def run_report(args):
    print(report.report_text(args.export, args.sort))
    return 0
`;

const runBill = (from) => String.raw`

def run_bill(${from === 'settings' ? 'args, settings' : 'args'}):
    region, days = ${from === 'settings' ? 'settings["region"], settings["days"]' : 'args.region, args.days'}
    try:
        rows = costs.forgotten(region, days)
    except (BotoCoreError, ClientError) as e:
        print(f"ops bill: {e}", file=sys.stderr)  # messages for people go to standard error
        return 1
    for row in rows:
        print(f"{row['kind']:<9}{row['id']:<24}{row['detail']:<30}${D}{row['monthly_usd']:>7.2f}")
    total = sum(row["monthly_usd"] for row in rows)
    print(f"{len(rows)} forgotten in {region}, about ${D}{total:.2f} a month")
    return 0
`;

const checkSitesBody = (timeout) => String.raw`    down = 0
    for url in args.urls:
        result = sites.check_site(url, ${timeout})
        if result["ok"]:
            print(f"UP    {url} ({result['ms']} ms)")
        else:
            down += 1
            print(f"DOWN  {url}: {result.get('status') or result.get('error')}")
`;

const runCheckSites = (from) => String.raw`

def run_check_sites(${from === 'settings' ? 'args, settings' : 'args'}):
${checkSitesBody(from === 'settings' ? 'settings["timeout"]' : 'args.timeout')}    return 1 if down else 0  # 0: every site is up. A script or a scheduler can act on it.
`;

const PARSER_HEAD = String.raw`

def build_parser():
    parser = argparse.ArgumentParser(prog="ops", description="The team's AWS chores, in one command.")
    parser.add_argument("-v", "--verbose", action="store_true", help="say what it's doing, on standard error")
    commands = parser.add_subparsers(dest="command", required=True, metavar="COMMAND")

    report_cmd = commands.add_parser("report", help="the weekly help desk numbers")
    report_cmd.add_argument("--export", default="tickets.csv", help="the export to read (default: %(default)s)")
    report_cmd.add_argument("--sort", choices=["team", "tickets"], default="team", help="order of the teams (default: %(default)s)")
    report_cmd.set_defaults(func=run_report)
`;

const parserJobs = (defaults) => String.raw`
    bill = commands.add_parser("bill", help="what looks forgotten in one Region, and what it costs")
    bill.add_argument("--region", ${defaults ? 'default="us-east-1", help="the Region to look in (default: %(default)s)"' : 'help="the Region to look in (default: us-east-1)"'})
    bill.add_argument("--days", type=int, ${defaults ? 'default=90, help="snapshots older than this are forgotten (default: %(default)s)"' : 'help="snapshots older than this are forgotten (default: 90)"'})
    bill.set_defaults(func=run_bill)

    check = commands.add_parser("check-sites", help="is each site up?")
    check.add_argument("urls", nargs="+", metavar="URL", help="one or more addresses to check")
    check.add_argument("--timeout", type=float, ${defaults ? 'default=10.0, help="seconds to wait for each site (default: %(default)s)"' : 'help="seconds to wait for each site (default: 10)"'})
    check.set_defaults(func=run_check_sites)
    return parser
`;

const MAIN_SIMPLE = String.raw`

def main(argv=None):
    """The ops command. argv: the words after "ops" (None: the real command line)."""
    args = build_parser().parse_args(argv)
    logging.basicConfig(level=logging.INFO if args.verbose else logging.WARNING,
                        format="%(levelname)s %(name)s: %(message)s")
    return args.func(args)
`;

const MAIN_SETTINGS = String.raw`

def main(argv=None):
    """The ops command. argv: the words after "ops" (None: the real command line)."""
    args = build_parser().parse_args(argv)
    logging.basicConfig(level=logging.INFO if args.verbose else logging.WARNING,
                        format="%(levelname)s %(name)s: %(message)s")
    try:
        settings = resolve(vars(args))  # the command line first, then OPS_* variables, then ops.toml
    except ValueError as e:
        print(f"ops: {e}", file=sys.stderr)
        return 1
    return args.func(args, settings)
`;

const CLI_STARTER = `${CLI_HEAD}${RUN_REPORT}${runBill('args')}

def run_check_sites(args):
${checkSitesBody('args.timeout')}    # TODO 3: return the exit code: 0 when every site is up, 1 when any is down
    return 0
${PARSER_HEAD}
    # TODO 1: the "bill" subcommand, for run_bill():
    #           --region   text, default "us-east-1"
    #           --days     a whole number (type=int), default 90
    # TODO 2: the "check-sites" subcommand, for run_check_sites():
    #           urls       one or more addresses: a positional argument with nargs="+"
    #           --timeout  seconds, may have a decimal point (type=float), default 10.0
    #         Each one ends with .set_defaults(func=...), like report_cmd above.
    return parser
${MAIN_SIMPLE}`;

export const CLI_SIMPLE = `${CLI_HEAD}${RUN_REPORT}${runBill('args')}${runCheckSites('args')}${PARSER_HEAD}${parserJobs(true)}${MAIN_SIMPLE}`;

// After the settings step: argparse has no defaults for these three (None = "not given"), resolve() decides
export const CLI_PY = `${CLI_HEAD.replace('from ops import costs, report, sites\n', 'from ops import costs, report, sites\nfrom ops.settings import resolve\n')}${RUN_REPORT.replace('def run_report(args):', 'def run_report(args, settings):')}${runBill('settings')}${runCheckSites('settings')}${PARSER_HEAD}${parserJobs(false)}${MAIN_SETTINGS}`;

// ---- ops/settings.py --------------------------------------------------------

const SETTINGS_HEAD = String.raw`# ops/settings.py: one value for every setting, from wherever it was given.
# The order: the command line, then an environment variable, then the
# config file, then the default. Credentials are never settings: boto3 finds
# them itself (AWS_PROFILE, aws configure sso).
import os
import tomllib

DEFAULTS = {"region": "us-east-1", "days": 90, "timeout": 10.0}
ENVIRONMENT = {"region": "OPS_REGION", "days": "OPS_DAYS", "timeout": "OPS_TIMEOUT"}
CONFIG_FILE = "ops.toml"


def read_config(path):
    """The settings in a TOML file, or {} when there is no such file."""
    try:
        with open(path, "rb") as f:  # tomllib reads bytes: "rb"
            config = tomllib.load(f)
    except FileNotFoundError:
        return {}
`;

const READ_CONFIG_DONE = String.raw`    for name in config:
        if name not in DEFAULTS:
            raise ValueError(f"{path} has an unknown setting {name!r}. Known: {', '.join(DEFAULTS)}. "
                             "(Keys and passwords never go in this file.)")
    return config
`;

const RESOLVE_DOC = String.raw`

def resolve(given, environ=None, path=CONFIG_FILE):
    """given: the values from the command line, None where nothing was given.
    Returns {"region": ..., "days": ..., "timeout": ...}, each of its type."""
    environ = os.environ if environ is None else environ
    config = read_config(path)
`;

export const SETTINGS_PY = `${SETTINGS_HEAD}${READ_CONFIG_DONE}${RESOLVE_DOC}${String.raw`    settings = {}
    for name, default in DEFAULTS.items():
        convert = type(default)  # int for days, float for timeout, str for region
        if given.get(name) is not None:  # 0 is a value too: only None means "not given"
            settings[name] = given[name]
        elif environ.get(ENVIRONMENT[name]):
            settings[name] = convert(environ[ENVIRONMENT[name]])  # environment variables are always text
        elif name in config:
            settings[name] = convert(config[name])
        else:
            settings[name] = default
    return settings
`}`;

const SETTINGS_STARTER = `${SETTINGS_HEAD}${String.raw`    # TODO 1: a setting the tool doesn't know (a typo like "day", or a key that
    #         doesn't belong here at all) must not be ignored. If any name in config
    #         is not in DEFAULTS, raise ValueError, with the name in the message.
    return config
`}${RESOLVE_DOC}${String.raw`    # TODO 2: for every name in DEFAULTS, take the first value that exists:
    #           given[name], unless it is None (0 is a value: compare with "is not None")
    #           environ[ENVIRONMENT[name]], turned into the default's type: int("45")
    #           config[name]
    #           DEFAULTS[name]
    return dict(DEFAULTS)
`}`;

// ---- pyproject.toml ---------------------------------------------------------

const PYPROJECT_TOP = `# pyproject.toml: what pip needs to install this folder as a package
[build-system]
requires = ["setuptools >= 77.0.3"]
build-backend = "setuptools.build_meta"

[project]
name = "ops-tool"
version = "1.0.0"
description = "The team's AWS chores, in one command."
`;

const PYPROJECT_TAIL = `
[tool.setuptools]
packages = ["ops"]
`;

export const PYPROJECT = `${PYPROJECT_TOP}requires-python = ">= 3.11"
dependencies = ["boto3"]

[project.optional-dependencies]
dev = ["pytest"]

[project.scripts]
ops = "ops.cli:main"
${PYPROJECT_TAIL}`;

const PYPROJECT_STARTER = `${PYPROJECT_TOP}# TODO 1: requires-python: the oldest Python ops runs on. It uses tomllib,
#         which came with Python 3.11.
# TODO 2: dependencies: the packages ops imports that don't come with Python.

# TODO 3: [project.optional-dependencies], with an extra called dev that holds
#         what you need to work on ops but not to use it: pytest.

# TODO 4: [project.scripts]: a command called ops that runs main() in ops/cli.py.
${PYPROJECT_TAIL}`;

// ---- tests/test_settings.py ---------------------------------------------------

const TEST_HEAD = String.raw`# tests/test_settings.py: which value wins, when a setting is given in several places
import os
import tempfile
import unittest

from ops.settings import resolve


class TestResolve(unittest.TestCase):
    def setUp(self):
        # A folder for this test's config file, deleted again when the test ends
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.config = os.path.join(folder.name, "ops.toml")

    def write_config(self, text):
        with open(self.config, "w") as f:
            f.write(text)

    def test_defaults_when_nothing_is_set(self):
        settings = resolve({}, environ={}, path=self.config)
        self.assertEqual(settings, {"region": "us-east-1", "days": 90, "timeout": 10.0})

    def test_unknown_setting_in_the_file_is_refused(self):
        self.write_config('day = 30\n')
        with self.assertRaises(ValueError):
            resolve({}, environ={}, path=self.config)
`;

const TEST_TODOS = String.raw`
    # TODO 1: test_command_line_beats_environment_and_file
    #   days is 30 in the file (self.write_config("days = 30\n")), "45" in OPS_DAYS
    #   and 7 on the command line: resolve() must give 7.

    # TODO 2: test_environment_beats_file_and_is_a_number
    #   30 in the file, "45" in OPS_DAYS, nothing on the command line: 45, the number.

    # TODO 3: test_zero_on_the_command_line_counts
    #   --days 0 means "every snapshot". With "45" in OPS_DAYS, 0 must still win.
`;

const TEST_DONE = String.raw`
    def test_command_line_beats_environment_and_file(self):
        self.write_config("days = 30\n")
        settings = resolve({"days": 7}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 7)

    def test_environment_beats_file_and_is_a_number(self):
        self.write_config("days = 30\n")
        settings = resolve({}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 45)
        self.assertIsInstance(settings["days"], int)

    def test_zero_on_the_command_line_counts(self):
        settings = resolve({"days": 0}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 0)
`;

const TEST_TAIL = String.raw`

if __name__ == "__main__":
    unittest.main()
`;

const TEST_STARTER = `${TEST_HEAD}${TEST_TODOS}${TEST_TAIL}`;
export const TEST_SETTINGS_PY = `${TEST_HEAD}${TEST_DONE}${TEST_TAIL}`;

// For the Build step: tests of the command line itself
export const TEST_CLI_PY = String.raw`# tests/test_cli.py: the command line answers the way a terminal user expects
import contextlib
import io
import unittest
from unittest.mock import patch

from ops import cli, settings


def run(*words):
    """Run "ops WORDS" and return (exit code, standard output, standard error)."""
    out, err = io.StringIO(), io.StringIO()
    # No ops.toml and no OPS_* variables: the results don't depend on the folder or the terminal
    clean = lambda given: settings.resolve(given, environ={}, path="no-such-ops.toml")
    with patch.object(cli, "resolve", clean), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            code = cli.main(list(words))
        except SystemExit as e:  # argparse exits for --help and for mistakes
            code = e.code
    return code, out.getvalue(), err.getvalue()


class TestCommandLine(unittest.TestCase):
    def test_help_lists_every_command(self):
        code, out, err = run("--help")
        self.assertEqual(code, 0)
        for command in ["report", "bill", "check-sites"]:
            self.assertIn(command, out)

    def test_a_word_for_a_number_is_a_usage_error(self):
        code, out, err = run("bill", "--days", "thirty")
        self.assertEqual(code, 2)
        self.assertIn("invalid int value", err)

    def test_a_site_that_is_down_gives_exit_code_1(self):
        answers = [{"url": "https://a.example", "ok": True, "ms": 80},
                   {"url": "https://b.example", "ok": False, "status": 503, "ms": 40}]
        with patch.object(cli.sites, "check_site", side_effect=answers):
            code, out, err = run("check-sites", "https://a.example", "https://b.example")
        self.assertEqual(code, 1)
        self.assertIn("DOWN  https://b.example", out)


if __name__ == "__main__":
    unittest.main()
`;

// ---- Lambda -------------------------------------------------------------------

export const LAMBDA_PY = String.raw`# lambda_function.py: check the team's sites every hour, with the same code as "ops check-sites"
import os

from ops.sites import check_site


def lambda_handler(event, context):
    urls = os.environ["SITES"].split(",")
    results = [check_site(url, timeout=5) for url in urls]
    down = [r["url"] for r in results if not r["ok"]]
    return {"checked": len(results), "down": down}
`;

// ---------------------------------------------------------------------------
// Checks. Feedback is shown as plain text: no Markdown in it.
// ---------------------------------------------------------------------------

const PY_ERROR = '{"type": type(e).__name__, "message": str(e)}';
// A module that ends with an unguarded sys.exit(main()) stops when it is imported
const ranOnImport = (module, error, where = 'belongs in ops/__main__.py (or under if __name__ == "__main__": at the bottom)') => (error?.type === 'SystemExit'
  ? `Importing ${module} ran the program and ended it with sys.exit(). The line that starts the program ${where}, so the module can be imported without running: by the tests, by pip's ops command and by this check.`
  : null);
const listOf = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0]);

// Runs main(words) the way a terminal would, and keeps what it printed and how it ended
const RUN_OPS = String.raw`import contextlib as _contextlib, io as _io, logging as _logging


def _ops(main, words):
    out, err = _io.StringIO(), _io.StringIO()
    root = _logging.getLogger()
    handlers, level = list(root.handlers), root.level
    try:
        with _contextlib.redirect_stdout(out), _contextlib.redirect_stderr(err):
            try:
                answer = {"returned": main(list(words))}
            except SystemExit as e:
                answer = {"exit": e.code}
            except Exception as e:
                answer = {"error": type(e).__name__, "message": str(e)}
    finally:
        # basicConfig in main() added a handler: take it away again for the next call
        for h in root.handlers:
            if h not in handlers:
                root.removeHandler(h)
        root.setLevel(level)
    answer.update(out=out.getvalue(), err=err.getvalue())
    return answer
`;

// ---- One copy of each function ----

const COPIED = ['clean_team', 'clean_priority', 'parse_time'];

// A second export for the check, and the report the one copy gives for it
const OTHER_CSV = `ticket_id,opened,closed,team,priority
A-1,2026-11-20 10:00,,billing , urgent
A-2,2026-11-21 09:00,2026-11-21 10:00,Billing,P3
A-3,11/22/2026 7:05 PM,,network,high
`;
const OTHER_EXPECTED = `Tickets: 3
  Billing: 2
  Network: 1
Open P1 tickets: 2
  A-1 Billing, opened 2026-11-20 10:00
  A-3 Network, opened 2026-11-22 19:05`;

const ONE_COPY_PROBE = String.raw`import ast, importlib, os, shutil, sys, tempfile
RESULT = {}
try:
    with open("ops/report.py") as _f:
        _tree = ast.parse(_f.read())
    RESULT["defs"] = [n.name for n in _tree.body if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))]
    RESULT["names"] = [t.id for n in _tree.body if isinstance(n, ast.Assign) for t in n.targets if isinstance(t, ast.Name)]
except SyntaxError:
    RESULT["syntax"] = True
if "syntax" not in RESULT:
    for _name in [n for n in list(sys.modules) if n == "ops" or n.startswith("ops.")]:
        del sys.modules[_name]
    try:
        _report = importlib.import_module("ops.report")
        _cleaning = importlib.import_module("ops.cleaning")
        # A function of that name in the report must be the one from ops/cleaning.py, not a copy kept under another form
        RESULT["own"] = [n for n in ${JSON.stringify(COPIED)} if n in vars(_report) and getattr(_report, n) is not getattr(_cleaning, n, None)]
        RESULT["text"] = _report.report_text("tickets.csv")
        # A second export, so a report_text() that returns fixed text doesn't pass
        _folder = tempfile.mkdtemp()
        _other = os.path.join(_folder, "other.csv")
        with open(_other, "w") as _f:
            _f.write(${JSON.stringify(OTHER_CSV)})
        RESULT["other"] = _report.report_text(_other)
        shutil.rmtree(_folder, ignore_errors=True)
    except BaseException as e:
        RESULT["error"] = ${PY_ERROR}`;

const checkOneCopy = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe || probe.syntax) return null;
  if (result.error?.type === 'ModuleNotFoundError' && /'cleaning'/.test(result.error.message)) {
    return 'Python found no module called cleaning: there is no cleaning.py at the top of the folder, it is inside ops. Name the package too: from ops.cleaning import clean_team, clean_priority, parse_time (or, inside the package, from .cleaning import ...).';
  }
  if (result.error?.type === 'ModuleNotFoundError' && /'ops'/.test(result.error.message)) {
    return 'Python couldn\'t find the ops package: "python ops/report.py" puts the ops folder itself first on the search path, not the folder above it. Run it as a module from the project folder, as the command line above the editor does: python -m ops.report';
  }
  const kept = COPIED.filter((name) => probe.defs?.includes(name));
  if (kept.length) {
    return `ops/report.py still has its own copy of ${listOf(kept)}. Delete ${kept.length > 1 ? 'them' : 'it'} and import from the one copy: from ops.cleaning import ${COPIED.join(', ')}`;
  }
  const leftovers = ['PRIORITY_NAMES', 'FORMATS'].filter((name) => probe.names?.includes(name));
  if (leftovers.length) return `${listOf(leftovers)} ${leftovers.length > 1 ? 'are' : 'is'} still in ops/report.py. ${leftovers.length > 1 ? 'They are' : 'It is'} part of the copy: delete ${leftovers.length > 1 ? 'them' : 'it'} too. The functions in ops/cleaning.py use their own.`;
  if (probe.error) {
    if (probe.error.type === 'NameError') return `report_text() failed with NameError: ${probe.error.message}. Import every function the file still uses: from ops.cleaning import ${COPIED.join(', ')}. (With "import ops.cleaning", every call needs the full name: ops.cleaning.clean_team(...).)`;
    return `report_text("tickets.csv") failed with ${probe.error.type}: ${probe.error.message}`;
  }
  if (probe.own?.length) return `ops/report.py still has its own ${listOf(probe.own)}, made in the file instead of imported. Delete ${probe.own.length > 1 ? 'them' : 'it'} and import from the one copy: from ops.cleaning import ${COPIED.join(', ')}`;
  if (result.error) return null;
  if (probe.text === REPORT_EXPECTED && probe.other !== OTHER_EXPECTED) return 'report_text() gives the right report for tickets.csv, but not for another export the check tried. Keep the code that reads the file and counts: only the imports change.';
  if (probe.text !== REPORT_EXPECTED) {
    if (/Open P1 tickets: 2/.test(probe.text || '')) return 'HD-1204 (priority " Urgent") is still not counted as P1. Use clean_priority from ops/cleaning.py, the copy that knows "urgent".';
    return 'The copies are gone, but report_text("tickets.csv") no longer gives the report it gave before. Change only the imports: the rest of the file stays as it was.';
  }
  return true;
};

// ---- ops bill and ops check-sites ----

const CLI_CASES = [
  ['help', ['--help']],
  ['none', []],
  ['bill', ['bill']],
  ['days5', ['bill', '--days', '5']],
  ['east2', ['bill', '--region', 'us-east-2']],
  ['both', ['bill', '--days', '20', '--region', 'eu-west-1']],
  ['daysWord', ['bill', '--days', 'ninety']],
  ['upOnly', ['check-sites', UP]],
  ['oneDown', ['check-sites', UP, ERROR]],
  ['twoDown', ['check-sites', ERROR, GONE]],
  ['noUrls', ['check-sites']],
  ['slowShort', ['check-sites', SLOW, '--timeout', '0.5']],
  ['slowLong', ['check-sites', SLOW]],
  ['report', ['report', '--sort', 'tickets']],
];

const opsProbe = (cases) => `import json, sys
${RUN_OPS}
RESULT = {}
for _name in [n for n in list(sys.modules) if n == "ops" or n.startswith("ops.")]:
    del sys.modules[_name]
try:
    from ops.cli import main as _main
except BaseException as e:
    RESULT["importError"] = ${PY_ERROR}
else:
    import practice as _practice
    for _label, _words in json.loads(r'''${JSON.stringify(cases)}'''):
        _seen = len(_practice.net.LOG)
        RESULT[_label] = _ops(_main, _words)
        RESULT[_label]["timeouts"] = [e.get("timeout") for e in _practice.net.LOG[_seen:] if e.get("kind") == "http"]`;

const ids = (out) => (out || '').match(/\b(vol|snap)-[0-9a-f]+/g) || [];

const checkCli = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.importError) return ranOnImport('ops.cli', probe.importError) || (result.error ? null : `Importing ops.cli failed with ${probe.importError.type}: ${probe.importError.message}`);
  const crashed = CLI_CASES.map(([label, words]) => [words, probe[label]]).find(([, a]) => a?.error);
  if (crashed) {
    const [words, a] = crashed;
    if (a.error === 'AttributeError' && /func/.test(a.message)) return `"ops ${words.join(' ')}" failed: the subcommand has no func. End each subcommand with .set_defaults(func=run_bill) or .set_defaults(func=run_check_sites), as report_cmd does.`;
    const missingName = a.error === 'AttributeError' && (a.message.match(/has no attribute '(region|days|urls|timeout)'/) || [])[1];
    if (missingName) return `"ops ${words.join(' ')}" failed: ${words[0] === 'bill' ? 'run_bill()' : 'run_check_sites()'} reads args.${missingName}, and the parser made no such value. ${missingName === 'urls' ? 'argparse names a positional argument after its first word: check.add_argument("urls", nargs="+") gives args.urls.' : `argparse names the value after the option: --${missingName} becomes args.${missingName}.`} Don't change the name with dest=.`;
    if (a.error === 'TypeError' && /'NoneType' object is not iterable/.test(a.message) && words[0] === 'check-sites') return `"ops ${words.join(' ')}" failed: args.urls is None. The addresses are a positional argument (no dashes), so they can't be left out: check.add_argument("urls", nargs="+").`;
    if (a.error === 'TypeError' && /'>' not supported|'str' and 'int'|'int' and 'str'/.test(a.message)) return `"ops ${words.join(' ')}" failed with TypeError: ${a.message}. A value from the command line is text unless you say otherwise: type=int for --days, type=float for --timeout.`;
    return `"ops ${words.join(' ')}" failed with ${a.error}: ${a.message}`;
  }
  const { help, none, bill, days5, east2, both, daysWord, upOnly, oneDown, twoDown, noUrls, slowShort, slowLong } = probe;
  // The exit code: what the job returned, or what it gave sys.exit() itself
  const code = (a) => ('exit' in a ? a.exit : a.returned);
  const py = (v) => (v === null || v === undefined ? 'None' : JSON.stringify(v));
  if (help.exit !== 0) return '"ops --help" should print the help and end with exit code 0. Keep build_parser() as argparse makes it.';
  const missing = ['bill', 'check-sites'].filter((c) => !new RegExp(`\\b${c}\\b`).test(help.out));
  const works = { bill: bill.exit === undefined, 'check-sites': upOnly.exit === undefined };
  const silent = missing.filter((c) => works[c]);
  if (silent.length) return `${listOf(silent)} ${silent.length > 1 ? 'work' : 'works'}, but "ops --help" doesn't list ${silent.length > 1 ? 'them' : 'it'}: argparse only lists a subcommand that has a help text. Give add_parser() one: commands.add_parser("${silent[0]}", help="...").`;
  if (missing.length) return `"ops --help" doesn't list ${listOf(missing)} yet. ${missing.includes('bill') ? 'TODO 1: bill = commands.add_parser("bill", help="...")' : 'TODO 2: check = commands.add_parser("check-sites", help="...")'}`;
  if (none.exit !== 2) return '"ops" with no command should be a usage error (exit code 2). Keep required=True in add_subparsers().';
  // bill
  if (bill.exit === 2) return `"ops bill" was refused: ${bill.err.trim().split('\n').pop()}. --region and --days are options with defaults: nothing is required.`;
  if (/forgotten in None/.test(bill.out)) return '"ops bill" with no --region looked in Region None: boto3 then picks whatever Region the computer is set up with, which is different for every colleague. Give --region default="us-east-1".';
  const east1 = ids(bill.out);
  if (!east1.includes('vol-04d5e6f7a8b9c0d14')) return '"ops bill" should list what looks forgotten in us-east-1 (the default Region): the unattached volume vol-04d5e6f7a8b9c0d14 is missing. --region needs default="us-east-1".';
  if (east1.includes('snap-0b2c3d4e5f6a70822')) return '"ops bill" listed a snapshot that is 6 days old. With no --days, snapshots count as forgotten after 90 days: default=90.';
  if (!east1.includes('snap-0a1b2c3d4e5f60711')) return '"ops bill" should list the snapshot that is 200 days old (snap-0a1b2c3d4e5f60711): --days needs default=90.';
  if (daysWord.exit !== 2) return '"ops bill --days ninety" should be refused by argparse with a usage error (exit code 2), before any AWS call. Tell it the type: type=int.';
  if (!ids(days5.out).includes('snap-0b2c3d4e5f6a70822')) return '"ops bill --days 5" should also list the snapshot that is 6 days old. Pass args.days on to costs.forgotten(): run_bill() already does, if the option is called --days.';
  const e2 = ids(east2.out);
  if (!e2.includes('vol-06f7a8b9c0d1e2f36') || e2.includes('vol-04d5e6f7a8b9c0d14')) return '"ops bill --region us-east-2" should look in us-east-2 only. Name the option --region, so run_bill() finds it as args.region.';
  if (!ids(both.out).includes('snap-0d4e5f6a7b8c90a44')) return '"ops bill --days 20 --region eu-west-1" should list the 30-day-old snapshot in eu-west-1. Both options must work together.';
  // check-sites
  if (oneDown.exit === 2 && upOnly.exit === undefined) return `Given two addresses, "ops check-sites" refused the second (${oneDown.err.trim().split('\n').pop()}). nargs="+" collects one or more addresses into one list: check.add_argument("urls", nargs="+").`;
  if (noUrls.exit !== 2) return '"ops check-sites" with no address should be a usage error (exit code 2): a positional argument with nargs="+" needs at least one. nargs="*" would accept none.';
  if (upOnly.exit === 2) return `"ops check-sites ${UP}" was refused: ${upOnly.err.trim().split('\n').pop()}. The addresses are a positional argument (no dashes): check.add_argument("urls", nargs="+").`;
  if (!/UP\s+https:\/\/www\.example\.com/.test(upOnly.out)) return `"ops check-sites ${UP}" should check that site and print UP. The positional argument must be called urls, so run_check_sites() finds args.urls.`;
  if (code(upOnly) !== 0) return `When every site is up, run_check_sites() should return 0. It ${'exit' in upOnly ? 'exited with' : 'returned'} ${py(code(upOnly))}.`;
  if (!/DOWN\s+https:\/\/api\.example\.com/.test(oneDown.out) || !/UP\s+https:\/\/www/.test(oneDown.out)) return 'Given two addresses, "ops check-sites" should check both: nargs="+" collects every address into one list.';
  if (code(oneDown) !== 1) return `${ERROR} answered 503, so "ops check-sites" should end with exit code 1 (TODO 3): return 1 if down else 0. It ended with ${py(code(oneDown))}, and a script or a scheduler that runs it would think everything is fine.`;
  if (code(twoDown) !== 1) return `With two sites down, "ops check-sites" ended with exit code ${py(code(twoDown))}. The exit code says success or failure, not how many: 1 when any site is down (and 2 already means a mistake on the command line). return 1 if down else 0`;
  if (slowShort.exit === 2) return '"--timeout 0.5" was refused. A timeout can have a decimal point: type=float, not type=int.';
  if (!/DOWN\s+https:\/\/shop/.test(slowShort.out)) return `"ops check-sites ${SLOW} --timeout 0.5" should give up on a site that takes 1.2 seconds. Name the option --timeout, so run_check_sites() passes args.timeout on.`;
  if (!(slowLong.timeouts || []).every((t) => t === 10)) return `Without --timeout, every site should get the default of 10 seconds, but the check saw ${JSON.stringify((slowLong.timeouts || [])[0])}: default=10.0. (With None, a site that never answers would hold the command for ever.)`;
  if (!/UP\s+https:\/\/shop/.test(slowLong.out)) return `Without --timeout, ${SLOW} (1.2 seconds) should be UP: the default is 10 seconds, default=10.0.`;
  if (probe.report?.exit === 2 || probe.report?.returned !== 0) return 'Keep the report subcommand as it was: "ops report --sort tickets" should still work.';
  return true;
};

// ---- Settings in the right order ----

const SETTINGS_CASES = [
  ['nothing', {}, {}, null],
  ['file', {}, {}, 'days = 30\nregion = "eu-west-1"\n'],
  ['env', {}, { OPS_DAYS: '45' }, 'days = 30\n'],
  ['arg', { days: 7 }, { OPS_DAYS: '45' }, 'days = 30\n'],
  ['zero', { days: 0 }, { OPS_DAYS: '45' }, null],
  ['timeout', {}, { OPS_TIMEOUT: '2.5', OPS_REGION: 'us-west-2' }, 'region = "eu-west-1"\n'],
  ['argsExtra', { region: 'us-east-2', command: 'bill', verbose: false, timeout: null }, {}, 'timeout = 3\n'],
  ['typo', {}, {}, 'day = 30\n'],
  ['secret', {}, {}, 'region = "us-east-1"\naws_secret_access_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"\n'],
];

const SETTINGS_PROBE = String.raw`import json, os, sys, tempfile
RESULT = {}
for _name in [n for n in list(sys.modules) if n == "ops" or n.startswith("ops.")]:
    del sys.modules[_name]
try:
    from ops.settings import resolve as _resolve
except BaseException as e:
    RESULT["importError"] = ${PY_ERROR}
else:
    with tempfile.TemporaryDirectory() as _folder:
        for _label, _given, _environ, _text in json.loads(r'''${JSON.stringify(SETTINGS_CASES)}'''):
            _path = os.path.join(_folder, _label + ".toml")
            if _text is not None:
                with open(_path, "w") as _f:
                    _f.write(_text)
            try:
                _got = _resolve(_given, _environ, _path)
                RESULT[_label] = {"value": {k: [v, type(v).__name__] for k, v in _got.items()} if isinstance(_got, dict) else repr(_got)}
            except BaseException as e:
                RESULT[_label] = {"error": type(e).__name__, "message": str(e), "valueError": isinstance(e, ValueError)}
    # Without environ, resolve() reads the real environment
    _saved = os.environ.get("OPS_DAYS")
    os.environ["OPS_DAYS"] = "12"
    try:
        RESULT["osEnviron"] = _resolve({}, path=os.path.join(tempfile.gettempdir(), "no-such-ops.toml")).get("days")
    except BaseException as e:
        RESULT["osEnviron"] = {"error": type(e).__name__}
    finally:
        if _saved is None:
            del os.environ["OPS_DAYS"]
        else:
            os.environ["OPS_DAYS"] = _saved`;

const checkSettings = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.importError) return ranOnImport('ops.settings', probe.importError) || (result.error ? null : `Importing ops.settings failed with ${probe.importError.type}: ${probe.importError.message}`);
  const v = (label, name) => probe[label]?.value?.[name];
  const value = (label, name) => v(label, name)?.[0];
  for (const label of ['nothing', 'file', 'env', 'arg', 'zero', 'timeout', 'argsExtra']) {
    const a = probe[label];
    if (a?.error) {
      if (label === 'nothing' && a.error === 'FileNotFoundError') return 'With no ops.toml at all, resolve() should still work: read_config() returns {} for a file that isn\'t there. Keep its try / except FileNotFoundError.';
      if (label === 'file' && a.valueError) return `A file with the known settings days and region was refused: ${a.message}. Raise only for names that are not in DEFAULTS.`;
      return `resolve() failed with ${a.error}: ${a.message}`;
    }
    if (!a || typeof a.value !== 'object') return 'resolve() should return a dictionary with region, days and timeout.';
  }
  const missing = ['region', 'days', 'timeout'].filter((n) => !v('nothing', n));
  if (missing.length) return `resolve() returned no ${listOf(missing)}. Give every setting a value: when it isn't given anywhere, the default from DEFAULTS.`;
  if (value('file', 'days') !== 30 || value('file', 'region') !== 'eu-west-1') return 'With days = 30 and region = "eu-west-1" in ops.toml and nothing else given, resolve() should use the file: config[name] comes before the default.';
  if (value('env', 'days') === 30) return 'OPS_DAYS was "45" and the file said 30: the environment variable comes first. Check environ.get(ENVIRONMENT[name]) before config.';
  if (value('env', 'days') === '45') return 'OPS_DAYS was "45" and resolve() returned the text "45". Environment variables are always text: turn it into the type of the default, int("45"). (type(DEFAULTS[name]) is int for days.)';
  if (value('env', 'days') !== 45) return `OPS_DAYS was "45" and the file said 30: days should be 45, but it was ${JSON.stringify(value('env', 'days'))}.`;
  if (value('arg', 'days') === 45) return 'days was 7 on the command line and "45" in OPS_DAYS: the command line wins. A person who types --days 7 means it now.';
  if (value('arg', 'days') !== 7) return `days was 7 on the command line: resolve() should return 7, not ${JSON.stringify(value('arg', 'days'))}.`;
  if (value('zero', 'days') === 45) return '--days 0 was given ("every snapshot"), and resolve() took OPS_DAYS instead, because 0 counts as false in an if. Only None means "not given": if given.get(name) is not None:';
  if (value('zero', 'days') !== 0) return `days was 0 on the command line: resolve() should return 0, not ${JSON.stringify(value('zero', 'days'))}.`;
  if (v('timeout', 'timeout')?.[1] !== 'float' || value('timeout', 'timeout') !== 2.5) return `OPS_TIMEOUT was "2.5": timeout should be the number 2.5 (a float), not ${JSON.stringify(value('timeout', 'timeout'))}. Convert with the type of the default.`;
  if (value('timeout', 'region') !== 'us-west-2') return 'OPS_REGION was "us-west-2" and the file said eu-west-1: the environment wins, for every setting, not only days.';
  if (value('argsExtra', 'region') !== 'us-east-2') return 'region was "us-east-2" on the command line: it should win over everything.';
  if (value('argsExtra', 'timeout') !== 3) return 'timeout was None on the command line (not given) and 3 in the file: resolve() should use the 3 from the file.';
  if (v('nothing', 'days')?.[1] !== 'int' || v('nothing', 'timeout')?.[1] !== 'float') return 'With nothing given, the result should be the defaults themselves: 90 and 10.0.';
  if (probe.osEnviron !== 12) return 'Called without environ, resolve() should read the real environment: environ = os.environ if environ is None else environ. Keep that line.';
  if (!probe.typo?.error) return 'ops.toml said day = 30 (a typo for days), and resolve() carried on as if the file were fine. TODO 1: raise ValueError for every name in the file that is not in DEFAULTS.';
  if (!probe.typo.valueError) return `For an unknown setting in the file, raise ValueError, not ${probe.typo.error}: main() catches ValueError and prints it for the person.`;
  if (!/\bday\b/.test(probe.typo.message)) return `The error for an unknown setting should say which one, so the person can fix it. Put the name in the message: raise ValueError(f"unknown setting {name!r}"). Yours said: ${probe.typo.message}`;
  if (!probe.secret?.valueError) return 'A secret key in ops.toml was accepted. Any name that isn\'t a setting must be refused, so keys never sit in a file that gets copied around.';
  return true;
};

// ---- Make ops a command ----

const PYPROJECT_PROBE = String.raw`import importlib, sys, tomllib
RESULT = {}
try:
    with open("pyproject.toml", "rb") as _f:
        _data = tomllib.load(_f)
except tomllib.TOMLDecodeError as e:
    RESULT["toml"] = str(e)
except FileNotFoundError:
    RESULT["toml"] = "missing"
else:
    _project = _data.get("project") or {}
    RESULT["project"] = {k: _project.get(k) for k in ("name", "version", "requires-python", "dependencies", "optional-dependencies", "scripts")}
    RESULT["groups"] = _data.get("dependency-groups")
    RESULT["build"] = _data.get("build-system")
    RESULT["topScripts"] = "scripts" in _data
    # In TOML a key belongs to the last [table] above it: find the TODO keys that landed in another table
    _home = {"requires-python": "project", "dependencies": "project", "dev": "project.optional-dependencies", "ops": "project.scripts"}
    RESULT["misplaced"] = []
    def _walk(_table, _where):
        for _k, _v in _table.items():
            _here = f"{_where}.{_k}" if _where else _k
            if _k in _home and _where and _where != _home[_k]:
                RESULT["misplaced"].append([_k, _where])
            if isinstance(_v, dict):
                _walk(_v, _here)
    _walk(_data, "")
    _target = (_project.get("scripts") or {}).get("ops") if isinstance(_project.get("scripts"), dict) else None
    if isinstance(_target, str) and ":" in _target:
        _module, _, _attr = (p.strip() for p in _target.partition(":"))
        for _name in [n for n in list(sys.modules) if n == "ops" or n.startswith("ops.")]:
            del sys.modules[_name]
        try:
            _obj = importlib.import_module(_module)
            for _part in _attr.split("."):
                _obj = getattr(_obj, _part)
            RESULT["callable"] = callable(_obj)
            RESULT["isMain"] = getattr(_obj, "__name__", "") == "main" and getattr(_obj, "__module__", "") == "ops.cli"
        except BaseException as e:
            RESULT["targetError"] = ${PY_ERROR}`;

const reqName = (req) => String(req).trim().split(/[\s<>=!~;[(@]/)[0].toLowerCase().replace(/_/g, '-');

const checkPyproject = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.toml === 'missing') return 'There is no pyproject.toml in the folder any more. Press "Start over" on the editor to get it back.';
  if (probe.toml) return `pip would stop at once: pyproject.toml isn't valid TOML (${probe.toml}). Look at that line: text needs "quotes", and a list is ["in", "brackets"].`;
  const p = probe.project || {};
  if (!probe.build) return 'Keep the [build-system] table: it tells pip which tool builds the package.';
  if (!p.name || !p.version) return 'Keep name and version in [project]: pip needs both.';
  if (probe.topScripts) return 'scripts is at the top level of the file. It belongs to the project: the table is called [project.scripts].';
  const [key, table] = (probe.misplaced || [])[0] || [];
  if (key) return `${key} is in the [${table}] table, not where it belongs. In TOML, every line belongs to the last [table] heading above it, so ${key === 'dev' ? 'dev = ["pytest"] goes under [project.optional-dependencies]' : key === 'ops' ? 'ops = "ops.cli:main" goes under [project.scripts]' : `${key} goes in [project], above the first [project.something] heading (under description)`}.`;
  const scripts = p.scripts;
  if (!scripts || typeof scripts !== 'object') return 'TODO 4: there is no [project.scripts] table yet, so installing the folder would make no command. Add it, with the line ops = "ops.cli:main".';
  if (!('ops' in scripts)) return `[project.scripts] has no command called ops (it has: ${Object.keys(scripts).join(', ') || 'nothing'}). The name before the = is the command people type: ops = "ops.cli:main".`;
  const target = String(scripts.ops);
  if (/\.py\b|\//.test(target)) return `"${target}" names a file. An entry point names a module, with dots and no .py, then a colon and the function: ops = "ops.cli:main".`;
  if (/\(/.test(target)) return `"${target}" has brackets. Name the function without calling it: pip calls it for you, with no arguments. ops = "ops.cli:main".`;
  if (!target.includes(':')) return `"${target}" has no colon. The part before the colon is the module to import, the part after it the function: ops = "ops.cli:main".`;
  if (probe.targetError?.type === 'SystemExit') return `"${target}": importing that module runs the whole program (ops/__main__.py ends with sys.exit(main())). Point the command at the function itself, in the module that defines it: ops = "ops.cli:main".`;
  if (probe.targetError) return `"${target}": ${probe.targetError.type}: ${probe.targetError.message}. The module is ops.cli (the file ops/cli.py) and the function main.`;
  if (!probe.callable) return `"${target}" names something that isn't a function. Point it at main in ops/cli.py: ops = "ops.cli:main".`;
  if (!probe.isMain) return `"${target}" points at a function, but not at main() in ops/cli.py, the one that reads the command line. ops = "ops.cli:main".`;
  const deps = Array.isArray(p.dependencies) ? p.dependencies.map(reqName) : null;
  if (p.dependencies !== null && p.dependencies !== undefined && !Array.isArray(p.dependencies)) return 'dependencies is a list of text, in square brackets: dependencies = ["boto3"].';
  if (!deps || !deps.includes('boto3')) return 'TODO 2: ops imports boto3 (in ops/costs.py) and boto3 doesn\'t come with Python. Without it in dependencies, "ops bill" fails on a colleague\'s computer with ModuleNotFoundError. dependencies = ["boto3"]';
  if (deps.includes('pytest')) return 'pytest is in dependencies, so everybody who installs ops gets it, though ops never imports it. It belongs in the dev extra: [project.optional-dependencies] with dev = ["pytest"].';
  if (deps.some((d) => ['argparse', 'tomllib', 'logging', 'json', 'csv', 'urllib', 'datetime'].includes(d))) return 'dependencies lists a module that comes with Python. List only what pip has to download: boto3.';
  const extras = p['optional-dependencies'];
  const devPytest = extras && typeof extras === 'object' && Object.values(extras).some((list) => Array.isArray(list) && list.map(reqName).includes('pytest'));
  if (!devPytest) {
    if (probe.groups) return 'You put pytest in [dependency-groups]: that is a newer standard, and the commands in this course (pip install -e ".[dev]") read extras instead. Use [project.optional-dependencies] with dev = ["pytest"].';
    return 'TODO 3: add [project.optional-dependencies] with dev = ["pytest"], so pip install -e ".[dev]" brings the test runner along.';
  }
  if (!(extras && Array.isArray(extras.dev))) return `Call the extra dev (you called it ${Object.keys(extras).join(', ')}): the Build step installs it with pip install -e ".[dev]".`;
  const rp = p['requires-python'];
  if (!rp) return 'TODO 1: add requires-python, so pip refuses to install ops on a Python too old to run it. ops uses tomllib, which came with Python 3.11: requires-python = ">= 3.11".';
  const m = String(rp).match(/>=\s*3\.(\d+)/);
  if (!m) return `requires-python = "${rp}": say which is the oldest Python ops runs on, with >=, like ">= 3.11". No upper limit: a newer Python should still be allowed.`;
  if (Number(m[1]) < 11) return `requires-python = "${rp}" lets pip install ops on Python 3.${m[1]}, where it fails: ops/settings.py imports tomllib, which came with Python 3.11. Make it ">= 3.11".`;
  if (Number(m[1]) > 13) return `requires-python = "${rp}" would refuse Python 3.13, the version this course's practice Python and its GitHub workflow use. ">= 3.11" is enough.`;
  if (/</.test(String(rp))) return `requires-python = "${rp}" has an upper limit. Leave it out: a newer Python should be allowed, and the Python Packaging User Guide warns against upper bounds here.`;
  // The task ends with running the command itself, the way a colleague would
  if (!/^usage: ops\b/m.test(`${result?.stdout || ''}\n${result?.stderr || ''}`)) return 'pyproject.toml is right. Now run the command itself: the command line above the editor should say ops --help (empty it to get that back), then press Run.';
  return true;
};

// ---- Tests for the package: the learner's tests against planted bugs ----

const mutate = (source, from, to) => {
  if (!source.includes(from)) throw new Error(`Tutorial 8: this code is no longer in the source: ${from}`);
  return source.replace(from, to);
};

const SETTINGS_MUTANTS = {
  correct: SETTINGS_PY,
  // the environment wins over the command line
  envFirst: mutate(SETTINGS_PY, `        if given.get(name) is not None:  # 0 is a value too: only None means "not given"
            settings[name] = given[name]
        elif environ.get(ENVIRONMENT[name]):
            settings[name] = convert(environ[ENVIRONMENT[name]])  # environment variables are always text
`, `        if environ.get(ENVIRONMENT[name]):
            settings[name] = convert(environ[ENVIRONMENT[name]])
        elif given.get(name) is not None:
            settings[name] = given[name]
`),
  // the file wins over the environment
  fileFirst: mutate(SETTINGS_PY, `        elif environ.get(ENVIRONMENT[name]):
            settings[name] = convert(environ[ENVIRONMENT[name]])  # environment variables are always text
        elif name in config:
            settings[name] = convert(config[name])
`, `        elif name in config:
            settings[name] = convert(config[name])
        elif environ.get(ENVIRONMENT[name]):
            settings[name] = convert(environ[ENVIRONMENT[name]])
`),
  // 0 on the command line counts as "not given"
  zero: mutate(SETTINGS_PY, 'if given.get(name) is not None:', 'if given.get(name):'),
  // the environment variable stays text
  text: mutate(SETTINGS_PY, 'settings[name] = convert(environ[ENVIRONMENT[name]])', 'settings[name] = environ[ENVIRONMENT[name]]'),
  // unknown keys in the file are ignored
  lenient: mutate(SETTINGS_PY, READ_CONFIG_DONE, '    return config\n'),
};

// Runs every TestCase in the learner's test module against each version of
// ops/settings.py: each version is run inside the module object the tests
// imported, and names the test module took from it ("from ops.settings import
// resolve") are pointed at that version for the run.
const VARIANT_PROBE = `import importlib as _importlib, json as _json, sys as _sys, types as _types, unittest as _unittest
RESULT = {}
for _name in [n for n in list(_sys.modules) if n.split(".")[0] in ("ops", "tests")]:
    del _sys.modules[_name]
try:
    _tests = _importlib.import_module("tests.test_settings")
except BaseException as e:
    RESULT["importError"] = ${PY_ERROR}
else:
    _cases = [v for v in vars(_tests).values() if isinstance(v, type) and issubclass(v, _unittest.TestCase) and v.__module__ == _tests.__name__]
    _loader = _unittest.TestLoader()
    RESULT["tests"] = sum(len(_loader.getTestCaseNames(c)) for c in _cases)
    RESULT["stray"] = [k for k, v in vars(_tests).items() if isinstance(v, _types.FunctionType) and not k.startswith("_")
                       and v.__code__.co_varnames[:v.__code__.co_argcount][:1] == ("self",)]
    RESULT["unnamed"] = [k for c in _cases for k, v in vars(c).items() if isinstance(v, _types.FunctionType)
                         and not k.startswith(("test", "_", "setUp", "tearDown", "write_config"))
                         and any(n.startswith("assert") for n in v.__code__.co_names)]
    _module = _importlib.import_module("ops.settings")
    _kept = dict(_module.__dict__)
    _spaces = [vars(_tests)]
    RESULT["variants"] = {}
    try:
        for _label, _source in _json.loads(r'''${JSON.stringify(SETTINGS_MUTANTS)}''').items():
            _module.__dict__.clear()
            _module.__dict__.update({"__name__": "ops.settings", "__package__": "ops", "__file__": _kept.get("__file__")})
            exec(compile(_source, "ops/settings.py", "exec"), _module.__dict__)
            _swapped = []
            for _space in _spaces:
                for _k, _v in list(_space.items()):
                    if callable(_v) and getattr(_v, "__module__", None) == "ops.settings" and hasattr(_module, getattr(_v, "__name__", "")):
                        _swapped.append((_space, _k, _v))
                        _space[_k] = getattr(_module, _v.__name__)
            _result = _unittest.TestResult()
            try:
                _unittest.TestSuite(_loader.loadTestsFromTestCase(c) for c in _cases).run(_result)
            finally:
                for _space, _k, _v in _swapped:
                    _space[_k] = _v
            RESULT["variants"][_label] = sorted({getattr(t, "_testMethodName", str(t)) for t, _ in _result.failures + _result.errors})
    finally:
        _module.__dict__.clear()
        _module.__dict__.update(_kept)`;

const checkTests = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.importError) return ranOnImport('tests/test_settings.py', probe.importError, 'unittest.main() belongs under if __name__ == "__main__": at the bottom') || (result.error ? null : `Importing tests/test_settings.py failed with ${probe.importError.type}: ${probe.importError.message}`);
  if (!probe.tests) return 'No tests were found in tests/test_settings.py: a test is a method whose name starts with test, inside the class TestResolve.';
  const failed = probe.variants.correct;
  if (failed.length) return `${failed[0]} fails even though ops/settings.py is right. Read its failure in the console: what the test expects isn't what resolve() should do.`;
  const misses = [
    ['lenient', 'Keep test_unknown_setting_in_the_file_is_refused: it guards the rule that a typo in ops.toml is an error.'],
    ['envFirst', 'Your tests would still pass if OPS_DAYS won over --days. TODO 1: write days = 30 to the file, call resolve({"days": 7}, environ={"OPS_DAYS": "45"}, path=self.config) and assert that days is 7.'],
    ['fileFirst', 'Your tests would still pass if the file won over OPS_DAYS. TODO 2: days = 30 in the file, "45" in OPS_DAYS, nothing given: assert that days is 45.'],
    ['text', 'Your tests would still pass if resolve() returned OPS_DAYS as the text "45". Compare with the number: assertEqual(settings["days"], 45) fails for "45", because "45" == 45 is False in Python.'],
    ['zero', 'Your tests would still pass if --days 0 counted as "not given". TODO 3: resolve({"days": 0}, environ={"OPS_DAYS": "45"}, path=self.config) must give 0.'],
  ];
  for (const [variant, message] of misses) {
    if (probe.variants[variant].length) continue;
    if (probe.stray?.length) return `${probe.stray[0]} isn't inside the class, so unittest never runs it. Indent the whole function four spaces, in line with the tests above it.`;
    if (probe.unnamed?.length) return `${probe.unnamed[0]} isn't run as a test: unittest only runs methods whose names start with test. Rename it test_${probe.unnamed[0]}.`;
    return message;
  }
  if (!/Ran \d+ tests?/.test(result.stderr)) return 'The tests are right. Now run them the way the Build step will: the command line above the editor, python -m unittest -v, finds every test in the tests folder.';
  return true;
};

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

const PACKAGE = {
  'ops/__init__.py': INIT_PY,
  'ops/__main__.py': MAIN_PY,
  'ops/cleaning.py': CLEANING_PY,
  'ops/report.py': REPORT_PY,
  'ops/costs.py': COSTS_PY,
  'ops/sites.py': SITES_PY,
  'tickets.csv': TICKETS_CSV,
};

// Tutorial 1's script and a later one, each with its own copy of clean_priority
const OLD_SCRIPTS = {
  'weekly_report.py': `# weekly_report.py (Tutorial 1, shortened): counts the open P1 tickets.
# Everything it needs is copied in, and the file name of the export is fixed.
import csv
from datetime import datetime

EXPORT = "tickets.csv"  # another export? Edit this line.

${PRIORITIES(true)}
${CLEANING_FUNCTIONS}


with open(EXPORT, newline="") as f:
    rows = list(csv.DictReader(f))
open_p1 = [r for r in rows if clean_priority(r["priority"]) == "P1" and not r["closed"].strip()]
print(f"Open P1 tickets in {EXPORT}: {len(open_p1)}")
`,
  'p1_alerts.py': `# p1_alerts.py: a copy of clean_priority, pasted in before "urgent" was added
${PRIORITIES(false)}


def clean_priority(text):
    """'High' -> 'P1', ' p3 ' -> 'P3', anything unknown -> None"""
    return PRIORITY_NAMES.get(text.strip().lower())
`,
};

const awsAndWeb = () => ({ aws: account().aws, web: WEB });

const scriptsScenario = () => ({ files: { ...OLD_SCRIPTS, ...PACKAGE } });
const packageScenario = () => ({ files: PACKAGE, ...awsAndWeb() });
const cliScenario = () => ({ files: { ...PACKAGE, 'ops/cli.py': CLI_SIMPLE }, ...awsAndWeb() });
const settingsScenario = () => ({ files: { ...PACKAGE, 'ops/cli.py': CLI_PY, 'ops/settings.py': SETTINGS_STARTER, 'ops.toml': 'days = 30\n' }, ...awsAndWeb() });
const finishedScenario = () => ({ files: { ...PACKAGE, 'ops/cli.py': CLI_PY, 'ops/settings.py': SETTINGS_PY }, ...awsAndWeb() });
const testsScenario = () => {
  const s = finishedScenario();
  return { ...s, files: { ...s.files, 'tests/__init__.py': '' } };
};
const lambdaScenario = () => {
  const s = finishedScenario();
  return { ...s, files: { ...s.files, 'lambda_function.py': LAMBDA_PY }, env: { SITES: [UP, ERROR, HANGS].join(',') } };
};

const GITHUB = 'https://github.com/YOUR-GITHUB-NAME/aws-study-projects.git';

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'a-tool-your-team-can-install',
  number: 8,
  title: 'A tool your team can install',
  situation: 'You\'re going on holiday, and a colleague will run your scripts while you\'re away. On Friday you try it with her. The cost report stops at once with ModuleNotFoundError: No module named \'boto3\'. The weekly report only works from your folder, and only on the export whose name is written inside it. And the P1 alert misses an urgent ticket, because its copy of clean_priority never got the fix you made in the weekly report in March. Seven scripts, and only you can run them. You turn them into one package with one command, ops, that she installs with one line, that explains itself with --help, and whose tests run on every push.',
  level: 'Advanced',
  hours: 5,
  skills: ['modules and packages', 'command-line arguments', 'configuration', 'pyproject.toml', 'virtual environments', 'dependencies', 'testing a package'],
  aws: ['AWS Lambda', 'Amazon EC2', 'AWS IAM Identity Center'],
  overview: 'You\'ll move code that was copied between scripts into a package, so every part imports the one copy. You\'ll give the package one command with a subcommand per job, using argparse: typed options, defaults, choices, a --help that writes itself and exit codes a script can act on. Settings come from the command line, environment variables and a config file, in that order, and never include a secret. Then a pyproject.toml makes the folder installable, so "pip install" gives everyone an ops command in their own virtual environment. Your tests run against the package on every push, and the same code runs on Lambda.',
  steps: [
    {
      id: 'scripts-to-tool',
      kind: 'read',
      runtime: 'python',
      title: 'Seven scripts that only run for you',
      minutes: 12,
      body: `Look at what you've built in this course: a weekly report, a cost report, site and certificate checks, an upload pipeline, ticket summaries, tests, a queue worker. Each one is a script: a file you run yourself, in its own folder, on your computer. Three things stop anyone else from using them:

- **Copies.** \`clean_team\` and \`clean_priority\` were written once, in Tutorial 1, then pasted into every script that needed them. Fix one copy, and the others keep the bug.
- **Settings inside the code.** Another export, another Region, another number of days: today that means editing the file.
- **"Works on my machine."** boto3 is installed on your computer, in your virtual environment. Your colleague has neither, and nothing tells her what to install.

General Python courses answer these with **modules**, **packages**, **command-line arguments** and **packaging**. That's this tutorial: by the end your scripts are one tool, \`ops\`, that a colleague installs with one command.

### A module is a file you import

The practice folder has \`weekly_report.py\`, Tutorial 1's script cut short, and \`p1_alerts.py\`, a later script with a pasted-in copy of \`clean_priority\`. Run the boxes on this page in order:

\`\`\`python
import weekly_report
\`\`\`

\`import\` found the file and **ran it**, from the top: the report was printed, though you only wanted its functions. That's why Tutorial 2's report ends with \`if __name__ == "__main__":\` and the call to \`main()\` under it. Python sets \`__name__\` to \`"__main__"\` only in the file you ran. In a file that was imported, it's the module's name:

\`\`\`python
weekly_report.__name__, __name__
\`\`\`

Any \`.py\` file is a **module**, and its name is the file name without \`.py\`. Its functions are reached with a dot. Here are the two copies, side by side:

\`\`\`python
import p1_alerts
weekly_report.clean_priority(" Urgent "), p1_alerts.clean_priority(" Urgent ")
\`\`\`

Same function name, two answers. In Tutorial 1, "urgent" was an unknown spelling and gave None; since then the team agreed that "urgent" means P1, and in March the weekly report learnt it. The alert script never did, so the most important tickets are the ones it misses.

### A package is a folder of modules

You met \`import\` between two files in Tutorials 6 and 7: the tests imported \`orders.py\`, and both sides of the queue imported \`messages.py\`. The two files sat side by side. Once there are a dozen, they go in a folder, and that folder is a **package**. The practice folder already has one, called \`ops\`:

\`\`\`text
ops/
├── __init__.py    marks the folder as a package; runs when ops is first imported
├── cleaning.py    clean_team, clean_priority, parse_time: the one copy
├── report.py      the weekly report
├── costs.py       Tutorial 2's forgotten volumes and snapshots
└── sites.py       Tutorial 3's check_site
\`\`\`

A dot separates the package from the module inside it:

\`\`\`python
from ops.cleaning import clean_priority
clean_priority(" Urgent "), clean_priority.__module__
\`\`\`

\`\`\`python
import ops
ops.__doc__
\`\`\`

\`__init__.py\` is what makes Python treat the folder as a regular package. It's often empty; here it only holds a description, the text in quotes on its first line. (Python 3 will also import a folder without one, as a *namespace package*, a more advanced feature for a package spread over several folders. Give each package folder its own \`__init__.py\`: you'll meet a tool that needs it in the testing step.)

### Where Python looks

\`import ops\` searches a list of folders called \`sys.path\`. Its first entry depends on how Python was started: for \`python script.py\` it's **the script's own folder**; for \`python -m name\` it's **the folder you're in**. That difference matters as soon as a file inside \`ops\` imports from \`ops\`, as you'll see in the next step.`,
      scenario: scriptsScenario,
    },
    {
      id: 'one-copy',
      kind: 'try',
      runtime: 'python',
      title: 'One copy of each function',
      minutes: 15,
      body: `\`ops/report.py\` is the weekly report, moved into the package, still carrying the three functions it was given in March. \`ops/cleaning.py\` (second editor) holds the one copy, with the fix. Delete the copies from the report and import them instead.

The line above the editor is a **command line**: **Run** runs it, the way your terminal would. \`python -m ops.report\` runs \`ops/report.py\` as a module of the package (\`-m\` and dots, no \`.py\`), from the project folder, so \`import ops\` works inside it. You can edit the line. Try \`python ops/report.py\` too, once your import is in: Python puts the \`ops\` folder itself first on its search path, finds no \`ops\` in there, and stops with \`ModuleNotFoundError\`. On your own computer it behaves the same.

Run it once before you change anything, and count the open P1 tickets.

Two ways to write the import:

| | |
|---|---|
| \`from ops.cleaning import clean_team, clean_priority, parse_time\` | the **absolute** import: the full name, from the top of the package. Works from anywhere |
| \`from .cleaning import clean_team, clean_priority, parse_time\` | the **relative** import: the dot means "this package". Only works in a module that's part of a package |

Both are fine. Python's style guide, PEP 8, recommends absolute imports, which is what this tutorial uses.`,
      task: 'Delete the copied dictionary, `FORMATS` and the three copied functions from `ops/report.py`, and import `clean_team`, `clean_priority` and `parse_time` from `ops/cleaning.py`. The report must still work, and now count HD-1204 (" Urgent") as an open P1 ticket.',
      hint: 'Delete everything from `PRIORITY_NAMES = {` down to the end of `parse_time`, and the `from datetime import datetime` line, which only the copies used. Under `import csv`, add: `from ops.cleaning import clean_priority, clean_team, parse_time`.',
      solution: REPORT_PY,
      files: [
        { path: 'ops/report.py', starter: REPORT_STARTER, command: 'python -m ops.report' },
        { path: 'ops/cleaning.py', starter: CLEANING_PY },
      ],
      scenario: packageScenario,
      probe: ONE_COPY_PROBE,
      check: checkOneCopy,
      success: 'Three open P1 tickets now, HD-1204 among them, and the next fix to `clean_priority` reaches every part of `ops` at once. The rest of this tutorial gives the package a front door.',
    },
    {
      id: 'arguments',
      kind: 'read',
      runtime: 'python',
      title: 'Arguments instead of edits',
      minutes: 15,
      body: `\`EXPORT = "tickets.csv"\` at the top of a script is a setting that only a programmer can change. Every command-line tool you use takes its settings from the line you type instead: \`aws ec2 describe-volumes --region us-east-2\`. The words after the program's name are its **arguments**, and Python hands them to your code as a list, \`sys.argv\`. The first item is the program itself:

\`\`\`text
$ python -m ops bill --days 30
sys.argv == ["/home/you/aws-study-projects/python/ops-tool/ops/__main__.py", "bill", "--days", "30"]
\`\`\`

Every item is **text**, even \`"30"\`. You could pick that list apart yourself. The standard library's \`argparse\` does it better: you describe the arguments, and it reads them, converts them, checks them, and writes the help and the error messages. Run the boxes in order:

\`\`\`python
import argparse

parser = argparse.ArgumentParser(prog="ops", description="The team's AWS chores, in one command.")
parser.add_argument("--days", type=int, default=90, help="snapshots older than this are forgotten")
parser.add_argument("--region", default="us-east-1", help="the Region to look in")
parser.add_argument("--format", choices=["table", "csv"], default="table")
parser.parse_args(["--days", "30"])
\`\`\`

\`parse_args\` takes a list like \`sys.argv\` without its first item (with no list, it reads \`sys.argv\` itself). It returns a **namespace**: the values, each reached with a dot.

| You wrote | What it does |
|---|---|
| \`"--days"\` | an **option**: a name with two dashes, optional, in any order. It becomes \`args.days\` (a dash in the name becomes \`_\`) |
| \`type=int\` | converts the text. \`"30"\` becomes \`30\`, and \`"thirty"\` is refused |
| \`default=90\` | the value when the option isn't given |
| \`choices=[...]\` | the only values accepted |
| \`help="..."\` | its line in the help |

\`\`\`python
args = parser.parse_args(["--region", "eu-west-1"])
args.days, args.region, args.format
\`\`\`

### Help that writes itself

\`\`\`python
parser.parse_args(["--help"])
\`\`\`

That's \`--help\` (or \`-h\`), and you wrote none of it. It prints to **standard output**, then stops the program.

### Mistakes stop at the door

\`\`\`python
parser.parse_args(["--days", "thirty"])
\`\`\`

\`\`\`python
parser.parse_args(["--format", "pdf"])
\`\`\`

argparse printed a short usage line and the reason to **standard error** (red here), and stopped before your code ran: no traceback, nothing half-done. That's what people expect from a command-line tool.

### Exit codes

When a program ends, it hands the shell a whole number, its **exit code** (also called exit status). \`0\` means success; anything else means something went wrong. Scripts, schedulers like cron and CI systems like GitHub Actions read it to decide what happens next. The Python documentation notes the Unix habit: \`2\` for a mistake on the command line (what argparse uses), \`1\` for every other kind of error. \`sys.exit(n)\` ends a program with code \`n\`; it does that by raising \`SystemExit\`, which you can catch to see the code:

\`\`\`python
for words in (["--help"], ["--days", "thirty"]):
    try:
        parser.parse_args(words)
    except SystemExit as e:
        print("exit code:", e.code)
\`\`\`

On your computer, \`echo $?\` right after a command prints its exit code. The practice command lines in the next steps show it in grey when it isn't 0.

### Two channels: output and messages

A program has two output channels: **standard output** (what \`print\` writes) and **standard error** (\`print(..., file=sys.stderr)\`). Results go to the first, messages for the person to the second. That way \`ops bill > forgotten.txt\` saves the results to a file, and an error still appears on the screen instead of hiding in the file.`,
      scenario: packageScenario,
    },
    {
      id: 'subcommands',
      kind: 'read',
      runtime: 'python',
      title: 'One command, one subcommand per job',
      minutes: 10,
      body: `\`ops\` will do several jobs. Instead of a separate tool for each, it takes a **subcommand** first, the way \`git\` does (\`git commit\`, \`git push\`) and the AWS CLI (\`aws s3 ls\`): \`ops report\`, \`ops bill\`, \`ops check-sites\`. Each has its own options and its own help.

\`\`\`python
import argparse

def run_bill(args):
    print(f"looking in {args.region}, for snapshots older than {args.days} days")
    return 0

parser = argparse.ArgumentParser(prog="ops")
commands = parser.add_subparsers(dest="command", required=True, metavar="COMMAND")
bill = commands.add_parser("bill", help="what looks forgotten in one Region")
bill.add_argument("--region", default="us-east-1")
bill.add_argument("--days", type=int, default=90)
bill.set_defaults(func=run_bill)

args = parser.parse_args(["bill", "--days", "30"])
args.command, args.func(args)
\`\`\`

- \`add_subparsers\` makes room for subcommands. \`required=True\` makes plain \`ops\` a usage error, and \`dest="command"\` keeps the subcommand's name in \`args.command\`. \`metavar="COMMAND"\` is the word the help shows for it.
- \`add_parser("bill")\` returns a parser of its own: its options only exist after \`bill\`.
- \`set_defaults(func=run_bill)\` stores a **function** in the namespace, as a value like any other. After parsing, \`args.func(args)\` runs the right job without a single \`if\`. The argparse documentation itself recommends this pattern.

\`\`\`python
parser.parse_args([])
\`\`\`

\`\`\`python
parser.parse_args(["bill", "--help"])
\`\`\`

### main(argv=None)

The whole command goes in one function, \`main\`, that **returns the exit code**:

\`\`\`ops/cli.py
def main(argv=None):
    args = build_parser().parse_args(argv)
    return args.func(args)
\`\`\`

With \`argv=None\`, \`parse_args\` reads the real command line. A test passes its own list instead: \`main(["bill", "--days", "thirty"])\`, no terminal needed. And who turns the returned number into the program's exit code? The two small files that start \`ops\`: \`ops/__main__.py\`, which \`python -m ops\` runs, and, later, the \`ops\` command that \`pip\` writes. Both end with \`sys.exit(main())\`:

\`\`\`python
print(open("ops/__main__.py").read())
\`\`\`

### Quiet by default, chatty on request

Tutorial 6 gave the pipeline log lines with a level. A command-line tool uses the same \`logging\` module, wired to a \`-v\`/\`--verbose\` option: normally only warnings, with \`-v\` the INFO lines too. In a program you run yourself, unlike in Lambda, nothing has set logging up yet, so \`logging.basicConfig\` is the right tool here, and its lines go to **standard error**:

\`\`\`ops/cli.py
parser.add_argument("-v", "--verbose", action="store_true", help="say what it's doing")
...
logging.basicConfig(level=logging.INFO if args.verbose else logging.WARNING,
                    format="%(levelname)s %(name)s: %(message)s")
\`\`\`

\`action="store_true"\` makes an option that takes no value: \`args.verbose\` is \`True\` when it's there. The modules of \`ops\` each ask for \`logging.getLogger(__name__)\`, so every line says where it came from: \`INFO ops.costs: us-east-1: 2 forgotten (snapshots older than 90 days)\`.

> Other libraries do the same job as argparse with less code: **Click** and **Typer** are the best known. They're installed separately; argparse comes with Python, so \`ops\` needs nothing extra for its command line.`,
      scenario: packageScenario,
    },
    {
      id: 'ops-cli',
      kind: 'try',
      runtime: 'python',
      title: 'ops bill and ops check-sites',
      minutes: 30,
      body: `\`ops/cli.py\` has the \`report\` subcommand finished (with a \`--sort\` option that uses \`choices\`), the functions behind \`bill\` and \`check-sites\`, and \`main()\`. What's missing is the two subcommands' arguments, and the exit code of \`check-sites\`.

\`ops bill\` looks for forgotten things in **one** Region: Tutorial 2's unattached volumes, and snapshots older than \`--days\`. \`ops check-sites\` takes **one or more addresses**, so they're a **positional argument**: a name without dashes, given by position, not by name. \`nargs="+"\` collects one or more of them into a list:

\`\`\`ops/cli.py
check.add_argument("urls", nargs="+", metavar="URL", help="one or more addresses to check")
\`\`\`

The command line above the editor runs the package. Try different lines as you go: \`python -m ops --help\`, \`python -m ops bill --help\`, \`python -m ops bill --days 30 --region us-east-2\`, \`python -m ops check-sites https://www.example.com https://api.example.com\`, \`python -m ops -v bill\`, and the mistakes: \`python -m ops bill --days thirty\`, \`python -m ops check-sites\`.

The practice account is Tutorial 2's. The practice internet has five sites: \`www.example.com\` and \`shop.example.com\` are up (the shop takes 1.2 seconds to answer), \`api.example.com\` answers 503, \`status.example.com\` never answers, and \`old-promo.example.com\` doesn't exist.`,
      task: 'Finish the three TODOs in `ops/cli.py`: a `bill` subcommand with `--region` (default `us-east-1`) and `--days` (a whole number, default 90); a `check-sites` subcommand that takes one or more addresses and a `--timeout` in seconds (decimals allowed, default 10); and an exit code of 1 from `check-sites` when any site is down.',
      hint: 'TODO 1: `bill = commands.add_parser("bill", help="...")`, `bill.add_argument("--region", default="us-east-1")`, `bill.add_argument("--days", type=int, default=90)`, `bill.set_defaults(func=run_bill)`. TODO 2: `check = commands.add_parser("check-sites", help="...")`, `check.add_argument("urls", nargs="+")`, `check.add_argument("--timeout", type=float, default=10.0)`, `check.set_defaults(func=run_check_sites)`. TODO 3: `return 1 if down else 0`.',
      solution: CLI_SIMPLE,
      files: [
        { path: 'ops/cli.py', starter: CLI_STARTER, command: 'python -m ops bill --days 30' },
        { path: 'ops/costs.py', starter: COSTS_PY },
      ],
      scenario: packageScenario,
      probe: opsProbe(CLI_CASES),
      check: checkCli,
      success: 'Thirteen command lines tried, from `ops --help` to `ops check-sites` with nothing after it, and each answered the way people expect a tool to: the job done, a usage error (exit code 2) before anything ran, or exit code 1 when a site is down. Nobody has to open the file to change the Region or the days any more.',
    },
    {
      id: 'settings',
      kind: 'read',
      runtime: 'python',
      title: 'Settings from flags, the environment and a file',
      minutes: 15,
      body: `\`--region\` on every run gets old when your team always works in \`eu-west-1\`. Tools solve that with three places for a setting, read in a fixed order, the most specific first:

1. **The command line**: \`ops bill --days 7\`, for this run only.
2. **An environment variable**: \`OPS_DAYS=30\`, for everything run from this terminal, or set by a scheduler or a Lambda function's configuration.
3. **A config file**: \`ops.toml\`, for the usual values, kept with the project.
4. **The default** in the code, when none of the three says anything.

The AWS CLI works the same way: its guide puts command line options first, then environment variables, and the \`~/.aws/config\` file after them. \`--region\` beats a Region in an environment variable, which beats the one in the file.

### Environment variables

An **environment variable** is a named piece of text that a program inherits from whatever started it: your terminal, cron, Lambda. You set one for a single command by writing it in front: \`OPS_DAYS=30 ops bill\`. Python reads them through \`os.environ\`, a dictionary of text:

\`\`\`python
import os
os.environ["OPS_DAYS"] = "30"
print(os.environ.get("OPS_DAYS"), os.environ.get("OPS_REGION"))
del os.environ["OPS_DAYS"]
\`\`\`

Always text: \`int(os.environ["OPS_DAYS"])\` makes it a number. \`.get\` returns \`None\` for a variable that isn't set. The last line removes it again, so it doesn't stay in the practice terminal.

### A config file in TOML

**TOML** is a small file format made for settings: \`name = value\` lines, with text in quotes. Python 3.11 and later read it with the standard library's \`tomllib\`, which wants the file opened in binary mode, \`"rb"\`. The practice folder has an \`ops.toml\`:

\`\`\`python
import tomllib

print(open("ops.toml").read())
with open("ops.toml", "rb") as f:
    tomllib.load(f)
\`\`\`

\`days\` came back as the number 30: TOML knows numbers from text. It also has lists and tables, as you'll see in \`pyproject.toml\`.

### Why argparse's defaults have to go

There's a trap in the last step's parser. \`default=90\` means \`args.days\` is \`90\` whether the person typed \`--days 90\` or nothing at all, so the code can't tell whether to look at \`OPS_DAYS\` next. So for these settings, the parser gets **no default**, \`None\` means "not given", and the defaults move to one place, \`ops/settings.py\`, which decides. Look at the difference in the help, and at \`vars(args)\`, the namespace as a dictionary:

\`\`\`python
from ops.cli import build_parser
args = build_parser().parse_args(["bill"])
vars(args)
\`\`\`

\`days\` and \`region\` are \`None\` now. And careful: \`--days 0\` ("every snapshot") is a value too, and \`if 0:\` is false. Only \`is None\` means "not given".

### What never goes in the config

A file like this is easily copied, shared and pushed to GitHub (the Build step keeps yours out of Git, but a colleague's may not be). **No access keys, passwords or tokens in it, ever**, and none in the code either. Credentials are boto3's business: it finds them by itself, in a fixed order, from your \`aws configure sso\` sign-in, a profile named in \`AWS_PROFILE\`, or a Lambda function's role. Your tool chooses *which* profile at most, never the keys. A setting the tool doesn't know is an error, not something to skip silently: that catches a typo like \`day = 30\`, and a key pasted into the wrong file.`,
      scenario: settingsScenario,
    },
    {
      id: 'resolve',
      kind: 'try',
      runtime: 'python',
      title: 'Settings in the right order',
      minutes: 25,
      body: `\`ops/cli.py\` now passes everything argparse read to \`resolve()\` in \`ops/settings.py\`, and the jobs use what \`resolve()\` returns. Its options have no defaults any more: an option that wasn't typed arrives as \`None\`. Write \`resolve()\`.

The practice folder has an \`ops.toml\` that says \`days = 30\`. Try the command line above the editor with the variations: \`python -m ops bill\` (the file's 30), \`OPS_DAYS=200 python -m ops bill\` (the environment wins: a word like \`NAME=value\` in front sets an environment variable for that one command), \`OPS_DAYS=200 python -m ops bill --days 5\` (the command line wins), and \`OPS_DAYS=200 python -m ops bill --days 0\`.

The check calls \`resolve()\` with many combinations, and its own config files, whatever the practice folder holds.`,
      task: 'Finish `ops/settings.py`: `read_config()` raises `ValueError` (naming the key) for any setting in the file it doesn\'t know, and `resolve()` gives each setting the first value it finds: the command line (unless `None`), then the environment variable (converted to the default\'s type), then the config file, then the default.',
      hint: 'TODO 1: `for name in config:` / `if name not in DEFAULTS:` / `raise ValueError(f"unknown setting {name!r} in {path}")`. TODO 2: `settings = {}`, then `for name, default in DEFAULTS.items():` with `if given.get(name) is not None: settings[name] = given[name]`, `elif environ.get(ENVIRONMENT[name]): settings[name] = type(default)(environ[ENVIRONMENT[name]])`, `elif name in config: settings[name] = type(default)(config[name])`, `else: settings[name] = default`. Return `settings`.',
      solution: SETTINGS_PY,
      files: [
        { path: 'ops/settings.py', starter: SETTINGS_STARTER, command: 'OPS_DAYS=200 python -m ops bill --days 5' },
        { path: 'ops/cli.py', starter: CLI_PY },
      ],
      scenario: settingsScenario,
      probe: SETTINGS_PROBE,
      check: checkSettings,
      success: 'The command line beats the environment, which beats the file, which beats the default, for every setting and every type, and 0 still counts. A typo in the file, or a key pasted into it, now stops the tool with a message instead of being skipped in silence.',
    },
    {
      id: 'pyproject',
      kind: 'read',
      runtime: 'python',
      title: 'pyproject.toml: what makes a folder installable',
      minutes: 15,
      body: `\`ops\` works, as long as you run it from its folder with \`python -m ops\`, on a computer that happens to have boto3. To make it a tool, the folder needs one more file: **\`pyproject.toml\`**. It tells **pip**, Python's installer, what the project is called, what it needs, and which commands to create. Then \`pip install .\` (the dot is "this folder") does three things: it installs the package where Python can always find it, installs what it depends on, and writes an \`ops\` command.

Here is the whole file for \`ops\`. It's TOML, like \`ops.toml\`: \`[name]\` starts a **table**, a group of settings.

\`\`\`toml
[build-system]
requires = ["setuptools >= 77.0.3"]
build-backend = "setuptools.build_meta"

[project]
name = "ops-tool"
version = "1.0.0"
description = "The team's AWS chores, in one command."
requires-python = ">= 3.11"
dependencies = ["boto3"]

[project.optional-dependencies]
dev = ["pytest"]

[project.scripts]
ops = "ops.cli:main"

[tool.setuptools]
packages = ["ops"]
\`\`\`

| Table or key | What it says |
|---|---|
| \`[build-system]\` | which tool turns the folder into an installable package (a **build backend**). There are several; this is **setuptools**, with the lines its documentation gives |
| \`name\`, \`version\` | the project's name for pip (\`pip show ops-tool\`), and its version. Raise the version with every release |
| \`requires-python\` | the oldest Python it runs on. pip refuses to install it on anything older |
| \`dependencies\` | what pip must install with it: packages that don't come with Python. Here only boto3 |
| \`[project.optional-dependencies]\` | **extras**: groups of packages you can ask for by name. \`dev\` holds pytest, which only people working *on* ops need: \`pip install ".[dev]"\` |
| \`[project.scripts]\` | the commands to create. \`ops = "ops.cli:main"\` makes a command called \`ops\` that runs \`main\` from \`ops/cli.py\` |
| \`[tool.setuptools]\` | settings for setuptools itself: \`packages = ["ops"]\` names the package to install, so nothing else in the folder (tests, scripts) is packed by mistake |

### What the ops command really is

\`ops = "ops.cli:main"\` is an **entry point**: the module to import, a colon, then the function. When pip installs the project, it writes a tiny program called \`ops\` into the environment's \`bin\` folder, which does the equivalent of:

\`\`\`py
import sys
from ops.cli import main
sys.exit(main())
\`\`\`

\`main\` is called with **no arguments** (so it reads the real command line), and what it returns becomes the exit code. That's why \`main(argv=None)\` returns 0 or 1.

### Reading it from Python

\`tomllib\` reads this file as easily as \`ops.toml\`:

\`\`\`python
import tomllib

project = tomllib.loads('''
[project]
name = "ops-tool"
dependencies = ["boto3"]

[project.scripts]
ops = "ops.cli:main"
''')["project"]
project["scripts"], project["dependencies"]
\`\`\`

\`[project.scripts]\` became a dictionary inside \`project\`. The check of the next step reads your file the same way.

> You'll see \`setup.py\` and \`setup.cfg\` in older projects, and \`requirements.txt\` files. setuptools still reads the first two, but the Python Packaging User Guide recommends the \`[project]\` table in \`pyproject.toml\` for new projects.`,
      scenario: finishedScenario,
    },
    {
      id: 'make-it-a-command',
      kind: 'try',
      runtime: 'python',
      title: 'Make ops a command',
      minutes: 15,
      body: `Write the rest of \`pyproject.toml\` for \`ops\`. The command line above the editor runs \`ops --help\` as if \`pip install -e .\` had just run in this folder: until \`[project.scripts]\` has an \`ops\` line pointing at a real function, the practice terminal says \`command not found\`, as yours would.

Things to know:

- \`requires-python\` is a version with \`>=\`, in quotes. \`ops/settings.py\` imports \`tomllib\`, which came with **Python 3.11**.
- A **dependency** is something \`ops\` imports that doesn't come with Python. Read the imports at the top of each file in \`ops/\` if you're not sure.
- A list is written \`["a", "b"]\`.`,
      task: 'Finish `pyproject.toml`: `requires-python` for Python 3.11 and later, boto3 in `dependencies`, an extra called `dev` with pytest, and a `[project.scripts]` table that makes an `ops` command running `main()` from `ops/cli.py`. Then run `ops --help`.',
      hint: 'Under `description`: `requires-python = ">= 3.11"` and `dependencies = ["boto3"]`. Then a new table `[project.optional-dependencies]` with `dev = ["pytest"]`, and `[project.scripts]` with `ops = "ops.cli:main"`.',
      solution: PYPROJECT,
      files: [
        { path: 'pyproject.toml', starter: PYPROJECT_STARTER, command: 'ops --help' },
        { path: 'ops/cli.py', starter: CLI_PY },
      ],
      scenario: finishedScenario,
      probe: PYPROJECT_PROBE,
      check: checkPyproject,
      success: 'That\'s an installable project. Try `ops bill --region us-east-2` and `ops check-sites https://www.example.com` on the command line: the same package, now under its own name. In the Build step, `pip install` does for real what this practice terminal pretended.',
    },
    {
      id: 'environments',
      kind: 'read',
      title: 'A virtual environment for every project',
      minutes: 12,
      body: `You've used virtual environments since Tutorial 1's Build step. Now that \`ops\` is something to install, it's worth knowing exactly what they are, because that's where the tool will live.

A **virtual environment** is a folder (by convention \`.venv\`, in the project folder) with its own Python and its own installed packages. pip, run from inside it, installs there and nowhere else. Projects stop fighting over versions, and deleting the folder removes everything installed in it. The Python documentation lists the rules for it: it's **disposable** (delete it and make it again whenever you like), it's **not copied or moved**, and it's **not checked into Git**: \`.venv/\` belongs in \`.gitignore\`.

### Make it, use it

\`\`\`sh
python3 -m venv .venv
source .venv/bin/activate
\`\`\`

**Activating** puts the environment's \`bin\` folder first in the list of places your shell looks for programs, so \`python\`, \`pip\` and, after the install, \`ops\` are the environment's own. Your prompt shows \`(.venv)\` while it's active, and \`deactivate\` switches it off. The command depends on where you are:

| Where | Activate with |
|---|---|
| macOS, Linux, Windows Subsystem for Linux (bash or zsh) | \`source .venv/bin/activate\` |
| Windows, Command Prompt | \`.venv\\Scripts\\activate.bat\` |
| Windows, PowerShell | \`.venv\\Scripts\\Activate.ps1\` |

This course uses the Windows Subsystem for Linux on Windows (see *Start here*), so the first line is yours there too.

You don't even have to activate: \`.venv/bin/ops\` runs the tool from any folder, with the right Python, because pip writes the environment's Python into the first line of the script. That's the line to put in a cron job, as Tutorial 1 did with \`.venv/bin/python\`.

**Closed the terminal?** A new one starts without the environment. Go back to the project folder and activate it again: \`cd ~/aws-study-projects/python/ops-tool\`, then \`source .venv/bin/activate\`.

### Install your own project

\`\`\`sh
pip install -e ".[dev]"
\`\`\`

- \`.\` is the project in this folder, \`[dev]\` asks for the \`dev\` extra too. pip's user guide says to put quotes around a target with extras: without them, your shell may try to read the square brackets itself.
- \`-e\` is an **editable install**: instead of copying your files into the environment, pip points Python at your folder. Change \`ops/cli.py\`, run \`ops\` again, and the change is there. Only changes to \`pyproject.toml\` itself (a new command, a new dependency) need the install run again.
- Without \`-e\`, \`pip install .\` makes a real copy, the way a colleague's computer gets it. That's what CI should test, because it's what people get.

### Never sudo pip

On Linux, \`sudo pip install ...\` installs into the Python that the operating system itself uses, as the administrator. That Python and its packages belong to the system's own package manager (\`apt\` on Ubuntu), and when pip upgrades or removes a package that \`apt\` installed, \`apt\` is left with a wrong idea of what's there, and the system tools that depend on it can break. That's why a Python installation can now be marked as **externally managed**, a standard the Python Packaging User Guide describes: pip then refuses to install into it outside a virtual environment, with an error called \`externally-managed-environment\`. The rule is simple: \`sudo\` never, a virtual environment always. If pip says \`externally-managed-environment\`, or complains about permissions, you've forgotten to activate one.

### For colleagues who only want to use it

Your colleague doesn't need your folder. pip can install straight from your GitHub repository, from the subfolder the project is in:

\`\`\`sh
pip install "ops-tool @ git+${GITHUB}#subdirectory=python/ops-tool"
\`\`\`

She does that in a virtual environment of her own. Or she uses **pipx**, a tool the Python Packaging User Guide suggests for installing command-line applications: it is a wrapper around pip and venv that installs each application in a virtual environment of its own.`,
    },
    {
      id: 'dependencies',
      kind: 'read',
      title: 'Pins, locks and the tools around pip',
      minutes: 8,
      body: `\`dependencies = ["boto3"]\` says *what* \`ops\` needs, not *which version*. pip installs the newest one it can find. That's the right way to write a package's dependencies: it lets one environment hold \`ops\` and other packages that also need boto3. Add a lower limit (\`>=\` and a version) when you rely on something added in that version, and an upper limit only for a version you know breaks.

An **application** you deploy is different: you want the same versions everywhere, today and in six months. That's **pinning**: \`==\` and an exact version, for boto3 *and* everything boto3 itself installs.

- \`pip freeze\` prints every package in the environment with its exact version. Saved as \`requirements.txt\`, \`pip install -r requirements.txt\` builds the same environment again. pip's documentation adds that hashes (\`--hash=sha256:...\`) also protect against a download that changed without its version changing.
- A **constraints file** (\`pip install -c constraints.txt .\`) has the same lines, but only limits *which version* is chosen if something needs that package. It never installs anything by itself. Teams use one to keep many projects on the same versions.
- A **lock file** records every version *and* the exact files to download, with their hashes, in a standard format, \`pylock.toml\`. pip can write one with \`pip lock\` since pip 25.1; at the time of writing (November 2026), pip still marks the command as experimental.

A Lambda deployment package is the place where pinning matters most: what's in the zip is exactly what runs.

### The tools around pip

You'll meet these in other projects. uv and Poetry read the same \`[project]\` table; pipx installs through pip:

- **uv**: a fast package and project manager that creates virtual environments, installs packages, locks dependencies and installs Python versions itself.
- **Poetry**: a tool for dependencies, virtual environments and packaging, with its own dependency resolver; since version 2.0 it reads the \`[project]\` table too.
- **pipx**: installs command-line applications, each in its own environment (last step).

pip and venv come with Python, and they're all this course needs.

### And PyPI?

**PyPI**, the Python Package Index, is the public site \`pip install boto3\` downloads from. Anyone can publish there: the Python Packaging User Guide walks through building a package with the \`build\` tool and uploading it, first to a separate test index (TestPyPI). \`ops\` doesn't belong there: it's your team's tool, and installing from your Git repository, as in the last step, keeps it among the people it's for.`,
    },
    {
      id: 'test-settings',
      kind: 'try',
      runtime: 'python',
      title: 'Tests for the package',
      minutes: 25,
      body: `Tutorial 6's tests sat next to the code they tested. In a package, they get their own folder, \`tests/\`, beside \`ops/\`, and import the package the way any user would: \`from ops.settings import resolve\`. That's another reason to test the *installed* package in CI: if \`pyproject.toml\` forgets something, the tests notice. (The Build step shows the one pytest option that makes sure of it.)

\`tests/\` has an \`__init__.py\` of its own, and here it matters: \`unittest\` only discovers tests in folders that are regular packages. (pytest doesn't need it, but it does no harm.)

\`tests/test_settings.py\` has two finished tests. \`setUp\` runs before each test: it makes a temporary folder with \`tempfile\` for the test's own config file, and \`addCleanup\` deletes it afterwards, so no test depends on whatever \`ops.toml\` happens to lie around. Every test passes \`environ={...}\`, so your real environment can't change the result either.

The command line above the editor runs \`python -m unittest -v\`: **discovery** finds every \`test*.py\` in the tests package, and \`-v\` names each test. The check runs your tests against \`ops/settings.py\` as it should be, and against versions with one rule broken each, as Tutorial 6 did.`,
      task: 'Write the three tests in `tests/test_settings.py`: the command line beats the environment and the file; the environment beats the file and arrives as a number; and `--days 0` counts as given. They must pass on the right code and fail on each broken version.',
      hint: 'TODO 1: `self.write_config("days = 30\\n")`, then `settings = resolve({"days": 7}, environ={"OPS_DAYS": "45"}, path=self.config)` and `self.assertEqual(settings["days"], 7)`. TODO 2: the same without `"days"` in the first dictionary, and `self.assertEqual(settings["days"], 45)`. TODO 3: `resolve({"days": 0}, environ={"OPS_DAYS": "45"}, path=self.config)` gives 0. Each test is a `def test_...(self):` inside the class.',
      solution: TEST_SETTINGS_PY,
      files: [
        { path: 'tests/test_settings.py', starter: TEST_STARTER, command: 'python -m unittest -v' },
        { path: 'ops/settings.py', starter: SETTINGS_PY },
      ],
      scenario: testsScenario,
      probe: VARIANT_PROBE,
      check: checkTests,
      success: 'Five tests, and each rule of `resolve()` would fail one of them if it broke. This step was checked like Tutorial 6\'s: your tests ran against versions of `ops/settings.py` with one rule broken each, and they caught every one. The Build step adds tests for the command line itself, with `main([...])`.',
    },
    {
      id: 'on-lambda',
      kind: 'read',
      runtime: 'python',
      title: 'The same package on Lambda',
      minutes: 10,
      body: `Tutorial 3's site checker ran on Lambda every hour, with its own copy of \`check_site\`. Now there's one copy, in \`ops/sites.py\`, and the function imports it like any other code:

\`\`\`python
print(open("lambda_function.py").read())
\`\`\`

\`\`\`python
import lambda_function, practice
lambda_function.lambda_handler({}, practice.context("site-checks"))
\`\`\`

The practice function checks three sites from its \`SITES\` environment variable: one up, one answering 503, one that never answers.

### What goes in the zip

Lambda unpacks a .zip deployment package into one folder and imports from there, so the handler's file **and every package it imports must be at the top of the zip**: \`lambda_function.py\` next to the \`ops/\` folder, not inside a project folder. Lambda's guide shows how, with \`pip install --target\`: pip installs packages into a plain folder instead of an environment, and the guide adds that packages you created yourself go into that folder too. pip can install \`ops\` itself there, with its dependencies, straight from \`pyproject.toml\`:

\`\`\`sh
pip install --target package --no-compile .
cp lambda_function.py package/
cd package && zip -r ../function.zip . && cd ..
\`\`\`

That copies boto3 into the zip as well. The Python runtimes already include boto3, and AWS's advice is to include it anyway: the runtime's copy is updated by AWS when it chooses, and packaging all your dependencies, boto3 among them, keeps the versions under your control. It adds a few megabytes; the limits are 50 MB for a zip uploaded directly (bigger ones go through Amazon S3) and 250 MB unzipped. \`--no-compile\` keeps \`__pycache__\` folders out of it, as Lambda's guide recommends: bytecode compiled on your computer may not suit Lambda's.

### Or a layer

A **Lambda layer** is a separate .zip of code that several functions share. Lambda adds its \`python\` folder to the import path. \`ops\` in a layer would give every team function the same helpers without each zip carrying them. A function can use up to 5 layers, and its own zip still wins over a layer when both have the same package.

### Settings on Lambda

There's no command line on Lambda, so \`resolve()\`'s first source is empty there. Environment variables are the function's configuration (\`OPS_REGION\`, \`SITES\`), and credentials come from the function's role, as always. That's the same order of precedence, minus one.`,
      scenario: lambdaScenario,
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'Exam tips: AWS Certified Developer – Associate',
      minutes: 6,
      body: `The exam guide's Deployment domain asks you to "manage the dependencies of the code module (for example, environment variables, configuration files, container images) within the package", to "organize files and a directory structure for application deployment", and to "describe Lambda deployment packaging options". What to know:

- **Two kinds of deployment package**: a **.zip file archive** or a **container image**. You can't switch an existing function from one to the other: you create a new function.
- **Where things go in a .zip**: the handler's file and every dependency at the **root** of the zip. If the handler file isn't at the root, Lambda can't run your code. \`--handler lambda_function.lambda_handler\` is *file name without .py*, a dot, *function name*.
- **Sizes**: a .zip uploaded directly through the API, SDKs or console: up to **50 MB**; larger ones through Amazon S3. Unzipped, the function and all its layers: up to **250 MB**. A container image: up to **10 GB**.
- **Layers**: shared code or libraries in a separate .zip, up to **5** per function. For Python, Lambda adds the layer's \`python\` folder to the import path. The function's own package wins over a layer, and both win over the libraries included in the runtime.
- **The SDK in the runtime**: the Python runtimes include boto3, but AWS recommends packaging all your dependencies, boto3 included, so an update to the runtime can't change your versions.
- **Environment variables** configure a function without changing its code: up to **4 KB** for all of them together.
- **Credentials**: never in code or config files. On Lambda they come from the execution role. The SDK looks through a fixed list of places and stops at the first credentials it finds: parameters in the code, then environment variables, then shared files and profiles, and on AWS the role of the container or the EC2 instance.
- **Settings per environment** (development, test, production) can live in environment variables, or in **AWS AppConfig**, which the exam guide names as an example.

For full exam practice: the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'You `import weekly_report` to use one of its functions, and the whole report runs and prints. Why?', options: ['Its main code isn\'t inside `if __name__ == "__main__":`, and importing a module runs it from the top', 'import shows what a module does by running each of its functions once, so you can see them', 'The module has no `__init__.py`, so Python treats it as a script and runs all of it', 'A file that was written as a script can\'t be imported, so Python runs it as one instead'], answer: 0, explain: 'Importing runs the file. Code under `if __name__ == "__main__":` only runs in the file you started, so its functions can be imported without side effects.' },
        { q: 'A file inside the package, `ops/report.py`, starts with `from ops.cleaning import clean_team`. Which command runs it from the project folder?', options: ['`python ops/report.py`', '`python -m ops/report.py`', '`python -m ops.report`', '`python report.py`'], answer: 2, explain: 'With -m Python puts the folder you are in first on sys.path, so the ops package is found. `python ops/report.py` puts the ops folder itself first, where there is no ops.' },
        { q: 'What does `parser.add_argument("--days", type=int, default=90)` do when someone runs `ops bill --days thirty`?', options: ['args.days falls back to the default, 90, and the program carries on without a word', 'args.days becomes the text "thirty", and the error comes later, where it is used', 'int("thirty") raises a ValueError, and the program stops with a traceback', 'argparse prints a usage line and the reason on standard error, and exits with code 2'], answer: 3, explain: 'argparse checks the value before your code runs, and ends with exit code 2: the usual code for a mistake on the command line.' },
        { q: '`ops check-sites` finds one site down. Why should it exit with 1 rather than 0?', options: ['Python requires a non-zero exit code whenever a program prints a warning or the word DOWN', 'Scripts, cron and CI read the exit code: 0 means success, so a site that is down would pass as fine', 'Exit code 1 makes the terminal show the program\'s output in red, so the site that is down stands out', 'Exit code 0 is only allowed for a program that printed nothing on standard output'], answer: 1, explain: 'The exit code is how a program tells other programs whether it succeeded. Results go to standard output, messages to standard error, and the verdict is the exit code.' },
        { q: '`--days` is 7 on the command line, `OPS_DAYS` is "45", and `ops.toml` says 30. Which value should the tool use?', options: ['7', '45', '30', 'The default, 90'], answer: 0, explain: 'The most specific place wins: the command line, then the environment, then the file, then the default.' },
        { q: 'Which line in pyproject.toml makes `pip install .` create an `ops` command that runs `main()` in `ops/cli.py`?', options: ['`ops = "ops/cli.py:main"` under `[project.scripts]`', '`ops = "ops.cli:main"` under `[project.scripts]`', '`scripts = ["ops"]` under `[project]`', '`ops = "ops.cli.main()"` under `[tool.setuptools]`'], answer: 1, explain: 'An entry point is the module (dots, no .py), a colon, and the function. pip calls it with no arguments and passes what it returns to sys.exit().' },
        { q: 'pytest is only needed to work on ops, not to use it. Where does it go?', options: ['In `dependencies`, so everyone who installs ops gets the test runner too', 'Nowhere: pytest comes with Python, like unittest, so there is nothing to add', 'In `requires-python`, next to the Python version that ops needs', 'In an extra: `dev = ["pytest"]` under `[project.optional-dependencies]`'], answer: 3, explain: 'dependencies is what every user gets. An extra is installed only when someone asks for it by name: `pip install -e ".[dev]"`.' },
        { q: 'A Lambda function\'s handler imports the `ops` package. How must the .zip deployment package be laid out?', options: ['`lambda_function.py` and the `ops/` folder both at the root of the zip', 'Everything inside one folder named after the function, at the top of the zip', '`ops` inside a `site-packages` folder, with `lambda_function.py` at the root', 'Only `lambda_function.py`: Lambda installs the packages listed in pyproject.toml'], answer: 0, explain: 'Lambda imports from the folder the zip is unpacked into, so the handler file and its dependencies must be at the top of the zip.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'p8-module', front: 'What is a module, and what is a package?', back: 'A module is a .py file you can import. A package is a folder of modules, marked by an `__init__.py` file, imported with dots: `from ops.cleaning import clean_team`.', tags: ['python'], difficulty: 'easy' },
        { id: 'p8-main-guard', front: 'Keep a script\'s work from running when another file imports it', back: 'Put it in `main()` and call that under `if __name__ == "__main__":` at the bottom of the file', tags: ['python'], difficulty: 'easy' },
        { id: 'p8-dash-m', front: 'Run `ops/report.py`, which imports from `ops`, from the project folder', back: '`python -m ops.report`: -m puts the folder you\'re in first on `sys.path`. `python ops/report.py` puts the ops folder first, and `import ops` fails.', tags: ['python'], difficulty: 'medium' },
        { id: 'p8-argparse', front: 'An option `--days` that must be a whole number, 90 when not given', back: '`parser.add_argument("--days", type=int, default=90, help="...")`', hint: 'import argparse', tags: ['python', 'cli'], difficulty: 'easy' },
        { id: 'p8-positional', front: 'Take one or more addresses after a subcommand: `ops check-sites URL [URL ...]`', back: '`check.add_argument("urls", nargs="+")`: no dashes makes it positional; "+" means one or more, collected into a list', tags: ['python', 'cli'], difficulty: 'medium' },
        { id: 'p8-subcommands', front: 'Subcommands with argparse, each running its own function', back: '`commands = parser.add_subparsers(dest="command", required=True)`, then `bill = commands.add_parser("bill")` and `bill.set_defaults(func=run_bill)`; after parsing, `args.func(args)`', tags: ['python', 'cli'], difficulty: 'hard' },
        { id: 'p8-exit', front: 'What do exit codes 0, 1 and 2 mean for a Python command-line tool?', back: '0: success. 1: an error. 2: a mistake on the command line (argparse uses it). Shells, cron and CI act on the code; `echo $?` shows the last one.', tags: ['cli'], difficulty: 'medium' },
        { id: 'p8-order', front: 'The usual order of precedence for a setting', back: 'Command line, then environment variable, then config file, then the default in the code. Credentials are never settings.', tags: ['configuration'], difficulty: 'medium' },
        { id: 'p8-tomllib', front: 'Read a TOML config file with the standard library', back: '`with open("ops.toml", "rb") as f: config = tomllib.load(f)` (Python 3.11 and later; binary mode)', tags: ['python', 'configuration'], difficulty: 'medium' },
        { id: 'p8-scripts', front: 'Make `pip install .` create a command `ops` that runs `main()` in `ops/cli.py`', back: '`[project.scripts]` with `ops = "ops.cli:main"` in pyproject.toml. pip\'s script does `sys.exit(main())`.', tags: ['packaging'], difficulty: 'medium' },
        { id: 'p8-venv', front: 'Create and activate a virtual environment on macOS, Linux or WSL', back: '`python3 -m venv .venv`, then `source .venv/bin/activate`. On Windows itself: `.venv\\Scripts\\activate.bat` (Command Prompt) or `.venv\\Scripts\\Activate.ps1` (PowerShell).', tags: ['packaging'], difficulty: 'easy' },
        { id: 'p8-editable', front: 'Install the project in this folder for development, with its dev extra', back: '`pip install -e ".[dev]"`: editable, so changes to the code apply without reinstalling', tags: ['packaging'], difficulty: 'medium' },
        { id: 'p8-lambda-zip', front: 'Where must a Python Lambda function\'s handler file and its packages be in the .zip?', back: 'At the root of the zip. `pip install --target package --no-compile .` puts your package and its dependencies in one folder to zip.', tags: ['lambda', 'exam'], difficulty: 'medium' },
        { id: 'p8-limits', front: 'Lambda .zip deployment package size limits', back: '50 MB zipped for a direct upload (larger through Amazon S3); 250 MB unzipped, layers included; up to 5 layers. Container images up to 10 GB.', tags: ['lambda', 'exam'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 60,
      body: `Package your own scripts as \`ops\`, install it in a virtual environment, run it against your AWS account with the read-only profile from Tutorial 2, and have GitHub run its tests on every push. Nothing in this project creates anything in AWS: every command only reads.

1. **A project folder** next to your other Python projects, with the package inside it:

\`\`\`sh
mkdir -p ~/aws-study-projects/python/ops-tool/ops ~/aws-study-projects/python/ops-tool/tests
cd ~/aws-study-projects/python/ops-tool
touch ops/__init__.py tests/__init__.py
\`\`\`

2. **The code.** The buttons below give you the practice package: \`ops/cli.py\`, \`ops/settings.py\`, \`ops/cleaning.py\`, \`ops/report.py\`, \`ops/costs.py\`, \`ops/sites.py\` and \`ops/__main__.py\` go in \`ops/\`; \`pyproject.toml\` in the project folder; \`test_settings.py\` and \`test_cli.py\` in \`tests/\`. (Your browser saves them all in one downloads folder: move each one to its place.) Then make it **yours**: replace the practice versions with the real functions from your own scripts, one at a time. Tutorial 1's cleaning and report functions, Tutorial 2's forgotten resources (all four kinds), Tutorial 3's certificate check (a good \`ops check-certs\`). Each script keeps working while you do: it can import from \`ops\` too, once step 3 is done.

3. **A virtual environment, and the install.** On Ubuntu or the Windows Subsystem for Linux, install \`python3-venv\` first if you haven't: \`sudo apt install -y python3-venv\` (that's the operating system's package manager; pip itself never gets \`sudo\`). Your Python must be 3.11 or newer for \`tomllib\`: \`python3 --version\` says. Tutorial 1 accepted 3.10, so check now. If yours is older, pip stops with "requires a different Python". On a Mac, install the current version from python.org/downloads (Tutorial 1's step 1). On Ubuntu or the Windows Subsystem for Linux, \`lsb_release -d\` names your Ubuntu: 22.04 comes with Python 3.10 and 24.04 with 3.12, so upgrading to 24.04 is the simplest fix. Then delete \`.venv\` (\`rm -rf .venv\`) and make it again.

\`\`\`sh
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
ops --help
\`\`\`

\`ops --help\` should list \`report\`, \`bill\` and \`check-sites\`. If it says \`command not found\`, the environment isn't active (your prompt starts with \`(.venv)\` when it is), or \`[project.scripts]\` is missing.

**In a new terminal later**, first \`cd ~/aws-study-projects/python/ops-tool\`, then \`source .venv/bin/activate\`.

4. **One real, read-only AWS command**, with the \`cost-report\` profile from Tutorial 2 (sign in again with \`aws sso login --profile cost-report\` if it has expired):

\`\`\`sh
AWS_PROFILE=cost-report ops -v bill --region us-east-1
AWS_PROFILE=cost-report ops bill --days 30 --region eu-west-1
echo $?
\`\`\`

The \`INFO\` lines of \`-v\` arrive on standard error, the results on standard output. A new account likely finds nothing, which is good news. \`echo $?\` prints the last exit code: 0. Then the settings: create \`ops.toml\` in the folder with one line, \`region = "eu-west-1"\`, and run \`AWS_PROFILE=cost-report ops -v bill\`: the \`INFO\` line names eu-west-1. \`OPS_REGION=us-east-1\` in front of the command wins over the file, \`--region\` over both.

5. **The other commands, and their exit codes:**

\`\`\`sh
ops check-sites https://YOUR-SITE https://does-not-exist.example
echo $?
ops bill --days thirty
echo $?
ops report --export ~/aws-study-projects/python/weekly-report/tickets.csv --sort tickets
\`\`\`

Put a site you know is up in place of \`YOUR-SITE\` (your own, if you have one). The first answers 1 (one site can't be reached), the second 2 (argparse refused the value). The report reads the export you downloaded in Tutorial 1.

6. **The tests**, both files, with pytest from the \`dev\` extra:

\`\`\`sh
pytest -v
\`\`\`

\`test_cli.py\` runs \`main([...])\` without a terminal, and replaces \`check_site\` with a mock (Tutorial 6) so no site is contacted. Move your Tutorial 6 order tests into this package too if you like, once their code lives in \`ops\`.

7. **Run the tests on every push.** In Tutorial 6 you made \`.github/workflows/tests.yml\` at the top of your repository. Add a second file next to it, \`~/aws-study-projects/.github/workflows/ops-tool.yml\`, for this project. It installs the package for real (no \`-e\`), the way a colleague gets it:

\`\`\`yaml
name: ops-tool

on: [push]

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: python/ops-tool
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
      - run: pip install ".[dev]"
      - run: ops --help
      - run: pytest -v --import-mode=append
\`\`\`

\`--import-mode=append\` makes pytest import the installed \`ops\`, not the folder next to the tests, so the run tests what a colleague gets. \`working-directory\` points at the project's folder inside the repository. \`ops --help\` is there to prove that the install really made the command. No AWS settings are needed: no test calls AWS.

8. **Push it**, from the top of the repository. First a \`.gitignore\` in \`ops-tool\` with \`.venv/\`, \`__pycache__/\`, \`*.egg-info/\`, \`build/\`, \`.pytest_cache/\` and \`ops.toml\` (your settings are yours; commit an \`ops.example.toml\` instead if you want to show the format):

\`\`\`sh
cd ~/aws-study-projects
git add .github python/ops-tool
git commit -m "ops: the team's scripts as one installable tool"
git push
\`\`\`

Open the **Actions** tab of your repository and watch \`ops-tool\` go green. Then break a rule in \`ops/settings.py\` on purpose, push, see the run fail with pytest's report, fix it and push again.

9. **Install it like a colleague would.** In a fresh folder, with its own environment (replace \`YOUR-GITHUB-NAME\`; the repository must be public, or she needs access to it):

\`\`\`sh
mkdir -p ~/ops-colleague-test
cd ~/ops-colleague-test
python3 -m venv .venv
source .venv/bin/activate
pip install "ops-tool @ git+${GITHUB}#subdirectory=python/ops-tool"
ops --help
\`\`\`

That's the one line to send her, with "make a virtual environment first".

**Cost:** nothing, at the time of writing (November 2026): the \`describe\` calls behind \`ops bill\` aren't charged for, as in Tutorial 2, and GitHub Actions is free for public repositories, as in Tutorial 6.

**Cleanup:** nothing was created in AWS. Delete the colleague test when you're done: \`deactivate\`, \`cd ~\`, then \`rm -rf ~/ops-colleague-test\`.`,
      downloads: [
        { label: 'Download pyproject.toml', filename: 'pyproject.toml', content: () => PYPROJECT },
        { label: 'Download ops/cli.py', filename: 'cli.py', content: () => CLI_PY },
        { label: 'Download ops/settings.py', filename: 'settings.py', content: () => SETTINGS_PY },
        { label: 'Download ops/cleaning.py', filename: 'cleaning.py', content: () => CLEANING_PY },
        { label: 'Download ops/report.py', filename: 'report.py', content: () => REPORT_PY },
        { label: 'Download ops/costs.py', filename: 'costs.py', content: () => COSTS_PY },
        { label: 'Download ops/sites.py', filename: 'sites.py', content: () => SITES_PY },
        { label: 'Download ops/__main__.py', filename: '__main__.py', content: () => MAIN_PY },
        { label: 'Download tests/test_settings.py', filename: 'test_settings.py', content: () => TEST_SETTINGS_PY },
        { label: 'Download tests/test_cli.py', filename: 'test_cli.py', content: () => TEST_CLI_PY },
      ],
      checklist: [
        '`pip install -e ".[dev]"` installed ops in a virtual environment, and `ops --help` lists its commands',
        'At least one function from my own earlier scripts now lives in the package, imported from one place',
        '`ops bill` ran against my account with the read-only `cost-report` profile, and `ops.toml` and `OPS_REGION` changed the Region in the right order',
        'I saw exit codes 0, 1 and 2 with `echo $?`',
        'pytest runs both test files, and GitHub Actions runs them on every push',
        'A fresh virtual environment installed ops straight from my GitHub repository',
      ],
    },
  ],
};

export default tutorial;
