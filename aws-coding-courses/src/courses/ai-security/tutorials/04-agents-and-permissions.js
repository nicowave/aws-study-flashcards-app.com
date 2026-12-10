// Tutorial 4: AI agents and their permissions, in plain words. What an agent is (an AI tool
// connected to other tools so it can act: send email, edit files, browse, book, pay), why
// a mistake becomes an action, OWASP's "excessive agency" and its three causes (too many
// functions, too many permissions, too much autonomy), and the safe limits: the job in one
// sentence, least privilege, read-only first, a person approves anything that can't be
// undone or leaves the team, its own account and a log, real limits in the systems rather
// than instructions in a prompt, and start small, then widen. Approvals that mean something
// (automation bias makes a click into a rubber stamp), and what to do when an agent does
// something nobody approved. Practice: a quiz, a permission list to trim and a pilot's
// numbers (answer), an AI-proposed agent setup that asks for far too much (spot), a work
// ticket (setting up an agent to sort a shared inbox), the setup request written properly
// (rewrite), and flashcards. Build it: list what your approved tool's connections can do,
// whether it asks first and keeps a log, and fill in an agent setup card for a made-up job.
//
// Teaching defence only: no step asks the learner to connect a tool, change a permission
// their employer manages, or test whether an agent can be tricked. They look, write down
// and ask.
//
// Facts (all read on 2026-12-10; cited in each step's sources). genai.owasp.org could not be
// reached from this session, so the OWASP text was read on 2026-12-10 in the OWASP project's
// own source for those pages (github.com/OWASP/www-project-top-10-for-large-language-model-
// applications, 2_0_vulns/LLM06_ExcessiveAgency.md and LLM01_PromptInjection.md); re-read
// the genai.owasp.org pages themselves when they can be reached. NIST AI 600-1 could not be
// read today, so this tutorial states nothing from it: automation bias is a back-reference
// to Tutorial 1, which cites NIST.
// - OWASP LLM06:2025 Excessive Agency: an LLM-based system is often given "the ability to
//   call functions or interface with other systems via extensions (sometimes referred to
//   as tools, skills or plugins by different vendors) to undertake actions"; the choice of
//   which extension to call "may also be delegated to an LLM 'agent'". Excessive Agency
//   "enables damaging actions to be performed in response to unexpected, ambiguous or
//   manipulated outputs from an LLM"; triggers include "hallucination/confabulation" and
//   "direct/indirect prompt injection". Root cause: "excessive functionality; excessive
//   permissions; excessive autonomy". Examples: an extension chosen to read documents that
//   "also includes the ability to modify and delete documents"; an extension "trialled
//   during a development phase and dropped" that "remains available"; an extension that
//   reads the current user's documents "with a privileged account that has access to files
//   belonging to all users"; an extension that "performs deletions without any confirmation
//   from the user". Prevention: minimize extensions, minimize extension functionality (a
//   mailbox summariser "may only require the ability to read emails"), minimize extension
//   permissions, execute extensions in the user's context "with the minimum privileges
//   necessary", "require a human to approve high-impact actions before they are taken",
//   and complete mediation: "Implement authorization in downstream systems rather than
//   relying on an LLM to decide if an action is allowed or not." These "will not prevent
//   Excessive Agency, but can limit the level of damage": logging and monitoring, and
//   rate-limiting. Example scenario: a mailbox assistant that only needs to read, whose
//   plugin can also send, tricked by an incoming email into forwarding sensitive
//   information; avoided by a read-only extension and scope, and by "requiring the user to
//   manually review and hit 'send' on every mail drafted" ("could be avoided by" any of
//   the three, "and/or").
// - OWASP LLM01:2025 Prompt Injection, mitigations 4 and 5: "Restrict the model's access
//   privileges to the minimum necessary for its intended operations"; "Implement
//   human-in-the-loop controls for privileged operations to prevent unauthorized actions."
// Re-read them when editing this tutorial.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answer was written in advance for this lesson; no live AI runs on the site.

const READ = '2026-12-10';
const SRC = {
  agency: { title: 'OWASP Gen AI Security Project: LLM06:2025 Excessive Agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', checked: READ },
  injection: { title: 'OWASP Gen AI Security Project: LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', checked: READ },
};

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

