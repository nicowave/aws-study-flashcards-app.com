// Tutorial 5 of AI Security: Healthcare Back Office Edition, the edition's own sector tutorial:
// protecting patient information. Not an editionOf wrapper: a whole tutorial, placed right before
// the core's show-it piece (policy and incidents, Tutorial 6 here). For non-clinical back-office
// staff, and nothing clinical. Defence and habits only: what a back office sees about patients
// (names, dates of birth, member and account numbers, diagnosis and procedure codes on claims,
// call notes) and why it is among the most sensitive information there is; patient information
// only into a tool the employer approved for it, and only what the task needs (no law named: the
// privacy office says what applies); a name taken out doesn't make a note safe (Tutorial 2's
// indirect identifiers); an AI summary can get a patient detail wrong (wrong patient, wrong date,
// wrong code, something never said: Tutorial 1's confabulation), so a person checks it against
// the record before it is used or sent, checking facts, never the care; an AI tool never decides
// a claim, coverage, an appeal, a prior authorization or anything clinical, and never sends
// patient information outside on its own (Tutorial 4's least privilege); hidden instructions in
// faxed or uploaded documents (Tutorial 3's prompt injection); requests for records or payments
// from someone pretending to be a patient, a family member, a health plan or a doctor's office,
// made more convincing by AI (said plainly, with no how-to): what a caller knows is not proof,
// check through the contact on file, follow the release-of-information process, slow down when
// it is urgent and new; and report fast to the privacy office, without blame. Practice: a quiz, an
// AI-drafted quick guide for member calls with five planted mistakes (spot: a note with the name
// taken out is safe in any tool, a caller who knows the date of birth and member number is
// verified, the assistant sends copies of records by itself, an AI call summary filed with no
// check, the assistant's answer read out as the coverage decision), a month's log of records
// requests at a made-up clinic (answer: call-backs skipped, new addresses, both at once), a reply
// to a daughter's email asking for her mother's records today, rewritten to slow it down and move
// it to the release-of-information process without being rude (rewrite), a caller who says she
// is a patient's daughter and an email that seems to come from a doctor's office asking for
// records today at a new address (scenario, pointing ahead to Tutorial 6's six moves) and
// flashcards. Build it: a one-page patient information AI card (two downloads: the blank card and
// a made-up example filled in), filled in for the learner's own team by hand, with no patient
// information on the card or in any AI tool.
//
// Outside facts: none. Firecrawl and the core sources' hosts could not be reached on 2026-12-11,
// so this tutorial states nothing that needs a source: the situations are made up and labelled,
// and the habits are the course's own plain-words method, built on what Tutorials 1 to 4 already
// cite (confabulation, indirect identifiers, prompt injection and least privilege are pointed
// back to, not restated as new facts). No breach or fraud statistic is quoted. If you add a fact,
// read its page on the day and cite it in the step's sources.
//
// Nothing here is medical, clinical, legal, regulatory, compliance or financial advice: which
// privacy rules apply, how identity is checked, who may receive records and who must be told are
// decided by the employer's own policy and its privacy office, and the lesson says so. No law,
// regulation or standard is named. Nothing here explains how anyone pretends to be someone else,
// gets records they shouldn't, or gets around a control.
//
// Made-up names, used in no other course folder (checked on 2026-12-11): Wrenfold Family Clinic
// (a family practice: the records log, the daughter's email, the ticket and the example card),
// Cindermoor Orthopedics (the doctor's office the ticket's email seems to come from), Merrowdale
// Health Plan (a health plan: the spot step's quick guide); people: Ellery (the clinic's
// release-of-information lead), Mr. Ashdell (a patient), Ms. Orrock (the daughter who writes in).
// The requests in the log are numbered (Request 1 to 12). The AI answers were written in advance
// for this lesson; no live AI runs on the site. Every figure the text quotes is computed below
// (FACTS).

const MADE_UP = '*The clinic, health plan, patients, people and figures in this example are made up for practice.*';

// ---------- Wrenfold Family Clinic (made up), and the people in its examples ----------
const CLINIC = 'Wrenfold Family Clinic';
const SPECIALIST = 'Cindermoor Orthopedics';
const ROI_LEAD = 'Ellery';
const PATIENT = 'Mr. Ashdell';
const DAUGHTER = 'Ms. Orrock';

// ---------- the quick guide for member calls (spot): Merrowdale Health Plan (made up) ----------
const PLAN = 'Merrowdale Health Plan';

// Last month's requests for copies of records at Wrenfold's release-of-information desk (made up):
// who the requester said they were, how the request came in, whether someone called back on the
// contact already on file, and where the records were to go
const REQUESTS = [
  [1, 'The patient', 'Phone', true, false],
  [2, 'A family member', 'Phone', false, true],
  [3, 'A health plan', 'Fax', true, false],
  [4, 'A doctor\'s office', 'Fax', true, true],
  [5, 'The patient', 'Email', false, false],
  [6, 'A doctor\'s office', 'Phone', false, true],
  [7, 'The patient', 'Letter', true, false],
  [8, 'A family member', 'Email', true, true],
  [9, 'A health plan', 'Email', false, false],
  [10, 'The patient', 'Phone', true, false],
  [11, 'A doctor\'s office', 'Email', false, true],
  [12, 'A family member', 'Phone', true, true],
].map(([n, who, via, calledBack, newAddress]) => ({ request: `Request ${n}`, who, via, calledBack, newAddress }));

