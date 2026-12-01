// Tutorial 7: an Amazon SQS queue between the upload function of Tutorial 4
// and a slow, unreliable second job (booking a courier for every order).
import { orderFiles } from './04-upload-pipeline';

// ---------------------------------------------------------------------------
// The practice set-up
//   - Queue "shipping-requests": one small JSON message per order.
//   - "https://api.swiftparcel.example/bookings/<order id>": the courier's
//     pretend API. A booking takes 0.8 s of practice time and can fail.
//   - Table "Shipments" (key order_id): one item per order that was booked.
// The practice clock runs the visibility timeout: time.sleep(30) or a long
// poll moves it on at once, so a message can be seen to come back.
// The checks never read what was printed. Their probes start from a fresh
// copy of the account (practice.aws.restore()), run the learner's functions,
// and look at the queue, the table and the calls made to the courier.
// ---------------------------------------------------------------------------

export const QUEUE = 'shipping-requests';
export const DLQ = 'shipping-requests-dlq';
const TABLE = 'Shipments';
const COURIER = 'https://api.swiftparcel.example';
const VISIBILITY = 30;

const ORDERS = orderFiles().good; // the 12 Northwind orders of Tutorial 4
const requestOf = (order) => ({ order_id: order.order_id, partner: order.partner, sku: order.sku, quantity: order.quantity });
const byId = (id) => ORDERS.find((o) => o.order_id === id);
const bodyOf = (id) => JSON.stringify(requestOf(byId(id)));
const idOf = (body) => {
  try {
    return JSON.parse(body).order_id ?? null;
  } catch {
    return null;
  }
};
const DOWN = { status: 503, body: 'Service Unavailable', ms: 800 };

// The courier's API: every order can be booked, except the ones in `broken`
const courier = (broken = {}) => Object.fromEntries(ORDERS.map((o) => [
  `${COURIER}/bookings/${o.order_id}`,
  broken[o.order_id] || { status: 200, body: JSON.stringify({ tracking: `SP-${o.order_id.slice(3)}` }), ms: 800, headers: { 'Content-Type': 'application/json' } },
]));

const shipmentOf = (id, when) => ({ ...requestOf(byId(id)), tracking: `SP-${id.slice(3)}`, booked_at: when });
const shipments = (items = []) => ({ [TABLE]: { key: ['order_id'], items } });
const yesterday = () => `${new Date(Date.now() - 20 * 3600000).toISOString().slice(0, 19)}+00:00`;

// A message from before the two sides agreed on a shape: it can never be shipped
const OLD_FORMAT = '{"order": "NW-1987", "items": 4}';

// What Lambda sends a function for a batch of SQS messages (same shape as practice_aws.sqs_event)
const sqsEvent = (bodies) => ({
  Records: bodies.map((body, n) => ({
    messageId: `0${n}9f36b4-87a3-44ab-83d2-661975830a7d`,
    receiptHandle: `AQEBwJnKyrHigUMZj6rYigCgxlaS3SLy0a${n}Example`,
    body,
    attributes: { ApproximateReceiveCount: '1', SentTimestamp: String(Date.now() - 4000), SenderId: 'AIDAEXAMPLEUSERID1234', ApproximateFirstReceiveTimestamp: String(Date.now() - 1000) },
    messageAttributes: {},
    md5OfBody: 'e4e68fb7bd0e697a0ae8f1bb342846b3',
    eventSource: 'aws:sqs',
    eventSourceARN: `arn:aws:sqs:us-east-1:111122223333:${QUEUE}`,
    awsRegion: 'us-east-1',
  })),
});

// ---------------------------------------------------------------------------
// Code the learner builds up
// ---------------------------------------------------------------------------

const MESSAGES_HEAD = String.raw`# messages.py: what a shipping request looks like on the queue.
# The upload function and the shipping worker both import this file,
# so the two sides can't disagree about what a message holds.
import json
from dataclasses import asdict, dataclass
`;

const MESSAGES_DEMO = String.raw`

request = ShippingRequest(order_id="NW-2001", partner="northwind", sku="CAB-USB-C", quantity=3)
print(to_body(request))
print(from_body(to_body(request)))`;

const MESSAGES_BODY = String.raw`

@dataclass
class ShippingRequest:
    order_id: str
    partner: str
    sku: str
    quantity: int


def to_body(request: ShippingRequest) -> str:
    """The message body for a request: JSON text."""
    return json.dumps(asdict(request))


def from_body(body: str) -> ShippingRequest:
    """The request in a message body. Raises ValueError if the body is no good."""
    data = json.loads(body)  # text that isn't JSON raises JSONDecodeError, a kind of ValueError
    if not isinstance(data, dict):
        raise ValueError("the message body is not a JSON object")
    try:
        request = ShippingRequest(**data)
    except TypeError as e:
        raise ValueError(f"wrong keys in the message body: {e}")
    for name, value in [("order_id", request.order_id), ("partner", request.partner), ("sku", request.sku)]:
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{name} must be text that isn't empty")
    # True and False count as whole numbers in Python (True == 1), so they're refused by name
    if isinstance(request.quantity, bool) or not isinstance(request.quantity, int) or request.quantity <= 0:
        raise ValueError("quantity must be a whole number above 0")
    return request
`;

// The finished module, as later steps import it (no demo lines at the end)
export const MESSAGES_PY = `${MESSAGES_HEAD}${MESSAGES_BODY}`;
const MESSAGES_SOLUTION = `${MESSAGES_HEAD}${MESSAGES_BODY}${MESSAGES_DEMO}`;

const MESSAGES_STARTER = `${MESSAGES_HEAD}${String.raw`

@dataclass
class ShippingRequest:
    order_id: str
    # TODO 1: three more fields: partner (str), sku (str) and quantity (int)


def to_body(request: ShippingRequest) -> str:
    """The message body for a request: JSON text."""
    # TODO 2: asdict(request) is the request as a dictionary. Return it as JSON text.
    return ""


def from_body(body: str) -> ShippingRequest:
    """The request in a message body. Raises ValueError if the body is no good."""
    # TODO 3: json.loads() the body. If the result isn't a dictionary
    #         (isinstance(data, dict)), raise ValueError("...").
    # TODO 4: ShippingRequest(**data) raises TypeError when a key is missing.
    #         Catch it, and raise ValueError("...") instead.
    # TODO 5: type hints aren't checked when the program runs, so check here:
    #         order_id, partner and sku must be text that isn't empty, and
    #         quantity a whole number (isinstance(x, int)) above 0, and not
    #         True or False: for Python a bool is an int too (isinstance(x, bool)).
    #         Raise ValueError("...") for anything else.
    return ShippingRequest(order_id="")
`}${MESSAGES_DEMO}
`;

const INTAKE_HEAD = String.raw`# intake.py: the new last step of the upload function from Tutorial 4.
# The orders of a file are saved. Now ask for each of them to be shipped.
import json

import boto3

from messages import ShippingRequest, to_body

sqs = boto3.client("sqs")
QUEUE_URL = sqs.get_queue_url(QueueName="shipping-requests")["QueueUrl"]


def request_shipping(orders):
    """Put one shipping request on the queue for every order. Returns how many were sent."""
    sent = 0
    for order in orders:  # every order of the file, also one the Orders table had before
`;

const INTAKE_TAIL = String.raw`    return sent


with open("orders.json") as f:
    orders = json.load(f)
print(f"{request_shipping(orders)} shipping requests sent for {len(orders)} orders")`;

const INTAKE_STARTER = `${INTAKE_HEAD}${String.raw`        # TODO: make a ShippingRequest from the order (a dictionary with "order_id",
        #       "partner", "sku", "quantity" and more), send to_body(request) to
        #       QUEUE_URL with sqs.send_message(), and add 1 to sent.
        pass
`}${INTAKE_TAIL}
`;

const INTAKE_SOLUTION = `${INTAKE_HEAD}${String.raw`        request = ShippingRequest(order_id=order["order_id"], partner=order["partner"],
                                  sku=order["sku"], quantity=order["quantity"])
        sqs.send_message(QueueUrl=QUEUE_URL, MessageBody=to_body(request))
        sent += 1
`}${INTAKE_TAIL}`;

const shippingHead = (withClientError) => String.raw`# shipping.py: book the courier for one order, and remember that we did
import json
import logging
import os
import urllib.request
from datetime import datetime, timezone

import boto3
${withClientError ? 'from botocore.exceptions import ClientError\n' : ''}
from messages import ShippingRequest

COURIER_API = os.environ.get("COURIER_API", "${COURIER}")
table = boto3.resource("dynamodb").Table(os.environ.get("TABLE_NAME", "${TABLE}"))
logger = logging.getLogger()


def book_courier(request: ShippingRequest) -> str:
    """Ask the courier to collect one order. Returns the tracking number.
    It takes about a second, every booking is paid for, and it fails when the courier's system does."""
    call = urllib.request.Request(
        f"{COURIER_API}/bookings/{request.order_id}",
        data=json.dumps({"sku": request.sku, "quantity": request.quantity}).encode("utf-8"),
        method="POST",
    )
    with urllib.request.urlopen(call, timeout=10) as response:
        return json.loads(response.read())["tracking"]


def shipment(request: ShippingRequest, tracking: str) -> dict:
    """The item to store for a booked order."""
    return {
        "order_id": request.order_id,
        "partner": request.partner,
        "sku": request.sku,
        "quantity": request.quantity,
        "tracking": tracking,
        "booked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
`;

// As first written: fine as long as every message arrives exactly once
const SHIPPING_NAIVE = `${shippingHead(false)}${String.raw`

def ship(request: ShippingRequest) -> bool:
    """Book the courier for one order and save the shipment."""
    tracking = book_courier(request)
    table.put_item(Item=shipment(request, tracking))
    return True
`}`;

const SHIP_DEMO = String.raw`

if __name__ == "__main__":
    request = ShippingRequest(order_id="NW-2003", partner="northwind", sku="SSD-1TB", quantity=2)
    print("first time: ", ship(request))
    print("second time:", ship(request))
    print("shipments in the table:", table.scan()["Count"])`;

const SHIP_SAFE = String.raw`

def already_shipped(order_id: str) -> bool:
    """True if this order's shipment is in the table."""
    # ConsistentRead: the answer includes a write that another worker made a moment ago
    return "Item" in table.get_item(Key={"order_id": order_id}, ConsistentRead=True)


def ship(request: ShippingRequest) -> bool:
    """Book the courier for one order and save the shipment.
    Returns True if this call booked it, False if the order was shipped already."""
    if already_shipped(request.order_id):
        return False
    tracking = book_courier(request)
    try:
        table.put_item(Item=shipment(request, tracking),
                       ConditionExpression="attribute_not_exists(order_id)")
    except ClientError as e:
        if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        # Another worker saved the order while this one was booking: the courier has two bookings now
        logger.warning("Order %s was booked twice: cancel booking %s", request.order_id, tracking)
        return False
    return True
`;

// The finished module, as the Lambda function imports it
export const SHIPPING_PY = `${shippingHead(true)}${SHIP_SAFE}`;
const SHIP_SOLUTION = `${shippingHead(true)}${SHIP_SAFE}${SHIP_DEMO}`;

const SHIP_STARTER = `${shippingHead(true)}${String.raw`

def already_shipped(order_id: str) -> bool:
    """True if this order's shipment is in the table."""
    # TODO 1: table.get_item(Key={"order_id": order_id}, ConsistentRead=True)
    #         has an "Item" key only when the item exists.
    return False


def ship(request: ShippingRequest) -> bool:
    """Book the courier for one order and save the shipment.
    Returns True if this call booked it, False if the order was shipped already."""
    # TODO 1 (continued): if the order is already shipped, return False
    #         before the courier is called.
    tracking = book_courier(request)
    # TODO 2: two workers can hold the same message at once. Save only if no
    #         shipment for this order exists yet:
    #         ConditionExpression="attribute_not_exists(order_id)".
    #         Catch ClientError: if e.response["Error"]["Code"] is
    #         "ConditionalCheckFailedException", the courier was booked twice after
    #         all: say so with logger.warning("Order %s was booked twice: cancel
    #         booking %s", request.order_id, tracking) and return False.
    #         For any other code, raise.
    table.put_item(Item=shipment(request, tracking))
    return True
`}${SHIP_DEMO}
`;

const WORKER_HEAD = String.raw`# worker.py: take shipping requests off the queue and book the courier
import boto3

from messages import from_body
from shipping import ship

sqs = boto3.client("sqs")
QUEUE_URL = sqs.get_queue_url(QueueName="shipping-requests")["QueueUrl"]


def process_batch():
    """Receive up to 10 messages and ship each one. Returns (shipped, failed)."""
    shipped, failed = 0, 0
`;

const WORKER_TAIL = String.raw`    return shipped, failed


while True:
    shipped, failed = process_batch()
    print(f"shipped {shipped}, failed {failed}")
    if shipped + failed == 0:
        break`;

const WORKER_STARTER = `${WORKER_HEAD}${String.raw`    # TODO 1: receive up to 10 messages, waiting up to 10 seconds for some to
    #         arrive: sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10,
    #         WaitTimeSeconds=10). An empty answer has no "Messages" key.
    messages = []
    for message in messages:
        # TODO 2: turn message["Body"] into a request with from_body() and ship() it.
        #         Only when ship() has returned: delete the message, with its
        #         ReceiptHandle, and add 1 to shipped.
        # TODO 3: if anything goes wrong with this message (except Exception as e),
        #         print its MessageId and the error, and add 1 to failed. Don't delete
        #         it: Amazon SQS hands it out again after the visibility timeout.
        pass
`}${WORKER_TAIL}
`;

const WORKER_SOLUTION = `${WORKER_HEAD}${String.raw`    response = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10, WaitTimeSeconds=10)
    for message in response.get("Messages", []):
        try:
            ship(from_body(message["Body"]))
        except Exception as e:
            print(f"FAILED {message['MessageId']}: {e}")
            failed += 1
            continue  # not deleted: it comes back after the visibility timeout
        sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])
        shipped += 1
`}${WORKER_TAIL}`;

const LAMBDA_HEAD = String.raw`# lambda_function.py: book the courier for each shipping request.
# Trigger: the Amazon SQS queue shipping-requests, batch size 5,
# with ReportBatchItemFailures switched on.
import logging

from messages import from_body
from shipping import ship

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def lambda_handler(event, context):
    failures = []
    for record in event["Records"]:
`;

const LAMBDA_STARTER = `${LAMBDA_HEAD}${String.raw`        # TODO 1: the message is in record["body"] (a small b). Turn it into a
        #         request with from_body() and ship() it.
        # TODO 2: if that raises anything (except Exception), log it with
        #         logger.exception("...") and add
        #         {"itemIdentifier": record["messageId"]} to failures.
        #         Then carry on with the next record.
        pass
    # TODO 3: tell Lambda which messages failed: return {"batchItemFailures": failures}
    return None
`}`;

