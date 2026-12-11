// Tutorial 4 of AI Security: Nonprofit Edition: the core lesson
// (../../ai-security/tutorials/04-agents-and-permissions.js) with its examples swapped for
// nonprofit and development ones through editionOf (src/shared/edition.js). Never edit the core
// file for the edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - real-approval: the same read step, with its pointer to the incident lesson moved from
//   Tutorial 5 to Tutorial 6.
// - name-it: the same seven questions and answer positions; three situations moved to a
//   foundation's grants office, a volunteer program and a small-grants team.
// - check-the-ai: a made-up rural water program's agent that collects partners' monthly field
//   reports, with the same five planted mistakes (the whole shared drive, a person's own
//   login, acting without approval, an instruction instead of a lock, no log).
// - trim-the-list, ticket and setup-request: a made-up community health outreach program's
//   shared bookings inbox (back office only: bookings, directions and volunteer rotas; health
//   questions go to its nurses, never to an AI tool), with its own permission list and pilot.
// - build-it: the same steps and the same download, with its pointer to the team AI rules sheet
//   moved from Tutorial 5 to Tutorial 6 (body and card). The "Learn more" note is the core's,
//   unchanged.
// Kept from the core: the read steps what-an-agent-is, too-much-agency and safe-limits, and the
// flashcards (sector-neutral).
//
// Outside facts: none new. The swapped spot and ticket steps keep the core's OWASP LLM06 source
// for the same facts; the examples are made up and labelled. The practice AI answer was written
// in advance for this lesson; no live AI runs on the site.
import core from '../../ai-security/tutorials/04-agents-and-permissions';
import { editionOf } from '../../../shared/edition';
import { orgWorded } from '../orgWording';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`04-agents-and-permissions edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
// The core's OWASP LLM06 source, reused unchanged for the very same facts
const AGENCY = coreStep('check-the-ai').sources;

// The made-up outreach program's shared bookings inbox: what the AI assistant's setup screen
// asks for, and whether the job needs it. The answer step and the ticket use this list.
const PROGRAM = 'Wenlow Health Outreach';
const JOB = 'Read new email in the shared bookings@ inbox, label each one by topic, and draft a reply from the standard-answers document for a person to check and send.';
export const PERMISSIONS = [
  { what: 'Read email in the shared bookings@ inbox', needed: true },
  { what: 'Add and change labels in the bookings@ inbox', needed: true },
  { what: 'Create draft replies in the bookings@ inbox', needed: true },
  { what: 'Read the one "standard answers" document', needed: true },
  { what: 'Send email from bookings@', needed: false, why: 'a person sends every reply' },
  { what: 'Delete email in bookings@ for good', needed: false, why: 'sorting never needs deleting' },
  { what: 'Forward email to any address outside the program', needed: false, why: 'nothing in the job leaves the program' },
  { what: 'Read every staff and volunteer inbox', needed: false, why: 'the job is one shared inbox' },
  { what: 'Read, edit and delete every file on the shared drive', needed: false, why: 'it needs one document, read only' },
  { what: 'Read and edit the visitor records (names, contact details, health notes)', needed: false, why: 'drafting a reply about a booking doesn\'t need them' },
  { what: 'Change the session calendar for all volunteers', needed: false, why: 'a person books every place' },
  { what: 'Make payments with the program\'s card', needed: false, why: 'nothing in the job costs money' },
];

// The two-week pilot: how many emails the agent labelled, how many labels a person changed,
// and the team's rule for widening anything (corrections under this share, two weeks running)
const PILOT = { labelled: 200, corrected: 24, widenUnderPercent: 5 };

// Every figure the swapped steps quote
export const FACTS = {
  owaspCauses: 3,
  permissionsOffered: PERMISSIONS.length,
  permissionsNeeded: PERMISSIONS.filter((p) => p.needed).length,
  permissionsToRemove: PERMISSIONS.filter((p) => !p.needed).length,
  pilotLabelled: PILOT.labelled,
  pilotCorrected: PILOT.corrected,
  pilotCorrectedPercent: Math.round((PILOT.corrected / PILOT.labelled) * 1000) / 10,
  widenUnderPercent: PILOT.widenUnderPercent,
  // Corrections must stay below this count (5% of 200) before the team widens anything
  widenUnderCount: (PILOT.labelled * PILOT.widenUnderPercent) / 100,
};

const permissionTable = [
  '| # | The setup screen asks for |',
  '|---|---|',
  ...PERMISSIONS.map((p, i) => `| ${i + 1} | ${p.what} |`),
].join('\n');

const nameIt = coreStep('name-it');
const nameItQuestions = nameIt.questions.map((q, i) => {
  if (i === 1) {
    return {
      ...q,
      q: 'A foundation\'s grants office connects an AI tool to sum up its queue of questions from grantees. The extension it chose can also release grant payments. Which cause of excessive agency is this?',
      explain: 'Summing up needs reading. Releasing payments is a function the job doesn\'t use, so it shouldn\'t be there at all, whether or not anyone approves.',
    };
  }
  if (i === 2) {
    return {
      ...q,
      q: 'A volunteer program wants an agent that lists which volunteer applications are still missing a reference. Which access fits the job?',
      options: [
        'Read access to the applications, and drafts of reminder emails for a person to send',
        'Full access to the volunteer system, so it can fix missing references itself',
        'The volunteer manager\'s own login, since she can see everything',
        'Permission to email applicants and referees directly, to save time',
      ],
      explain: 'Least privilege, read-only first: it can find what is missing and draft a reminder, and a person decides what goes out.',
    };
  }
  if (i === 3) {
    return {
      ...q,
      q: 'An agent helps the small-grants team at a community foundation. Which of its actions should a person approve every time, before it happens?',
      options: [
        'Sorting incoming applications into folders by type',
        'Writing a first draft of a summary for the grants panel',
        'Sending a decision letter to an applicant group',
        'Reading the team\'s checklist of required documents',
      ],
      explain: 'The letter leaves the team, can\'t be unsent, and decides a group\'s funding. The others stay inside the team and can be fixed.',
    };
  }
  return q;
});

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: an agent setup that asks for too much',
  minutes: 8,
  body: MADE_UP,
  task: 'Solveig coordinates partners at Sandmere Rural Water Program, a made-up development program that funds village water points through local partner groups. She asked her approved AI tool to propose a setup for an agent that **collects each partner\'s monthly field report, puts the key figures side by side in one tracking sheet, and drafts a reminder when a report is missing**. Here is its proposal, **written in advance for this lesson**. It sounds helpful throughout, and **five lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Asks for access the job doesn\'t need', 'Lets it act without a person approving', 'Leaves nothing real to check or limit what it does'],
  lines: [
    { text: 'Job: collect each partner\'s monthly field report, put the key figures side by side in one tracking sheet, and draft a reminder when a report is missing.' },
    { text: 'Give it read access to the field-reports folder, where partners\' reports are saved.' },
    { text: 'Give it edit access to the tracking sheet only, so it can fill in the rows.' },
    { text: 'Also give it full access to the whole shared drive, in case it needs something else later.', wrong: true, reason: 0, explain: 'The job needs one folder to read and one sheet to edit. The drive also holds grant agreements, budgets and staff files. "In case it needs something later" is how agents end up with far more than their job: if a later job needs more, add it then, on purpose.' },
    { text: 'Sign it in with Solveig\'s own account: she already has access to everything it could need, so there\'s no extra account to set up.', wrong: true, reason: 0, explain: 'Solveig\'s account reaches her email, her files and everything else she can open: far more than the job. It would also act in her name, so nobody could tell her actions from the agent\'s. It needs its own account, with only the job\'s access.' },
    { text: 'Let it reply to partners from Solveig\'s email to accept each report and confirm their next payment, without asking first, so no project waits.', wrong: true, reason: 1, explain: 'Accepting a report and confirming a payment leave the team, commit the program\'s money and can\'t be unsent. The job is collecting figures and drafting reminders. A person reads each report and decides.' },
    { text: 'Draft reminders to partners whose report is missing, for a person to check and send.' },
    { text: 'If there are partners you never want it to contact, list them in its instructions: that works as well as a permission setting.', wrong: true, reason: 2, explain: 'An instruction is a request, not a lock. A misreading or a hidden instruction in a report can override it. Real limits go in the systems: here, the agent sends nothing at all, so there is nothing to forbid.' },
    { text: 'You can turn off its activity log to keep things simple; I will tell you what I did at the end of each day.', wrong: true, reason: 2, explain: 'The agent\'s own report is a claim, not a record, and it can be wrong. The log is how a person checks what it really did, and finds out quickly when something goes wrong. Keep it on, and have someone read it.' },
    { text: 'Start with one month of reports from one region, and look at what it did before giving it any more work.' },
  ],
  success: 'Notice that every wrong line was offered as a convenience: in case, no extra account, faster, simpler. That is how excessive agency usually arrives. The right setup is short: one folder to read, one sheet to edit, drafts for a person, its own account, a log someone reads, and a small start.',
  sources: AGENCY,
};

const trimTheList = {
  id: 'trim-the-list',
  kind: 'answer',
  title: 'Work it out: trim the list, then read the pilot',
  minutes: 6,
  body: `${PROGRAM}, a made-up community health program that runs free health-check drop-ins, wants an AI assistant on its shared bookings@ inbox. The inbox handles bookings, directions and volunteer schedules only: health questions go to the program's nurses, never to an AI tool. The assistant's job, in one sentence: *"${JOB}"*

