# A pretend AWS account for the practice Python, shaped like boto3: the same
# client names, method names, parameters, responses and errors as the real
# thing, for the services the tutorials use (with a stand-in for a foundation
# model behind bedrock-runtime, and Lambda's way of feeding a function from an
# SQS queue). Nothing leaves the browser.
#
# install() registers boto3, botocore and boto3.dynamodb.conditions in
# sys.modules; reset(scenario) loads the account from a step's scenario;
# snapshot() hands the state back to JavaScript for the task checks.
import copy
import datetime as _dt
import decimal
import fnmatch
import hashlib
import io
import json
import re
import sys
import time
import types
import urllib.parse
import uuid

UTC = _dt.timezone.utc
STATE = {}
CALLS = []

# ----------------------------------------------------------------------------
# botocore.exceptions
# ----------------------------------------------------------------------------


class BotoCoreError(Exception):
    fmt = 'An unspecified error occurred'

    def __init__(self, **kwargs):
        self.kwargs = kwargs
        super().__init__(self.fmt.format(**kwargs))


class ParamValidationError(BotoCoreError, ValueError):
    fmt = 'Parameter validation failed:\n{report}'


class NoCredentialsError(BotoCoreError):
    fmt = 'Unable to locate credentials'


class NoRegionError(BotoCoreError):
    fmt = 'You must specify a region.'


class EndpointConnectionError(BotoCoreError):
    fmt = 'Could not connect to the endpoint URL: "{endpoint_url}"'


class UnknownServiceError(BotoCoreError):
    fmt = 'Unknown service: \'{service_name}\'. Valid service names are: {known_service_names}'


class OperationNotPageableError(BotoCoreError):
    fmt = 'Operation cannot be paginated: {operation_name}'


class ClientError(Exception):
    def __init__(self, error_response, operation_name):
        self.response = error_response
        self.operation_name = operation_name
        err = error_response.get('Error', {})
        super().__init__(
            f"An error occurred ({err.get('Code', 'Unknown')}) when calling the "
            f"{operation_name} operation: {err.get('Message', 'Unknown')}"
        )


for _cls in (BotoCoreError, ParamValidationError, NoCredentialsError, NoRegionError,
             EndpointConnectionError, UnknownServiceError, OperationNotPageableError, ClientError):
    _cls.__module__ = 'botocore.exceptions'


class PracticeAccountError(RuntimeError):
    """Raised for real AWS features the practice account doesn't have."""


PracticeAccountError.__module__ = 'practice'

# One exception class per (service, error code), like botocore's error factory,
# so `except s3.exceptions.NoSuchKey` and `except ClientError` both work.
_MODELED = {
    's3': {'NoSuchKey', 'NoSuchBucket', 'BucketAlreadyExists', 'BucketAlreadyOwnedByYou', 'NoSuchUpload', 'InvalidObjectState'},
    'dynamodb': {'ConditionalCheckFailedException', 'ResourceNotFoundException', 'ProvisionedThroughputExceededException',
                 'TransactionCanceledException', 'ResourceInUseException'},
    'sns': {'NotFoundException', 'InvalidParameterException', 'AuthorizationErrorException'},
    'sts': {'ExpiredTokenException'},
    'sqs': {'BatchEntryIdsNotDistinct', 'BatchRequestTooLong', 'EmptyBatchRequest', 'InvalidAddress', 'InvalidAttributeName',
            'InvalidAttributeValue', 'InvalidBatchEntryId', 'InvalidIdFormat', 'InvalidMessageContents', 'InvalidSecurity',
            'MessageNotInflight', 'OverLimit', 'PurgeQueueInProgress', 'QueueDeletedRecently', 'QueueDoesNotExist',
            'QueueNameExists', 'ReceiptHandleIsInvalid', 'RequestThrottled', 'ResourceNotFoundException',
            'TooManyEntriesInBatchRequest', 'UnsupportedOperation'},
    'bedrock-runtime': {'AccessDeniedException', 'InternalServerException', 'ModelErrorException', 'ModelNotReadyException',
                        'ModelTimeoutException', 'ResourceNotFoundException', 'ServiceUnavailableException',
                        'ThrottlingException', 'ValidationException'},
    'ec2': set(),  # EC2 models no error codes: everything is a plain ClientError
}
# Some error codes have a differently named class, e.g. SNS's "NotFound" is NotFoundException
_CODE_CLASS = {'NotFound': 'NotFoundException', 'InvalidParameter': 'InvalidParameterException',
               'AuthorizationError': 'AuthorizationErrorException'}
_exc_classes = {}


def _exc(service, code):
    name = _CODE_CLASS.get(code, code)
    if name not in _MODELED.get(service, set()):
        return ClientError
    key = (service, name)
    if key not in _exc_classes:
        cls = type(name, (ClientError,), {})
        cls.__module__ = 'botocore.errorfactory'
        _exc_classes[key] = cls
    return _exc_classes[key]


class _Exceptions:
    def __init__(self, service):
        self._service = service
        self.ClientError = ClientError

    def __getattr__(self, name):
        if name in _MODELED.get(self._service, set()):
            return _exc(self._service, name)
        raise AttributeError(f"'{CLASS_NAMES.get(self._service, self._service)}Exceptions' object has no attribute '{name}'")


def _pascal(op):
    return ''.join(p.capitalize() if p not in ('v2',) else 'V2' for p in op.split('_'))


def _fail(service, op, code, message, status=400):
    raise _exc(service, code)({
        'Error': {'Code': code, 'Message': message},
        'ResponseMetadata': {'RequestId': _request_id(), 'HTTPStatusCode': status, 'RetryAttempts': 0},
    }, _pascal(op))


# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------


def _request_id():
    return str(uuid.uuid4()).upper()


def _meta(status=200, content_type='text/xml;charset=UTF-8'):
    rid = _request_id()
    return {'RequestId': rid, 'HTTPStatusCode': status,
            'HTTPHeaders': {'x-amzn-requestid': rid, 'content-type': content_type}, 'RetryAttempts': 0}


def _time(value):
    if isinstance(value, _dt.datetime):
        return value if value.tzinfo else value.replace(tzinfo=UTC)
    return _dt.datetime.fromisoformat(str(value).replace('Z', '+00:00'))


def _now():
    return _dt.datetime.now(UTC).replace(microsecond=0)


def _tags_list(tags):
    return [{'Key': k, 'Value': v} for k, v in (tags or {}).items()]


def _account():
    return STATE.get('account', '111122223333')


# ----------------------------------------------------------------------------
# Clients
# ----------------------------------------------------------------------------

CLASS_NAMES = {'s3': 'S3', 'ec2': 'EC2', 'sts': 'STS', 'sns': 'SNS', 'sqs': 'SQS', 'dynamodb': 'DynamoDB', 'bedrock-runtime': 'BedrockRuntime'}
_CONTENT_TYPES = {'sqs': 'application/x-amz-json-1.0'}
KNOWN_SERVICES = sorted([
    'acm', 'apigateway', 'athena', 'autoscaling', 'bedrock', 'bedrock-agent', 'bedrock-runtime', 'ce', 'cloudformation', 'cloudfront', 'cloudtrail', 'cloudwatch',
    'codebuild', 'codecommit', 'codedeploy', 'codepipeline', 'cognito-idp', 'dynamodb', 'ec2', 'ecr', 'ecs', 'efs',
    'eks', 'elasticache', 'elbv2', 'events', 'firehose', 'glue', 'iam', 'kinesis', 'kms', 'lambda', 'logs',
    'organizations', 'rds', 'route53', 's3', 'scheduler', 'secretsmanager', 'ses', 'sesv2', 'sns', 'sqs', 'ssm',
    'stepfunctions', 'sts', 'xray',
])


def _check_params(service, op, spec, kwargs):
    allowed = spec.get('required', []) + spec.get('optional', [])
    problems = []
    for name in spec.get('required', []):  # botocore reports what's missing first, then what it doesn't know
        if name not in kwargs:
            problems.append(f'Missing required parameter in input: "{name}"')
    for name in kwargs:
        if name not in allowed:
            problems.append(f'Unknown parameter in input: "{name}", must be one of: {", ".join(allowed)}')
    for name, kind in spec.get('types', {}).items():
        if name in kwargs:
            value = kwargs[name]
            if kind == 'list' and not isinstance(value, (list, tuple)):
                problems.append(f"Invalid type for parameter {name}, value: {value!r}, type: {type(value)}, valid types: <class 'list'>, <class 'tuple'>")
            if kind == 'str' and not isinstance(value, str):
                problems.append(f"Invalid type for parameter {name}, value: {value!r}, type: {type(value)}, valid types: <class 'str'>")
            if kind == 'filters' and isinstance(value, (list, tuple)):
                for i, f in enumerate(value):
                    if not isinstance(f, dict) or 'Name' not in f:
                        problems.append(f'Missing required parameter in input: "Filters[{i}].Name"')
                    elif not isinstance(f.get('Values', []), (list, tuple)):
                        problems.append(f"Invalid type for parameter Filters[{i}].Values, value: {f['Values']!r}, type: {type(f['Values'])}, valid types: <class 'list'>, <class 'tuple'>")
            # The kinds below word the value as botocore does: the value itself, not its repr
            if kind == 'int' and not isinstance(value, int):
                problems.append(f"Invalid type for parameter {name}, value: {value}, type: {type(value)}, valid types: <class 'int'>")
            if kind == 'text' and not isinstance(value, str):
                problems.append(f"Invalid type for parameter {name}, value: {value}, type: {type(value)}, valid types: <class 'str'>")
            if kind in ('strings', 'entries') and not isinstance(value, (list, tuple)):
                problems.append(f"Invalid type for parameter {name}, value: {value}, type: {type(value)}, valid types: <class 'list'>, <class 'tuple'>")
            elif kind == 'strings':
                problems += [f"Invalid type for parameter {name}[{i}], value: {v}, type: {type(v)}, valid types: <class 'str'>"
                             for i, v in enumerate(value) if not isinstance(v, str)]
            if kind == 'strmap' and not isinstance(value, dict):
                problems.append(f"Invalid type for parameter {name}, value: {value}, type: {type(value)}, valid types: <class 'dict'>")
            elif kind == 'strmap':
                problems += [f"Invalid type for parameter {name}.{k}, value: {v}, type: {type(v)}, valid types: <class 'str'>"
                             for k, v in value.items() if not isinstance(v, str)]
    for name, members in spec.get('entries', {}).items():
        # A list of structures: {'required': [...], 'optional': [...], 'types': {member: 'text' | 'int'}}
        if not isinstance(kwargs.get(name), (list, tuple)):
            continue
        allowed_here = members['required'] + members.get('optional', [])
        for i, entry in enumerate(kwargs[name]):
            if not isinstance(entry, dict):
                problems.append(f"Invalid type for parameter {name}[{i}], value: {entry}, type: {type(entry)}, valid types: <class 'dict'>")
                continue
            problems += [f'Missing required parameter in {name}[{i}]: "{m}"' for m in members['required'] if m not in entry]
            for key, v in entry.items():
                if key not in allowed_here:
                    problems.append(f'Unknown parameter in {name}[{i}]: "{key}", must be one of: {", ".join(allowed_here)}')
                elif members.get('types', {}).get(key) == 'text' and not isinstance(v, str):
                    problems.append(f"Invalid type for parameter {name}[{i}].{key}, value: {v}, type: {type(v)}, valid types: <class 'str'>")
                elif members.get('types', {}).get(key) == 'int' and not isinstance(v, int):
                    problems.append(f"Invalid type for parameter {name}[{i}].{key}, value: {v}, type: {type(v)}, valid types: <class 'int'>")
    if problems:
        raise ParamValidationError(report='\n'.join(problems))


class _Paginator:
    def __init__(self, client, op, spec):
        self._client, self._op, self._spec = client, op, spec

    def paginate(self, **kwargs):
        return _PageIterator(self._client, self._op, self._spec, kwargs)


class _PageIterator:
    def __init__(self, client, op, spec, kwargs):
        self._client, self._op, self._spec = client, op, spec
        self._config = kwargs.pop('PaginationConfig', {}) or {}
        self._kwargs = kwargs

    def __iter__(self):
        token_in, token_out, limit_key = self._spec['paginate']
        kwargs = dict(self._kwargs)
        if self._config.get('PageSize'):
            kwargs[limit_key] = self._config['PageSize']
        if self._config.get('StartingToken'):
            kwargs[token_in] = self._config['StartingToken']
        while True:
            page = getattr(self._client, self._op)(**kwargs)
            yield page
            token = page.get(token_out)
            if not token:
                return
            kwargs[token_in] = token

    def build_full_result(self):
        result_key = self._spec['result']
        merged = {result_key: []}
        for page in self:
            merged[result_key].extend(page.get(result_key, []))
        return merged

    def search(self, expression):
        raise PracticeAccountError('The practice account doesn\'t support paginator.search(). Loop over the pages instead: for page in paginator.paginate(...)')


class _Client:
    def __init__(self, service, region, config=None):
        if service not in SERVICES:
            if service in KNOWN_SERVICES:
                raise PracticeAccountError(
                    f"The practice AWS account doesn't include {service}. "
                    f"It has: {', '.join(sorted(SERVICES))}.")
            raise UnknownServiceError(service_name=service, known_service_names=', '.join(KNOWN_SERVICES))
        self._service = service
        self._region = region
        self._ops = SERVICES[service]
        self.exceptions = _Exceptions(service)
        self.meta = types.SimpleNamespace(
            region_name=region, config=config,
            service_model=types.SimpleNamespace(service_name=service),
            endpoint_url=f'https://{service}.{region}.amazonaws.com')

    def __repr__(self):
        return f'<botocore.client.{CLASS_NAMES[self._service]} object at 0x{id(self):x}>'

    def __getattr__(self, name):
        if name.startswith('_'):
            raise AttributeError(name)
        if name not in self._ops:
            raise AttributeError(f"'{CLASS_NAMES[self._service]}' object has no attribute '{name}'")
        spec = self._ops[name]
        positional_ok = spec.get('positional')

        def call(*args, **kwargs):
            if args:
                if not positional_ok:
                    raise TypeError(f'{name}() only accepts keyword arguments.')
                kwargs = {**dict(zip(positional_ok, args)), **kwargs}
            if spec.get('unsupported'):
                raise PracticeAccountError(f"The practice AWS account doesn't support {self._service}.{name}(). {spec['unsupported']}")
            _check_params(self._service, name, spec, kwargs)
            _region_gate(self._service, self._region, name)
            CALLS.append({'service': self._service, 'op': name, 'region': self._region,
                          'params': {k: _summary(v) for k, v in kwargs.items()}})
            result = spec['fn'](self, **kwargs)
            if isinstance(result, dict) and spec.get('meta', True):
                retries = result.pop('_retries', 0)
                result['ResponseMetadata'] = _meta(spec.get('status', 200), spec.get('content_type') or _CONTENT_TYPES.get(
                    self._service, 'text/xml;charset=UTF-8'))
                result['ResponseMetadata']['RetryAttempts'] = retries
            return result

        call.__name__ = name
        return call

    def can_paginate(self, operation_name):
        return 'paginate' in self._ops.get(operation_name, {})

    def get_paginator(self, operation_name):
        spec = self._ops.get(operation_name)
        if not spec or 'paginate' not in spec:
            raise OperationNotPageableError(operation_name=operation_name)
        return _Paginator(self, operation_name, spec)

    def get_waiter(self, waiter_name):
        raise PracticeAccountError('The practice account has no waiters: everything it does finishes right away.')


def _summary(value):
    if isinstance(value, (bytes, bytearray)):
        return f'<{len(value)} bytes>'
    if isinstance(value, str) and len(value) > 300:
        return value[:300] + '…'
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    if isinstance(value, dict):
        return {k: _summary(v) for k, v in list(value.items())[:20]}
    if isinstance(value, (list, tuple)):
        return [_summary(v) for v in list(value)[:20]]
    return repr(value)[:300]


def _region_gate(service, region, op):
    if service in ('s3', 'sts'):
        return
    enabled = STATE.get('regions', [])
    if region in enabled:
        return
    if region in OPT_IN_REGIONS:
        _fail(service, op, 'AuthFailure', 'AWS was not able to validate the provided access credentials', 401)
    if region not in ALL_REGIONS:
        raise EndpointConnectionError(endpoint_url=f'https://{service}.{region}.amazonaws.com/')


ALL_REGIONS = [
    'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'ca-central-1', 'sa-east-1', 'eu-west-1', 'eu-west-2',
    'eu-west-3', 'eu-central-1', 'eu-north-1', 'ap-south-1', 'ap-northeast-1', 'ap-northeast-2', 'ap-northeast-3',
    'ap-southeast-1', 'ap-southeast-2', 'af-south-1', 'ap-east-1', 'me-south-1', 'eu-south-1',
]
OPT_IN_REGIONS = ['af-south-1', 'ap-east-1', 'me-south-1', 'eu-south-1']


