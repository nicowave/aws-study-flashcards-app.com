// Tutorial 8's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get)
// and right answers written in other styles, which must pass. Each press runs
// the step's command line as the page's Run button does, on the step's
// practice account, and is timed: a check must stay well under a second.
import { describe, it, expect, beforeAll } from 'vitest';
import { nodePython } from '../../../engine/python/nodePython';
import tutorial, { CLI_SIMPLE, CLI_PY, SETTINGS_PY, PYPROJECT, REPORT_PY, TEST_SETTINGS_PY, TEST_CLI_PY, LAMBDA_PY } from './08-a-tool-your-team-can-install';

let py;
beforeAll(async () => { py = await nodePython(); }, 60000);

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

const timings = [];

// One press of the Run button: every editor's text goes to Python, the command line runs, the probe runs, the check judges
const press = async (id, changed = {}, { command, reset = true } = {}) => {
  const s = step(id);
  const sources = Object.fromEntries(s.files.map((f) => [f.path, changed[f.path] ?? f.starter ?? '']));
  if (reset) await py.reset(typeof s.scenario === 'function' ? s.scenario() : s.scenario);
  const started = performance.now();
  const result = await py.run({ path: s.files[0].path, command: command ?? s.files[0].command, files: sources, probe: s.probe });
  const verdict = s.check({ result, probe: result.probe?.value, probeError: result.probe?.error, files: result.files, aws: result.aws, web: result.web, kind: 'run', sources });
  timings.push([id, performance.now() - started]);
  return { verdict, result };
};

const expectVerdict = (name, verdict, expected, detail) => {
  const got = verdict === true ? 'PASS' : verdict === null || verdict === undefined ? 'NULL' : String(verdict);
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`${name}: expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`${name}: expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`${tutorial.slug} / ${id}`, () => {
    for (const [name, expected, changed, options] of list) {
      it(name, async () => {
        const { verdict, result } = await press(id, typeof changed === 'function' ? changed() : changed, options);
        expectVerdict(name, verdict, expected, `${result.stdout.slice(0, 1500)}\n${result.stderr.slice(0, 1500)}\n${JSON.stringify(result.probe).slice(0, 1500)}`);
      });
    }
  });
};

// ---------------------------------------------------------------------------

const REPORT = 'ops/report.py';
const REPORT_START = step('one-copy').files[0].starter;
const REPORT_EXPECTED_TEXT = `Tickets: 7
  Accounts: 1
  Desktop Support: 2
  Network: 2
  Security: 2
Open P1 tickets: 3
  HD-1202 Network, opened 2026-11-23 09:02
  HD-1204 Accounts, opened 2026-11-24 07:55
  HD-1207 Security, opened 2026-11-26 08:30`;
const withoutCopies = (importLine) => REPORT_PY.replace('from ops.cleaning import clean_priority, clean_team, parse_time\n', importLine);

