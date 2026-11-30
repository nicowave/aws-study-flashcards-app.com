# The practice Python's runner. JavaScript sends JSON requests to handle():
#   reset  load a step's scenario: files, pretend AWS account, pretend web
#   run    run a file (optionally as a Lambda function with a test event)
#   cell   run a snippet in the console, showing the last value like the REPL
# and gets back the output, any error with a plain-English tip, the files,
# the AWS state, and the result of the step's probe (used by the checks).
import ast
import builtins
import importlib
import json
import linecache
import logging
import os
import shlex
import shutil
import sys
import traceback
import types
import uuid
import io
import decimal
import datetime

import practice_aws
import practice_net

HOME = '/home/learner'
MAX_OUTPUT = 200_000

_transcript = []
_size = [0]
# The console's variables are a real module named __main__, so tools that look
# their caller up there (unittest.main() finds the tests in it) work.
_main = types.ModuleType('__main__')
_repl = _main.__dict__
_env_keys = set()
# The environment as the worker started: a reset puts it back, so a variable set in
# one step's console (os.environ["OPS_DAYS"] = "30") doesn't leak into the next step
_BASE_ENV = dict(os.environ)


class _Stream(io.TextIOBase):
    def __init__(self, name):
        self.name = name

    def writable(self):
        return True

    def isatty(self):
        return False

    def write(self, s):
        if not isinstance(s, str):
            raise TypeError(f'write() argument must be str, not {type(s).__name__}')
        if not s or _size[0] > MAX_OUTPUT:
            return len(s)
        _size[0] += len(s)
        if _size[0] > MAX_OUTPUT:
            s = s[: max(0, len(s) - (_size[0] - MAX_OUTPUT))] + '\n... (output cut off after 200,000 characters)\n'
        if _transcript and _transcript[-1][0] == self.name:
            _transcript[-1][1] += s
        else:
            _transcript.append([self.name, s])
        return len(s)

    def flush(self):
        pass


def _say(stream, text):
    _transcript.append([stream, text if text.endswith('\n') else text + '\n'])


def _no_input(prompt=''):
    raise RuntimeError("input() can't wait for typing in the practice Python. "
                       "Put the value in a variable instead, like: name = 'Dana'")