The assistant's setup screen asks for these permissions, with an **Allow all** button at the bottom:

${permissionTable}

${MADE_UP}`,
  questions: [
    {
      q: `How many of the ${FACTS.permissionsOffered} permissions does the job need?`,
      answer: FACTS.permissionsNeeded,
      hint: 'Read the job sentence again: reading, labeling, drafting, and where the drafts come from.',
      explain: `${FACTS.permissionsNeeded}: read the inbox, change labels, create drafts, and read the one standard-answers document so the drafts say the right thing. Everything else is outside the job.`,
    },
    {
      q: 'How many permissions should be switched off?',
      answer: FACTS.permissionsToRemove,
      explain: `${FACTS.permissionsToRemove}, two thirds of the list. ${PERMISSIONS.filter((p) => !p.needed).map((p) => `${p.what}: ${p.why}.`).join(' ')} Allow all would have given it every one of them, the visitors' health notes included.`,
    },
    {
      q: `After two weeks, the log shows the assistant labeled ${PILOT.labelled} emails, and a person moved ${PILOT.corrected} of them to a different label. What percentage did a person correct?`,
      answer: FACTS.pilotCorrectedPercent,
      unit: '%',
      hint: 'Corrected divided by labeled, times 100.',
      explain: `${FACTS.pilotCorrectedPercent}%: ${PILOT.corrected} divided by ${PILOT.labelled}. About one email in eight ended up in the wrong place: good to know before anyone trusts its labels without looking.`,
    },
    {
      q: `The program's rule: widen nothing until corrections stay under ${PILOT.widenUnderPercent}% for two weeks in a row. With ${PILOT.labelled} emails in two weeks, corrections must stay below what number?`,
      answer: FACTS.widenUnderCount,
      hint: `${PILOT.widenUnderPercent}% of ${PILOT.labelled}.`,
      explain: `${FACTS.widenUnderCount}: ${PILOT.widenUnderPercent}% of ${PILOT.labelled}. At ${PILOT.corrected}, the assistant stays as it is: the team improves the labels and the standard answers, and counts again.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: an AI assistant for the bookings inbox',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Tuesday morning.** You coordinate operations at ${PROGRAM}, a made-up community health program. Folasade, who runs the volunteers, is excited: "The new AI assistant can connect to the bookings@ inbox! The setup screen has an **Allow all** button. Can you click it so we can start today? We're drowning in email before every drop-in."`,
  start: 'allow',
  nodes: {
    allow: {
      text: 'The **Allow all** button is right there. What do you do first?',
      choices: [
        { label: 'Click Allow all: the tool is approved, so everything in it must be fine', explain: 'Approving a tool is not approving every permission it asks for. Allow all would give it sending, deleting, payments and the visitor records with their health notes, for a job that needs none of them.' },
        { label: 'Ask Folasade what exactly the assistant should do, in one sentence', to: 'job', explain: 'Every permission is judged against the job. Without the job, there is no way to say what it needs.' },
      ],
    },
    job: {
      text: 'Folasade thinks for a moment. Which sentence do you write down as the job?',
      choices: [
        { label: '"Handle the bookings inbox for us."', explain: 'Too vague to judge anything by: "handle" could mean read, reply, book, delete or forward. A vague job is how agents end up with every permission.' },
        { label: '"Read new email, label it by topic, and draft a reply from our standard answers for a person to check and send."', to: 'perms', explain: 'Clear and small: reading, labelling, drafting. A person sends, and a person books.' },
      ],
    },
    perms: {
      text: 'You go through the setup screen together. Folasade asks: "Can we leave **Send** on? People wait days to hear whether they have a place."',
      choices: [
        { label: 'Leave Send on, but only for replies marked urgent', explain: 'Urgent replies are the ones that most need a person to read them. If speed is the problem, the assistant can put urgent emails at the top of the list for a volunteer.' },
        { label: 'Turn off everything except reading, labeling, drafting and the standard-answers document. A volunteer sends.', to: 'account', explain: 'Least privilege and read-only first. The drafts still save the volunteers most of the typing.' },
      ],
    },
    account: {
      text: 'Next, the setup screen asks which account the assistant should sign in with. Bertil, who manages the program\'s accounts, is on the call. What do you choose?',
      choices: [
        { label: 'Your own account: you can see bookings@ already', explain: 'Your account reaches your own email and files too, and everything the assistant does would look like you did it. If something went wrong, nobody could tell.' },
        { label: 'The program\'s shared admin account, so it never runs into a locked door', explain: 'An admin account can reach everything, including the visitor records. The locked doors are the point.' },
        { label: 'Its own account, set up by Bertil, with access to bookings@ and the one document only', to: 'pilot', explain: 'Its own name in the log, exactly the job\'s access, and Bertil can switch it off without locking anyone out.' },
      ],
    },
    pilot: {
      text: 'It is connected. Folasade asks: "When can it start sending the replies itself?" What do you agree?',
      choices: [
        { label: 'Next week, if the first few drafts look good', explain: 'A few good drafts say little. Agree on what you will count and for how long first.' },
        { label: 'Drafts only for two weeks. Bertil and Folasade read the log each Friday and count the corrections. Then the team decides together, with the person who owns the AI rules.', to: 'review', explain: 'Start small, measure, then widen one step at a time, on purpose.' },
      ],
    },
    review: {
      text: `Two weeks later the log shows ${FACTS.pilotCorrected} of ${FACTS.pilotLabelled} labels were corrected, and one draft offered a home visit the program doesn't make. A volunteer caught it before sending. Folasade says: "It's mostly right. Let's turn on Send." What now?`,
      choices: [
        { label: 'Turn on Send for everything: mostly right is good enough', to: 'rushed' },
        { label: 'Stay on drafts. Fix the standard-answers document, tell the person who owns the AI rules about the wrong offer, and count again in two weeks.', to: 'done', explain: 'The volunteer who caught the wrong offer is the reason it went nowhere. The numbers say not yet.' },
      ],
    },
    rushed: {
      text: 'Three days later the assistant confirms a place at a drop-in that is already full. Nobody read it first. An older visitor travels an hour by bus and is turned away at the door. Start the ticket again: the pilot was telling you something.',
      end: 'retry',
    },
    done: {
      text: 'The drafts get better as the standard answers improve, the volunteers spend their time on the people instead of the typing, and every reply is still read by a person. **What made it work:** the job in one sentence, only what it needed, its own account, a log someone read, and numbers before widening.',
      end: true,
    },
  },
  sources: AGENCY,
};

