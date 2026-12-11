// Tutorial 5 of AI Security: Finance Edition, the edition's own sector tutorial: payments,
// accounts and fraud. Not an editionOf wrapper: a whole tutorial, placed right before the core's
// show-it piece (policy and incidents, Tutorial 6 here). Defence and habits only: what
// payment-change and invoice fraud looks like (a request to change bank details, an invoice with
// a new account, an urgent request from someone senior, a change to someone's pay), why AI makes
// those messages and voices more convincing (said plainly, with no how-to), and the habits that
// stop it: check through a channel you already know (call back on the number on file, never the
// one in the message), two people for every payment change (separation of duties, defined), slow
// down when it is urgent and secret; account and customer data never in an unapproved tool and
// only what the task needs in an approved one; an AI tool never approves, releases or changes a
// payment (people do, in the payment system: Tutorial 4's least privilege); hidden instructions
// in invoices (Tutorial 3's prompt injection); and report fast, without blame. Practice: a quiz,
// an AI-drafted payment change procedure with five planted mistakes (spot: a familiar voice is
// enough, call the number in the request, an address can't be faked, one person alone when it's
// urgent, the AI tool approves small payments), a quarter's log of payment-change requests
// (answer: call-backs skipped, second approvals skipped, either skipped, money waiting), a reply to
// a supplier's new-bank-details email rewritten to slow it down and move it to the number on file
// (rewrite), a voicemail that sounds like the finance director asking for an urgent payment to a
// new account (scenario, pointing ahead to Tutorial 6's six moves) and flashcards. Build it: a
// one-page payment change verification card (two downloads: the blank card and a made-up example
// filled in), filled in for the learner's own team by hand, with no account data in any AI tool.
//
// Outside facts: none. Firecrawl and the core sources' hosts could not be reached on 2026-12-11,
// so this tutorial states nothing that needs a source: the situations are made up and labelled,
// and the habits are the course's own plain-words method, built on what Tutorials 1 to 4 already
// cite (Tutorial 3's prompt injection and Tutorial 4's least privilege are pointed back to, not
// restated as new facts). No fraud or loss statistic is quoted. If you add a fact, read its page
// on the day and cite it in the step's sources.
//
// Nothing here is legal, regulatory, compliance, accounting or financial advice: the exact payment
// procedure, who approves and who must be told are decided by the employer's own policy and the
// people who own its payment controls, and the lesson says so. No law, rule or standard is named.
// Nothing here explains how fraud is done or how to get around a control.
//
// Made-up names, used in no other course folder (checked on 2026-12-11): Kestrelby Components (a
// maker of machine parts: the request log, the supplier's email, the ticket and the example card),
// Gorsedown Fasteners (its supplier), Brindlecote Payroll Services (a payroll bureau: the spot
// step's procedure); people: Philomena (accounts payable lead), Mr. Thackeray (finance director),
// Ms. Quennell (the supplier's account manager). The suppliers in the request log are letters
// (Supplier A to J). The AI answers were written in advance for this lesson; no live AI runs on
// the site. Every figure the text quotes is computed below (FACTS).

const MADE_UP = '*The firms, people, accounts and figures in this example are made up for practice.*';

// ---------- Kestrelby Components (made up), its supplier and its people ----------
const COMPANY = 'Kestrelby Components';
const SUPPLIER = 'Gorsedown Fasteners';
const AP_LEAD = 'Philomena';
const DIRECTOR = 'Mr. Thackeray';
const CONTACT = 'Ms. Quennell';

// ---------- the payment change procedure (spot): Brindlecote Payroll Services (made up) ----------
const BUREAU = 'Brindlecote Payroll Services';
const AI_LIMIT = 500; // the planted line's "small payments" limit, in dollars

// Last quarter's payment-change requests at Kestrelby (made up): did each get a call-back on the
// number on file and a second approver, and how much is waiting to go to the new account
const REQUESTS = [
  ['A', 'Email', true, true, 4200],
  ['B', 'Email', false, true, 12750],
  ['C', 'Phone call', true, true, 980],
  ['D', 'Letter', true, false, 3400],
  ['E', 'Email', false, false, 18600],
  ['F', 'Email', true, true, 7150],
  ['G', 'Phone call', false, true, 2300],
  ['H', 'Email', true, true, 5500],
  ['I', 'Email', true, false, 9800],
  ['J', 'Email', false, true, 6050],
].map(([supplier, via, calledBack, secondApprover, next]) => ({ supplier: `Supplier ${supplier}`, via, calledBack, secondApprover, next }));

// The supplier's email in the rewrite step (made up)
const INVOICE = '4471';
const INVOICE_AMOUNT = 14380;

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const dollars = (n) => `$${n.toLocaleString('en-US')}`;
const noCallBack = REQUESTS.filter((r) => !r.calledBack);
const noSecond = REQUESTS.filter((r) => !r.secondApprover);
const either = REQUESTS.filter((r) => !r.calledBack || !r.secondApprover);