TIPS = {
    'NameError': "Python doesn't know that name. Check the spelling (capitals count), and that the variable is created, "
                 "or the module imported, above the line that uses it.",
    'UnboundLocalError': 'The function changes this variable, so Python treats it as a new local one that has no value yet. '
                         'Pass it in as a parameter, or give it a value first inside the function.',
    'IndentationError': 'The spaces at the start of the lines don\'t line up. Lines inside an if, for or def need the same '
                        'indent: 4 spaces each.',
    'TabError': 'This file mixes tabs and spaces at the start of lines. Use 4 spaces everywhere.',
    'SyntaxError': "Python couldn't read this line. Look for a missing colon at the end of an if, for or def line, "
                   'a missing bracket or quote, or = where you meant ==.',
    'KeyError': 'The dictionary has no such key. Print the dictionary, or its .keys(), to see what\'s there. '
                'd.get("name") returns None instead of failing.',
    'IndexError': 'The list is shorter than you think. Lists start at 0, so the last of 3 items is [2], or [-1].',
    'TypeError': 'A value is the wrong type for what you\'re doing with it: often text where a number was expected '
                 '(int() and float() convert), or a missing argument in a function call.',
    'ValueError': 'The type is right but the value isn\'t, like int("abc") or a date that doesn\'t match its format.',
    'AttributeError': 'This kind of value doesn\'t have that method or property. print(type(x)) shows what it really is; '
                      'a common cause is a variable that is None.',
    'ModuleNotFoundError': 'That module isn\'t installed here. The practice Python has the standard library and a pretend boto3, '
                           'the same as a Lambda function with no extra packages.',
    'ImportError': 'The module exists but doesn\'t have that name. Check the spelling after "import".',
    'ZeroDivisionError': 'Something was divided by zero, often an average of an empty list. Check the count first.',
    'FileNotFoundError': "There's no file with that name in this folder. import os; print(os.listdir()) shows what's here.",
    'RecursionError': 'A function keeps calling itself without stopping.',
    'JSONDecodeError': 'This text isn\'t valid JSON. Print it to see what you really got: often an error page or an empty string.',
    'ParamValidationError': 'boto3 checked the parameters before calling AWS. Parameter names are case-sensitive '
                            '(Bucket, not bucket), and lists must be lists: Values=["running"].',
    'ClientError': 'AWS answered with an error. The code in brackets says why; in your program it\'s '
                   'e.response["Error"]["Code"].',
    'Inexact': 'DynamoDB refused a number with more digits than it stores (38). A Decimal made from a float, like '
               'Decimal(0.1), carries all of the float\'s digits. Make it from text: Decimal("0.1") or Decimal(f"{x:.2f}").',
    'ThrottlingException': 'AWS is saying "slow down": too many requests in a short time. Wait, then try again, '
                           'a little longer after each failure.',
    'AccessDeniedException': "These credentials aren't allowed to make this call. Trying again won't help: "
                             'the permissions have to change.',
    'ValidationException': 'AWS refused the request itself, so sending it again gets the same answer. '
                           'The message says what to change.',
    'URLError': 'The request didn\'t get an answer: the name doesn\'t exist, the connection was refused, or it timed out. '
                'e.reason says which.',
    'HTTPError': 'The site answered, with an error status. e.code is the number, like 404 or 503.',
    'TimeoutError': 'Nothing answered in time.',
    'SSLCertVerificationError': 'The site\'s certificate failed the check: expired, or for a different name.',
    'QueueDoesNotExist': 'Amazon SQS found no such queue. QueueUrl must be the whole URL that get_queue_url() returns, '
                         'not the queue\'s name, and the client must be in the queue\'s Region.',
    'ReceiptHandleIsInvalid': 'To delete a message you need the ReceiptHandle from the receive that gave it to you, '
                              'not its MessageId: message["ReceiptHandle"].',
    'TooManyEntriesInBatchRequest': 'A batch call takes at most 10 entries. Send the list in slices of 10.',
    'MessageNotInflight': 'The visibility timeout of that message is already over, so there is nothing to change. '
                          'Receive it again to get a new receipt handle.',
    'InvalidAttributeName': 'Amazon SQS has no attribute with that name. Names are case-sensitive, like '
                            'VisibilityTimeout, QueueArn and ApproximateReceiveCount.',
    'InvalidAttributeValue': 'A queue attribute has a value Amazon SQS can\'t use: a number outside its range, or a '
                             'RedrivePolicy that isn\'t JSON text with the ARN (not the URL) of another queue in '
                             'deadLetterTargetArn.',
    'PracticeAccountError': 'This is a limit of the practice account, not of real AWS.',
}


def _user_frame(filename):
    return filename.startswith(HOME) or filename.startswith('<console') or not filename.startswith(('/', '<'))


def _trim(te):
    while te is not None:
        frames = [f for f in te.stack if _user_frame(f.filename)]
        te.stack = traceback.StackSummary.from_list(frames)
        if te.__cause__ is not None:
            _trim(te.__cause__)
        te = te.__context__ if te.__cause__ is None else None


def _tip_for(e):
    for cls in type(e).__mro__:
        if cls.__name__ in TIPS:
            return TIPS[cls.__name__]
    if isinstance(e, practice_aws.ClientError):
        return TIPS['ClientError']
    return None


def _tip_for_error(e):
    # "python ops/report.py": the package is right here, but the search path starts in ops/
    if isinstance(e, ModuleNotFoundError) and e.name and '.' not in e.name and HOME not in sys.path and (
            os.path.isdir(os.path.join(HOME, e.name)) or os.path.isfile(os.path.join(HOME, e.name + '.py'))):
        return (f'{e.name} is in the folder you are in, but "python FOLDER/FILE.py" puts the file\'s own folder first on '
                'the search path, not that one. Run the file as a module from here: python -m with dots and no .py, '
                'like python -m ops.report.')
    return _tip_for(e)


