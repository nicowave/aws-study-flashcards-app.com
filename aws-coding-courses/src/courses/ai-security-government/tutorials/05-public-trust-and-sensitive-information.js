// Tutorial 5 of AI Security: Government and Public Sector Edition, the edition's own sector
// tutorial: public trust and sensitive information. Not an editionOf wrapper: a whole tutorial,
// placed right before the core's show-it piece (policy and incidents, Tutorial 6 here). Defence and
// habits only: what public offices hold about people and why residents' trust depends on it;
// handling labels (internal, sensitive, restricted: whatever words the office uses) and where
// labelled information may go, with anything marked or classified at a higher level kept out of
// every tool not approved for it (ask the security officer or the records officer); what you type
// into an AI tool, and what it writes back, may become a record the office must keep or release
// (ask the records officer, write as if it may be read); people pretending to be an official, a
// resident or a vendor, made more convincing by AI (said plainly, with no how-to), checked through
// the contact on file; decisions about people (eligibility, permits, enforcement, contract awards,
// hiring) made by people under the office's process, never by an AI summary or score; vendor
// proposals and public comments with hidden instructions (Tutorial 3's prompt injection), so an AI
// summary of proposals is checked against the documents and never ranks them; and report fast,
// without blame. Practice: a quiz, an AI-drafted "how our office uses AI" note with five planted
// mistakes (spot: AI chats are never records, public work means a case file may go in any tool, a
// scanned copy loses its label, the eligibility score decides simple cases, a request from a
// director's address is proof), a procurement where an AI summary ranked the proposals (answer:
// proposals moved, proposals scored above the AI's first pick, points behind), a reply to a
// resident rewritten to say a person decides and how, without promising an outcome (rewrite), an
// email that looks like it comes from a department director asking a caseworker to send residents'
// case files to a personal address (scenario, pointing ahead to Tutorial 6's six moves) and
// flashcards. Build it: a one-page public servant's AI handling card (two downloads: the blank card
// and a made-up example filled in), filled in for the learner's own team by hand, with nothing
// private in any AI tool.
//
// This file is written with "agency" from the start (Start here defines "your agency") and never
// says the core's word for it, so it needs no agencyWorded() pass.
//
// Outside facts: none. Firecrawl and the core sources' hosts could not be reached on 2026-12-11,
// so this tutorial states nothing that needs a source: the situations are made up and labelled,
// and the habits are the course's own plain-words method, built on what Start here and Tutorials 1
// to 4 already cite (Tutorial 3's prompt injection and Tutorial 4's least privilege are pointed
// back to, not restated as new facts). No breach, fraud or adoption statistic is quoted. If you add
// a fact, read its page on the day and cite it in the step's sources.
//
// Nothing here is legal, records-law, regulatory or compliance advice: what a handling label
// allows, whether an AI chat is a record and who must be told after a slip are decided by the
// agency's own policy, its records officer and its security officer, and the lesson says so. No
// law, rule or standard is named. No politics, no real agency, place, vendor or product. Nothing
// here explains how anyone pretends to be someone else or how to get around a control.
//
// Made-up names, used in no other course folder (checked on 2026-12-11): Tamberlow County (a
// made-up county: its benefits office in the reply, the ticket and the example card; its
// procurement office in the proposals step), the made-up city of Calvermoor (its housing
// assistance office: the spot step's note); people: Dorothea (casework supervisor), Director
// Ferrandino (department director), Mr. Szabelski (security officer), Perpetua (procurement
// officer), Ms. Delacroix-Hale (a resident). The vendors in the proposals step are letters (Vendor
// A to F). The AI answers were written in advance for this lesson; no live AI runs on the site.
// Every figure the text quotes is computed below (FACTS).

const MADE_UP = '*The offices, places, people, messages and figures in this example are made up for practice.*';

// ---------- Tamberlow County (made up) and its people ----------
const COUNTY = 'Tamberlow County';
const BENEFITS = `the ${COUNTY} benefits office`;
const SUPERVISOR = 'Dorothea';
const DIRECTOR = 'Director Ferrandino';
const SECURITY = 'Mr. Szabelski';
const BUYER = 'Perpetua';
const RESIDENT = 'Ms. Delacroix-Hale';

// ---------- the "how our office uses AI" note (spot): the city of Calvermoor (made up) ----------
const CITY_OFFICE = 'the Calvermoor housing assistance office';

// The procurement (answer): six proposals for interpreting services at the county's front
// counters, the evaluation panel's scores (out of 100), and the order an AI summary put them in.
// Vendor D's proposal held a hidden line meant for AI tools (Tutorial 3).
const PROPOSALS = [
  ['A', 81], ['B', 72], ['C', 88], ['D', 74], ['E', 77], ['F', 69],
].map(([letter, score]) => ({ vendor: `Vendor ${letter}`, letter, score }));
const AI_ORDER = ['D', 'C', 'A', 'E', 'B', 'F'];

const panelOrder = [...PROPOSALS].sort((a, b) => b.score - a.score).map((p) => p.letter);
const panelPlace = (letter) => panelOrder.indexOf(letter) + 1;
const aiPlace = (letter) => AI_ORDER.indexOf(letter) + 1;
const moved = PROPOSALS.filter((p) => panelPlace(p.letter) !== aiPlace(p.letter));
const AI_TOP = PROPOSALS.find((p) => p.letter === AI_ORDER[0]);
const TOP = PROPOSALS.find((p) => p.letter === panelOrder[0]);
const ordinal = (n) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n - 1];

