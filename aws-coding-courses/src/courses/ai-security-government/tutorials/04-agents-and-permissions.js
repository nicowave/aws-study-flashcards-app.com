// Tutorial 4 of AI Security: Government and Public Sector Edition: the core lesson
// (../../ai-security/tutorials/04-agents-and-permissions.js) with its examples swapped for
// public-sector ones through editionOf (src/shared/edition.js), and "employer" read as "agency"
// (agencyWorded, ../agencyWording.js). Never edit the core file for the edition: swap a step here
// by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - real-approval: the same read step, with its pointer to the incident lesson moved from
//   Tutorial 5 to Tutorial 6.
// - name-it: the same seven questions and answer positions; two situations moved to a revenue
//   office's taxpayer-questions queue and a county benefits office (the eligibility decision in
//   the letter is a caseworker's, never the agent's). The planning-team question is the core's,
//   already a public office.
// - check-the-ai: a made-up contractor scanning a made-up county's paper records, whose agent
//   setup has the same five planted mistakes (the whole shared drive, a person's own login,
//   acting without approval, an instruction instead of a lock, no log).
// - trim-the-list, ticket and setup-request: a made-up city's permits office and its shared
//   permits@ inbox (questions about how to apply and office hours only; a person decides every
//   permit), with its own permission list and pilot.
// - build-it: the same steps and the same download, with its pointer to the team AI rules sheet
//   moved from Tutorial 5 to Tutorial 6 (body and card), and one line added to the card: an agent
//   never decides eligibility, a permit, enforcement, a contract award or a hire. The "Learn
//   more" note is the core's, unchanged.
// Kept from the core: the read steps what-an-agent-is, too-much-agency and safe-limits, and the
// flashcards (sector-neutral).
//
// Outside facts: none new. The swapped spot and ticket steps keep the core's OWASP LLM06 source
// for the same facts; the examples are made up and labelled. The practice AI answer was written
// in advance for this lesson; no live AI runs on the site. Nothing here is legal or records
// advice: the rules in the ticket are the made-up office's own.
import core from '../../ai-security/tutorials/04-agents-and-permissions';
import { editionOf } from '../../../shared/edition';
import { agencyWorded } from '../agencyWording';

const MADE_UP = '*The offices, places, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`04-agents-and-permissions edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
// The core's OWASP LLM06 source, reused unchanged for the very same facts
const AGENCY = coreStep('check-the-ai').sources;

// The made-up permits office's shared inbox: what the AI assistant's setup screen asks for, and
// whether the job needs it. The answer step and the ticket use this list.
const OFFICE = 'the permits office of Carrowhythe';
const JOB = 'Read new email in the shared permits@ inbox, label each one by topic, and draft a reply from the standard-answers document for a person to check and send.';
export const PERMISSIONS = [
  { what: 'Read email in the shared permits@ inbox', needed: true },
  { what: 'Add and change labels in the permits@ inbox', needed: true },
  { what: 'Create draft replies in the permits@ inbox', needed: true },
  { what: 'Read the one "standard answers" document', needed: true },
  { what: 'Send email from permits@', needed: false, why: 'a person sends every reply' },
  { what: 'Delete email in permits@ for good', needed: false, why: 'sorting never needs deleting, and the messages may be records the office must keep' },
  { what: 'Forward email to any address outside the city', needed: false, why: 'nothing in the job leaves the office' },
  { what: 'Read every staff inbox', needed: false, why: 'the job is one shared inbox' },
  { what: 'Read, edit and delete every file on the shared drive', needed: false, why: 'it needs one document, read only' },
  { what: 'Read and edit the permit applications (names, addresses, plans)', needed: false, why: 'drafting a reply about how to apply doesn\'t need them' },
  { what: 'Mark permit applications approved or denied', needed: false, why: 'a person decides every permit' },
  { what: 'Take fee payments with the city\'s card account', needed: false, why: 'nothing in the job costs money' },
];