def _report(e):
    te = traceback.TracebackException.from_exception(e)
    _trim(te)
    text = ''.join(te.format()).replace(HOME + '/', '')
    _say('err', text)
    tip = _tip_for_error(e)
    if tip:
        _say('tip', f'Tip: {tip}')
    line = None
    if isinstance(e, SyntaxError):
        line = e.lineno
    else:
        frames = [f for f in traceback.extract_tb(e.__traceback__) if _user_frame(f.filename)]
        if frames:
            line = frames[-1].lineno
    return {'type': type(e).__name__, 'message': str(e), 'line': line}


def _plain(value, depth=0):
    """Turn Python values into JSON for the checks."""
    if depth > 40:
        return repr(value)
    if value is None or isinstance(value, (bool, int, str)):
        return value
    if isinstance(value, float):
        return value if value == value and value not in (float('inf'), float('-inf')) else repr(value)
    if isinstance(value, decimal.Decimal):
        return {'$decimal': str(value)}
    if isinstance(value, (datetime.datetime, datetime.date)):
        return value.isoformat()
    if isinstance(value, dict):
        return {str(k): _plain(v, depth + 1) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_plain(v, depth + 1) for v in value]
    if isinstance(value, (set, frozenset)):
        return sorted((_plain(v, depth + 1) for v in value), key=repr)
    if isinstance(value, bytes):
        return value.decode('utf-8', 'replace')
    if isinstance(value, BaseException):
        return {'$error': type(value).__name__, 'message': str(value)}
    return {'$repr': repr(value)[:500], 'type': type(value).__name__}


def _forget_user_modules():
    for name, mod in list(sys.modules.items()):
        f = getattr(mod, '__file__', None) or ''
        if f.startswith(HOME) and mod is not _main:
            del sys.modules[name]
    importlib.invalidate_caches()


def _files():
    out = {}
    for root, dirs, names in os.walk(HOME):
        dirs[:] = [d for d in dirs if d != '__pycache__' and not d.startswith('.')]
        for n in names:
            path = os.path.join(root, n)
            rel = os.path.relpath(path, HOME)
            try:
                if os.path.getsize(path) > 300_000:
                    out[rel] = None
                    continue
                with open(path, encoding='utf-8') as f:
                    out[rel] = f.read()
            except (UnicodeDecodeError, OSError):
                out[rel] = None
    return out


def _write_files(files):
    for rel, text in (files or {}).items():
        path = os.path.join(HOME, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)
        linecache.checkcache(path)
        linecache.checkcache(rel)


def _begin():
    _transcript.clear()
    _size[0] = 0
    os.chdir(HOME)
    if HOME not in sys.path:
        sys.path.insert(0, HOME)


def _reset_logging():
    """A new Python process starts with no log handlers and the root logger at WARNING."""
    root = logging.getLogger()
    for h in list(root.handlers):
        root.removeHandler(h)
    root.setLevel(logging.WARNING)
    logging.disable(logging.NOTSET)
    for logger in list(logging.Logger.manager.loggerDict.values()):
        if isinstance(logger, logging.Logger):
            for h in list(logger.handlers):
                logger.removeHandler(h)
            logger.setLevel(logging.NOTSET)
            logger.propagate = True
            logger.disabled = False


class _LambdaLogHandler(logging.Handler):
    """What the Lambda Python runtime adds to the root logger (text log format):
    [LEVEL] <UTC time> <request ID> <message>, at WARNING unless the code sets a level."""

    request_id = ''

    def emit(self, record):
        try:
            when = datetime.datetime.fromtimestamp(record.created, datetime.timezone.utc)
            stamp = when.strftime('%Y-%m-%dT%H:%M:%S.') + f'{when.microsecond // 1000:03d}Z'
            text = record.getMessage()
            if record.exc_info:
                te = traceback.TracebackException(*record.exc_info)
                _trim(te)
                text += '\n' + ''.join(te.format()).rstrip('\n').replace(HOME + '/', '')
            _say('out', f'[{record.levelname}]\t{stamp}\t{self.request_id}\t{text}')
        except Exception:  # noqa: BLE001 - a bad log call must not stop the function
            self.handleError(record)


def _execute(code, ns):
    """Run code; returns (error info or None, exit code)."""
    try:
        exec(code, ns)
        return None, 0
    except SystemExit as e:
        if e.code is None or e.code == 0:
            return None, 0
        if isinstance(e.code, int):
            return None, e.code
        _say('err', str(e.code))
        return None, 1
    except BaseException as e:  # noqa: BLE001 - every learner error is reported, not raised
        return _report(e), 1