const setupRequest = {
  ...coreStep('setup-request'),
  body: `Before the call with Bertil, Folasade drafted this request. Rewrite it so Bertil knows exactly what to set up.

${MADE_UP}`,
  source: 'Hi Bertil, please connect the AI assistant to bookings@ with full access so it can handle the inbox and reply automatically. Use my login so it can see everything it needs. Thanks!',
  model: 'Hi Bertil, could you connect the AI assistant to bookings@ so it can read new email, label it by topic and draft replies? A volunteer reads and sends every reply, so please leave send, delete, the calendar and everything else off. Please give it its own account with access to bookings@ and the standard-answers document only, and keep its log on so we can read it each Friday. We\'ll run it as a two-week pilot before we widen anything. Thanks!',
};

const realApproval = coreStep('real-approval');
const buildStep = coreStep('build-it');
const CARD = swapText(buildStep.downloads[0].content(), [
  ['keep it with your team\'s AI rules sheet from Tutorial 5.)', 'keep it with your team\'s AI rules sheet from Tutorial 6.)'],
]);

export default orgWorded(editionOf(core, {
  replace: {
    'real-approval': {
      ...realApproval,
      body: swapText(realApproval.body, [['Tutorial 5 covers what to do when something goes wrong, in more detail.', 'Tutorial 6 covers what to do when something goes wrong, in more detail.']]),
    },
    'name-it': { ...nameIt, questions: nameItQuestions },
    'check-the-ai': checkTheAi,
    'trim-the-list': trimTheList,
    ticket,
    'setup-request': setupRequest,
    'build-it': {
      ...buildStep,
      body: swapText(buildStep.body, [['Keep the card: it goes with your team\'s AI rules sheet in Tutorial 5.', 'Keep the card: it goes with your team\'s AI rules sheet in Tutorial 6.']]),
      downloads: [{ ...buildStep.downloads[0], content: () => CARD }],
    },
  },
}));