cases('one-copy', [
  ['the starter, unchanged, does not pass', /still has its own copy of clean_team, clean_priority and parse_time/, {}],
  ['importing from a top-level "cleaning" module', /no module called cleaning/, { [REPORT]: withoutCopies('from cleaning import clean_priority, clean_team, parse_time\n') }],
  ['running the file by path instead of as a module', /python -m ops\.report/, { [REPORT]: REPORT_PY }, { command: 'python ops/report.py' }],
  ['the copies still there, with the import added below them', /still has its own copy/, { [REPORT]: swap(REPORT_START, 'import csv\n', 'import csv\nfrom ops.cleaning import clean_priority, clean_team, parse_time\n') }],
  ['"urgent" added to the copy instead of deleting it', /still has its own copy/, { [REPORT]: swap(REPORT_START, '"p1": "P1", "1": "P1", "high": "P1",', '"p1": "P1", "1": "P1", "high": "P1", "urgent": "P1",') }],
  ['the functions deleted but the dictionary left behind', /PRIORITY_NAMES and FORMATS are still in ops\/report\.py/, {
    [REPORT]: swap(REPORT_PY, 'from ops.cleaning import clean_priority, clean_team, parse_time\n', `from ops.cleaning import clean_priority, clean_team, parse_time

PRIORITY_NAMES = {"p1": "P1"}
FORMATS = ["%Y-%m-%d %H:%M"]
`),
  }],
  ['the copies deleted and nothing imported', /NameError/, { [REPORT]: withoutCopies('') }],
  ['"import ops.cleaning" with the calls left short', /full name: ops\.cleaning\.clean_team/, { [REPORT]: withoutCopies('import ops.cleaning\n') }],
  ['imported, but the report changed on the way', /no longer gives the report/, { [REPORT]: swap(REPORT_PY, 'lines = [f"Tickets: {len(tickets)}"]', 'lines = [f"Total: {len(tickets)}"]') }],
  ['report_text() returning the expected text, fixed', /another export/, {
    [REPORT]: `import csv\n\n\ndef report_text(path, sort="team"):\n    return ${JSON.stringify(REPORT_EXPECTED_TEXT)}\n`,
  }],
  ['the copies kept as lambdas instead of def', /made in the file instead of imported/, {
    [REPORT]: withoutCopies('from ops.cleaning import PRIORITY_NAMES, parse_time\nclean_team = lambda text: text.strip().title()\nclean_priority = lambda text: PRIORITY_NAMES.get(text.strip().lower())\n'),
  }],
  ['the absolute import (the solution)', 'PASS', { [REPORT]: REPORT_PY }],
  ['"from ops.cleaning import *"', 'PASS', { [REPORT]: withoutCopies('from ops.cleaning import *\n') }],
  ['a relative import', 'PASS', { [REPORT]: withoutCopies('from .cleaning import clean_priority, clean_team, parse_time\n') }],
  ['"from ops import cleaning" and cleaning.clean_team(...)', 'PASS', {
    [REPORT]: edit(withoutCopies('from ops import cleaning\n'), ['parse_time(row["opened"])', 'cleaning.parse_time(row["opened"])'], ['parse_time(row["closed"])', 'cleaning.parse_time(row["closed"])'],
      ['clean_team(row["team"])', 'cleaning.clean_team(row["team"])'], ['clean_priority(row["priority"])', 'cleaning.clean_priority(row["priority"])']),
  }],
]);

// ---------------------------------------------------------------------------

const CLI = 'ops/cli.py';
const BILL_LINES = (days = 'type=int, default=90', region = 'default="us-east-1"') => `    bill = commands.add_parser("bill", help="forgotten things")
    bill.add_argument("--region", ${region})
    bill.add_argument("--days", ${days})
    bill.set_defaults(func=run_bill)
`;
const CHECK_LINES = (urls = 'nargs="+"', timeout = 'type=float, default=10.0') => `    check = commands.add_parser("check-sites", help="is each site up?")
    check.add_argument("urls", ${urls})
    check.add_argument("--timeout", ${timeout})
    check.set_defaults(func=run_check_sites)
`;
const CLI_START = step('ops-cli').files[0].starter;
const TODO_BLOCK = CLI_START.slice(CLI_START.indexOf('    # TODO 1: the "bill" subcommand'), CLI_START.indexOf('    return parser\n'));
const cliWith = (bill, check, exit = '    return 1 if down else 0\n') => edit(CLI_START,
  [TODO_BLOCK, `${bill}\n${check}`],
  ['    # TODO 3: return the exit code: 0 when every site is up, 1 when any is down\n    return 0\n', exit]);