def _probe(expr, ns):
    if not expr:
        return None
    # Copy each chunk: printing appends to the last one, which would leak the probe's output into the run's
    saved, saved_size = [list(chunk) for chunk in _transcript], _size[0]
    local = dict(ns)
    try:
        try:
            code = compile(expr, '<probe>', 'eval')
            value = eval(code, local)
        except SyntaxError:
            exec(compile(expr, '<probe>', 'exec'), local)
            value = local.get('RESULT')
        return {'value': _plain(value)}
    except BaseException as e:  # noqa: BLE001
        return {'error': type(e).__name__, 'message': str(e)}
    finally:
        _transcript[:] = saved
        _size[0] = saved_size


class LambdaContext:
    """The context object Lambda passes as the second argument."""

    def __init__(self, name='practice-function', timeout=30, memory=128):
        acct = practice_aws.STATE.get('account', '111122223333')
        region = practice_aws.STATE.get('region', 'us-east-1')
        self.function_name = name
        self.function_version = '$LATEST'
        self.invoked_function_arn = f'arn:aws:lambda:{region}:{acct}:function:{name}'
        self.memory_limit_in_mb = str(memory)
        self.aws_request_id = str(uuid.uuid4())
        self.log_group_name = f'/aws/lambda/{name}'
        self.log_stream_name = datetime.date.today().strftime('%Y/%m/%d') + '/[$LATEST]' + uuid.uuid4().hex
        self._deadline = __import__('time').time() + timeout

    def get_remaining_time_in_millis(self):
        return max(0, int((self._deadline - __import__('time').time()) * 1000))

    def __repr__(self):
        return f'<LambdaContext function_name={self.function_name} aws_request_id={self.aws_request_id}>'