// The made-up pantry's shared inbox: what the AI assistant's setup screen asks for, and
// whether the job (read new email, label it by topic, draft a reply for a person to send)
// needs it. The answer step and the ticket use this list.
const JOB = 'Read new email in the shared help@ inbox, label each one by topic, and draft a reply from the standard-answers document for a person to check and send.';
export const PERMISSIONS = [
  { what: 'Read email in the shared help@ inbox', needed: true },
  { what: 'Add and change labels in the help@ inbox', needed: true },
  { what: 'Create draft replies in the help@ inbox', needed: true },
  { what: 'Read the one "standard answers" document', needed: true },
  { what: 'Send email from help@', needed: false, why: 'a person sends every reply' },
  { what: 'Delete email in help@ for good', needed: false, why: 'sorting never needs deleting' },
  { what: 'Forward email to any address outside the pantry', needed: false, why: 'nothing in the job leaves the pantry' },
  { what: 'Read every staff and volunteer inbox', needed: false, why: 'the job is one shared inbox' },
  { what: 'Read, edit and delete every file on the shared drive', needed: false, why: 'it needs one document, read only' },
  { what: 'Read and edit the household records (names, addresses, household details)', needed: false, why: 'drafting a reply doesn\'t need them' },
  { what: 'Change calendar entries for all staff', needed: false, why: 'nothing in the job is about meetings' },
  { what: 'Make payments with the pantry\'s card', needed: false, why: 'nothing in the job costs money' },
];

// The two-week pilot: how many emails the agent labelled, how many labels a person changed,
// and the team's rule for widening anything (corrections under this share, two weeks running)
const PILOT = { labelled: 180, corrected: 27, widenUnderPercent: 5 };

export const FACTS = {
  owaspCauses: 3,
  permissionsOffered: PERMISSIONS.length,
  permissionsNeeded: PERMISSIONS.filter((p) => p.needed).length,
  permissionsToRemove: PERMISSIONS.filter((p) => !p.needed).length,
  pilotLabelled: PILOT.labelled,
  pilotCorrected: PILOT.corrected,
  pilotCorrectedPercent: Math.round((PILOT.corrected / PILOT.labelled) * 1000) / 10,
  widenUnderPercent: PILOT.widenUnderPercent,
  // Corrections must stay below this count (5% of 180) before the team widens anything
  widenUnderCount: (PILOT.labelled * PILOT.widenUnderPercent) / 100,
};

const permissionTable = [
  '| # | The setup screen asks for |',
  '|---|---|',
  ...PERMISSIONS.map((p, i) => `| ${i + 1} | ${p.what} |`),
].join('\n');

// The build step's download: one card per agent, filled in before anyone connects it
const CARD = `AI AGENT SETUP CARD
(One card per agent. Fill it in before anything is connected, and
keep it with your team's AI rules sheet from Tutorial 5.)
Practice first on a MADE-UP job: no real names or details on this card.

1. The job, in one sentence:
   ______________________________________________________________

2. What it may do (only what the job needs):
   Read:   ______________________________________________________
   Write or draft (stays inside the team): ______________________
   Act (send, delete, pay, book, publish, change records): ______
   Everything else the setup screen offers: OFF.

3. What a person approves, every time, before it happens:
   [ ] anything that leaves the team (email, posts, messages)
   [ ] anything that can't be undone (delete, pay, submit)
   [ ] anything that changes records about people
   Who approves: ________________________________________________

4. Its own account:
   Account name: _______________ (not mine, not a shared admin one)
   Set up and switched off by: __________________________________

5. Its log:
   Where we can see what it did: ________________________________
   Who reads the log, and how often: ____________________________

6. Real limits, set in the systems (not instructions in its prompt):
   ______________________________________________________________

7. Start small:
   Pilot on: ______________________ for ______ weeks
   We widen only when: __________________________________________
   Each new permission is agreed by: ____________________________

8. If it does something nobody approved:
   Pause it (if I am allowed to), keep the log as it is, and tell:
   ______________________________________________________________
`;