export const LAMBDA_SOLUTION = `${LAMBDA_HEAD}${String.raw`        try:
            request = from_body(record["body"])
            booked = ship(request)
            logger.info("%s: %s", request.order_id, "shipped" if booked else "was shipped already")
        except Exception:
            logger.exception("Message %s failed (receive number %s)",
                             record["messageId"], record["attributes"]["ApproximateReceiveCount"])
            failures.append({"itemIdentifier": record["messageId"]})
    return {"batchItemFailures": failures}`}`;

const DLQ_HEAD = String.raw`# dead_letters.py: park the messages that can never succeed, and bring them back after a fix
import json

import boto3

sqs = boto3.client("sqs")


def queue_arn(queue_url):
    """A queue's ARN: its full AWS name, which the redrive settings want instead of the URL."""
    answer = sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["QueueArn"])
    return answer["Attributes"]["QueueArn"]
`;

const DLQ_TAIL = String.raw`

main = sqs.get_queue_url(QueueName="shipping-requests")["QueueUrl"]
dlq = sqs.get_queue_url(QueueName="shipping-requests-dlq")["QueueUrl"]
attach_dlq(main, dlq, 3)
# Both messages on the queue have been received 3 times already: the next receive moves them
sqs.receive_message(QueueUrl=main, MaxNumberOfMessages=10, VisibilityTimeout=0)
print("Dead letters waiting:", waiting(dlq))`;

const DLQ_STARTER = `${DLQ_HEAD}${String.raw`

def attach_dlq(queue_url, dlq_url, max_receives):
    """Send the messages of queue_url to dlq_url once they've been received max_receives times."""
    # TODO 1: sqs.set_queue_attributes(QueueUrl=..., Attributes={"RedrivePolicy": ...}).
    #         The policy is JSON text (json.dumps) with two keys:
    #         "deadLetterTargetArn" (the ARN of the dead-letter queue) and "maxReceiveCount".
    pass


def waiting(queue_url):
    """How many messages are waiting in a queue (roughly: Amazon SQS only promises an approximate number)."""
    # TODO 2: the attribute "ApproximateNumberOfMessages", as a number. Attribute values are text.
    return 0


def redrive(dlq_url):
    """Move everything in the dead-letter queue back to the queue it came from."""
    # TODO 3: sqs.start_message_move_task(SourceArn=...), with the ARN of the dead-letter queue
    pass
`}${DLQ_TAIL}
`;

const DLQ_SOLUTION = `${DLQ_HEAD}${String.raw`

def attach_dlq(queue_url, dlq_url, max_receives):
    """Send the messages of queue_url to dlq_url once they've been received max_receives times."""
    policy = {"deadLetterTargetArn": queue_arn(dlq_url), "maxReceiveCount": max_receives}
    sqs.set_queue_attributes(QueueUrl=queue_url, Attributes={"RedrivePolicy": json.dumps(policy)})


def waiting(queue_url):
    """How many messages are waiting in a queue (roughly: Amazon SQS only promises an approximate number)."""
    answer = sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["ApproximateNumberOfMessages"])
    return int(answer["Attributes"]["ApproximateNumberOfMessages"])


def redrive(dlq_url):
    """Move everything in the dead-letter queue back to the queue it came from."""
    sqs.start_message_move_task(SourceArn=queue_arn(dlq_url))
`}${DLQ_TAIL}`;

// For the Build step: the worker without a real courier. A booking is just a
// tracking number, and a SKU the "courier" doesn't know makes the message fail.
export const BUILD_LAMBDA = String.raw`# lambda_function.py: the shipping worker, for your own AWS account.
# Trigger: the Amazon SQS queue shipping-requests, with ReportBatchItemFailures.
# There is no real courier here: a booking is just a tracking number. An order
# for a SKU that isn't in KNOWN_SKUS fails, so you have a message to follow on
# its way to the dead-letter queue.
import logging
import os
from datetime import datetime, timezone

import boto3
from botocore.exceptions import ClientError

from messages import ShippingRequest, from_body

KNOWN_SKUS = set(os.environ.get("KNOWN_SKUS", "CAB-USB-C,HDMI-2M,SSD-1TB").split(","))
table = boto3.resource("dynamodb").Table(os.environ.get("TABLE_NAME", "Shipments"))

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def book_courier(request: ShippingRequest) -> str:
    if request.sku not in KNOWN_SKUS:
        raise ValueError(f"the courier has no label for sku {request.sku}")
    return f"SP-{request.order_id}"


def ship(request: ShippingRequest) -> bool:
    """Returns True if this call booked the order, False if it was shipped already."""
    if "Item" in table.get_item(Key={"order_id": request.order_id}, ConsistentRead=True):
        return False
    tracking = book_courier(request)
    try:
        table.put_item(
            Item={
                "order_id": request.order_id,
                "partner": request.partner,
                "sku": request.sku,
                "quantity": request.quantity,
                "tracking": tracking,
                "booked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            },
            ConditionExpression="attribute_not_exists(order_id)",
        )
    except ClientError as e:
        if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise
        logger.warning("Order %s was booked twice: cancel booking %s", request.order_id, tracking)
        return False
    return True


def lambda_handler(event, context):
    failures = []
    for record in event["Records"]:
        try:
            request = from_body(record["body"])
            booked = ship(request)
            logger.info("%s: %s", request.order_id, "shipped" if booked else "was shipped already")
        except Exception:
            logger.exception("Message %s failed (receive number %s)",
                             record["messageId"], record["attributes"]["ApproximateReceiveCount"])
            failures.append({"itemIdentifier": record["messageId"]})
    return {"batchItemFailures": failures}
`;

// ---------------------------------------------------------------------------
// Checks. Feedback is shown as plain text: no Markdown in it.
// ---------------------------------------------------------------------------

const PY_ERROR = '{"type": type(e).__name__, "message": str(e)}';
const pyJson = (value) => `json.loads(r'''${JSON.stringify(value)}''')`;
const missingNames = (names) => `[n for n in (${names.map((n) => `"${n}"`).join(', ')},) if not callable(globals().get(n))]`;
const keepNames = (missing) => `Keep the name${missing.length > 1 ? 's' : ''} ${missing.join(', ')}: the check calls ${missing.length > 1 ? 'them' : 'it'}.`;
const FRESH = 'The check always starts from a fresh copy of the practice account, whatever earlier runs left behind. To see the same in the console, press "Reset the practice account" under it.';
const listOf = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0]);
const count = (list) => list.reduce((seen, x) => ({ ...seen, [x]: (seen[x] || 0) + 1 }), {});

const FIRST_ORDER = requestOf(byId('NW-2001'));

const checkSendOne = ({ result, aws }) => {
  const messages = aws?.sqs?.[QUEUE]?.messages || [];
  if (!messages.length) {
    if (result.error?.type === 'ParamValidationError') return 'boto3 refused the message before sending it: MessageBody must be text, and a dictionary isn\'t. Turn it into JSON text first: MessageBody=json.dumps(order).';
    const elsewhere = Object.entries(aws?.sqs || {}).find(([name, q]) => name !== QUEUE && q.messages.length);
    if (elsewhere) return `That message went to a queue called ${elsewhere[0]}. The shipping worker reads ${QUEUE}, which already exists: look up its URL with sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"] and send there.`;
    if (result.error?.type === 'QueueDoesNotExist') return 'Amazon SQS found no queue there. QueueUrl must be the queue\'s URL, not its name: look it up with sqs.get_queue_url(QueueName="shipping-requests")["QueueUrl"].';
    if (!result.error && /order_id/.test(result.stdout)) return 'That shows the JSON here, but nothing is on the queue yet. Send it: sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(order)).';
    return null;
  }
  const body = messages[messages.length - 1].body;
  let data = null;
  try {
    data = JSON.parse(body);
  } catch {
    if (/'order_id'/.test(body)) return 'The message was sent, but its body is how Python prints a dictionary (single quotes), which isn\'t JSON: the consumer couldn\'t read it. Send json.dumps(order).';
    return `The message was sent, but its body isn't JSON: ${body.slice(0, 60)}. Send json.dumps(order).`;
  }
  if (!data || typeof data !== 'object' || data.order_id !== FIRST_ORDER.order_id || data.quantity !== FIRST_ORDER.quantity) {
    return 'The body is JSON, but it isn\'t the order in the variable `order`. Send json.dumps(order).';
  }
  if (result.error) return null;
  return true;
};

const REQUEST_CASES = [
  ['A good body', JSON.stringify(FIRST_ORDER), true],
  ['A body that isn\'t JSON ("book a courier")', 'book a courier', false],
  ['A body that is a JSON list, not an object,', '["NW-2001", 3]', false],
  ['A body with no "sku" key', JSON.stringify({ order_id: 'NW-2001', partner: 'northwind', quantity: 3 }), false],
  ['A body from the old format ({"order": ..., "items": ...})', OLD_FORMAT, false],
  ['A body whose quantity is the text "3"', JSON.stringify({ ...FIRST_ORDER, quantity: '3' }), false],
  ['A body whose quantity is 0', JSON.stringify({ ...FIRST_ORDER, quantity: 0 }), false],
  ['A body whose quantity is 2.5', JSON.stringify({ ...FIRST_ORDER, quantity: 2.5 }), false],
  ['A body whose quantity is true', JSON.stringify({ ...FIRST_ORDER, quantity: true }), false],
  ['A body with an empty order_id', JSON.stringify({ ...FIRST_ORDER, order_id: '' }), false],
  ['A body that is JSON null', 'null', false],
];

const REQUEST_PROBE = `import dataclasses, json
RESULT = {"missing": ${missingNames(['ShippingRequest', 'to_body', 'from_body'])}}
if not RESULT["missing"]:
    RESULT["dataclass"] = dataclasses.is_dataclass(ShippingRequest)
    RESULT["fields"] = [f.name for f in dataclasses.fields(ShippingRequest)] if RESULT["dataclass"] else []
    try:
        _made = ShippingRequest(order_id="GX-3001", partner="globex", sku="HDMI-2M", quantity=7)
        RESULT["body"] = to_body(_made)
        RESULT["equal"] = _made == ShippingRequest(order_id="GX-3001", partner="globex", sku="HDMI-2M", quantity=7)
    except Exception as e:
        RESULT["makeError"] = ${PY_ERROR}
    RESULT["cases"] = []
    for _text in ${pyJson(REQUEST_CASES.map(([, text]) => text))}:
        try:
            _got = from_body(_text)
            RESULT["cases"].append({"type": type(_got).__name__,
                                    "value": dataclasses.asdict(_got) if dataclasses.is_dataclass(_got) else _got})
        except Exception as e:
            RESULT["cases"].append({"error": type(e).__name__, "valueError": isinstance(e, ValueError), "message": str(e)})`;

const checkRequest = ({ probe }) => {
  if (!probe) return null;
  if (probe.missing?.length) return keepNames(probe.missing);
  const wanted = ['order_id', 'partner', 'sku', 'quantity'];
  if (!probe.dataclass) return 'ShippingRequest should be a dataclass: keep the @dataclass line directly above "class ShippingRequest:".';
  const lacking = wanted.filter((f) => !probe.fields.includes(f));
  if (lacking.length) return `ShippingRequest has no field ${listOf(lacking)} yet (TODO 1). A field is a line like "quantity: int", indented under the class.`;
  if (probe.makeError) return `Making a ShippingRequest and passing it to to_body() failed with ${probe.makeError.type}: ${probe.makeError.message}`;
  if (typeof probe.body !== 'string' || !probe.body) return 'to_body() should return text: json.dumps(asdict(request)) (TODO 2).';
  let sent = null;
  try {
    sent = JSON.parse(probe.body);
  } catch {
    return `to_body() returned text that isn't JSON: ${probe.body.slice(0, 60)}. Use json.dumps(asdict(request)).`;
  }
  if (!sent || sent.order_id !== 'GX-3001' || sent.partner !== 'globex' || sent.sku !== 'HDMI-2M' || sent.quantity !== 7) {
    return 'to_body() should return the four fields of the request it was given, as JSON: json.dumps(asdict(request)).';
  }
  for (const [n, [what, , good]] of REQUEST_CASES.entries()) {
    const got = probe.cases[n] || {};
    if (good) {
      if (got.error) return `${what} was refused by from_body(): ${got.error}: ${got.message}`;
      if (got.type !== 'ShippingRequest') return `from_body() should return a ShippingRequest, but it returned a ${got.type}. Make it with ShippingRequest(**data).`;
      if (got.value?.order_id !== FIRST_ORDER.order_id || got.value?.quantity !== FIRST_ORDER.quantity || got.value?.sku !== FIRST_ORDER.sku) {
        return 'from_body() should return a ShippingRequest with the values from the body. Make it with ShippingRequest(**data), from the dictionary json.loads() gave you.';
      }
    } else if (!got.error) {
      return `${what} came back from from_body() as a request, but no courier could act on it. Raise ValueError for it${/is true/.test(what) ? ' (TODO 5): for Python, True is a whole number too (True == 1), so refuse it by name with isinstance(request.quantity, bool)' : /quantity/.test(what) ? ' (TODO 5): the type hint "quantity: int" checks nothing while the program runs' : ''}.`;
    } else if (!got.valueError) {
      return `${what} made from_body() fail with ${got.error} (${got.message}). The worker only needs to know one thing, "this message is no good": catch that error and raise ValueError("...") instead${got.error === 'TypeError' ? ' (TODO 4)' : ''}.`;
    }
  }
  return true;
};

const PROBE_ORDERS = [
  { order_id: 'GX-3001', partner: 'globex', order_date: '2026-10-29', sku: 'HDMI-2M', quantity: 7, unit_price: '8.99', currency: 'GBP', total: '62.93' },
  { order_id: 'GX-3002', partner: 'globex', order_date: '2026-10-29', sku: 'SSD-1TB', quantity: 1, unit_price: '74.00', currency: 'GBP', total: '74.00' },
  { order_id: 'GX-3003', partner: 'globex', order_date: '2026-10-29', sku: 'DOCK-USB4', quantity: 2, unit_price: '189.00', currency: 'GBP', total: '378.00' },
];

const INTAKE_PROBE = `import json, practice
RESULT = {"missing": ${missingNames(['request_shipping'])}}
if not RESULT["missing"]:
    _now = practice.aws.checkpoint()
    try:
        practice.aws.restore()
        try:
            RESULT["sent"] = request_shipping(${pyJson(PROBE_ORDERS)})
        except Exception as e:
            RESULT["error"] = ${PY_ERROR}
        RESULT["bodies"] = [m["body"] for m in practice.aws.snapshot()["sqs"]["${QUEUE}"]["messages"]]
    finally:
        practice.aws.restore(_now)`;