def _invoke(ns, invoke):
    import time
    handler_name = invoke.get('handler', 'lambda_handler')
    fn = ns.get(handler_name)
    if not callable(fn):
        _say('err', f"Handler '{handler_name}' missing: the file needs a function named {handler_name}(event, context).")
        return {'error': {'type': 'Runtime.HandlerNotFound', 'message': f'Handler {handler_name} missing'}}
    ctx = LambdaContext(invoke.get('function', 'practice-function'), invoke.get('timeout', 30))
    _LambdaLogHandler.request_id = ctx.aws_request_id
    # invoke = {'sqs': {'queue', 'batchSize', 'reportBatchItemFailures'}}: the event is the next batch of the
    # practice queue, and afterwards the queue is treated the way Lambda's event source mapping treats it
    source, batch = invoke.get('sqs'), None
    if source:
        batch = practice_aws.sqs_begin(source['queue'], source.get('batchSize', 10))
        if batch['waited']:
            _say('info', f"Practice clock: {batch['waited']} seconds later, the messages left on the queue are visible again.")
        if batch['deadLettered']:
            n = len(batch['deadLettered'])
            _say('info', f"Amazon SQS moved {n} message{'s' if n != 1 else ''} to the dead-letter queue: "
                         'received too many times without being deleted.')
        if batch['event'] is None:
            _say('info', f"The queue {source['queue']} is empty, so Lambda has nothing to invoke the function with. "
                         '"Reset the practice account" fills it again.')
            return {'skipped': True, 'sqs': {'batch': 0, 'deadLettered': batch['deadLettered'], 'waited': batch['waited']}}
        n = len(batch['messages'])
        _say('info', f"Lambda took {n} message{'s' if n != 1 else ''} from {source['queue']} "
                     f"(batch size {source.get('batchSize', 10)}) and invokes the function with them:")
    event = json.loads(json.dumps(batch['event'] if batch else invoke.get('event', {})))
    _say('info', f'START RequestId: {ctx.aws_request_id} Version: $LATEST')
    started = time.perf_counter()
    out = {}
    try:
        response = fn(event, ctx)
        try:
            text = json.dumps(response, indent=2)
            out['response'] = json.loads(text)
        except (TypeError, ValueError) as e:
            out['error'] = {'type': 'Runtime.MarshalError', 'message': f'Unable to marshal response: {e}'}
            text = None
    except BaseException as e:  # noqa: BLE001
        out['error'] = _report(e)
        text = None
    took = (time.perf_counter() - started) * 1000
    _say('info', f'END RequestId: {ctx.aws_request_id}')
    _say('info', f'REPORT RequestId: {ctx.aws_request_id}\tDuration: {took:.2f} ms\tMemory Size: 128 MB')
    if took > invoke.get('timeout', 30) * 1000:
        _say('err', f"Task timed out after {invoke.get('timeout', 30):.2f} seconds")
        out['error'] = {'type': 'Sandbox.Timedout', 'message': 'Task timed out'}
    if 'error' in out:
        err = out['error']
        _say('info', 'Response:\n' + json.dumps({'errorMessage': err['message'], 'errorType': err['type']}, indent=2))
        if err['type'] == 'Runtime.MarshalError':
            _say('tip', 'Tip: Lambda turns the return value into JSON, and JSON has no Decimal, datetime or set. '
                        'Convert them first, e.g. float(amount) or str(when).')
    else:
        _say('info', 'Response:\n' + text)
    if batch:
        done = practice_aws.sqs_finish(batch, out.get('response'), out.get('error'), source.get('reportBatchItemFailures', True))
        n, kept = len(batch['messages']), len(done['returned'])
        again = f"visible again after the queue's visibility timeout ({practice_aws.STATE['sqs'][source['queue']]['attrs']['VisibilityTimeout']} seconds)"
        if done['outcome'] == 'success':
            _say('info', f"Lambda took that as success for the whole batch and deleted {'all ' if n > 1 else ''}{n} message{'s' if n != 1 else ''} from the queue.")
        elif done['outcome'] == 'partial':
            _say('info', f"Lambda deleted {n - kept} message{'s' if n - kept != 1 else ''}. The {kept} in batchItemFailures "
                         f"stay{'s' if kept == 1 else ''} on the queue, {again}.")
        elif done['outcome'] == 'failure':
            _say('info', f"The function failed, so Lambda deleted nothing: all {n} messages stay on the queue, {again}.")
        else:
            _say('info', f"Lambda can't use that response ({done['why']}), so it counts the whole batch as failed: "
                         f"all {n} messages stay on the queue, {again}.")
        out['sqs'] = {'batch': n, 'messageIds': [m['id'] for m in batch['messages']], 'bodies': [m['body'] for m in batch['messages']],
                      'waited': batch['waited'], 'deadLettered': batch['deadLettered'], **done}
    return out


def run_file(path, probe=None, invoke=None, argv=None, script_folder=False):
    _begin()
    _forget_user_modules()
    full = os.path.join(HOME, path)
    try:
        with open(full, encoding='utf-8') as f:
            source = f.read()
    except FileNotFoundError:
        _say('err', f"python: can't open file '{path}': [Errno 2] No such file or directory")
        return {'error': {'type': 'FileNotFoundError', 'message': path, 'line': None}, 'exitCode': 2}
    linecache.checkcache(path)
    _reset_logging()
    module_name = os.path.splitext(os.path.basename(path))[0] if invoke else '__main__'
    module = types.ModuleType(module_name)
    ns = module.__dict__
    ns.update({'__file__': full, '__builtins__': builtins})
    sys.argv = [path, *(argv or [])]
    try:
        code = compile(source, path, 'exec')
    except SyntaxError as e:
        return {'error': _report(e), 'exitCode': 1}
    if invoke:
        _LambdaLogHandler.request_id = ''
        logging.getLogger().addHandler(_LambdaLogHandler())
    sys.modules[module_name] = module  # unittest.main() loads the tests from sys.modules['__main__']
    # "python ops/report.py": Python puts the script's own folder first on sys.path, not the
    # folder you are in, so that script can't import the ops package, as on a real computer
    folder = os.path.dirname(full) if script_folder else HOME
    saved_path = list(sys.path)
    if folder != HOME:
        sys.path[:] = [folder] + [p for p in saved_path if p not in (HOME, '', '.')]
    try:
        error, exit_code = _execute(code, ns)
        result = {'error': error, 'exitCode': exit_code}
        if invoke and error is None:
            result['invoke'] = _invoke(ns, invoke)
    finally:
        sys.path[:] = saved_path
        sys.modules.pop(module_name, None)
        sys.modules['__main__'] = _main
    _repl.clear()
    _repl.update(ns)
    _repl['__name__'] = '__main__'
    result['probe'] = _probe(probe, ns)
    # The invocation is over: console lines typed next are plain Python again
    root = logging.getLogger()
    for h in [h for h in root.handlers if isinstance(h, _LambdaLogHandler)]:
        root.removeHandler(h)
    return result