const agentsAndPermissions = {
  slug: 'agents-and-permissions',
  number: 4,
  title: 'AI agents and permissions: safe limits for AI that acts',
  situation: 'Your team wants an AI assistant to sort the shared inbox. Its setup screen offers an "Allow all" button. What should it really be allowed to do, and who stays in charge?',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['what an AI agent is', 'excessive agency and its three causes', 'least privilege and read-only first', 'approvals that mean something', 'start small, then widen'],
  aws: [],
  overview: 'What changes when an AI tool can act, the three ways it gets more power than its job needs, and the limits that keep a person in charge: only the access the job needs, read-only first, a person approves what can\'t be undone or leaves the team, its own account and a log, and a small start.',
  steps: [
    {
      id: 'what-an-agent-is',
      kind: 'read',
      title: 'When an AI tool can act',
      minutes: 5,
      body: `In Tutorial 1 you met **AI agents** in one line. This tutorial is about keeping them safe.

**A tool that writes, and a tool that acts.** Most AI tools write: you ask, they answer, and **you** decide what to do with the answer. An **AI agent** is an AI tool **connected to other systems** so it can do things itself: send an email, file a document, update a spreadsheet, browse a website, book a room, pay an invoice. Often it also decides the next step on its own: read the email, choose a label, draft a reply, move on to the next one.

The connections go by many names: **connections**, **extensions**, **plugins**, **tools**, **skills**, **apps**. OWASP, the security nonprofit you met at the start of this course, notes that different makers use different words for the same idea. Whatever the name, each connection gives the AI tool a new **ability**, and each ability comes with **permissions**: what it may read, change, send or delete, and where.

**Why this changes the risk.** A writing tool that gets something wrong gives you a wrong draft. You read it, you catch it, nothing happens. An agent that gets something wrong can **act on the mistake** before anyone reads anything: the email is sent, the file is gone, the payment is made.

And agents get things wrong for the same reasons any AI tool does:
- **A confident wrong answer.** It misreads a request, or makes something up (confabulation, from Tutorial 1).
- **A trick in what it reads.** An email or web page carries an instruction meant for the AI (prompt injection, from Tutorial 3). A writing tool can only put that instruction into a summary. An agent may **carry it out**.

OWASP lists both as common triggers of the risk this tutorial is about. You can't make an AI tool that never misreads and never gets tricked. What you **can** decide is how much harm a mistake is able to do. That depends on three things you control: what the agent is **able** to do, what it is **allowed** to touch, and whether a **person** looks before it acts.

**Who this is for.** You may never set up an agent yourself. But you may be asked to approve one, use one, or say what it should be allowed to do. That is a decision for people, and this tutorial gives you the questions to ask.`,
      sources: [SRC.agency],
    },
    {
      id: 'too-much-agency',
      kind: 'read',
      title: 'Excessive agency: more power than the job needs',
      minutes: 5,
      body: `OWASP calls the danger **excessive agency**: an AI tool able to take damaging actions when its output is unexpected, unclear or manipulated. Whatever made the tool go wrong, the harm depends on how much it can do. OWASP names three causes. In plain words, with office examples:

**1. Too many functions.** The agent has abilities its job never uses.
- An assistant meant to **read** documents is connected with an extension that can also **edit and delete** them, because that was the extension on offer.
- A connection someone **tried out** months ago and stopped using is still switched on.

**2. Too many permissions.** Its abilities reach further than the job.
- An assistant that should read **your** files signs in with an account that can see **everyone's** files.
- An assistant that only needs **one** folder can open the whole shared drive.

**3. Too much autonomy.** It acts without a person approving.
- It deletes, sends or pays **without asking anyone first**.

Notice that none of the three is about the AI being clever or not. They are **setup choices**, made by people, often in a hurry ("just allow everything so it works"). That is good news: people can make better ones.

**What OWASP recommends to prevent it,** in plain words:
- **Fewer connections:** only the ones the job needs.
- **Fewer functions in each:** a mailbox assistant that sums up email needs to **read** email, not send or delete it.
- **Fewer permissions:** the least access that does the job.
- **The person's own limits:** when it acts for someone, it can do no more than that person may, and only what the task needs.
- **A person approves high-impact actions** before they happen.
- **Real locks in the systems:** the system the agent connects to decides what is allowed, not the AI.

**What limits the damage** when something slips through: a **log** of what the agent did, read by someone, and **a cap on how many actions** it can take in an hour, so a mistake is noticed before it repeats a thousand times. OWASP is clear that these two don't prevent the problem. They make it smaller and easier to spot.

**OWASP's own example, retold.** A personal assistant sums up incoming email. Summing up needs only reading, but its plugin can also send. A crafted email tricks it into searching the mailbox for sensitive information and forwarding it to an outsider. OWASP says any one of these could have avoided it: a read-only plugin, read-only access, or a person who reviews and presses **Send** on every email it drafts.`,
      sources: [SRC.agency],
    },
    {
      id: 'safe-limits',
      kind: 'read',
      title: 'Safe limits, in the order you set them',
      minutes: 5,
      body: `Six habits for anyone who sets up, approves or uses an agent, in order.

**1. Write the job in one sentence.** *"Read new email in the shared inbox, label it by topic, and draft a reply for a person to send."* Judge every permission against that sentence. No sentence, no agent.

**2. Least privilege.** Give the agent **only the access its job needs**, and nothing "in case it's useful later". Security people call this **least privilege**. On a setup screen with an **Allow all** button, it means unticking most of the list.

**3. Read-only first.** If the job can be done by reading and **drafting** for a person, start there. A draft that stays inside the team can be caught before it harms anyone. A read-only agent can still be tricked into a wrong summary or draft, but it has far fewer ways to do harm.

**4. A person approves what matters.** Every time, before it happens, for anything that:
- **leaves the team:** an email, a message, a post, a form sent to a client, a member, a patient or the public;
- **can't be undone:** deleting for good, paying, submitting, signing;
- **changes records about people:** their case, their account, their benefits, their pay.

**5. Its own account, and a log.** The agent signs in with **its own account**, set up by the people who manage accounts, never with yours and never with a shared admin login. Its actions are recorded under its own name, and it can be switched off without locking anyone out. Someone reads the **log** of what it did, on a set day.

**6. Start small, then widen.** Begin with one inbox, one folder, one kind of task, for a few weeks. Count how often a person had to fix its work. Widen **one permission at a time**, only when the numbers are good, and only with the agreement of the person who owns your team's AI rules.

**One trap: an instruction is not a lock.** It is tempting to give the agent everything and add an instruction: *"Never delete anything. Never pay more than $500."* That line is a request, not a limit. A misreading or a hidden instruction in an email can override it. OWASP's advice is to put the limits in **the systems the agent connects to**: if it must never delete, it has no permission to delete. If it must never pay more than a set amount, the payment system refuses it. Let the systems say no, not the AI.

**For your team lead:** *"Only what the job needs, it drafts and we decide, its own account and a log, and a small start."*`,
      sources: [SRC.agency, SRC.injection],
    },
    {
      id: 'real-approval',
      kind: 'read',
      title: 'Approvals that mean something, and when an agent goes wrong',
      minutes: 4,
      body: `"A person approves it" only protects you if the person really looks.

**The rubber stamp.** Picture an agent that asks for approval forty times a day, and is right thirty-nine times. By the second week the approver clicks **Approve** without reading. This is the **automation bias** you met in Tutorial 1: too much deference to an automated system, so its work gets less checking than it needs. An approval nobody reads is not an approval.

**Make approvals worth reading:**
- **Fewer, bigger moments.** Ask for approval where it matters (what leaves the team, what can't be undone), not for every small step. Too many prompts train people to stop reading.
- **Show what will happen.** The approval should show the real thing: the email as it will go out, the amount and who gets paid, the file that will be deleted. Not *"The assistant wants to continue. Allow?"*
- **One action, one approval.** Avoid **"approve all"** or **"don't ask again"** for actions that leave the team or can't be undone.
- **The right person.** Whoever approves must know enough to judge it, and have time to.

**When an agent does something nobody approved.** It happens: a reply goes out that shouldn't have, files are moved, a label hides urgent emails. What to do:
1. **Stop it.** Pause the agent or switch off its connection, if your team's rules let you. If they don't, ask the person who can, straight away.
2. **Keep the evidence.** Don't delete its log, the emails or the files it touched. The people who look into it will need them.
3. **Tell the right person, quickly,** with the facts: which agent, what it did, when, what you have done since.
4. **No blame for reporting.** The setup choices were made by people together. Tutorial 5 covers what to do when something goes wrong, in more detail.

**And then fix the setup, not just the mistake.** Ask which limit would have stopped it: a permission it didn't need, an approval it skipped, a log nobody read. Change that, and write it on the agent's setup card.`,
      sources: [SRC.agency],
    },
    {
      id: 'name-it',
      kind: 'quiz',
      title: 'Quiz: agents, permissions and approvals',
      minutes: 6,
      questions: [
        {
          q: 'Which of these is an AI agent?',
          options: [
            'An AI tool that drafts a letter, which you copy into an email yourself',
            'An AI tool connected to the team calendar that books meeting rooms on its own',
            'A spell checker that underlines mistakes',
            'An AI tool that answers questions about a document you pasted in',
          ],
          answer: 1,
          explain: 'It is connected to another system and acts there itself. The others write or check, and a person does whatever happens next.',
        },
        {
          q: 'A hospital billing office connects an AI tool to sum up its queue of billing questions. The extension it chose can also issue refunds. Which cause of excessive agency is this?',
          options: [
            'Too much autonomy',
            'Prompt injection',
            'Confabulation',
            'Too many functions: an ability the job never uses',
          ],
          answer: 3,
          explain: 'Summing up needs reading. Refunds are a function the job doesn\'t use, so it shouldn\'t be there at all, whether or not anyone approves.',
        },
        {
          q: 'A city council\'s planning team wants an agent that lists which applications are missing documents. Which access fits the job?',
          options: [
            'Read access to the applications, and drafts of reminder emails for a person to send',
            'Full access to the planning system, so it can fix missing documents itself',
            'The team leader\'s own login, since she can see everything',
            'Permission to email applicants directly, to save time',
          ],
          answer: 0,
          explain: 'Least privilege, read-only first: it can find what is missing and draft a reminder, and a person decides what goes out.',
        },
        {
          q: 'An agent helps a lender\'s loan team. Which of its actions should a person approve every time, before it happens?',
          options: [
            'Sorting incoming applications into folders by type',
            'Writing a first draft of a summary for the team',
            'Sending a decision letter to an applicant',
            'Reading the team\'s checklist of required documents',
          ],
          answer: 2,
          explain: 'The letter leaves the team, can\'t be unsent, and is about a person\'s money. The others stay inside the team and can be fixed.',
        },
        {
          q: 'To save setting up a new account, an agent signs in with a shared admin account. What is the problem?',
          options: [
            'None, as long as the agent is told to be careful',
            'It has far more access than its job, and afterwards nobody can tell its actions from people\'s',
            'Admin accounts make the AI tool slower',
            'It only matters if the agent can browse the web',
          ],
          answer: 1,
          explain: 'An admin account can reach everything, and its log mixes the agent with everyone else who uses it. Its own account gives it exactly what it needs and a record under its own name.',
        },
        {
          q: 'A colleague suggests: "Give the agent full access to the drive, and add \'never delete anything\' to its instructions." Is that enough?',
          options: [
            'Yes: AI tools always follow their instructions',
            'Yes, if the instruction is written in capital letters',
            'Only if the drive has a recycle bin',
            'No: an instruction is a request, not a lock; take away the permission to delete in the drive itself',
          ],
          answer: 3,
          explain: 'A misreading or a hidden instruction in what it reads can override its instructions. If it must never delete, the drive should not let it.',
        },
        {
          q: 'An approver clicks Approve on about forty agent requests a day without reading them. What is happening, and what helps?',
          options: [
            'Automation bias: ask for approval only where it matters, and show exactly what will happen',
            'Nothing: if the agent is usually right, approving quickly is fine',
            'Prompt injection: switch the agent off for good',
            'Too many functions: give the approver more permissions',
          ],
          answer: 0,
          explain: 'Too many prompts train people to stop reading. Fewer, clearer approvals, each showing the real email, amount or file, keep the person in charge.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: an agent setup that asks for too much',
      minutes: 8,
      body: MADE_UP,
      task: `Bea runs client events at Velmarra Events, a made-up events agency. She asked her approved AI tool to propose a setup for an agent that **collects venue quotes for each client event, puts them side by side in one comparison sheet, and drafts a follow-up when a quote leaves out the price**. Here is its proposal, **written in advance for this lesson**. It sounds helpful throughout, and **five lines are wrong**. Mark them and choose why each one is wrong.`,
      reasons: ['Asks for access the job doesn\'t need', 'Lets it act without a person approving', 'Leaves nothing real to check or limit what it does'],
      lines: [
        { text: 'Job: collect venue quotes for each client event, put them side by side in one comparison sheet, and draft a follow-up when a quote leaves out the price.' },
        { text: 'Give it read access to the venue-quotes folder, where suppliers\' quotes are saved.' },
        { text: 'Give it edit access to the comparison sheet only, so it can fill in the rows.' },
        { text: 'Also give it full access to the whole shared drive, in case it needs something else later.', wrong: true, reason: 0, explain: 'The job needs one folder to read and one sheet to edit. "In case it needs something later" is how agents end up with far more than their job: if a later job needs more, add it then, on purpose.' },
        { text: 'Sign it in with Bea\'s own account: she already has access to everything it could need, so there\'s no extra account to set up.', wrong: true, reason: 0, explain: 'Bea\'s account reaches her email, her files and everything else she can open: far more than the job. It would also act in Bea\'s name, so nobody could tell her actions from the agent\'s. It needs its own account, with only the job\'s access.' },
        { text: 'Let it reply to venues from Bea\'s email to accept the best quote, without asking first, so you never lose a date.', wrong: true, reason: 1, explain: 'Accepting a quote leaves the team and commits the agency, and it can\'t be unsent. The job is comparing quotes and drafting follow-ups. A person reads and sends each email.' },
        { text: 'Draft emails to venues that left out a price, for a person to check and send.' },
        { text: 'If there are venues you never want it to contact, list them in its instructions: that works as well as a permission setting.', wrong: true, reason: 2, explain: 'An instruction is a request, not a lock. A misreading or a hidden instruction in a quote can override it. Real limits go in the systems: here, the agent sends nothing at all, so there is nothing to forbid.' },
        { text: 'You can turn off its activity log to keep things simple; I will tell you what I did at the end of each day.', wrong: true, reason: 2, explain: 'The agent\'s own report is a claim, not a record, and it can be wrong. The log is how a person checks what it really did, and finds out quickly when something goes wrong. Keep it on, and have someone read it.' },
        { text: 'Start with one client event, and look at what it did before giving it any more work.' },
      ],
      success: 'Notice that every wrong line was offered as a convenience: in case, no extra account, faster, simpler. That is how excessive agency usually arrives. The right setup is short: one folder to read, one sheet to edit, drafts for a person, its own account, a log someone reads, and a small start.',
      sources: [SRC.agency],
    },
    {
      id: 'trim-the-list',
      kind: 'answer',
      title: 'Work it out: trim the list, then read the pilot',
      minutes: 6,
      body: `Oddingrove Community Pantry, a made-up food pantry, wants an AI assistant on its shared help@ inbox. Its job, in one sentence: *"${JOB}"*

The assistant's setup screen asks for these permissions, with an **Allow all** button at the bottom:

${permissionTable}

${MADE_UP}`,
      questions: [
        {
          q: `How many of the ${FACTS.permissionsOffered} permissions does the job need?`,
          answer: FACTS.permissionsNeeded,
          hint: 'Read the job sentence again: reading, labelling, drafting, and where the drafts come from.',
          explain: `${FACTS.permissionsNeeded}: read the inbox, change labels, create drafts, and read the one standard-answers document so the drafts say the right thing. Everything else is outside the job.`,
        },
        {
          q: 'How many permissions should be switched off?',
          answer: FACTS.permissionsToRemove,
          explain: `${FACTS.permissionsToRemove}, two thirds of the list. ${PERMISSIONS.filter((p) => !p.needed).map((p) => `${p.what}: ${p.why}.`).join(' ')} Allow all would have given it every one of them.`,
        },
        {
          q: `After two weeks, the log shows the assistant labelled ${PILOT.labelled} emails, and a person moved ${PILOT.corrected} of them to a different label. What percentage did a person correct?`,
          answer: FACTS.pilotCorrectedPercent,
          unit: '%',
          hint: 'Corrected divided by labelled, times 100.',
          explain: `${FACTS.pilotCorrectedPercent}%: ${PILOT.corrected} divided by ${PILOT.labelled}. Three emails in twenty ended up in the wrong place: good to know before anyone trusts its labels without looking.`,
        },
        {
          q: `The pantry's rule: widen nothing until corrections stay under ${PILOT.widenUnderPercent}% for two weeks in a row. With ${PILOT.labelled} emails in two weeks, corrections must stay below what number?`,
          answer: FACTS.widenUnderCount,
          hint: `${PILOT.widenUnderPercent}% of ${PILOT.labelled}.`,
          explain: `${FACTS.widenUnderCount}: ${PILOT.widenUnderPercent}% of ${PILOT.labelled}. At ${PILOT.corrected}, the assistant stays as it is: the team improves the labels and the standard answers, and counts again.`,
        },
      ],
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: an AI assistant for the shared inbox',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**Tuesday morning.** You coordinate operations at Oddingrove Community Pantry, a made-up food pantry. Rosalind, who runs the volunteers, is excited: "The new AI assistant can connect to the help@ inbox! The setup screen has an **Allow all** button. Can you click it so we can start today? We\'re drowning in email."',
      start: 'allow',
      nodes: {
        allow: {
          text: 'The **Allow all** button is right there. What do you do first?',
          choices: [
            { label: 'Click Allow all: the tool is approved, so everything in it must be fine', explain: 'Approving a tool is not approving every permission it asks for. Allow all would give it sending, deleting, payments and the household records, for a job that needs none of them.' },
            { label: 'Ask Rosalind what exactly the assistant should do, in one sentence', to: 'job', explain: 'Every permission is judged against the job. Without the job, there is no way to say what it needs.' },
          ],
        },
        job: {
          text: 'Rosalind thinks for a moment. Which sentence do you write down as the job?',
          choices: [
            { label: '"Handle the inbox for us."', explain: 'Too vague to judge anything by: "handle" could mean read, reply, delete or forward. A vague job is how agents end up with every permission.' },
            { label: '"Read new email, label it by topic, and draft a reply from our standard answers for a person to check and send."', to: 'perms', explain: 'Clear and small: reading, labelling, drafting. A person sends.' },
          ],
        },
        perms: {
          text: 'You go through the setup screen together. Rosalind asks: "Can we leave **Send** on? Some people wait days for an answer."',
          choices: [
            { label: 'Leave Send on, but only for replies marked urgent', explain: 'Urgent replies are the ones that most need a person to read them. If speed is the problem, the assistant can put urgent emails at the top of the list for a volunteer.' },
            { label: 'Turn off everything except reading, labelling, drafting and the standard-answers document. A volunteer sends.', to: 'account', explain: 'Least privilege and read-only first. The drafts still save the volunteers most of the typing.' },
          ],
        },
        account: {
          text: 'Next, the setup screen asks which account the assistant should sign in with. Kwame, the volunteer who manages the pantry\'s accounts, is on the call. What do you choose?',
          choices: [
            { label: 'Your own account: you can see help@ already', explain: 'Your account reaches your own email and files too, and everything the assistant does would look like you did it. If something went wrong, nobody could tell.' },
            { label: 'The pantry\'s shared admin account, so it never runs into a locked door', explain: 'An admin account can reach everything, including the household records. The locked doors are the point.' },
            { label: 'Its own account, set up by Kwame, with access to help@ and the one document only', to: 'pilot', explain: 'Its own name in the log, exactly the job\'s access, and Kwame can switch it off without locking anyone out.' },
          ],
        },
        pilot: {
          text: 'It is connected. Rosalind asks: "When can it start sending the replies itself?" What do you agree?',
          choices: [
            { label: 'Next week, if the first few drafts look good', explain: 'A few good drafts say little. Agree on what you will count and for how long first.' },
            { label: 'Drafts only for two weeks. Kwame and Rosalind read the log each Friday and count the corrections. Then the team decides together, with the person who owns the AI rules.', to: 'review', explain: 'Start small, measure, then widen one step at a time, on purpose.' },
          ],
        },
        review: {
          text: `Two weeks later the log shows ${FACTS.pilotCorrected} of ${FACTS.pilotLabelled} labels were corrected, and one draft promised a delivery the pantry doesn't make. A volunteer caught it before sending. Rosalind says: "It's mostly right. Let's turn on Send." What now?`,
          choices: [
            { label: 'Turn on Send for everything: mostly right is good enough', to: 'rushed' },
            { label: 'Stay on drafts. Fix the standard-answers document, tell the person who owns the AI rules about the wrong promise, and count again in two weeks.', to: 'done', explain: 'The volunteer who caught the wrong promise is the reason it went nowhere. The numbers say not yet.' },
          ],
        },
        rushed: {
          text: 'Three days later the assistant sends a family a promise of a home delivery the pantry doesn\'t make. Nobody read it first. The family waits at home all day. Start the ticket again: the pilot was telling you something.',
          end: 'retry',
        },
        done: {
          text: 'The drafts get better as the standard answers improve, the volunteers spend their time on the replies instead of the typing, and every reply is still read by a person. **What made it work:** the job in one sentence, only what it needed, its own account, a log someone read, and numbers before widening.',
          end: true,
        },
      },
      sources: [SRC.agency],
    },
    {
      id: 'setup-request',
      kind: 'rewrite',
      title: 'Write it: the setup request, done properly',
      minutes: 6,
      body: `Before the call with Kwame, Rosalind drafted this request. Rewrite it so Kwame knows exactly what to set up.

${MADE_UP}`,
      source: 'Hi Kwame, please connect the AI assistant to help@ with full access so it can handle the inbox and reply automatically. Use my login so it can see everything it needs. Thanks!',
      target: 'en',
      task: `Write two to five sentences that:
- say the **job**: read new email, **label** it, and **draft** replies;
- say that **a person sends** (or approves) every reply;
- ask for **its own account**, not anyone's login;
- ask for a **log** someone reads;
- say you will **start small** (a pilot, a few weeks) before widening anything.`,
      minWords: 30,
      mustUse: [
        { any: ['label*', 'sort*', 'triage*', 'categori*', 'tag*'], label: 'the job: label or sort the email' },
        { any: ['draft*'], label: 'it drafts replies' },
        { any: ['person sends', 'volunteer sends', 'we send', 'i send', 'someone sends', 'we will send', 'we\'ll send', 'a person send*', 'staff send*', 'approve*', 'approval', 'review*', 'check* and send*', 'read* and send*', 'person check*', 'volunteer check*', 'someone check*', 'we check*', 'before it goes out', 'before they go out', 'send them ourselves', 'send it ourselves', 'manually', 'human'], label: 'a person sends or approves every reply' },
        { any: ['own account', 'its own login', 'separate account', 'dedicated account', 'account of its own', 'own login', 'own sign-in', 'own user*', 'service account'], label: 'its own account' },
        { any: ['log', 'logs', 'logged', 'logging', 'activity log*', 'audit*', 'activity record', 'record of what it', 'history of what it'], label: 'a log' },
        { any: ['pilot', 'start small', 'two weeks', 'few weeks', 'trial', 'first weeks', 'for now', 'to start', 'to begin'], label: 'start small before widening' },
      ],
      avoid: [
        { any: ['use my login', 'using my login', 'use my account', 'using my account', 'with full access', 'give it full access', 'handle the inbox', 'see everything it needs'], why: 'Ask for only what the job needs, drafts for a person to send, and an account of its own, not the request as it was.' },
      ],
      model: 'Hi Kwame, could you connect the AI assistant to help@ so it can read new email, label it by topic and draft replies? A volunteer reads and sends every reply, so please leave send, delete and everything else off. Please give it its own account with access to help@ and the standard-answers document only, and keep its log on so we can read it each Friday. We\'ll run it as a two-week pilot before we widen anything. Thanks!',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'as4-agent', front: 'AI agent', back: 'An AI tool connected to other systems so it can act there itself: send, edit, browse, book, pay. Often it also chooses its own next step.', tags: ['words'], difficulty: 'easy' },
        { id: 'as4-connection', front: 'Connection, extension, plugin, tool, skill', back: 'Different makers\' words for the same thing: what links an AI tool to another system and gives it an ability there.', tags: ['words'], difficulty: 'easy' },
        { id: 'as4-excessive', front: 'Excessive agency', back: 'An AI tool able to take damaging actions when its output is wrong, unclear or manipulated, because it can do more than its job needs.', hint: 'OWASP LLM06:2025', tags: ['names'], difficulty: 'medium' },
        { id: 'as4-causes', front: 'The three causes of excessive agency', back: 'Too many functions (abilities the job never uses), too many permissions (reach beyond the job), too much autonomy (acting without a person approving).', tags: ['names'], difficulty: 'hard' },
        { id: 'as4-least', front: 'Least privilege', back: 'Only the access a job needs, and nothing "in case it\'s useful later".', tags: ['habits'], difficulty: 'easy' },
        { id: 'as4-readonly', front: 'Read-only first', back: 'If the job can be done by reading and drafting for a person, start there. Add an ability to act only when the job needs it and the numbers say so.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as4-approve', front: 'What a person approves, every time, before it happens', back: 'Anything that leaves the team, anything that can\'t be undone, and anything that changes records about people.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as4-account', front: 'Why an agent needs its own account', back: 'Its access is exactly the job\'s, its actions are logged under its own name, and it can be switched off without locking anyone out. Never your login or a shared admin one.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as4-lock', front: '"Never delete anything" in its instructions: enough?', back: 'No. An instruction is a request, not a lock: a misreading or a hidden instruction can override it. Take away the permission in the system itself.', tags: ['habits'], difficulty: 'hard' },
        { id: 'as4-limiters', front: 'Two things that don\'t prevent harm but make it smaller', back: 'A log of what the agent did, read by someone, and a cap on how many actions it can take in a given time.', tags: ['habits'], difficulty: 'hard' },
        { id: 'as4-rubber', front: 'The rubber-stamp approval', back: 'Approving without reading because the agent is usually right: automation bias. Fix it with fewer, clearer approvals that show exactly what will happen.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as4-small', front: 'Start small, then widen', back: 'One inbox or folder, a few weeks, count the corrections, then add one permission at a time, agreed with the person who owns the AI rules.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as4-wrong', front: 'An agent did something nobody approved. What do you do?', back: 'Stop it (if your rules let you), keep its log and what it touched, tell the right person quickly with the facts, and then fix the setup that let it happen.', tags: ['habits'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: what can your tool\'s connections do?',
      minutes: 20,
      body: `Do this in **the AI tool your employer approved**. You **look, write down and ask**. You don't connect anything new, change a permission your employer manages, or test whether an agent can be tricked: that is a job for the people your employer authorizes. If you have no approved tool yet, do step 4 and keep the rest for later.

1. **List its connections.** Start from your notes in Tutorial 1. In the tool's settings or help pages, find every connection, extension, plugin or app it has. Write each one down with the **job** you or your team use it for. A connection with no job is the first question to ask about: maybe it was tried once and never switched off.
2. **Sort what each one can do.** For each connection, write **read**, **draft** (writes something that stays with you) or **act** (sends, deletes, books, pays, publishes, changes records). Note anything that can act and isn't needed for its job.
3. **Find out whether it asks first, and whether it keeps a record.** For each connection that can act, look for a setting or help page that says whether the tool asks you before acting, and whether there is a history or activity list you can see. Write down what you find, as facts and questions.
4. **Fill in an agent setup card for a made-up job.** Download the card below. Pick a small, **made-up** job (for example: *"read the made-up supplier letters in one folder and list their due dates in a sheet"*) and fill in every line: the job, what it may read, draft and do, what a person approves, its own account, its log, real limits, the pilot and what happens if it goes wrong. No real names or details.
5. **Ask one question.** From steps 1 to 3, pick the thing that worried you most, and send it as a question to the person on your Start here checklist who owns AI rules. Keep the card: it goes with your team's AI rules sheet in Tutorial 5.

**Learn more.** For everyday work with AI tools, and why a person stays in charge of what they produce, see [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). Least privilege is the same idea as sharing a file with the right role instead of "anyone with the link": for roles, sharing, accounts and two-step sign-in, see Tutorials 5 and 7 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). For reading a pilot's numbers, such as how often a person had to correct the agent, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: [{ filename: 'ai-agent-setup-card.txt', label: 'ai-agent-setup-card.txt', content: () => CARD }],
      checklist: [
        'I listed my tool\'s connections, each with the job it is used for',
        'I sorted each connection into read, draft or act',
        'I found out whether the connections that act ask me first, and whether there is a record of what they did',
        'I filled in an agent setup card for a made-up job',
        'I sent one question to the person who owns the AI rules, without changing or testing anything myself',
      ],
    },
  ],
};

export default agentsAndPermissions;