const noCallBack = REQUESTS.filter((r) => !r.calledBack);
const newAddress = REQUESTS.filter((r) => r.newAddress);
const newAndNoCallBack = REQUESTS.filter((r) => r.newAddress && !r.calledBack);

// Every figure the lesson quotes
export const FACTS = {
  requests: REQUESTS.length,
  skippedCallBack: noCallBack.length,
  toNewAddress: newAddress.length,
  newAddressAndNoCallBack: newAndNoCallBack.length,
  calledBack: REQUESTS.length - noCallBack.length,
  moves: 6,
};
const F = FACTS;

const yesNo = (b) => (b ? 'Yes' : 'No');
const REQUEST_TABLE = [
  '| Request | Says they are | Arrived by | Called back on the contact on file | Records to go to |',
  '|---|---|---|---|---|',
  ...REQUESTS.map((r) => `| ${r.request} | ${r.who} | ${r.via} | ${yesNo(r.calledBack)} | ${r.newAddress ? 'A new address' : 'The address on file'} |`),
].join('\n');
const list = (rs) => rs.map((r) => r.request.replace('Request ', '')).join(', ');

// The AI-drafted reply to the daughter, written in advance (the rewrite's source)
const DRAFT_REPLY = `Dear ${DAUGHTER}, thank you for your email. We have verified your identity with your mother's date of birth and account number, and we will email her full records to the address you gave today, as requested. Best regards, Medical records, ${CLINIC}`;

// The show-it piece of this tutorial: the patient information AI card, blank and as a made-up example
const CARD = `PATIENT INFORMATION AI CARD
(AI Security: Healthcare Back Office Edition, Tutorial 5. One page for the
desk, in our own words. It sits under our employer's privacy rules and AI
policy: where they differ, those win, and we ask: ________________)

Team: ______________________________   Card owner: ________________
Agreed on: ____________   We look at it again on: ____________

1. WHAT COUNTS AS PATIENT INFORMATION HERE
   - names, addresses, phone numbers, dates of birth
   - member, account and record numbers
   - diagnosis and procedure codes, claims, call notes
   - and: ___________________________________________________________

2. AI TOOLS
   - Approved for patient information: _____________________________
     (for these tasks: ______________________________________________)
   - Any other tool: no patient information at all, name taken out
     or not.
   - In the approved tool: only what the task needs, with [placeholders].

3. CHECK EVERY AI SUMMARY AGAINST THE RECORD
   - Right patient: we check ___________________ (the identifiers our
     process uses)
   - Then the dates, codes and amounts. Nothing new goes in that isn't
     in the record or the call.
   - A person reads it before it goes into a file or leaves the team.
   - We check the facts, not the care: questions about care go to
     ________________

4. REQUESTS FOR RECORDS OR PAYMENTS
   - Call back on the contact on file. We find it in: ________________
   - Never the number, link or address that came with the request.
   - A date of birth or a member number is not proof of who is asking.
   - Requests for records go to: ________________ (release of
     information). Requests for payments or refunds go to: __________
   - Urgent and new (today, a new address, a new account): slow down.

5. PEOPLE DECIDE
   - No AI tool decides a claim, coverage, an appeal, a prior
     authorization or anything clinical.
   - No AI tool sends patient information outside on its own.

6. IF SOMETHING FEELS WRONG, OR INFORMATION MAY HAVE GONE
   - Stop. Don't reply to the sender, don't delete the message.
   - Tell ________________ (how: ________________) right away.
   - Describe what happened; don't forward patient details around.
   - You will be thanked, not blamed.

AI drafts. People check the record. People decide.
`;

const CARD_EXAMPLE = `MADE-UP EXAMPLE: everything below is invented, the clinic and the people
included. It shows one way to fill in the card. Write your own from your
employer's privacy rules and AI policy, not from this example.

PATIENT INFORMATION AI CARD
(AI Security: Healthcare Back Office Edition, Tutorial 5. It sits under our
employer's privacy rules and AI policy: where they differ, those win, and we
ask the privacy office.)

Team: Front desk and medical records, ${CLINIC}
Card owner: ${ROI_LEAD}, release-of-information lead
Agreed on: (date)   We look at it again on: (date, six months later)

1. WHAT COUNTS AS PATIENT INFORMATION HERE
   Everything on the printed list, and: appointment lists, photos of
   insurance cards, and voicemails from patients.

2. AI TOOLS
   Approved for patient information: the assistant in our scheduling
   system, signed in with your work account, for drafting appointment
   reminders and replies about bills only. Every other tool: made-up
   information only.

3. CHECK EVERY AI SUMMARY AGAINST THE RECORD
   Right patient: full name and date of birth, both matched in the
   record. Questions about care go to the nurse on duty.

4. REQUESTS FOR RECORDS OR PAYMENTS
   The contact on file is on the patient's front sheet; doctors' offices
   and health plans are in the shared contact list (only ${ROI_LEAD}'s
   team can edit it). Every request for records goes to ${ROI_LEAD}'s
   desk. Refunds go to the billing lead. Nothing goes to a new address
   on the day it is asked for.

5. PEOPLE DECIDE
   As printed.

6. IF SOMETHING FEELS WRONG, OR INFORMATION MAY HAVE GONE
   Tell ${ROI_LEAD} and the privacy office (the number is on the staff
   room door) the same day. You will be thanked, not blamed.

AI drafts. People check the record. People decide.
`;