# A command line typed above an editor, run the way a terminal would run it:
#   python file.py ARGS | python -m module ARGS | NAME ARGS
# NAME is a console script of the folder's own pyproject.toml ([project.scripts]),
# as if "pip install -e ." had run. NAME=value words in front set environment
# variables for this run only. No pipes, redirections or several commands.
_SHELL_ONLY = ('|', '>', '<', ';', '&&', '||', '&', '$(', '`')


def _console_scripts():
    """{name: 'module:attr'} from pyproject.toml, or (None, why) when there is none to use."""
    import tomllib
    try:
        with open(os.path.join(HOME, 'pyproject.toml'), 'rb') as f:
            data = tomllib.load(f)
    except FileNotFoundError:
        return None, 'There is no pyproject.toml in this folder, so nothing is installed.'
    except tomllib.TOMLDecodeError as e:
        return None, f'pip would stop here: pyproject.toml is not valid TOML ({e}).'
    scripts = (data.get('project') or {}).get('scripts')
    if not isinstance(scripts, dict):
        return {}, None
    return scripts, None


# Programs a learner may type out of habit, which no pyproject.toml here makes
_TERMINAL_ONLY = {'cd', 'ls', 'echo', 'cat', 'source', 'sudo', 'aws', 'git', 'mkdir', 'rm', 'cp', 'mv', 'touch', 'export',
                  'deactivate', 'pipx', 'uv', 'poetry', 'zip', 'unzip', 'which', 'pwd', 'clear', 'exit', 'env', 'set'}


def _not_found(name, why):
    _say('err', f'{name}: command not found')
    result = _tip_not_found(name, why)
    _say('info', '(exit status 127)')
    return result


def _tip_not_found(name, why):
    if name in ('pip', 'pip3'):
        _say('tip', 'Tip: the practice command line has no pip. It acts as if "pip install -e ." had already run in this '
                    'folder, so type the command itself (like "ops --help"). pip runs in your own terminal, in the Build step.')
        return {'error': None, 'exitCode': 127}
    if name == 'pytest':
        _say('tip', 'Tip: the practice command line has no pytest. "python -m unittest -v" runs the same tests here.')
        return {'error': None, 'exitCode': 127}
    if name in _TERMINAL_ONLY:
        _say('tip', 'Tip: the practice command line only runs Python: "python FILE.py ...", "python -m MODULE ..." '
                    'and the commands in this folder\'s pyproject.toml. Use your own terminal for the rest.')
        return {'error': None, 'exitCode': 127}
    _say('tip', 'Tip: ' + (why or f'pyproject.toml has no "{name}" under [project.scripts], so installing this folder '
                                  f'would not create that command. A line like {name} = "package.module:function" does.'))
    return {'error': None, 'exitCode': 127}


def _strip_comment(command):
    """Like bash: a # at the start of a word, outside quotes, starts a comment to the end of the line."""
    quote, i = None, 0
    while i < len(command):
        c = command[i]
        if c == '\\' and quote != "'":
            i += 2  # the next character is escaped
            continue
        if quote:
            if c == quote:
                quote = None
        elif c in '\'"':
            quote = c
        elif c == '#' and (i == 0 or command[i - 1] in ' \t'):
            return command[:i]
        i += 1
    return command