cases('ops-cli', [
  ['the starter, unchanged', /doesn't list bill and check-sites yet/, {}],
  ['subcommands without a help text', /argparse only lists a subcommand that has a help text/, { [CLI]: cliWith(BILL_LINES().replace(', help="forgotten things"', ''), CHECK_LINES()) }],
  ['only bill written', /doesn't list check-sites yet/, { [CLI]: cliWith(BILL_LINES(), '') }],
  ['bill without set_defaults', /no func/, { [CLI]: cliWith(BILL_LINES().replace('    bill.set_defaults(func=run_bill)\n', ''), CHECK_LINES()) }],
  ['--days without a type', /TypeError.*type=int/, { [CLI]: cliWith(BILL_LINES('default=90'), CHECK_LINES()) }],
  ['--days without a default', /TypeError|default=90/, { [CLI]: cliWith(BILL_LINES('type=int'), CHECK_LINES()) }],
  ['--region without a default', /looked in Region None/, { [CLI]: cliWith(BILL_LINES(undefined, 'help="the Region"'), CHECK_LINES()) }],
  ['the option named --region-name', /--region/, { [CLI]: cliWith(BILL_LINES(undefined, 'default="us-east-1"').replace('"--region"', '"--region-name", dest="region"').replace('dest="region"', 'dest="region_name"'), CHECK_LINES()) }],
  ['addresses as an option --urls', /positional argument/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES().replace('check.add_argument("urls", nargs="+")', 'check.add_argument("--urls", nargs="+")')) }],
  ['nargs="*" accepts no address', /nargs="\+"/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES('nargs="*"')) }],
  ['one address only (no nargs)', /refused the second/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES('help="an address"')) }],
  ['no exit code (TODO 3 left)', /exit code 1 \(TODO 3\)/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(), '    return 0\n') }],
  ['the number of sites down as the exit code', /not how many/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(), '    return down\n') }],
  ['sys.exit(main()) at the bottom of cli.py, unguarded', /ran the program and ended it/, { [CLI]: `${CLI_SIMPLE}\nsys.exit(main())\n` }],
  ['sys.exit() in run_check_sites instead of return', 'PASS', { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(), '    sys.exit(1 if down else 0)\n') }],
  ['the exit code turned round', /should return 0/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(), '    return 0 if down else 1\n') }],
  ['--timeout as a whole number', /type=float/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(undefined, 'type=int, default=10')) }],
  ['--timeout with no default', /default of 10 seconds/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES(undefined, 'type=float')) }],
  ['required=True taken away', /usage error \(exit code 2\)|no func/, { [CLI]: cliWith(BILL_LINES(), CHECK_LINES()).replace('required=True, ', '') }],
  ['printing a hard-coded answer for bill', /us-east-2|--days 5|eu-west-1/, {
    [CLI]: cliWith(BILL_LINES(), CHECK_LINES()).replace('def run_bill(args):\n', 'def run_bill(args):\n    print("volume   vol-04d5e6f7a8b9c0d14\\nsnapshot snap-0a1b2c3d4e5f60711")\n    return 0\n\n\ndef _old_bill(args):\n'),
  }],
  ['the solution', 'PASS', { [CLI]: CLI_SIMPLE }],
  ['written another way: dashes, flags, a loop and an if for the exit code', 'PASS', {
    [CLI]: cliWith(`    bill = commands.add_parser("bill", help="forgotten things")
    bill.add_argument("-r", "--region", type=str, default="us-east-1", metavar="REGION")
    bill.add_argument("-d", "--days", default=90, type=int)
    bill.set_defaults(func=run_bill)
`, `    check = commands.add_parser("check-sites", aliases=["sites"], help="up or down")
    check.add_argument("urls", metavar="URL", nargs="+", help="addresses")
    check.add_argument("-t", "--timeout", default=10, type=float)
    check.set_defaults(func=run_check_sites)
`, '    if down > 0:\n        return 1\n    return 0\n'),
  }],
]);

// ---------------------------------------------------------------------------

const SETTINGS = 'ops/settings.py';
const S_START = step('resolve').files[0].starter;
const READ_TODO = S_START.slice(S_START.indexOf('    # TODO 1:'), S_START.indexOf('    return config\n'));
const RESOLVE_TODO = S_START.slice(S_START.indexOf('    # TODO 2:'), S_START.lastIndexOf('    return dict(DEFAULTS)\n') + '    return dict(DEFAULTS)\n'.length);
const RAISE = `    for name in config:
        if name not in DEFAULTS:
            raise ValueError(f"unknown setting {name!r} in {path}")
`;
const LOOP = (first = 'if given.get(name) is not None:', envValue = 'type(default)(environ[ENVIRONMENT[name]])', order = 'env') => {
  const env = `        elif environ.get(ENVIRONMENT[name]):\n            settings[name] = ${envValue}\n`;
  const file = '        elif name in config:\n            settings[name] = type(default)(config[name])\n';
  return `    settings = {}
    for name, default in DEFAULTS.items():
        ${first}
            settings[name] = given[name]
${order === 'env' ? env + file : file + env}        else:
            settings[name] = default
    return settings
`;
};
const settingsWith = (raise, loop) => edit(S_START, [READ_TODO, raise], [RESOLVE_TODO, loop]);