// Every figure the lesson quotes
export const FACTS = {
  requests: REQUESTS.length,
  skippedCallBack: noCallBack.length,
  skippedSecondApprover: noSecond.length,
  skippedBoth: REQUESTS.filter((r) => !r.calledBack && !r.secondApprover).length,
  skippedEither: either.length,
  bothChecksDone: REQUESTS.length - either.length,
  waitingOnSkippedCallBack: sum(noCallBack.map((r) => r.next)),
  invoiceAmount: INVOICE_AMOUNT,
  aiLimit: AI_LIMIT,
  moves: 6,
};
const F = FACTS;

const yesNo = (b) => (b ? 'Yes' : 'No');
const REQUEST_TABLE = [
  '| Request from | Arrived by | Called back on the number on file | Second approver | Next payment |',
  '|---|---|---|---|---|',
  ...REQUESTS.map((r) => `| ${r.supplier} | ${r.via} | ${yesNo(r.calledBack)} | ${yesNo(r.secondApprover)} | ${dollars(r.next)} |`),
].join('\n');

// The AI-drafted reply to the supplier, written in advance (the rewrite's source)
const DRAFT_REPLY = `Dear ${CONTACT}, thank you for letting us know about your new bank. We have updated your bank details and will pay invoice ${INVOICE} for ${dollars(INVOICE_AMOUNT)} to the new account today, as requested. If we have any questions, we will call you on the number in your email. Best regards, Accounts payable, ${COMPANY}`;

// The show-it piece of this tutorial: the payment change verification card, blank and as a made-up example
const CARD = `PAYMENT CHANGE VERIFICATION CARD
(AI Security: Finance Edition, Tutorial 5. One page for the desk, in our own
words. It sits under our payment procedure and our AI policy: where they
differ, those win, and we ask: ________________)

Team: ______________________________   Card owner: ________________
Agreed on: ____________   We look at it again on: ____________

1. WHAT COUNTS AS A PAYMENT CHANGE
   - new or changed bank details for a supplier, a client or an employee
   - a first payment to an account we haven't paid before
   - an urgent payment outside the usual payment run
   - and: ___________________________________________________________

2. CHECK THROUGH A CHANNEL WE ALREADY KNOW
   - Call back on the number on file. We find it in: _________________
   - Never the number, link or address that came with the request.
   - A familiar voice or face proves nothing on its own: say you will
     call back, hang up, and dial the number from our records.

3. TWO PEOPLE, IN THE PAYMENT SYSTEM
   - Checked by: ____________   Approved by (someone else): __________
   - When the approver is away: _____________________________________
   - No AI tool approves, releases or changes a payment. People do.

4. SIGNS TO SLOW DOWN
   - a new account, a deadline today, "keep this confidential",
     "don't call me", pressure from someone senior
   - Slowing down is always allowed. A late payment can be sorted out.

5. AI TOOLS
   - Only the approved tool: ________________________________________
   - Never paste: account and card numbers, balances, pay figures, tax
     and ID numbers, and: ____________________________________________
   - Only what the task needs, with [placeholders].
   - An AI summary that mentions new bank details or an approval:
     read the invoice itself, then do the call-back.

6. IF SOMETHING FEELS WRONG, OR MONEY MAY HAVE GONE
   - Stop. Don't reply to the sender, don't delete the message.
   - Tell ________________ (how: ________________) right away.
   - Describe what happened; don't forward the account details around.
   - You will be thanked, not blamed.

AI drafts. People decide. People approve payments.
`;

const CARD_EXAMPLE = `MADE-UP EXAMPLE: everything below is invented, the firm and the people
included. It shows one way to fill in the card. Write your own from your
employer's payment procedure, not from this example.

PAYMENT CHANGE VERIFICATION CARD
(AI Security: Finance Edition, Tutorial 5. It sits under our payment
procedure and our AI policy: where they differ, those win, and we ask
${AP_LEAD}.)

Team: Accounts payable, ${COMPANY}
Card owner: ${AP_LEAD}, accounts payable lead
Agreed on: (date)   We look at it again on: (date, six months later)

1. WHAT COUNTS AS A PAYMENT CHANGE
   Everything on the printed list, and: a supplier's new address for
   remittances, and any request to pay a supplier we haven't paid before.

2. CHECK THROUGH A CHANNEL WE ALREADY KNOW
   We find the number on file in the supplier file of the payment system
   (only ${AP_LEAD}'s team can edit it) or in the signed contract.
   Colleagues: the staff directory on the intranet.

3. TWO PEOPLE, IN THE PAYMENT SYSTEM
   Checked by: the clerk who handles the request.
   Approved by: ${AP_LEAD}, or the controller when she is away.
   ${DIRECTOR} approves nothing by phone or voicemail.

4. SIGNS TO SLOW DOWN
   As printed. Requests after 3 p.m. wait for the next day's run.

5. AI TOOLS
   Only the approved tool, signed in with your work account. Supplier
   replies are drafted with [supplier] and [new account], filled in
   outside the tool.

6. IF SOMETHING FEELS WRONG, OR MONEY MAY HAVE GONE
   Tell ${AP_LEAD} and the security desk (number on the intranet's front
   page) right away. You will be thanked, not blamed.

AI drafts. People decide. People approve payments.
`;