def run_command(command, probe=None):
    try:
        words = shlex.split(_strip_comment(command))
    except ValueError:
        _begin()
        _say('err', 'The command line has a quote that is never closed.')
        return {'error': None, 'exitCode': 2, 'probe': _probe(probe, _repl)}
    env = {}
    while words and '=' in words[0] and words[0].split('=', 1)[0].isidentifier():
        key, value = words.pop(0).split('=', 1)
        env[key] = value
    if any(w in _SHELL_ONLY or w.startswith(_SHELL_ONLY) for w in words):
        _begin()
        _say('err', 'The practice command line runs one program: no pipes (|), redirections (>), ; or &&.')
        return {'error': None, 'exitCode': 2, 'probe': _probe(probe, _repl)}
    saved = {k: os.environ.get(k) for k in env}
    os.environ.update(env)
    try:
        result = _run_words(words, None)
    finally:
        for k, v in saved.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
    # The probe runs after the command, in the environment the terminal has again
    result['probe'] = _probe(probe, result.pop('_ns', _repl))
    return result


def _run_words(words, probe):
    if not words:
        _begin()
        return {'error': None, 'exitCode': 0, 'probe': _probe(probe, _repl)}
    program, args = words[0], words[1:]
    if program in ('python', 'python3'):
        if args and args[0] == '-m' and len(args) > 1:
            return _run_module(args[1], args[2:], probe)
        if args and not args[0].startswith('-'):
            result = run_file(args[0], probe, argv=args[1:], script_folder=True)
            if result.get('exitCode'):
                _say('info', f"(exit status {result['exitCode']})")
            return result
        _begin()
        _say('err', 'The practice command line runs "python FILE.py ..." or "python -m MODULE ...". '
                    'For Python typed line by line, use the console below.')
        return {'error': None, 'exitCode': 2, 'probe': _probe(probe, _repl)}
    _begin()
    _forget_user_modules()
    scripts, why = _console_scripts()
    target = (scripts or {}).get(program)
    if not isinstance(target, str):
        result = _not_found(program, why)
        result['probe'] = _probe(probe, _repl)
        return result
    module_name, colon, attr = (part.strip() for part in target.partition(':'))
    dotted = lambda text: bool(text) and all(p.isidentifier() for p in text.split('.'))
    if not (colon and dotted(module_name) and dotted(attr)):
        _say('err', f'pip would refuse the entry point "{target}": it must be "module:function", like "ops.cli:main" '
                    '(dots between folder and file, a colon before the function, no .py and no brackets).')
        _say('info', '(exit status 1)')
        return {'error': None, 'exitCode': 1, 'probe': _probe(probe, _repl)}
    # What pip writes for a console script: import the object, call it with no arguments, exit with what it returns
    path = os.path.join(HOME, '.venv', 'bin', program)
    first = attr.split('.')[0]
    code = f'import sys\nfrom {module_name} import {first}\nsys.exit({attr}())\n'
    linecache.cache[path] = (len(code), None, code.splitlines(True), path)
    result = _run_main(compile(code, path, 'exec'), [program, *args], probe)
    return result


def _run_module(name, args, probe):
    _begin()
    _forget_user_modules()
    import runpy
    try:
        # What python -m itself does first, with its own messages ("No module named ...", "... is a package
        # and cannot be directly executed", "Try using 'ops.report' instead of 'ops.report.py' ...")
        runpy._get_module_details(name, runpy._Error)
    except runpy._Error as e:
        _say('err', f'python: {e}')
        if 'cannot be directly executed' in str(e):
            _say('tip', 'Tip: python -m runs a package only when it has a __main__.py, the file python -m runs.')
        else:
            _say('tip', 'Tip: -m takes a module name, not a file: no .py, and dots between a folder and the file in it '
                        '(python -m ops.report for ops/report.py). It is looked for from the folder you are in.')
        _say('info', '(exit status 1)')
        return {'error': None, 'exitCode': 1, 'probe': _probe(probe, _repl)}
    except Exception:  # noqa: BLE001
        pass  # an error inside the package's own code: running it below shows it with its traceback
    code = compile(f'import runpy as _runpy\n_runpy.run_module({name!r}, run_name="__main__", alter_sys=True)\n',
                   '<python -m>', 'exec')
    # While the module is being found, sys.argv[0] is "-m"; runpy then puts the module's file there
    return _run_main(code, ['-m', *args], probe)


