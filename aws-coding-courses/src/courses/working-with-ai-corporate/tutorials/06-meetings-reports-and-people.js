// Tutorial 6 of Working with AI: Corporate Edition: AI for meetings, reports and decisions about
// people. The edition's own sector tutorial (no core counterpart), right before the core's show-it
// piece (06-make-the-case.js, renumbered to 7). The company writing office staff do most with AI:
// meeting notes and action items drafted from a transcript (ask before recording, follow the
// company's rules on recording, check who said what and who owns each action, never assign work
// nobody agreed to); status reports that go up the chain (no invented progress, dates or
// percentages, every figure tied to its source, what is late said plainly); decks and summaries
// for leaders (numbers checked, claims sourced inside the company); confidential company
// information only in the approved tool and only what the task needs; and decisions about people
// (hiring screens, performance reviews, promotions, layoffs), where AI may help draft or organize,
// a person decides and can explain the decision, and the company's HR and legal teams set the rules.
// Practice: a quiz, check an AI-drafted weekly status report (an invented percentage complete, an
// action given to someone who wasn't there, a date moved without saying so, a confidential figure
// copied in), an answer step on a made-up project tracker (the right base for "percent done", days
// late), a performance-review comment rewritten to be specific, fair and about the work, a work
// ticket ("the VP wants the meeting notes in 10 minutes: just send the AI summary to the whole
// team"), and flashcards. Build it: in the employer-approved tool, draft notes from a made-up
// meeting transcript (a download), then check every action against the transcript on an
// action-item check sheet (a second download).
//
// Outside facts: none. The hosts the core cites could not be reached from the session that wrote
// this tutorial (2026-12-11), so the text states nothing that needs a source: the company
// situations are made up and labelled, the habits need no citation, and who may record a meeting
// or use AI in a decision about a person is always said as "your employer's rules, your HR and
// legal teams", never as a rule of any real law or regulator. No statistics (adoption, productivity
// or bias). Nothing here is legal, employment-law, HR-compliance or financial advice. If you add a
// fact from an outside page, read it on the day and cite it in the step's sources.
//
// Every company, person, figure and date in the examples is made up and labelled so. The AI
// answers were written in advance for this lesson; no live AI runs on the site. Every figure the
// text quotes is computed below (FACTS).

const MADE_UP = '*The companies, people and figures in this example are made up for practice.*';