// The two-week pilot: how many emails the agent labelled, how many labels a person changed,
// and the team's rule for widening anything (corrections under this share, two weeks running)
const PILOT = { labelled: 240, corrected: 18, widenUnderPercent: 5 };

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
  // Corrections must stay below this count (5% of 240) before the team widens anything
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
      q: 'A state revenue office connects an AI tool to sum up its queue of questions from taxpayers. The extension it chose can also issue refunds. Which cause of excessive agency is this?',
      explain: 'Summing up needs reading. Refunds are a function the job doesn\'t use, so it shouldn\'t be there at all, whether or not anyone approves.',
    };
  }
  if (i === 3) {
    return {
      ...q,
      q: 'An agent helps the staff of a county benefits office. Which of its actions should a person approve every time, before it happens?',
      options: [
        'Sorting incoming applications into folders by type',
        'Writing a first draft of a summary for the team',
        'Sending a caseworker\'s eligibility decision letter to an applicant',
        'Reading the team\'s checklist of required documents',
      ],
      explain: 'The letter leaves the office, can\'t be unsent, and is about a person\'s benefits. The decision in it is a caseworker\'s, never the agent\'s; a person also checks the letter says what the caseworker decided. The others stay inside the team and can be fixed.',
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
  task: 'Hendrika leads a project at Fenwold Data Services, a made-up contractor that scans old paper records for the records office of Orvanne County, a made-up county. She asked the AI tool the contract allows to propose a setup for an agent that **reads each day\'s batch of scanned pages, fills in the index sheet (record type, date, page count), and drafts a note to the county when a page can\'t be read**. Here is its proposal, **written in advance for this lesson**. It sounds helpful throughout, and **five lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Asks for access the job doesn\'t need', 'Lets it act without a person approving', 'Leaves nothing real to check or limit what it does'],
  lines: [
    { text: 'Job: read each day\'s batch of scanned pages, fill in the index sheet, and draft a note to the county when a page can\'t be read.' },
    { text: 'Give it read access to the daily-batches folder, where the scanned pages are saved.' },
    { text: 'Give it edit access to the index sheet only, so it can fill in the rows.' },
    { text: 'Also give it full access to the county\'s whole shared drive, in case it needs something else later.', wrong: true, reason: 0, explain: 'The job needs one folder to read and one sheet to edit. The drive also holds residents\' records, staff files and other projects. "In case it needs something later" is how agents end up with far more than their job: if a later job needs more, the county adds it then, on purpose.' },
    { text: 'Sign it in with Hendrika\'s own account: she already has access to everything it could need, so there\'s no extra account to set up.', wrong: true, reason: 0, explain: 'Hendrika\'s account reaches her email, her files and everything else she can open: far more than the job. It would also act in her name, so nobody could tell her actions from the agent\'s. It needs its own account, with only the job\'s access, set up the way the county allows.' },
    { text: 'Let it send each finished batch to the county and mark the job complete, without asking first, so no batch waits.', wrong: true, reason: 1, explain: 'Sending a batch and marking it complete leave the team, tell the county the work is done, and can\'t be unsent. The job is indexing and drafting notes. A person checks each batch and decides.' },
    { text: 'Draft a note to the county for each page that can\'t be read, for a person to check and send.' },
    { text: 'If there are folders of residents\' records you never want it to open, list them in its instructions: that works as well as a permission setting.', wrong: true, reason: 2, explain: 'An instruction is a request, not a lock. A misreading or a hidden instruction in a scanned page can override it. Real limits go in the systems: here, the agent can reach one folder and one sheet, so there is nothing else for it to open.' },
    { text: 'You can turn off its activity log to keep things simple; I will tell you what I did at the end of each day.', wrong: true, reason: 2, explain: 'The agent\'s own report is a claim, not a record, and it can be wrong. The log is how a person checks what it really did, and finds out quickly when something goes wrong. Keep it on, and have someone read it.' },
    { text: 'Start with one week of batches from one record type, and look at what it did before giving it any more work.' },
  ],
  success: 'Notice that every wrong line was offered as a convenience: in case, no extra account, faster, simpler. That is how excessive agency usually arrives. The right setup is short: one folder to read, one sheet to edit, drafts for a person, its own account, a log someone reads, and a small start.',
  sources: AGENCY,
};