# ----------------------------------------------------------------------------
# Paging
# ----------------------------------------------------------------------------


def _page(items, token, limit, default_limit=None):
    """One page of items. Tokens are just the start index, base-36 so they look opaque."""
    start = int(token, 36) if token else 0
    size = limit or default_limit or len(items) or 1
    chunk = items[start:start + size]
    nxt = start + size
    return chunk, (_token(nxt) if nxt < len(items) else None)


def _token(n):
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    s = ''
    while True:
        n, r = divmod(n, 36)
        s = digits[r] + s
        if not n:
            break
    return s


# ----------------------------------------------------------------------------
# STS
# ----------------------------------------------------------------------------


def _sts_identity(client):
    user = STATE.get('user', 'learner')
    return {'UserId': 'AIDAEXAMPLEUSERID1234', 'Account': _account(), 'Arn': f'arn:aws:iam::{_account()}:user/{user}'}


# ----------------------------------------------------------------------------
# EC2
# ----------------------------------------------------------------------------

STATE_CODES = {'pending': 0, 'running': 16, 'shutting-down': 32, 'terminated': 48, 'stopping': 64, 'stopped': 80}


def _ec2(client):
    return STATE.setdefault('ec2', {}).setdefault(client._region, {'instances': [], 'volumes': [], 'snapshots': [], 'addresses': []})


def _match_filters(service, op, obj, filters, getters):
    for f in filters or []:
        name, values = f['Name'], [str(v) for v in f.get('Values', [])]
        if name.startswith('tag:'):
            actual = [obj.get('tags', {}).get(name[4:])]
        elif name == 'tag-key':
            actual = list(obj.get('tags', {}).keys())
        elif name in getters:
            got = getters[name](obj)
            actual = got if isinstance(got, list) else [got]
        else:
            _fail(service, op, 'InvalidParameterValue', f"The filter '{name}' is invalid")
        if not any(a is not None and fnmatch.fnmatchcase(str(a), v) for a in actual for v in values):
            return False
    return True


def _instance_view(i, region):
    view = {
        'AmiLaunchIndex': 0,
        'ImageId': i.get('image', 'ami-0abcdef1234567890'),
        'InstanceId': i['id'],
        'InstanceType': i.get('type', 't3.micro'),
        'LaunchTime': _time(i.get('launched', '2026-01-05T09:00:00Z')),
        'Placement': {'AvailabilityZone': i.get('az', region + 'a'), 'Tenancy': 'default'},
        'PrivateIpAddress': i.get('privateIp', '10.0.1.10'),
        'State': {'Code': STATE_CODES[i.get('state', 'running')], 'Name': i.get('state', 'running')},
        'StateTransitionReason': (f"User initiated ({_time(i['stoppedAt']).strftime('%Y-%m-%d %H:%M:%S')} GMT)"
                                  if i.get('stoppedAt') else ''),
        'SubnetId': 'subnet-0a1b2c3d4e5f60718',
        'VpcId': 'vpc-0123456789abcdef0',
        'BlockDeviceMappings': [
            {'DeviceName': '/dev/xvda' if n == 0 else f'/dev/sd{chr(101 + n)}',
             'Ebs': {'AttachTime': _time(i.get('launched', '2026-01-05T09:00:00Z')), 'DeleteOnTermination': n == 0,
                     'Status': 'attached', 'VolumeId': v}}
            for n, v in enumerate(i.get('volumes', []))
        ],
    }
    if i.get('publicIp') and i.get('state', 'running') == 'running':
        view['PublicIpAddress'] = i['publicIp']
    if i.get('tags'):
        view['Tags'] = _tags_list(i['tags'])  # untagged instances have no 'Tags' key at all
    return view


def _ec2_describe_instances(client, Filters=None, InstanceIds=None, MaxResults=None, NextToken=None, DryRun=False):
    _dry(client, 'describe_instances', DryRun)
    getters = {'instance-state-name': lambda i: i.get('state', 'running'), 'instance-type': lambda i: i.get('type', 't3.micro'),
               'instance-id': lambda i: i['id'], 'availability-zone': lambda i: i.get('az', client._region + 'a')}
    found = [i for i in _ec2(client)['instances']
             if (not InstanceIds or i['id'] in InstanceIds) and _match_filters('ec2', 'describe_instances', i, Filters, getters)]
    for wanted in InstanceIds or []:
        if not any(i['id'] == wanted for i in _ec2(client)['instances']):
            _fail('ec2', 'describe_instances', 'InvalidInstanceID.NotFound', f"The instance ID '{wanted}' does not exist")
    chunk, token = _page(found, NextToken, MaxResults)
    out = {'Reservations': [{'Groups': [], 'Instances': [_instance_view(i, client._region)], 'OwnerId': _account(),
                             'ReservationId': 'r-' + hashlib.md5(i['id'].encode()).hexdigest()[:17]} for i in chunk]}
    if token:
        out['NextToken'] = token
    return out


def _volume_view(v, region):
    view = {
        'AvailabilityZone': v.get('az', region + 'a'),
        'CreateTime': _time(v.get('created', '2026-01-05T09:00:00Z')),
        'Encrypted': v.get('encrypted', True),
        'Size': v['size'],
        'SnapshotId': v.get('fromSnapshot', ''),
        'State': 'in-use' if v.get('instance') else 'available',
        'VolumeId': v['id'],
        'Iops': 3000 if v.get('type', 'gp3') == 'gp3' else max(100, v['size'] * 3),
        'VolumeType': v.get('type', 'gp3'),
        'MultiAttachEnabled': False,
        'Attachments': ([{'AttachTime': _time(v.get('created', '2026-01-05T09:00:00Z')), 'Device': v.get('device', '/dev/xvda'),
                          'InstanceId': v['instance'], 'State': 'attached', 'VolumeId': v['id'], 'DeleteOnTermination': False}]
                        if v.get('instance') else []),
    }
    if v.get('tags'):
        view['Tags'] = _tags_list(v['tags'])
    return view


def _ec2_describe_volumes(client, Filters=None, VolumeIds=None, MaxResults=None, NextToken=None, DryRun=False):
    _dry(client, 'describe_volumes', DryRun)
    getters = {'status': lambda v: 'in-use' if v.get('instance') else 'available', 'volume-type': lambda v: v.get('type', 'gp3'),
               'attachment.instance-id': lambda v: v.get('instance'), 'volume-id': lambda v: v['id'], 'size': lambda v: v['size']}
    found = [v for v in _ec2(client)['volumes']
             if (not VolumeIds or v['id'] in VolumeIds) and _match_filters('ec2', 'describe_volumes', v, Filters, getters)]
    chunk, token = _page(found, NextToken, MaxResults)
    out = {'Volumes': [_volume_view(v, client._region) for v in chunk]}
    if token:
        out['NextToken'] = token
    return out


def _public_snapshots(region):
    owners = [('137112412989', 'amazon'), ('099720109477', 'Canonical')]
    count = STATE.get('publicSnapshots', 0)
    out = []
    for n in range(count):
        owner, alias = owners[n % 2]
        sid = 'snap-0' + hashlib.md5(f'{region}{n}'.encode()).hexdigest()[:16]
        out.append({'id': sid, 'volume': 'vol-ffffffff', 'size': 8 + (n % 4) * 8, 'started': f'2025-{1 + n % 12:02d}-15T00:00:00Z',
                    'description': f'{alias} public image snapshot {n}', 'owner': owner, 'alias': alias})
    return out


def _snapshot_view(s):
    view = {
        'Description': s.get('description', ''),
        'Encrypted': s.get('encrypted', False),
        'OwnerId': s.get('owner', _account()),
        'Progress': '100%',
        'SnapshotId': s['id'],
        'StartTime': _time(s.get('started', '2026-01-05T09:00:00Z')),
        'State': 'completed',
        'VolumeId': s.get('volume', 'vol-ffffffff'),
        'VolumeSize': s['size'],
        'StorageTier': 'standard',
    }
    if s.get('alias'):
        view['OwnerAlias'] = s['alias']
    if s.get('tags'):
        view['Tags'] = _tags_list(s['tags'])
    return view


def _ec2_describe_snapshots(client, Filters=None, OwnerIds=None, SnapshotIds=None, RestorableByUserIds=None,
                            MaxResults=None, NextToken=None, DryRun=False):
    _dry(client, 'describe_snapshots', DryRun)
    mine = _ec2(client)['snapshots']
    pool = list(mine)
    if not OwnerIds:
        pool += _public_snapshots(client._region)  # without OwnerIds you also get every public snapshot you can see
    else:
        wanted = set(OwnerIds)
        pool = [s for s in mine if wanted & {'self', _account()}]
        pool += [s for s in _public_snapshots(client._region) if s['owner'] in wanted or s['alias'] in wanted]
    getters = {'status': lambda s: 'completed', 'volume-id': lambda s: s.get('volume'), 'owner-id': lambda s: s.get('owner', _account()),
               'snapshot-id': lambda s: s['id'], 'volume-size': lambda s: s['size']}
    found = [s for s in pool if (not SnapshotIds or s['id'] in SnapshotIds) and _match_filters('ec2', 'describe_snapshots', s, Filters, getters)]
    chunk, token = _page(found, NextToken, MaxResults)
    out = {'Snapshots': [_snapshot_view(s) for s in chunk]}
    if token:
        out['NextToken'] = token
    return out


def _ec2_describe_addresses(client, Filters=None, PublicIps=None, AllocationIds=None, DryRun=False):
    _dry(client, 'describe_addresses', DryRun)
    getters = {'domain': lambda a: 'vpc', 'instance-id': lambda a: a.get('instance'), 'public-ip': lambda a: a['ip'],
               'allocation-id': lambda a: a['id']}
    out = []
    for a in _ec2(client)['addresses']:
        if PublicIps and a['ip'] not in PublicIps:
            continue
        if AllocationIds and a['id'] not in AllocationIds:
            continue
        if not _match_filters('ec2', 'describe_addresses', a, Filters, getters):
            continue
        view = {'AllocationId': a['id'], 'Domain': 'vpc', 'PublicIp': a['ip'], 'PublicIpv4Pool': 'amazon',
                'NetworkBorderGroup': client._region}
        if a.get('instance'):
            view.update({'AssociationId': 'eipassoc-' + a['id'][9:], 'InstanceId': a['instance'],
                         'NetworkInterfaceId': 'eni-0' + a['id'][9:], 'PrivateIpAddress': '10.0.1.20'})
        if a.get('tags'):
            view['Tags'] = _tags_list(a['tags'])
        out.append(view)
    return {'Addresses': out}


def _ec2_describe_regions(client, RegionNames=None, AllRegions=False, Filters=None, DryRun=False):
    names = list(STATE.get('regions', ['us-east-1']))
    if AllRegions:
        names += [r for r in OPT_IN_REGIONS if r not in names]
    regions = [{'Endpoint': f'ec2.{r}.amazonaws.com', 'RegionName': r,
                'OptInStatus': 'not-opted-in' if r in OPT_IN_REGIONS and r not in STATE.get('regions', []) else 'opt-in-not-required'}
               for r in names if not RegionNames or r in RegionNames]
    return {'Regions': regions}


def _dry(client, op, dry):
    if dry:
        _fail('ec2', op, 'DryRunOperation', 'Request would have succeeded, but DryRun flag is set.', 412)


def _ec2_create_tags(client, Resources, Tags, DryRun=False):
    _dry(client, 'create_tags', DryRun)
    pools = _ec2(client)
    for rid in Resources:
        target = next((r for kind in ('instances', 'volumes', 'snapshots', 'addresses') for r in pools[kind] if r['id'] == rid), None)
        if target is None:
            prefix = rid.split('-')[0]
            kind = {'i': 'InvalidInstanceID', 'vol': 'InvalidVolume', 'snap': 'InvalidSnapshot', 'eipalloc': 'InvalidAllocationID'}.get(prefix, 'InvalidID')
            _fail('ec2', 'create_tags', f'{kind}.NotFound', f"The ID '{rid}' does not exist")
        for t in Tags:
            target.setdefault('tags', {})[t['Key']] = t.get('Value', '')
    return {}


# ----------------------------------------------------------------------------
# S3
# ----------------------------------------------------------------------------