const checkIntake = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.missing?.length) return result.error ? null : keepNames(probe.missing);
  if (probe.error) return `Called with three other orders, request_shipping() failed with ${probe.error.type}: ${probe.error.message}`;
  const bodies = probe.bodies || [];
  if (!bodies.length) return 'No message reached the queue yet. Inside the loop: sqs.send_message(QueueUrl=QUEUE_URL, MessageBody=to_body(request)).';
  const parsed = bodies.map((body) => {
    try {
      return JSON.parse(body);
    } catch {
      return undefined;
    }
  });
  if (parsed.some((p) => p === undefined)) return 'A message body isn\'t JSON. Send what to_body(request) returns.';
  if (bodies.length === 1 && Array.isArray(parsed[0])) return 'All the orders went into one message. Send one message for each order: then one order that fails can be tried again by itself, and several workers can share the work.';
  if (parsed.some((p) => !p || typeof p !== 'object' || Array.isArray(p))) return 'Each message body should be one shipping request: what to_body(request) returns.';
  const again = PROBE_ORDERS[1].order_id;
  if (bodies.length === PROBE_ORDERS.length - 1 && !parsed.some((p) => p.order_id === again)) {
    return `${again} was in the Orders table before this run, and it got no message. Send a request for every order in the file: if an earlier run stopped between saving and sending, the retry finds the orders saved, and this is the only chance to ask for their shipping. An order that gets two requests is no problem: the consumer will be built to take them.`;
  }
  if (bodies.length !== PROBE_ORDERS.length) return `Given ${PROBE_ORDERS.length} orders, request_shipping() put ${bodies.length} message${bodies.length === 1 ? '' : 's'} on the queue. Send exactly one for each order.`;
  if (parsed.some((p) => 'unit_price' in p || 'total' in p)) return 'The whole order went into the message, prices and all. Make a ShippingRequest with the four fields the shipping worker needs, and send to_body(request).';
  for (const order of PROBE_ORDERS) {
    const got = parsed.find((p) => p.order_id === order.order_id);
    if (!got) return `No message for ${order.order_id} is on the queue. Build each request from the order in the loop: order_id=order["order_id"].`;
    if (got.partner !== order.partner || got.sku !== order.sku || got.quantity !== order.quantity) {
      return `The message for ${order.order_id} should hold its partner, sku and quantity (${order.partner}, ${order.sku}, ${order.quantity}), but it holds ${JSON.stringify(got)}.`;
    }
  }
  if (probe.sent !== PROBE_ORDERS.length) return `The messages are right. request_shipping() should also return how many it sent (${PROBE_ORDERS.length} for three orders), but it returned ${JSON.stringify(probe.sent)}.`;
  return true;
};

// The worker: six requests, and the courier is down for one of them
const WORKER_IDS = ['NW-2001', 'NW-2002', 'NW-2003', 'NW-2004', 'NW-2005', 'NW-2006'];
const WORKER_DOWN = 'NW-2004';

const WORKER_PROBE = `import practice, time
RESULT = {"missing": ${missingNames(['process_batch'])}}
if not RESULT["missing"]:
    _now = practice.aws.checkpoint()
    try:
        practice.aws.restore()
        _web = len(practice.net.LOG)

        def _passes():
            out = []
            for _ in range(12):
                r = process_batch()
                out.append(list(r) if isinstance(r, (tuple, list)) else repr(r))
                if not (isinstance(r, (tuple, list)) and len(r) == 2 and (r[0] or r[1])):
                    break
            return out

        def _state():
            snap = practice.aws.snapshot()
            return {"queue": [m["body"] for m in snap["sqs"]["${QUEUE}"]["messages"]],
                    "shipped": sorted(i["order_id"] for i in snap["dynamodb"]["${TABLE}"]),
                    "booked": [e["url"].rsplit("/", 1)[-1] for e in practice.net.LOG[_web:] if e["kind"] == "http"],
                    "receives": [c["params"] for c in practice.aws.CALLS if c["service"] == "sqs" and c["op"] == "receive_message"],
                    "released": len([c for c in practice.aws.CALLS if c["op"] == "change_message_visibility"])}

        try:
            RESULT["first"] = _passes()
            RESULT["after"] = _state()
            time.sleep(${VISIBILITY + 1})  # the visibility timeout is over: whatever was left comes back
            RESULT["second"] = _passes()
        except Exception as e:
            RESULT["error"] = ${PY_ERROR}
        RESULT["end"] = _state()
    finally:
        practice.aws.restore(_now)`;

const checkWorker = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.missing?.length) return result.error ? null : keepNames(probe.missing);
  const { first = [], after, end, error } = probe;
  if (!end.receives.length && !error) return 'process_batch() never asks the queue for messages. TODO 1: response = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10, WaitTimeSeconds=10), then loop over response.get("Messages", []).';
  if (error) {
    if (error.type === 'KeyError' && /Messages/.test(error.message)) return 'When nothing is waiting, the answer from receive_message has no "Messages" key at all, and response["Messages"] fails. Read it with response.get("Messages", []).';
    if (error.type === 'ReceiptHandleIsInvalid') return 'Amazon SQS refused the delete: it wants the receipt handle of the receive that gave you the message, not the message ID. Use ReceiptHandle=message["ReceiptHandle"].';
    if (error.type === 'HTTPError') return `The courier's system refused the booking for ${WORKER_DOWN} (${error.message}), and that error stopped the whole worker. Put the work on one message inside try, and in "except Exception as e:" print it, count it as failed and go on to the next message (TODO 3).`;
    return `process_batch() failed with ${error.type}: ${error.message}`;
  }
  if (end.released) return `The failed message was made visible again at once with change_message_visibility, so the worker's loop got it straight back: ${count(end.booked)[WORKER_DOWN] || 'many'} tries for ${WORKER_DOWN} with no pause between them, and on the page the loop would never end. Leave a failed message alone here: the visibility timeout is the pause between two tries.`;
  if (!end.shipped.length) return 'Messages were received, but nothing was shipped. TODO 2: ship(from_body(message["Body"])).';
  const left = after.queue.map(idOf);
  const good = WORKER_IDS.filter((id) => id !== WORKER_DOWN);
  if (!left.includes(WORKER_DOWN) && !end.shipped.includes(WORKER_DOWN)) {
    return `${WORKER_DOWN}'s message was deleted although its booking failed, so that order will never be shipped and nobody will know. Delete a message only after ship() has returned without an error.`;
  }
  const booked = count(end.booked);
  const skipped = good.filter((id) => left.includes(id) && !after.shipped.includes(id));
  if (skipped.length) return `${listOf(skipped)} ${skipped.length > 1 ? 'were' : 'was'} received but not shipped: ${skipped.length > 1 ? 'they stay' : 'it stays'} hidden on the queue for ${VISIBILITY} seconds for nothing. Ship every message the receive returned: for message in response.get("Messages", []).`;
  const kept = good.filter((id) => left.includes(id));
  if (kept.length) {
    return `${listOf(kept)} ${kept.length > 1 ? 'were' : 'was'} shipped, but ${kept.length > 1 ? 'their messages are' : 'its message is'} still on the queue: hidden, not gone. ${VISIBILITY} seconds later ${kept.length > 1 ? 'they came' : 'it came'} back and the courier was booked ${booked[kept[0]] > 1 ? 'a second time' : 'again'}. After ship() returns, call sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"]).`;
  }
  const unshipped = good.filter((id) => !end.shipped.includes(id));
  if (unshipped.length) return `${listOf(unshipped)} ${unshipped.length > 1 ? 'were' : 'was'} never shipped. Process every message the receive returned, and keep calling process_batch() until it finds nothing. ${FRESH}`;
  const twice = good.filter((id) => booked[id] > 1);
  if (twice.length) return `The courier was booked ${booked[twice[0]]} times for ${twice[0]}. Ship each message once, then delete it.`;
  const totals = first.filter(Array.isArray).reduce(([s, f], [a, b]) => [s + (Number(a) || 0), f + (Number(b) || 0)], [0, 0]);
  if (first.some((r) => !Array.isArray(r) || r.length !== 2) || totals[0] !== good.length || totals[1] !== 1) {
    return `The queue ends up right. process_batch() should also return (shipped, failed): over a first pass that is ${good.length} shipped and 1 failed in total, but yours added up to ${JSON.stringify(totals)}.`;
  }
  if (!end.receives.some((p) => p.WaitTimeSeconds > 0)) return 'It works. One more thing: without WaitTimeSeconds, every receive on an empty queue answers "nothing" at once, and a worker that loops pays for request after request. Add WaitTimeSeconds=10: long polling.';
  return true;
};

// Shipping once: the same request twice, an order shipped yesterday, and another worker that gets there first
const SHIP_PROBE = `import practice
RESULT = {"missing": ${missingNames(['ship'])}}
if not RESULT["missing"]:
    _now = practice.aws.checkpoint()
    _space = ship.__globals__
    _real = _space.get("book_courier")
    _table = None
    try:
        practice.aws.restore()
        _web = len(practice.net.LOG)
        _items = practice.aws.STATE["dynamodb"]["${TABLE}"]["items"]

        def _request(order_id):
            return ShippingRequest(order_id=order_id, partner="northwind", sku="SSD-1TB", quantity=2)

        _table = _space.get("table")
        _busy = {"puts": 0}

        class _Busy:
            def __getattr__(self, name):
                return getattr(_table, name)

            def put_item(self, **kwargs):
                _busy["puts"] += 1
                practice.aws._fail("dynamodb", "put_item", "ProvisionedThroughputExceededException",
                                   "The level of configured provisioned throughput for the table was exceeded.")

        RESULT["raced"] = False

        def _slow(request):
            # While this worker is on the line to the courier, another worker finishes the same order.
            # (Not if this worker put its claim in the table before booking: then the other one lost.)
            if not any(i["order_id"] == request.order_id for i in _items):
                _items.append({"order_id": request.order_id, "tracking": "SP-OTHER-WORKER"})
                RESULT["raced"] = True
            return _real(request)

        try:
            RESULT["twice"] = [ship(_request("NW-2003")), ship(_request("NW-2003"))]
            RESULT["old"] = ship(_request("NW-2001"))
            _space["book_courier"] = _slow
            try:
                RESULT["race"] = ship(_request("NW-2005"))
            except Exception as e:
                RESULT["raceError"] = ${PY_ERROR}
            _space["book_courier"] = _real
            if _table is not None:
                # DynamoDB refuses the write for another reason: that must not look like "shipped already"
                _space["table"] = _Busy()
                try:
                    RESULT["busy"] = {"returned": ship(_request("NW-2007"))}
                except Exception as e:
                    RESULT["busy"] = {"error": type(e).__name__}
                RESULT["busy"]["asked"] = _busy["puts"] > 0
        except Exception as e:
            RESULT["error"] = ${PY_ERROR}
        RESULT["booked"] = [e["url"].rsplit("/", 1)[-1] for e in practice.net.LOG[_web:] if e["kind"] == "http"]
        RESULT["tracking"] = {i["order_id"]: i.get("tracking") for i in practice.aws.snapshot()["dynamodb"]["${TABLE}"]}
    finally:
        _space["book_courier"] = _real
        if _space.get("table") is not _table and _table is not None:
            _space["table"] = _table
        practice.aws.restore(_now)`;

const checkShip = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.missing?.length) return result.error ? null : keepNames(probe.missing);
  if (probe.error) return `ship() failed with ${probe.error.type}: ${probe.error.message}`;
  const booked = count(probe.booked);
  if (booked['NW-2003'] && !probe.tracking['NW-2003']) return 'The courier was booked for NW-2003, but no shipment for it reached the table, so the next message for that order books a courier again. Look at the put_item call: the condition for a new order is ConditionExpression="attribute_not_exists(order_id)", and its failure is the only error to answer with False.';
  if (booked['NW-2003'] > 1) return 'The same request for NW-2003 arrived twice, and the courier was booked twice: two vans, two bills. Before booking, look in the table: if already_shipped(request.order_id), return False (TODO 1).';
  if (booked['NW-2001']) return 'NW-2001 was shipped yesterday (its shipment is in the table), but the courier was booked for it again. Finish already_shipped() and check it before book_courier() (TODO 1).';
  if (probe.tracking['NW-2001'] !== 'SP-2001') return 'NW-2001\'s shipment from yesterday was replaced. An order that is in the table must be left alone.';
  if (probe.raceError?.type === 'ConditionalCheckFailedException') return 'Another worker saved NW-2005 while this one was booking, and ship() let the ConditionalCheckFailedException out. It only means "already saved": catch ClientError, and when the code is "ConditionalCheckFailedException" return False.';
  if (probe.raceError) return `When another worker saved the same order first, ship() failed with ${probe.raceError.type}: ${probe.raceError.message}`;
  if (probe.raced && probe.tracking['NW-2005'] !== 'SP-OTHER-WORKER') return 'Two workers held the same message. The other one saved NW-2005\'s shipment while yours was still booking, and your put_item replaced it: the first tracking number is lost. Save with ConditionExpression="attribute_not_exists(order_id)" (TODO 2).';
  if (probe.busy?.asked && 'returned' in probe.busy) {
    return 'When DynamoDB refused the write for another reason (the check made it answer ProvisionedThroughputExceededException: too busy), ship() returned instead of failing, as if the order were saved. The worker would delete the message, and a courier was booked for a shipment nobody stored. Only "ConditionalCheckFailedException" means "shipped already": for any other code, raise.';
  }
  const [once, again] = probe.twice || [];
  if (!probe.raced && !probe.tracking['NW-2005']) return 'NW-2005 was claimed in the table before the courier was booked, but its tracking number never got there. After book_courier(), store the whole shipment.';
  // A worker that claims the order in the table first has won when it books: True. One that lost at put_item: False.
  if (once !== true || again !== false || probe.old !== false || probe.race !== !probe.raced) {
    return 'The table and the courier are right. ship() should also say what happened: True when this call booked the order, False when the order was shipped already (looked up, or lost the race at put_item).';
  }
  return true;
};

// The Lambda function: seven messages in batches of five, two of which fail every time
const LAMBDA_DOWN = 'NW-2003';
const LAMBDA_BODIES = [bodyOf('NW-2001'), bodyOf('NW-2002'), bodyOf(LAMBDA_DOWN), OLD_FORMAT, bodyOf('NW-2004'), bodyOf('NW-2005'), bodyOf('NW-2006')];
const LAMBDA_GOOD = ['NW-2001', 'NW-2002', 'NW-2004', 'NW-2005', 'NW-2006'];

const LAMBDA_PROBE = `import practice
RESULT = {"missing": ${missingNames(['lambda_handler'])}}
if not RESULT["missing"]:
    _now = practice.aws.checkpoint()
    try:
        practice.aws.restore()
        _web = len(practice.net.LOG)
        _rounds = practice.aws.sqs_drain("${QUEUE}", lambda_handler, practice.context("ship-orders", 30), batch_size=5, max_polls=4)
        _snap = practice.aws.snapshot()
        RESULT.update(
            rounds=[{k: r[k] for k in ("bodies", "messageIds", "outcome", "why", "returned", "response", "error")} for r in _rounds],
            left=[m["body"] for m in _snap["sqs"]["${QUEUE}"]["messages"]],
            shipped=sorted(i["order_id"] for i in _snap["dynamodb"]["${TABLE}"]),
            booked=[e["url"].rsplit("/", 1)[-1] for e in practice.net.LOG[_web:] if e["kind"] == "http"])
    finally:
        practice.aws.restore(_now)`;