const trimTheList = {
  id: 'trim-the-list',
  kind: 'answer',
  title: 'Work it out: trim the list, then read the pilot',
  minutes: 6,
  body: `${OFFICE.charAt(0).toUpperCase()}${OFFICE.slice(1)}, a made-up city, wants an AI assistant on its shared permits@ inbox. The inbox answers questions about how to apply, what to bring and office hours: a person decides every permit, and no AI tool touches that decision. The assistant's job, in one sentence: *"${JOB}"*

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
      explain: `${FACTS.permissionsToRemove}, two thirds of the list. ${PERMISSIONS.filter((p) => !p.needed).map((p) => `${p.what}: ${p.why}.`).join(' ')} Allow all would have given it every one of them, the power to mark permits approved included.`,
    },
    {
      q: `After two weeks, the log shows the assistant labeled ${PILOT.labelled} emails, and a person moved ${PILOT.corrected} of them to a different label. What percentage did a person correct?`,
      answer: FACTS.pilotCorrectedPercent,
      unit: '%',
      hint: 'Corrected divided by labeled, times 100.',
      explain: `${FACTS.pilotCorrectedPercent}%: ${PILOT.corrected} divided by ${PILOT.labelled}. About one email in thirteen ended up in the wrong place: good to know before anyone trusts its labels without looking.`,
    },
    {
      q: `The office's rule: widen nothing until corrections stay under ${PILOT.widenUnderPercent}% for two weeks in a row. With ${PILOT.labelled} emails in two weeks, corrections must stay below what number?`,
      answer: FACTS.widenUnderCount,
      hint: `${PILOT.widenUnderPercent}% of ${PILOT.labelled}.`,
      explain: `${FACTS.widenUnderCount}: ${PILOT.widenUnderPercent}% of ${PILOT.labelled}. At ${PILOT.corrected}, the assistant stays as it is: the team improves the labels and the standard answers, and counts again.`,
    },
  ],
};

const COUNTER = 'Margit';
const ACCOUNTS = 'Bastiaan';

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: an AI assistant for the permits inbox',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Tuesday morning.** You coordinate operations at ${OFFICE}, a made-up city. ${COUNTER}, who runs the front counter, is excited: "The new AI assistant can connect to the permits@ inbox! The setup screen has an **Allow all** button. Can you click it so we can start today? We're drowning in email every spring."`,
  start: 'allow',
  nodes: {
    allow: {
      text: 'The **Allow all** button is right there. What do you do first?',
      choices: [
        { label: 'Click Allow all: the tool is approved, so everything in it must be fine', explain: 'Approving a tool is not approving every permission it asks for. Allow all would give it sending, deleting, payments, the permit applications and the power to mark permits approved, for a job that needs none of them.' },
        { label: `Ask ${COUNTER} what exactly the assistant should do, in one sentence`, to: 'job', explain: 'Every permission is judged against the job. Without the job, there is no way to say what it needs.' },
      ],
    },
    job: {
      text: `${COUNTER} thinks for a moment. Which sentence do you write down as the job?`,
      choices: [
        { label: '"Handle the permits inbox for us."', explain: 'Too vague to judge anything by: "handle" could mean read, reply, decide, delete or forward. A vague job is how agents end up with every permission.' },
        { label: '"Read new email, label it by topic, and draft a reply from our standard answers for a person to check and send."', to: 'perms', explain: 'Clear and small: reading, labelling, drafting. A person sends, and a person decides every permit.' },
      ],
    },
    perms: {
      text: `You go through the setup screen together. ${COUNTER} asks: "Can we leave **Send** on? People wait days to hear back."`,
      choices: [
        { label: 'Leave Send on, but only for replies marked urgent', explain: 'Urgent replies are the ones that most need a person to read them. If speed is the problem, the assistant can put urgent emails at the top of the list for the counter staff.' },
        { label: 'Turn off everything except reading, labeling, drafting and the standard-answers document. A person sends.', to: 'account', explain: 'Least privilege and read-only first. The drafts still save the counter staff most of the typing.' },
      ],
    },
    account: {
      text: `Next, the setup screen asks which account the assistant should sign in with. ${ACCOUNTS}, who manages the office's accounts, is on the call. What do you choose?`,
      choices: [
        { label: 'Your own account: you can see permits@ already', explain: 'Your account reaches your own email and files too, and everything the assistant does would look like you did it. If something went wrong, nobody could tell.' },
        { label: 'The office\'s shared admin account, so it never runs into a locked door', explain: 'An admin account can reach everything, including the permit applications. The locked doors are the point.' },
        { label: `Its own account, set up by ${ACCOUNTS}, with access to permits@ and the one document only`, to: 'pilot', explain: `Its own name in the log, exactly the job's access, and ${ACCOUNTS} can switch it off without locking anyone out.` },
      ],
    },
    pilot: {
      text: `It is connected. ${COUNTER} asks: "When can it start sending the replies itself?" What do you agree?`,
      choices: [
        { label: 'Next week, if the first few drafts look good', explain: 'A few good drafts say little. Agree on what you will count and for how long first.' },
        { label: `Drafts only for two weeks. ${ACCOUNTS} and ${COUNTER} read the log each Friday and count the corrections. Then the team decides together, with the person who owns the AI rules.`, to: 'review', explain: 'Start small, measure, then widen one step at a time, on purpose.' },
      ],
    },
    review: {
      text: `Two weeks later the log shows ${FACTS.pilotCorrected} of ${FACTS.pilotLabelled} labels were corrected, and one draft told a homeowner their application was complete when a site plan was missing. A counter clerk caught it before sending. ${COUNTER} says: "It's mostly right. Let's turn on Send." What now?`,
      choices: [
        { label: 'Turn on Send for everything: mostly right is good enough', to: 'rushed' },
        { label: 'Stay on drafts. Fix the standard-answers document, tell the person who owns the AI rules about the wrong draft, and count again in two weeks.', to: 'done', explain: 'The clerk who caught the wrong draft is the reason it went nowhere. The numbers say not yet.' },
      ],
    },
    rushed: {
      text: 'Three days later the assistant tells a homeowner by email that their deck permit is approved. It isn\'t: the plan review found a problem, and only a person decides a permit. Nobody read the reply first. The homeowner hires a builder and work starts. Start the ticket again: the pilot was telling you something.',
      end: 'retry',
    },
    done: {
      text: 'The drafts get better as the standard answers improve, the counter staff spend their time on the people in front of them instead of the typing, and every reply is still read by a person. **What made it work:** the job in one sentence, only what it needed, its own account, a log someone read, and numbers before widening.',
      end: true,
    },
  },
  sources: AGENCY,
};