cases('resolve', [
  ['the starter, unchanged', /OPS_DAYS was "45" and the file said 30|use the file/, {}],
  ['only TODO 1 done', /use the file/, { [SETTINGS]: settingsWith(RAISE, '    return dict(DEFAULTS)\n') }],
  ['the environment before the command line', /the command line wins/, {
    [SETTINGS]: settingsWith(RAISE, `    settings = {}
    for name, default in DEFAULTS.items():
        if environ.get(ENVIRONMENT[name]):
            settings[name] = type(default)(environ[ENVIRONMENT[name]])
        elif given.get(name) is not None:
            settings[name] = given[name]
        elif name in config:
            settings[name] = config[name]
        else:
            settings[name] = default
    return settings
`),
  }],
  ['the file before the environment', /environment variable comes first/, { [SETTINGS]: settingsWith(RAISE, LOOP(undefined, undefined, 'file')) }],
  ['the environment variable left as text', /always text/, { [SETTINGS]: settingsWith(RAISE, LOOP(undefined, 'environ[ENVIRONMENT[name]]')) }],
  ['"if given.get(name):" (0 counts as missing)', /is not None/, { [SETTINGS]: settingsWith(RAISE, LOOP('if given.get(name):')) }],
  ['"if name in given:" (None counts as given)', /timeout was None on the command line|should use the file/, { [SETTINGS]: settingsWith(RAISE, LOOP('if name in given:')) }],
  ['int() for every environment variable', /2\.5|failed with ValueError/, { [SETTINGS]: settingsWith(RAISE, LOOP(undefined, 'int(environ[ENVIRONMENT[name]])')) }],
  ['only days handled', /use the file/, {
    [SETTINGS]: settingsWith(RAISE, `    settings = dict(DEFAULTS)
    if given.get("days") is not None:
        settings["days"] = given["days"]
    elif environ.get("OPS_DAYS"):
        settings["days"] = int(environ["OPS_DAYS"])
    elif "days" in config:
        settings["days"] = config["days"]
    return settings
`),
  }],
  ['no check for unknown settings (TODO 1 left)', /day = 30/, { [SETTINGS]: settingsWith('', LOOP()) }],
  ['unknown settings refused with KeyError', /not KeyError/, { [SETTINGS]: settingsWith(RAISE.replace('ValueError', 'KeyError'), LOOP()) }],
  ['unknown settings refused without saying which', /Put the name in the message/, { [SETTINGS]: settingsWith(RAISE.replace('f"unknown setting {name!r} in {path}"', '"there is a problem with the config file"'), LOOP()) }],
  ['a missing file no longer allowed', /no ops\.toml at all/, { [SETTINGS]: settingsWith(RAISE, LOOP()).replace('    except FileNotFoundError:\n        return {}\n', '    finally:\n        pass\n') }],
  ['environ hard-wired to os.environ', /environment variable comes first/, { [SETTINGS]: settingsWith(RAISE, LOOP()).replace('    environ = os.environ if environ is None else environ\n', '    environ = os.environ\n') }],
  ['the solution', 'PASS', { [SETTINGS]: SETTINGS_PY }],
  ['written another way: a list of sources and next()', 'PASS', {
    [SETTINGS]: settingsWith(`    unknown = sorted(set(config) - set(DEFAULTS))
    if unknown:
        raise ValueError("Unknown settings in " + path + ": " + ", ".join(unknown))
`, `    result = {}
    for name in DEFAULTS:
        kind = type(DEFAULTS[name])
        from_env = environ.get(ENVIRONMENT[name])
        candidates = [
            given.get(name),
            kind(from_env) if from_env not in (None, "") else None,
            kind(config[name]) if name in config else None,
            DEFAULTS[name],
        ]
        result[name] = next(value for value in candidates if value is not None)
    return result
`),
  }],
]);