const BATCH_SHAPE = 'Return {"batchItemFailures": [{"itemIdentifier": record["messageId"]}, ...]}, with one entry for each record that failed.';

const checkLambda = ({ result, probe, kind }) => {
  if (kind !== 'run' || result.error || !probe) return null;
  if (probe.missing?.length) return keepNames(probe.missing);
  const rounds = probe.rounds || [];
  if (!rounds.length) return null;
  const [first] = rounds;
  const raised = rounds.find((r) => r.error);
  if (raised) {
    return `The handler raised ${raised.error.type} (${raised.error.message}). Lambda counts that as failure for the whole batch: it deletes nothing, and the ${raised.bodies.length - 1} other messages of that batch come back with the bad one, again and again. Catch the error for one record (TODO 2) and report only that message.`;
  }
  const unusable = rounds.find((r) => r.outcome === 'invalid');
  if (unusable) return `Lambda can't use what the handler returned (${JSON.stringify(unusable.response).slice(0, 80)}): ${unusable.why}. Then it counts the whole batch as failed. ${BATCH_SHAPE}`;
  if (!probe.shipped.length) return 'No order was shipped. TODO 1: request = from_body(record["body"]), then ship(request). In a Lambda event the keys start with a small letter: "body", "messageId".';
  const left = probe.left.map((body) => idOf(body) ?? body);
  const lost = [LAMBDA_DOWN, OLD_FORMAT].filter((x) => !left.includes(x) && !probe.shipped.includes(x));
  if (lost.length) {
    const what = `Two messages of the first batch failed (${LAMBDA_DOWN}: the courier's system was down; and a message in an old format)`;
    if (first.response === null || first.response === undefined) return `${what}, but the handler returned nothing. Lambda takes that as success for the whole batch and deleted all ${first.bodies.length} messages: ${LAMBDA_DOWN} will never be shipped. ${BATCH_SHAPE}`;
    if (first.response && typeof first.response === 'object' && !Array.isArray(first.response) && !('batchItemFailures' in first.response)) {
      return `${what}. Lambda found no batchItemFailures in what you returned (its keys: ${Object.keys(first.response).join(', ') || 'none'}), so it deleted all ${first.bodies.length} messages, the two that failed among them. Spell the key exactly: "batchItemFailures".`;
    }
    if (first.returned.length) return `${what}, but the handler reported only ${first.returned.length} of them, so Lambda deleted the other with the rest of the batch: ${lost.map((x) => idOf(x) ?? 'the old-format message').join(', ')} will never be handled. Whatever the error is (except Exception), add {"itemIdentifier": record["messageId"]} to the list you return.`;
    return `${what}, but the handler reported no failures, so Lambda deleted all ${first.bodies.length} messages: ${LAMBDA_DOWN} will never be shipped. Catching the error isn't enough: add {"itemIdentifier": record["messageId"]} to the list you return for every record that failed.`;
  }
  for (const r of rounds) {
    const blamed = r.returned.map((id) => r.bodies[r.messageIds.indexOf(id)]).map((body) => idOf(body)).filter((id) => LAMBDA_GOOD.includes(id));
    if (blamed.length) return `${listOf(blamed)} ${blamed.length > 1 ? 'were' : 'was'} shipped without trouble but reported in batchItemFailures, so ${blamed.length > 1 ? 'they come' : 'it comes'} back for nothing. Report only the records whose from_body() or ship() raised an error.`;
  }
  const unshipped = LAMBDA_GOOD.filter((id) => !probe.shipped.includes(id));
  if (unshipped.length) return `${listOf(unshipped)} ${unshipped.length > 1 ? 'were' : 'was'} never shipped. Carry on with the next record after one fails. ${FRESH}`;
  const booked = count(probe.booked);
  const twice = LAMBDA_GOOD.filter((id) => booked[id] > 1);
  if (twice.length) return `The courier was booked ${booked[twice[0]]} times for ${twice[0]}. Use ship() from shipping.py as it is: it books each order once.`;
  return true;
};

// The dead-letter queue: two messages that have had their three tries
const DLQ_PROBE = `import boto3, practice
RESULT = {"missing": ${missingNames(['attach_dlq', 'waiting', 'redrive'])}}
if not RESULT["missing"]:
    _now = practice.aws.checkpoint()
    try:
        practice.aws.restore()
        _sqs = boto3.client("sqs")
        _main = _sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"]
        _dlq = _sqs.get_queue_url(QueueName="${DLQ}")["QueueUrl"]
        _queues = lambda: practice.aws.snapshot()["sqs"]
        _step = "attach_dlq"
        try:
            attach_dlq(_main, _dlq, 3)
            RESULT["attached"] = {name: [q["dlq"], q["maxReceiveCount"]] for name, q in _queues().items()}
            _sqs.receive_message(QueueUrl=_main, MaxNumberOfMessages=10)
            RESULT["moved"] = len(_queues()["${DLQ}"]["messages"])
            _taken = _queues()["${DLQ}"]["received"] + _queues()["${QUEUE}"]["received"]
            _step = "waiting"
            RESULT["waiting"] = [waiting(_dlq), waiting(_main)]
            RESULT["taken"] = _queues()["${DLQ}"]["received"] + _queues()["${QUEUE}"]["received"] - _taken
            _step = "redrive"
            redrive(_dlq)
            RESULT["back"] = [len(_queues()["${QUEUE}"]["messages"]), len(_queues()["${DLQ}"]["messages"])]
            _step = "attach_dlq"
            attach_dlq(_main, _dlq, 5)
            RESULT["five"] = _queues()["${QUEUE}"]["maxReceiveCount"]
        except Exception as e:
            RESULT["error"] = ${PY_ERROR}
            RESULT["during"] = _step
        RESULT["policyCalls"] = [c["params"].get("Attributes") for c in practice.aws.CALLS if c["op"] == "set_queue_attributes"][:1]
    finally:
        practice.aws.restore(_now)`;

const checkDlq = ({ result, probe, kind }) => {
  if (kind !== 'run' || !probe) return null;
  if (probe.missing?.length) return result.error ? null : keepNames(probe.missing);
  const { error, during, attached } = probe;
  // What attach_dlq() sent, to say what is wrong with it
  const sentAttributes = (probe.policyCalls || [])[0];
  const loose = sentAttributes && typeof sentAttributes === 'object' ? ['maxReceiveCount', 'deadLetterTargetArn'].filter((k) => k in sentAttributes) : [];
  if (loose.length) return `${listOf(loose)} ${loose.length > 1 ? 'are' : 'is'} not a queue attribute by ${loose.length > 1 ? 'themselves' : 'itself'}. Both settings go inside one attribute, "RedrivePolicy", as JSON text: Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": queue_arn(dlq_url), "maxReceiveCount": max_receives})}.`;
  let sentPolicy = null;
  try {
    sentPolicy = JSON.parse(sentAttributes?.RedrivePolicy);
  } catch {
    sentPolicy = null;
  }
  if (sentPolicy && typeof sentPolicy === 'object') {
    const wrong = Object.keys(sentPolicy).filter((k) => !['deadLetterTargetArn', 'maxReceiveCount'].includes(k));
    if (wrong.length || !('deadLetterTargetArn' in sentPolicy) || !('maxReceiveCount' in sentPolicy)) {
      return `The redrive policy needs exactly two keys, spelt "deadLetterTargetArn" and "maxReceiveCount" (capitals count). Yours has: ${Object.keys(sentPolicy).join(', ') || 'none'}.`;
    }
    if (String(sentPolicy.deadLetterTargetArn).endsWith(`:${QUEUE}`)) return 'The policy names the main queue as its own dead-letter queue, which Amazon SQS refuses. "deadLetterTargetArn" is the ARN of the other queue: queue_arn(dlq_url).';
  }
  if (error && during === 'attach_dlq') {
    if (error.type === 'ParamValidationError' && /RedrivePolicy/.test(error.message)) return 'boto3 refused the RedrivePolicy before sending it: every queue attribute is text, and you passed a dictionary. Turn the policy into JSON text with json.dumps({...}).';
    if (error.type === 'ParamValidationError') return `boto3 refused the call before sending it: ${error.message.split('\n').slice(1).join(' ')}`;
    if (error.type === 'InvalidAttributeValue') return 'Amazon SQS refused the RedrivePolicy. "deadLetterTargetArn" must be the ARN of the dead-letter queue, not its URL: queue_arn(dlq_url). And the whole policy must be JSON text: json.dumps({...}).';
    return `attach_dlq() failed with ${error.type}: ${error.message}`;
  }
  if (attached) {
    if (attached[DLQ]?.[0]) return 'The redrive policy went onto the dead-letter queue. It belongs on the queue the messages come from: QueueUrl=queue_url, with the dead-letter queue\'s ARN inside the policy.';
    if (attached[QUEUE]?.[0] !== DLQ) return `${QUEUE} has no dead-letter queue yet. TODO 1: sqs.set_queue_attributes(QueueUrl=queue_url, Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": queue_arn(dlq_url), "maxReceiveCount": max_receives})}).`;
    if (attached[QUEUE][1] !== 3) return `attach_dlq(..., 3) should set "maxReceiveCount" to 3, but the queue's policy says ${attached[QUEUE][1]}. Use the max_receives parameter.`;
  }
  if (error && during === 'waiting') return `waiting() failed with ${error.type}: ${error.message}. Ask for the attribute by name: AttributeNames=["ApproximateNumberOfMessages"], then read answer["Attributes"]["ApproximateNumberOfMessages"].`;
  if (probe.waiting) {
    const [dead, main] = probe.waiting;
    if (probe.taken > 0) return 'waiting() received the messages to count them. That hides them from every consumer for the visibility timeout, uses up one of their receives, and can never count more than 10. Ask the queue instead: sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["ApproximateNumberOfMessages"]) (TODO 2).';
    if (dead === '2') return 'waiting() returned the text "2". Attribute values are always text: turn it into a number with int(...).';
    if (dead !== probe.moved || main !== 0) return `With ${probe.moved} messages in the dead-letter queue and none waiting in the main queue, waiting() should return ${probe.moved} and 0, but it returned ${JSON.stringify(dead)} and ${JSON.stringify(main)} (TODO 2).`;
  }
  if (error && during === 'redrive') {
    if (error.type === 'ResourceNotFoundException') return 'start_message_move_task wants an ARN in SourceArn, and it got something that isn\'t the ARN of a queue (the URL, perhaps). Use queue_arn(dlq_url).';
    if (error.type === 'ClientError') return 'SourceArn is the queue the messages are in now: the dead-letter queue. Amazon SQS sends them back to the queue they came from by itself. Use queue_arn(dlq_url).';
    return `redrive() failed with ${error.type}: ${error.message}`;
  }
  if (probe.back) {
    const [main, dead] = probe.back;
    if (dead === 0 && main !== probe.moved) return `After redrive(dlq_url) the dead-letter queue is empty, but only ${main} of its ${probe.moved} messages ${main === 1 ? 'is' : 'are'} back on ${QUEUE}: the rest are gone for good. Move them, don't delete them. TODO 3: sqs.start_message_move_task(SourceArn=queue_arn(dlq_url)).`;
    if (dead !== 0 || main !== probe.moved) return `After redrive(dlq_url) the ${probe.moved} dead letters should be back on ${QUEUE}, but ${dead} ${dead === 1 ? 'is' : 'are'} still in the dead-letter queue. TODO 3: sqs.start_message_move_task(SourceArn=queue_arn(dlq_url)).`;
  }
  if (probe.five !== 5) return 'attach_dlq(..., 5) should set "maxReceiveCount" to 5: use the max_receives parameter, not a fixed number.';
  return true;
};

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

const queue = (messages = [], more = {}) => ({ [QUEUE]: { visibilityTimeout: VISIBILITY, messages, ...more } });
const sharedFiles = { 'messages.py': MESSAGES_PY };

const emptyQueue = { aws: { sqs: queue() } };

const intakeScenario = () => ({
  files: { ...sharedFiles, 'orders.json': JSON.stringify(ORDERS, null, 1) },
  // Two orders were saved by an earlier run (one of them is in the check's own list): they need messages too
  aws: { sqs: queue(), dynamodb: { Orders: { key: ['order_id'], items: [{ order_id: 'NW-2005' }, { order_id: PROBE_ORDERS[1].order_id }] } } },
});

const threeWaiting = () => ({ aws: { sqs: queue(['NW-2001', 'NW-2002', 'NW-2003'].map(bodyOf)) } });

const workerScenario = () => ({
  files: sharedFiles,
  web: courier({ [WORKER_DOWN]: DOWN }),
  aws: { sqs: queue(WORKER_IDS.map(bodyOf)), dynamodb: shipments() },
});

const shippedYesterday = () => ({
  files: sharedFiles,
  web: courier(),
  aws: { sqs: queue(), dynamodb: shipments([shipmentOf('NW-2001', yesterday())]) },
});

const lambdaScenario = () => ({
  files: sharedFiles,
  web: courier({ [LAMBDA_DOWN]: DOWN }),
  aws: { sqs: queue(LAMBDA_BODIES), dynamodb: shipments() },
});

const eventVariable = () => ({
  setup: `import json\nevent = json.loads(r'''${JSON.stringify(sqsEvent([bodyOf('NW-2001'), bodyOf('NW-2002'), OLD_FORMAT]), null, 2)}''')`,
});

// One message that can never be shipped, and a dead-letter queue already attached
const poisonScenario = () => ({
  aws: { sqs: { ...queue([OLD_FORMAT], { redrive: { dlq: DLQ, maxReceiveCount: 3 } }), [DLQ]: {} } },
});

// Two messages that have failed three times, and a dead-letter queue nobody attached yet
const dlqScenario = () => ({
  aws: { sqs: { ...queue([{ body: bodyOf(LAMBDA_DOWN), receives: 3 }, { body: OLD_FORMAT, receives: 3 }]), [DLQ]: {} } },
});

const handlerFolder = () => ({
  files: { ...sharedFiles, 'shipping.py': SHIPPING_PY, 'lambda_function.py': `${LAMBDA_SOLUTION}\n` },
  web: courier(),
  aws: { dynamodb: shipments() },
});