def _run_main(code, argv, probe):
    _reset_logging()
    module = types.ModuleType('__main__')
    ns = module.__dict__
    ns['__builtins__'] = builtins
    sys.argv = list(argv)
    sys.modules['__main__'] = module
    try:
        error, exit_code = _execute(code, ns)
    finally:
        sys.modules['__main__'] = _main
    if exit_code:
        _say('info', f'(exit status {exit_code})')
    return {'error': error, 'exitCode': exit_code, 'probe': _probe(probe, ns), '_ns': ns}


def run_cell(source, probe=None):
    _begin()
    name = '<console>'
    linecache.cache[name] = (len(source), None, source.splitlines(True), name)
    try:
        tree = ast.parse(source, name, 'exec')
    except SyntaxError as e:
        return {'error': _report(e), 'exitCode': 1, 'probe': _probe(probe, _repl)}
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    error, exit_code = _execute(compile(tree, name, 'exec'), _repl)
    if error is None and last is not None:
        try:
            value = eval(compile(last, name, 'eval'), _repl)
            if value is not None:
                _repl['_'] = value
                _say('out', repr(value))
        except SystemExit as e:  # e.g. unittest.main() as the last line: it ends by exiting
            exit_code = int(e.code) if isinstance(e.code, int) else 0 if e.code is None else 1
        except BaseException as e:  # noqa: BLE001
            error, exit_code = _report(e), 1
    return {'error': error, 'exitCode': exit_code, 'probe': _probe(probe, _repl)}


def reset(scenario):
    scenario = scenario or {}
    os.chdir('/')
    shutil.rmtree(HOME, ignore_errors=True)
    os.makedirs(HOME)
    os.chdir(HOME)
    _write_files(scenario.get('files'))
    for k in _env_keys:
        os.environ.pop(k, None)
    _env_keys.clear()
    for k in [k for k in os.environ if k not in _BASE_ENV]:
        del os.environ[k]
    os.environ.update(_BASE_ENV)
    for k, v in (scenario.get('env') or {}).items():
        os.environ[k] = str(v)
        _env_keys.add(k)
    os.environ['AWS_DEFAULT_REGION'] = (scenario.get('aws') or {}).get('region', 'us-east-1')
    # The clock first: the queues of the pretend account are filled at the time it shows
    practice_net.reset(scenario.get('web'), scenario.get('certs'))
    practice_aws.reset(scenario.get('aws'))
    _forget_user_modules()
    _reset_logging()
    _repl.clear()
    _repl.update({'__name__': '__main__', '__builtins__': builtins})
    if scenario.get('setup'):
        _begin()
        exec(compile(scenario['setup'], '<setup>', 'exec'), _repl)
        _transcript.clear()


def handle(raw):
    req = json.loads(raw)
    op = req.get('op')
    if op == 'reset':
        reset(req.get('scenario'))
        return json.dumps({'ok': True})
    _write_files(req.get('files'))
    if op == 'run' and req.get('command'):
        result = run_command(req['command'], req.get('probe'))
    elif op == 'run':
        result = run_file(req['path'], req.get('probe'), req.get('invoke'))
    elif op == 'cell':
        result = run_cell(req['source'], req.get('probe'))
    else:
        return json.dumps({'error': {'type': 'BadRequest', 'message': f'unknown op {op}'}})
    out_text = ''.join(t for s, t in _transcript if s == 'out')
    err_text = ''.join(t for s, t in _transcript if s == 'err')
    result.update({
        'transcript': [{'stream': s, 'text': t} for s, t in _transcript],
        'stdout': out_text,
        'stderr': err_text,
        'files': _files(),
        'aws': practice_aws.snapshot(),
        'web': practice_net.snapshot(),
    })
    return json.dumps(result, default=lambda v: _plain(v))


def install():
    sys.stdout = _Stream('out')
    sys.stderr = _Stream('err')
    builtins.input = _no_input
    practice_net.install()
    practice_aws.install()
    helper = types.ModuleType('practice')
    helper.__dict__.update(context=LambdaContext, aws=practice_aws, net=practice_net, files=_files,
                           PracticeAccountError=practice_aws.PracticeAccountError)
    sys.modules['practice'] = helper
    sys.modules['__main__'] = _main
    os.makedirs(HOME, exist_ok=True)
    os.chdir(HOME)
    if HOME not in sys.path:
        sys.path.insert(0, HOME)