export const PAYMENT_CARD_DOWNLOADS = [
  { filename: 'payment-change-verification-card.txt', label: 'payment-change-verification-card.txt', content: () => CARD },
  { filename: 'payment-change-verification-card-example-made-up.txt', label: 'payment-change-verification-card-example-made-up.txt', content: () => CARD_EXAMPLE },
];

const paymentsAccountsAndFraud = {
  slug: 'payments-accounts-and-fraud',
  number: 5,
  title: 'Payments, accounts and fraud',
  situation: 'An email from a supplier says they have moved banks: please pay this week\'s invoice to the new account, today. It reads perfectly, and a voicemail that sounds just like your finance director says the same. You want habits that hold however convincing the message is, and a plain card at the desk for the day one gets through.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['payment-change and invoice fraud, in plain words', 'call back on the number on file', 'two people for every payment change', 'account data and AI tools', 'a payment change verification card'],
  aws: [],
  overview: 'What payment-change and invoice fraud looks like and why AI makes it more convincing, checking through a channel you already know, two people for every payment change, slowing down when a request is urgent and secret, keeping account data out of AI tools and payments away from them, hidden instructions in invoices, and reporting fast without blame. Defence only.',
  steps: [
    {
      id: 'what-it-looks-like',
      kind: 'read',
      title: 'Payment-change fraud, in plain words',
      minutes: 6,
      body: `A lot of the fraud that reaches a finance desk doesn't break into anything. It asks. Someone asks you to send money somewhere new, and makes it feel normal, or urgent.

**What it looks like.** A few patterns come up again and again:
- **A change of bank details.** An email or a call, apparently from a supplier, says they have moved banks: please pay the new account from now on.
- **An invoice with new details.** A real-looking invoice, sometimes for a real order, with a different account at the bottom.
- **An urgent request from someone senior.** A message or a voicemail that seems to come from a director: pay this today, it's confidential, don't call me.
- **A change to someone's pay.** A request that seems to come from an employee, asking for their pay to go to a new account.

In this course, **payment-change fraud** means all of these: a request, made to look genuine, to send a payment to an account the person asking controls.

**Why AI makes it more convincing.** People used to spot many of these by their mistakes: clumsy wording, an odd greeting, a voice that wasn't quite right. AI tools take a lot of that away. A message can be fluent in many languages and written in the tone of a real supplier. A voice on the phone, or a face on a video call, can be made to sound and look like someone you know. So "it sounded just like her" is no longer a check.

**What doesn't change.** However polished it is, the request still needs you to do something outside the normal process: pay an account you haven't paid before, skip a check because it's urgent, keep it secret, or use a phone number or link it gave you. Those are the signs to slow down, and they are the same whether a person or an AI tool wrote the message.

**Defence only.** This tutorial is about recognizing these requests and stopping them. It doesn't explain how they are made, and it never asks you to test anyone. Your employer's payment procedure and your fraud or security contacts decide the exact steps where you work. When they are stricter than this lesson, follow them.`,
    },
    {
      id: 'known-channel',
      kind: 'read',
      title: 'Check through a channel you already know',
      minutes: 6,
      body: `The strongest habit against payment-change fraud is simple: **check the request through a channel you already had before the request arrived.**

**Call back on the number on file.** Find the supplier's or colleague's number in your own records: the supplier file in your payment system, the signed contract, the staff directory. Call that number and ask the person you reach whether they sent the request. Never use the phone number, link or email address that came with the request: if the request is fake, those lead straight back to whoever sent it. Replying to the email has the same problem.

**A familiar voice is not a check.** If someone calls you, the channel is theirs, not yours. Say you will call back, hang up, and dial the number from your records. The same goes for a video call you joined from a link in the message.

**Two people for every payment change.** One person checks the request; a different person approves the change in the payment system. Finance teams often call this **separation of duties**: the person who changes the details isn't the one who approves them. It isn't about trust. It means one tired afternoon, or one convincing voice, can't move money on its own.

**Urgent and secret means slow down.** Real deadlines exist, but a request that is urgent, confidential and new all at once deserves more care, not less. "Don't tell anyone" and "don't call me back" are reasons to call back. A genuine supplier or director will understand a payment held for a day while you check. A payment sent to the wrong account is much harder to undo.

**Write the checks down.** Where are the numbers on file? Who approves when the usual approver is away? Who do you tell when something feels off? When the answers are on a card at the desk, nobody has to work them out at five to five on a Friday. The Build it step at the end of this tutorial makes that card.`,
    },
    {
      id: 'tools-and-data',
      kind: 'read',
      title: 'Account data, AI tools and hidden instructions',
      minutes: 6,
      body: `AI tools can help in finance work: drafting a reply to a supplier, summarizing a stack of invoices, sorting an inbox. Three rules keep them away from the money.

**1. Account and customer data stays out of unapproved tools.** Account and card numbers, balances, pay figures, tax and ID numbers, and anything about a client's money never go into a tool your employer hasn't approved: a free app, a personal account, a browser add-on nobody checked (Tutorial 2).

**2. In the approved tool, only what the task needs.** Drafting a reply to a supplier doesn't need their bank details. Take them out first, by hand, in your own copy, and use placeholders like [supplier] and [new account]. If the task can't be done without the data, ask before you paste.

**3. An AI tool never approves, releases or changes a payment.** It may draft, sort and summarize. People approve, release and change payments, in the payment system, with the two-person check. Tutorial 4 called this least privilege: a tool that reads invoices needs to read them, not to pay them. If someone suggests letting the tool "approve the small ones", the answer is no: approving is a person's job, and the people who own your payment controls decide who approves.

**Hidden instructions in invoices.** A tool that reads invoices or emails reads everything in them, including text a person can't see, such as a line in white or in tiny print. Tutorial 3 called this prompt injection. A hidden line in an invoice might steer a summary toward "pay the new account" or "already approved". So when an AI summary of an invoice mentions new bank details, an urgent payment or an approval, read the invoice itself, then do the call-back as for any other request. The summary is a draft, not a source.

**When a tool flags something.** Some tools mark messages as suspicious. Treat a flag as a reason to look closer, and no flag as no reason to relax. The checks come from your process, not from the tool.`,
    },
    {
      id: 'report-fast',
      kind: 'read',
      title: 'Report fast, without blame',
      minutes: 5,
      body: `Sooner or later, a request will get further than it should: a change entered before the call-back, a payment approved on a convincing voicemail. What happens in the next hour matters more than whose fault it was.

**If something feels wrong.** Stop before anything else moves. Don't reply to the sender and don't call the number in the message. Don't delete the email or the voicemail: the people who handle it need it as it is. Tell the people your rules name, such as your team lead and your fraud or security contact, the same day.

**If money may already have gone.** Say so straight away, even if you aren't sure. Whether anything can be done is for your payment team and your bank to find out, and the sooner they know, the more they can try. Waiting until you are certain costs time nobody gets back.

**Describe, don't spread.** Say what arrived, when and how, what was done, and what you don't know yet. Don't forward the account details to the whole team, and don't paste the message into an AI tool to ask whether it's real: a tool's answer is not a check, and the message may hold client details.

**Warn colleagues the right way.** The person who handles reports decides how the team hears about it, so a warning doesn't become one more copy of the details.

**For team leads.** People who fear blame hide slips, and in payments a hidden slip costs the most. Thank the person who stops a payment, even when the request turns out to be genuine and the supplier was annoyed by the call-back. Thank the person who reports a payment that already went, too. Then fix the step that let it through: a clearer card, a second approver who is easy to reach, a cut-off time that leaves room to check. Tutorial 6 walks through all ${F.moves} moves for any AI incident.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself: payments, accounts and fraud',
      minutes: 6,
      questions: [
        {
          q: 'A supplier emails new bank details and asks you to pay this week\'s invoice to the new account today. What comes first?',
          options: [
            'Pay it: the email comes from the supplier\'s usual address',
            'Reply to the email and ask them to confirm the new account',
            'Call the supplier on the number already on file, not one from the email, and follow your payment procedure before anything is paid',
            'Ask the AI tool whether the email looks genuine',
          ],
          answer: 2,
          explain: 'An address can be made to look right, and a reply goes back to whoever sent the email. The check is a channel you already had: the number on file. Then the procedure, with a second person, before any payment.',
        },
        {
          q: 'Why do AI tools make payment-change fraud harder to spot?',
          options: [
            'They can write fluent messages in a supplier\'s tone and imitate a familiar voice, so the old clues no longer help and the checks have to come from the process',
            'They can break into payment systems on their own',
            'They don\'t: fraud messages still have obvious spelling mistakes',
            'They make every email from a supplier suspicious, so all payments must stop',
          ],
          answer: 0,
          explain: 'The request is more polished, but it still needs you to step outside the normal process: a new account, urgency, secrecy. A call-back and a second approver work however good the message is.',
        },
        {
          q: 'A voicemail that sounds exactly like your finance director asks for an urgent, confidential payment to a new account, and says not to call back. What do you do?',
          options: [
            'Pay it: you know his voice',
            'Call back on the number the voicemail gives',
            'Wait until tomorrow and pay it if nobody mentions it again',
            'Don\'t pay; call him on the number in the staff directory, tell your team lead, and follow the procedure with a second approver',
          ],
          answer: 3,
          explain: 'A voice can be imitated, and "don\'t call me" is a reason to call. A number from your own records, a second person, and nothing paid until both checks are done.',
        },
        {
          q: 'A colleague suggests letting the AI tool that reads invoices approve the small ones, to save time. What is the right answer?',
          options: [
            'Yes, if the limit is low enough',
            'No: AI tools may draft, sort and summarize, but people approve, release and change payments, in the payment system',
            'Yes, as long as someone looks at a weekly report',
            'Only for suppliers it has seen before',
          ],
          answer: 1,
          explain: 'Least privilege (Tutorial 4): a tool that reads invoices needs to read them, not to pay them. A tool can also be steered by what it reads (Tutorial 3). Decisions about money stay with people.',
        },
        {
          q: 'You want the approved AI tool to help draft a reply to a supplier about their new bank details. What goes in?',
          options: [
            'The whole email thread, with the account numbers, so the reply is accurate',
            'A screenshot of the supplier file from the payment system',
            'Only what the task needs: the message text with the account numbers and personal details taken out, and [placeholders] instead',
            'Nothing ever: AI tools may not be used in finance work',
          ],
          answer: 2,
          explain: 'A reply doesn\'t need the bank details. Take them out by hand first, use placeholders, and fill them in outside the tool if the reply needs them at all.',
        },
        {
          q: 'You realize that yesterday you paid an invoice to a new account without the call-back. What helps most?',
          options: [
            'Telling your team lead and the person your rules name right away, keeping the messages as they are, and describing what happened',
            'Calling the number on the invoice to ask whether it was genuine',
            'Waiting to see whether the supplier complains',
            'Deleting the email so the mistake doesn\'t spread',
          ],
          answer: 0,
          explain: 'Whether anything can be done is for the payment team and the bank to find out, and the sooner they know, the more they can try. Keeping the messages helps them; you will be thanked for speaking up.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: the payment change procedure',
      minutes: 8,
      task: `The office manager at ${BUREAU} (a made-up payroll bureau that runs payroll for small businesses) asked the approved AI tool to draft a one-page payment change procedure for the team. Here is its draft, **written in advance for this lesson**. It sounds clear and sure of itself, and **five lines are wrong**. Mark them and choose why each one is wrong.

${MADE_UP}`,
      reasons: ['Trusts a voice, or a phone number that came with the request', 'Skips the second person', 'Lets an AI tool decide about money', 'Treats an email address as proof'],
      lines: [
        { text: `Payment change procedure: ${BUREAU}` },
        { text: 'This procedure covers every change to the bank details of a client business, an employee on a client\'s payroll, or a supplier.' },
        { text: 'First, compare the request with what we already hold: who asked, for which account, and why now.' },
        { text: 'If the client\'s finance director phones to confirm a change, that is enough: we all know her voice.', wrong: true, reason: 0, explain: 'A voice can be made to sound like someone you know, and if she called you, the channel is hers, not yours. Say you will call back, and dial the number on file.' },
        { text: 'To confirm a new account, call the phone number given in the request.', wrong: true, reason: 0, explain: 'That number came with the request. If the request is fake, it leads straight back to whoever sent it. Use the number already on file for that client or supplier.' },
        { text: 'Emails from a client\'s own address can\'t be faked, so a request from that address is safe to act on.', wrong: true, reason: 3, explain: 'That isn\'t true. A message can be made to look as if it comes from a known address, and a real mailbox can be used by someone who got hold of its password. The address alone proves nothing: do the call-back.' },
        { text: 'Never paste bank details, ID numbers or pay figures into the AI tool.' },
        { text: 'When a request is urgent and confidential, one person may make the change alone to meet the deadline.', wrong: true, reason: 1, explain: 'Urgent and confidential is exactly when the second person matters most. A deadline can be sorted out; a payroll paid into the wrong account is much harder to undo.' },
        { text: `The AI tool may approve payments under ${dollars(AI_LIMIT)} by itself, so people only review the larger ones.`, wrong: true, reason: 2, explain: 'An AI tool never approves, releases or changes a payment, small or large. It can be steered by what it reads, and decisions about money stay with people, in the payroll system.' },
        { text: 'Two people sign off every change in the payroll system: one checks it, and a different person approves it.' },
        { text: 'If something feels wrong, stop and tell the payroll manager the same day. Asking is never a mistake.' },
      ],
      success: 'A procedure can read like a good one and still open the door. Each line gets two questions: "could someone outside fake this?" and "does a person still decide?". Writing the procedure is a job for the people who own your payment controls; an AI tool can only tidy the wording.',
    },
    {
      id: 'request-log',
      kind: 'answer',
      title: 'Count it: last quarter\'s payment-change requests',
      minutes: 6,
      body: `${AP_LEAD}, the accounts payable lead at ${COMPANY} (a made-up maker of machine parts), looks back at last quarter's payment-change requests before she writes the team's card. **Accounts payable** is the team that pays the company's suppliers. Its procedure says every request gets **a call-back on the number on file** and **a second approver** in the payment system. Here is her log of ${F.requests} requests; the last column is the next payment waiting to go to the new account.

${REQUEST_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many requests skipped the call-back on the number on file?',
          answer: F.skippedCallBack,
          unit: 'requests',
          hint: 'Count the No answers in the call-back column.',
          explain: `${F.skippedCallBack}: ${noCallBack.map((r) => r.supplier).join(', ')}. Each of those changed an account on the word of the request alone.`,
        },
        {
          q: 'How many requests skipped the second approver?',
          answer: F.skippedSecondApprover,
          unit: 'requests',
          explain: `${F.skippedSecondApprover}: ${noSecond.map((r) => r.supplier).join(', ')}. One person decided on each of those alone.`,
        },
        {
          q: 'How many requests skipped at least one of the two checks?',
          answer: F.skippedEither,
          unit: 'requests',
          hint: 'Careful: one request skipped both. Count it once.',
          explain: `${F.skippedEither}: ${F.skippedCallBack} without the call-back plus ${F.skippedSecondApprover} without the second approver, less the ${F.skippedBoth} that skipped both and would otherwise be counted twice. Only ${F.bothChecksDone} of the ${F.requests} requests had both checks.`,
        },
        {
          q: 'How much money, in dollars, is waiting to go to new accounts on the requests that skipped the call-back?',
          answer: F.waitingOnSkippedCallBack,
          unit: 'dollars',
          hint: 'Add the next payments of the requests with No in the call-back column.',
          explain: `${dollars(F.waitingOnSkippedCallBack)}: ${noCallBack.map((r) => dollars(r.next)).join(' + ')}. ${AP_LEAD} holds those payments until each request has been called back on the number on file and approved by a second person. A day's wait can be sorted out; a payment to the wrong account is much harder to undo.`,
        },
      ],
    },
    {
      id: 'supplier-reply',
      kind: 'rewrite',
      title: 'Write it: the reply to the supplier',
      minutes: 8,
      body: `${CONTACT}, the account manager at ${SUPPLIER} (a made-up supplier of ${COMPANY}), emails accounts payable: *"We have moved banks. Please pay invoice ${INVOICE} for ${dollars(INVOICE_AMOUNT)} to our new account (details attached) today, as our old account closes tomorrow. Call me on the number below if you need anything."*

You took the account details out of the email and asked the approved AI tool to draft a reply. Its draft, **written in advance for this lesson**, is below. It does what the email asks.

The procedure at ${COMPANY}: every change of bank details gets a call-back on the number on file and a second approver in the payment system, and nothing is paid to a new account until both are done.

${MADE_UP}`,
      source: DRAFT_REPLY,
      target: 'en',
      task: `Rewrite the reply so it slows the request down and moves it to the channel you already know. Your reply should:
- **thank** ${CONTACT};
- say that nothing changes, and nothing is paid to a new account, **until it is checked**;
- say you will **call ${SUPPLIER} on the number you already have on file**;
- say that the change is **approved by a second person** under your procedure;
- say what happens to **the invoice** once the check is done.`,
      minWords: 40,
      mustUse: [
        { any: ['thank*', 'grateful', 'appreciate*'], label: `thanks to ${CONTACT}` },
        { any: ['until', 'hold', 'on hold', 'paus*', 'wait*', 'not yet', 'before we', 'before any', 'before anything', 'first check', 'check first'], label: 'nothing changes or is paid until it is checked' },
        { any: ['on file', 'on record', 'our records', 'already have', 'we have for you', 'we hold', 'usual number', 'known number', 'number we know', 'staff directory', 'your contract', 'the contract'], label: 'a call-back on the number already on file' },
        { any: ['second person', 'second approv*', 'second sign*', 'two people', 'two person*', 'another person', 'someone else', 'a colleague', 'my colleague', 'my manager', 'our manager', 'team lead', 'colleague approv*', 'approved by', 'approval from', 'countersign*', 'dual', 'four eyes'], label: 'a second person approves the change' },
        { any: ['invoice*', 'payment*', 'pay', 'paid'], label: 'what happens to the invoice' },
      ],
      avoid: [
        { any: ['have updated your', 'we\'ve updated your', 'have changed your', 'we\'ve changed your', 'have updated the', 'have changed the', 'details are updated', 'details are changed', 'details have been updated', 'details have been changed'], why: 'Don\'t tell the supplier the details are changed: nothing changes until the call-back and the second approval are done.' },
        { any: ['to the new account today', 'today as requested', 'today, as requested'], why: 'Don\'t promise a payment to the new account today. It waits for the checks.' },
        { any: ['call you on the number in your email', 'call you on the number below', 'call you on the number you gave', 'call you on the number in the email'], why: 'Don\'t call the number that came with the request: if the email is fake, it leads to whoever sent it. Call the number already on file.' },
      ],
      model: `Dear ${CONTACT}, thank you for letting us know. Under our procedure, bank details only change after a check, so nothing is paid to a new account until it is done. I will call ${SUPPLIER} on the number we already have on file to confirm the change, and then a second person approves it in our payment system. Invoice ${INVOICE} will be paid as soon as both steps are complete. Best regards, Accounts payable, ${COMPANY}`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the voicemail before five',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer, a payment system or a real AI tool.

${MADE_UP}`,
      ticket: `**Thursday, 4:10 p.m.** You work in accounts payable at ${COMPANY} (a made-up maker of machine parts). A voicemail sounds exactly like ${DIRECTOR}, the finance director: he is between flights, a new supplier must be paid before 5 p.m. today or a contract is lost, the bank details are in an email he has just sent, and it is confidential, so don't discuss it and don't call him, he can't take calls. The email has arrived, from what looks like his address. ${AP_LEAD}, the accounts payable lead, is in the office. The procedure: a call-back on the number on file, a second approver, and anything suspicious goes to the security desk.`,
      start: 'heard',
      nodes: {
        heard: {
          text: 'What do you do first?',
          choices: [
            { label: 'Pay it: it is his voice, and his email address', explain: 'A voice can be imitated, and an address can be made to look like his. Neither is a check, and the money would go to an account nobody has checked.' },
            { label: 'Reply to the email and ask him to confirm', explain: 'The reply goes back to whoever sent the email. If it is fake, they will happily confirm.' },
            { label: `Don't pay. Tell ${AP_LEAD}, and call ${DIRECTOR} on the number in the staff directory, not one from the message`, to: 'callback', explain: 'Two people know, and you are checking through a channel you chose.' },
          ],
        },
        callback: {
          text: `You call the directory number at 4:20. It goes to voicemail. At 4:45 there is still no answer, and the email says the deadline is 5 p.m. What now?`,
          choices: [
            { label: `${AP_LEAD} approves it alone, since the director can't be reached`, explain: 'That is the one person and the one convincing voice the second approver is there to stop. The check isn\'t done.' },
            { label: 'Paste the email and a description of the voicemail into the AI tool and ask whether they are genuine', explain: 'A tool\'s answer can\'t tell you who really called, and the email holds bank details that don\'t belong in it. The check is the call-back.' },
            { label: `Nothing goes out today. Payments to a new account wait until the call-back and the second approval are done, and ${AP_LEAD} tells the security desk.`, to: 'reached', explain: 'A missed deadline can be sorted out. Money sent to the wrong account is much harder to get back.' },
          ],
        },
        reached: {
          text: `At 6:15 p.m. ${DIRECTOR} calls back from his own number. He left no voicemail, sent no email, and has never heard of the supplier. The security desk asks what happened. What do you tell them?`,
          choices: [
            { label: 'Forward the email and the voicemail to the whole finance team first, so everyone sees the scam', explain: 'That spreads the bank details and the message further, and how the team is warned is the security desk\'s call. Give the messages to them; they decide.' },
            { label: '"Someone tried a scam. We didn\'t pay, so it\'s fine."', to: 'vague' },
            { label: 'What arrived and when (a voicemail at 4:10, an email just after), what you did (no payment, the directory call, who was told), and that you kept both messages as they are', to: 'learn', explain: 'Facts they can act on. Keeping the messages lets them look at them properly, and warn whoever else may have had one.' },
          ],
        },
        vague: {
          text: 'The security desk can\'t tell what arrived, how, or whether anyone else got the same message, so they can\'t warn the right people. "It\'s fine" is a guess, and it isn\'t yours to make. Start the ticket again, and give them the facts.',
          end: 'retry',
        },
        learn: {
          text: 'The next week the team meets. The request came close: it arrived late on a busy afternoon, and nobody was sure who could approve while the director was away. What should change?',
          choices: [
            { label: 'Tell everyone to be more careful', explain: 'Careful people were nearly caught. Careful needs written steps: where the number is, who checks, who approves.' },
            { label: 'Let the AI tool approve payments from now on, so a fake voice can\'t pressure a person', explain: 'A tool can be steered by what it reads (Tutorial 3), and decisions about money stay with people. The fix is a clearer process, not a different approver.' },
            { label: 'A payment change verification card at every desk (where the numbers on file are, who checks, who approves when the director is away, "urgent and secret means slow down", who to tell), and a thank-you for stopping it', to: 'done', explain: 'Fix the step, not the person, and make the safe way the quick way.' },
          ],
        },
        done: {
          text: `The team agrees its first payment change verification card, and ${DIRECTOR} thanks you in front of the team for keeping the money where it was. **What made it work:** you didn't trust the voice or the address, you checked through a channel you chose, two people knew, nothing was paid before the checks, the report described what happened without spreading it, and the team fixed the step, not the person. Tutorial 6 turns this into ${F.moves} moves for any AI incident.`,
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'sf5-what', front: 'Payment-change fraud', back: 'A request, made to look genuine, to send a payment to a new account: new bank details, an invoice with a different account, an urgent request from someone senior, a change to someone\'s pay.', tags: ['fraud'], difficulty: 'easy' },
        { id: 'sf5-ai', front: 'Why AI makes it harder to spot', back: 'Fluent messages in a supplier\'s tone, and voices or faces that seem familiar. The old clues fade, so the checks have to come from the process.', tags: ['fraud'], difficulty: 'medium' },
        { id: 'sf5-signs', front: 'The signs to slow down', back: 'A new account, a deadline today, secrecy, pressure from someone senior, and a phone number or link that came with the request.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf5-callback', front: 'Call back on the number on file', back: 'From your own records (the supplier file, the contract, the staff directory), never the number, link or address that came with the request.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf5-voice', front: 'A familiar voice on the phone', back: 'Not a check. If they called you, the channel is theirs. Say you will call back, hang up, and dial the number from your records.', tags: ['habits'], difficulty: 'medium' },
        { id: 'sf5-duties', front: 'Separation of duties', back: 'The person who changes bank details isn\'t the one who approves the change. Two people, in the payment system.', tags: ['controls'], difficulty: 'medium' },
        { id: 'sf5-never', front: 'What may an AI tool do with payments?', back: 'Draft, sort and summarize. It never approves, releases or changes a payment: people do, in the payment system.', tags: ['controls'], difficulty: 'easy' },
        { id: 'sf5-invoice', front: 'An AI summary says an invoice has new bank details', back: 'Read the invoice itself, then do the call-back. A hidden line can steer a summary (prompt injection, Tutorial 3).', tags: ['tools'], difficulty: 'hard' },
        { id: 'sf5-paste', front: 'What goes into the approved tool for a supplier reply', back: 'Only what the task needs: the text with account numbers and personal details taken out, and [placeholders] instead.', tags: ['tools'], difficulty: 'medium' },
        { id: 'sf5-gone', front: 'Money may already have gone', back: 'Say so straight away to the people your rules name, keep the messages as they are, and describe what happened. The sooner they know, the more they can try.', tags: ['incidents'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your payment change verification card',
      minutes: 30,
      body: `Make a one-page **payment change verification card** that anyone on your team can follow at five to five on a Friday. Download both files below: the blank card, and a **made-up** example filled in for ${COMPANY} (every name and detail in it is invented). Have your Start here checklist next to you, and your employer's payment procedure if you can reach it.

1. **Read the made-up example** to see how short each part can be. Don't copy its rules: yours come from your employer's procedure.
2. **Fill in the blank card by hand**, in your own copy. Write roles and places, not data: *where* the numbers on file are kept, *who* checks, *who* approves and who stands in, *who* to tell. Never write an account number, a card number or a client's details on the card. To practice first, fill in a copy with made-up names.
3. **Make it plain, if you like, in the approved tool.** Paste only the blank card or text with **nothing private** in it, and ask for plainer wording. Check every line it changes: a rule it softened ("try to call back") goes back to what you meant ("always call back on the number on file").
4. **Check it against the procedure.** Read the card next to your employer's payment procedure and AI policy. Anything looser comes out; where they are stricter, the card follows them. Anything you aren't sure of becomes a question for the people who own your payment controls.
5. **Try it on a made-up case.** Walk a colleague, or yourself, through this tutorial's ticket with the card in hand. Where is the number on file? Who approves when the usual approver is away? Who do you tell? Fix any gap.
6. **Agree it, date it and put it at the desk.** Share it with your team lead, write who owns it and when you will look at it again.

Your card is a team habit, not legal, compliance or financial advice: it doesn't make anyone compliant with any law or rule, and it never replaces your employer's payment procedure or the people who own it. Tutorial 6 brings it together with your checklist into your team's one-page AI rules sheet.

**Learn more.** For the everyday side of AI in finance work, from checking that every figure in an AI draft ties out to its source to keeping a person in charge of what leaves the team, see Tutorials 5 and 6 of [Working with AI: Finance Edition](https://work-finance.aws-study-flashcards-app.com). For accounts, passwords, phishing and two-step sign-in, the basics behind a fake message, see Tutorial 7 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: PAYMENT_CARD_DOWNLOADS,
      checklist: [
        'I read the made-up example and filled in the blank card by hand, from my employer\'s payment procedure',
        'No account numbers, card numbers or client details went on the card or into any AI tool',
        'I checked the card against our payment procedure and AI policy, and took out anything looser',
        'I walked through a made-up case with the card and fixed the gaps',
        'I shared the card, wrote who owns it, and set a date to look at it again',
      ],
    },
  ],
};

export default paymentsAccountsAndFraud;