// ---------------------------------------------------------------------------

const TOML = 'pyproject.toml';
const T_START = step('make-it-a-command').files[0].starter;
const TOML_TODOS = T_START.slice(T_START.indexOf('# TODO 1:'), T_START.indexOf('\n[tool.setuptools]'));
const toml = (body) => swap(T_START, TOML_TODOS, body);
const GOOD = (over = {}) => {
  const o = { python: '">= 3.11"', deps: '["boto3"]', extras: '[project.optional-dependencies]\ndev = ["pytest"]', scripts: '[project.scripts]\nops = "ops.cli:main"', ...over };
  return `requires-python = ${o.python}\ndependencies = ${o.deps}\n\n${o.extras}\n\n${o.scripts}\n`;
};

cases('make-it-a-command', [
  ['the starter, unchanged', /no \[project\.scripts\] table yet/, {}],
  ['the starter, run: ops is not a command yet', /no \[project\.scripts\] table yet/, {}, { command: 'ops --help' }],
  ['not valid TOML (text without quotes)', /isn't valid TOML/, { [TOML]: toml(GOOD({ python: '>= 3.11' })) }],
  ['scripts at the top of the file', /belongs to the project/, { [TOML]: toml(GOOD({ scripts: '[scripts]\nops = "ops.cli:main"' })) }],
  ['the entry point names the file', /names a file/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops/cli.py:main"' })) }],
  ['the entry point with brackets', /brackets/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops.cli:main()"' })) }],
  ['the entry point with a dot instead of a colon', /no colon/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops.cli.main"' })) }],
  ['the entry point at a function that does not exist', /AttributeError/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops.cli:run"' })) }],
  ['the entry point at another function', /not at main\(\)/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops.cli:build_parser"' })) }],
  ['the command called something else', /no command called ops/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops-tool = "ops.cli:main"' })) }],
  ['no dependencies', /dependencies = \["boto3"\]/, { [TOML]: toml(GOOD({ deps: '[]' })) }],
  ['pytest among the dependencies', /belongs in the dev extra/, { [TOML]: toml(GOOD({ deps: '["boto3", "pytest"]' })) }],
  ['a standard-library module as a dependency', /comes with Python/, { [TOML]: toml(GOOD({ deps: '["boto3", "argparse"]' })) }],
  ['dependencies as text, not a list', /list of text/, { [TOML]: toml(GOOD({ deps: '"boto3"' })) }],
  ['no dev extra', /TODO 3/, { [TOML]: toml(GOOD({ extras: '' })) }],
  ['pytest in [dependency-groups]', /\[dependency-groups\]/, { [TOML]: toml(`${GOOD({ extras: '' })}\n[dependency-groups]\ndev = ["pytest"]\n`) }],
  ['the extra called test', /Call the extra dev/, { [TOML]: toml(GOOD({ extras: '[project.optional-dependencies]\ntest = ["pytest"]' })) }],
  ['no requires-python', /TODO 1/, { [TOML]: toml(GOOD().replace('requires-python = ">= 3.11"\n', '')) }],
  ['requires-python too old for tomllib', /tomllib/, { [TOML]: toml(GOOD({ python: '">= 3.8"' })) }],
  ['requires-python with an upper limit', /upper/, { [TOML]: toml(GOOD({ python: '">= 3.11, < 3.14"' })) }],
  ['requires-python "== 3.13"', /with >=/, { [TOML]: toml(GOOD({ python: '"== 3.13"' })) }],
  ['requires-python written under [project.optional-dependencies]', /last \[table\] heading/, { [TOML]: toml('dependencies = ["boto3"]\n\n[project.optional-dependencies]\ndev = ["pytest"]\nrequires-python = ">= 3.11"\n\n[project.scripts]\nops = "ops.cli:main"\n') }],
  ['dependencies written under [project.scripts]', /dependencies is in the \[project\.scripts\] table/, { [TOML]: toml('requires-python = ">= 3.11"\n\n[project.optional-dependencies]\ndev = ["pytest"]\n\n[project.scripts]\nops = "ops.cli:main"\ndependencies = ["boto3"]\n') }],
  ['the entry point at ops.__main__', /runs the whole program/, { [TOML]: toml(GOOD({ scripts: '[project.scripts]\nops = "ops.__main__:main"' })) }],
  ['the solution', 'PASS', { [TOML]: step('make-it-a-command').solution }],
  ['the solution, run as ops bill --help', 'PASS', { [TOML]: step('make-it-a-command').solution }, { command: 'ops bill --help' }],
  ['the solution, but the command line runs a Python file', /Now run the command itself/, { [TOML]: step('make-it-a-command').solution }, { command: 'python ops/cli.py' }],
  ['written another way: versions, inline tables, more extras', 'PASS', {
    [TOML]: toml(`requires-python = ">=3.12"
dependencies = [
  "boto3>=1.30",
]
optional-dependencies = { dev = ["pytest>=8", "ruff"], docs = ["mkdocs"] }
scripts = { ops = "ops.cli:main" }
`),
  }],
]);

describe('make-it-a-command: the command line', () => {
  it('runs ops --help once [project.scripts] is right, and says command not found before', async () => {
    let { result } = await press('make-it-a-command');
    expect(result.stderr).toBe('ops: command not found\n');
    ({ result } = await press('make-it-a-command', { [TOML]: step('make-it-a-command').solution }));
    expect(result.stdout).toMatch(/^usage: ops \[-h\] \[-v\] COMMAND \.\.\./);
    for (const command of ['report', 'bill', 'check-sites']) expect(result.stdout).toContain(command);
    ({ result } = await press('make-it-a-command', { [TOML]: step('make-it-a-command').solution }, { command: 'ops bill --region us-east-2' }));
    expect(result.stdout).toContain('vol-06f7a8b9c0d1e2f36');
  });
});

// ---------------------------------------------------------------------------

const TESTS = 'tests/test_settings.py';
const TEST_START = step('test-settings').files[0].starter;
const TODOS = TEST_START.slice(TEST_START.indexOf('    # TODO 1:'), TEST_START.indexOf('\n\nif __name__'));
const tests = (body) => swap(TEST_START, TODOS, body);
const T1 = `    def test_command_line_beats_environment_and_file(self):
        self.write_config("days = 30\\n")
        settings = resolve({"days": 7}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 7)
`;
const T2 = `    def test_environment_beats_file_and_is_a_number(self):
        self.write_config("days = 30\\n")
        settings = resolve({}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 45)
`;
const T3 = `    def test_zero_on_the_command_line_counts(self):
        settings = resolve({"days": 0}, environ={"OPS_DAYS": "45"}, path=self.config)
        self.assertEqual(settings["days"], 0)
`;

cases('test-settings', [
  ['the starter, unchanged', /OPS_DAYS won over --days/, {}],
  ['TODO 1 only', /file won over OPS_DAYS/, { [TESTS]: tests(T1) }],
  ['TODO 1 and 2', /--days 0 counted/, { [TESTS]: tests(`${T1}\n${T2}`) }],
  ['TODO 2 compares with the text "45"', /fails even though|"45" == 45/, { [TESTS]: tests(`${T1}\n${T2.replace('self.assertEqual(settings["days"], 45)', 'self.assertEqual(str(settings["days"]), "45")')}\n${T3}`) }],
  ['a test with no assertion', /--days 0 counted/, { [TESTS]: tests(`${T1}\n${T2}\n${T3.replace('        self.assertEqual(settings["days"], 0)\n', '')}`) }],
  ['TODO 1 without its assertion is fine while TODO 3 also catches that bug', 'PASS', { [TESTS]: tests(`${T1.replace('        self.assertEqual(settings["days"], 7)\n', '')}\n${T2}\n${T3}`) }],
  ['a test that expects the wrong winner', /fails even though ops\/settings\.py is right/, { [TESTS]: tests(`${T1.replace('self.assertEqual(settings["days"], 7)', 'self.assertEqual(settings["days"], 45)')}\n${T2}\n${T3}`) }],
  ['a test written outside the class', /isn't inside the class/, { [TESTS]: tests(`${T1}\n${T2}`).replace('\n\nif __name__', `\n\ndef test_zero_on_the_command_line_counts(self):\n    self.assertEqual(resolve({"days": 0}, environ={"OPS_DAYS": "45"}, path=self.config)["days"], 0)\n\n\nif __name__`) }],
  ['a test whose name does not start with test', /Rename it test_check_command_line/, { [TESTS]: tests(`${T1}\n${T2}\n${T3.replace('def test_zero_on_the_command_line_counts', 'def check_command_line')}`) }],
  ['the finished test for unknown settings deleted', /Keep test_unknown_setting/, {
    [TESTS]: tests(`${T1}\n${T2}\n${T3}`).replace(`    def test_unknown_setting_in_the_file_is_refused(self):
        self.write_config('day = 30\\n')
        with self.assertRaises(ValueError):
            resolve({}, environ={}, path=self.config)
`, ''),
  }],
  ['unittest.main() unguarded at the bottom', /unittest\.main\(\) belongs under/, { [TESTS]: TEST_SETTINGS_PY.replace('if __name__ == "__main__":\n    unittest.main()', 'unittest.main()') }],
  ['right tests, but run some other way than unittest', /python -m unittest -v/, { [TESTS]: TEST_SETTINGS_PY }, { command: 'python -m ops --help' }],
  ['the solution', 'PASS', { [TESTS]: TEST_SETTINGS_PY }],
  ['the solution, run as one file', 'PASS', { [TESTS]: TEST_SETTINGS_PY }, { command: 'python -m unittest tests/test_settings.py' }],
  ['written another way: subTest, os.environ through patch.dict, import ops.settings', 'PASS', {
    [TESTS]: `import os
import tempfile
import unittest
from unittest.mock import patch

import ops.settings


class TestOrder(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.mkdtemp()
        self.path = os.path.join(self.folder, "ops.toml")
        with open(self.path, "w") as f:
            f.write("days = 30\\n")

    def test_who_wins(self):
        for given, environ, expected in [({"days": 7}, {"OPS_DAYS": "45"}, 7), ({}, {"OPS_DAYS": "45"}, 45), ({}, {}, 30), ({"days": 0}, {"OPS_DAYS": "45"}, 0)]:
            with self.subTest(given=given, environ=environ):
                with patch.dict(os.environ, environ, clear=True):
                    got = ops.settings.resolve(given, path=self.path)["days"]
                self.assertEqual(got, expected)
                self.assertIs(type(got), int)

    def test_typo_is_refused(self):
        with open(self.path, "w") as f:
            f.write("dayz = 1\\n")
        with self.assertRaises(ValueError):
            ops.settings.resolve({}, environ={}, path=self.path)


if __name__ == "__main__":
    unittest.main()
`,
  }],
]);

// ---------------------------------------------------------------------------
// Runs on the same practice account one after another, as the page does

describe('pressing Run again', () => {
  it('judges every step the same on a second and third run, without a reset', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const solution = { [s.files[0].path]: s.solution };
      const first = await press(s.id, solution);
      const again = await press(s.id, solution, { reset: false });
      const third = await press(s.id, solution, { reset: false });
      expect([s.id, first.verdict, again.verdict, third.verdict]).toEqual([s.id, true, true, true]);
    }
  });
});

// ---------------------------------------------------------------------------
// The code the lesson text and the Build step hand out

describe('the code of the lesson and the Build step', () => {
  const finished = () => step('on-lambda').scenario();

  it('runs every ```python box of the read steps in order without an unexpected error', async () => {
    // Boxes meant to stop with argparse's own usage error end in SystemExit: that is the lesson, not a failure
    for (const s of tutorial.steps.filter((x) => x.kind === 'read' && x.runtime === 'python')) {
      await py.reset(s.scenario());
      const boxes = [...s.body.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]);
      for (const source of boxes) {
        const r = await py.cell({ source });
        expect([s.id, source.slice(0, 40), r.error]).toEqual([s.id, source.slice(0, 40), null]);
      }
    }
  });

  it('the Build step\'s tests pass against the finished package, and see its mistakes', async () => {
    const files = { ...finished().files, 'tests/test_cli.py': TEST_CLI_PY, 'tests/test_settings.py': TEST_SETTINGS_PY, 'tests/__init__.py': '' };
    await py.reset({ ...finished(), files });
    let r = await py.run({ path: 'tests/test_cli.py', command: 'python -m unittest -v', files: {} });
    expect(r.stderr).toMatch(/Ran 8 tests in [\s\S]*OK/);
    r = await py.run({ path: 'tests/test_cli.py', command: 'python -m unittest -v', files: { 'ops/cli.py': CLI_PY.replace('return 1 if down else 0', 'return 0') } });
    expect(r.stderr).toMatch(/FAIL: test_a_site_that_is_down_gives_exit_code_1/);
    // The learner's own ops.toml and OPS_* variables don't change what test_cli.py finds
    r = await py.run({ path: 'tests/test_cli.py', command: 'OPS_TIMEOUT=oops python -m unittest -v', files: { 'ops/cli.py': CLI_PY, 'ops.toml': 'regoin = "us-east-2"\n' } });
    expect(r.stderr).toMatch(/Ran 8 tests in [\s\S]*OK/);
  });

  it('the finished package answers on its own command line, with exit codes and settings in the right order', async () => {
    await py.reset({ ...finished(), files: { ...finished().files, 'pyproject.toml': PYPROJECT, 'ops.toml': 'region = "us-east-2"\n' } });
    let r = await py.run({ path: 'ops/cli.py', command: 'ops bill', files: {} });
    expect(r.stdout).toContain('vol-06f7a8b9c0d1e2f36');
    r = await py.run({ path: 'ops/cli.py', command: 'OPS_REGION=us-east-1 ops -v bill', files: {} });
    expect(r.stdout).toContain('vol-04d5e6f7a8b9c0d14');
    expect(r.stderr).toContain('INFO ops.costs: us-east-1: 2 forgotten');
    r = await py.run({ path: 'ops/cli.py', command: 'ops check-sites https://www.example.com https://api.example.com', files: {} });
    expect(r.exitCode).toBe(1);
    r = await py.run({ path: 'ops/cli.py', command: 'ops bill --region us-eats-1', files: {} });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toMatch(/^ops bill: /);
    r = await py.run({ path: 'ops/cli.py', command: 'ops report --sort tickets', files: {} });
    expect(r.stdout).toMatch(/^Tickets: 7\n {2}Desktop Support: 2/);
    await py.reset({ ...finished(), files: { ...finished().files, 'pyproject.toml': PYPROJECT, 'ops.toml': 'regoin = "us-east-2"\n' } });
    r = await py.run({ path: 'ops/cli.py', command: 'ops bill', files: {} });
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain("unknown setting 'regoin'");
  });

  it('the Lambda function imports the package and reports the sites that are down', async () => {
    await py.reset(finished());
    const r = await py.cell({ source: 'import lambda_function, practice\nlambda_function.lambda_handler({}, practice.context())' });
    expect(r.stdout).toContain("'checked': 3");
    expect(r.stdout).toContain("'down': ['https://api.example.com', 'https://status.example.com']");
    expect(LAMBDA_PY).toContain('from ops.sites import check_site');
  });
});

describe('timing', () => {
  it('every check stays well under a second', () => {
    const slow = timings.filter(([, ms]) => ms > 800);
    // eslint-disable-next-line no-console
    console.log(`Tutorial 8 checks: ${timings.length} presses, slowest ${Math.max(...timings.map(([, ms]) => ms)).toFixed(0)} ms`, Object.entries(timings.reduce((m, [id, ms]) => ({ ...m, [id]: Math.max(m[id] || 0, Math.round(ms)) }), {})));
    expect(slow).toEqual([]);
  });
});