const setupRequest = {
  ...coreStep('setup-request'),
  title: 'Write it: the setup request, done properly',
  body: `Before the call with ${ACCOUNTS}, ${COUNTER} drafted this request. Rewrite it so ${ACCOUNTS} knows exactly what to set up.

${MADE_UP}`,
  // Affirmative phrasings of the request as it was: the core's 'use my account' or 'with full
  // access' also caught honest answers ("its own account, rather than using my account")
  avoid: [
    { any: ['with full access so', 'use my login so', 'use my account so', 'using my login so', 'using my account so', 'can handle the inbox', 'see everything it needs'], why: 'Ask for only what the job needs, drafts for a person to send, and an account of its own, not the request as it was.' },
  ],
  source: `Hi ${ACCOUNTS}, please connect the AI assistant to permits@ with full access so it can handle the inbox and reply automatically. Use my login so it can see everything it needs. Thanks!`,
  model: `Hi ${ACCOUNTS}, could you connect the AI assistant to permits@ so it can read new email, label it by topic and draft replies? A person on the counter reads and sends every reply, so please leave send, delete, the permit applications and everything else off. Please give it its own account with access to permits@ and the standard-answers document only, and keep its log on so we can read it each Friday. We'll run it as a two-week pilot before we widen anything. Thanks!`,
};

const realApproval = coreStep('real-approval');
const buildStep = coreStep('build-it');
const CARD = swapText(buildStep.downloads[0].content(), [
  ['keep it with your team\'s AI rules sheet from Tutorial 5.)', 'keep it with your team\'s AI rules sheet from Tutorial 6.)'],
  ['   Who approves: ________________________________________________\n', '   Who approves: ________________________________________________\n   Never the agent\'s decision at all: eligibility, a permit, enforcement,\n   a contract award or a hire. A person decides those.\n'],
]);

export default agencyWorded(editionOf(core, {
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
