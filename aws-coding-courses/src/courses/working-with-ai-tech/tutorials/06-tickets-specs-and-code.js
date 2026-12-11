// Tutorial 6 of Working with AI: Tech Edition: AI with tickets, specs and code you don't write.
// The edition's own sector tutorial (no core counterpart), right before the core's show-it piece
// (06-make-the-case.js, renumbered to 7). For people who work near code without writing it for a
// living: what never goes into an AI tool (API keys, passwords, tokens, customer data in logs and
// screenshots: mask it, approved tool only); AI summaries of tickets and incident threads checked
// against the ticket's own timeline and logs (who, what, when, which customers); specs, user
// stories and release notes with no invented features, dates or promises, every line checked
// against the merged work or the product owner; AI-written code, SQL queries, formulas and scripts
// read before they are passed on, run only where the team allows, never in production on your own,
// and taken to an engineer; and support replies that explain without promising a fix date
// engineering hasn't given, with status pages and incident updates left to the people who own them.
// Practice: a quiz, check an AI-drafted incident summary (a wrong start time, tickets counted as
// customers, an invented root cause, a promised fix date), an answer step on a made-up ticket
// export (unique customers against tickets, hours from the first report to the fix), a support
// reply rewritten without the promised date, a work ticket ("the AI wrote a SQL query to
// bulk-update customer plans: run it on the live database before the demo"), and flashcards.
// Build it: in the employer-approved tool, draft release notes from a made-up ticket thread (a
// download), then check every line against the made-up list of merged changes (a second download).
//
// Outside facts: none. The text states nothing that needs a source: the situations are made up and
// labelled, the habits need no citation, and what may go into a tool, and who may change a live
// system, is always said as "your employer's rules, your security team and your engineers", never
// as a rule of a real law, standard or certification. Nothing here is legal or security advice. No
// ticketing, chat, code-hosting or AI product is named. If you add a fact from an outside page,
// read it on the day and cite it in the step's sources.
//
// Every company, person, product and figure in the examples is made up and labelled so. The AI
// answers were written in advance for this lesson; no live AI runs on the site. Every figure the
// text quotes is computed below (FACTS).

const MADE_UP = '*The companies, people, products and figures in this example are made up for practice.*';

const num = (n) => n.toLocaleString('en-US');
const HOUR = 3600000;
const hoursBetween = (a, b) => (b - a) / HOUR;
const minutesBetween = (a, b) => (b - a) / 60000;
// A time of day on a made-up December 2026 date, in one time zone for the whole example
const at = (day, hh, mm) => Date.UTC(2026, 11, day, hh, mm);
const clock = (t) => new Date(t).toISOString().slice(11, 16);
const dayClock = (t) => `Dec ${new Date(t).getUTCDate()}, ${clock(t)}`;
const hm = (minutes) => `${Math.floor(minutes / 60)} hours ${minutes % 60} minutes`;

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// ---------- the check-the-AI step: Hollinvale Software's invoice-email incident ----------
const INCIDENT_ORG = 'Hollinvale Software';
const SUPPORT_LEAD = 'Briony';
const TIMELINE = {
  settingChanged: at(2, 8, 47),
  firstAlert: at(2, 8, 52),
  firstTicket: at(2, 9, 4),
  declared: at(2, 9, 10),
  fixed: at(2, 11, 37),
  resendConfirmed: at(2, 11, 55),
};
const INCIDENT_TICKETS = 214;
const INCIDENT_CUSTOMERS = 131;

// ---------- the answer step: Kestermoor Medical Supply's customer support desk ----------
const DESK_ORG = 'Kestermoor Medical Supply';
const ANALYST = 'Haruki';
// [ticket, customer account, opened]
const EXPORT = [
  ['SD-2201', '4410', at(7, 15, 30)],
  ['SD-2203', '4410', at(7, 16, 5)],
  ['SD-2207', '5832', at(7, 17, 20)],
  ['SD-2214', '6127', at(8, 8, 0)],
  ['SD-2215', '4410', at(8, 8, 15)],
  ['SD-2218', '5832', at(8, 8, 40)],
  ['SD-2219', '7795', at(8, 9, 5)],
  ['SD-2222', '6127', at(8, 9, 30)],
  ['SD-2226', '8063', at(8, 10, 15)],
];
const DESK_FIXED = at(8, 11, 0);
const firstOpened = Math.min(...EXPORT.map((r) => r[2]));
// The AI's summary counted from the first ticket of December 8, and counted tickets as customers
const aiFrom = Math.min(...EXPORT.filter((r) => new Date(r[2]).getUTCDate() === 8).map((r) => r[2]));

// ---------- the support reply: Brackwell Software's booking app ----------
const REPLY_ORG = 'Brackwell Software';
const CUSTOMER = 'Esperanza';

// ---------- the work ticket: Tindlecroft Apps' demo ----------
const TICKET_ORG = 'Tindlecroft Apps';
const PM = 'Yevgenia';
const ENGINEER = 'Cormac';
const TICKET = { pilot: 40, trialAccounts: 1286 };

// ---------- the Build it thread: Quorrel Systems' release 4.2 ----------
const RELEASE_ORG = 'Quorrel Systems';
const WRITER = 'Dervla';
const PRODUCT_OWNER = 'Jessamy';
const VERSION = '4.2';
// [change id, what it does] : the merged changes, the only source for the release notes
const MERGED = [
  ['QF-311', 'Photo uploads try again on their own when the connection drops.'],
  ['QF-318', 'The date picker can start the week on Monday or Sunday, following the phone\'s setting.'],
  ['QF-322', 'Fixed: exported PDF reports no longer cut off the last row of a table.'],
  ['QF-327', 'New setting: hide finished inspections from the home list.'],
];
// Discussed in the thread, but not merged
const NOT_MERGED = [
  ['QF-325', 'Sign-in loop on some tablets: fix still being tested, not in this release.'],
  ['Offline mode', 'Talked about for next quarter; no work merged.'],
];