class StreamingBody:
    def __init__(self, data):
        self._raw = io.BytesIO(data)
        self._amount = len(data)

    def read(self, amt=None):
        return self._raw.read(amt) if amt is not None else self._raw.read()

    def iter_lines(self, chunk_size=1024, keepends=False):
        for line in self._raw.read().splitlines(keepends):
            yield line

    def iter_chunks(self, chunk_size=1024):
        while True:
            chunk = self._raw.read(chunk_size)
            if not chunk:
                return
            yield chunk

    def close(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()

    def __iter__(self):
        return self.iter_chunks()

    def __repr__(self):
        return f'<botocore.response.StreamingBody object at 0x{id(self):x}>'


StreamingBody.__module__ = 'botocore.response'


def _bucket(op, name):
    buckets = STATE.setdefault('s3', {})
    if name not in buckets:
        _fail('s3', op, 'NoSuchBucket', 'The specified bucket does not exist', 404)
    return buckets[name]


def _obj(data, content_type='binary/octet-stream', metadata=None, modified=None):
    return {'data': data, 'type': content_type, 'meta': dict(metadata or {}), 'modified': modified or _now(),
            'etag': '"' + hashlib.md5(data).hexdigest() + '"'}


def _as_bytes(body):
    if body is None:
        return b''
    if isinstance(body, str):
        return body.encode('utf-8')
    if isinstance(body, (bytes, bytearray)):
        return bytes(body)
    if hasattr(body, 'read'):
        data = body.read()
        return data.encode('utf-8') if isinstance(data, str) else data
    raise ParamValidationError(report=f"Invalid type for parameter Body, value: {body!r}, type: {type(body)}, valid types: <class 'bytes'>, <class 'bytearray'>, file-like object")


def _s3_put_object(client, Bucket, Key, Body=None, ContentType=None, Metadata=None, **_):
    data = _as_bytes(Body)
    o = _obj(data, ContentType or 'binary/octet-stream', Metadata)
    _bucket('put_object', Bucket)[Key] = o
    return {'ETag': o['etag']}


def _s3_get_object(client, Bucket, Key, Range=None, **_):
    o = _bucket('get_object', Bucket).get(Key)
    if o is None:
        _fail('s3', 'get_object', 'NoSuchKey', 'The specified key does not exist.', 404)
    return {'Body': StreamingBody(o['data']), 'ContentLength': len(o['data']), 'ContentType': o['type'],
            'ETag': o['etag'], 'LastModified': o['modified'], 'Metadata': dict(o['meta']), 'AcceptRanges': 'bytes'}


def _s3_head_object(client, Bucket, Key, **_):
    o = _bucket('head_object', Bucket).get(Key)
    if o is None:
        _fail('s3', 'head_object', '404', 'Not Found', 404)  # HEAD has no body, so no NoSuchKey: just "404"
    return {'ContentLength': len(o['data']), 'ContentType': o['type'], 'ETag': o['etag'],
            'LastModified': o['modified'], 'Metadata': dict(o['meta'])}


def _s3_delete_object(client, Bucket, Key, **_):
    _bucket('delete_object', Bucket).pop(Key, None)
    return {}


def _s3_copy_object(client, Bucket, Key, CopySource, Metadata=None, MetadataDirective='COPY', ContentType=None, **_):
    if isinstance(CopySource, str):
        src_bucket, _, src_key = urllib.parse.unquote(CopySource.lstrip('/')).partition('/')
    else:
        src_bucket, src_key = CopySource['Bucket'], CopySource['Key']
    src = _bucket('copy_object', src_bucket).get(src_key)
    if src is None:
        _fail('s3', 'copy_object', 'NoSuchKey', 'The specified key does not exist.', 404)
    meta = Metadata if MetadataDirective == 'REPLACE' else src['meta']
    o = _obj(src['data'], ContentType or src['type'], meta)
    _bucket('copy_object', Bucket)[Key] = o
    return {'CopyObjectResult': {'ETag': o['etag'], 'LastModified': o['modified']}}


def _s3_list_objects_v2(client, Bucket, Prefix='', Delimiter=None, MaxKeys=None, ContinuationToken=None, StartAfter=None, **_):
    objects = _bucket('list_objects_v2', Bucket)
    keys = sorted(k for k in objects if k.startswith(Prefix or '') and (not StartAfter or k > StartAfter))
    prefixes = []
    if Delimiter:
        flat = []
        for k in keys:
            rest = k[len(Prefix or ''):]
            if Delimiter in rest:
                p = (Prefix or '') + rest.split(Delimiter)[0] + Delimiter
                if p not in prefixes:
                    prefixes.append(p)
            else:
                flat.append(k)
        keys = flat
    chunk, token = _page(keys, ContinuationToken, min(MaxKeys or 1000, 1000))
    out = {'IsTruncated': bool(token), 'Name': Bucket, 'Prefix': Prefix or '', 'MaxKeys': MaxKeys or 1000,
           'KeyCount': len(chunk), 'EncodingType': 'url'}
    if chunk:  # an empty listing has no 'Contents' key at all
        out['Contents'] = [{'Key': k, 'LastModified': objects[k]['modified'], 'ETag': objects[k]['etag'],
                            'Size': len(objects[k]['data']), 'StorageClass': 'STANDARD'} for k in chunk]
    if prefixes:
        out['CommonPrefixes'] = [{'Prefix': p} for p in prefixes]
    if ContinuationToken:
        out['ContinuationToken'] = ContinuationToken
    if token:
        out['NextContinuationToken'] = token
    return out


def _s3_list_buckets(client):
    return {'Buckets': [{'Name': b, 'CreationDate': _time('2026-01-05T09:00:00Z')} for b in sorted(STATE.get('s3', {}))],
            'Owner': {'ID': 'a1b2c3d4e5f6example'}}


def _s3_create_bucket(client, Bucket, CreateBucketConfiguration=None, **_):
    buckets = STATE.setdefault('s3', {})
    if Bucket in buckets:
        _fail('s3', 'create_bucket', 'BucketAlreadyOwnedByYou', 'Your previous request to create the named bucket succeeded and you already own it.', 409)
    buckets[Bucket] = {}
    return {'Location': f'/{Bucket}'}


def _s3_upload_file(client, Filename, Bucket, Key, ExtraArgs=None, Callback=None, Config=None):
    with open(Filename, 'rb') as f:
        data = f.read()
    extra = ExtraArgs or {}
    _bucket('put_object', Bucket)[Key] = _obj(data, extra.get('ContentType', 'binary/octet-stream'), extra.get('Metadata'))
    return None


def _s3_download_file(client, Bucket, Key, Filename, ExtraArgs=None, Callback=None, Config=None):
    o = _bucket('head_object', Bucket).get(Key)
    if o is None:
        _fail('s3', 'head_object', '404', 'Not Found', 404)
    with open(Filename, 'wb') as f:
        f.write(o['data'])
    return None


# ----------------------------------------------------------------------------
# SNS
# ----------------------------------------------------------------------------


def _topics():
    return STATE.setdefault('sns', {})


def _topic(op, arn):
    t = _topics().get(arn)
    if t is None:
        _fail('sns', op, 'NotFound', 'Topic does not exist', 404)
    return t


def _sns_create_topic(client, Name, Attributes=None, Tags=None):
    arn = f'arn:aws:sns:{client._region}:{_account()}:{Name}'
    _topics().setdefault(arn, {'subscriptions': [], 'messages': []})
    return {'TopicArn': arn}


def _sns_publish(client, Message, TopicArn=None, TargetArn=None, PhoneNumber=None, Subject=None, MessageStructure=None,
                 MessageAttributes=None, MessageGroupId=None, MessageDeduplicationId=None):
    arn = TopicArn or TargetArn
    if not arn:
        _fail('sns', 'publish', 'InvalidParameter', 'Invalid parameter: TopicArn or TargetArn Reason: no value for required parameter')
    if Subject is not None:
        if not Subject or len(Subject) >= 100 or any(c in Subject for c in '\r\n'):
            _fail('sns', 'publish', 'InvalidParameter', 'Invalid parameter: Subject')
    if not Message:
        _fail('sns', 'publish', 'InvalidParameter', 'Invalid parameter: Empty message')
    if len(Message.encode('utf-8')) > 262144:
        _fail('sns', 'publish', 'InvalidParameter', 'Invalid parameter: Message too long')
    topic = _topic('publish', arn)
    mid = str(uuid.uuid4())
    topic['messages'].append({'id': mid, 'subject': Subject, 'message': Message, 'time': _now().isoformat()})
    return {'MessageId': mid}


def _sns_subscribe(client, TopicArn, Protocol, Endpoint=None, Attributes=None, ReturnSubscriptionArn=False):
    topic = _topic('subscribe', TopicArn)
    topic['subscriptions'].append({'protocol': Protocol, 'endpoint': Endpoint, 'confirmed': False})
    return {'SubscriptionArn': 'pending confirmation'}


def _sns_list_topics(client, NextToken=None):
    return {'Topics': [{'TopicArn': a} for a in sorted(_topics())]}


def _sns_list_subscriptions_by_topic(client, TopicArn, NextToken=None):
    topic = _topic('list_subscriptions_by_topic', TopicArn)
    return {'Subscriptions': [{'SubscriptionArn': 'PendingConfirmation', 'Owner': _account(), 'Protocol': s['protocol'],
                               'Endpoint': s['endpoint'], 'TopicArn': TopicArn} for s in topic['subscriptions']]}


# ----------------------------------------------------------------------------
# Amazon SQS: standard queues, with the visibility timeout, receive counts and
# dead-letter queues running on the practice clock (time.time(), which
# time.sleep() and slow pretend websites move on), so a message can be seen to
# come back without anyone waiting 30 seconds for it.
#
# Scenario shape (aws.sqs, every key but the name optional):
#   {'shipping-requests': {
#       'visibilityTimeout': 30, 'waitTime': 0, 'maxMessageSize': 1048576,
#       'redrive': {'dlq': 'shipping-requests-dlq', 'maxReceiveCount': 3},
#       'messages': ['a body', {'body': '...', 'receives': 2, 'id': '...', 'from': 'source-queue'}],
#       'sendFaults': [{'match': 'NW-2007', 'times': 1, 'code': '...', 'message': '...', 'senderFault': False}]}}
#   sendFaults make entries of send_message_batch fail one by one (the first
#   `times` entries whose body contains `match`), reported in "Failed".
#
# What differs from the real service, on purpose: a receive returns the oldest
# visible messages first, every time (real standard queues only try to keep
# the order, and a short poll can miss messages); nothing is ever delivered
# twice by itself; FIFO queues, message attributes, delays, tags, policies and
# encryption are refused with a PracticeAccountError.
#
# Error codes are the codes the service sends in its x-amzn-query-error header
# (the old Query-protocol codes, e.g. AWS.SimpleQueueService.NonExistentQueue),
# which botocore puts in Error.Code; the exception class (QueueDoesNotExist)
# comes from QueryErrorCode. The codes are the awsQueryError traits of AWS's
# published service
# model. Message texts marked "doc" below are the API Reference's description
# of the error, used because the service's own wording could not be checked.
# ----------------------------------------------------------------------------

_SQS_ERRORS = {
    # exception class: (error code, HTTP status, message)
    'QueueDoesNotExist': ('AWS.SimpleQueueService.NonExistentQueue', 400, 'The specified queue does not exist or you do not have access to it.'),
    'QueueNameExists': ('QueueAlreadyExists', 400, 'A queue with this name already exists.'),  # doc; the usual text is built in create_queue
    'ReceiptHandleIsInvalid': ('ReceiptHandleIsInvalid', 400, "The specified receipt handle isn't valid."),  # doc; the usual text is built where it is raised
    'MessageNotInflight': ('AWS.SimpleQueueService.MessageNotInflight', 400, "The specified message isn't in flight."),  # doc
    'PurgeQueueInProgress': ('AWS.SimpleQueueService.PurgeQueueInProgress', 403,
                             'The specified queue previously received a PurgeQueue request within the last 60 seconds '
                             '(the time it can take to delete the messages in the queue).'),  # doc
    'TooManyEntriesInBatchRequest': ('AWS.SimpleQueueService.TooManyEntriesInBatchRequest', 400, 'The batch request contains more entries than permissible.'),  # doc
    'EmptyBatchRequest': ('AWS.SimpleQueueService.EmptyBatchRequest', 400, "The batch request doesn't contain any entries."),  # doc
    'BatchEntryIdsNotDistinct': ('AWS.SimpleQueueService.BatchEntryIdsNotDistinct', 400, 'Two or more batch entries in the request have the same Id.'),  # doc
    'InvalidBatchEntryId': ('AWS.SimpleQueueService.InvalidBatchEntryId', 400, "The Id of a batch entry in a batch request doesn't abide by the specification."),  # doc
    'BatchRequestTooLong': ('AWS.SimpleQueueService.BatchRequestTooLong', 400, 'The length of all the messages put together is more than the limit.'),  # doc
    'QueueDeletedRecently': ('AWS.SimpleQueueService.QueueDeletedRecently', 400,
                             'You must wait 60 seconds after deleting a queue before you can create another queue with the same name.'),  # doc
    'InvalidAttributeName': ('InvalidAttributeName', 400, "The specified attribute doesn't exist."),  # doc
    'InvalidAttributeValue': ('InvalidAttributeValue', 400, 'A queue attribute value is invalid.'),  # doc
    'InvalidMessageContents': ('InvalidMessageContents', 400, 'The message contains characters outside the allowed set.'),  # doc
    'ResourceNotFoundException': ('ResourceNotFoundException', 404, "One or more specified resources don't exist."),  # doc
}
# Queue attributes a learner can set, with the default and the allowed range (CreateQueue in the API Reference)
_SQS_SETTABLE = {'VisibilityTimeout': ('30', 0, 43200), 'MaximumMessageSize': ('1048576', 1024, 1048576),
                 'MessageRetentionPeriod': ('345600', 60, 1209600), 'DelaySeconds': ('0', 0, 900),
                 'ReceiveMessageWaitTimeSeconds': ('0', 0, 20)}
_SQS_QUEUE_ATTRIBUTES = ['All', 'Policy', 'VisibilityTimeout', 'MaximumMessageSize', 'MessageRetentionPeriod', 'ApproximateNumberOfMessages',
                         'ApproximateNumberOfMessagesNotVisible', 'CreatedTimestamp', 'LastModifiedTimestamp', 'QueueArn',
                         'ApproximateNumberOfMessagesDelayed', 'DelaySeconds', 'ReceiveMessageWaitTimeSeconds', 'RedrivePolicy', 'FifoQueue',
                         'ContentBasedDeduplication', 'KmsMasterKeyId', 'KmsDataKeyReusePeriodSeconds', 'DeduplicationScope',
                         'FifoThroughputLimit', 'RedriveAllowPolicy', 'SqsManagedSseEnabled']
_SQS_MESSAGE_ATTRIBUTES = ['All', 'SenderId', 'SentTimestamp', 'ApproximateReceiveCount', 'ApproximateFirstReceiveTimestamp', 'SequenceNumber',
                           'MessageDeduplicationId', 'MessageGroupId', 'AWSTraceHeader', 'DeadLetterQueueSourceArn']
_SQS_FIFO = ('The practice account has standard queues only. A FIFO queue (a name ending in .fifo, '
             'MessageDeduplicationId, content-based deduplication) is for the real Amazon SQS.')
_SQS_BAD_CHARACTERS = re.compile('[^\\t\\n\\r\\x20-\\ud7ff\\ue000-\\ufffd\\U00010000-\\U0010ffff]')
_SQS_ENTRY_ID = re.compile(r'^[A-Za-z0-9_-]{1,80}$')


def _sqs_fail(op, name, message=None):
    code, status, default = _SQS_ERRORS[name]
    rid = _request_id().lower()
    raise _exc('sqs', name)({
        'Error': {'Code': code, 'Message': message or default, 'QueryErrorCode': name, 'Type': 'Sender'},
        'ResponseMetadata': {'RequestId': rid, 'HTTPStatusCode': status,
                             'HTTPHeaders': {'x-amzn-requestid': rid, 'content-type': 'application/x-amz-json-1.0'}, 'RetryAttempts': 0},
    }, _pascal(op))


def _sqs_invalid(op, message):
    """InvalidParameterValue: a code SQS answers with that has no exception class of its own."""
    _fail('sqs', op, 'InvalidParameterValue', message)


def _sqs_wait(seconds):
    """Waiting moves the practice clock on, so a long poll or a visibility timeout takes no real time."""
    if seconds > 0:
        _bedrock_wait(seconds)


def _queues():
    return STATE.setdefault('sqs', {})


def _sqs_url(name, region):
    return f'https://sqs.{region}.amazonaws.com/{_account()}/{name}'


def _sqs_arn(name, region):
    return f'arn:aws:sqs:{region}:{_account()}:{name}'


def _sqs_new_queue(name, region, attrs=None):
    now = time.time()
    return {'name': name, 'region': region, 'created': now, 'modified': now, 'purged': None,
            'attrs': {**{k: v[0] for k, v in _SQS_SETTABLE.items()}, **(attrs or {})},
            'messages': [], 'handles': {}, 'sendFaults': [],
            'stats': {'sent': 0, 'received': 0, 'deleted': 0, 'deadLettered': 0, 'emptyReceives': 0}}


def _queue(client, op, url):
    """The queue a QueueUrl names. It has to be the URL (not the name), and a queue of this client's Region."""
    name = str(url).rstrip('/').rsplit('/', 1)[-1]
    q = _queues().get(name)
    if q is None or q['region'] != client._region or url != _sqs_url(name, q['region']):
        _sqs_fail(op, 'QueueDoesNotExist')
    return q


def _sqs_by_arn(arn):
    q = _queues().get(str(arn).rsplit(':', 1)[-1])
    return q if q is not None and _sqs_arn(q['name'], q['region']) == arn else None


def _sqs_redrive(q):
    """(dead-letter queue, maxReceiveCount) of a source queue, or (None, None)."""
    policy = q['attrs'].get('RedrivePolicy')
    if not policy:
        return None, None
    policy = json.loads(policy)
    return _sqs_by_arn(policy['deadLetterTargetArn']), int(policy.get('maxReceiveCount', 10))


def _sqs_attributes(q, op, attrs):
    """Check queue attributes as CreateQueue and SetQueueAttributes do. Returns them as stored."""
    out = {}
    for name, value in (attrs or {}).items():
        if name in ('FifoQueue', 'ContentBasedDeduplication', 'DeduplicationScope', 'FifoThroughputLimit'):
            raise PracticeAccountError(_SQS_FIFO)
        if name in ('Policy', 'RedriveAllowPolicy', 'KmsMasterKeyId', 'KmsDataKeyReusePeriodSeconds', 'SqsManagedSseEnabled'):
            raise PracticeAccountError(f"The practice account doesn't have the queue attribute {name}. It has "
                                       f"{', '.join(_SQS_SETTABLE)} and RedrivePolicy.")
        if name in _SQS_SETTABLE:
            _, low, high = _SQS_SETTABLE[name]
            if not re.fullmatch(r'\d+', value) or not low <= int(value) <= high:
                _sqs_fail(op, 'InvalidAttributeValue')
            if name == 'DelaySeconds' and int(value):
                # Accepting it and then delivering at once would teach the wrong thing
                raise PracticeAccountError("The practice queue doesn't delay messages: leave DelaySeconds at 0.")
            out[name] = str(int(value))
        elif name == 'RedrivePolicy':
            if value == '':
                out[name] = None  # an empty string takes the dead-letter queue away
                continue
            try:
                policy = json.loads(value)
                target = _sqs_by_arn(policy['deadLetterTargetArn'])
                count = int(policy.get('maxReceiveCount', 10))
            except (ValueError, KeyError, TypeError):
                _sqs_fail(op, 'InvalidAttributeValue')
            # The dead-letter queue must exist, in the same account and Region, and be another queue
            # maxReceiveCount: 1 to 1,000 (Developer Guide, "Configure a dead-letter queue")
            if target is None or target is q or target['region'] != q['region'] or not 1 <= count <= 1000:
                _sqs_fail(op, 'InvalidAttributeValue')
            out[name] = json.dumps({'deadLetterTargetArn': policy['deadLetterTargetArn'], 'maxReceiveCount': count}, separators=(',', ':'))
        else:
            _sqs_fail(op, 'InvalidAttributeName')
    return out


def _sqs_create_queue(client, QueueName, Attributes=None, tags=None):
    if tags:
        raise PracticeAccountError("The practice account doesn't tag queues. Leave tags out.")
    if QueueName.endswith('.fifo'):
        raise PracticeAccountError(_SQS_FIFO)
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', QueueName):
        _sqs_invalid('create_queue', 'A queue name can have up to 80 characters. The following characters are accepted: '
                                     'alphanumeric characters, hyphens (-), and underscores (_).')  # doc
    existing = _queues().get(QueueName)
    fresh = _sqs_new_queue(QueueName, client._region)
    wanted = _sqs_attributes(fresh, 'create_queue', Attributes)
    if existing is not None and existing['region'] == client._region:
        # The same name with the same attributes is not an error: it returns the queue that's there
        for name, value in wanted.items():
            if existing['attrs'].get(name) != value:
                _sqs_fail('create_queue', 'QueueNameExists',
                          f'A queue already exists with the same name and a different value for attribute {name}')
        return {'QueueUrl': _sqs_url(QueueName, client._region)}
    gone = STATE.get('sqsDeleted', {}).get(f'{client._region}/{QueueName}')
    if existing is None and gone is not None and time.time() - gone < 60:
        _sqs_fail('create_queue', 'QueueDeletedRecently')
    if existing is not None:
        raise PracticeAccountError(f'The practice account keeps one queue per name, and {QueueName} is in {existing["region"]}.')
    fresh['attrs'].update({k: v for k, v in wanted.items() if v is not None})
    _queues()[QueueName] = fresh
    return {'QueueUrl': _sqs_url(QueueName, client._region)}


def _sqs_get_queue_url(client, QueueName, QueueOwnerAWSAccountId=None):
    q = _queues().get(QueueName)
    if q is None or q['region'] != client._region:
        _sqs_fail('get_queue_url', 'QueueDoesNotExist')
    return {'QueueUrl': _sqs_url(QueueName, q['region'])}


def _sqs_list_queues(client, QueueNamePrefix=None, NextToken=None, MaxResults=None):
    names = sorted(n for n, q in _queues().items() if q['region'] == client._region and n.startswith(QueueNamePrefix or ''))
    chunk, token = _page(names, NextToken, MaxResults, 1000)
    out = {}
    if chunk:  # no queues: no 'QueueUrls' key at all
        out['QueueUrls'] = [_sqs_url(n, client._region) for n in chunk]
    if token:
        out['NextToken'] = token
    return out


def _sqs_counts(q):
    now = time.time()
    visible = sum(1 for m in q['messages'] if m['visibleAt'] <= now)
    return visible, len(q['messages']) - visible


def _sqs_get_queue_attributes(client, QueueUrl, AttributeNames=None):
    q = _queue(client, 'get_queue_attributes', QueueUrl)
    for name in AttributeNames or []:
        if name not in _SQS_QUEUE_ATTRIBUTES:
            _sqs_fail('get_queue_attributes', 'InvalidAttributeName')
    if not AttributeNames:
        return {}  # "if you don't specify values for this parameter, the request returns empty results"
    visible, hidden = _sqs_counts(q)
    everything = {'QueueArn': _sqs_arn(q['name'], q['region']), 'ApproximateNumberOfMessages': str(visible),
                  'ApproximateNumberOfMessagesNotVisible': str(hidden), 'ApproximateNumberOfMessagesDelayed': '0',
                  'CreatedTimestamp': str(int(q['created'])), 'LastModifiedTimestamp': str(int(q['modified'])),
                  **{k: v for k, v in q['attrs'].items() if v is not None}, 'SqsManagedSseEnabled': 'true'}
    return {'Attributes': everything if 'All' in AttributeNames else {k: everything[k] for k in AttributeNames if k in everything}}


def _sqs_set_queue_attributes(client, QueueUrl, Attributes):
    q = _queue(client, 'set_queue_attributes', QueueUrl)
    for name, value in _sqs_attributes(q, 'set_queue_attributes', Attributes).items():
        if value is None:
            q['attrs'].pop(name, None)
        else:
            q['attrs'][name] = value
    q['modified'] = time.time()
    return {}


def _sqs_body(q, op, body):
    """What the service checks about a message body. Returns its size in bytes."""
    if _SQS_BAD_CHARACTERS.search(body):
        _sqs_fail(op, 'InvalidMessageContents')
    size = len(body.encode('utf-8'))
    if size < 1:
        _sqs_invalid(op, 'The minimum message size is 1 byte (1 character).')  # doc
    if size > int(q['attrs']['MaximumMessageSize']):
        _sqs_invalid(op, f"One or more parameters are invalid. Reason: Message must be shorter than {q['attrs']['MaximumMessageSize']} bytes.")
    return size


def _sqs_refuse_extras(what, **extras):
    if extras.get('MessageDeduplicationId') is not None:
        raise PracticeAccountError(_SQS_FIFO)
    if extras.get('MessageAttributes') or extras.get('MessageSystemAttributes'):
        raise PracticeAccountError(f'The practice queue carries message bodies only: {what} without MessageAttributes. '
                                   'Put what the consumer needs in the body, as JSON.')
    if extras.get('DelaySeconds'):
        raise PracticeAccountError(f"The practice queue doesn't delay messages: {what} without DelaySeconds.")


def _sqs_put(q, body, message_id=None, receives=0, source=None):
    now = time.time()
    m = {'id': message_id or str(uuid.uuid4()), 'body': body, 'sent': now, 'visibleAt': now, 'receives': receives,
         'firstReceived': now if receives else None, 'handle': None, 'source': source}
    q['messages'].append(m)
    q['stats']['sent'] += 1
    return m


def _md5(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest()


def _sqs_send_message(client, QueueUrl, MessageBody, DelaySeconds=None, MessageAttributes=None, MessageSystemAttributes=None,
                      MessageDeduplicationId=None, MessageGroupId=None):
    q = _queue(client, 'send_message', QueueUrl)
    _sqs_refuse_extras('send the message', DelaySeconds=DelaySeconds, MessageAttributes=MessageAttributes,
                       MessageSystemAttributes=MessageSystemAttributes, MessageDeduplicationId=MessageDeduplicationId)
    _sqs_body(q, 'send_message', MessageBody)
    m = _sqs_put(q, MessageBody)
    return {'MD5OfMessageBody': _md5(MessageBody), 'MessageId': m['id']}


def _sqs_batch(op, entries):
    """What every batch action checks about its entries as a whole."""
    if not entries:
        _sqs_fail(op, 'EmptyBatchRequest')
    if len(entries) > 10:
        _sqs_fail(op, 'TooManyEntriesInBatchRequest', f'Maximum number of entries per request are 10. You have sent {len(entries)}.')
    ids = [e['Id'] for e in entries]
    if any(not _SQS_ENTRY_ID.match(i) for i in ids):
        _sqs_fail(op, 'InvalidBatchEntryId')
    if len(set(ids)) != len(ids):
        _sqs_fail(op, 'BatchEntryIdsNotDistinct')


def _sqs_send_fault(q, body):
    for fault in q['sendFaults']:
        if fault.get('match', '') not in body or fault.get('_seen', 0) >= fault.get('times', 1) >= 0:
            continue
        fault['_seen'] = fault.get('_seen', 0) + 1
        return fault
    return None


def _sqs_send_message_batch(client, QueueUrl, Entries):
    q = _queue(client, 'send_message_batch', QueueUrl)
    _sqs_batch('send_message_batch', Entries)
    for e in Entries:
        _sqs_refuse_extras('send each entry', **{k: v for k, v in e.items() if k not in ('Id', 'MessageBody', 'MessageGroupId')})
    if sum(_sqs_body(q, 'send_message_batch', e['MessageBody']) for e in Entries) > 1048576:
        _sqs_fail('send_message_batch', 'BatchRequestTooLong')
    done, failed = [], []
    for e in Entries:
        fault = _sqs_send_fault(q, e['MessageBody'])
        if fault:  # this entry only: the call itself still succeeds, which is why callers must read "Failed"
            failed.append({'Id': e['Id'], 'SenderFault': bool(fault.get('senderFault', False)),
                           'Code': fault.get('code', 'InternalError'), 'Message': fault.get('message', 'The entry could not be sent.')})
            continue
        m = _sqs_put(q, e['MessageBody'])
        done.append({'Id': e['Id'], 'MessageId': m['id'], 'MD5OfMessageBody': _md5(e['MessageBody'])})
    return {'Successful': done, 'Failed': failed}


def _sqs_take(q, limit, visibility, wait=0):
    """Receive up to `limit` visible messages, oldest first. A message that has already been received
    maxReceiveCount times is not handed out again: this receive moves it to the dead-letter queue.
    With a wait (long polling), the practice clock runs on until a message is visible or the wait is over.
    Returns (messages received, messages moved to the dead-letter queue)."""
    deadline = time.time() + wait
    moved = []
    while True:
        now = time.time()
        dlq, max_receives = _sqs_redrive(q)
        out = []
        for m in list(q['messages']):
            if m['visibleAt'] > now:
                continue
            if dlq is not None and m['receives'] >= max_receives:
                q['messages'].remove(m)
                m.update(visibleAt=now, handle=None, source=m.get('source') or _sqs_arn(q['name'], q['region']))
                dlq['messages'].append(m)
                q['stats']['deadLettered'] += 1
                moved.append(m)
            elif len(out) < limit:
                m.update(receives=m['receives'] + 1, firstReceived=m['firstReceived'] or now, visibleAt=now + visibility,
                         handle='AQEB' + uuid.uuid4().hex + uuid.uuid4().hex)
                q['handles'][m['handle']] = m['id']
                out.append(m)
        if out or now >= deadline:
            break
        coming = [m['visibleAt'] for m in q['messages'] if m['visibleAt'] <= deadline]
        _sqs_wait((min(coming) if coming else deadline) - now + 0.001)
    q['stats']['received'] += len(out)
    if not out:
        q['stats']['emptyReceives'] += 1
    return out, moved


def _sqs_message_view(m, wanted):
    view = {'MessageId': m['id'], 'ReceiptHandle': m['handle'], 'MD5OfBody': _md5(m['body']), 'Body': m['body']}
    if wanted:
        known = {'SenderId': 'AIDAEXAMPLEUSERID1234', 'SentTimestamp': str(int(m['sent'] * 1000)),
                 'ApproximateReceiveCount': str(m['receives']),
                 'ApproximateFirstReceiveTimestamp': str(int((m['firstReceived'] or m['sent']) * 1000))}
        if m.get('source'):
            known['DeadLetterQueueSourceArn'] = m['source']
        view['Attributes'] = known if 'All' in wanted else {k: known[k] for k in known if k in wanted}
    return view


def _sqs_receive_message(client, QueueUrl, AttributeNames=None, MessageSystemAttributeNames=None, MessageAttributeNames=None,
                         MaxNumberOfMessages=None, VisibilityTimeout=None, WaitTimeSeconds=None, ReceiveRequestAttemptId=None):
    op = 'receive_message'
    q = _queue(client, op, QueueUrl)
    if ReceiveRequestAttemptId is not None:
        raise PracticeAccountError(_SQS_FIFO)
    wanted = list(AttributeNames or []) + list(MessageSystemAttributeNames or [])
    for name in wanted:
        if name not in _SQS_MESSAGE_ATTRIBUTES and name not in _SQS_QUEUE_ATTRIBUTES:
            _sqs_fail(op, 'InvalidAttributeName')
    limit = 1 if MaxNumberOfMessages is None else MaxNumberOfMessages
    if not 1 <= limit <= 10:
        _sqs_invalid(op, f'Value {limit} for parameter MaxNumberOfMessages is invalid. Reason: Must be between 1 and 10, if provided.')
    wait = int(q['attrs']['ReceiveMessageWaitTimeSeconds']) if WaitTimeSeconds is None else WaitTimeSeconds
    if not 0 <= wait <= 20:
        _sqs_invalid(op, f'Value {wait} for parameter WaitTimeSeconds is invalid. Reason: Must be >= 0 and <= 20, if provided.')
    visibility = int(q['attrs']['VisibilityTimeout']) if VisibilityTimeout is None else VisibilityTimeout
    if not 0 <= visibility <= 43200:
        _sqs_invalid(op, f'Value {visibility} for parameter VisibilityTimeout is invalid. Reason: Must be >= 0 and <= 43200, if provided.')
    messages, _ = _sqs_take(q, limit, visibility, wait)
    if not messages:
        return {}  # nothing to receive: no 'Messages' key at all
    return {'Messages': [_sqs_message_view(m, wanted) for m in messages]}


def _sqs_find(q, op, handle):
    """The message a receipt handle is for, or None for a handle from an earlier receive of a message that
    has been received again since (or is gone): the request succeeds and changes nothing."""
    if handle not in q['handles']:
        elsewhere = any(handle in other['handles'] for other in _queues().values())
        _sqs_fail(op, 'ReceiptHandleIsInvalid', f'The receipt handle "{handle}" is not valid for this queue.' if elsewhere
                  else f'The input receipt handle "{handle}" is not a valid receipt handle.')
    return next((m for m in q['messages'] if m['handle'] == handle), None)


def _sqs_delete(q, op, handle):
    m = _sqs_find(q, op, handle)
    if m is not None:
        q['messages'].remove(m)
        q['stats']['deleted'] += 1


def _sqs_delete_message(client, QueueUrl, ReceiptHandle):
    _sqs_delete(_queue(client, 'delete_message', QueueUrl), 'delete_message', ReceiptHandle)
    return {}


def _sqs_delete_message_batch(client, QueueUrl, Entries):
    q = _queue(client, 'delete_message_batch', QueueUrl)
    _sqs_batch('delete_message_batch', Entries)
    done, failed = [], []
    for e in Entries:
        try:
            _sqs_delete(q, 'delete_message_batch', e['ReceiptHandle'])
            done.append({'Id': e['Id']})
        except ClientError as err:  # one bad handle fails its own entry, not the call
            failed.append({'Id': e['Id'], 'SenderFault': True, 'Code': err.response['Error']['Code'],
                           'Message': err.response['Error']['Message']})
    return {'Successful': done, 'Failed': failed}


def _sqs_change_message_visibility(client, QueueUrl, ReceiptHandle, VisibilityTimeout):
    op = 'change_message_visibility'
    q = _queue(client, op, QueueUrl)
    if not 0 <= VisibilityTimeout <= 43200:
        _sqs_invalid(op, f'Value {VisibilityTimeout} for parameter VisibilityTimeout is invalid. Reason: Must be >= 0 and <= 43200, if provided.')
    m = _sqs_find(q, op, ReceiptHandle)
    now = time.time()
    if m is None or m['visibleAt'] <= now:
        _sqs_fail(op, 'MessageNotInflight')
    m['visibleAt'] = now + VisibilityTimeout  # counted from now, not from when the message was received
    return {}


def _sqs_purge_queue(client, QueueUrl):
    q = _queue(client, 'purge_queue', QueueUrl)
    now = time.time()
    if q['purged'] is not None and now - q['purged'] < 60:
        _sqs_fail('purge_queue', 'PurgeQueueInProgress')
    q['purged'] = now
    q['messages'].clear()
    return {}


def _sqs_delete_queue(client, QueueUrl):
    q = _queue(client, 'delete_queue', QueueUrl)
    del _queues()[q['name']]
    STATE.setdefault('sqsDeleted', {})[f"{q['region']}/{q['name']}"] = time.time()  # the name is taken for 60 more seconds
    return {}


def _sqs_start_message_move_task(client, SourceArn, DestinationArn=None, MaxNumberOfMessagesPerSecond=None):
    """Dead-letter queue redrive. The real task runs in the background; here it has finished when the call returns."""
    op = 'start_message_move_task'
    source = _sqs_by_arn(SourceArn)
    if source is None or source['region'] != client._region:
        _sqs_fail(op, 'ResourceNotFoundException')
    feeders = [q for q in _queues().values() if _sqs_redrive(q)[0] is source]
    if not feeders:
        _sqs_invalid(op, 'Currently, only ARNs of dead-letter queues (DLQs) whose sources are other Amazon SQS queues are accepted.')  # doc
    target = None
    if DestinationArn is not None:
        target = _sqs_by_arn(DestinationArn)
        if target is None or target['region'] != client._region:
            _sqs_fail(op, 'ResourceNotFoundException')
    if MaxNumberOfMessagesPerSecond is not None and not 1 <= MaxNumberOfMessagesPerSecond <= 500:
        _sqs_invalid(op, 'The maximum value for messages per second is 500.')  # doc
    moved = 0
    for m in list(source['messages']):
        home = target or _sqs_by_arn(m.get('source') or '') or feeders[0]
        source['messages'].remove(m)
        _sqs_put(home, m['body'])  # a redriven message is a new message: new ID, receive count back at 0
        moved += 1
    source['stats']['redriven'] = source['stats'].get('redriven', 0) + moved
    return {'TaskHandle': 'AQEB' + uuid.uuid4().hex + uuid.uuid4().hex}


# --- Lambda's event source mapping for a queue ------------------------------
# For the task checks and the "Test" button of a Lambda step: what Lambda does
# between the queue and the function. sqs_poll() is one round: receive a batch,
# invoke the handler with it, then delete what succeeded. With
# report_batch_item_failures (the ReportBatchItemFailures response type), only
# the messages the handler lists in batchItemFailures stay on the queue.


def sqs_event(queue, messages):
    """The event Lambda builds from received messages: {"Records": [...]}."""
    q = _queues()[queue]
    return {'Records': [{
        'messageId': m['id'], 'receiptHandle': m['handle'], 'body': m['body'],
        'attributes': {'ApproximateReceiveCount': str(m['receives']), 'SentTimestamp': str(int(m['sent'] * 1000)),
                       'SenderId': 'AIDAEXAMPLEUSERID1234',
                       'ApproximateFirstReceiveTimestamp': str(int((m['firstReceived'] or m['sent']) * 1000))},
        'messageAttributes': {}, 'md5OfBody': _md5(m['body']), 'eventSource': 'aws:sqs',
        'eventSourceARN': _sqs_arn(q['name'], q['region']), 'awsRegion': q['region'],
    } for m in messages]}


def sqs_begin(queue, batch_size=10):
    """Receive the next batch the way the event source mapping does. When every message left is in flight,
    the practice clock runs on to the moment the first one is visible again.
    Returns {'event', 'messages', 'waited', 'deadLettered'}; 'event' is None when there was nothing to receive."""
    q = _queues()[queue]
    waited, moved_ids = 0.0, []
    for _ in range(50):
        messages, moved = _sqs_take(q, batch_size, int(q['attrs']['VisibilityTimeout']))
        moved_ids += [m['id'] for m in moved]
        if messages or not q['messages']:
            break
        # Half a second more than needed, so messages that came back together are received together
        pause = min(m['visibleAt'] for m in q['messages']) - time.time() + 0.5
        waited += max(0.0, pause)
        _sqs_wait(pause)
    return {'queue': queue, 'event': sqs_event(queue, messages) if messages else None, 'messages': messages,
            'waited': round(waited), 'deadLettered': moved_ids}


def sqs_finish(batch, response=None, error=None, report_batch_item_failures=True):
    """What Lambda does with a batch after the handler returned `response` or raised `error`.
    Returns {'outcome': 'success' | 'partial' | 'failure' | 'invalid', 'deleted': [message IDs], 'returned': [message IDs], 'why'}."""
    q = _queues()[batch['queue']]
    ids = [m['id'] for m in batch['messages']]
    failed, outcome, why = [], 'success', None
    if error is not None:
        failed, outcome, why = ids, 'failure', 'the function raised an error'
    elif report_batch_item_failures and response is not None:
        items = response.get('batchItemFailures') if isinstance(response, dict) else False
        if items is False or not (items is None or isinstance(items, list)):
            failed, outcome, why = ids, 'invalid', 'the response is not a dictionary with a "batchItemFailures" list'
        else:
            for item in items or []:
                ident = item.get('itemIdentifier') if isinstance(item, dict) else None
                if not isinstance(ident, str) or not ident or ident not in ids:
                    failed, outcome = ids, 'invalid'
                    why = ('an entry of batchItemFailures has no "itemIdentifier" key' if not isinstance(item, dict) or 'itemIdentifier' not in item
                           else 'an itemIdentifier is empty or is not the messageId of a record in this batch')
                    break
                failed.append(ident)
            else:
                outcome = 'partial' if failed else 'success'
    deleted = [i for i in ids if i not in failed]
    for m in [m for m in q['messages'] if m['id'] in deleted and m in batch['messages']]:
        q['messages'].remove(m)
        q['stats']['deleted'] += 1
    return {'outcome': outcome, 'deleted': deleted, 'returned': [i for i in ids if i in failed], 'why': why}


def sqs_poll(queue, handler, context=None, batch_size=10, report_batch_item_failures=True):
    """One round of the event source mapping. Returns None when the queue has nothing to give."""
    batch = sqs_begin(queue, batch_size)
    if batch['event'] is None:
        return None
    response, error = None, None
    try:
        response = handler(json.loads(json.dumps(batch['event'])), context)
    except Exception as e:  # noqa: BLE001 - a failing handler is a result here, not a crash
        error = {'type': type(e).__name__, 'message': str(e)}
    else:
        try:  # Lambda turns the return value into JSON: what it can't turn is an error, not a response
            response = json.loads(json.dumps(response))
        except (TypeError, ValueError) as e:
            response, error = None, {'type': 'Runtime.MarshalError', 'message': f'Unable to marshal response: {e}'}
    result = sqs_finish(batch, response, error, report_batch_item_failures)
    result.update(bodies=[m['body'] for m in batch['messages']], messageIds=[m['id'] for m in batch['messages']],
                  response=response, error=error, waited=batch['waited'], deadLettered=batch['deadLettered'])
    return result


def sqs_drain(queue, handler, context=None, batch_size=10, report_batch_item_failures=True, max_polls=20):
    """Keep polling until the queue is empty (or max_polls rounds). Returns the list of rounds."""
    rounds = []
    for _ in range(max_polls):
        result = sqs_poll(queue, handler, context, batch_size, report_batch_item_failures)
        if result is None:
            break
        rounds.append(result)
    return rounds


def _sqs_snapshot():
    now = time.time()
    out = {}
    for name, q in STATE.get('sqs', {}).items():
        dlq, max_receives = _sqs_redrive(q)
        visible, hidden = _sqs_counts(q)
        out[name] = {
            'url': _sqs_url(name, q['region']), 'arn': _sqs_arn(name, q['region']),
            'attributes': {k: v for k, v in q['attrs'].items() if v is not None},
            'messages': [{'id': m['id'], 'body': m['body'][:4000], 'receives': m['receives'], 'visible': m['visibleAt'] <= now}
                         for m in q['messages'][-300:]],
            'visible': visible, 'inflight': hidden, 'dlq': dlq['name'] if dlq else None, 'maxReceiveCount': max_receives,
            **q['stats'],
        }
    return out


def _sqs_seed(queues, region):
    out = {}
    for name, spec in (queues or {}).items():
        spec = spec or {}
        q = _sqs_new_queue(name, spec.get('region', region), {
            'VisibilityTimeout': str(spec.get('visibilityTimeout', 30)),
            'ReceiveMessageWaitTimeSeconds': str(spec.get('waitTime', 0)),
            'MaximumMessageSize': str(spec.get('maxMessageSize', 1048576)),
        })
        if spec.get('redrive'):
            q['attrs']['RedrivePolicy'] = json.dumps({
                'deadLetterTargetArn': _sqs_arn(spec['redrive']['dlq'], q['region']),
                'maxReceiveCount': int(spec['redrive'].get('maxReceiveCount', 10))}, separators=(',', ':'))
        q['sendFaults'] = spec.get('sendFaults', [])
        for message in spec.get('messages', []):
            message = {'body': message} if isinstance(message, str) else message
            source = _sqs_arn(message['from'], q['region']) if message.get('from') else None
            _sqs_put(q, message['body'], message.get('id'), int(message.get('receives', 0)), source)
        q['stats']['sent'] = 0
        out[name] = q
    return out


_SQS_UNSUPPORTED = {
    'change_message_visibility_batch': 'Use change_message_visibility for one message at a time.',
    'cancel_message_move_task': 'A redrive in the practice account has finished by the time start_message_move_task returns.',
    'list_message_move_tasks': 'A redrive in the practice account has finished by the time start_message_move_task returns.',
    'list_dead_letter_source_queues': 'Read the RedrivePolicy attribute of the source queue instead.',
    'add_permission': 'The practice account has no queue policies.',
    'remove_permission': 'The practice account has no queue policies.',
    'tag_queue': "The practice account doesn't tag queues.",
    'untag_queue': "The practice account doesn't tag queues.",
    'list_queue_tags': "The practice account doesn't tag queues.",
}
_SQS_ENTRY = {'required': ['Id', 'MessageBody'],
              'optional': ['DelaySeconds', 'MessageAttributes', 'MessageSystemAttributes', 'MessageDeduplicationId', 'MessageGroupId'],
              'types': {'Id': 'text', 'MessageBody': 'text', 'DelaySeconds': 'int', 'MessageDeduplicationId': 'text', 'MessageGroupId': 'text'}}


# ----------------------------------------------------------------------------
# Amazon Bedrock (bedrock-runtime): the Converse API, answered by a small
# stand-in for a foundation model. It can do one job: summarize the text it is
# given, as plain text or (when the prompt says JSON) as
# {"summary", "category", "urgency"}. Replies, token counts and timings are
# worked out from the prompt, the same way every time, so the task checks can
# know the right answer.
#
# Scenario shape (aws.bedrock, every key optional):
#   models:    {'amazon.nova-micro-v1:0': {'contextWindow': 128000}}   added to BEDROCK_MODELS
#   denied:    ['amazon.nova-lite-v1:0']        AccessDeniedException for these models
#   faults:    [{'code': 'ThrottlingException', 'times': 4, 'after': 0, 'match': 'HD-2105'}]
#              the first `times` attempts (after skipping `after`) whose prompt
#              contains `match` fail with `code`; times -1 = every attempt
#   quirks:    [{'match': 'HD-2106', 'style': 'fenced'}]   how a JSON reply goes wrong:
#              fenced | prose | invalid | missing | wrong-value | {'text': '...'}
#   latencyMs: 2600                             a fixed time per call
# ----------------------------------------------------------------------------

_EU_SOURCES = ['eu-central-1', 'eu-north-1', 'eu-south-1', 'eu-south-2', 'eu-west-1', 'eu-west-3', 'il-central-1']
_IN_REGION = ['us-east-1', 'eu-west-2', 'ap-northeast-1', 'ap-southeast-2']

# inRegion: where the plain model ID works. profiles: the geography prefix of
# each cross-Region inference profile and the Regions it can be called from.
BEDROCK_MODELS = {
    'amazon.nova-micro-v1:0': {'contextWindow': 128000, 'maxOutput': 10000, 'inRegion': _IN_REGION,
                               'profiles': {'us': ['us-east-1', 'us-east-2', 'us-west-2'], 'eu': _EU_SOURCES}},
    'amazon.nova-lite-v1:0': {'contextWindow': 300000, 'maxOutput': 10000, 'inRegion': _IN_REGION,
                              'profiles': {'us': ['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2'], 'eu': _EU_SOURCES}},
}

# code: (HTTP status, message when the scenario gives none)
_BEDROCK_ERRORS = {
    'AccessDeniedException': (403, 'You are not authorized to perform this action.'),
    'InternalServerException': (500, 'An internal server error occurred. Retry your request.'),
    'ModelErrorException': (424, 'The request failed due to an error while processing the model.'),
    'ModelNotReadyException': (429, 'The model is not ready for inference. Wait and try your request again.'),
    'ModelTimeoutException': (408, 'Model has timed out in processing the request. Try your request again.'),
    'ResourceNotFoundException': (404, 'The specified resource ARN was not found.'),
    'ServiceUnavailableException': (503, 'The service is temporarily unable to handle the request. Try again later.'),
    'ThrottlingException': (429, 'Too many requests, please wait before trying again.'),
    'ValidationException': (400, 'The input fails to satisfy the constraints specified by Amazon Bedrock.'),
}
# What the SDK's standard retry mode tries again by itself: throttling waits from 1 second, the rest from 50 ms
_BEDROCK_RETRYABLE = {'ThrottlingException': 1.0, 'ModelNotReadyException': 1.0,
                      'ServiceUnavailableException': 0.05, 'InternalServerException': 0.05}
_BEDROCK_BLOCKS = ['text', 'image', 'document', 'video', 'audio', 'toolUse', 'toolResult', 'guardContent', 'cachePoint',
                   'reasoningContent', 'citationsContent', 'searchResult']
_BEDROCK_UNSUPPORTED = ('toolConfig', 'guardrailConfig', 'promptVariables', 'outputConfig')
_STREAK_LIMIT = 300


def _bedrock():
    return STATE.setdefault('bedrock', {'models': copy.deepcopy(BEDROCK_MODELS), 'denied': [], 'faults': [], 'quirks': [],
                                        'latencyMs': None, 'log': [], 'attempts': 0, 'streak': 0, 'seen': {}})


def bedrock_set(faults=None, quirks=None, denied=None, latencyMs=None):
    """For task checks: change how the pretend model misbehaves and start its counters again."""
    b = _bedrock()
    b.update(faults=copy.deepcopy(faults or []), quirks=copy.deepcopy(quirks or []), denied=list(denied or []),
             latencyMs=latencyMs, streak=0)


def _bedrock_fail(code, message=None, retries=0):
    status, default = _BEDROCK_ERRORS[code]
    rid = _request_id().lower()
    text = message or default
    raise _exc('bedrock-runtime', code)({
        'Error': {'Code': code, 'Message': text}, 'message': text,
        'ResponseMetadata': {'RequestId': rid, 'HTTPStatusCode': status,
                             'HTTPHeaders': {'x-amzn-requestid': rid, 'content-type': 'application/json'},
                             'RetryAttempts': retries},
    }, 'Converse')


def _tokens(text):
    """About 4 characters to a token. Real models count differently: always read usage from the response."""
    return -(-len(text) // 4)


def _total_attempts(config):
    """How often the SDK tries one call: 3 by default (standard retry mode), or what Config(retries=...) says."""
    retries = getattr(config, 'retries', None) or {}
    if retries.get('total_max_attempts') is not None:
        return max(1, int(retries['total_max_attempts']))
    if retries.get('max_attempts') is not None:  # in a Config object this one counts the retries only
        return max(1, int(retries['max_attempts']) + 1)
    return 5 if retries.get('mode') == 'legacy' else 3


def _bedrock_wait(seconds):
    """Waiting moves the practice clock on, so nobody sits through a retry or a slow model."""
    try:
        import practice_net
        practice_net.advance(seconds)
    except ImportError:  # the account is being used without the practice internet
        pass


def _type_error(path, value, valid):
    return f'Invalid type for parameter {path}, value: {value!r}, type: {type(value)}, valid types: {valid}'


def _bedrock_shape(messages, system, config):
    """What botocore checks before sending: types, required keys, unknown keys and lowest values."""
    seq, problems = "<class 'list'>, <class 'tuple'>", []

    def blocks(path, content, allowed):
        if not isinstance(content, (list, tuple)):
            problems.append(_type_error(path, content, seq))
            return
        for n, block in enumerate(content):
            here = f'{path}[{n}]'
            if not isinstance(block, dict):
                problems.append(_type_error(here, block, "<class 'dict'>"))
                continue
            for key in block:
                if key not in allowed:
                    problems.append(f'Unknown parameter in {here}: "{key}", must be one of: {", ".join(allowed)}')
            if 'text' in block and not isinstance(block['text'], str):
                problems.append(_type_error(f'{here}.text', block['text'], "<class 'str'>"))

    if messages is not None:
        if not isinstance(messages, (list, tuple)):
            problems.append(_type_error('messages', messages, seq))
        else:
            for n, message in enumerate(messages):
                here = f'messages[{n}]'
                if not isinstance(message, dict):
                    problems.append(_type_error(here, message, "<class 'dict'>"))
                    continue
                for key in ('role', 'content'):
                    if key not in message:
                        problems.append(f'Missing required parameter in {here}: "{key}"')
                for key in message:
                    if key not in ('role', 'content'):
                        problems.append(f'Unknown parameter in {here}: "{key}", must be one of: role, content')
                if 'role' in message and not isinstance(message['role'], str):
                    problems.append(_type_error(f'{here}.role', message['role'], "<class 'str'>"))
                if 'content' in message:
                    blocks(f'{here}.content', message['content'], _BEDROCK_BLOCKS)
    if system is not None:
        blocks('system', system, ['text', 'guardContent', 'cachePoint'])
    if config is not None:
        if not isinstance(config, dict):
            problems.append(_type_error('inferenceConfig', config, "<class 'dict'>"))
        else:
            allowed = ['maxTokens', 'temperature', 'topP', 'stopSequences']
            for key in config:
                if key not in allowed:
                    problems.append(f'Unknown parameter in inferenceConfig: "{key}", must be one of: {", ".join(allowed)}')
            for key, kinds, lowest, names in (('maxTokens', (int,), 1, "<class 'int'>"),
                                              ('temperature', (int, float, decimal.Decimal), 0, "<class 'float'>, <class 'decimal.Decimal'>, <class 'int'>"),
                                              ('topP', (int, float, decimal.Decimal), 0, "<class 'float'>, <class 'decimal.Decimal'>, <class 'int'>")):
                if key not in config:
                    continue
                value = config[key]
                if isinstance(value, bool) or not isinstance(value, kinds):
                    problems.append(_type_error(f'inferenceConfig.{key}', value, names))
                elif value < lowest:
                    problems.append(f'Invalid value for parameter inferenceConfig.{key}, value: {value}, valid min value: {lowest}')
            if 'stopSequences' in config and not isinstance(config['stopSequences'], (list, tuple)):
                problems.append(_type_error('inferenceConfig.stopSequences', config['stopSequences'], seq))
    if problems:
        raise ParamValidationError(report='\n'.join(problems))


def _bedrock_model(model_id, region):
    """(model ID, its catalog entry) for a modelId as Converse takes it: a model ID, an inference profile ID or an ARN."""
    ident = model_id
    arn = re.match(r'arn:aws[\w-]*:bedrock:[a-z0-9-]*:(?:\d{12})?:(?:foundation-model|inference-profile)/(.+)$', model_id)
    if arn:
        ident = arn.group(1)
    models = _bedrock()['models']
    if ident in models:
        if region not in models[ident].get('inRegion', []):
            _bedrock_fail('ValidationException', f"Invocation of model ID {ident} with on-demand throughput isn't supported. "
                                                 'Retry your request with the ID or ARN of an inference profile that contains this model.')
        return ident, models[ident]
    prefix, _, rest = ident.partition('.')
    if rest in models and region in models[rest].get('profiles', {}).get(prefix, []):
        return rest, models[rest]
    _bedrock_fail('ValidationException', 'The provided model identifier is invalid.')


def _bedrock_check(messages, system, config, spec):
    """What the service refuses with a ValidationException. Returns (system text, [(role, text)])."""
    turns = []
    system_text = '\n'.join(block.get('text', '') for block in system)
    for n, message in enumerate(messages):
        role = message['role']
        if role not in ('user', 'assistant', 'system'):
            _bedrock_fail('ValidationException', f"1 validation error detected: Value '{role}' at 'messages.{n + 1}.member.role' "
                                                 'failed to satisfy constraint: Member must satisfy enum value set: [user, assistant, system]')
        texts = []
        if not message['content']:
            _bedrock_fail('ValidationException', f'The content field in the Message object at messages.{n} is empty. '
                                                 'Add a ContentBlock object to the content field and try again.')
        for k, block in enumerate(message['content']):
            if 'text' not in block:
                raise PracticeAccountError('The practice model reads text only: every content block needs a "text" key. '
                                           'Images, documents and tools are for the real Amazon Bedrock.')
            if not block['text'].strip():
                _bedrock_fail('ValidationException', f'The text field in the ContentBlock object at messages.{n}.content.{k} is blank. '
                                                     'Add text to the text field, and try again.')
            texts.append(block['text'])
        if role == 'system':
            system_text = '\n'.join(filter(None, [system_text, *texts]))
        else:
            turns.append((role, '\n'.join(texts)))
    if not turns or turns[0][0] != 'user':
        _bedrock_fail('ValidationException', 'A conversation must start with a user message. '
                                             'Try again with a conversation that starts with a user message.')
    for (before, _), (after, _) in zip(turns, turns[1:]):
        if before == after:
            _bedrock_fail('ValidationException', 'A conversation must alternate between user and assistant roles. '
                                                 'Make sure the conversation alternates between user and assistant roles and try again.')
    if turns[-1][0] != 'user':
        raise PracticeAccountError("The practice model doesn't continue an assistant message. End the conversation with a user message.")
    for key in ('temperature', 'topP'):
        if config.get(key) is not None and config[key] > 1:
            _bedrock_fail('ValidationException', f"1 validation error detected: Value '{config[key]}' at 'inferenceConfig.{key}' "
                                                 'failed to satisfy constraint: Member must have value less than or equal to 1')
    if config.get('maxTokens') is not None and config['maxTokens'] > spec['maxOutput']:
        _bedrock_fail('ValidationException', f"The maximum tokens you requested exceeds the model limit of {spec['maxOutput']}. "
                                             f"Try again with a maximum tokens value that is lower than {spec['maxOutput']}.")
    return system_text, turns


def _bedrock_fault(user_text):
    """The scenario's next failure for this prompt, if any: (code, message)."""
    for fault in _bedrock()['faults']:
        if fault.get('match') and fault['match'] not in user_text:
            continue
        fault['_seen'] = fault.get('_seen', 0) + 1
        times, after = fault.get('times', 1), fault.get('after', 0)
        if fault['_seen'] > after and (times < 0 or fault['_seen'] <= after + times):
            return fault.get('code', 'ThrottlingException'), fault.get('message')
    return None


# --- The stand-in model -----------------------------------------------------

_SUBJECT_LINE = re.compile(r'^\s*(?:subject|title)\s*:\s*(.+)$', re.I)
_HEADER_LINE = re.compile(r'^\s*(?:ticket(?: id)?|id|from|requester|opened|team|priority|date|to)\s*:', re.I)
_GREETING = re.compile(r'^(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))\b[^.!?\n]{0,30}[,.!]\s*', re.I)
_SIGNOFF = re.compile(r'^(?:thanks|thank you|many thanks|regards|best|cheers)\b', re.I)

BEDROCK_CATEGORIES = [
    ('Security', ('phishing', 'malware', 'virus', 'suspicious', 'ransom', 'hacked', 'breach', 'stolen')),
    ('Network', ('vpn', 'wi-fi', 'wifi', 'network', 'internet', 'dns', 'firewall', 'ethernet', 'router', 'offline')),
    ('Accounts', ('password', 'login', 'log in', 'sign in', 'locked out', 'mfa', 'account', 'permission', 'access to', 'license')),
    ('Desktop Support', ('laptop', 'printer', 'monitor', 'screen', 'keyboard', 'mouse', 'battery', 'docking', 'headset',
                         'install', 'update', 'slow', 'crash')),
]
_LOW_WORDS = ('no rush', 'not urgent', 'when you have time', 'whenever', 'low priority', 'nice to have', 'next week', 'next month')
_HIGH_WORDS = ('urgent', 'asap', 'immediately', 'outage', 'is down', 'are down', "can't work", 'cannot work', 'nobody can',
               'no one can', 'everyone', 'production', 'deadline', 'payroll', 'locked out')


def _bedrock_split(user_text):
    """(the request, the text to work on). Tags like <ticket>...</ticket> mark the text most clearly."""
    tagged = re.search(r'<(\w+)>(.*?)</\1>', user_text, re.S)
    if tagged:
        return user_text[:tagged.start()] + user_text[tagged.end():], tagged.group(2)
    lines = user_text.splitlines()
    for n, line in enumerate(lines):
        if _SUBJECT_LINE.match(line) or _HEADER_LINE.match(line):
            return '\n'.join(lines[:n]), '\n'.join(lines[n:])
    paragraphs = re.split(r'\n\s*\n', user_text.strip(), maxsplit=1)
    if len(paragraphs) == 2 and paragraphs[1].strip():
        return paragraphs[0], paragraphs[1]
    first, newline, rest = user_text.strip().partition('\n')
    if newline and first.rstrip().endswith(':') and rest.strip():
        return first, rest
    inline = re.match(r'(.{0,120}?:)\s+(.{40,})$', user_text.strip(), re.S)
    if inline:
        return inline.group(1), inline.group(2)
    return '', user_text


def bedrock_summary(data, variant=0):
    """The stand-in's whole skill: {"summary", "category", "urgency"} for a ticket's text."""
    subject, body = '', []
    for line in data.splitlines():
        found = _SUBJECT_LINE.match(line)
        if found and not subject:
            subject = found.group(1).strip().rstrip('.!')
        elif not _HEADER_LINE.match(line):
            body.append(line)
    text = _GREETING.sub('', ' '.join(' '.join(body).split()))
    picked = ''
    for sentence in re.split(r'(?<=[.!?])\s+', text):
        if not sentence.strip() or _SIGNOFF.match(sentence.strip()):
            continue
        picked = f'{picked} {sentence.strip()}'.strip()
        if len(picked) >= 70:
            break
    if len(picked) > 200:
        picked = picked[:197].rsplit(' ', 1)[0] + '...'
    picked = picked[:1].upper() + picked[1:]
    if subject and picked:
        summary = [f'{subject}: {picked}', f'{picked} ({subject})', f'Reported: {subject}. {picked}'][variant % 3]
    else:
        summary = picked or (subject + '.' if subject else 'There is no text to summarize.')
    low = f'{subject} {text}'.lower()
    scores = [(sum(word in low for word in words), -n, name) for n, (name, words) in enumerate(BEDROCK_CATEGORIES)]
    best = max(scores)
    urgency = 'low' if any(w in low for w in _LOW_WORDS) else 'high' if any(w in low for w in _HIGH_WORDS) else 'medium'
    return {'summary': summary, 'category': best[2] if best[0] else 'Other', 'urgency': urgency}


def _bedrock_style(result, style):
    """A JSON reply, clean or wrong in one of the ways real models get it wrong."""
    clean = json.dumps(result)
    if isinstance(style, dict):
        return style.get('text', clean)
    if style == 'fenced':
        return '```json\n' + json.dumps(result, indent=2) + '\n```'
    if style == 'prose':
        return f'Here is the summary of the ticket:\n\n{clean}\n\nLet me know if you need anything else.'
    if style == 'invalid':
        return clean[:-1] + ',}'
    if style == 'missing':
        return json.dumps({k: v for k, v in result.items() if k != 'category'})
    if style == 'wrong-value':
        return json.dumps({**result, 'urgency': 'critical'})
    return clean


def _bedrock_reply(system_text, user_text, config):
    b = _bedrock()
    request, data = _bedrock_split(user_text)
    # Like a real model at a higher temperature, the wording changes when the same text is sent again.
    # The model's own default is 0.7, so a call that sets no temperature varies too.
    temperature = config.get('temperature')
    seen = b['seen'].get(data, 0)
    b['seen'][data] = seen + 1
    result = bedrock_summary(data, seen if (0.7 if temperature is None else temperature) >= 0.5 else 0)
    if 'json' not in f'{system_text}\n{request}'.lower():
        if len(data.split()) < 12:  # a question or a greeting, not a ticket
            return ("I'm the practice model: a small stand-in that can only summarize help desk tickets. "
                    'Send me a ticket of a sentence or two. A real model on Amazon Bedrock would answer this.')
        return result['summary']
    style = next((q.get('style') for q in b['quirks'] if q.get('match', '') in user_text), None)
    return _bedrock_style(result, style)


def _bedrock_attempt(client, model_id, messages, system, config, entry):
    b = _bedrock()
    ident, spec = _bedrock_model(model_id, client._region)
    if ident in b['denied']:
        _bedrock_fail('AccessDeniedException',
                      f"User: arn:aws:iam::{_account()}:user/{STATE.get('user', 'learner')} is not authorized to perform: "
                      f"bedrock:InvokeModel on resource: arn:aws:bedrock:{client._region}::foundation-model/{ident} "
                      'because no identity-based policy allows the bedrock:InvokeModel action')
    system_text, turns = _bedrock_check(messages, system, config, spec)
    user_text = turns[-1][1]
    entry.update(system=system_text[:6000], user=user_text[:6000], userLength=len(user_text))
    input_tokens = _tokens(system_text) + sum(_tokens(text) for _, text in turns)
    if input_tokens > spec['contextWindow']:
        _bedrock_fail('ValidationException', 'Input is too long for requested model.')
    fault = _bedrock_fault(user_text)
    if fault:
        b['streak'] += 1
        if b['streak'] > _STREAK_LIMIT:
            raise PracticeAccountError(f'More than {_STREAK_LIMIT} calls in a row have failed. Does your retry loop ever stop?')
        _bedrock_fail(*fault)
    b['streak'] = 0
    reply = _bedrock_reply(system_text, user_text, config)
    output_tokens, stop = _tokens(reply), 'end_turn'
    limit = config.get('maxTokens')
    if limit is not None and output_tokens > limit:  # cut off in mid-sentence, as a real model is
        reply, output_tokens, stop = reply[:limit * 4], limit, 'max_tokens'
    # A stop sequence ends the reply just before its first appearance
    cuts = [reply.find(seq) for seq in config.get('stopSequences') or [] if isinstance(seq, str) and seq and seq in reply]
    if cuts:
        reply, stop = reply[:min(cuts)], 'stop_sequence'
        output_tokens = _tokens(reply)
    latency = b['latencyMs'] if b['latencyMs'] is not None else 150 + 9 * output_tokens + input_tokens // 25
    _bedrock_wait(latency / 1000)
    entry.update(reply=reply[:6000], stopReason=stop, inputTokens=input_tokens, outputTokens=output_tokens, latencyMs=latency)
    return {'output': {'message': {'role': 'assistant', 'content': [{'text': reply}]}}, 'stopReason': stop,
            'usage': {'inputTokens': input_tokens, 'outputTokens': output_tokens, 'totalTokens': input_tokens + output_tokens},
            'metrics': {'latencyMs': latency}}


def _bedrock_converse(client, modelId, messages=None, system=None, inferenceConfig=None, **extra):
    for name in _BEDROCK_UNSUPPORTED:
        if extra.get(name) is not None:
            raise PracticeAccountError(f"The practice model doesn't support {name}. It takes modelId, messages, system and inferenceConfig.")
    _bedrock_shape(messages, system, inferenceConfig)
    b = _bedrock()
    entry = {'modelId': modelId, 'region': client._region, 'messages': len(messages or []),
             'inferenceConfig': _summary(inferenceConfig or {}), 'system': '', 'user': '', 'attempts': 0, 'error': None}
    b['log'].append(entry)
    allowed = _total_attempts(client.meta.config)
    while True:
        entry['attempts'] += 1
        b['attempts'] += 1
        try:
            out = _bedrock_attempt(client, modelId, messages or [], system or [], inferenceConfig or {}, entry)
        except ClientError as e:
            code = e.response['Error']['Code']
            if code in _BEDROCK_RETRYABLE and entry['attempts'] < allowed:
                # The SDK waits and tries again by itself: 1, 2, 4... seconds after throttling, never more than 20
                _bedrock_wait(min(20.0, _BEDROCK_RETRYABLE[code] * 2 ** (entry['attempts'] - 1)))
                continue
            entry['error'] = code
            e.response['ResponseMetadata']['RetryAttempts'] = entry['attempts'] - 1
            raise
        out['_retries'] = entry['attempts'] - 1
        return out


_BEDROCK_USE_CONVERSE = 'Use converse(), as the tutorial does: one request shape that works with every model.'


# ----------------------------------------------------------------------------
# Service table
# ----------------------------------------------------------------------------

_FILTERS = {'Filters': 'filters'}

SERVICES = {
    'sts': {
        'get_caller_identity': {'fn': _sts_identity},
    },
    'ec2': {
        'describe_instances': {'fn': _ec2_describe_instances, 'optional': ['Filters', 'InstanceIds', 'MaxResults', 'NextToken', 'DryRun'],
                               'types': {**_FILTERS, 'InstanceIds': 'list'}, 'paginate': ('NextToken', 'NextToken', 'MaxResults'), 'result': 'Reservations'},
        'describe_volumes': {'fn': _ec2_describe_volumes, 'optional': ['Filters', 'VolumeIds', 'MaxResults', 'NextToken', 'DryRun'],
                             'types': {**_FILTERS, 'VolumeIds': 'list'}, 'paginate': ('NextToken', 'NextToken', 'MaxResults'), 'result': 'Volumes'},
        'describe_snapshots': {'fn': _ec2_describe_snapshots,
                               'optional': ['Filters', 'OwnerIds', 'SnapshotIds', 'RestorableByUserIds', 'MaxResults', 'NextToken', 'DryRun'],
                               'types': {**_FILTERS, 'OwnerIds': 'list', 'SnapshotIds': 'list'},
                               'paginate': ('NextToken', 'NextToken', 'MaxResults'), 'result': 'Snapshots'},
        'describe_addresses': {'fn': _ec2_describe_addresses, 'optional': ['Filters', 'PublicIps', 'AllocationIds', 'DryRun'],
                               'types': {**_FILTERS, 'PublicIps': 'list', 'AllocationIds': 'list'}},
        'describe_regions': {'fn': _ec2_describe_regions, 'optional': ['RegionNames', 'AllRegions', 'Filters', 'DryRun'], 'types': _FILTERS},
        'create_tags': {'fn': _ec2_create_tags, 'required': ['Resources', 'Tags'], 'optional': ['DryRun'], 'types': {'Resources': 'list', 'Tags': 'list'}},
        'run_instances': {'unsupported': 'This tutorial only looks at what already exists.'},
        'stop_instances': {'unsupported': 'The report only lists and tags. Stopping or deleting is a decision for a person.'},
        'terminate_instances': {'unsupported': 'The report only lists and tags. Stopping or deleting is a decision for a person.'},
        'delete_volume': {'unsupported': 'The report only lists and tags. Stopping or deleting is a decision for a person.'},
        'delete_snapshot': {'unsupported': 'The report only lists and tags. Stopping or deleting is a decision for a person.'},
        'release_address': {'unsupported': 'The report only lists and tags. Stopping or deleting is a decision for a person.'},
    },
    's3': {
        'put_object': {'fn': _s3_put_object, 'required': ['Bucket', 'Key'],
                       'optional': ['Body', 'ContentType', 'Metadata', 'CacheControl', 'ContentEncoding', 'ServerSideEncryption', 'StorageClass', 'Tagging']},
        'get_object': {'fn': _s3_get_object, 'required': ['Bucket', 'Key'], 'optional': ['Range', 'VersionId', 'IfMatch']},
        'head_object': {'fn': _s3_head_object, 'required': ['Bucket', 'Key'], 'optional': ['VersionId']},
        'delete_object': {'fn': _s3_delete_object, 'required': ['Bucket', 'Key'], 'optional': ['VersionId'], 'status': 204},
        'copy_object': {'fn': _s3_copy_object, 'required': ['Bucket', 'Key', 'CopySource'],
                        'optional': ['Metadata', 'MetadataDirective', 'ContentType', 'StorageClass', 'ServerSideEncryption']},
        'list_objects_v2': {'fn': _s3_list_objects_v2, 'required': ['Bucket'],
                            'optional': ['Prefix', 'Delimiter', 'MaxKeys', 'ContinuationToken', 'StartAfter', 'EncodingType', 'FetchOwner'],
                            'paginate': ('ContinuationToken', 'NextContinuationToken', 'MaxKeys'), 'result': 'Contents'},
        'list_objects': {'unsupported': 'Use list_objects_v2, the current version.'},
        'list_buckets': {'fn': _s3_list_buckets},
        'create_bucket': {'fn': _s3_create_bucket, 'required': ['Bucket'], 'optional': ['CreateBucketConfiguration', 'ACL']},
        'upload_file': {'fn': _s3_upload_file, 'required': ['Filename', 'Bucket', 'Key'], 'optional': ['ExtraArgs', 'Callback', 'Config'],
                        'positional': ['Filename', 'Bucket', 'Key'], 'meta': False},
        'download_file': {'fn': _s3_download_file, 'required': ['Bucket', 'Key', 'Filename'], 'optional': ['ExtraArgs', 'Callback', 'Config'],
                          'positional': ['Bucket', 'Key', 'Filename'], 'meta': False},
    },
    'sns': {
        'create_topic': {'fn': _sns_create_topic, 'required': ['Name'], 'optional': ['Attributes', 'Tags']},
        'publish': {'fn': _sns_publish, 'required': ['Message'],
                    'optional': ['TopicArn', 'TargetArn', 'PhoneNumber', 'Subject', 'MessageStructure', 'MessageAttributes',
                                 'MessageGroupId', 'MessageDeduplicationId'], 'types': {'Message': 'str', 'Subject': 'str'}},
        'subscribe': {'fn': _sns_subscribe, 'required': ['TopicArn', 'Protocol'], 'optional': ['Endpoint', 'Attributes', 'ReturnSubscriptionArn']},
        'list_topics': {'fn': _sns_list_topics, 'optional': ['NextToken']},
        'list_subscriptions_by_topic': {'fn': _sns_list_subscriptions_by_topic, 'required': ['TopicArn'], 'optional': ['NextToken']},
    },
    'sqs': {
        'create_queue': {'fn': _sqs_create_queue, 'required': ['QueueName'], 'optional': ['Attributes', 'tags'],
                         'types': {'QueueName': 'text', 'Attributes': 'strmap', 'tags': 'strmap'}},
        'get_queue_url': {'fn': _sqs_get_queue_url, 'required': ['QueueName'], 'optional': ['QueueOwnerAWSAccountId'],
                          'types': {'QueueName': 'text', 'QueueOwnerAWSAccountId': 'text'}},
        'list_queues': {'fn': _sqs_list_queues, 'optional': ['QueueNamePrefix', 'NextToken', 'MaxResults'],
                        'types': {'QueueNamePrefix': 'text', 'NextToken': 'text', 'MaxResults': 'int'},
                        'paginate': ('NextToken', 'NextToken', 'MaxResults'), 'result': 'QueueUrls'},
        'get_queue_attributes': {'fn': _sqs_get_queue_attributes, 'required': ['QueueUrl'], 'optional': ['AttributeNames'],
                                 'types': {'QueueUrl': 'text', 'AttributeNames': 'strings'}},
        'set_queue_attributes': {'fn': _sqs_set_queue_attributes, 'required': ['QueueUrl', 'Attributes'],
                                 'types': {'QueueUrl': 'text', 'Attributes': 'strmap'}},
        'send_message': {'fn': _sqs_send_message, 'required': ['QueueUrl', 'MessageBody'],
                         'optional': ['DelaySeconds', 'MessageAttributes', 'MessageSystemAttributes', 'MessageDeduplicationId', 'MessageGroupId'],
                         'types': {'QueueUrl': 'text', 'MessageBody': 'text', 'DelaySeconds': 'int', 'MessageDeduplicationId': 'text',
                                   'MessageGroupId': 'text'}},
        'send_message_batch': {'fn': _sqs_send_message_batch, 'required': ['QueueUrl', 'Entries'],
                               'types': {'QueueUrl': 'text', 'Entries': 'entries'}, 'entries': {'Entries': _SQS_ENTRY}},
        'receive_message': {'fn': _sqs_receive_message, 'required': ['QueueUrl'],
                            'optional': ['AttributeNames', 'MessageSystemAttributeNames', 'MessageAttributeNames', 'MaxNumberOfMessages',
                                         'VisibilityTimeout', 'WaitTimeSeconds', 'ReceiveRequestAttemptId'],
                            'types': {'QueueUrl': 'text', 'AttributeNames': 'strings', 'MessageSystemAttributeNames': 'strings',
                                      'MessageAttributeNames': 'strings', 'MaxNumberOfMessages': 'int', 'VisibilityTimeout': 'int',
                                      'WaitTimeSeconds': 'int', 'ReceiveRequestAttemptId': 'text'}},
        'delete_message': {'fn': _sqs_delete_message, 'required': ['QueueUrl', 'ReceiptHandle'],
                           'types': {'QueueUrl': 'text', 'ReceiptHandle': 'text'}},
        'delete_message_batch': {'fn': _sqs_delete_message_batch, 'required': ['QueueUrl', 'Entries'],
                                 'types': {'QueueUrl': 'text', 'Entries': 'entries'},
                                 'entries': {'Entries': {'required': ['Id', 'ReceiptHandle'], 'types': {'Id': 'text', 'ReceiptHandle': 'text'}}}},
        'change_message_visibility': {'fn': _sqs_change_message_visibility, 'required': ['QueueUrl', 'ReceiptHandle', 'VisibilityTimeout'],
                                      'types': {'QueueUrl': 'text', 'ReceiptHandle': 'text', 'VisibilityTimeout': 'int'}},
        'purge_queue': {'fn': _sqs_purge_queue, 'required': ['QueueUrl'], 'types': {'QueueUrl': 'text'}},
        'delete_queue': {'fn': _sqs_delete_queue, 'required': ['QueueUrl'], 'types': {'QueueUrl': 'text'}},
        'start_message_move_task': {'fn': _sqs_start_message_move_task, 'required': ['SourceArn'],
                                    'optional': ['DestinationArn', 'MaxNumberOfMessagesPerSecond'],
                                    'types': {'SourceArn': 'text', 'DestinationArn': 'text', 'MaxNumberOfMessagesPerSecond': 'int'}},
        **{name: {'unsupported': why} for name, why in _SQS_UNSUPPORTED.items()},
    },
    'bedrock-runtime': {
        'converse': {'fn': _bedrock_converse, 'required': ['modelId'],
                     'optional': ['messages', 'system', 'inferenceConfig', 'toolConfig', 'guardrailConfig', 'additionalModelRequestFields',
                                  'promptVariables', 'additionalModelResponseFieldPaths', 'requestMetadata', 'performanceConfig',
                                  'serviceTier', 'outputConfig', 'projectIdentifier'],
                     'types': {'modelId': 'str'}, 'content_type': 'application/json'},
        'converse_stream': {'unsupported': "The practice model answers in one piece. " + _BEDROCK_USE_CONVERSE},
        'count_tokens': {'unsupported': 'Read the token counts from a reply instead: response["usage"].'},
        'invoke_model': {'unsupported': _BEDROCK_USE_CONVERSE},
        'invoke_model_with_response_stream': {'unsupported': _BEDROCK_USE_CONVERSE},
    },
    'dynamodb': {
        'put_item': {'unsupported': "Use the table resource, like the tutorial: boto3.resource('dynamodb').Table('...').put_item(Item={...})."},
        'get_item': {'unsupported': "Use the table resource, like the tutorial: boto3.resource('dynamodb').Table('...').get_item(Key={...})."},
        'describe_table': {'fn': lambda client, TableName: {'Table': _table_desc(TableName)}, 'required': ['TableName']},
        'list_tables': {'fn': lambda client, **_: {'TableNames': sorted(STATE.get('dynamodb', {}))}, 'optional': ['Limit', 'ExclusiveStartTableName']},
    },
}


# ----------------------------------------------------------------------------
# DynamoDB (the table resource, the way most Python code uses it)
# ----------------------------------------------------------------------------


def _table_desc(name):
    t = STATE.get('dynamodb', {}).get(name)
    if t is None:
        _fail('dynamodb', 'describe_table', 'ResourceNotFoundException', f'Requested resource not found: Table: {name} not found')
    return {'TableName': name, 'TableStatus': 'ACTIVE', 'ItemCount': len(t['items']),
            'KeySchema': [{'AttributeName': k, 'KeyType': 'HASH' if i == 0 else 'RANGE'} for i, k in enumerate(t['key'])],
            'BillingModeSummary': {'BillingMode': 'PAY_PER_REQUEST'}}


class ConditionBase:
    def __and__(self, other):
        return _Logic('AND', self, other)

    def __or__(self, other):
        return _Logic('OR', self, other)

    def __invert__(self):
        return _Logic('NOT', self, None)


class _Logic(ConditionBase):
    def __init__(self, kind, a, b):
        self.kind, self.a, self.b = kind, a, b

    def test(self, item):
        if self.kind == 'AND':
            return self.a.test(item) and self.b.test(item)
        if self.kind == 'OR':
            return self.a.test(item) or self.b.test(item)
        return not self.a.test(item)


class _Cond(ConditionBase):
    def __init__(self, name, op, *values):
        self.name, self.op, self.values = name, op, values

    def test(self, item):
        present = self.name in item
        value = item.get(self.name)
        if self.op == 'exists':
            return present
        if self.op == 'not_exists':
            return not present
        if not present:
            return False
        v = [_store(x, self.name) for x in self.values]
        try:
            return {
                'eq': lambda: value == v[0], 'ne': lambda: value != v[0], 'lt': lambda: value < v[0], 'lte': lambda: value <= v[0],
                'gt': lambda: value > v[0], 'gte': lambda: value >= v[0], 'begins_with': lambda: str(value).startswith(str(v[0])),
                'between': lambda: v[0] <= value <= v[1], 'contains': lambda: v[0] in value, 'is_in': lambda: value in v[0],
            }[self.op]()
        except TypeError:
            return False


class Attr:
    def __init__(self, name):
        self.name = name

    def eq(self, value): return _Cond(self.name, 'eq', value)
    def ne(self, value): return _Cond(self.name, 'ne', value)
    def lt(self, value): return _Cond(self.name, 'lt', value)
    def lte(self, value): return _Cond(self.name, 'lte', value)
    def gt(self, value): return _Cond(self.name, 'gt', value)
    def gte(self, value): return _Cond(self.name, 'gte', value)
    def begins_with(self, value): return _Cond(self.name, 'begins_with', value)
    def between(self, low, high): return _Cond(self.name, 'between', low, high)
    def contains(self, value): return _Cond(self.name, 'contains', value)
    def is_in(self, values): return _Cond(self.name, 'is_in', values)
    def exists(self): return _Cond(self.name, 'exists')
    def not_exists(self): return _Cond(self.name, 'not_exists')
    def attribute_type(self, value): raise PracticeAccountError('attribute_type() isn\'t in the practice account.')


class Key(Attr):
    pass


_COND_TOKEN = re.compile(r'\s*((?:attribute_not_exists|attribute_exists|begins_with|AND|OR|NOT)\b|<>|<=|>=|[=<>(),]|[#:]?[A-Za-z_][A-Za-z0-9_.]*)', re.I)


def _parse_condition(expr, names, values, op):
    """Parse the string form: attribute_not_exists(order_id), #s = :done AND total > :zero."""
    tokens, pos = [], 0
    while pos < len(expr):
        m = _COND_TOKEN.match(expr, pos)
        if not m or not m.group(1):
            if expr[pos:].strip() == '':
                break
            _fail('dynamodb', op, 'ValidationException', f'Invalid ConditionExpression: Syntax error; token: "{expr[pos:].strip()[:10]}"')
        tokens.append(m.group(1))
        pos = m.end()

    def name(tok):
        if tok.startswith('#'):
            if tok not in (names or {}):
                _fail('dynamodb', op, 'ValidationException',
                      f'Invalid ConditionExpression: An expression attribute name used in the document path is not defined; attribute name: {tok}')
            return names[tok]
        return tok

    def value(tok):
        if tok not in (values or {}):
            _fail('dynamodb', op, 'ValidationException',
                  f'Invalid ConditionExpression: An expression attribute value used in expression is not defined; attribute value: {tok}')
        return values[tok]

    i = 0

    def parse_or():
        nonlocal i
        left = parse_and()
        while i < len(tokens) and tokens[i].upper() == 'OR':
            i += 1
            left = left | parse_and()
        return left

    def parse_and():
        nonlocal i
        left = parse_not()
        while i < len(tokens) and tokens[i].upper() == 'AND':
            i += 1
            left = left & parse_not()
        return left

    def parse_not():
        nonlocal i
        if i < len(tokens) and tokens[i].upper() == 'NOT':
            i += 1
            return ~parse_not()
        return parse_atom()

    def expect(tok):
        nonlocal i
        if i >= len(tokens) or tokens[i] != tok:
            _fail('dynamodb', op, 'ValidationException', f'Invalid ConditionExpression: Syntax error; expected "{tok}"')
        i += 1

    def parse_atom():
        nonlocal i
        if i >= len(tokens):
            _fail('dynamodb', op, 'ValidationException', 'Invalid ConditionExpression: The expression can not be empty;')
        tok = tokens[i]
        low = tok.lower()
        if low in ('attribute_not_exists', 'attribute_exists', 'begins_with'):
            i += 1
            expect('(')
            attr = name(tokens[i]); i += 1
            if low == 'begins_with':
                expect(',')
                v = value(tokens[i]); i += 1
                expect(')')
                return Attr(attr).begins_with(v)
            expect(')')
            return Attr(attr).not_exists() if low == 'attribute_not_exists' else Attr(attr).exists()
        if tok == '(':
            i += 1
            inner = parse_or()
            expect(')')
            return inner
        attr = name(tok); i += 1
        if i >= len(tokens):
            _fail('dynamodb', op, 'ValidationException', 'Invalid ConditionExpression: Syntax error; token: "<EOF>"')
        cmp = tokens[i]; i += 1
        rhs = value(tokens[i]); i += 1
        fn = {'=': 'eq', '<>': 'ne', '<': 'lt', '<=': 'lte', '>': 'gt', '>=': 'gte'}.get(cmp)
        if not fn:
            _fail('dynamodb', op, 'ValidationException', f'Invalid ConditionExpression: Syntax error; token: "{cmp}"')
        return getattr(Attr(attr), fn)(rhs)

    cond = parse_or()
    if i != len(tokens):
        _fail('dynamodb', op, 'ValidationException', f'Invalid ConditionExpression: Syntax error; token: "{tokens[i]}"')
    return cond


# The context boto3 serializes numbers with (boto3.dynamodb.types.DYNAMODB_CONTEXT)
_DYNAMODB_CONTEXT = decimal.Context(Emin=-128, Emax=126, prec=38,
                                    traps=[decimal.Clamped, decimal.Overflow, decimal.Inexact, decimal.Rounded, decimal.Underflow])


def _store(value, path):
    """Copy a value the way DynamoDB stores it: numbers become Decimal, floats are refused."""
    if isinstance(value, bool) or value is None or isinstance(value, str):
        return value
    if isinstance(value, float):
        raise TypeError('Float types are not supported. Use Decimal types instead.')
    if isinstance(value, int):
        return decimal.Decimal(value)
    if isinstance(value, decimal.Decimal):
        if not value.is_finite():
            raise TypeError('Infinity and NaN not supported')
        # boto3 refuses a number DynamoDB would have to round (more than 38 digits): raises decimal.Inexact,
        # which is what Decimal(0.1), a Decimal made from a float, runs into
        _DYNAMODB_CONTEXT.create_decimal(value)
        return value
    if isinstance(value, (bytes, bytearray)):
        return bytes(value)
    if isinstance(value, dict):
        return {str(k): _store(v, f'{path}.{k}') for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_store(v, f'{path}[{n}]') for n, v in enumerate(value)]
    if isinstance(value, (set, frozenset)):
        if not value:
            _fail('dynamodb', 'put_item', 'ValidationException', 'One or more parameter values were invalid: An empty set is not allowed')
        return {_store(v, path) for v in value}
    if isinstance(value, (_dt.datetime, _dt.date)):
        raise TypeError(f'Unsupported type "{type(value)}" for value "{value}"')
    raise TypeError(f'Unsupported type "{type(value)}" for value "{value!r}"')


class _BatchWriter:
    def __init__(self, table):
        self._table = table

    def put_item(self, Item):
        self._table.put_item(Item=Item)

    def delete_item(self, Key):
        self._table.delete_item(Key=Key)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


class Table:
    def __init__(self, name, region):
        self.name = self.table_name = name
        self._region = region
        self.meta = types.SimpleNamespace(client=_Client('dynamodb', region))

    def __repr__(self):
        return f"dynamodb.Table(name='{self.name}')"

    def _data(self, op):
        _region_gate('dynamodb', self._region, op)
        t = STATE.get('dynamodb', {}).get(self.name)
        if t is None:
            _fail('dynamodb', op, 'ResourceNotFoundException', 'Requested resource not found')
        return t

    def _keyof(self, op, item, what='item'):
        t = self._data(op)
        key = []
        for name in t['key']:
            if name not in item:
                _fail('dynamodb', op, 'ValidationException',
                      f'One or more parameter values were invalid: Missing the key {name} in the {what}' if what == 'item'
                      else 'The provided key element does not match the schema')
            v = item[name]
            want = t.get('types', {}).get(name, 'S')
            got = 'S' if isinstance(v, str) else 'N' if isinstance(v, (int, decimal.Decimal)) and not isinstance(v, bool) else 'B' if isinstance(v, bytes) else '?'
            if got != want:
                _fail('dynamodb', op, 'ValidationException',
                      f'One or more parameter values were invalid: Type mismatch for key {name} expected: {want} actual: {got}')
            if v == '':
                _fail('dynamodb', op, 'ValidationException',
                      f'One or more parameter values are not valid. The AttributeValue for a key attribute cannot contain an empty string value. Key: {name}')
            key.append(v)
        return tuple(key)

    def _log(self, op, params):
        CALLS.append({'service': 'dynamodb', 'op': op, 'region': self._region, 'table': self.name,
                      'params': {k: _summary(v) for k, v in params.items()}})

    def _condition(self, op, cond, names, values):
        if cond is None:
            return None
        if isinstance(cond, str):
            return _parse_condition(cond, names, values, op)
        return cond

    def put_item(self, *args, **kwargs):
        if args:
            raise TypeError('put_item() only accepts keyword arguments.')
        _check_params('dynamodb', 'put_item', {'required': ['Item'], 'optional': [
            'ConditionExpression', 'ExpressionAttributeNames', 'ExpressionAttributeValues', 'ReturnValues']}, kwargs)
        item = {k: _store(v, k) for k, v in kwargs['Item'].items()}
        self._log('put_item', kwargs)
        key = self._keyof('put_item', item)
        t = self._data('put_item')
        existing = next((x for x in t['items'] if self._keyof('put_item', x) == key), None)
        cond = self._condition('put_item', kwargs.get('ConditionExpression'), kwargs.get('ExpressionAttributeNames'),
                               kwargs.get('ExpressionAttributeValues'))
        if cond is not None and not cond.test(existing or {}):
            _fail('dynamodb', 'put_item', 'ConditionalCheckFailedException', 'The conditional request failed')
        if existing is not None:
            t['items'].remove(existing)
        t['items'].append(item)
        out = {'ResponseMetadata': _meta()}
        if kwargs.get('ReturnValues') == 'ALL_OLD' and existing:
            out['Attributes'] = copy.deepcopy(existing)
        return out

    def get_item(self, *args, **kwargs):
        if args:
            raise TypeError('get_item() only accepts keyword arguments.')
        _check_params('dynamodb', 'get_item', {'required': ['Key'], 'optional': ['ConsistentRead', 'ProjectionExpression', 'ExpressionAttributeNames']}, kwargs)
        self._log('get_item', kwargs)
        key = self._keyof('get_item', {k: _store(v, k) for k, v in kwargs['Key'].items()}, 'key')
        found = next((x for x in self._data('get_item')['items'] if self._keyof('get_item', x) == key), None)
        out = {'ResponseMetadata': _meta()}
        if found is not None:
            out['Item'] = copy.deepcopy(found)  # a missing item means no 'Item' key, not an error
        return out

    def delete_item(self, *args, **kwargs):
        _check_params('dynamodb', 'delete_item', {'required': ['Key'], 'optional': ['ConditionExpression', 'ExpressionAttributeNames', 'ExpressionAttributeValues', 'ReturnValues']}, kwargs)
        self._log('delete_item', kwargs)
        t = self._data('delete_item')
        key = self._keyof('delete_item', {k: _store(v, k) for k, v in kwargs['Key'].items()}, 'key')
        t['items'] = [x for x in t['items'] if self._keyof('delete_item', x) != key]
        return {'ResponseMetadata': _meta()}

    def scan(self, *args, **kwargs):
        _check_params('dynamodb', 'scan', {'optional': ['FilterExpression', 'Limit', 'ExclusiveStartKey', 'ProjectionExpression',
                                                        'ExpressionAttributeNames', 'ExpressionAttributeValues', 'ConsistentRead']}, kwargs)
        self._log('scan', kwargs)
        cond = self._condition('scan', kwargs.get('FilterExpression'), kwargs.get('ExpressionAttributeNames'), kwargs.get('ExpressionAttributeValues'))
        items = [copy.deepcopy(x) for x in self._data('scan')['items']]
        matched = [x for x in items if cond is None or cond.test(x)]
        return {'Items': matched, 'Count': len(matched), 'ScannedCount': len(items), 'ResponseMetadata': _meta()}

    def query(self, *args, **kwargs):
        _check_params('dynamodb', 'query', {'required': ['KeyConditionExpression'], 'optional': [
            'FilterExpression', 'Limit', 'ExclusiveStartKey', 'ScanIndexForward', 'IndexName', 'ProjectionExpression',
            'ExpressionAttributeNames', 'ExpressionAttributeValues', 'ConsistentRead']}, kwargs)
        self._log('query', kwargs)
        names, values = kwargs.get('ExpressionAttributeNames'), kwargs.get('ExpressionAttributeValues')
        kc = self._condition('query', kwargs['KeyConditionExpression'], names, values)
        fc = self._condition('query', kwargs.get('FilterExpression'), names, values)
        items = [copy.deepcopy(x) for x in self._data('query')['items'] if kc.test(x) and (fc is None or fc.test(x))]
        return {'Items': items, 'Count': len(items), 'ScannedCount': len(items), 'ResponseMetadata': _meta()}

    def update_item(self, *args, **kwargs):
        raise PracticeAccountError('update_item() isn\'t in the practice account. Use get_item and put_item for these tasks.')

    def batch_writer(self, overwrite_by_pkeys=None):
        return _BatchWriter(self)


class _Resource:
    def __init__(self, service, region):
        if service != 'dynamodb':
            raise PracticeAccountError(
                f"The practice account supports boto3.resource('dynamodb') only. "
                f"Use boto3.client('{service}') for {service}.")
        self._region = region
        self.meta = types.SimpleNamespace(client=_Client('dynamodb', region))

    def Table(self, name):
        return Table(name, self._region)

    def __repr__(self):
        return 'dynamodb.ServiceResource()'


# ----------------------------------------------------------------------------
# boto3 itself
# ----------------------------------------------------------------------------


def _default_region(explicit):
    return explicit or STATE.get('defaultRegion', STATE.get('region', 'us-east-1'))


class Session:
    def __init__(self, aws_access_key_id=None, aws_secret_access_key=None, aws_session_token=None,
                 region_name=None, botocore_session=None, profile_name=None):
        if aws_access_key_id:
            STATE.setdefault('_flags', {})['hardcodedKeys'] = True
        self.region_name = _default_region(region_name)
        self.profile_name = profile_name or 'default'

    def client(self, service_name, region_name=None, api_version=None, use_ssl=True, verify=None, endpoint_url=None,
               aws_access_key_id=None, aws_secret_access_key=None, aws_session_token=None, config=None):
        if aws_access_key_id:
            STATE.setdefault('_flags', {})['hardcodedKeys'] = True
        region = region_name or (config.region_name if getattr(config, 'region_name', None) else None) or self.region_name
        return _Client(service_name, region, config)

    def resource(self, service_name, region_name=None, api_version=None, use_ssl=True, verify=None, endpoint_url=None,
                 aws_access_key_id=None, aws_secret_access_key=None, aws_session_token=None, config=None):
        return _Resource(service_name, region_name or self.region_name)

    def get_available_regions(self, service_name, partition_name='aws', allow_non_regional=False):
        return list(ALL_REGIONS)

    def get_available_services(self):
        return sorted(SERVICES)

    def get_credentials(self):
        return types.SimpleNamespace(access_key='AKIAIOSFODNN7EXAMPLE', secret_key='(hidden)', token=None, method='shared-credentials-file')


class Config:
    def __init__(self, region_name=None, retries=None, connect_timeout=60, read_timeout=60, **kwargs):
        self.region_name = region_name
        self.retries = retries
        self.connect_timeout = connect_timeout
        self.read_timeout = read_timeout


def client(*args, **kwargs):
    return Session().client(*args, **kwargs)


def resource(*args, **kwargs):
    return Session().resource(*args, **kwargs)


def install():
    """Register boto3 and botocore modules backed by this pretend account."""
    def module(name, **attrs):
        m = types.ModuleType(name)
        m.__dict__.update(attrs)
        sys.modules[name] = m
        return m

    exceptions = module('botocore.exceptions', BotoCoreError=BotoCoreError, ClientError=ClientError,
                        ParamValidationError=ParamValidationError, NoCredentialsError=NoCredentialsError,
                        NoRegionError=NoRegionError, EndpointConnectionError=EndpointConnectionError,
                        UnknownServiceError=UnknownServiceError, OperationNotPageableError=OperationNotPageableError)
    config = module('botocore.config', Config=Config)
    response = module('botocore.response', StreamingBody=StreamingBody)
    module('botocore', exceptions=exceptions, config=config, response=response, __version__='1.40.0')
    conditions = module('boto3.dynamodb.conditions', Key=Key, Attr=Attr, ConditionBase=ConditionBase)
    dynamodb = module('boto3.dynamodb', conditions=conditions)
    session = module('boto3.session', Session=Session)
    boto3 = module('boto3', client=client, resource=resource, Session=Session, session=session, dynamodb=dynamodb,
                   __version__='1.40.0')
    boto3.__path__ = []  # a package, so "import boto3.dynamodb.conditions" works
    dynamodb.__path__ = []
    sys.modules['botocore'].__path__ = []


# ----------------------------------------------------------------------------
# Scenario in, snapshot out
# ----------------------------------------------------------------------------


def _seed(value):
    """A scenario's items arrive as JSON, where 0.25 is a float. In the table it's a Decimal, as if Python had stored it."""
    if isinstance(value, float):
        return decimal.Decimal(repr(value))
    if isinstance(value, dict):
        return {k: _seed(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_seed(v) for v in value]
    return value


def reset(scenario):
    scenario = copy.deepcopy(scenario or {})
    STATE.clear()
    CALLS.clear()
    STATE['account'] = scenario.get('account', '111122223333')
    STATE['user'] = scenario.get('user', 'learner')
    STATE['region'] = scenario.get('region', 'us-east-1')
    STATE['regions'] = scenario.get('regions', ['us-east-1', 'us-east-2', 'us-west-2', 'eu-west-1'])
    STATE['publicSnapshots'] = scenario.get('publicSnapshots', 0)
    STATE['ec2'] = {r: {'instances': d.get('instances', []), 'volumes': d.get('volumes', []),
                        'snapshots': d.get('snapshots', []), 'addresses': d.get('addresses', [])}
                    for r, d in scenario.get('ec2', {}).items()}
    STATE['s3'] = {}
    for bucket, objects in scenario.get('s3', {}).items():
        STATE['s3'][bucket] = {}
        for k, v in objects.items():
            if isinstance(v, str):
                v = {'body': v}
            STATE['s3'][bucket][k] = _obj(v.get('body', '').encode('utf-8'), v.get('contentType', 'text/plain'),
                                          v.get('metadata'), _time(v['modified']) if v.get('modified') else None)
    STATE['sns'] = {}
    for name in scenario.get('sns', []):
        STATE['sns'][f"arn:aws:sns:{STATE['region']}:{STATE['account']}:{name}"] = {'subscriptions': [], 'messages': []}
    STATE['sqs'] = _sqs_seed(scenario.get('sqs'), STATE['region'])
    STATE['sqsDeleted'] = {}
    model = scenario.get('bedrock', {})
    default = {'contextWindow': 128000, 'maxOutput': 10000, 'inRegion': ['us-east-1'], 'profiles': {}}
    STATE['bedrock'] = {
        'models': {**copy.deepcopy(BEDROCK_MODELS),
                   **{k: {**BEDROCK_MODELS.get(k, default), **v} for k, v in model.get('models', {}).items()}},
        'denied': list(model.get('denied', [])), 'faults': model.get('faults', []), 'quirks': model.get('quirks', []),
        'latencyMs': model.get('latencyMs'), 'log': [], 'attempts': 0, 'streak': 0, 'seen': {},
    }
    STATE['dynamodb'] = {}
    for name, t in scenario.get('dynamodb', {}).items():
        STATE['dynamodb'][name] = {'key': t['key'], 'types': t.get('types', {}),
                                   'items': [{k: _store(_seed(v), k) for k, v in item.items()} for item in t.get('items', [])]}
    _START.clear()
    _START.update(checkpoint())


_START = {}


def _clock():
    try:
        import practice_net
        return practice_net._clock
    except ImportError:  # the account is being used without the practice internet
        return {'offset': 0.0}


def checkpoint():
    """For task checks: a copy of the account as it is now, to put back with restore()."""
    return {'state': copy.deepcopy(STATE), 'calls': list(CALLS), 'clock': _clock()['offset']}


def restore(saved=None):
    """For task checks: put a checkpoint() back, or with no argument, the account as the scenario started it.
    A check can then try the learner's functions on a fresh account, whatever earlier runs did, and leave no trace."""
    if saved and saved is not _START and 'clock' in saved:
        # The practice clock too: a check that let 30 seconds pass must not age the learner's
        # own queue, where a message would otherwise be visible again before its time
        _clock()['offset'] = saved['clock']
    saved = saved or _START
    state = copy.deepcopy(saved.get('state', {}))
    STATE.clear()
    STATE.update(state)
    CALLS[:] = saved.get('calls', [])


def snapshot():
    def plain(v):
        if isinstance(v, decimal.Decimal):
            return int(v) if v == v.to_integral_value() else float(v)
        if isinstance(v, dict):
            return {k: plain(x) for k, x in v.items()}
        if isinstance(v, (list, tuple)):
            return [plain(x) for x in v]
        if isinstance(v, (set, frozenset)):
            return sorted(plain(x) for x in v)
        if isinstance(v, bytes):
            return v.decode('utf-8', 'replace')
        if isinstance(v, _dt.datetime):
            return v.isoformat()
        return v

    s3 = {}
    for bucket, objects in STATE.get('s3', {}).items():
        s3[bucket] = {}
        for k, o in objects.items():
            entry = {'size': len(o['data']), 'contentType': o['type'], 'metadata': dict(o['meta'])}
            if len(o['data']) <= 20000:
                entry['text'] = o['data'].decode('utf-8', 'replace')
            s3[bucket][k] = entry
    return {
        'account': STATE.get('account'),
        'ec2': {r: {kind: [{'id': x['id'], 'tags': dict(x.get('tags', {}))} for x in d[kind]]
                    for kind in ('instances', 'volumes', 'snapshots', 'addresses')}
                for r, d in STATE.get('ec2', {}).items()},
        's3': s3,
        'sns': {arn: {'messages': list(t['messages']), 'subscriptions': list(t['subscriptions'])} for arn, t in STATE.get('sns', {}).items()},
        'dynamodb': {name: plain(t['items']) for name, t in STATE.get('dynamodb', {}).items()},
        'sqs': _sqs_snapshot(),
        'bedrock': {'calls': plain(STATE.get('bedrock', {}).get('log', [])[-200:]),
                    'attempts': STATE.get('bedrock', {}).get('attempts', 0)},
        'calls': plain(CALLS[-400:]),
        'callCount': len(CALLS),
        'flags': dict(STATE.get('_flags', {})),
    }