const GOOD_BODY = '{"order_id": "NW-2001", "partner": "northwind", "sku": "CAB-USB-C", "quantity": 3}';
const SQS_PRICING = '[Amazon SQS pricing page](https://aws.amazon.com/sqs/pricing/)';

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'a-queue-between-two-jobs',
  number: 7,
  title: 'A queue between two jobs',
  situation: 'The order pipeline from Tutorial 4 got one more job: for every new order, it books a courier through the shipping partner\'s system. That call takes a second or more, and on a bad day it fails one time in ten. Since then big files time out half-way, Lambda runs the whole file again from the top, and one order the courier refuses holds up every order behind it. You put a queue between the two jobs: the upload function saves the orders and leaves one small message for each on an Amazon SQS queue, and a second function works through the messages separately, retries only the ones that failed, and parks the hopeless ones where a person can find them.',
  level: 'Advanced',
  hours: 5,
  skills: ['queues', 'dataclasses and type hints', 'at-least-once delivery', 'idempotent consumers', 'partial batch failures', 'dead-letter queues'],
  aws: ['Amazon SQS', 'AWS Lambda', 'Amazon DynamoDB', 'Amazon CloudWatch'],
  overview: 'You\'ll send messages to an Amazon SQS queue with boto3, and give them a fixed shape with a dataclass and type hints. You\'ll write a consumer that receives, processes and deletes in the right order, see what the visibility timeout does when it doesn\'t, and make the work safe for a message that arrives twice. Then AWS Lambda takes over the polling: you report which messages of a batch failed, send the ones that can never succeed to a dead-letter queue, and bring them back after a fix. It ends with real queues on your own AWS account.',
  steps: [
    {
      id: 'why-a-queue',
      kind: 'read',
      runtime: 'python',
      title: 'One slow step holds up everything',
      minutes: 12,
      body: `Tutorial 4's function did its whole job in one go: read the file, check it, save the orders. Then came a new requirement: **book a courier for every order**. The courier's system takes a second or more to answer, and sometimes it doesn't answer at all.

Put that call inside the same function, and three things go wrong:

- **Slow becomes too slow.** 400 orders at a second each is far longer than the function's timeout of 60 seconds. Lambda stops it at about order 60.
- **One failure repeats everything.** Lambda runs a failed function again from the top (Tutorial 4), so 60 orders are sent to the courier a second time.
- **One bad order blocks the rest.** If the courier refuses order 12, orders 13 to 400 never get their turn.

The fix is to stop doing the second job *inside* the first. The upload function only writes a note for each order, "ship this one", and puts it somewhere safe. Another program picks the notes up, one by one.

\`\`\`text
upload function ──▶  queue  ──▶  shipping worker ──▶ courier's system
saves the orders,    holds the    books the courier,
leaves a message     messages     apart from the upload
for each
\`\`\`

Four words for this:

- A **queue** holds messages until someone has dealt with them.
- A **message** is a small piece of text: here, which order to ship.
- The **producer** puts messages on the queue. The **consumer** takes them off and does the work. A consumer that runs by itself like this is often called a **worker**.

**Amazon Simple Queue Service (Amazon SQS)** is AWS's queue. There's no server to run, it keeps copies of every message in more than one Availability Zone (a separate group of data centres inside the Region), and it keeps a message for 4 days unless you say otherwise (up to 14). So when the courier's system is down for an hour, nothing is lost: the messages wait.

The practice account has a queue called \`${QUEUE}\`. Nearly every SQS call wants the queue's **URL**, not its name, so the first step is to look it up:

\`\`\`python
import boto3
sqs = boto3.client("sqs")
queue_url = sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"]
queue_url
\`\`\`

Sending is one call. The body is text, any text:

\`\`\`python
response = sqs.send_message(QueueUrl=queue_url, MessageBody="Ship order NW-2001")
response["MessageId"]
\`\`\`

Amazon SQS gave the message an ID, and it's now waiting on the queue:

\`\`\`python
sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["ApproximateNumberOfMessages"])["Attributes"]
\`\`\`

Two things to notice. The number is *approximate*: a queue is spread over many servers, and the count can lag behind. And it's the text \`"1"\`, not the number 1: queue attributes are always text.

> A message body can be up to 1 MiB (1,048,576 bytes) at the time of writing. Older material says 256 KB: the limit was raised. Either way, a message should be a small note, like an order ID, not the data itself. Large things stay in Amazon S3 or DynamoDB, and the message says where.`,
      scenario: emptyQueue,
    },
    {
      id: 'send-one',
      kind: 'try',
      runtime: 'python',
      title: 'Send your first message',
      minutes: 5,
      body: 'A program will read this message, not a person, so the body should be data: **JSON**. The console has an order in a variable called `order`, and `json` is already imported.',
      task: 'At the `>>>` prompt, send `order` to the `shipping-requests` queue as JSON text.',
      hint: 'Make the client with `boto3.client("sqs")`, look up the URL with `sqs.get_queue_url(QueueName="shipping-requests")["QueueUrl"]`, then `sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(order))`.',
      solution: `import boto3

sqs = boto3.client("sqs")
queue_url = sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"]
sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(order))`,
      scenario: () => ({ ...emptyQueue, setup: `import json\norder = json.loads(r'''${JSON.stringify(FIRST_ORDER)}''')` }),
      check: checkSendOne,
      success: 'That\'s the whole job of a producer: say what needs doing, and go back to its own work. The upload function no longer waits for the courier, and no longer fails when the courier does.',
    },
    {
      id: 'messages-as-data',
      kind: 'read',
      runtime: 'python',
      title: 'A message both sides agree on',
      minutes: 12,
      body: `The producer and the consumer are two programs, deployed at different times, perhaps written by different people. The only thing they share is the message. If one writes \`"qty"\` and the other reads \`"quantity"\`, the mistake shows up at night, in the consumer, as a \`KeyError\`.

So write the shape of a message down **once**, in code that both sides import. Python has a short way to do that, the **dataclass**. Run the boxes on this page in order:

\`\`\`python
from dataclasses import dataclass

@dataclass
class ShippingRequest:
    order_id: str
    partner: str
    sku: str
    quantity: int

request = ShippingRequest(order_id="NW-2001", partner="northwind", sku="CAB-USB-C", quantity=3)
request
\`\`\`

What's new here:

- \`class ShippingRequest:\` describes a kind of value with named parts, called **fields**. (In Tutorial 6 a class was a group of tests. This is the more common use.)
- \`order_id: str\` is a field with a **type hint**: the name, a colon, and the type you expect. \`str\` is text, \`int\` a whole number.
- \`@dataclass\`, on the line above, is a **decorator**: it adds to the class the code you'd otherwise type yourself. Here, a way to make a request from its four values, a readable way to print one, and \`==\` that compares the fields.

You read a field with a dot. Leave fields out when you make one, and it fails at once, naming them:

\`\`\`python
request.quantity, request == ShippingRequest("NW-2001", "northwind", "CAB-USB-C", 3)
\`\`\`

\`\`\`python
ShippingRequest(order_id="NW-2001", sku="CAB-USB-C")
\`\`\`

### Type hints are notes, not checks

\`\`\`python
ShippingRequest(order_id="NW-2001", partner="northwind", sku="CAB-USB-C", quantity="three")
\`\`\`

Python accepted \`"three"\`. Type hints are for people, and for editors and tools that read your code and warn you before it runs. **Python itself doesn't enforce them.** So where data comes in from outside, you still check it yourself, as \`validate_order\` did in Tutorial 4.

Functions take hints too: the type of each parameter, and after \`->\` the type of what comes back:

\`\`\`py
def to_body(request: ShippingRequest) -> str:
\`\`\``,
      scenario: {},
    },
    {
      id: 'json-and-back',
      kind: 'read',
      runtime: 'python',
      title: 'To JSON and back',
      minutes: 6,
      body: `A queue carries text, so a \`ShippingRequest\` has to become text on the way in and a \`ShippingRequest\` again on the way out. The console already has the class from the last step, and a \`request\` made from it.

\`asdict\` turns a dataclass into a dictionary, which \`json.dumps\` turns into text:

\`\`\`python
import json
from dataclasses import asdict

body = json.dumps(asdict(request))
body
\`\`\`

Back again: \`json.loads\` gives a dictionary, and \`**\` in a call hands its keys over as named arguments. \`ShippingRequest(**{"order_id": "NW-2001", ...})\` means \`ShippingRequest(order_id="NW-2001", ...)\`:

\`\`\`python
ShippingRequest(**json.loads(body))
\`\`\`

A body with the wrong keys fails right there, with a \`TypeError\` that names the key:

\`\`\`python
ShippingRequest(**json.loads('{"order": "NW-2001", "items": 3}'))
\`\`\`

That's what you want: a bad message is caught at the door, not three functions later.

### One error for "this message is no good"

A body can be wrong in several ways: not JSON at all (\`json.JSONDecodeError\`), wrong keys (\`TypeError\`), a quantity of \`"three"\` (no error at all). The consumer shouldn't have to know the list. So the function that reads a body turns every one of them into the same error, \`ValueError\`: *this message can never be processed*. (\`JSONDecodeError\` already is a kind of \`ValueError\`.)`,
      scenario: () => ({ setup: 'from dataclasses import dataclass\n\n@dataclass\nclass ShippingRequest:\n    order_id: str\n    partner: str\n    sku: str\n    quantity: int\n\nrequest = ShippingRequest(order_id="NW-2001", partner="northwind", sku="CAB-USB-C", quantity=3)' }),
    },
    {
      id: 'shipping-request',
      kind: 'try',
      runtime: 'python',
      title: 'Write the message, and the way in and out',
      minutes: 20,
      body: `\`messages.py\` will be imported by both sides: the upload function calls \`to_body\`, the shipping worker calls \`from_body\`.

Run it once before you change anything. It stops at the last lines with a \`TypeError\`, because the class has only one of its four fields so far. That's the dataclass doing its job.`,
      task: 'Finish `messages.py`: give `ShippingRequest` its four fields, make `to_body(request)` return the request as JSON text, and make `from_body(body)` return a `ShippingRequest`, raising `ValueError` for any body a courier couldn\'t act on: not JSON, not a JSON object, a missing key, a `quantity` that isn\'t a whole number above 0 (`true` isn\'t one either, though Python counts `True` as an `int`), or an empty `order_id`, `partner` or `sku`.',
      hint: 'TODO 1: `partner: str`, `sku: str`, `quantity: int`, each on its own line. TODO 2: `return json.dumps(asdict(request))`. TODO 3: `data = json.loads(body)`, then `if not isinstance(data, dict): raise ValueError("not a JSON object")`. TODO 4: `try: request = ShippingRequest(**data)` / `except TypeError as e: raise ValueError(f"wrong keys: {e}")`. TODO 5: `if isinstance(request.quantity, bool) or not isinstance(request.quantity, int) or request.quantity <= 0: raise ValueError("quantity must be a whole number above 0")`, and the same idea with `isinstance(value, str)` and `value.strip()` for the three text fields. Then `return request`.',
      solution: MESSAGES_SOLUTION,
      files: [{ path: 'messages.py', starter: MESSAGES_STARTER }],
      scenario: {},
      probe: REQUEST_PROBE,
      check: checkRequest,
      success: 'Eleven bodies, eleven right answers, and one place where the shape of a message is written down. From here on, a message is either a `ShippingRequest` you can trust or a `ValueError`.',
    },
    {
      id: 'request-shipping',
      kind: 'try',
      runtime: 'python',
      title: 'One message for every order',
      minutes: 10,
      body: `This is the producer's side: the new last step of the upload function. The orders of a file have been saved (\`orders.json\`, in the practice folder, has today's twelve), and each one needs a shipping request on the queue. \`messages.py\` is your finished file from the last step.

**One message per order**, not one message with the whole list. Then an order that fails can be tried again by itself, and several workers can share the work.

Send a request for **every** order in the file, also the ones the table already had. If the function stops between saving and sending, the retry finds the orders saved, and it must still send their messages. That produces duplicates now and then, which is fine: the consumer will be built to take them.

> With hundreds of orders, \`send_message_batch\` sends up to 10 messages in one call. Its answer lists the entries that worked under \`Successful\` and the ones that didn't under \`Failed\`, and the call itself can succeed while single entries failed, so code that uses it must look at the failures: \`response.get("Failed", [])\`. At this size, one call per order is fine.`,
      task: 'Finish `request_shipping(orders)` in `intake.py`: for every order, make a `ShippingRequest` from it and send `to_body(request)` to the queue. Return how many messages were sent.',
      hint: 'In the loop: `request = ShippingRequest(order_id=order["order_id"], partner=order["partner"], sku=order["sku"], quantity=order["quantity"])`, then `sqs.send_message(QueueUrl=QUEUE_URL, MessageBody=to_body(request))` and `sent += 1`.',
      solution: INTAKE_SOLUTION,
      files: [{ path: 'intake.py', starter: INTAKE_STARTER }],
      scenario: intakeScenario,
      probe: INTAKE_PROBE,
      check: checkIntake,
      success: 'Twelve orders, twelve small messages, and the upload function is done in a moment, whatever state the courier\'s system is in. (Run it twice and there are 24: sending is not the place to worry about duplicates. You\'ll see why soon.)',
    },
    {
      id: 'receive-delete',
      kind: 'read',
      runtime: 'python',
      title: 'Receive, do the work, then delete',
      minutes: 15,
      body: `Now the consumer's side. The queue has three requests waiting. Run the boxes in order:

\`\`\`python
import boto3, json, time
sqs = boto3.client("sqs")
queue_url = sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"]

response = sqs.receive_message(QueueUrl=queue_url)
message = response["Messages"][0]
message["Body"]
\`\`\`

One message, the most a receive returns unless you ask for more (\`MaxNumberOfMessages\`, up to 10).

### Receiving doesn't remove the message

This is the idea the whole tutorial rests on. A receive **hides** the message from other consumers for a while, the **visibility timeout**: 30 seconds unless the queue or the call says otherwise. During that time the message is *in flight*: yours to work on. Ask again, and you get the other two, not the first:

\`\`\`python
others = sqs.receive_message(QueueUrl=queue_url, MaxNumberOfMessages=10)["Messages"]
[json.loads(m["Body"])["order_id"] for m in others]
\`\`\`

When the work is done, **you delete the message**. If you don't, Amazon SQS concludes that you never finished, and when the timeout is over it hands the message out again. Here \`time.sleep\` only moves the practice clock, so you don't have to wait:

\`\`\`python
time.sleep(30)
again = sqs.receive_message(QueueUrl=queue_url, MaxNumberOfMessages=10,
                            MessageSystemAttributeNames=["ApproximateReceiveCount"])["Messages"]
[(json.loads(m["Body"])["order_id"], m["Attributes"]["ApproximateReceiveCount"]) for m in again]
\`\`\`

All three are back, each marked as received twice (the receive count comes only if you ask for it, with \`MessageSystemAttributeNames\`). That's not a fault, it's the safety net: **a consumer that crashes in the middle loses nothing.** The message simply returns.

### Deleting takes the receipt handle

Every receive gives the message a new **receipt handle**: a ticket for *this* delivery. Deleting wants that ticket, not the message ID:

\`\`\`python
for m in again:
    sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=m["ReceiptHandle"])
sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["ApproximateNumberOfMessages", "ApproximateNumberOfMessagesNotVisible"])["Attributes"]
\`\`\`

### The order matters

**Receive, do the work, then delete.** Never delete first: if the work then fails, nothing remembers the order.

| The consumer… | What happens to the message |
|---|---|
| finishes the work and deletes it | gone for good |
| fails, or crashes, before deleting | back after the visibility timeout, for another try |
| deletes first, then fails | **lost** |
| finishes the work but forgets to delete | back after the timeout: the work is done **twice** |

### Long polling

A receive on an empty queue answers at once, with nothing: no \`"Messages"\` key at all, so read it with \`.get("Messages", [])\`. Asking a queue again and again for work is called **polling**. A worker that loops would ask thousands of times a minute, and every request is billed. \`WaitTimeSeconds\` (up to 20) makes the call wait for a message to arrive instead:

\`\`\`python
started = time.time()
answer = sqs.receive_message(QueueUrl=queue_url, WaitTimeSeconds=10)
"Messages" in answer, round(time.time() - started)
\`\`\`

That's **long polling**: fewer empty answers, and a message that arrives during the wait is returned immediately. Use it in every consumer.`,
      scenario: threeWaiting,
    },
    {
      id: 'worker',
      kind: 'try',
      runtime: 'python',
      title: 'The shipping worker',
      minutes: 25,
      body: `\`worker.py\` is the consumer. Two files are ready for it: your \`messages.py\`, and \`shipping.py\` (the second editor, to read), whose \`ship(request)\` books the courier and saves the shipment in the DynamoDB table \`${TABLE}\`.

Six requests are waiting. **The courier's system is down for one of them**, ${WORKER_DOWN}: its booking fails with an HTTP 503 error. That order must stay on the queue for a later try, and it must not stop the other five.

\`except Exception as e:\` catches any ordinary error. Usually that's too broad: you want to know which error you're handling. Around the work on **one message** it's right: whatever went wrong, the other messages still deserve their turn, and this one stays on the queue.

Leave a failed message alone. Don't hand it back at once (with \`change_message_visibility\` and a timeout of 0): the loop at the bottom of the file would get it straight back and try again without a pause, for ever. The visibility timeout is the pause between two tries.

After a run, look around at \`>>>\`: \`sqs.get_queue_attributes(QueueUrl=QUEUE_URL, AttributeNames=["All"])["Attributes"]\`.`,
      task: 'Finish `process_batch()`: receive up to 10 messages with long polling, ship each one and delete it **after** it was shipped. A message that fails is counted, printed and left on the queue. Return `(shipped, failed)`.',
      hint: 'TODO 1: `response = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10, WaitTimeSeconds=10)` and `for message in response.get("Messages", []):`. TODOs 2 and 3: `try: ship(from_body(message["Body"]))` / `except Exception as e:` with `print(f"FAILED {message[\'MessageId\']}: {e}")`, `failed += 1` and `continue`. After the `try`, for a message that worked: `sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])` and `shipped += 1`.',
      solution: WORKER_SOLUTION,
      files: [{ path: 'worker.py', starter: WORKER_STARTER }, { path: 'shipping.py', starter: SHIPPING_NAIVE }],
      scenario: workerScenario,
      probe: WORKER_PROBE,
      check: checkWorker,
      success: `Five orders shipped and deleted, and ${WORKER_DOWN} still on the queue, hidden for now and due back in ${VISIBILITY} seconds. Run the worker again, and once more: as soon as its ${VISIBILITY} seconds are over, ${WORKER_DOWN} is tried again, and nothing else is. Nobody wrote retry code for that. The queue does it.`,
    },
    {
      id: 'at-least-once',
      kind: 'read',
      runtime: 'python',
      title: 'The same message, twice',
      minutes: 10,
      body: `A message that isn't deleted comes back. That makes it hard to lose one, and it also means **the same message can reach your code more than once**:

- **The consumer was slow.** The booking took longer than the visibility timeout, the message became visible again, and a second worker picked it up while the first was still busy.
- **The consumer crashed at the wrong moment**: after the courier was booked, before the delete.
- **The producer sent it twice**: the upload function was retried, and ran its last step again.
- **Amazon SQS delivered it twice.** A standard queue promises *at-least-once* delivery: now and then a message arrives a second time, even when everybody did everything right.

No setting makes all four go away. So the rule for every consumer of a queue is the one from Tutorial 4: be **idempotent**. Processing a message twice must leave the same result as processing it once.

"Book a courier" isn't idempotent by itself: two calls are two vans and two bills. \`ship()\` has to make it so, with the two tools you already know:

**1. Look before the costly step** (Tutorial 5). The \`${TABLE}\` table has an item for every order that was booked. NW-2001 was shipped yesterday:

\`\`\`python
import boto3
table = boto3.resource("dynamodb").Table("${TABLE}")
"Item" in table.get_item(Key={"order_id": "NW-2001"}, ConsistentRead=True), "Item" in table.get_item(Key={"order_id": "NW-2003"}, ConsistentRead=True)
\`\`\`

If the order is there, the work is done already: skip the courier, and let the message be deleted. \`ConsistentRead=True\` asks DynamoDB for the latest state. Without it, a read can be a moment behind a write, and that moment is the one that matters here.

**2. Write with a condition** (Tutorial 4). Two workers can look at the same moment, both see nothing, and both book. The condition makes the second write lose, so at least the table tells one story:

\`\`\`python
from botocore.exceptions import ClientError

try:
    table.put_item(Item={"order_id": "NW-2001", "tracking": "SP-SECOND-TRY"},
                   ConditionExpression="attribute_not_exists(order_id)")
except ClientError as e:
    print(e.response["Error"]["Code"])
\`\`\`

### Give the work enough time

The first cause is the one you control. Set the queue's visibility timeout comfortably **longer than the work on everything one receive returned** (ten bookings, if you ask for ten messages), so a message doesn't come back while someone is still on it. The default is 30 seconds, and the most is 12 hours. A consumer that knows it needs longer for one message can extend it with \`change_message_visibility\`.

### What you can't fix from your side

One gap stays open: the worker books the courier, then crashes before it can save. The retry finds nothing in the table and books again. Only the courier can close that gap, by accepting an **idempotency key** with each booking (our order ID would do) and answering a repeat with the booking it already made. Many payment and shipping systems offer exactly that, for exactly this reason. Ask for it.`,
      scenario: shippedYesterday,
    },
    {
      id: 'ship-once',
      kind: 'try',
      runtime: 'python',
      title: 'Ship each order once',
      minutes: 20,
      body: `Here's \`shipping.py\`, now yours to change. \`book_courier()\` and \`shipment()\` stay as they are. The lines at the bottom ship the same request twice, as a queue sooner or later will: run the file before you change anything, and the courier is booked both times.

The check tries three things: the same request twice, an order that was shipped yesterday (NW-2001), and a second worker that saves the same order while yours is still on the line to the courier.

When that second worker wins, the conditional write keeps the table right, but the courier has been booked twice after all. \`ship()\` can't undo that. It can say so: a warning in the log, with the tracking number to cancel, is something a person or an alarm can act on.`,
      task: 'Make `ship(request)` safe for a message that arrives twice: finish `already_shipped()` and return `False` before the courier is called when the order is in the table, and save with a condition so a shipment that\'s there is never replaced. `ship()` returns `True` only when this call booked the order.',
      hint: 'TODO 1: `return "Item" in table.get_item(Key={"order_id": order_id}, ConsistentRead=True)`, and at the top of `ship()`: `if already_shipped(request.order_id): return False`. TODO 2: `try: table.put_item(Item=shipment(request, tracking), ConditionExpression="attribute_not_exists(order_id)")` / `except ClientError as e:` then `if e.response["Error"]["Code"] != "ConditionalCheckFailedException": raise`, `logger.warning("Order %s was booked twice: cancel booking %s", request.order_id, tracking)` and `return False`. The last line stays `return True`.',
      solution: SHIP_SOLUTION,
      files: [{ path: 'shipping.py', starter: SHIP_STARTER }],
      scenario: shippedYesterday,
      probe: SHIP_PROBE,
      check: checkShip,
      success: 'Now a message that arrives again finds the shipment and steps aside, and two workers at the same moment can\'t both write. The one gap left is the one from the last step: only the courier can close it, with an idempotency key.',
    },
    {
      id: 'lambda-and-sqs',
      kind: 'read',
      runtime: 'python',
      title: 'Let Lambda do the polling',
      minutes: 14,
      body: `The worker so far is a program that has to run somewhere, all day, asking the queue for work. AWS Lambda can do that part for you. You connect a queue to a function with an **event source mapping**, and then Lambda:

1. polls the queue,
2. invokes your function with a **batch** of messages as the event,
3. **deletes the messages** when your function returns without an error.

Your code no longer calls \`receive_message\` or \`delete_message\` at all. It gets an event and says how it went.

### The event

The console has a real-shaped event in a variable called \`event\`:

\`\`\`python
print(json.dumps(event["Records"][0], indent=2))
\`\`\`

Each record is one message. It's the same message boto3 gave you, with **different spellings**: \`body\` and \`messageId\` here, \`Body\` and \`MessageId\` there. That catches everyone once.

\`\`\`python
[(record["messageId"][:8], record["attributes"]["ApproximateReceiveCount"], record["body"][:30]) for record in event["Records"]]
\`\`\`

### How many at a time

The **batch size** is a setting of the event source mapping: up to 10 messages per invocation unless you change it. A bigger batch means fewer invocations. It also means more work that must fit inside the function's timeout.

### All or nothing, unless you say otherwise

By default Lambda treats a batch as one thing. If the function **raises an error, the whole batch failed**: nothing is deleted, and every message in it, the good ones too, comes back after the visibility timeout. One message that can never succeed drags its neighbours through the function again and again.

Catching the error and carrying on is worse: the function returns normally, Lambda takes the whole batch as a success, and **deletes the failed message too**.

The way out is a **partial batch response**. You switch it on in the event source mapping (the setting is called \`ReportBatchItemFailures\`), and the function returns the IDs of the messages that failed:

\`\`\`py
return {"batchItemFailures": [{"itemIdentifier": "<messageId of a failed record>"}]}
\`\`\`

Lambda deletes the others, and only the listed ones come back.

| The function returns… | Lambda takes it as |
|---|---|
| \`{"batchItemFailures": []}\`, or nothing at all | every message succeeded: all deleted |
| a list with some of the batch's message IDs | those failed and stay on the queue, the rest are deleted |
| an entry whose key isn't spelt \`itemIdentifier\`, an empty ID, or an ID that isn't in the batch | the **whole batch** failed |
| a dictionary with no \`batchItemFailures\` in it (the key misspelt, for example) | nothing failed: **all deleted** |
| nothing, because it raised an error | the **whole batch** failed |

### Settings that go with it

- The function's **timeout** must cover a whole batch.
- AWS's advice is to set the queue's **visibility timeout to at least six times the function's timeout**, so a batch can't come back while the function is still on it, with room for a retry. Lambda refuses to create the mapping at all if the function's timeout is longer than the queue's visibility timeout.
- The function's role needs \`sqs:ReceiveMessage\`, \`sqs:DeleteMessage\` and \`sqs:GetQueueAttributes\` on the queue, because it's Lambda, acting as your function, that receives and deletes.
- **Maximum concurrency** on the event source mapping caps how many copies of your function Lambda runs for this queue at once (2 is the lowest it goes). Without it Lambda adds copies as the queue grows, up to hundreds, and every one of them calls the courier. For a fragile system downstream, set it low.`,
      scenario: eventVariable,
    },
    {
      id: 'lambda-batch',
      kind: 'try',
      runtime: 'python',
      title: 'Report which messages failed',
      minutes: 30,
      body: `\`lambda_function.py\` is the shipping worker as a Lambda function. \`messages.py\` and your idempotent \`shipping.py\` (second editor) are in the practice folder.

The queue holds **seven messages**, and the trigger's batch size is 5. Two of them fail every time: ${LAMBDA_DOWN}, because the courier's system is down for it, and one message in an **old format** (\`${OLD_FORMAT}\`) that \`from_body\` refuses.

**Test with the next batch** is the practice version of the event source mapping. Each press takes the next batch off the queue, invokes your handler with it, and then does to the queue what Lambda would do, and says so under the response. Press it before you write anything, and read the last line: the handler returned nothing, so Lambda deleted five messages that nobody shipped. (**Reset the practice account** puts them back.)

When your handler reports failures, keep pressing: the two bad messages come back every ${VISIBILITY} seconds of practice time, with a rising \`ApproximateReceiveCount\`. For ever, as things stand. The next step deals with that.`,
      task: 'Finish the handler: ship every record, and for each record that raises an error, log it and add its `messageId` to the failures. Return `{"batchItemFailures": [...]}` so Lambda deletes the messages that worked and keeps only the ones that failed.',
      hint: 'In the loop: `try:` with `request = from_body(record["body"])` and `ship(request)`; `except Exception:` with `logger.exception("Message %s failed", record["messageId"])` and `failures.append({"itemIdentifier": record["messageId"]})`. Last line of the handler: `return {"batchItemFailures": failures}`.',
      solution: LAMBDA_SOLUTION,
      files: [
        { path: 'lambda_function.py', starter: LAMBDA_STARTER, runLabel: 'Test with the next batch', invoke: { handler: 'lambda_handler', timeout: 30, function: 'ship-orders', sqs: { queue: QUEUE, batchSize: 5 } } },
        { path: 'shipping.py', starter: SHIPPING_PY },
      ],
      scenario: lambdaScenario,
      probe: LAMBDA_PROBE,
      check: checkLambda,
      success: 'Five orders shipped in two invocations, and the two messages that failed are the only ones that came back: no good message was processed twice, and no bad one was thrown away. Look at the log lines too: `logger.exception` from Tutorial 6 put the reason and the traceback where someone will find them.',
    },
    {
      id: 'dead-letters',
      kind: 'read',
      runtime: 'python',
      title: 'The message that can never succeed',
      minutes: 12,
      body: `Retrying is right for the courier's bad hour. It's wrong for the message in the old format: that one will fail the same way on every try, until it expires four days later. Meanwhile it costs an invocation every time it comes back, fills the log with the same error, and nobody is told.

A **dead-letter queue** (DLQ) is where such messages go instead. It's an ordinary queue. What makes it a dead-letter queue is a setting on the *other* queue, the **redrive policy**, which says: *when a message has been received this many times and still isn't deleted, move it there.* The number is \`maxReceiveCount\`.

Here the main queue has one message in the old format, and a redrive policy with a \`maxReceiveCount\` of 3. Receive it the way a failing consumer does, without deleting. \`VisibilityTimeout=0\` makes it visible again at once:

\`\`\`python
import boto3
sqs = boto3.client("sqs")
queue_url = sqs.get_queue_url(QueueName="${QUEUE}")["QueueUrl"]

for attempt in range(1, 5):
    got = sqs.receive_message(QueueUrl=queue_url, VisibilityTimeout=0,
                              MessageSystemAttributeNames=["ApproximateReceiveCount"]).get("Messages", [])
    print(attempt, [m["Attributes"]["ApproximateReceiveCount"] for m in got])
\`\`\`

Three tries, and the fourth receive finds nothing: Amazon SQS moved the message instead of handing it out again. It's in the dead-letter queue now, with a note of where it came from:

\`\`\`python
dlq_url = sqs.get_queue_url(QueueName="${DLQ}")["QueueUrl"]
dead = sqs.receive_message(QueueUrl=dlq_url, VisibilityTimeout=0, MessageSystemAttributeNames=["All"])["Messages"][0]
dead["Body"], dead["Attributes"]["DeadLetterQueueSourceArn"]
\`\`\`

The policy itself is JSON text in a queue attribute. Note the **ARN** (the full AWS name) of the dead-letter queue, not its URL:

\`\`\`python
sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["RedrivePolicy"])["Attributes"]["RedrivePolicy"]
\`\`\`

### Choosing the number

Too low, and one bad minute at the courier sends good orders to the dead-letter queue. Too high, and a hopeless message wastes work for hours. For a queue that feeds a Lambda function, AWS recommends **at least 5**.

### A dead-letter queue nobody watches is a bin

- Put a **CloudWatch alarm** on the dead-letter queue's \`ApproximateNumberOfMessagesVisible\` metric (more than 0), sending to an SNS topic as in Tutorial 4. A message there always means a person has to look.
- Give the dead-letter queue a **long retention period** (14 days is the most). In a standard queue a message's age counts from when it was first sent, not from when it was moved, so a short one can run out while it waits for you.

### After the fix: redrive

Once the cause is fixed (the courier is back, or the bug is gone), the messages don't have to be sent again by hand. **Redrive** moves them from the dead-letter queue back to the queue they came from. In boto3 that's \`start_message_move_task\` with the dead-letter queue's ARN. In the console it's the **Start DLQ redrive** button on the dead-letter queue's page. A redriven message counts as a new one: it gets a new message ID, and its tries start again.

A message that was never valid, like the old-format one, fails again and returns to the dead-letter queue. Look at it, decide, and delete it yourself.`,
      scenario: poisonScenario,
    },
    {
      id: 'dlq-redrive',
      kind: 'try',
      runtime: 'python',
      title: 'Attach the dead-letter queue, and redrive',
      minutes: 20,
      body: `The two messages that kept failing in the Lambda step are still on \`${QUEUE}\`, each received 3 times by now. The queue \`${DLQ}\` exists, but nothing connects the two yet.

\`dead_letters.py\` is the small operations script you'd keep next to the function: three functions, each a single call to Amazon SQS. Two things trip people up here, and both come from the same rule, that **every queue attribute is text**:

- the redrive policy is a dictionary turned into text with \`json.dumps\`, not the dictionary itself;
- a count like \`ApproximateNumberOfMessages\` arrives as \`"2"\`.`,
      task: 'Finish the three functions: `attach_dlq()` sets the redrive policy on the main queue, `waiting()` returns how many messages are waiting in a queue as a number, and `redrive()` moves the dead letters back to the queue they came from.',
      hint: 'TODO 1: `policy = {"deadLetterTargetArn": queue_arn(dlq_url), "maxReceiveCount": max_receives}`, then `sqs.set_queue_attributes(QueueUrl=queue_url, Attributes={"RedrivePolicy": json.dumps(policy)})`. TODO 2: `answer = sqs.get_queue_attributes(QueueUrl=queue_url, AttributeNames=["ApproximateNumberOfMessages"])` and `return int(answer["Attributes"]["ApproximateNumberOfMessages"])`. TODO 3: `sqs.start_message_move_task(SourceArn=queue_arn(dlq_url))`.',
      solution: DLQ_SOLUTION,
      files: [{ path: 'dead_letters.py', starter: DLQ_STARTER }],
      scenario: dlqScenario,
      probe: DLQ_PROBE,
      check: checkDlq,
      success: 'Both hopeless messages are out of the way, where an alarm can count them and a person can read them. Now pretend the fix is deployed: type `redrive(dlq)` at `>>>`, then `waiting(main)`. They\'re back on the main queue as new messages, for another three tries.',
    },
    {
      id: 'test-the-handler',
      kind: 'read',
      runtime: 'python',
      title: 'Test the handler with a hand-made event',
      minutes: 8,
      body: `In Tutorial 6 you tested code that calls AWS without AWS. A queue-fed handler is where that pays off most, because its important cases are hard to arrange for real: a batch where exactly the second message is bad, or a courier that's down.

An SQS event is a dictionary, so a test can build one by hand, with only the parts the handler reads. And \`ship\` can be swapped for a mock, so no courier and no table are involved. The practice folder has your finished \`lambda_function.py\`. Run this:

\`\`\`python
import json
import unittest
from unittest.mock import patch

import lambda_function

GOOD = '${GOOD_BODY}'


def sqs_event(*bodies):
    """Only the parts of an SQS event that the handler reads."""
    return {"Records": [{"messageId": f"id-{n}", "body": body, "attributes": {"ApproximateReceiveCount": "1"}}
                        for n, body in enumerate(bodies)]}


class TestHandler(unittest.TestCase):
    def test_only_the_bad_message_is_reported(self):
        with patch.object(lambda_function, "ship") as ship:
            with self.assertLogs(level="ERROR"):
                answer = lambda_function.lambda_handler(sqs_event(GOOD, "not json", GOOD), None)
        self.assertEqual(answer, {"batchItemFailures": [{"itemIdentifier": "id-1"}]})
        self.assertEqual(ship.call_count, 2)

    def test_a_failed_booking_is_reported(self):
        with patch.object(lambda_function, "ship") as ship:
            ship.side_effect = RuntimeError("the courier is down")
            with self.assertLogs(level="ERROR"):
                answer = lambda_function.lambda_handler(sqs_event(GOOD), None)
        self.assertEqual(answer["batchItemFailures"], [{"itemIdentifier": "id-0"}])

    def test_a_clean_batch_reports_nothing(self):
        with patch.object(lambda_function, "ship"):
            answer = lambda_function.lambda_handler(sqs_event(GOOD, GOOD), None)
        self.assertEqual(answer, {"batchItemFailures": []})


unittest.main()
\`\`\`

\`sqs_event(*bodies)\` takes any number of bodies (the \`*\` collects them into one list) and numbers the message IDs, so a test can say which one it expects back.

Each test pins down one promise from the table in *Let Lambda do the polling*:

- A bad message in the middle is reported **by its own ID**, and the two good ones were shipped: \`ship.call_count\` is 2.
- When \`ship\` raises, the handler doesn't: it reports the message. \`assertLogs\` also checks that the failure was logged at ERROR, which is what an alarm would count.
- A clean batch returns an empty list, never \`None\` by accident.

These are the tests to write first for any handler that returns \`batchItemFailures\`. The mistakes they catch, an error swallowed or a key misspelt, are the ones that lose messages without a single line in the log.`,
      scenario: handlerFolder,
    },
    {
      id: 'standard-or-fifo',
      kind: 'read',
      title: 'Standard or FIFO?',
      minutes: 8,
      body: `Everything so far used a **standard queue**, the default. Amazon SQS has a second kind, **FIFO** (first in, first out).

| | Standard queue | FIFO queue |
|---|---|---|
| Delivery | at least once: a duplicate now and then | no duplicates introduced by the queue |
| Order | best effort: usually, not always, the order sent | strictly the order sent, within a *message group* |
| Throughput (messages a second) | nearly unlimited | 300 calls a second for each action (3,000 messages with batches of 10), more with high throughput mode switched on |
| Name | any | must end in \`.fifo\` |

### When order matters

Shipping requests for different orders don't care who goes first. Two messages about the **same** order do: "address changed", then "cancelled". Process them the other way round and you ship a cancelled order to the new address.

In a FIFO queue every message carries a **message group ID**, and messages with the same group ID are delivered in order, one after the other. Use the thing whose history must stay in order as the group: here the order ID. Different groups still run side by side.

### What FIFO costs you

- **Throughput**: see the table. FIFO requests also have their own price list on the ${SQS_PRICING}.
- **A stuck message blocks its group.** While one message of a group is in flight, no later message of that group is delivered. That's what "in order" means, and a message that keeps failing holds up everything behind it.
- **Dead-letter queues break the order.** Moving a failing message aside lets the next ones overtake it. AWS's own advice: don't use one if you can't accept that.
- **You still need idempotency.** A FIFO queue drops a message that is sent twice only when the repeat arrives within 5 minutes (the *deduplication interval*), and your consumer can still fail after doing the work and before the delete.

So the honest rule: **use a standard queue and an idempotent consumer unless order really matters.** When it does, use FIFO with a group ID that's as narrow as you can make it.

### One event, several consumers

A queue hands each message to **one** consumer. If shipping, billing and the customer's confirmation email should all hear about a new order, publish it once to an Amazon SNS topic (Tutorial 3) and subscribe one SQS queue per consumer. Each gets its own copy, and its own retries and dead-letter queue. That pattern is called **fan-out**.`,
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'Exam tips: AWS Certified Developer – Associate',
      minutes: 8,
      body: `The exam guide lists writing code to use messaging services, loosely coupled components, synchronous and asynchronous patterns, fan-out, and handling the event lifecycle with dead-letter queues. Amazon SQS is behind many of those questions. First the numbers, as they are today (November 2026; the [quotas pages](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-quotas.html) of the Amazon SQS Developer Guide have the current ones):

| Setting | Default | Range |
|---|---|---|
| Visibility timeout | 30 seconds | 0 seconds to 12 hours |
| Message retention | 4 days | 1 minute to 14 days |
| Long polling wait (\`WaitTimeSeconds\`) | 0: short polling | up to 20 seconds |
| Messages per receive | 1 | up to 10 |
| Message size | | up to 1 MiB (older questions say 256 KB) |
| Messages in flight, standard queue | | about 120,000 |

- **Decoupling**: a queue between two components lets each fail, slow down and scale without the other. "The downstream system is slow or sometimes unavailable" points to SQS.
- **Visibility timeout**: a received message is hidden, not removed. Not deleted in time, it's delivered again. "The same message is processed twice" usually means the processing takes longer than the visibility timeout.
- **Standard queues deliver at least once**, in best-effort order, so consumers must be **idempotent**. **FIFO queues** keep order within a message group and don't introduce duplicates, at a limited throughput.
- **Long polling** (\`WaitTimeSeconds\` up to 20, or the queue's \`ReceiveMessageWaitTimeSeconds\`) cuts empty responses and cost. Short polling is the default.
- **Batches of 10**: \`ReceiveMessage\` returns up to 10 messages, and the batch actions take up to 10 entries.
- **Lambda's batch size**: 10 by default, up to 10,000 for a standard queue with a batching window.
- **Lambda with SQS**: Lambda polls the queue and invokes the function **synchronously** with a batch. Success deletes the batch. An error returns the whole batch, unless **\`ReportBatchItemFailures\`** is on and the function returns \`batchItemFailures\`.
- **Visibility timeout and Lambda**: at least **six times** the function's timeout.
- **Dead-letter queue**: set on the *source queue* with a redrive policy (\`maxReceiveCount\`). A standard queue's DLQ must be a standard queue, a FIFO queue's a FIFO queue, in the same account and Region. **Redrive** moves the messages back.
- **Two different dead-letter queues**: the DLQ of an *SQS queue* (this tutorial) catches messages a consumer couldn't process. The DLQ or on-failure destination of a *Lambda function* (Tutorial 4) catches events of **asynchronous** invocations. A function fed by a queue uses the queue's.
- **Bigger than a message can be**: store the payload in Amazon S3 and send a pointer. The Amazon SQS Extended Client Library does that for you.
- **SNS and SQS together** are fan-out: one topic, a queue per consumer.

For full exam practice: the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A worker receives a message, books the courier, and never calls `delete_message`. What happens?', options: ['Amazon SQS deletes the message once it has been received', 'The message becomes visible again after the visibility timeout, and a worker gets it a second time', 'The message goes straight to the dead-letter queue', 'The next `receive_message` raises an error'], answer: 1, explain: 'Receiving only hides a message. Until it\'s deleted, Amazon SQS assumes the work wasn\'t finished and delivers it again.' },
        { q: 'In which order should a consumer work?', options: ['Receive, do the work, delete', 'Receive, delete, do the work', 'Delete, receive, do the work', 'The order doesn\'t matter'], answer: 0, explain: 'Delete first, and a failure during the work loses the message. Delete last, and a failure just means another try.' },
        { q: 'A consumer loops over `receive_message` on a queue that\'s usually empty, and the bill shows millions of requests. What\'s the fix?', options: ['A FIFO queue', 'A longer visibility timeout', 'Long polling: `WaitTimeSeconds=20`', 'A bigger batch size'], answer: 2, explain: 'With long polling the call waits up to 20 seconds for a message instead of answering "nothing" at once.' },
        { q: 'Why must the consumer of a standard queue be idempotent?', options: ['Messages can be up to 1 MiB', 'Standard queues have no dead-letter queues', 'Standard queues lose messages now and then', 'A message can be delivered more than once'], answer: 3, explain: 'Standard queues promise at-least-once delivery, and a slow or crashed consumer causes repeats too. Processing twice must leave the same result as once.' },
        { q: 'A Lambda function gets a batch of 10 SQS messages. One fails; the function catches the error, logs it and returns nothing. What does Lambda do?', options: ['Retries only the failed message', 'Deletes all 10 messages, including the one that failed', 'Sends the failed message to the dead-letter queue', 'Returns all 10 messages to the queue'], answer: 1, explain: 'No error and no `batchItemFailures` means the whole batch succeeded. The failed message is gone. Return its ID in `batchItemFailures`.' },
        { q: 'With `ReportBatchItemFailures` on, what should the function return when the record with `messageId` "abc" failed?', options: ['`{"failed": ["abc"]}`', '`["abc"]`', '`{"batchItemFailures": [{"itemIdentifier": "abc"}]}`', '`{"batchItemFailures": ["abc"]}`'], answer: 2, explain: 'A list of objects, each with the key `itemIdentifier`. Spell both keys exactly: a response with no `batchItemFailures` in it reads as "nothing failed", and every message is deleted.' },
        { q: 'A queue\'s redrive policy has `maxReceiveCount` 5. What does that mean?', options: ['A message that has been received 5 times without being deleted is moved to the dead-letter queue instead of being delivered again', 'At most 5 messages are returned per receive', 'A message is deleted after 5 days', 'At most 5 consumers can read the queue'], answer: 0, explain: 'The receive count goes up with every delivery. Past the limit, the message moves to the dead-letter queue, where a person can look at it.' },
        { q: 'Messages about the same order must be processed in the order they were sent. What do you use?', options: ['A standard queue with long polling', 'A standard queue with a dead-letter queue', 'A bigger visibility timeout', 'A FIFO queue, with the order ID as the message group ID'], answer: 3, explain: 'A FIFO queue delivers the messages of one message group strictly in order. Standard queues only make a best effort.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'p7-send', front: 'Send a message to an SQS queue with boto3', back: '`sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(data))`, with the URL from `sqs.get_queue_url(QueueName="…")["QueueUrl"]`', tags: ['sqs'], difficulty: 'easy' },
        { id: 'p7-receive', front: 'Receive up to 10 messages, waiting up to 10 seconds for some to arrive', back: '`sqs.receive_message(QueueUrl=queue_url, MaxNumberOfMessages=10, WaitTimeSeconds=10).get("Messages", [])`', hint: 'an empty answer has no "Messages" key', tags: ['sqs'], difficulty: 'medium' },
        { id: 'p7-delete', front: 'Delete a message you have finished with', back: '`sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=message["ReceiptHandle"])`: the receipt handle of this receive, not the message ID', tags: ['sqs'], difficulty: 'medium' },
        { id: 'p7-visibility', front: 'What is the visibility timeout?', back: 'How long a received message stays hidden from other consumers (30 seconds by default). Not deleted by then, it\'s delivered again.', tags: ['sqs', 'exam'], difficulty: 'medium' },
        { id: 'p7-order', front: 'The three steps of a consumer, in order', back: 'Receive, do the work, delete. Never delete first: a failure would lose the message.', tags: ['sqs'], difficulty: 'easy' },
        { id: 'p7-idempotent', front: 'Why does a queue consumer have to be idempotent?', back: 'Delivery is at least once: a slow or crashed consumer, a producer that retried, or the queue itself can deliver the same message again.', tags: ['sqs', 'idempotency', 'exam'], difficulty: 'medium' },
        { id: 'p7-dataclass', front: 'Define a message with four named, typed fields in Python', back: '`@dataclass` above `class ShippingRequest:` with lines like `order_id: str` and `quantity: int`', hint: 'from dataclasses import dataclass', tags: ['python'], difficulty: 'medium' },
        { id: 'p7-json', front: 'A dataclass to JSON text, and back', back: '`json.dumps(asdict(request))`, and `ShippingRequest(**json.loads(body))`', tags: ['python', 'json'], difficulty: 'medium' },
        { id: 'p7-hints', front: 'Does Python check type hints when the program runs?', back: 'No. `quantity: int` accepts `"three"`. Hints are for people, editors and checking tools; data from outside still needs checking in code.', tags: ['python'], difficulty: 'easy' },
        { id: 'p7-records', front: 'Where is the message text in a Lambda event from SQS?', back: '`record["body"]` for each `record` in `event["Records"]`. The ID is `record["messageId"]`: small first letters, unlike boto3.', tags: ['lambda', 'sqs'], difficulty: 'medium' },
        { id: 'p7-partial', front: 'Tell Lambda that only some messages of a batch failed', back: '`return {"batchItemFailures": [{"itemIdentifier": record["messageId"]}]}`, with `ReportBatchItemFailures` on in the event source mapping', tags: ['lambda', 'sqs', 'exam'], difficulty: 'hard' },
        { id: 'p7-dlq', front: 'Give a queue a dead-letter queue with boto3', back: '`sqs.set_queue_attributes(QueueUrl=url, Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": dlq_arn, "maxReceiveCount": 5})})`', hint: 'the policy is JSON text, and it wants the ARN', tags: ['sqs'], difficulty: 'hard' },
        { id: 'p7-redrive', front: 'Move dead letters back to the queue they came from', back: '`sqs.start_message_move_task(SourceArn=dlq_arn)`, or **Start DLQ redrive** in the console', tags: ['sqs'], difficulty: 'medium' },
        { id: 'p7-fifo', front: 'Standard queue or FIFO queue?', back: 'Standard: at-least-once, best-effort order, nearly unlimited throughput. FIFO: ordered within a message group, no duplicates introduced, limited throughput, name ends in `.fifo`.', tags: ['sqs', 'exam'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 60,
      body: `Create the two queues on your own AWS account, send and receive by hand, then let a Lambda function work the queue, fail on purpose, and watch a message travel to the dead-letter queue and back. Everything below uses your default Region (the one you chose in *Start here*).

There's no real courier here. The function below (button under this text) is the worker from the practice steps in one file, where a booking is just a tracking number, and an order for a product the "courier" doesn't know fails.

1. **A project folder** with two files: \`lambda_function.py\` and \`messages.py\` (buttons below; \`messages.py\` is the one you wrote).

\`\`\`sh
mkdir -p ~/aws-study-projects/python/shipping-queue
cd ~/aws-study-projects/python/shipping-queue
\`\`\`

2. **Names used in every command:**

\`\`\`sh
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
REGION=$(aws configure get region)
QUEUE_ARN="arn:aws:sqs:$REGION:\${ACCOUNT}:${QUEUE}"
DLQ_ARN="arn:aws:sqs:$REGION:\${ACCOUNT}:${DLQ}"
echo "$QUEUE_ARN"
\`\`\`

If the Region comes out empty, set it yourself: \`REGION=us-east-1\` (or your Region), and run the two \`ARN\` lines again. **In a new terminal later, run this step again first**, and then the two \`get-queue-url\` lines of step 3: the other commands need these names.

3. **The dead-letter queue first, then the main queue that points to it.** The main queue's settings go in a file, because the redrive policy is JSON *inside* JSON:

\`\`\`sh
aws sqs create-queue --queue-name ${DLQ} --attributes MessageRetentionPeriod=1209600

cat > queue.json <<EOF
{
  "VisibilityTimeout": "60",
  "RedrivePolicy": "{\\"deadLetterTargetArn\\":\\"$DLQ_ARN\\",\\"maxReceiveCount\\":\\"3\\"}"
}
EOF
aws sqs create-queue --queue-name ${QUEUE} --attributes file://queue.json

QUEUE_URL=$(aws sqs get-queue-url --queue-name ${QUEUE} --query QueueUrl --output text)
DLQ_URL=$(aws sqs get-queue-url --queue-name ${DLQ} --query QueueUrl --output text)
echo "$QUEUE_URL"
\`\`\`

The dead-letter queue keeps messages for 14 days (1,209,600 seconds). The main queue hides a received message for 60 seconds, six times the function's timeout of 10 seconds in step 6. A \`maxReceiveCount\` of 3 is low on purpose, so you see a message reach the dead-letter queue within a few minutes; for a real Lambda source AWS recommends at least 5.

4. **Send and receive by hand:**

\`\`\`sh
aws sqs send-message --queue-url "$QUEUE_URL" \\
  --message-body '${GOOD_BODY}'
aws sqs receive-message --queue-url "$QUEUE_URL" --wait-time-seconds 10 \\
  --message-system-attribute-names ApproximateReceiveCount
\`\`\`

There's your message, with a \`ReceiptHandle\` and a receive count of 1. Run the \`receive-message\` line again straight away: nothing, for up to 10 seconds, because the message is hidden. Wait a minute and it's back, with a count of 2. That receive hid it for another 60 seconds. Wait a minute once more, then delete it the way a consumer does, with the receipt handle of a fresh receive:

\`\`\`sh
RECEIPT=$(aws sqs receive-message --queue-url "$QUEUE_URL" --wait-time-seconds 20 \\
  --query "Messages[0].ReceiptHandle" --output text)
aws sqs delete-message --queue-url "$QUEUE_URL" --receipt-handle "$RECEIPT"
\`\`\`

If \`delete-message\` complains about the receipt handle, the message was still hidden and the receive came back with nothing (\`RECEIPT\` holds the word \`None\`): wait a minute and run both commands again. (Every look counts as a receive. If you looked more than three times, the message has moved to the dead-letter queue: that's your redrive policy at work. Send another.) (If this message is still on the queue, or in the dead-letter queue, when you reach step 8, you'll count one order more there than the text says.)

5. **The table and the function's role.** The role may write logs, use this one queue and this one table, and nothing else:

\`\`\`sh
aws dynamodb create-table --table-name ${TABLE} \\
  --attribute-definitions AttributeName=order_id,AttributeType=S \\
  --key-schema AttributeName=order_id,KeyType=HASH \\
  --billing-mode PAY_PER_REQUEST

cat > trust.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [{"Effect": "Allow", "Principal": {"Service": "lambda.amazonaws.com"}, "Action": "sts:AssumeRole"}]
}
EOF
aws iam create-role --role-name ship-orders-role --assume-role-policy-document file://trust.json
aws iam attach-role-policy --role-name ship-orders-role \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

cat > access.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect": "Allow", "Action": ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"], "Resource": "$QUEUE_ARN"},
    {"Effect": "Allow", "Action": ["dynamodb:GetItem", "dynamodb:PutItem"], "Resource": "arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/${TABLE}"}
  ]
}
EOF
aws iam put-role-policy --role-name ship-orders-role --policy-name ship-orders-access --policy-document file://access.json
\`\`\`

The three SQS actions are what Lambda needs to poll the queue and delete what your function finished. (AWS also has a managed policy for this, \`AWSLambdaSQSQueueExecutionRole\`. It allows the same three actions on *every* queue in the account, and writing logs, so the policy above is tighter.)

6. **The function.** Wait about ten seconds after creating the role. On Ubuntu or the Windows Subsystem for Linux, \`zip\` must be installed (\`sudo apt install -y zip\`). The zip holds **two** files, because \`lambda_function.py\` imports \`messages.py\`:

\`\`\`sh
zip function.zip lambda_function.py messages.py
aws lambda create-function --function-name ship-orders \\
  --runtime python3.13 --handler lambda_function.lambda_handler \\
  --role "arn:aws:iam::\${ACCOUNT}:role/ship-orders-role" \\
  --zip-file fileb://function.zip --timeout 10 \\
  --environment "Variables={TABLE_NAME=${TABLE}}"
\`\`\`

7. **Connect the queue to the function**, five messages at a time, with partial batch responses on:

\`\`\`sh
aws lambda create-event-source-mapping --function-name ship-orders \\
  --event-source-arn "$QUEUE_ARN" --batch-size 5 \\
  --function-response-types ReportBatchItemFailures \\
  --scaling-config MaximumConcurrency=2
aws lambda list-event-source-mappings --function-name ship-orders \\
  --query "EventSourceMappings[0].State" --output text
\`\`\`

\`MaximumConcurrency=2\` means at most two copies of the function work on this queue at once: the gentlest setting there is, for a courier that can't take much. Run the second command until it says \`Enabled\` (about a minute). In the console you'd find the same thing on the function's page, under **Configuration**, then **Triggers**.

8. **Send work, and one order that can't be shipped.** Three good orders, and one for a product the function doesn't know:

\`\`\`sh
for n in 1 2 3; do
  aws sqs send-message --queue-url "$QUEUE_URL" \\
    --message-body "{\\"order_id\\": \\"NW-300$n\\", \\"partner\\": \\"northwind\\", \\"sku\\": \\"HDMI-2M\\", \\"quantity\\": $n}"
done
aws sqs send-message --queue-url "$QUEUE_URL" \\
  --message-body '{"order_id": "NW-3004", "partner": "northwind", "sku": "DOCK-USB4", "quantity": 1}'

aws logs tail /aws/lambda/ship-orders --since 10m
aws dynamodb scan --table-name ${TABLE} --query "Items[].order_id.S" --output text
\`\`\`

Logs can take a minute to show up. If \`aws logs tail\` says the log group doesn't exist, wait a few seconds and run it again. Three orders are in the table. NW-3004 failed with its traceback in the log, and it will fail twice more, a minute apart, with a rising receive number. After about three minutes, look in the dead-letter queue:

\`\`\`sh
aws sqs get-queue-attributes --queue-url "$DLQ_URL" --attribute-names ApproximateNumberOfMessages
aws sqs receive-message --queue-url "$DLQ_URL" --wait-time-seconds 10 --visibility-timeout 0 --query "Messages[].Body"
\`\`\`

**Optional: an alarm on the dead-letter queue.** A message there always needs a person, so have Amazon CloudWatch watch the queue's \`ApproximateNumberOfMessagesVisible\` metric:

\`\`\`sh
aws cloudwatch put-metric-alarm --alarm-name shipping-dead-letters \\
  --namespace AWS/SQS --metric-name ApproximateNumberOfMessagesVisible \\
  --dimensions Name=QueueName,Value=${DLQ} \\
  --statistic Maximum --period 300 --evaluation-periods 1 \\
  --threshold 1 --comparison-operator GreaterThanOrEqualToThreshold \\
  --treat-missing-data notBreaching
\`\`\`

As written, the alarm only changes its state, which you can see in the CloudWatch console under **Alarms**. To get an email as well, add \`--alarm-actions "arn:aws:sns:$REGION:\${ACCOUNT}:site-alerts"\` to the command (put a \`\\\` at the end of the line before it). That's the topic from Tutorial 3: if you deleted it or skipped that project, create it first (\`aws sns create-topic --name site-alerts\`, then subscribe your email as Tutorial 3 shows).

9. **Fix, and redrive.** Teach the function the missing product, then send the dead letters back:

\`\`\`sh
cat > environment.json <<'EOF'
{"Variables": {"TABLE_NAME": "${TABLE}", "KNOWN_SKUS": "CAB-USB-C,HDMI-2M,SSD-1TB,DOCK-USB4"}}
EOF
aws lambda update-function-configuration --function-name ship-orders --environment file://environment.json

aws sqs start-message-move-task --source-arn "$DLQ_ARN"
\`\`\`

Within a minute or two (run the \`scan\` line from step 8 again to see it) NW-3004 is in the table too, and both queues are empty. Send the first three orders again (the \`for\` loop from step 8): the log says "was shipped already" three times, and the table still has four items. That's the idempotent consumer.

10. **Push it to GitHub**: the two Python files and the JSON files. Add \`function.zip\` to \`.gitignore\`. The JSON files contain your account number but no secrets; if you'd rather not publish it, replace it with \`ACCOUNT_ID\` before you commit.

**Cost:** Amazon SQS doesn't charge for the first million requests of each month, at the time of writing (November 2026); see the ${SQS_PRICING}. Lambda fits in the free tier at this size, and DynamoDB on-demand costs a fraction of a cent, like the earlier projects. A trigger keeps polling its queue for as long as it exists, so run the cleanup when you're done.

**Cleanup**, when you're done. In a new terminal, run step 2 and the two \`get-queue-url\` lines of step 3 first:

\`\`\`sh
UUID=$(aws lambda list-event-source-mappings --function-name ship-orders \\
  --query "EventSourceMappings[0].UUID" --output text)
aws lambda delete-event-source-mapping --uuid "$UUID"
aws cloudwatch delete-alarms --alarm-names shipping-dead-letters
aws lambda delete-function --function-name ship-orders
aws sqs delete-queue --queue-url "$QUEUE_URL"
aws sqs delete-queue --queue-url "$DLQ_URL"
aws dynamodb delete-table --table-name ${TABLE}
aws iam delete-role-policy --role-name ship-orders-role --policy-name ship-orders-access
aws iam detach-role-policy --role-name ship-orders-role \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name ship-orders-role
aws logs delete-log-group --log-group-name /aws/lambda/ship-orders
\`\`\`

(To build it again straight away: after deleting a queue, Amazon SQS makes you wait 60 seconds before a new queue can have the same name.)`,
      downloads: [
        { label: 'Download lambda_function.py (the worker for your account)', filename: 'lambda_function.py', content: () => BUILD_LAMBDA },
        { label: 'Download messages.py', filename: 'messages.py', content: () => MESSAGES_PY },
      ],
      checklist: [
        'I sent a message with the CLI, received it, saw it come back, and deleted it with its receipt handle',
        'The Lambda function shipped the good orders, and the table holds them',
        'The order that failed reached the dead-letter queue after three tries, and I read it there',
        'After the fix, a redrive brought it back and it was shipped',
        'Sending the same orders again added nothing to the table',
        'It\'s on GitHub, and I ran the cleanup when I was done',
      ],
    },
  ],
};

export default tutorial;