// Every figure the lesson quotes
export const FACTS = {
  incident: {
    settingChanged: clock(TIMELINE.settingChanged),
    firstAlert: clock(TIMELINE.firstAlert),
    firstTicket: clock(TIMELINE.firstTicket),
    declared: clock(TIMELINE.declared),
    fixed: clock(TIMELINE.fixed),
    resendConfirmed: clock(TIMELINE.resendConfirmed),
    tickets: INCIDENT_TICKETS,
    customers: INCIDENT_CUSTOMERS,
    minutesToFix: minutesBetween(TIMELINE.firstAlert, TIMELINE.fixed), // 165
    aiMinutes: minutesBetween(TIMELINE.declared, TIMELINE.fixed), // 147
  },
  desk: {
    tickets: EXPORT.length,
    customers: new Set(EXPORT.map((r) => r[1])).size,
    repeatTickets: EXPORT.length - new Set(EXPORT.map((r) => r[1])).size,
    firstReport: dayClock(firstOpened),
    fixed: dayClock(DESK_FIXED),
    hoursToFix: hoursBetween(firstOpened, DESK_FIXED), // 19.5
    aiFrom: dayClock(aiFrom),
    aiHours: hoursBetween(aiFrom, DESK_FIXED), // 3
    hoursLeftOut: hoursBetween(firstOpened, aiFrom), // 16.5
  },
  ticket: { ...TICKET },
  release: { version: VERSION, merged: MERGED.length, notMerged: NOT_MERGED.length },
  // The quiz's made-up ticket count
  quiz: { tickets: 48, customers: 30 },
};
const I = FACTS.incident;
const D = FACTS.desk;
const T = FACTS.ticket;
const R = FACTS.release;
const Q = FACTS.quiz;

const TIMELINE_TABLE = mdTable(
  ['Time (Dec 2)', 'What happened', 'Who logged it'],
  [
    [I.settingChanged, 'An email setting is changed in a routine update', 'Engineering'],
    [I.firstAlert, '**First alert:** monitoring sees invoice emails failing', 'Monitoring'],
    [I.firstTicket, 'First customer ticket about invoices not arriving', 'Support'],
    [I.declared, 'Incident declared; support opens a shared ticket', 'Incident lead'],
    [I.fixed, 'Engineering switches the setting back; invoices send again', 'Engineering'],
    [I.resendConfirmed, 'Support confirms failed invoices can be resent from the Outbox page', 'Support'],
  ],
);

const EXPORT_TABLE = mdTable(['Ticket', 'Customer account', 'Opened'], EXPORT.map(([id, acct, t]) => [id, acct, dayClock(t)]));

// The AI-drafted incident summary, written in advance for this lesson
const SUMMARY_DRAFT = [
  { text: 'On December 2, invoices emailed from the app failed to send.' },
  { text: `The outage began at ${I.declared} and lasted ${hm(I.aiMinutes)}.`, wrong: true, reason: 0, explain: `${I.declared} is when the incident was declared. The first sign of failing invoices in the timeline is the alert at ${I.firstAlert}, so the outage lasted at least ${hm(I.minutesToFix)}, not ${hm(I.aiMinutes)}. (The setting changed at ${I.settingChanged}; whether invoices failed in those first minutes is for the incident review to confirm.) A summary that starts the clock late makes the outage look shorter than it was.` },
  { text: `${I.tickets} customers were affected.`, wrong: true, reason: 1, explain: `The ticket report shows ${I.tickets} tickets from ${I.customers} customers. Some customers wrote in more than once. Counting tickets as customers makes the outage look bigger, and it is the figure a manager will repeat.` },
  { text: 'It was caused by a surge of start-of-month invoices that overloaded the email server.', wrong: true, reason: 2, explain: 'Nothing in the timeline mentions a surge. Engineering\'s note says switching the setting back stopped the failures, and why the setting broke sending is still being reviewed. The tool wrote a cause that sounds likely.' },
  { text: `Invoices sent again from ${I.fixed}, after engineering switched back an email setting changed that morning.` },
  { text: 'Customers can resend any failed invoice from the Outbox page.' },
  { text: 'A permanent fix will ship by Friday, December 4.', wrong: true, reason: 3, explain: 'Engineering gave no date for a permanent fix: the incident review is on Monday. A date in a summary turns into a promise the moment someone forwards it to a customer.' },
];

// The AI-drafted support reply, written in advance for this lesson
const REPLY_DRAFT = `Hi ${CUSTOMER}, good news: our engineers have found the problem and it will be fixed by Friday, guaranteed. It was caused by Tuesday's update, which we are rolling back tonight. Sorry for the trouble!`;