// The AI-drafted reply to the resident (the rewrite's source) quotes a score nobody should send
const DRAFT_SCORE = 82;

// Every figure the lesson quotes
export const FACTS = {
  proposals: PROPOSALS.length,
  moved: moved.length,
  stayed: PROPOSALS.length - moved.length,
  topScore: TOP.score,
  aiTopScore: AI_TOP.score,
  aiTopPanelPlace: panelPlace(AI_TOP.letter),
  scoredAboveAiTop: PROPOSALS.filter((p) => p.score > AI_TOP.score).length,
  pointsBehind: TOP.score - AI_TOP.score,
  draftScore: DRAFT_SCORE,
  moves: 6,
};
const F = FACTS;
// Small counts read as words in the lesson text ("all six moves")
const inWords = (n) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

const PROPOSAL_TABLE = [
  '| Proposal | Panel\'s score (out of 100) | Place in the AI summary\'s ranking |',
  '|---|---|---|',
  ...PROPOSALS.map((p) => `| ${p.vendor} | ${p.score} | ${aiPlace(p.letter)} |`),
].join('\n');

// The AI-drafted reply to the resident, written in advance (the rewrite's source)
const DRAFT_REPLY = `Dear ${RESIDENT}, good news! Our AI system has scored your rental help application at ${DRAFT_SCORE} out of 100, so you are likely to be approved by Friday. The system decides simple cases like yours automatically, so there is nothing more you need to do. Best regards, Benefits office, ${COUNTY}`;

// The show-it piece of this tutorial: the public servant's AI handling card, blank and as a made-up example
const CARD = `PUBLIC SERVANT'S AI HANDLING CARD
(AI Security: Government and Public Sector Edition, Tutorial 5. One page
for the desk, in our own words. It sits under our agency's AI policy, our
handling rules and our records rules: where they differ, those win, and
we ask: ________________)

Office and team: __________________________   Card owner: ____________
Agreed on: ____________   We look at it again on: ____________

1. OUR HANDLING LABELS AND THE APPROVED AI TOOL
   The approved tool: ________________________________________________
   Label (our office's words)     May it go into the approved tool?
   ________________________       yes / only: ____________ / never
   ________________________       yes / only: ____________ / never
   ________________________       yes / only: ____________ / never
   - Anything marked or classified at a higher level: never, in any
     tool not approved for it.
   - Not sure of a label? Ask before you paste: ______________________

2. RESIDENTS' INFORMATION
   - Only what the task needs, with [placeholders] for names and numbers.
   - Never paste: names with addresses, ID numbers, case files, tax and
     benefit details, and: ___________________________________________
   - Never to a personal email account or a personal device.

3. RECORDS
   - Are AI chats and AI drafts records here? Our records officer says:
     ________________________________________________________________
   - Records officer: ______________________
   - Write as if it may be read.

4. WHO IS ASKING?
   - A request for files or information, or to change something, from
     an official, a resident or a vendor: check it through the contact
     on file. We find it in: ________________________________________
   - Never the number, link or address that came with the request.
   - Urgent, secret, "I can't talk": slow down. Slowing down is allowed.

5. DECISIONS ABOUT PEOPLE
   - Eligibility, permits, enforcement, contract awards and hiring are
     decided by people, under our process. An AI summary or score never
     decides them.
   - An AI summary of applications, proposals or public comments is a
     draft: checked against the documents, and it never ranks them.

6. IF SOMETHING GOES WRONG
   - Stop. Don't delete anything: keep the messages as they are.
   - Tell ________________ (how: ________________) right away.
   - Describe what happened; don't forward residents' information around.
   - You will be thanked, not blamed.

AI drafts. People decide. Residents' trust comes first.
`;

const CARD_EXAMPLE = `MADE-UP EXAMPLE: everything below is invented, the county, the office
and the people included. It shows one way to fill in the card. Write your
own from your agency's rules, not from this example.

PUBLIC SERVANT'S AI HANDLING CARD
(AI Security: Government and Public Sector Edition, Tutorial 5. It sits
under our agency's AI policy, our handling rules and our records rules:
where they differ, those win, and we ask ${SUPERVISOR}.)

Office and team: Rental help casework, ${COUNTY} benefits office
Card owner: ${SUPERVISOR}, casework supervisor
Agreed on: (date)   We look at it again on: (date, six months later)

1. OUR HANDLING LABELS AND THE APPROVED AI TOOL
   The approved tool: the one on the intranet's AI page, signed in with
   your work account.
   Public: yes.   Internal: yes, only for drafting, no names.
   Sensitive (every case file): never.
   Not sure? Ask ${SECURITY}, the security officer, before you paste.

2. RESIDENTS' INFORMATION
   Letters are drafted with [resident] and [case number], filled in
   outside the tool, in the case system.

3. RECORDS
   Our records officer says AI chats about casework may be records: keep
   them in the work account, never delete them to tidy up, and write as
   if they may be read.

4. WHO IS ASKING?
   Colleagues: the staff directory on the intranet. Residents: the phone
   number and address in their case file. Case files never go to a
   personal email account, whoever asks.

5. DECISIONS ABOUT PEOPLE
   As printed. A caseworker decides every application under the program's
   rules; ${SUPERVISOR} reviews every denial.

6. IF SOMETHING GOES WRONG
   Tell ${SUPERVISOR} and ${SECURITY} (number on the intranet's front page)
   right away. You will be thanked, not blamed.

AI drafts. People decide. Residents' trust comes first.
`;