const num = (n) => n.toLocaleString('en-US');
const usd = (n) => `$${num(n)}`;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const pct = (part, whole) => Math.round((part / whole) * 1000) / 10;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => Date.parse(`${iso}T00:00:00Z`);
const daysBetween = (from, to) => Math.round((day(to) - day(from)) / 86400000);
const longDate = (iso) => { const d = new Date(day(iso)); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const shortDate = (iso) => { const d = new Date(day(iso)); return `${SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`; };

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// ---------- the check-the-AI step: Pellmarch Components' warehouse move ----------
const MOVE_ORG = 'Pellmarch Components';
const COORDINATOR = 'Aurelie';
const ABSENT = 'Tomasz';
// The move's tracker: [milestone, status]
const MOVE = [
  ['Sign off the new building layout', 'Done'],
  ['Install racking in the new building', 'Done'],
  ['Set up the scanners and the stock system in the new building', 'Done'],
  ['Count the stock in the old store', 'Done'],
  ['Train forklift drivers on the new routes', 'In progress'],
  ['Label the new bins', 'Not started'],
  ['Move the stock over two weekends', 'Not started'],
  ['Go live in the new building', 'Not started'],
];
const MOVE_GO_LIVE_WAS = '2027-02-23';
const MOVE_GO_LIVE = '2027-03-09';
const MOVE_LEASE = 18400;

// ---------- the answer step: Strandvale Home Retail's onboarding rollout ----------
const ROLLOUT_ORG = 'Strandvale Home Retail';
const ROLLOUT_AS_OF = '2026-10-30';
// [milestone, owner, planned date, forecast or done date (null when dropped), status]
const TRACKER = [
  ['Agree the onboarding goals with store managers', 'Hana', '2026-09-04', '2026-09-04', 'Done'],
  ['Write the first-week checklist', 'Hana', '2026-09-15', '2026-09-18', 'Done'],
  ['Record a welcome video', 'Ruben', '2026-09-25', null, 'Dropped: the sponsor chose a live welcome instead'],
  ['Build the training schedule', 'Ruben', '2026-10-02', '2026-10-02', 'Done'],
  ['Translate the checklist into Spanish', 'Hana', '2026-10-09', null, 'Dropped: moved to next year\'s project'],
  ['Pilot at two stores', 'Ines', '2026-10-16', '2026-10-16', 'Done'],
  ['Collect feedback from the pilot', 'Ines', '2026-10-23', '2026-10-23', 'Done'],
  ['Update the checklist after the pilot', 'Hana', '2026-10-28', '2026-10-28', 'Done'],
  ['Train store managers', 'Ruben', '2026-11-06', '2026-11-13', 'In progress'],
  ['Set up the new-hire survey', 'Ines', '2026-11-06', '2026-11-06', 'In progress'],
  ['Train shift leads', 'Ruben', '2026-11-09', '2026-11-20', 'In progress'],
  ['Go live in all stores', 'Hana', '2026-11-16', '2026-12-07', 'Not started'],
];
const isDropped = (r) => r[4].startsWith('Dropped');
const isDone = (r) => r[4] === 'Done';
const isOpen = (r) => !isDropped(r) && !isDone(r);
const goLiveRow = TRACKER[TRACKER.length - 1];

// ---------- the rewrite step: Ostlake Business Services ----------
const REVIEW_ORG = 'Ostlake Business Services';
const MANAGER = 'Priya';
const EMPLOYEE = 'Mateo';
const REVIEW = { backlogFrom: 140, backlogTo: 35, trained: 2, refundErrors: 3, missedHandovers: 2 };

// ---------- the work ticket: Marlowfield Insurance ----------
const TICKET_ORG = 'Marlowfield Insurance';
const EA = 'Soraya';
const VP = 'Declan';
const NOT_THERE = 'Lukas';
const TICKET = { minutes: 10, attendees: 7, listSize: 60 };

// ---------- the Build it transcript: Brisemore Facilities Services ----------
const BUILD_ORG = 'Brisemore Facilities Services';
const BUILD = { attendees: 5, agreedActions: 3, quote: 4850, servicingWas: '2027-01-18', servicing: '2027-01-27' };

// Every figure the lesson quotes
export const FACTS = {
  move: {
    milestones: MOVE.length,
    done: MOVE.filter((m) => m[1] === 'Done').length,
    donePct: pct(MOVE.filter((m) => m[1] === 'Done').length, MOVE.length),
    aiPct: 85,
    goLiveWas: longDate(MOVE_GO_LIVE_WAS),
    goLive: longDate(MOVE_GO_LIVE),
    movedDays: daysBetween(MOVE_GO_LIVE_WAS, MOVE_GO_LIVE),
    lease: MOVE_LEASE,
  },
  tracker: {
    asOf: longDate(ROLLOUT_AS_OF),
    milestones: TRACKER.length,
    dropped: TRACKER.filter(isDropped).length,
    inScope: TRACKER.filter((r) => !isDropped(r)).length,
    done: TRACKER.filter(isDone).length,
    inProgress: TRACKER.filter((r) => r[4] === 'In progress').length,
    donePct: pct(TRACKER.filter(isDone).length, TRACKER.filter((r) => !isDropped(r)).length),
    wrongBasePct: pct(TRACKER.filter(isDone).length, TRACKER.length),
    aiCounted: TRACKER.filter((r) => isDone(r) || r[4] === 'In progress').length,
    aiPct: pct(TRACKER.filter((r) => isDone(r) || r[4] === 'In progress').length, TRACKER.length),
    goLivePlanned: longDate(goLiveRow[2]),
    goLiveForecast: longDate(goLiveRow[3]),
    goLiveLateDays: daysBetween(goLiveRow[2], goLiveRow[3]),
    openLate: TRACKER.filter((r) => isOpen(r) && day(r[3]) > day(r[2])).length,
  },
  review: { ...REVIEW },
  ticket: { ...TICKET },
  build: {
    ...BUILD,
    servicingWas: longDate(BUILD.servicingWas),
    servicing: longDate(BUILD.servicing),
    servicingMovedDays: daysBetween(BUILD.servicingWas, BUILD.servicing),
  },
};
const M = FACTS.move;
const R = FACTS.tracker;
const V = FACTS.review;
const T = FACTS.ticket;
const B = FACTS.build;

const MOVE_TABLE = mdTable(['Milestone', 'Status'], MOVE);
const TRACKER_TABLE = mdTable(
  ['Milestone', 'Owner', 'Planned', 'Forecast or done', 'Status'],
  TRACKER.map(([m, o, p, f, s]) => [m, o, shortDate(p), f ? shortDate(f) : '(none)', s]),
);

// The AI-drafted weekly status report, written in advance for this lesson
const STATUS_DRAFT = [
  { text: 'This week the racking went in and the scanners were set up in the new building. The old store stays open as usual.' },
  { text: `The move is ${M.aiPct}% complete.`, wrong: true, reason: 0, explain: `Nothing in the tracker says ${M.aiPct}%. It shows ${M.done} of ${M.milestones} milestones done, which is ${M.donePct}%, and the four left include the stock move itself. A percentage in a status report must come from the tracker, and it is often better to say "${M.done} of ${M.milestones} milestones done" than to give a percentage at all.` },
  { text: `${ABSENT} will book the forklift trainer by Friday.`, wrong: true, reason: 1, explain: `${ABSENT} was not at the meeting, and nobody agreed to this for him. The meeting notes say the trainer still needs booking, "owner to be agreed". The tool turned "someone needs to" into "${ABSENT} will". Ask ${ABSENT}, or the meeting's chair, before a name goes next to the action.` },
  { text: `Go-live in the new building: ${M.goLive}.`, wrong: true, reason: 2, explain: `Last week's report said ${M.goLiveWas}. The tracker now shows ${M.goLive}, ${M.movedDays} days later, because the bin labels arrive late. The date may be right, but a reader who doesn't remember last week's report would never know it moved. Say it plainly: moved from ${M.goLiveWas} to ${M.goLive}, and why.` },
  { text: `The new building's lease is ${usd(M.lease)} a month, well below the old one.`, wrong: true, reason: 3, explain: `The lease terms are confidential: only finance and the leadership team see them. They were in the tracker's notes ${COORDINATOR} pasted in, and the tool copied them into a report that goes to the whole operations department and the moving contractor. The status report doesn't need the figure at all.` },
  { text: 'Risk: two drivers\' forklift licenses run out in January. Bogdan is checking the renewal dates with the training team.' },
  { text: 'Next week: agree who books the forklift trainer, and start labeling the new bins once the labels arrive.' },
];

// The AI-drafted performance-review comment, written in advance for this lesson
const REVIEW_DRAFT = `${EMPLOYEE} is a natural people person, but he can get emotional under pressure. He lacks attention to detail and is not really a team player. Overall he has a negative attitude to change and should think about whether this role is right for him.`;

const TRANSCRIPT = `MEETING TRANSCRIPT: ${BUILD_ORG.toUpperCase()}
(Made up for practice. Working with AI: Corporate Edition, Tutorial 6.
Every company, person, figure and date here is invented.)

Meeting: weekly operations check-in, Monday, January 11, 2027, 9:00 to 9:30
Attendees (${B.attendees}): Wilhelmina (operations manager, chairing), Joaquin (scheduling),
Tendai (purchasing), Mirela (customer service), Arjun (health and safety)
Not present: Colette (site supervisor, on leave until January 25)
Transcript: at the start, Wilhelmina asked whether everyone agreed to the
meeting being transcribed, as the company's meeting rules ask. Everyone agreed.

[09:01] Wilhelmina: Three things today: the cleaning contract for the north
        office, the van schedule, and the winter salting schedule.
[09:03] Joaquin: The van schedule for February is drafted. I'll send it to
        everyone by Wednesday.
[09:04] Wilhelmina: Thanks, Joaquin. Wednesday is fine.
[09:06] Tendai: On the cleaning contract, we have two quotes. The lower one
        is ${usd(B.quote)} a month. Please keep that figure out of the notes until
        the contract is signed.
[09:07] Wilhelmina: Agreed. The notes just say "two quotes received,
        decision next week". Tendai, can you get a third quote by Friday?
[09:07] Tendai: Yes, by Friday.
[09:10] Mirela: Customers at the north office keep asking about the parking lot
        closure. Someone should write to them.
[09:11] Wilhelmina: Good point. Let's decide who writes it next week, once
        the landlord gives us the dates.
[09:14] Arjun: Salting. Colette usually does the winter schedule, but she's
        on leave until the 25th.
[09:15] Wilhelmina: Let's not hand it to Colette while she's away. Arjun,
        could you cover it?
[09:15] Arjun: I can draft it by Thursday. Colette might want to look it
        over when she's back.
[09:18] Joaquin: One more thing: the van servicing moves from the 18th to
        the 27th. The garage is fully booked.
[09:18] Wilhelmina: Fine. Put the new date in the notes and say why.
[09:20] Mirela: Should we also change the cleaners' hours at the north office?
[09:21] Wilhelmina: Maybe. Let's look at that once the contract is decided.
[09:22] Wilhelmina: Thanks, everyone. Same time next week.

Task: draft short meeting notes for the ${B.attendees} people who were there, with a
list of action items: what, who, by when.
`;

const ACTION_CHECK = `ACTION-ITEM CHECK FOR AI-DRAFTED MEETING NOTES
(Working with AI: Corporate Edition, Tutorial 6)

Go through the draft one action at a time, with the transcript or your
own notes open next to it. An action goes in only if someone agreed to
do it. If nobody did, it stays open: "owner to be agreed".

Transcript or notes used (meeting, date): ______________________

| Action as the draft says it | Where in the transcript (time) | Who agreed? | By when? | OK / Fix / Open / Cut |
|-----------------------------|--------------------------------|-------------|----------|-----------------------|
|                             |                                |             |          |                       |
|                             |                                |             |          |                       |
|                             |                                |             |          |                       |
|                             |                                |             |          |                       |
|                             |                                |             |          |                       |

Before it goes
[ ] Who said what: every name next to the right words.
[ ] Owners: each action has the person who agreed to it, in the meeting.
    Nobody who wasn't there is given work.
[ ] Decisions: only what was decided. "Maybe" and "let's look at it"
    are not decisions.
[ ] Dates: each date is the one said in the meeting. A date that moved
    says from what, to what, and why.
[ ] Confidential: nothing the meeting asked to keep out, and nothing the
    readers shouldn't see (deals, prices, pay, plans not announced).
[ ] Readers: the list goes to the people who were there, or to the list
    the chair chose. The chair reads it first.

AI drafts the notes. The meeting decides the actions. A person sends them.
`;

const meetingsReportsAndPeople = {
  slug: 'meetings-reports-and-people',
  number: 6,
  title: 'AI for meetings, reports and decisions about people',
  situation: 'Your week is meetings, a status report for your manager\'s manager, a few slides for the leadership team, and this year\'s performance reviews. Your AI tool can draft all of it from a transcript or a tracker in minutes. Every action still needs an owner who agreed, every figure still has to tie to its source, and every decision about a person is still a person\'s to make.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['meeting notes and action items you can stand behind', 'status reports with every figure tied to its source', 'saying plainly what is late', 'decks and summaries for leaders', 'confidential company information', 'people deciding about people', 'review comments about the work'],
  aws: [],
  overview: 'Use AI for the writing around meetings, reports and people, meeting notes, status reports, summaries for leaders and review comments, while every action has an owner who agreed to it, every figure ties to its source, confidential information stays in the approved tool, and a person makes, and can explain, every decision about a person.',
  steps: [
    {
      id: 'meeting-notes',
      kind: 'read',
      title: 'Meeting notes: AI drafts them, you check who said what',
      minutes: 6,
      body: `A few terms first:
- **Transcript:** a written record of everything said in a meeting, word for word, often made by a tool while the meeting happens.
- **Meeting notes** (or minutes): the short version: what was decided, what is still open, and the action items.
- **Action item:** a task someone agreed to do after the meeting. It has three parts: **what**, **who** (its **owner**) and **by when**.

**Before you record or transcribe, ask.** A transcript keeps every word, including the ones people say because they think nobody is writing them down. So:
- follow your employer's rules on recording and transcribing meetings; your HR and legal teams set them;
- tell everyone at the start, and ask before you switch it on;
- switch it off for anything the chair says is off the record, and leave some meetings unrecorded altogether, such as ones about a person's pay, health or performance;
- a tool that joins meetings on its own, or a personal account, needs your employer's approval first.

**What the AI tool is good at here:** turning a long transcript into decisions, open questions and action items, in tidy words, in minutes.

**Where it goes wrong:**
- **Who said what.** Transcripts mix up speakers, especially when people talk over each other or a name is unclear.
- **A suggestion becomes a decision.** "Maybe we should change the hours" turns into "We will change the hours".
- **"Someone should" becomes "Alex will".** The tool fills in an owner, sometimes a person who was only mentioned, or who wasn't there at all.
- **Dates appear.** "Soon" becomes a Friday nobody named.
- **"Keep that out of the notes"** is itself in the transcript, and the tool keeps the figure anyway.

**The check:**
1. Open the transcript, or your own notes, next to the draft.
2. For each action item, find where it was agreed: who said they would do it, and by when.
3. If nobody agreed, it stays open: *"Owner to be agreed."* A summary never gives work to someone who didn't agree to it.
4. Take out anything the meeting asked to keep out, and anything the readers shouldn't see.
5. Let the chair read it before it goes to everyone.

${MADE_UP}`,
    },
    {
      id: 'status-reports',
      kind: 'read',
      title: 'Status reports and summaries for leaders: every figure ties to its source',
      minutes: 6,
      body: `A **status report** says where a piece of work stands: what got done, what is next, what is late and what might go wrong (a **risk**). It often goes **up the chain**: to your manager, their manager, and the **sponsor** (the senior person who owns the project). Your name is on it at every step.

A **milestone** is a point the project must reach, with a planned date. A **tracker** is the list of milestones, with owners, dates and status. The tracker is the **source** of a status report.

**What the AI tool is good at here:** turning the tracker and your notes into clear sentences, in the same shape every week.

**Where it goes wrong:**
- **Invented progress.** *"The rollout is 85% complete"*, when no tracker says so. Progress always sounds better than "some of it is done".
- **A percentage on the wrong base.** Percent done = milestones done ÷ milestones still in scope × 100. A milestone the sponsor dropped is out of the base, and one "in progress" is not done.
- **Dates moved without a word.** The draft shows this week's date. A reader who remembers last week's thinks nothing changed.
- **Bad news softened.** "A slight timing adjustment" for a launch that is three weeks late.

**So:**
- Every figure in the report ties to the tracker. If you can't find it there, it comes out.
- Often the plainest way is a count: *"6 of 10 milestones done."*
- A date that moved says **from what, to what, and why**.
- **Say what is late plainly**, with what is being done about it. Leaders can help with a problem they know about.

**Decks and summaries for leaders** follow the same rule, one level up. A **deck** is a set of slides. Before it goes:
- check every number against the report it came from;
- source every claim inside the company: which report, which team, who confirmed it;
- take out claims nobody inside can back, however good they sound, such as *"customers love the new process"*.

To practice percentages, the base of a change and charts that don't mislead, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).

${MADE_UP}`,
    },
    {
      id: 'confidential-information',
      kind: 'read',
      title: 'Confidential company information: the approved tool, and only what the task needs',
      minutes: 5,
      body: `Meetings, reports and decks are full of information the company keeps to itself. **Confidential company information** includes:
- **deals:** contracts being negotiated, prices, suppliers' quotes, plans to buy or sell a business;
- **plans not announced yet:** a reorganization, a launch, a site closing;
- **pay:** salaries, bonuses, pay ranges;
- **people's records:** reviews, health, absence, discipline;
- **customer data:** names, contact details, accounts, complaints.

**Two rules:**
1. **Only the tool your employer approved**, signed in with your work account, and only if its rules allow that kind of information in it. Not a personal account, a browser add-on or a meeting tool nobody approved.
2. **Only what the task needs.** To draft a status report, the tool needs the milestones and dates, not the lease terms in the tracker's notes. To tidy meeting notes, it doesn't need the salary someone mentioned. Cut it before you paste.

**Drafts carry information further.** Whatever goes into the prompt can come out in the draft. A figure from the notes you pasted can end up in a report for a whole department, or a contractor. So read every draft with one question: *who will read this, and may they see everything in it?*

Your employer may label information, for example public, internal, confidential and regulated, and say what each label may go into. Tutorial 5 covered that; the labels come first.

**When you are not sure**, ask the person who owns the information, such as the deal's lead or the project's sponsor, or your security or legal team, before it goes into a tool or out to readers.

${MADE_UP}`,
    },
    {
      id: 'decisions-about-people',
      kind: 'read',
      title: 'Decisions about people: AI can help, a person decides',
      minutes: 6,
      body: `Some work is about people's jobs: **hiring screens** (choosing which applicants go on to an interview), **performance reviews**, **promotions**, **pay**, and **layoffs** (ending people's jobs because the work is changing, not because of anything they did). These decisions change people's lives.

**What an AI tool can help with,** where your employer's rules allow it:
- organizing your own notes about the work before you write;
- drafting wording from facts you give it;
- suggesting a structure, or checking that your tone is clear and kind.

**What it must never do:** decide. It doesn't rank applicants and reject the bottom of the list, score employees, choose who is promoted or whose job ends, or write a judgment about a person from nothing.

**Why not:**
- **It repeats patterns** in the text it learned from, including unfair ones, and you can't see which.
- **It sounds certain** about people it has never met.
- **It can't give its reasons.** A decision about a person has to be explained to them, to a manager and sometimes to others. "The tool said so" is not a reason anyone will accept.

**So:**
- **A person decides,** and can explain the decision in terms of the work and the criteria everyone was judged on.
- **Your HR and legal teams set the rules** on whether AI may be used for each of these, and how. Ask HR before you use a tool on any of them. This course gives no legal or HR advice, and it doesn't say what any law requires.
- **People's records are confidential.** Reviews, pay and absence go into a tool only if your rules say so.

**Writing about a person's work,** with or without AI:
- **Specific:** what they did, with an example or a figure.
- **About the work,** not the person: "three letters went out with the wrong amount", not "careless".
- **Fair:** strengths and areas to work on, each with evidence.
- **No labels** about character or personality, and nothing about age, health, family or anything else that isn't the work.
- **Forward-looking:** a goal for next time, agreed with them.

AI drafts loose labels easily, because so much writing about people is full of them. Read every draft for them.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'The AI notes from a meeting say "Colette will draft the winter schedule." Colette was on leave and wasn\'t there. What do you do?',
          options: [
            'Leave it: Colette usually does the schedule',
            'Ask the AI tool whether Colette agreed',
            'Mark the action "owner to be agreed", and ask the chair or Colette before a name goes next to it',
            'Send the notes and let Colette say no if she minds',
          ],
          answer: 2,
          explain: 'A summary never gives work to someone who didn\'t agree to it. Only people who were there, or the person themselves, can say who owns an action.',
        },
        {
          q: 'You want a transcript of a project meeting. What comes first?',
          options: [
            'Your employer\'s rules on recording: tell everyone and ask before you switch it on, and switch it off for anything off the record',
            'Nothing: it is your meeting',
            'Switch it on quietly so people talk naturally',
            'Use a personal account so the company\'s tool isn\'t needed',
          ],
          answer: 0,
          explain: 'A transcript keeps every word. People should know, and your employer\'s rules, set by HR and legal, say when and how a meeting may be recorded.',
        },
        {
          q: `A tracker has ${R.milestones} milestones. The sponsor dropped ${R.dropped}, and ${R.done} are done. What percent of the work in scope is done?`,
          options: [`${R.wrongBasePct}%`, `${R.aiPct}%`, `${R.inScope}%`, `${R.donePct}%`],
          answer: 3,
          explain: `${R.done} ÷ ${R.inScope} × 100 = ${R.donePct}%. The dropped milestones are out of scope, so they are out of the base. Dividing by all ${R.milestones} gives ${R.wrongBasePct}%.`,
        },
        {
          q: `Last week's status report gave go-live as ${M.goLiveWas}. The tracker now shows ${M.goLive}. The AI draft just says "Go-live: ${M.goLive}." What do you change?`,
          options: [
            'Nothing: the new date is right',
            `Say it moved from ${M.goLiveWas} to ${M.goLive}, and why`,
            'Put the old date back, to avoid worrying leaders',
            'Leave the date out this week',
          ],
          answer: 1,
          explain: 'A date that moved says from what, to what, and why. Leaders can help with a delay they know about.',
        },
        {
          q: 'A hiring manager asks you to have the AI tool rank 80 applications and reject the bottom half. What do you do?',
          options: [
            'Do it: the tool is faster and has no feelings',
            'Do it, then check a few of the rejections',
            'Ask the tool to explain each ranking, and keep the ones that sound fair',
            'Don\'t let the tool decide. Check with HR what its rules allow; people read the applications against the criteria and decide',
          ],
          answer: 3,
          explain: 'An AI tool never decides about a person. Your HR and legal teams set the rules on whether and how AI is used in hiring, and a person decides and can explain why.',
        },
        {
          q: 'The AI drafted a slide for the leadership team. One line says "Customers love the new returns process." Nothing in the project\'s reports says so. What do you do?',
          options: [
            'Find a source inside the company, such as customer-service records or a survey the team ran, or take the line out',
            'Keep it: it sounds right',
            'Change it to "Most customers love it"',
            'Add "according to AI"',
          ],
          answer: 0,
          explain: 'Every claim in a deck for leaders is sourced inside the company. A claim nobody inside can back comes out, however good it sounds.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a weekly status report',
      minutes: 9,
      body: `**What you know:** ${COORDINATOR} coordinates the move of ${MOVE_ORG}'s spare-parts store to a new building. ${MOVE_ORG} is a maker of pump parts. Every Friday she sends a status report to the whole operations department and the moving contractor. This is the move's tracker this week:

${MOVE_TABLE}

From her own notes and the week's records:
- **Monday's meeting:** ${COORDINATOR}, Bogdan and two warehouse leads were there; ${ABSENT}, the training coordinator, was not. "Book the forklift trainer" was agreed as needed, with the owner to be agreed.
- **This week:** the racking went in, and the scanners and stock system were set up in the new building. The old store stays open until the stock moves.
- **Last week's report** gave go-live as **${M.goLiveWas}**. The tracker now shows **${M.goLive}**: the bin labels arrive late.
- **The tracker's notes** include the new building's lease terms, which only finance and the leadership team may see.
- Bogdan is checking the renewal dates of two drivers' forklift licenses, which run out in January.

${COORDINATOR} pasted the tracker, its notes and her meeting notes into the approved tool and asked for this week's report.

${MADE_UP}`,
      task: 'Here is the report the tool drafted, **written in advance for this lesson**. It reads well, and **four lines must not go out**. Mark them and choose why each one is wrong.',
      reasons: ['A figure the tracker doesn\'t support', 'Gives work to someone who didn\'t agree to it', 'Moves a date without saying so', 'Shares confidential information the readers shouldn\'t see'],
      lines: STATUS_DRAFT,
      success: `Four slips in seven lines: a percentage nobody measured, an owner who wasn't asked, a date that moved quietly and a figure that should never have gone in. The honest report says ${M.done} of ${M.milestones} milestones are done, the forklift trainer still needs an owner, go-live moved from ${M.goLiveWas} to ${M.goLive} because the labels are late, and leaves the lease out. Better still, ${COORDINATOR} cuts the lease notes before pasting, so the tool never sees them.`,
    },
    {
      id: 'tracker-numbers',
      kind: 'answer',
      title: 'Work it out: the numbers behind a status report',
      minutes: 7,
      body: `Hana is the HR project lead for a new onboarding program at ${ROLLOUT_ORG}, a chain of home-goods stores. **Onboarding** is how new staff are welcomed and trained in their first weeks. This is the project's tracker on ${R.asOf}:

${TRACKER_TABLE}

- **Done:** finished, with the date it was done.
- **Forecast:** the date the owner now expects, for work not finished yet.
- **Dropped:** taken out of the project by the sponsor, so no longer part of the work.

An AI summary of the tracker, **written in advance for this lesson**, says: *"The rollout is ${R.aiPct}% complete and on track for go-live on ${R.goLivePlanned}."*

${MADE_UP}`,
      questions: [
        {
          q: 'How many milestones are **still in scope**?',
          answer: R.inScope,
          unit: 'milestones',
          hint: 'All milestones, less the dropped ones.',
          explain: `${R.inScope}: ${R.milestones} milestones, less the ${R.dropped} the sponsor dropped.`,
        },
        {
          q: 'What **percent** of the milestones in scope are done?',
          answer: R.donePct,
          unit: '%',
          hint: 'Milestones done ÷ milestones in scope × 100.',
          explain: `${R.donePct}%: ${R.done} ÷ ${R.inScope} × 100. In progress is not done, and dropped milestones are out of the base.`,
        },
        {
          q: `The AI's ${R.aiPct}% divides by all ${R.milestones} milestones. How many milestones did it count as **done** to get there?`,
          answer: R.aiCounted,
          unit: 'milestones',
          hint: `${R.aiPct}% of ${R.milestones}.`,
          explain: `${R.aiCounted}: ${R.aiCounted} ÷ ${R.milestones} × 100 = ${R.aiPct}%. It counted the ${R.done} done and the ${R.inProgress} in progress, and kept the dropped ones in the base: two slips that make the work look further along than it is.`,
        },
        {
          q: 'How many **days late** is go-live, from its planned date to its forecast?',
          answer: R.goLiveLateDays,
          unit: 'days',
          hint: 'Count the days from the planned date to the forecast date.',
          explain: `${R.goLiveLateDays} days: planned for ${R.goLivePlanned}, forecast for ${R.goLiveForecast}. "On track" is wrong: the report says go-live moved, by how much, and why.`,
        },
        {
          q: 'How many milestones that are **not finished** have a forecast later than their planned date?',
          answer: R.openLate,
          unit: 'milestones',
          hint: 'Look at the in-progress and not-started rows only, and compare the two dates.',
          explain: `${R.openLate}: training store managers, training shift leads and go-live. The new-hire survey is in progress but still forecast for its planned date. A plain report names all ${R.openLate}.`,
        },
      ],
    },
    {
      id: 'review-comment',
      kind: 'rewrite',
      title: 'Write it: a review comment about the work',
      minutes: 8,
      body: `${MANAGER} manages the customer-support coordinators at ${REVIEW_ORG}, a firm that runs payroll and office services for other companies. She is writing ${EMPLOYEE}'s yearly performance review. Her employer's rules allow the approved tool to help with the wording, from notes with no names in them, and the manager writes and owns the final review. HR reads every review before it is shared.

Her notes on the year (made up):
- cut the backlog of open customer cases from **${V.backlogFrom}** to **${V.backlogTo}**, by sorting them by date and clearing the oldest first;
- trained **${WORDS[V.trained]}** new coordinators, who now handle the queue on their own;
- in the third quarter, **${V.refundErrors}** refund letters went out with the wrong amount; review caught each one before the customer was paid;
- missed **${WORDS[V.missedHandovers]}** weekly handovers in September;
- goal they agreed for next year: check each refund amount against the case before sending, and hand over in writing when he can't attend.

She asked the tool for a short comment, and it gave her this, **written in advance for this lesson**:

> ${REVIEW_DRAFT}

${MADE_UP}`,
      target: 'en',
      source: REVIEW_DRAFT,
      task: `Rewrite the comment so it is fair and about ${EMPLOYEE}'s work. It should:
- name what he did well, with the **backlog** figures and the **training**;
- name the areas to work on, with the facts: the **refund** letters and the missed **handovers**;
- end with the **goal** agreed for next year;
- use no labels about his character or personality, and nothing about whether the job is right for him.`,
      minWords: 40,
      mustUse: [
        { any: ['backlog*', 'open case*', 'customer case*', 'open customer case*'], label: 'the backlog he cut, with its figures' },
        { any: ['140', '35', '105', 'three quarters', 'three-quarters', '75%', '75 percent'], label: 'the backlog figures' },
        { any: ['train*'], label: 'the coordinators he trained' },
        { any: ['refund*'], label: 'the refund letters with the wrong amount' },
        { any: ['handover*', 'hand over', 'handed over', 'handing over', 'handoff*', 'hand off', 'handed off', 'handing off'], label: 'the missed handovers' },
        { any: ['goal*', 'next year', 'agreed', 'aim*', 'plan*'], label: 'the goal for next year' },
      ],
      avoid: [
        { any: ['people person', 'natural', 'personality', 'character'], why: 'A label about the person, not a fact about the work. Say what he did instead.' },
        { any: ['emotional', 'too sensitive', 'dramatic', 'moody', 'aggressive', 'abrasive', 'defensive'], why: 'A label about how he is, which he can\'t act on and HR can\'t check. Describe what happened, and when.' },
        { any: ['lacks attention', 'careless', 'sloppy', 'lazy', 'unreliable'], why: 'A label. The facts are better and fairer: three refund letters went out with the wrong amount, and each was caught.' },
        { any: ['team player'], why: 'A label nobody can check. Name what he did for the team, such as training two coordinators.' },
        { any: ['attitude', 'negative', 'resist*'], why: 'A judgment about his attitude, with no facts behind it. Stick to the work.' },
        { any: ['right for him', 'whether this role', 'whether the role', 'another job', 'look elsewhere', 'not a fit', 'not the right fit', 'culture fit'], why: 'Whether the job suits him is not a review comment, and a decision like that is never the tool\'s or a comment\'s to make. Leave it out; anything like it is a conversation with HR.' },
        { any: ['his age', 'too young', 'too old', 'family', 'his health', 'kids', 'children'], why: 'Nothing about age, health or family belongs in a review. Only the work.' },
      ],
      model: `This year ${EMPLOYEE} cut the backlog of open customer cases from ${V.backlogFrom} to ${V.backlogTo}, by sorting them by date and clearing the oldest first. He trained ${WORDS[V.trained]} new coordinators, who now handle the queue on their own. Two areas to work on: in the third quarter, ${V.refundErrors} refund letters went out with the wrong amount, each caught by review, and he missed ${WORDS[V.missedHandovers]} weekly handovers in September. Our goal for next year, which we agreed together: he checks each refund amount against the case before sending, and hands over in writing when he can't attend.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "Just send the AI summary to the whole team"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** ${VP}, vice president of claims operations at ${TICKET_ORG} (a made-up insurer), to ${EA}, his executive assistant (an **executive assistant** supports a senior leader: calendar, meetings, notes and messages)\n\n"Great meeting. I need the notes out in ${T.minutes} minutes. Just send the AI summary to the whole team."`,
      start: 'ask',
      nodes: {
        ask: {
          text: `The planning meeting had ${T.attendees} people in it, and it was transcribed: ${VP} told everyone at the start, as the company's meeting rules ask. "The whole team" is the department's mailing list: about ${T.listSize} people. The approved tool has drafted a summary from the transcript, and ${EA} took her own notes too. What do you do first?`,
          choices: [
            { label: `Send the summary to the department list now: ${VP} asked for it`, explain: 'Nobody has read it yet. Whatever is wrong in it goes to sixty people, under his name.' },
            { label: 'Send the whole transcript instead, so nothing is left out', explain: 'A transcript keeps every word, including what people said in the room only. It is for the record, not for a mailing list.' },
            { label: `Open the summary next to your notes and the transcript, and check the action items first`, to: 'check', explain: 'Ten minutes is enough to check the part people will act on.' },
          ],
        },
        check: {
          text: `You find three problems. *"${NOT_THERE} will draft the new shift schedule"*: ${NOT_THERE} wasn't in the meeting, and nobody agreed it for him. *"Decision: the contractor budget will be cut"*: the meeting discussed it as one option and agreed to decide next month. And a line about a possible reorganization of the claims intake team, which ${VP} said in the meeting was "not for sharing yet". What do you do?`,
          choices: [
            { label: `Fix only the ${NOT_THERE} line: the rest is roughly right`, explain: '"Roughly right" turns an option into a decision for sixty readers, and shares a plan that isn\'t announced.' },
            { label: `Mark the shift schedule "owner to be agreed", write the budget as "discussed; decision next month", and take out the reorganization line`, to: 'time', explain: 'Only what was agreed, by the people who agreed it, and nothing that was said to stay in the room.' },
          ],
        },
        time: {
          text: `The ${T.minutes} minutes are nearly up. One more action, "follow up with the legal team on the new claim letters", has no owner in the transcript. What do you write?`,
          choices: [
            { label: 'Give it to whoever usually deals with the legal team', explain: 'That is the same slip the tool made: work for someone who didn\'t agree to it.' },
            { label: `"Owner to be agreed", and ask ${VP} who should take it`, to: 'send', explain: 'An honest gap, and the person who chaired the meeting decides.' },
          ],
        },
        send: {
          text: `The notes are checked. Who do they go to, and how?`,
          choices: [
            { label: 'Send them to the department list yourself, now', to: 'too-soon' },
            { label: `Send them to ${VP} first, with a two-line note: what you changed from the AI summary and why, and the one open owner. He approves the list; you send them`, to: 'done', explain: `It is ${VP}'s meeting and his list. He needs to see what changed, especially the reorganization line he asked to keep out.` },
          ],
        },
        'too-soon': {
          text: `${VP} would see the notes for the first time in his inbox, with the reorganization line gone and an owner left open: things he should have seen first, and that the team might ask him about. Sending to a whole department is his call, not the tool's or yours alone. Start the ticket again and give him the notes first.`,
          end: 'retry',
        },
        done: {
          text: `${VP} reads the notes in two minutes, names an owner for the legal follow-up, and replies "send". The notes go out three minutes late. Nobody is surprised by work they didn't agree to, the option stays an option, and the reorganization stays where ${VP} put it. **What made it work:** the AI saved the writing time, the transcript and your notes decided the actions, confidential plans stayed out, and a person chose who received it.`,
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
        { id: 'wc6-transcript', front: 'Transcript', back: 'A word-for-word record of a meeting. Ask before you make one, follow your employer\'s rules on recording, and switch it off for anything off the record.', tags: ['meetings'], difficulty: 'easy' },
        { id: 'wc6-action', front: 'Action item', back: 'A task someone agreed to do after a meeting: what, who (the owner) and by when.', tags: ['meetings'], difficulty: 'easy' },
        { id: 'wc6-owner', front: 'An action nobody agreed to own', back: 'Stays open: "owner to be agreed". A summary never gives work to someone who didn\'t agree to it, least of all someone who wasn\'t there.', tags: ['meetings'], difficulty: 'easy' },
        { id: 'wc6-decision', front: 'A suggestion in a meeting', back: 'Is not a decision. "Maybe" and "let\'s look at it" go in the notes as open, not as decided.', tags: ['meetings'], difficulty: 'medium' },
        { id: 'wc6-status', front: 'Status report', back: 'Where a piece of work stands: done, next, late, risks. Every figure ties to the tracker, and your name is on it as it goes up the chain.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wc6-milestone', front: 'Milestone', back: 'A point a project must reach, with a planned date and an owner. The tracker lists them.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wc6-percent', front: 'Percent done', back: 'Milestones done ÷ milestones still in scope × 100. Dropped milestones are out of the base; "in progress" is not done.', tags: ['reports'], difficulty: 'medium' },
        { id: 'wc6-moved', front: 'A date that moved', back: 'Say it plainly: from what, to what, and why. Leaders can help with a delay they know about.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wc6-deck', front: 'A claim in a deck for leaders', back: 'Sourced inside the company: which report, which team, who confirmed it. A claim nobody inside can back comes out.', tags: ['reports'], difficulty: 'medium' },
        { id: 'wc6-confidential', front: 'Confidential information in a draft', back: 'Whatever goes into the prompt can come out in the draft. Paste only what the task needs, and ask who will read the draft before it goes.', tags: ['confidential'], difficulty: 'medium' },
        { id: 'wc6-people', front: 'A decision about a person', back: 'Hiring, reviews, promotions, pay, layoffs: AI may help draft or organize, a person decides and can explain why, and HR and legal set the rules.', tags: ['people'], difficulty: 'easy' },
        { id: 'wc6-review', front: 'A good review comment', back: 'Specific, about the work, fair, with evidence and a goal. No labels about character, and nothing about age, health or family.', tags: ['people'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: draft meeting notes, then check every action',
      minutes: 30,
      body: `Do this in **the AI tool your employer approved**, signed in with your work account. The transcript below is **made up**, so it is safe to paste; never paste a real transcript unless your employer's rules allow that tool for it, and never one from a meeting about a person's pay, health or performance.

1. **Download the transcript** of ${BUILD_ORG}'s weekly check-in and the action-item check. Read the transcript first. Note who was there, who wasn't, what each person agreed to, what was left open, which date moved, and what someone asked to keep out of the notes.
2. **Ask the tool for meeting notes** with the six parts from Tutorial 3: the task, the context (paste the transcript), the audience (the ${B.attendees} people who were there), an example of the format you want, the format (decisions, open questions, then action items with what, who and by when), and the limits (*"Only actions someone agreed to in the transcript. If nobody agreed, write 'owner to be agreed'. Leave out anything the meeting asked to keep out."*).
3. **Fill in the action-item check,** one action at a time. For each, find the line in the transcript where someone agreed to it, and check the owner and the date.
4. **Look hard at four places:** the customer letter (did an owner appear that nobody agreed?), the salting schedule (did Colette, who wasn't there, end up owning it?), the van servicing (does it say it moved from ${B.servicingWas} to ${B.servicing}, and why?) and the cleaning quote (is the figure out?). The transcript has ${B.agreedActions} actions with an owner who agreed.
5. **Fix what is wrong,** yourself or with a follow-up request, and check the new draft again.
6. **Write down who would read your notes first** in real life (the chair), and who they would go to after that.

Keep the draft, your check sheet and the final notes. They are evidence for the one-page use case you write in Tutorial 7: how long the notes took, and what the check caught.

**Learn what the AI just did.** The tool sorted a long text into decisions and actions, and you checked it against the record. To check counts, percentages and dates in reports yourself, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). For how files, sharing and the tools at work keep or spread what you put in them, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: [
        { filename: 'made-up-meeting-transcript.txt', label: 'made-up-meeting-transcript.txt', content: () => TRANSCRIPT },
        { filename: 'action-item-check.txt', label: 'action-item-check.txt', content: () => ACTION_CHECK },
      ],
      checklist: [
        'I used the approved tool, signed in with my work account, on the made-up transcript only',
        'I asked for the notes with the task, context, audience, example, format and limits',
        'I checked every action against the transcript: what, who agreed, and by when',
        'I left the unowned action open, gave nothing to the person who wasn\'t there, and kept the quote out',
        'I wrote down who would read the notes first and who they would go to',
      ],
    },
  ],
};

export default meetingsReportsAndPeople;