const THREAD = `TICKET THREAD: ${RELEASE_ORG.toUpperCase()}, RELEASE ${VERSION} NOTES
(Made up for practice. Working with AI: Tech Edition, Tutorial 6.
Every company, person, product, ticket and date here is invented.)

Product: Quorrel Field Notes, an app inspectors use on phones and tablets
Asked by: ${PRODUCT_OWNER}, product owner (the person who decides what goes
in a release and when it ships)
Writer: ${WRITER}, technical writer

${PRODUCT_OWNER}: Can we get customer-facing release notes for ${VERSION}? Plain
  words, one line per change, for inspectors, not engineers.
Engineer A: The photo retry is merged (QF-311). Week start setting too
  (QF-318).
Engineer B: PDF export fix merged, QF-322. That was the last-row bug.
Engineer A: Hide-finished-inspections setting merged, QF-327.
Support: Customers keep asking about the sign-in loop on tablets. Is QF-325
  in this one? Here is a log line from a customer's tablet:
  "auth error 401, user=[removed], key=[API key removed]"
  (masked before posting: the customer's name and a key were in it)
Engineer B: QF-325 is still in testing. Not in ${VERSION}.
Sales engineer: A prospect asked about offline mode. Can we say it's coming
  in ${VERSION}?
${PRODUCT_OWNER}: No. Offline mode is an idea for next quarter. Nothing is built.
Engineer A: Release is aiming for the 15th, but not confirmed yet.
${PRODUCT_OWNER}: I'll confirm the date myself. Don't put a date in the notes
  until I do.

MERGED CHANGES FOR ${VERSION} (the only source for the release notes)
${MERGED.map(([id, what]) => `${id}  ${what}`).join('\n')}

DISCUSSED BUT NOT MERGED (must not appear as part of ${VERSION})
${NOT_MERGED.map(([id, what]) => `${id}  ${what}`).join('\n')}
`;

const CHECK = `RELEASE NOTES CHECK FOR AN AI DRAFT
(Working with AI: Tech Edition, Tutorial 6)

Go through the draft one line at a time. Every line must match a merged
change. If you can't find it in the merged list, it comes out, or you ask
the product owner.

Merged list used (release, date, who sent it): ______________________

| Line in the draft | Merged change (ID) | Says what it really does? | OK / Fix / Cut |
|-------------------|--------------------|---------------------------|----------------|
|                   |                    |                           |                |
|                   |                    |                           |                |
|                   |                    |                           |                |
|                   |                    |                           |                |
|                   |                    |                           |                |

Before it goes
[ ] Features: only merged changes. Nothing discussed, planned or "coming
    soon" unless the product owner says so.
[ ] Fixes: only bugs whose fix is merged. A fix still in testing is not
    in this release.
[ ] Dates: no release date, or the one the product owner confirmed.
[ ] Promises: no "faster", "fully", "always" or "never" the change doesn't
    show.
[ ] Secrets and customer data: no keys, passwords, tokens, names or log
    lines with customer details, in the draft or in what you pasted.
[ ] Tool: the approved tool only, with only what the task needed.
[ ] Review: the product owner reads the notes before customers see them.

AI drafts the words. The merged list supplies the facts. A person decides.
`;