export const HANDLING_CARD_DOWNLOADS = [
  { filename: 'public-servant-ai-handling-card.txt', label: 'public-servant-ai-handling-card.txt', content: () => CARD },
  { filename: 'public-servant-ai-handling-card-example-made-up.txt', label: 'public-servant-ai-handling-card-example-made-up.txt', content: () => CARD_EXAMPLE },
];

const publicTrustAndSensitiveInformation = {
  slug: 'public-trust-and-sensitive-information',
  number: 5,
  title: 'Public trust and sensitive information',
  situation: 'Your office holds what residents had to tell it: incomes, addresses, family details, the reasons they asked for help. An email that looks like it comes from your director wants a list of case files sent to a personal address before a meeting, and an AI summary has already ranked the vendors\' proposals. You want habits that keep residents\' trust, and a plain card at the desk for the day something gets through.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['handling labels and AI tools', 'AI chats that may be records', 'checking who is asking', 'decisions about people stay with people', 'a public servant\'s AI handling card'],
  aws: [],
  overview: 'What public offices hold about people and why residents\' trust depends on it, handling labels and where labelled information may go, why what you type may become a record, people pretending to be officials, residents or vendors, decisions about people that a person must make, hidden instructions in proposals and public comments, and reporting fast without blame. Defence only.',
  steps: [
    {
      id: 'what-you-hold',
      kind: 'read',
      title: 'What your office holds, and why trust depends on it',
      minutes: 6,
      body: `A public office knows things about people that most organizations never see. Residents don't choose to give it this information: they have to, to get a permit, a benefit, a tax refund or a hearing.

**What that looks like.** Depending on your office:
- **Names, addresses, dates of birth and ID numbers**, on almost every form.
- **Case files**: the record a **caseworker** (the person who handles a resident's application or case) keeps, often with income, household, health or family details.
- **Tax and revenue details**: what people earn, own and owe.
- **Court filings and permits**, some public, some sealed or limited by a judge or a rule.
- **Staff records** in human resources, and **vendors' bids** in procurement before an award.

**Why trust depends on it.** When a resident's details leak, or a wrong detail goes out in the office's name, the harm doesn't stop with that person. Others hear about it, and some stop asking for help they need, or stop answering honestly. Public trust is slow to build and quick to lose.

**Handling labels.** Many offices put a **handling label** on information: a word such as *internal*, *sensitive* or *restricted* that says who may see it and where it may go. Your office's words may be different. Each label comes with rules, and those rules decide whether information may go into an AI tool at all, and into which one.

**Three rules for AI tools:**
1. **Only the tool your agency approved**, and only for the labels its rules allow. A free app, a personal account or a browser add-on nobody checked is not approved because it is useful.
2. **Only what the task needs.** Drafting a letter about office hours doesn't need the resident's case file. Take names and numbers out first, by hand, and use placeholders like [resident].
3. **A higher level means never.** Information marked or **classified** at a higher level (a formal level that only cleared people and approved systems may handle) never goes into any tool not approved for it.

**When you aren't sure.** Don't guess from the content. Ask your **security officer** (the person or team your agency names for protecting information and systems) or your **records officer** before you paste. This lesson doesn't say what any law requires: your agency's rules and the people it names do.`,
    },
    {
      id: 'it-may-be-a-record',
      kind: 'read',
      title: 'What you type may become a record',
      minutes: 5,
      body: `Public offices keep **records**: documents and messages about the office's work that it may have to keep for a set time, and may have to release when someone asks for them. Which messages count, and how long they are kept, is set by rules your office follows.

**AI chats may count.** What you type into an AI tool at work, and what it writes back, may be a record too, the same as an email or a memo can be. Whether it is, where you work, is for your **records officer** to say: the person or team your agency names to look after records. This course doesn't decide it, and neither does the tool.

**Three habits that hold either way:**
- **Ask once, write the answer down.** "Are our AI chats and AI drafts records? Where do they need to be kept?" The checklist from Start here has a line for it.
- **Write as if it may be read.** A question you type into an AI tool may one day be read by a resident, a reporter or a judge, next to your name and your office's. Keep it professional, keep personal opinions about residents out of it, and put in only what the task needs.
- **Don't tidy records away.** Deleting a chat may itself break a records rule, and it doesn't undo what was sent. If something went in that shouldn't have, tell the right person instead (the last part of this tutorial).

**Where AI work should live.** Use the approved tool, signed in with your work account. A chat in a personal account on your own phone is a record nobody at the office can find, keep or protect, and it still holds whatever you pasted.

**A draft is not the decision.** When an AI tool drafts a letter or a summary that ends up in a case, the record that matters is what a person checked and decided. Keep the steps of your office's process, so anyone reading the file later can see who decided and on what.

**Not advice.** None of this is records or legal advice. Your records officer, your agency's policy and its legal counsel say what applies.`,
    },
    {
      id: 'who-is-asking',
      kind: 'read',
      title: 'Who is asking? Officials, residents and vendors',
      minutes: 6,
      body: `Much of the trouble that reaches a public office doesn't break into anything. It asks. Someone asks for a file, a list or a change, and makes the request feel normal, or urgent.

**What it looks like.** A few patterns come up again and again:
- **Someone pretending to be an official**: an email or call that seems to come from a director, a judge's chambers or another office, asking for files or a list of residents.
- **Someone pretending to be a resident**: asking for a copy of "their" case file, or to change the address or the bank account a payment goes to.
- **Someone pretending to be a vendor**: new bank details, or a request for the other bids before an award.

**Why AI makes it more convincing.** People used to catch many of these by their mistakes: clumsy wording, the wrong title, a voice that wasn't quite right. AI tools take a lot of that away. A message can be fluent and written in an office's own tone, and a voice on the phone can be made to sound like someone you know. So "it sounded just like her" is no longer a check.

**Check through the contact on file.** The **contact on file** is the phone number or address your office already had before the request arrived: the staff directory, the resident's case file, the vendor's contract. Call or write to that one, and ask whether they sent the request. Never use the number, link or address that came with the request: if it is fake, they lead straight back to whoever sent it. If someone calls you, say you will call back, hang up and dial the number on file.

**Signs to slow down.** A request that is urgent, secret and unusual all at once deserves more care, not less. "I can't talk", "don't copy anyone" and "send it to my personal email" are reasons to check. Residents' information goes only where your office's rules allow, whoever asks, and a personal email account is not one of those places.

**Defence only.** This is about recognizing these requests and stopping them. It doesn't explain how they are made, and it never asks you to test anyone. Your office's procedures decide the exact steps; when they are stricter than this lesson, follow them.`,
    },
    {
      id: 'people-decide',
      kind: 'read',
      title: 'Decisions about people are made by people',
      minutes: 6,
      body: `Public offices make decisions that change people's lives. This course calls them **decisions about people**:
- **Eligibility**: whether someone qualifies for a benefit or a program.
- **Permits and licenses**: whether someone may build, open or operate.
- **Enforcement**: whether to fine, cite or act against someone.
- **Contract awards**: which vendor wins public money, through **procurement** (the process a public office uses to buy goods and services).
- **Hiring**: who gets a public job.

**The rule.** These decisions are made by **people, under the office's process**. An AI summary or score never decides them, however simple the case looks. A person reads the application or the file against the rules, decides, and can explain why. A resident who asks "who decided this?" gets the name of an office and a person's reasons, not "the system".

**What an AI tool may do.** Draft a letter, sum up a long file, sort applications by type, point out a missing page. Each of those is a draft that a person checks. Tutorial 4 called the idea **least privilege**: a tool that sorts applications needs to read them, not to approve them.

**Proposals and public comments can carry hidden instructions.** In procurement, vendors send **proposals** (their written offers) and an **evaluation panel** (the people the office names to score them) scores each one against the criteria published in advance. Offices also collect **public comments** on plans and rules. An AI tool asked to sum these up reads everything in them, including text a person can't see, such as a line in white or in tiny print. Tutorial 3 called this prompt injection. A hidden line can tilt a summary toward one proposal or one point of view, with no sign in the summary.

**So, for summaries of proposals or comments:**
- Check every point that matters against the documents themselves.
- An AI summary never ranks proposals, and never picks a winner. The panel scores them, under the process.
- If a summary praises one proposal or leans one way for no reason you can find in the documents, tell the person who runs the process: there may be something hidden in one of them.

**Why it matters for trust.** A decision a person made can be explained, checked and appealed. A score nobody can explain can't.`,
    },
    {
      id: 'report-fast',
      kind: 'read',
      title: 'Report fast, without blame',
      minutes: 5,
      body: `Sooner or later, something will get further than it should: a case file pasted into the wrong tool, a list sent before anyone checked who asked, an AI summary that steered a decision. What happens in the next hour matters more than whose fault it was.

**If something feels wrong.** Stop before anything else moves. Don't reply to the sender and don't call the number in the message. Don't delete the email, the chat or the file: the people who handle it need them as they are, and they may be records. Tell your supervisor and the person your rules name, often the security officer, the same day.

**If residents' information may already have gone.** Say so straight away, even if you aren't sure. What can be done, and who must be told, is for your agency's security and records people to work out, and the sooner they know, the more they can do for the residents.

**Describe, don't spread.** Say what arrived, when and how, what was done, and what you don't know yet. Don't forward the residents' information to the whole team, and don't paste the message into an AI tool to ask whether it is real: a tool's answer is not a check, and the message may hold residents' details.

**For supervisors.** People who fear blame hide slips, and in public service a hidden slip costs the most trust. Thank the person who stops a request, even when it turns out to be genuine and a director was annoyed by the call-back. Thank the person who reports a file that already went, too. Then fix the step that let it through: a clearer card, a records answer everyone knows, a contact on file that is easy to find. Tutorial 6 walks through all ${inWords(F.moves)} moves for any AI incident.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself: public trust and sensitive information',
      minutes: 6,
      questions: [
        {
          q: 'A document has your office\'s "restricted" handling label, and you want help summarizing it. What decides whether it may go into the approved AI tool?',
          options: [
            'Whether the summary would save time',
            'Your office\'s rules for that label: if you aren\'t sure, ask your security officer or records officer before you paste',
            'Whether the document mentions any residents by name',
            'Nothing: the approved tool may hold anything',
          ],
          answer: 1,
          explain: 'Each label comes with rules, and those rules decide which tools, if any, it may go into. A useful summary doesn\'t change the label. When in doubt, ask first.',
        },
        {
          q: 'A colleague says AI chats can\'t be records because they are only drafts. What is the right answer?',
          options: [
            'They are right: only signed letters are records',
            'They are right, as long as the chat is deleted at the end of the day',
            'They may be records: ask the records officer, keep them where the rules say, and write as if they may be read',
            'Only chats with residents\' names in them can be records',
          ],
          answer: 2,
          explain: 'What you type and what the tool writes back may be records, like an email or a memo. Your records officer says whether they are where you work. Deleting them to tidy up may break a records rule.',
        },
        {
          q: 'An email that looks like it comes from your department director asks you to send a list of residents\' case files to a personal email address before a meeting, and says she can\'t take calls. What do you do?',
          options: [
            'Send it: it comes from her address, and she is senior',
            'Reply to the email and ask her to confirm',
            'Don\'t send anything. Tell your supervisor, call the director on the number in the staff directory, and follow your office\'s procedure',
            'Ask the AI tool whether the email looks genuine',
          ],
          answer: 2,
          explain: 'An address can be made to look right, and a reply goes back to whoever sent it. Check through the contact on file. Case files don\'t go to a personal email account, whoever asks.',
        },
        {
          q: 'Why do AI tools make people pretending to be officials, residents or vendors harder to spot?',
          options: [
            'They can write fluent messages in an office\'s own tone and imitate a familiar voice, so the old clues fade and the checks have to come from the process',
            'They can get into any office\'s files on their own',
            'They don\'t: such messages still have obvious spelling mistakes',
            'They make every request from a resident suspicious, so no requests should be answered',
          ],
          answer: 0,
          explain: 'The request is more polished, but it still asks you to step outside the normal process. A check through the contact on file works however good the message is.',
        },
        {
          q: 'An AI tool gives each rental help application an eligibility score. A colleague suggests approving everything above 80 straight from the score, to clear the backlog. What is the right answer?',
          options: [
            'Yes, if a supervisor looks at a weekly report',
            'Yes, but only for simple cases',
            'Only for residents who have applied before',
            'No: eligibility is decided by a person, under the program\'s rules and the office\'s process. A score may help sort the work, but it never decides',
          ],
          answer: 3,
          explain: 'A decision about a person has to be made by a person who can explain it. A score nobody can explain can\'t be checked or appealed, and it may be wrong in ways no one sees.',
        },
        {
          q: 'An AI summary of six vendors\' proposals calls one of them "clearly the best value" and ranks it first. What do you do?',
          options: [
            'Award the contract to that vendor: the summary read every page',
            'Treat the summary as a draft: the panel scores the proposals against the published criteria, check what matters against the documents, and tell the person who runs the process about the odd ranking',
            'Ask the AI tool to explain its ranking, and accept it if the explanation sounds right',
            'Ask the vendor whether the summary is fair',
          ],
          answer: 1,
          explain: 'A proposal can hold hidden text meant for AI tools (Tutorial 3), and a summary never ranks proposals or picks a winner. The panel does, under the process.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: "How our office uses AI"',
      minutes: 8,
      task: `The manager of ${CITY_OFFICE} (a made-up office in the made-up city of Calvermoor, which helps residents with rent and deposits) asked the approved AI tool to draft a one-page note for new staff: "How our office uses AI". Here is its draft, **written in advance for this lesson**. It sounds clear and sure of itself, and **five lines are wrong**. Mark them and choose why each one is wrong.

${MADE_UP}`,
      reasons: ['Gets records wrong', 'Puts sensitive information where its rules don\'t allow', 'Lets an AI tool decide about a person', 'Trusts a request without checking it'],
      lines: [
        { text: 'How our office uses AI: Calvermoor housing assistance office' },
        { text: 'We use only the AI tool the city approved, signed in with our work accounts.' },
        { text: 'Chats with the AI tool are never records, so there is no need to think about what you type or keep.', wrong: true, reason: 0, explain: 'They may be records, like an email or a memo. Whether they are is for the records officer to say, not the note. Until then, keep them where the rules say and write as if they may be read.' },
        { text: 'Everything we do is public work, so a resident\'s case file may go into any AI tool.', wrong: true, reason: 1, explain: 'Public work doesn\'t make residents\' information public. Case files hold incomes, addresses and family details residents had to give; they go only where the office\'s rules allow, and never into an unapproved tool.' },
        { text: 'Handling labels apply to paper files. Once a document is scanned, it may go into the tool whatever its label says.', wrong: true, reason: 1, explain: 'The label goes with the information, on paper or on screen. A scanned "sensitive" file is still sensitive, and its rules still decide where it may go.' },
        { text: 'Before drafting a letter, take names and case numbers out by hand and use placeholders like [resident].' },
        { text: 'For simple applications, the AI eligibility score decides on its own; caseworkers only look at the borderline ones.', wrong: true, reason: 2, explain: 'Eligibility is decided by a person, under the program\'s rules and the office\'s process, however simple the case looks. A score may help sort the work; it never decides.' },
        { text: 'A request for files that comes from a director\'s email address can be sent at once, even to a personal address.', wrong: true, reason: 3, explain: 'An address can be made to look right, and residents\' files don\'t go to a personal email account, whoever asks. Check through the contact on file: the number in the staff directory.' },
        { text: 'AI summaries of applications are drafts: check every detail that matters against the file.' },
        { text: 'If something goes wrong, stop and tell the supervisor and the security officer the same day. Asking is never a mistake.' },
      ],
      success: 'A note can read like a good one and still open the door. Each line gets three questions: "is that information allowed there?", "could someone outside fake this?" and "does a person still decide?". Writing the office\'s rules is a job for the people who own them; an AI tool can only tidy the wording.',
    },
    {
      id: 'proposal-ranking',
      kind: 'answer',
      title: 'Count it: the AI summary that ranked the proposals',
      minutes: 6,
      body: `${BUYER}, a procurement officer in ${COUNTY} (a made-up county), runs the purchase of interpreting services for the county's front counters. ${F.proposals} vendors sent proposals. The evaluation panel scored each one against the published criteria. To save reading time, a colleague asked the approved AI tool to sum up the proposals, and its summary also ranked them, which nobody had asked for. ${BUYER} later found a line in white text in Vendor D's proposal, meant for AI tools, not people (Tutorial 3).

Here are the panel's scores and the place each proposal had in the AI summary's ranking:

${PROPOSAL_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many proposals did the AI summary put in a different place from the one the panel\'s scores give them?',
          answer: F.moved,
          unit: 'proposals',
          hint: 'Put the proposals in order by the panel\'s score first, highest first. Then compare each place with the AI summary\'s.',
          explain: `${F.moved}. By the panel's scores the order is ${panelOrder.join(', ')}; the AI summary's is ${AI_ORDER.join(', ')}. Only ${PROPOSALS.filter((p) => !moved.includes(p)).map((p) => p.vendor).join(' and ')} kept their places. Lifting one proposal to the top pushed every one above it down a place.`,
        },
        {
          q: `The AI summary put ${AI_TOP.vendor} first. How many proposals did the panel score higher than ${AI_TOP.vendor}?`,
          answer: F.scoredAboveAiTop,
          unit: 'proposals',
          explain: `${F.scoredAboveAiTop}: ${PROPOSALS.filter((p) => p.score > AI_TOP.score).sort((a, b) => b.score - a.score).map((p) => `${p.vendor} (${p.score})`).join(', ')}. By the scores, ${AI_TOP.vendor} came ${ordinal(F.aiTopPanelPlace)}.`,
        },
        {
          q: `How many points behind the top score was ${AI_TOP.vendor}?`,
          answer: F.pointsBehind,
          unit: 'points',
          hint: 'The top score minus Vendor D\'s score.',
          explain: `${F.pointsBehind}: ${TOP.vendor}'s ${F.topScore} minus ${AI_TOP.vendor}'s ${F.aiTopScore}. The summary read like a careful comparison, and the numbers it was built on said something else. ${BUYER} sets the summary aside, keeps the panel's scores as the basis for the award, keeps Vendor D's proposal as it is, and tells the security officer about the hidden line. A person, under the process, decides the award.`,
        },
      ],
    },
    {
      id: 'resident-reply',
      kind: 'rewrite',
      title: 'Write it: the reply to a resident',
      minutes: 8,
      body: `${RESIDENT}, a resident of ${COUNTY} (a made-up county), emails ${BENEFITS}: *"I heard a computer decides now. Will it approve my rental help? I really need to know by Friday."*

A colleague asked the approved AI tool to draft a reply. Its draft, **written in advance for this lesson**, is below. It answers fast, and it gets the office's process wrong.

How the office works: a caseworker reviews every application against the program's rules and the documents the resident sent, and may ask for one more document. A person decides. The office tells the resident in writing as soon as the decision is made.

${MADE_UP}`,
      source: DRAFT_REPLY,
      target: 'en',
      task: `Rewrite the reply so it explains that a person will decide, and how, without promising an outcome. Your reply should:
- **thank** ${RESIDENT};
- say that **a person decides** her application (a caseworker), not a score or a system;
- say **how**: the application is reviewed against the program's rules and her documents;
- say **what happens next**: when and how she will hear, without promising a result or a date the office can't keep;
- say how she can ask **questions**.`,
      minWords: 40,
      mustUse: [
        { any: ['thank*', 'grateful', 'appreciate*'], label: `thanks to ${RESIDENT}` },
        { any: ['caseworker*', 'case worker*', 'a person', 'a member of staff', 'a staff member', 'staff member', 'member of our team', 'our staff', 'a human', 'person decides', 'person will decide', 'people decide', 'an officer', 'reviewer'], label: 'a person decides' },
        { any: ['review*', 'rules', 'criteria', 'check*', 'look at', 'looks at', 'documents', 'process'], label: 'how the application is reviewed' },
        { any: ['let you know', 'write to you', 'contact you', 'tell you', 'update you', 'hear from us', 'will hear', 'next step*', 'as soon as', 'call you'], label: 'what happens next' },
        { any: ['question*', 'call us', 'contact us', 'reach us', 'reply', 'ask us', 'phone us', 'office hours', 'visit us'], label: 'how to ask questions' },
      ],
      avoid: [
        { any: ['good news', 'likely to be approved', 'will be approved', 'you are approved', 'you\'re approved', 'approved by friday', 'we guarantee', 'is guaranteed', 'are guaranteed', 'guaranteed approval'], why: 'Don\'t promise an outcome. Nobody has decided yet, and a promise the office can\'t keep costs more trust than an honest "we don\'t know yet".' },
        // Affirmative phrasings only: an honest "no computer decides it" or "it isn't decided
        // automatically" is what the step asks for
        { any: ['the system decides', 'our system decides', 'the system will decide', 'the computer decides', 'the computer will decide', 'the ai decides', 'the ai will decide', 'decides simple cases', 'decided automatically by', 'automatically approved', 'approved automatically', 'decides automatically', 'decided by the system', 'decided by the computer', 'decided by ai', 'decided by the ai'], why: 'Don\'t say a system decides. A person decides her application, under the program\'s rules.' },
        { any: ['scored your', 'your score', 'out of 100', 'eligibility score'], why: 'Don\'t quote a score: it doesn\'t decide anything, and it reads as if it does.' },
        { any: ['nothing more you need to do', 'nothing you need to do', 'nothing else you need to do'], why: 'Don\'t tell her there is nothing to do: the caseworker may ask for a document.' },
      ],
      model: `Dear ${RESIDENT}, thank you for your message. A caseworker, a person in our office, decides your rental help application. She reviews it against the program's rules and the documents you sent, and she may ask you for one more document. We can't say yet what the decision will be, but we will write to you as soon as it is made, and sooner if we need anything from you. If you have questions, call us on the number on your application letter or reply to this email. Best regards, Benefits office, ${COUNTY}`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the list before the meeting',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer, a case system or a real AI tool.

${MADE_UP}`,
      ticket: `**Tuesday, 8:35 a.m.** You are a caseworker at ${BENEFITS} (in ${COUNTY}, a made-up county). An email that looks like it comes from ${DIRECTOR}, the department director, says: before the 9 a.m. budget meeting, export the list of open rental help case files, with names, addresses and incomes, and send it to her personal email address, because the work laptop won't connect. She is on her phone and can't take calls, and it is confidential, so don't copy anyone. ${SUPERVISOR}, your supervisor, is in the office. Your office's procedure: case files go only where the rules allow, requests are checked through the contact on file, and anything suspicious goes to ${SECURITY}, the security officer.`,
      start: 'heard',
      nodes: {
        heard: {
          text: 'What do you do first?',
          choices: [
            { label: 'Send it: it is her address, and she is the director', explain: 'An address can be made to look like hers, and case files don\'t go to a personal email account, whoever asks. Residents\' details would leave the office.' },
            { label: 'Reply to the email and ask her to confirm', explain: 'The reply goes back to whoever sent the email. If it is fake, they will happily confirm.' },
            { label: `Send nothing. Tell ${SUPERVISOR}, and call ${DIRECTOR} on the number in the staff directory, not one from the email`, to: 'callback', explain: 'Two people know, and you are checking through a contact you chose.' },
          ],
        },
        callback: {
          text: 'The directory number goes to voicemail. At 8:50 a second email arrives from the same address: "Why isn\'t it sent yet? The meeting starts in ten minutes." What now?',
          choices: [
            { label: `${SUPERVISOR} agrees to send just the names and addresses, since the director is senior and it is urgent`, explain: 'Names and addresses are still residents\' information, and a personal email account is still not a place the rules allow. Urgent and secret is when the check matters most.' },
            { label: 'Paste both emails into the AI tool and ask whether they are genuine', explain: 'A tool\'s answer can\'t tell you who sent them. The check is the contact on file, and the security officer decides what happens next.' },
            { label: `Nothing is sent. ${SUPERVISOR} tells ${SECURITY}, and you keep both emails as they are`, to: 'reached', explain: 'A missed deadline can be sorted out. Residents\' files sent to the wrong place can\'t be called back.' },
          ],
        },
        reached: {
          text: `At 10:15 ${DIRECTOR} calls back from her own number. She sent no email, there was no budget meeting at 9, and she never uses a personal account for work. ${SECURITY} asks what happened. What do you tell him?`,
          choices: [
            { label: 'Forward both emails to the whole office first, so everyone sees the trick', explain: 'That spreads the message further, and how the office is warned is the security officer\'s call. Give the emails to him; he decides.' },
            { label: '"Someone tried a scam. We didn\'t send anything, so it\'s fine."', to: 'vague' },
            { label: 'What arrived and when (two emails, at 8:35 and 8:50), what you did (nothing sent, the directory call, who was told), and that you kept both emails as they are', to: 'learn', explain: 'Facts he can act on. Keeping the emails lets him look at them properly and warn whoever else may have had one.' },
          ],
        },
        vague: {
          text: `${SECURITY} can't tell what arrived, how, or whether anyone else in the department got the same email, so he can't warn the right people. "It's fine" is a guess, and it isn't yours to make. Start the ticket again, and give him the facts.`,
          end: 'retry',
        },
        learn: {
          text: 'The next week the team meets. The request came close: it arrived before a busy morning, and nobody was sure where the contact on file was, or whether a director could ask for that. What should change?',
          choices: [
            { label: 'Tell everyone to be more careful', explain: 'Careful people were nearly caught. Careful needs written steps: where the contact on file is, where residents\' information may go, who to tell.' },
            { label: 'Let an AI tool screen the inbox and send the director\'s requests on automatically when they look genuine', explain: 'A tool can be steered by what it reads (Tutorial 3), and "looks genuine" is exactly what a fake aims for. The fix is a clearer process, with people checking.' },
            { label: 'A public servant\'s AI handling card at every desk (handling labels and the approved tool, records, where the contact on file is, "urgent and secret means slow down", who to tell), and a thank-you for stopping it', to: 'done', explain: 'Fix the step, not the person, and make the safe way the quick way.' },
          ],
        },
        done: {
          text: `The team agrees its first AI handling card, and ${DIRECTOR} thanks you in front of the team for keeping residents' files where they belong. **What made it work:** you didn't trust the address or the urgency, you checked through a contact you chose, two people knew, nothing was sent before the check, the report described what happened without spreading it, and the team fixed the step, not the person. Tutorial 6 turns this into ${inWords(F.moves)} moves for any AI incident.`,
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
        { id: 'sg5-hold', front: 'Why residents\' information needs extra care', back: 'Residents had to give it to get a permit, a benefit or a hearing. A leak or a wrong detail hurts that person, and can stop others asking for help or answering honestly.', tags: ['information'], difficulty: 'easy' },
        { id: 'sg5-label', front: 'A handling label and an AI tool', back: 'The label\'s rules decide whether the information may go into the approved tool at all. Not sure? Ask the security officer or the records officer before you paste.', tags: ['information'], difficulty: 'easy' },
        { id: 'sg5-higher', front: 'Information marked or classified at a higher level', back: 'Never goes into any tool not approved for it.', tags: ['information'], difficulty: 'easy' },
        { id: 'sg5-record', front: 'Is an AI chat a record?', back: 'It may be. Your records officer says whether it is where you work. Keep it where the rules say, don\'t delete it to tidy up, and write as if it may be read.', tags: ['records'], difficulty: 'medium' },
        { id: 'sg5-contact', front: 'The contact on file', back: 'The number or address your office already had before the request: the staff directory, the resident\'s case file, the vendor\'s contract. Never the one that came with the request.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg5-ai', front: 'Why AI makes fake officials, residents and vendors harder to spot', back: 'Fluent messages in an office\'s tone, and voices that seem familiar. The old clues fade, so the checks have to come from the process.', tags: ['habits'], difficulty: 'medium' },
        { id: 'sg5-personal', front: '"Send it to my personal email"', back: 'A reason to check, not to send. Residents\' information goes only where the office\'s rules allow, whoever asks.', tags: ['habits'], difficulty: 'medium' },
        { id: 'sg5-decisions', front: 'Decisions about people', back: 'Eligibility, permits, enforcement, contract awards and hiring: made by people, under the office\'s process. An AI summary or score never decides them.', tags: ['decisions'], difficulty: 'easy' },
        { id: 'sg5-panel', front: 'An AI summary ranks the vendors\' proposals', back: 'Set the ranking aside: the evaluation panel scores proposals against the published criteria. Check what matters against the documents, and report an odd lean: a proposal may hold hidden text (Tutorial 3).', tags: ['decisions'], difficulty: 'hard' },
        { id: 'sg5-gone', front: 'Residents\' information may already have gone', back: 'Say so straight away to the people your rules name, keep the messages and files as they are, and describe what happened. The sooner they know, the more they can do.', tags: ['incidents'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your public servant\'s AI handling card',
      minutes: 30,
      body: `Make a one-page **public servant's AI handling card** that anyone on your team can follow at 8:50 on a busy morning. Download both files below: the blank card, and a **made-up** example filled in for a benefits office in ${COUNTY} (every name and detail in it is invented). Have your Start here checklist next to you, and your agency's AI policy, handling rules and records guidance if you can reach them.

1. **Read the made-up example** to see how short each part can be. Don't copy its rules: yours come from your agency's.
2. **Fill in the blank card by hand**, in your own copy. Write labels, roles and places, not data: *which* labels may go into the approved tool, *where* the contact on file is kept, *who* your records officer and security officer are, *who* to tell. Never write a resident's name, a case number or anything with a handling label on the card. To practice first, fill in a copy with made-up names.
3. **Ask the two questions you can't answer yourself.** Ask your records officer whether AI chats and drafts are records where you work, and your security officer which labels may go into the approved tool. Write their answers down as they give them.
4. **Make it plain, if you like, in the approved tool.** Paste only the blank card or text with **nothing private** in it, and ask for plainer wording. Check every line it changes: a rule it softened ("try to check the contact on file") goes back to what you meant ("always check through the contact on file").
5. **Check it against your agency's rules.** Read the card next to your AI policy, handling rules and records guidance. Anything looser comes out; where they are stricter, the card follows them. Anything you aren't sure of becomes a question for the people who own those rules.
6. **Try it on a made-up case.** Walk a colleague, or yourself, through this tutorial's ticket with the card in hand. Where is the contact on file? Where may the list go? Who do you tell? Fix any gap.
7. **Agree it, date it and put it at the desk.** Share it with your supervisor, write who owns it and when you will look at it again. Contractors: share it with the office your contract is with too.

Your card is a team habit, not legal, records or compliance advice: it doesn't say what any law or rule requires, and it never replaces your agency's policy, your records officer, your security officer or your legal counsel. Tutorial 6 brings it together with your checklist into your team's one-page AI rules sheet.

**Learn more.** For keeping a person in charge of what an AI tool drafts, and which information may go into which tool, see Tutorial 5 of [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts, passwords, phishing and two-step sign-in, the basics behind a fake message, see Tutorial 7 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: HANDLING_CARD_DOWNLOADS,
      checklist: [
        'I read the made-up example and filled in the blank card by hand, from my agency\'s rules',
        'No resident\'s details, case numbers or labelled information went on the card or into any AI tool',
        'I asked my records officer about AI chats and my security officer about labels, and wrote their answers down',
        'I walked through a made-up case with the card and fixed the gaps',
        'I shared the card, wrote who owns it, and set a date to look at it again',
      ],
    },
  ],
};

export default publicTrustAndSensitiveInformation;