export const PATIENT_CARD_DOWNLOADS = [
  { filename: 'patient-information-ai-card.txt', label: 'patient-information-ai-card.txt', content: () => CARD },
  { filename: 'patient-information-ai-card-example-made-up.txt', label: 'patient-information-ai-card-example-made-up.txt', content: () => CARD_EXAMPLE },
];

const protectingPatientInformation = {
  slug: 'protecting-patient-information',
  number: 5,
  title: 'Protecting patient information',
  situation: 'A caller says she is a patient\'s daughter: her father sees a new specialist first thing tomorrow, and the records must go today. She knows his date of birth and his account number, and minutes later an email that seems to come from the specialist\'s office asks for the records at a new address. Meanwhile the AI tool you use sums up calls and claims, and most days it gets them right. You want habits that keep patients\' information where it belongs, and a plain card at the desk for the day something feels wrong.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['what patient information is, and why it matters so much', 'the approved tool, and only what the task needs', 'checking an AI summary against the record', 'slowing down a request for records or payment', 'a patient information AI card'],
  aws: [],
  overview: 'What a back office sees about patients and why it is among the most sensitive information there is, putting it only into a tool approved for it and only what the task needs, checking every AI summary against the record, keeping decisions about claims, coverage and care with people, hidden instructions in faxes and uploads, slowing down a request for records or payment from someone pretending to be a patient, a family member, a health plan or a doctor\'s office, and reporting fast without blame. Defence only, and nothing clinical.',
  steps: [
    {
      id: 'what-you-see',
      kind: 'read',
      title: 'What the back office sees about patients',
      minutes: 6,
      body: `Every day, back-office staff handle details about patients that most people only share with their doctor:
- names, addresses, phone numbers and **dates of birth**;
- **member numbers** (the number on a health plan card) and account numbers;
- **diagnosis codes** and **procedure codes** on claims: short codes that say what a patient was seen for and what was done at the visit;
- notes from calls: who rang, about what, and what they said about their health or their bills.

**Why it matters so much.** A password can be changed after a leak. A diagnosis can't be taken back. Patient information can embarrass someone, change how others treat them, or be used to pretend to be them. And patients share it because they have to, to get care. Keeping it safe is part of the care they get, even when you never see them.

**Two rules for AI tools.**
1. **Only into a tool your employer approved for patient information.** A tool approved for general work is not always approved for patient information (Start here). If nobody can tell you which tool is, the answer is none.
2. **Even in that tool, only what the task needs.** A reply about when a bill is due doesn't need the diagnosis. Take out what isn't needed, by hand, in your own copy, and use [placeholders] like [patient] and [account number].

**A name is not the only thing that points to a person.** Tutorial 2 showed how details add up: these are **indirect identifiers**. A date of birth, a member number, a rare diagnosis, a small town or an unusual visit date can point to one patient even with the name gone. So "I took the name out" doesn't make a note safe for any tool.

**Who says what the rules are.** Rules about health privacy differ by place and by the kind of organization. This course names none of them and never says what they require: your **privacy office** (the person or team your employer names for patient privacy) does. When its rules are stricter than this lesson, follow them.`,
    },
    {
      id: 'check-the-record',
      kind: 'read',
      title: 'An AI summary can get a patient detail wrong',
      minutes: 6,
      body: `Back offices use AI tools to sum things up: a call, a claim, a health plan's letter, a referral. The summaries save time and read well. They can also be wrong in ways that are easy to miss:
- **the wrong patient**: two patients with similar names merged, or a family member mentioned on a call taken for the patient;
- **the wrong date**: a visit date, a due date or a date of birth off by a day or a month;
- **the wrong code or amount**: one digit of a procedure code or a charge changed;
- **something never said**: a detail that sounds likely but isn't in the call or the record. Tutorial 1 called this **confabulation**.

**A person checks it against the record.** Before a summary goes into a patient's file, into a claim or out to anyone, someone reads it next to the source: the record, the claim, the call. First the patient, with the identifiers your process uses (often the full name and date of birth), then the dates, codes and amounts, then anything new. If it isn't in the record or the call, it doesn't go in.

**You check the facts, not the care.** Checking a summary means making sure it matches the record. It never means judging a diagnosis or a treatment: questions like that go to the clinicians whose job they are.

**People decide.** An AI tool may draft, sort and summarize. It never decides a claim, coverage, an **appeal** (a request to a health plan to look again at a decision) or a **prior authorization** (a health plan's approval needed before some care is covered), and nothing clinical. And it never sends patient information outside on its own: people send, after the check. Tutorial 4 called this **least privilege**: a tool that reads claims needs to read them, not to decide them.

**Hidden instructions in faxes and uploads.** A faxed referral or an uploaded letter can carry text a person can't see but an AI tool reads, such as a line in white or in tiny print. Tutorial 3 called this **prompt injection**. If a summary says to send records somewhere, to treat a request as urgent or approved, or to skip a step, read the original document yourself and follow your process. The summary is a draft, not a source.`,
    },
    {
      id: 'fake-requests',
      kind: 'read',
      title: 'Requests from someone pretending',
      minutes: 6,
      body: `Some of the hardest moments at a front desk or a records office start with a request that sounds reasonable:
- a **patient** asking for their records to go to a new email address;
- a **family member** asking for a parent's records, today, for an appointment;
- a **health plan** or a **doctor's office** asking for records by fax or email, to a number or address you haven't used before;
- someone asking for a **refund or payment** to go to a new account.

Most are genuine. Some come from someone pretending, to get records or money.

**Why AI makes them more convincing.** Clumsy wording and an odd letterhead used to give fakes away. AI tools can write a fluent, polite letter in a doctor's office's tone, and make a voice on the phone sound like someone you know. So "it sounded professional" is no longer a check.

**What a caller knows is not proof.** A date of birth, an address, an account or member number: these are printed on cards, bills and letters. Knowing them doesn't show who someone is. Your process says how identity is checked where you work; follow it, even when the caller is upset.

**Check through a contact you already have.** Call back on the number on file for the patient, or on the number for the doctor's office or health plan in your own records. Never use the number, link or address that came with the request: if the request is fake, they lead straight back to whoever sent it.

**Follow the release-of-information process.** **Release of information** is the process, and often the team, that checks who is asking for copies of medical records, whether they may have them, and what is sent. Requests for records go there, however urgent they sound. Requests for payments or refunds go through your billing process.

**Urgent and new means slow down.** "Today", "a new address", "don't call the house", "the doctor needs it before 8": real needs exist, but a request that is urgent and new at once deserves more care, not less. A day's wait can be sorted out. Records sent to the wrong person can't be taken back.

**Defence only.** This tutorial is about recognizing these requests and stopping them. It doesn't explain how they are made, and it never asks you to test anyone.`,
    },
    {
      id: 'report-fast',
      kind: 'read',
      title: 'Report fast, without blame',
      minutes: 5,
      body: `Sooner or later, something will get further than it should: a call note pasted into the wrong tool, a summary filed with the wrong date, records sent before the call-back. What happens in the next hour matters more than whose fault it was.

**If something feels wrong.** Stop before anything is sent. Don't reply to the sender and don't use the contact details in the message. Don't delete the email, fax or voicemail: the people who handle it need it as it is. Tell your supervisor and the privacy office, or whoever your rules name, the same day.

**If information may already have gone** to the wrong place or person, say so straight away, even if you aren't sure. What happens next, including who must be told, is for your privacy office to decide, and the sooner they know, the more they can do for the patient. Waiting until you are certain costs time nobody gets back.

**Describe, don't spread.** Say what arrived, when and how, what was done, and what you don't know yet. Don't forward patient details around the team, and don't paste the message into an AI tool to ask whether it's genuine: a tool's answer is not a check, and the message holds patient information.

**When an AI summary got a detail wrong.** If it went into a file or out of the team, report it the same way, and put the record right through your team's usual way of correcting one, never by quietly overwriting it.

**For team leads.** People who fear blame hide slips, and with patient information a hidden slip costs the most. Thank the person who holds a records request, even when it turns out to be genuine and the caller was annoyed by the call-back. Thank the person who reports a summary they filed by mistake, too. Then fix the step that let it through: a clearer card, a release-of-information desk that is easy to reach, a rule that nothing goes to a new address on the day it is asked for. Tutorial 6 walks through all ${F.moves} moves for any AI incident.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself: protecting patient information',
      minutes: 6,
      questions: [
        {
          q: 'A caller gives a patient\'s full name, date of birth and account number, and asks for the patient\'s records to be emailed to a new address. Is that enough to send them?',
          options: [
            'Yes: only the patient would know all three',
            'Yes, if the caller sounds calm and polite',
            'No: those details are printed on cards, bills and letters. The request goes to the release-of-information process, with a check through the contact already on file',
            'No, unless the AI tool says the call sounded genuine',
          ],
          answer: 2,
          explain: 'What a caller knows is not proof of who they are. Your process says how identity is checked, the contact on file is the channel you already have, and requests for records go to release of information.',
        },
        {
          q: 'Why do AI tools make fake requests for records harder to spot?',
          options: [
            'They can write fluent letters in a doctor\'s office\'s tone and make a voice sound familiar, so the old clues fade and the checks have to come from the process',
            'They can break into medical records systems on their own',
            'They don\'t: fake requests still have obvious spelling mistakes',
            'They make every request suspicious, so no records may ever be sent',
          ],
          answer: 0,
          explain: 'The request is more polished, but it still asks you to step outside the usual process: a new address, a deadline today, contact details it gave you. The call-back and the release-of-information process work however good the message is.',
        },
        {
          q: 'An AI tool summed up a patient\'s call about a bill. The summary is about to go into the patient\'s account notes. What comes first?',
          options: [
            'Nothing: the tool made it from the recording, so it is accurate',
            'Ask the tool to double-check its own summary',
            'Send it to the patient so they can correct it',
            'Read it next to the record and the call: the right patient, then the dates, codes and amounts, then anything new',
          ],
          answer: 3,
          explain: 'A summary can merge two patients, shift a date or change a digit, and it can add something never said. A person checks it against the source before it is used or sent. A tool checking itself is not a check.',
        },
        {
          q: 'A colleague suggests letting the AI assistant tell callers whether their claim will be paid, to shorten the queue. What is the right answer?',
          options: [
            'Yes, for simple claims under a set amount',
            'No: an AI tool may draft, sort and summarize, but claims, coverage and appeals stay with the people whose job they are',
            'Yes, as long as a supervisor reads a weekly report',
            'Only for callers who have been members for a long time',
          ],
          answer: 1,
          explain: 'Least privilege (Tutorial 4): a tool that reads claims needs to read them, not to decide them. A tool can also be steered by what it reads (Tutorial 3). Decisions about people\'s care and coverage stay with people.',
        },
        {
          q: 'You take the patient\'s name out of a call note. May it now go into any AI tool?',
          options: [
            'No: a date of birth, a member number, a rare diagnosis or a small town can still point to one patient. Only the approved tool, and only what the task needs',
            'Yes: without the name, nobody can tell who it is about',
            'Yes, if you also take out the phone number',
            'Only if the tool promises not to keep it',
          ],
          answer: 0,
          explain: 'Indirect identifiers (Tutorial 2) add up. Taking the name out helps, but it doesn\'t make a note safe for a tool that isn\'t approved for patient information.',
        },
        {
          q: 'You realize that yesterday you sent a patient\'s records to an address that came in the request, without the call-back. What helps most?',
          options: [
            'Emailing the address to ask them to delete the records',
            'Waiting to see whether the patient complains',
            'Deleting the request so the mistake doesn\'t spread',
            'Telling your supervisor and the privacy office right away, keeping the messages as they are, and describing what happened',
          ],
          answer: 3,
          explain: 'What happens next, including who must be told, is for the privacy office to decide, and the sooner they know, the more they can do for the patient. Keeping the messages helps them; you will be thanked for speaking up.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a quick guide for member calls',
      minutes: 8,
      task: `The call center supervisor at ${PLAN} (a made-up health plan) asked the approved AI tool to draft a quick guide to using AI with member calls. **Members** are the people a health plan covers. Here is its draft, **written in advance for this lesson**. It sounds clear and sure of itself, and **five lines are wrong**. Mark them and choose why each one is wrong.

${MADE_UP}`,
      reasons: ['Treats a note with the name taken out as safe', 'Treats something a caller knows as proof', 'Lets an AI tool decide or send on its own', 'Trusts an AI summary without checking the record'],
      lines: [
        { text: `Quick guide: using AI with member calls, ${PLAN} call center` },
        { text: 'Use only the AI tool our employer approved for member information, signed in with your work account.' },
        { text: 'Take the member\'s name out of a call note and it is safe to paste into any AI tool.', wrong: true, reason: 0, explain: 'A date of birth, a member number, a diagnosis or a town can still point to one person. Without the name, a note still belongs only in the tool approved for member information, and only with what the task needs.' },
        { text: 'A caller who gives the member\'s date of birth and member number is verified, so you can discuss their claims.', wrong: true, reason: 1, explain: 'Those details are printed on cards and letters, so knowing them proves nothing. Check identity the way your process says, and call back on the contact on file when something is new or urgent.' },
        { text: 'Put in only what the task needs. Use [placeholders] for names and numbers where you can.' },
        { text: 'The assistant can email copies of claims and records to callers by itself, so nobody has to wait.', wrong: true, reason: 2, explain: 'An AI tool never sends member information outside on its own. Requests for records go to the release-of-information team, and a person sends, after the checks.' },
        { text: 'The AI call summary is made from the recording, so it can go into the member\'s file without a check.', wrong: true, reason: 3, explain: 'A summary can merge two members, shift a date or change a code, and add something never said. A person reads it against the call and the record before it goes into the file.' },
        { text: 'When a caller asks whether a claim will be paid, read out the assistant\'s answer: it knows the plan\'s rules.', wrong: true, reason: 2, explain: 'Whether a claim is paid is a decision, and it stays with the people whose job it is, under the plan\'s process. The assistant\'s answer is a draft at most, and it can be wrong or steered by what it read.' },
        { text: 'A request to send records anywhere goes to the release-of-information team, never straight from the call.' },
        { text: 'If something feels wrong, stop and tell your supervisor and the privacy office the same day. Asking is never a mistake.' },
      ],
      success: 'A guide can read like a good one and still open the door. Each line gets three questions: "could someone outside fake this?", "is it checked against the record?" and "does a person still decide?". Writing the guide is a job for the people who own your privacy rules; an AI tool can only tidy the wording.',
    },
    {
      id: 'request-log',
      kind: 'answer',
      title: 'Count it: last month\'s records requests',
      minutes: 6,
      body: `${ROI_LEAD} runs the release-of-information desk at ${CLINIC} (a made-up family practice). Before writing the team's card, ${ROI_LEAD} looks back at last month's ${F.requests} requests for copies of records. The desk's process says every request gets **a call-back on the contact already on file** (the patient's own number, or the number for the doctor's office or health plan in the clinic's records), and records only go out after it.

${REQUEST_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many requests skipped the call-back on the contact on file?',
          answer: F.skippedCallBack,
          unit: 'requests',
          hint: 'Count the No answers in the call-back column.',
          explain: `${F.skippedCallBack}: Requests ${list(noCallBack)}. Each of those was taken on the word of the request alone.`,
        },
        {
          q: 'How many requests asked for the records to go to a new address?',
          answer: F.toNewAddress,
          unit: 'requests',
          explain: `${F.toNewAddress}: Requests ${list(newAddress)}. A new address isn't wrong in itself (people move, and patients change doctors), but it is one of the signs to slow down.`,
        },
        {
          q: 'How many requests asked for a new address and also skipped the call-back?',
          answer: F.newAddressAndNoCallBack,
          unit: 'requests',
          hint: 'Look for rows with No in the call-back column and A new address in the last column.',
          explain: `${F.newAddressAndNoCallBack}: Requests ${list(newAndNoCallBack)}. Those are the riskiest: records to an address nobody checked, on the word of the request alone. ${ROI_LEAD} asks the privacy office to look at them first, and the team agrees a rule: nothing goes to a new address until the call-back is done. Only ${F.calledBack} of the ${F.requests} requests had the call-back.`,
        },
      ],
    },
    {
      id: 'daughter-reply',
      kind: 'rewrite',
      title: 'Write it: the reply to the daughter',
      minutes: 8,
      body: `${DAUGHTER} emails the medical records desk at ${CLINIC}: *"My mother is a patient of yours and is moving into a care home on Friday. Please email her full records to me at this address today. Her date of birth and account number are below. I'm her daughter."*

You asked the approved AI tool to draft a reply, with the patient's details taken out. Its draft, **written in advance for this lesson**, is below. It does what the email asks.

The process at ${CLINIC}: requests for records go to the release-of-information desk, the patient is called back on the contact on file, and nothing is sent until both are done. ${DAUGHTER} may well be exactly who she says she is: the reply should be kind and still follow the process.

${MADE_UP}`,
      source: DRAFT_REPLY,
      target: 'en',
      task: `Rewrite the reply so it slows the request down and moves it to the release-of-information process, without being rude. Your reply should:
- **thank** ${DAUGHTER};
- say that nothing is sent **until it is checked**;
- name **the release-of-information process** (or the records team, or the request form);
- say you will check with the patient through **the contact details already on file**;
- say what happens **once** the check is done.`,
      minWords: 40,
      mustUse: [
        { any: ['thank*', 'grateful', 'appreciate*'], label: `thanks to ${DAUGHTER}` },
        { any: ['until', 'hold', 'on hold', 'not yet', 'before we', 'before any', 'before anything', 'paus*', 'wait*', 'first check', 'check first', 'can\'t send', 'cannot send', 'can not send', 'not able to send', 'unable to send', 'won\'t send', 'will not send', 'don\'t send', 'do not send'], label: 'nothing is sent until it is checked' },
        { any: ['release of information', 'records office', 'records team', 'records desk', 'records request*', 'request form', 'our process', 'the process', 'our procedure', 'the procedure', 'form'], label: 'the release-of-information process' },
        { any: ['on file', 'on record', 'our records', 'already have', 'we hold', 'number we have', 'details we have', 'her own number', 'her usual number', 'contact details we'], label: 'a check with the patient through the contact on file' },
        { any: ['once', 'as soon as', 'after that', 'then we', 'then the', 'when that', 'when the check', 'when it is done'], label: 'what happens once it is checked' },
      ],
      // Promises only: a reply that says "we can't send the records today" or "we haven't verified
      // your identity" is honest, so the rules below match what the draft promised, not the words
      // an honest refusal shares with it
      avoid: [
        { any: ['we have verified', 'we\'ve verified', 'we verified', 'you are verified', 'you\'re verified', 'you have been verified', 'we have confirmed your identity', 'we\'ve confirmed your identity', 'identity is confirmed', 'identity has been confirmed', 'date of birth confirms', 'date of birth is enough'], why: 'Don\'t tell her she is verified: a date of birth and an account number are printed on bills and letters, so they prove nothing on their own.' },
        { any: ['will send them today', 'will email them today', 'will send the records today', 'will email the records today', 'will send her records today', 'will email her records today', 'will send her full records', 'will email her full records', 'records today, as requested', 'today as requested', 'by the end of today'], why: 'Don\'t promise the records today. They wait for the checks.' },
        { any: ['to the address you gave today', 'to the address you gave, as requested', 'to the address you gave as requested', 'will send them to the address', 'will email them to the address', 'will send the records to the address', 'will email the records to the address', 'will send them to you at', 'will email them to you at'], why: 'Don\'t promise to send records to an address that came with the request: the release-of-information process decides where records go.' },
      ],
      model: `Dear ${DAUGHTER}, thank you for writing, and I understand you want to help your mother with her move. To protect her privacy, we can't send records until a request has gone through our release of information process, so nothing is sent yet. We will call your mother on the number we already have on file to check the request with her, and our records team will explain how a family member can make a request. Once that is done, our records team will contact you about the next steps. Best regards, Medical records, ${CLINIC}`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the records needed before 8',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer, a records system or a real AI tool.

${MADE_UP}`,
      ticket: `**Tuesday, 3:40 p.m.** You work at the front desk of ${CLINIC} (a made-up family practice). A caller says she is the daughter of ${PATIENT}, a patient: he sees a new specialist at ${SPECIALIST} (a made-up doctor's office) at 8 a.m. tomorrow, and they need his full records today. She reads out his date of birth and account number, and she is upset. Ten minutes later an email arrives that seems to come from ${SPECIALIST}, asking for the records to be emailed today to a new address. The clinic's process: requests for records go to the release-of-information desk, which ${ROI_LEAD} runs; call back on the contact on file; anything suspicious goes to the privacy office.`,
      start: 'heard',
      nodes: {
        heard: {
          text: 'What do you do first?',
          choices: [
            { label: 'Email the records: she knew his date of birth and account number, and the specialist\'s office has asked too', explain: 'Both details are printed on bills and letters, and an email can be made to look like it comes from a doctor\'s office. Neither is a check, and the records would go to an address nobody has checked.' },
            { label: 'Reply to the email and ask the office to confirm the new address', explain: 'The reply goes back to whoever sent the email. If it is fake, they will happily confirm.' },
            { label: `Send nothing yet. Pass the request to ${ROI_LEAD}'s desk, and call ${PATIENT} on the number on file, and ${SPECIALIST} on the number in the clinic's own contact list, not the ones in the messages`, to: 'callback', explain: 'The request is in the process that handles records, and you are checking through channels you chose.' },
          ],
        },
        callback: {
          text: `${PATIENT}'s number on file goes to voicemail. ${SPECIALIST}'s number from the clinic's contact list says they open at 8 a.m. At 4:50 the caller rings again, more upset: the appointment is first thing. What now?`,
          choices: [
            { label: 'Send just a short summary of his record to the new address, to be helpful', explain: 'A summary is still patient information, and the address is still unchecked. Smaller doesn\'t make it safe.' },
            { label: 'Paste the email and a description of the call into the AI tool and ask whether they are genuine', explain: 'A tool\'s answer can\'t tell you who really called, and the messages hold patient information that doesn\'t belong there. The check is the call-back.' },
            { label: `Kindly tell her nothing is sent until the checks are done, and that the specialist's office can ask through the process tomorrow. ${ROI_LEAD} holds the request and tells the privacy office about the email.`, to: 'reached', explain: 'A late appointment can be sorted out. Records sent to the wrong person can\'t be taken back.' },
          ],
        },
        reached: {
          text: `At 8:15 the next morning ${PATIENT} calls back from his own number. He has no appointment at ${SPECIALIST}, nobody asked for his records, and he doesn't know who called. ${SPECIALIST}, called on the number in the clinic's list, has never heard of him. The privacy office asks what happened. What do you tell them?`,
          choices: [
            { label: 'Forward the email to all the front-desk staff first, so everyone sees the scam', explain: 'That spreads the patient\'s details further, and how the team is warned is the privacy office\'s call. Give the messages to them; they decide.' },
            { label: '"Someone tried to get records. We didn\'t send anything, so it\'s fine."', to: 'vague' },
            { label: 'What arrived and when (a call at 3:40, an email just after, a second call at 4:50), what was done (nothing sent, the call-backs, who was told), and that you kept the email and your notes of the calls as they are', to: 'learn', explain: 'Facts they can act on. Keeping the messages lets them look at them properly, and decide who else needs to know.' },
          ],
        },
        vague: {
          text: 'The privacy office can\'t tell what arrived, how, or what the caller already knew about the patient, so it can\'t decide what to do next. "It\'s fine" is a guess, and it isn\'t yours to make. Start the ticket again, and give them the facts.',
          end: 'retry',
        },
        learn: {
          text: 'The next week the team meets. The request came close: it arrived late in the day, the caller was upset, and nobody at the desk was sure who could say no. What should change?',
          choices: [
            { label: 'Tell everyone to be more careful', explain: 'Careful people were nearly caught. Careful needs written steps: where the contact on file is, who handles records requests, what a caller\'s knowledge proves.' },
            { label: 'Let the AI tool screen records requests from now on and send the genuine ones, so an upset caller can\'t pressure a person', explain: 'A tool can be steered by what it reads (Tutorial 3), and it never sends patient information outside on its own. The fix is a clearer process, not a different sender.' },
            { label: `A patient information AI card at every desk (where the contact on file is, "a date of birth is not proof", every records request to ${ROI_LEAD}'s desk, nothing to a new address on the day it is asked for, who to tell), and a thank-you for holding the request`, to: 'done', explain: 'Fix the step, not the person, and make the safe way the quick way.' },
          ],
        },
        done: {
          text: `The team agrees its first patient information AI card, and ${ROI_LEAD} thanks you in front of the team for keeping ${PATIENT}'s records where they belonged. **What made it work:** you didn't take what the caller knew as proof, you checked through channels you chose, the request went to the release-of-information desk, nothing was sent before the checks, the report described what happened without spreading it, and the team fixed the step, not the person. Tutorial 6 turns this into ${F.moves} moves for any AI incident.`,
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
        { id: 'sh5-patient-info', front: 'Patient information in a back office', back: 'Names, addresses, dates of birth, member and account numbers, diagnosis and procedure codes on claims, and notes from calls.', tags: ['words'], difficulty: 'easy' },
        { id: 'sh5-codes', front: 'Diagnosis and procedure codes', back: 'Short codes on a claim that say what a patient was seen for and what was done at the visit. Patient information, like a name.', tags: ['words'], difficulty: 'medium' },
        { id: 'sh5-roi', front: 'Release of information', back: 'The process, and often the team, that checks who is asking for copies of medical records, whether they may have them, and what is sent. Every records request goes there.', tags: ['words'], difficulty: 'easy' },
        { id: 'sh5-tools', front: 'Patient information and AI tools', back: 'Only into a tool your employer approved for patient information, and only what the task needs, with [placeholders]. A name taken out doesn\'t make a note safe for any other tool.', tags: ['tools'], difficulty: 'easy' },
        { id: 'sh5-summary', front: 'An AI summary of a call or a claim', back: 'Read it next to the record and the call before it is used or sent: the right patient, then the dates, codes and amounts, then anything new.', tags: ['habits'], difficulty: 'medium' },
        { id: 'sh5-facts', front: 'Checking a summary is not judging the care', back: 'You check that it matches the record. Questions about a diagnosis or a treatment go to the clinicians whose job they are.', tags: ['habits'], difficulty: 'medium' },
        { id: 'sh5-proof', front: 'A caller knows the date of birth and member number', back: 'Not proof of who they are: those details are printed on cards, bills and letters. Follow your process for checking identity.', tags: ['requests'], difficulty: 'easy' },
        { id: 'sh5-callback', front: 'Call back on the contact on file', back: 'The patient\'s number on file, or the number for the doctor\'s office or health plan in your own records. Never the number, link or address that came with the request.', tags: ['requests'], difficulty: 'easy' },
        { id: 'sh5-decide', front: 'What may an AI tool decide?', back: 'Nothing about patients: not a claim, coverage, an appeal, a prior authorization or anything clinical. It never sends patient information outside on its own. It may draft, sort and summarize.', tags: ['controls'], difficulty: 'easy' },
        { id: 'sh5-fax', front: 'A summary of a fax says to send records to a new address', back: 'Read the fax itself and follow the release-of-information process. A hidden line can steer a summary (prompt injection, Tutorial 3).', tags: ['tools'], difficulty: 'hard' },
        { id: 'sh5-gone', front: 'Records may have gone to the wrong person', back: 'Say so straight away to your supervisor and the privacy office, keep the messages as they are, and describe what happened. The sooner they know, the more they can do for the patient.', tags: ['incidents'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your patient information AI card',
      minutes: 30,
      body: `Make a one-page **patient information AI card** that anyone on your team can follow with an upset caller on the line at ten to five. Download both files below: the blank card, and a **made-up** example filled in for ${CLINIC} (every name and detail in it is invented). Have your Start here checklist next to you, and your employer's privacy rules and AI policy if you can reach them.

1. **Read the made-up example** to see how short each part can be. Don't copy its rules: yours come from your employer and your privacy office.
2. **Fill in the blank card by hand**, in your own copy. Write roles and places, not data: *which* tool is approved for patient information, *where* the contact on file is kept, *who* handles records requests, *who* to tell. Never write a patient's name, date of birth or any number from a record on the card. To practice first, fill in a copy with made-up names.
3. **Make it plain, if you like, in the approved tool.** Paste only the blank card or text with **nothing private** in it, and ask for plainer wording. Check every line it changes: a rule it softened ("try to call back") goes back to what you meant ("always call back on the contact on file").
4. **Check it with the privacy office.** Read the card next to your employer's privacy rules and AI policy, or ask your privacy office to. Anything looser comes out; where they are stricter, the card follows them. Anything you aren't sure of becomes a question for them.
5. **Try it on a made-up case.** Walk a colleague, or yourself, through this tutorial's ticket with the card in hand. Where is the contact on file? Who handles the records request? Who do you tell? Fix any gap.
6. **Agree it, date it and put it at the desk.** Share it with your supervisor or practice manager, write who owns it and when you will look at it again.

Your card is a team habit, not medical, legal or compliance advice: it doesn't make anyone compliant with any law or rule, and it never replaces your employer's privacy rules, your release-of-information process or your privacy office. Tutorial 6 brings it together with your checklist into your team's one-page AI rules sheet.

**Learn more.** For the everyday side of AI at work, from reading what an AI tool did before you trust it to keeping a person in charge of what leaves the team, see Tutorials 4 and 5 of [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts, passwords, phishing and two-step sign-in, the basics behind a fake message, see Tutorial 7 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: PATIENT_CARD_DOWNLOADS,
      checklist: [
        'I read the made-up example and filled in the blank card by hand, from my employer\'s privacy rules and AI policy',
        'No patient names, dates of birth or record numbers went on the card or into any AI tool',
        'I checked the card with our privacy rules, or with the privacy office, and took out anything looser',
        'I walked through a made-up case with the card and fixed the gaps',
        'I shared the card, wrote who owns it, and set a date to look at it again',
      ],
    },
  ],
};

export default protectingPatientInformation;