const ticketsSpecsAndCode = {
  slug: 'tickets-specs-and-code',
  number: 6,
  title: 'AI with tickets, specs and code you don\'t write',
  situation: 'An incident thread has two hundred messages, a spec is due tomorrow, a customer wants a fix date, and an engineer pasted a query "the AI wrote" into the chat. Your AI tool can summarize, draft and explain all of it in minutes. Every fact in it still has to be right, no key or customer detail goes in, and nothing runs on a live system because a tool said so.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['keeping keys, passwords and customer data out of the tool', 'ticket and incident summaries checked against the timeline', 'specs and release notes with nothing invented', 'reading AI-written code, SQL and formulas before anyone runs them', 'support replies that promise no fix date', 'leaving status updates to the people who own them'],
  aws: [],
  overview: 'Use AI for the writing around software, ticket and incident summaries, specs, release notes and support replies, while keys, passwords and customer data stay out of the tool, every fact is checked against the ticket\'s timeline, the logs and the merged work, code and queries the AI writes are read and handed to an engineer instead of run on a live system, and no reply promises a fix date engineering hasn\'t given.',
  steps: [
    {
      id: 'what-never-goes-in',
      kind: 'read',
      title: 'What never goes into the tool: keys, passwords and customer data',
      minutes: 5,
      body: `People who work near code paste a lot: error messages, log lines, screenshots, ticket threads. Some of it should never reach an AI tool. A few terms first:
- **API key:** a long secret string that lets one program use another, such as your app calling a payment or email service. Whoever has the key can act as your company.
- **Token:** a secret that proves someone has already signed in. A copied token can work like a password until it runs out.
- **Log:** the record a system writes as it runs, line by line. Logs often hold email addresses, account numbers, addresses and sometimes keys.
- **Customer data:** anything about a customer or their users: names, emails, what they bought, what they wrote in a ticket.

**Never paste these into any AI tool:** passwords, API keys, tokens, private keys, and customer data you don't need for the task. They hide in places that look harmless:
- a **log line** copied to ask "what does this error mean?";
- a **screenshot** of a dashboard, an admin page or a ticket with the customer's name in the corner;
- a **config file** (the settings a program reads when it starts), which often holds keys;
- a whole **ticket thread**, with the customer's signature, phone number and attachments.

**Mask before you paste.** Masking means swapping the sensitive part for a placeholder: \`key=[API key removed]\`, \`user=[removed]\`, \`account=[account]\`. The tool can explain an error from the error itself. It almost never needs the name, the email or the key.

**Use only the approved tool,** signed in with your work account, never a personal one. Your employer's rules say which tool may see which kind of information; they come first.

**If a secret already went in,** say so at once, to your manager and your security team, so the key can be **rotated** (swapped for a new one, so the old one stops working). Don't hope nobody notices. A quick report is how the problem stays small, and nobody should be blamed for reporting it.

To keep your team's keys and customer data safe around AI tools, see [AI Security](https://ai-security.aws-study-flashcards-app.com).`,
    },
    {
      id: 'tickets-and-incidents',
      kind: 'read',
      title: 'Ticket and incident summaries: check them against the timeline',
      minutes: 6,
      body: `A few terms first:
- **Ticket:** one request or problem report in the system your team uses to track work, with its messages, dates and status.
- **Incident:** something that breaks or slows a service customers use, handled as an emergency until it works again.
- **Timeline:** the list of what happened when, kept during an incident: the first alert, the first customer report, each change, the fix.
- **Root cause:** the real reason something broke, found after the fix, often in an **incident review** (a meeting where the team works out what happened, without blame).

**What the AI tool is good at here:** turning a long thread into a short summary, keeping the same headings each time, rewriting it for a manager or for support.

**What it gets wrong.** Asked to summarize, a tool writes what summaries usually say, in a confident voice. Four slips come up again and again:
- **Times.** It takes the time someone *wrote about* the problem, such as when the incident was declared, as the time it *started*. The start is the first sign of the problem in the timeline, such as the first alert.
- **Counts.** It counts **tickets** as **customers**. One customer can open five tickets. "How many customers?" means unique customers.
- **Causes.** It fills a gap with a likely reason, such as "a traffic surge" or "a bad update". The root cause comes from the engineers, often days later. Until then: "the cause is being reviewed".
- **Promises.** It adds a fix date or "this won't happen again". Only engineering gives a date, and only the people who own it promise anything.

**Check every line against the source:** the ticket's own timeline, the logs, the ticket report and what the engineers wrote. Who, what, when, and which customers. Anything you can't find there comes out.

**Status pages and incident updates belong to their owners.** A **status page** is the public page that tells customers whether a service is working. During an incident, one person or team writes what goes there and in updates to customers. An AI summary can help you brief them; it never goes to customers or onto the status page on its own.

${MADE_UP}`,
    },
    {
      id: 'specs-and-release-notes',
      kind: 'read',
      title: 'Specs, user stories and release notes: nothing nobody built or agreed',
      minutes: 5,
      body: `A few terms first:
- **Spec** (specification): a document that says what a feature should do, for the people who build and test it.
- **User story:** a short request written from a user's side: *"As an inspector, I want to hide finished inspections, so my list stays short."*
- **Merged:** a change to the code that has been reviewed and joined to the main version of the product. If it isn't merged, it isn't in the release.
- **Release notes:** the list of what changed in a new version, written for the people who use it.
- **Product owner:** the person who decides what goes into the product and when it ships.

**What the AI tool is good at here:** a first draft of a spec from your notes, user stories in a consistent shape, release notes in plain words, a shorter version for customers.

**What it adds that nobody agreed to.** A tool fills gaps with what features of that kind usually have. In a spec, it may add a requirement nobody asked for. In release notes, it may:
- list a feature that was **discussed** in the thread but never built;
- call a bug **fixed** when the fix is still in testing;
- add a **release date** someone guessed at;
- add **promises** the change doesn't show: "faster", "fully offline", "works on every device".

Each of these goes to customers and salespeople, who repeat it. A feature in the notes that isn't in the product is a broken promise in writing.

**So check every line:**
1. Get the list of **merged changes** for the release, from the engineers or the product owner. That is the source.
2. Tick each line of the draft against it. A line with no merged change behind it comes out.
3. Dates and anything about what comes next go to the **product owner**, who confirms them or takes them out.
4. A tester or the product owner reads the notes before customers see them.

The same goes for a spec: every requirement in it should trace back to a person who asked for it.

${MADE_UP}`,
    },
    {
      id: 'code-you-dont-write',
      kind: 'read',
      title: 'Code, SQL and formulas the AI writes: read it, and don\'t run it on your own',
      minutes: 6,
      body: `AI tools write code for anyone who asks. You may be handed some, or ask for some yourself. A few terms first:
- **Code:** instructions a computer follows. A **script** is a short program that does one job, such as renaming files or updating records.
- **SQL:** the language for asking a database questions and changing what is in it. A **query** is one SQL statement. \`SELECT\` only reads. \`UPDATE\` and \`DELETE\` change or remove data.
- **Formula:** a calculation in a spreadsheet cell.
- **Production:** the live system customers use. A **test environment** is a copy where mistakes hurt nobody.

**Why read it at all, if you don't write code?** Because AI-written code often runs without an error and still does the wrong thing. A query can change every account instead of forty. A formula can divide by the wrong total. A script can delete files it was meant to copy. Nothing on the screen says so.

**What you can check without being an engineer:**
- **What should it do?** Write that down in one sentence first.
- **What does it touch?** Which table, which file, which rows. In SQL, the \`WHERE\` line says which rows. No \`WHERE\` on an \`UPDATE\` means every row.
- **Does it read or change?** Reading is far safer than changing.
- **Can it be undone?** Usually not, without a backup.

**Where it may run.** Your team decides where code may be tried: usually a test environment, never production. **Never run code, a query or a script on production on your own,** whatever the tool or a colleague says, and even if you have the access. Having access is not the same as being allowed. Take it to an engineer with what it should do, what you saw and where it came from. They review it, test it on a copy, and run it the way your team runs changes.

**Never let the tool run it for you** on a live system, and never pass on code you haven't read as if you checked it.

To read code and queries well enough to ask the right questions, see [Python for AWS](https://python.aws-study-flashcards-app.com) or [JavaScript for AWS](https://js.aws-study-flashcards-app.com). For queries, formulas and totals, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
    },
    {
      id: 'support-replies',
      kind: 'read',
      title: 'Support replies: say what is known, and promise no fix date',
      minutes: 5,
      body: `Customer support and customer success write many replies about problems. An AI tool can help:
- turning an engineer's note into plain words;
- making a reply shorter, calmer or kinder;
- drafting a first version from the facts you give it.

**What AI drafts add.** Helpful-sounding replies often contain the sentences you must not send:
- **A fix date** engineering hasn't given: "It will be fixed by Friday."
- **A guarantee:** "This won't happen again."
- **A cause** nobody confirmed: "It was caused by our latest update."
- **A plan** nobody agreed: "We are rolling it back tonight."

A customer plans around every one of them. When the date slips, the reply is the broken promise, with your name on it.

**What a good reply says instead:**
- **Thanks or an apology** for the trouble.
- **What is known:** the team has confirmed the problem, in plain words.
- **What is not known yet:** there is no fix date yet, said plainly.
- **What they can do now:** a workaround, if engineering gave one.
- **What happens next:** when the next update comes, and **where**: this ticket, the status page, or the channel your team uses.

**Keep the prompt clean.** You rarely need the customer's name, account or data to draft a reply. Give the tool the question and the engineer's note, in the approved tool, then add what is needed in your own system.

**Know who owns what.** Engineering gives dates. The incident lead, or whoever owns the status page, writes public updates. Your manager decides on anything unusual, such as a refund. When you're not sure whether a sentence promises something, ask before it goes.

${MADE_UP}`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'A colleague wants to ask the AI tool what an error means. The log line they copied holds a customer\'s email and an API key. What do you do first?',
          options: [
            'Paste it as it is: the tool needs the whole line',
            'Use a personal AI tool, so the work tool stays clean',
            'Mask the email and the key, keep only the error, and use the approved tool',
            'Paste it and ask the tool to ignore the key',
          ],
          answer: 2,
          explain: 'The tool can explain the error from the error itself. A key or an email in a prompt has left your control, whatever you ask the tool to do with it.',
        },
        {
          q: 'An AI summary of an incident says it began at 10:15, when the incident was declared. The timeline\'s first alert is at 09:58. What goes in the summary?',
          options: [
            '09:58, the first alert in the timeline',
            '10:15, because that is when the team started work',
            'Both, so readers can choose',
            'No time at all',
          ],
          answer: 0,
          explain: 'The start is the first sign of the problem in the timeline. Declaring the incident came later, and starting the clock there makes the outage look shorter.',
        },
        {
          q: `A ticket report shows ${Q.tickets} tickets from ${Q.customers} customers about one problem. How many customers were affected?`,
          options: [`${Q.tickets}`, `${Q.customers}`, `${Q.tickets + Q.customers}`, `${Q.tickets - Q.customers}`],
          answer: 1,
          explain: `${Q.customers}. Some customers opened more than one ticket. Customers affected means unique customers, not tickets.`,
        },
        {
          q: 'AI-drafted release notes list a feature the team discussed in planning. It isn\'t in the list of merged changes. What do you do?',
          options: [
            'Keep it: it is coming soon anyway',
            'Keep it, with "coming soon" added',
            'Ask the AI tool whether it was merged',
            'Take it out, and ask the product owner if it should be mentioned at all',
          ],
          answer: 3,
          explain: 'If it isn\'t merged, it isn\'t in the release. Anything about what comes next is the product owner\'s to say.',
        },
        {
          q: 'An AI tool wrote a SQL query that updates customer records. You have access to the live database. What happens next?',
          options: [
            'An engineer reviews it, tests it on a copy, and runs it the way your team runs changes',
            'You run it, since you have access',
            'You run it on the live database, then check the results',
            'You ask the AI tool to run it through its database connection',
          ],
          answer: 0,
          explain: 'Having access is not the same as being allowed. Changes to production go through the people and the steps your team set for them, never through you or a tool alone.',
        },
        {
          q: 'A customer asks when a bug will be fixed. Engineering has confirmed it but given no date. What does the reply say?',
          options: [
            '"It will be fixed by the end of the week."',
            '"It will be fixed as soon as possible, guaranteed."',
            'That the team confirmed it, there is no fix date yet, the workaround, and when and where the next update comes',
            'Nothing until engineering gives a date',
          ],
          answer: 2,
          explain: 'Say what is known and what is not, give them something to do now, and tell them when they will hear more. No date nobody gave.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: an incident summary for the support team',
      minutes: 9,
      body: `**What you know:** ${SUPPORT_LEAD} leads customer support at ${INCIDENT_ORG}, a made-up company that makes an invoicing app for small businesses. On December 2, invoices emailed from the app stopped arriving. This is the incident's timeline:

${TIMELINE_TABLE}

- **Ticket report at noon:** ${I.tickets} tickets from ${I.customers} customers.
- **Engineering's note:** switching the setting back stopped the failures. Why the setting broke sending is not known yet: the incident review is on Monday. No date for a permanent fix.
- **The team's AI rules:** the approved tool may summarize the timeline and the notes (no customer names in them), and a person checks every line before the summary goes to the support team.

${SUPPORT_LEAD} pasted the timeline and the notes into the approved tool and asked for a summary her team can use with customers.

${MADE_UP}`,
      task: 'Here is the summary the tool drafted, **written in advance for this lesson**. It reads like a good summary, and **four lines must not go out**. Mark them and choose why each one is wrong.',
      reasons: ['Gets a time wrong against the timeline', 'Counts tickets as customers', 'Gives a cause nobody confirmed', 'Promises a date nobody gave'],
      lines: SUMMARY_DRAFT,
      success: `Four slips in seven lines: a time, a count, a cause and a date, the four that come up again and again. The three lines that were right still needed checking to know they were right. The honest summary says failures were seen from the first alert at ${I.firstAlert} until ${I.fixed}, at least ${hm(I.minutesToFix)}, ${I.customers} customers opened ${I.tickets} tickets, the cause is being reviewed on Monday, and there is no date yet for a permanent fix.`,
    },
    {
      id: 'ticket-export',
      kind: 'answer',
      title: 'Work it out: customers, tickets and hours from a ticket export',
      minutes: 7,
      body: `${ANALYST} works on the customer support desk at ${DESK_ORG}, a made-up company that sells supplies to clinics and hospitals. Its ordering portal (the website customers order from) stopped loading for some customers. This is the export of every ticket about it. Each customer account is one clinic or hospital, all made up:

${EXPORT_TABLE}

- Engineering confirmed the fix on **${D.fixed}**.
- All times are in the same time zone.

An AI summary of the export, **written in advance for this lesson**, says: *"Nine customers reported that the ordering portal would not load. It was fixed ${D.aiHours} hours after the first report."*

${MADE_UP}`,
      questions: [
        {
          q: 'How many **different customers** reported the problem?',
          answer: D.customers,
          unit: 'customers',
          hint: 'Count each customer account once, however many tickets it opened.',
          explain: `${D.customers}: accounts ${[...new Set(EXPORT.map((r) => r[1]))].join(', ')}. The AI counted ${D.tickets} tickets as ${D.tickets} customers.`,
        },
        {
          q: 'How many tickets came from a customer who had **already** opened one?',
          answer: D.repeatTickets,
          unit: 'tickets',
          explain: `${D.repeatTickets}: ${D.tickets} tickets − ${D.customers} customers. Repeat tickets are a sign customers were waiting for news, worth knowing for the next update.`,
        },
        {
          q: 'How many **hours** passed from the first report to the fix?',
          answer: D.hoursToFix,
          unit: 'hours',
          hint: `The first ticket was opened on ${D.firstReport}.`,
          explain: `${D.hoursToFix} hours: from ${D.firstReport} to ${D.fixed}.`,
        },
        {
          q: 'The AI counted from the first ticket on December 8. How many hours did it leave out?',
          answer: D.hoursLeftOut,
          unit: 'hours',
          explain: `${D.hoursLeftOut} hours: from ${D.firstReport} to ${D.aiFrom}. The AI's "${D.aiHours} hours" skipped the evening before, so the problem looked fixed within the morning. The customers who reported it first waited ${D.hoursToFix} hours.`,
        },
      ],
    },
    {
      id: 'support-reply',
      kind: 'rewrite',
      title: 'Write it: a support reply with no promised fix date',
      minutes: 8,
      body: `${CUSTOMER} runs a small fitness studio (made up) that uses the booking app from ${REPLY_ORG}, a made-up software company. She wrote in: *"Since Tuesday, class bookings aren't showing in my calendar. When will this be fixed? We have a big weekend of classes. Can you promise it's working by Friday?"*

Engineering's note in the ticket (made up):
- The problem is **confirmed** and reproduced: bookings made since Tuesday don't reach customers' calendars.
- Engineers are working on it. **There is no fix date yet.**
- **Workaround:** download the calendar file from Settings, then Calendar, and import it into your calendar.
- **Next update:** in this ticket by Thursday at 5 p.m. The **status page** is updated by the incident team.

A colleague asked the approved tool for a reply, giving it only the question and the note. Here is the draft, **written in advance for this lesson**:

> ${REPLY_DRAFT}

${MADE_UP}`,
      target: 'en',
      source: REPLY_DRAFT,
      task: `Rewrite the reply so it can go to ${CUSTOMER}. It should:
- **thank** her or **apologize** for the trouble;
- say the team has **confirmed** the problem;
- say plainly that there is **no fix date** yet;
- give the **workaround**: download the calendar file and import it;
- say the next update comes by **Thursday**, and **where**: this ticket or the status page;
- promise no date, guarantee nothing, and give no cause or plan engineering hasn't confirmed. Don't repeat her Friday or her weekend as a deadline either, even to say you can't promise it: a customer remembers the date, not the "can't".`,
      minWords: 40,
      mustUse: [
        { any: ['thank*', 'sorry', 'apolog*'], label: 'thanks or an apology' },
        { any: ['confirm*', 'reproduc*'], label: 'that the team confirmed the problem' },
        { any: ['no fix date', 'no date', 'no firm date', 'no estimate', 'not have a date', 'not have a fix date', "don't have a date", "don't have a fix date", 'yet have a date', 'yet have a fix date', "isn't a fix date", "isn't a date", 'not yet have a date', 'cannot give a date', "can't give a date", 'cannot give you a date', "can't give you a date", 'not have a timeline', "don't have a timeline", 'no timeline', 'not have an estimate', "don't have an estimate", "don't know when", 'do not know when', "don't know yet when", 'do not know yet when', "don't yet know when", 'do not yet know when', "can't say when", 'cannot say when', "can't say yet when", 'cannot say yet when', "can't tell you when", 'cannot tell you when', 'not able to give'], label: 'that there is no fix date yet' },
        { any: ['download*', 'import*', 'workaround*'], label: 'the workaround' },
        { any: ['thursday'], label: 'the next update by Thursday' },
        { any: ['this ticket', 'this thread', 'this email', 'this conversation', 'status page'], label: 'where the next update appears' },
      ],
      avoid: [
        // Only phrases that state a date or a promise: an honest reply says "we don't know yet when it
        // will be fixed", and the check can't tell a "don't" from a "do"
        { any: ['by friday', 'on friday', 'before friday', 'friday at the latest', 'fixed before', 'working before', 'working again before', 'resolved before', 'ready before', 'fixed in time', 'working in time', 'ready in time', 'resolved in time', 'fixed by the weekend', 'working by the weekend', 'fixed this week', 'fixed by tomorrow', 'fixed tomorrow'], why: 'That is a fix date engineering hasn\'t given, or her Friday repeated: she will remember the date, not the "can\'t". Say there is no date yet, and when she will hear more.' },
        { any: ['we guarantee', 'i guarantee', 'guaranteed', "won't happen again", 'will not happen again', 'never happen again'], why: 'A promise nobody can keep for certain. Say what is known and what happens next.' },
        { any: ['found the cause', 'found the problem', 'caused by', 'was the cause', 'because of the update', "tuesday's update", 'roll back', 'rolling back', 'rollback', 'rolled back'], why: 'A cause or a plan engineering hasn\'t confirmed. The note says the problem is confirmed, not why it happened or how it will be fixed.' },
      ],
      model: `Thank you for telling us, ${CUSTOMER}, and I'm sorry about the trouble before a busy weekend. Our engineering team has confirmed the problem: since Tuesday, class bookings are not reaching your calendar. They are working on it now, but we don't have a fix date yet. Until then, you can download the calendar file from Settings, then Calendar, and import it into your calendar to see every booking. We will post the next update in this ticket by Thursday at 5 p.m., and the status page shows the latest news from our incident team.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "Run the AI\'s query on the live database before the demo"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer, a database or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** ${PM}, product manager at ${TICKET_ORG} (a made-up company that makes a team-planning app; a **product manager** decides what the product does next)\n\n"The demo for the big prospect is at 3. The ${T.pilot} accounts in the demo pilot should be on the Team plan, and they're still on the trial. I had the AI write the query. You have database access from support, so just run it on the live database before the demo."`,
      start: 'ask',
      nodes: {
        ask: {
          text: `The query in ${PM}'s message is \`UPDATE accounts SET plan = 'team' WHERE on_trial = true;\` The team's rules say: *"Changes to production go through engineering: reviewed, tested on a copy, run by an engineer. AI tools may draft code, never run it."* What do you do first?`,
          choices: [
            { label: 'Run it on the live database, as asked: the demo is close', explain: 'An UPDATE changes live data, usually with no undo. You haven\'t read what it changes yet, and the rules say production changes go through engineering.' },
            { label: 'Paste the accounts table into the AI tool and ask it whether the query is safe', explain: 'That puts customer data into a tool, and asks the tool to check its own work. Neither makes the query safe.' },
            { label: `Read the query line by line, and compare it with what ${PM} asked for`, to: 'read', explain: 'Start with what it should do, then what it does.' },
          ],
        },
        read: {
          text: `${PM} asked for the ${T.pilot} accounts in the demo pilot. The query's \`WHERE\` line, the part that picks the rows, says \`on_trial = true\`. Which rows would it change?`,
          choices: [
            { label: `Only the ${T.pilot} pilot accounts`, explain: 'Nothing in the query mentions the pilot. It picks rows by one thing: whether the account is on a trial.' },
            { label: `Every account still on a trial, not only the ${T.pilot} in the pilot`, to: 'who', explain: 'That is what the WHERE line says. The AI wrote a query that runs without an error and does the wrong thing.' },
          ],
        },
        who: {
          text: 'The query picks the wrong rows. Who should change the accounts on the live database?',
          choices: [
            { label: 'You: fix the WHERE line yourself and run it, since support has access', explain: 'Having access is not the same as being allowed. Even a corrected query on production goes through review and a test on a copy.' },
            { label: 'Ask the AI tool to connect to the database and make the change itself', explain: 'An AI tool never changes production. The rules say it may draft code, and that is all.' },
            { label: `Take it to ${ENGINEER}, the engineer on duty: what it should do, the list of ${T.pilot} pilot accounts, the query, and what you saw in the WHERE line`, to: 'engineer', explain: 'The engineer reviews it, tests it on a copy and runs it the way the team runs changes.' },
          ],
        },
        engineer: {
          text: `${ENGINEER} tests the query on a copy of the database. As written, it would have changed **${num(T.trialAccounts)} accounts**, every trial customer, not ${T.pilot}. He writes a reviewed version that uses the pilot list, and can run it at 4, after his own check. The demo is at 3. What now?`,
          choices: [
            { label: `Run ${ENGINEER}'s reviewed query on the live database yourself now, so it is done before 3`, to: 'too-soon' },
            { label: `Ask ${ENGINEER} to skip his check just this once`, explain: 'The check is what caught the mistake. A demo is not a reason to change live data without it.' },
            { label: `Tell ${PM} what the query would have done, ${ENGINEER}'s plan for 4, and ask whether the demo can use a demo account already on the Team plan`, to: 'done', explain: 'She owns the demo; she needs the facts and a way through it.' },
          ],
        },
        'too-soon': {
          text: `${ENGINEER} wrote the query, but running it on production is his job, after his check, the way the team runs changes. Running it yourself skips the step that already caught one mistake today, and nobody else would know it had run. Start the ticket again and leave the change to the engineer.`,
          end: 'retry',
        },
        done: {
          text: `${PM} runs the demo at 3 from a demo account already on the Team plan; the prospect never sees the difference. ${ENGINEER} runs the reviewed query at 4 and checks that exactly ${T.pilot} accounts changed. **What made it work:** the AI saved time writing a first draft, a person read it and compared it with the request, an engineer tested and ran the change, and ${num(T.trialAccounts - T.pilot)} customers were never moved to a plan they didn't choose.`,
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
        { id: 'wte6-api-key', front: 'API key', back: 'A secret string that lets one program use another. Whoever has it can act as your company. Never paste one into an AI tool; if one went in, report it so it can be rotated.', tags: ['secrets'], difficulty: 'easy' },
        { id: 'wte6-mask', front: 'Masking', back: 'Swapping the sensitive part of a log line, screenshot or ticket for a placeholder, such as [API key removed] or [removed], before you paste it.', tags: ['secrets'], difficulty: 'easy' },
        { id: 'wte6-rotate', front: 'Rotating a key', back: 'Swapping a secret for a new one, so the old one stops working. What the security team does when a key may have leaked.', tags: ['secrets'], difficulty: 'medium' },
        { id: 'wte6-incident', front: 'Incident', back: 'Something that breaks or slows a service customers use, handled as an emergency until it works again.', tags: ['incidents'], difficulty: 'easy' },
        { id: 'wte6-timeline', front: 'Timeline', back: 'What happened when during an incident. The start is the first sign of the problem in it, not when someone declared the incident.', tags: ['incidents'], difficulty: 'medium' },
        { id: 'wte6-customers', front: 'Customers affected', back: 'Unique customers, not tickets. One customer can open several tickets.', tags: ['incidents'], difficulty: 'easy' },
        { id: 'wte6-root-cause', front: 'Root cause', back: 'The real reason something broke, found by the engineers, often in an incident review after the fix. Until then: "being reviewed", never a cause the AI suggested.', tags: ['incidents'], difficulty: 'medium' },
        { id: 'wte6-release-notes', front: 'Release notes', back: 'What changed in a new version, for the people who use it. Every line traces to a merged change; dates and plans come from the product owner.', tags: ['specs'], difficulty: 'easy' },
        { id: 'wte6-merged', front: 'Merged', back: 'A reviewed code change joined to the main version of the product. Not merged means not in the release.', tags: ['specs'], difficulty: 'easy' },
        { id: 'wte6-sql', front: 'SQL query', back: 'One statement to a database. SELECT only reads; UPDATE and DELETE change data. The WHERE line says which rows; no WHERE on an UPDATE means every row.', tags: ['code'], difficulty: 'medium' },
        { id: 'wte6-production', front: 'Production', back: 'The live system customers use. AI-written code is reviewed and tested on a copy first, and run there only by the people your team allows. Never by an AI tool.', tags: ['code'], difficulty: 'medium' },
        { id: 'wte6-reply', front: 'A customer asks for a fix date', back: 'Say the problem is confirmed, there is no date yet, the workaround if there is one, and when and where the next update comes. No date engineering didn\'t give.', tags: ['support'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: draft release notes, then check every line against the merged changes',
      minutes: 30,
      body: `Do this in **the AI tool your employer approved**, signed in with your work account. The ticket thread below is **made up**, so it is safe to paste; never paste real threads, logs, customer data or unreleased plans unless your rules allow that tool for them.

1. **Download the ticket thread** for ${RELEASE_ORG}'s release ${R.version} and the release notes check. Read the thread first. Note which changes are merged, which were only discussed, what is still in testing, what was masked, and what the product owner said about dates.
2. **Ask the tool for customer-facing release notes**, with the six parts from Tutorial 3: the task, the context (paste the thread), the audience (inspectors, not engineers), an example of one line in the tone you want, the format (one short line per change), and the limits (*"Use only the merged changes. No dates, no features that are not merged, no promises the change doesn't show."*).
3. **Fill in the check**, one line at a time. For each line of the draft, find its merged change by ID, and check it says what the change really does.
4. **Look hard at four places:** the sign-in loop (did a fix still in testing appear?), offline mode (did a feature nobody built appear?), the release date (did a guessed date appear?), and words like "faster" or "fully" (did the tool add promises?). The thread lists ${R.merged} merged changes and ${R.notMerged} things that must not appear.
5. **Fix what is wrong**, yourself or with a follow-up request, and check the new draft again.
6. **Check what you pasted:** no key, password, token or customer detail. The thread was masked before you got it; real ones often aren't.
7. **Write down who would review** release notes like these in real life before customers see them, and who confirms the date.

Keep the draft, your check and the final notes. They are evidence for the one-page use case you write in Tutorial 7: how long the notes took, and what the check caught.

**Learn what the AI just did.** The tool turned a thread about code changes into plain words, and you checked it against the merged list. To read the code and queries behind changes like these, see [Python for AWS](https://python.aws-study-flashcards-app.com) or [JavaScript for AWS](https://js.aws-study-flashcards-app.com), and to count customers, tickets and hours from an export yourself, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: [
        { filename: 'made-up-ticket-thread.txt', label: 'made-up-ticket-thread.txt', content: () => THREAD },
        { filename: 'release-notes-check.txt', label: 'release-notes-check.txt', content: () => CHECK },
      ],
      checklist: [
        'I used the approved tool, signed in with my work account, on the made-up ticket thread only',
        'I asked for the release notes with the task, context, audience, example, format and limits',
        'I checked every line of the draft against a merged change by its ID',
        'I kept out the fix still in testing, the feature nobody built, the guessed date and any added promise',
        'I checked that nothing I pasted held a key, a password or a customer detail, and wrote down who would review the notes',
      ],
    },
  ],
};

export default ticketsSpecsAndCode;
