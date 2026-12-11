// Tutorial 4 of AI Security: Healthcare Back Office Edition: the core lesson
// (../../ai-security/tutorials/04-agents-and-permissions.js) with its examples swapped for
// healthcare back-office ones through editionOf (src/shared/edition.js). Never edit the core file
// for the edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - real-approval: the same read step, with its pointer to the incident lesson moved from
//   Tutorial 5 to Tutorial 6.
// - name-it: the same seven questions and answer positions; two situations moved to a health
//   plan's prior-authorization team (requests missing documents) and its claims team (a letter
//   that says whether a claim is paid). The hospital billing office question was already
//   healthcare and is kept.
// - check-the-ai: a made-up home-care agency's scheduling team and an agent that collects
//   caregivers' weekly availability forms, with the same five planted mistakes (the whole shared
//   drive, a person's own login, acting without approval, an instruction instead of a lock, no
//   log).
// - trim-the-list, ticket and setup-request: a made-up family practice's shared appointments@
//   inbox, with its own permission list (patient records, booking appointments and the patient
//   portal among the ones to switch off) and pilot.
// - build-it: the same steps and the same download, with its pointer to the team AI rules sheet
//   moved from Tutorial 5 to Tutorial 6 (body and card), and lines on the card that an AI tool
//   never decides a claim, coverage or care and never sends patient information outside the
//   team. The "Learn more" note is the core's.
// Kept from the core: the read steps what-an-agent-is, too-much-agency and safe-limits, and the
// flashcards (sector-neutral).
//
// Outside facts: none new. The swapped spot and ticket steps keep the core's OWASP LLM06 source
// for the same facts; the examples are made up and labelled. Nothing here is medical, legal or
// compliance advice. The practice AI answer was written in advance for this lesson; no live AI
// runs on the site.
import core from '../../ai-security/tutorials/04-agents-and-permissions';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people, patients and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`04-agents-and-permissions edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
// The core's OWASP LLM06 source, reused unchanged for the very same facts
const AGENCY = coreStep('check-the-ai').sources;

// The made-up practice's shared appointments@ inbox: what the AI assistant's setup screen asks
// for, and whether the job needs it. The answer step and the ticket use this list.
const PRACTICE = 'Gorsemoor Family Practice';
const JOB = 'Read new email in the shared appointments@ inbox, label each one by topic, and draft replies to booking questions from the standard-answers document for a person to check and send. Questions about symptoms or care get a label for the clinical staff and no draft.';
export const PERMISSIONS = [
  { what: 'Read email in the shared appointments@ inbox', needed: true },
  { what: 'Add and change labels in the appointments@ inbox', needed: true },
  { what: 'Create draft replies in the appointments@ inbox', needed: true },
  { what: 'Read the one "standard answers" document', needed: true },
  { what: 'Send email from appointments@', needed: false, why: 'a person sends every reply' },
  { what: 'Delete email in appointments@ for good', needed: false, why: 'sorting never needs deleting' },
  { what: 'Forward email to any address outside the practice', needed: false, why: 'nothing in the job leaves the practice' },
  { what: 'Read every staff inbox', needed: false, why: 'the job is one shared inbox' },
  { what: 'Read, edit and delete every file on the shared drive', needed: false, why: 'it needs one document, read only' },
  { what: 'Read and edit patient records (visit notes, medicines, test results)', needed: false, why: 'drafting a booking reply doesn\'t need them' },
  { what: 'Book, move and cancel appointments in the scheduling system', needed: false, why: 'someone at the front desk books every appointment' },
  { what: 'Send messages to patients through the patient portal', needed: false, why: 'a person sends every message' },
  { what: 'Change calendar entries for all staff', needed: false, why: 'nothing in the job is about staff meetings' },
];

// The two-week pilot: how many emails the agent labelled, how many labels a person changed,
// and the team's rule for widening anything (corrections under this share, two weeks running)
const PILOT = { labelled: 220, corrected: 33, widenUnderPercent: 5 };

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
  // Corrections must stay below this count (5% of 220) before the team widens anything
  widenUnderCount: (PILOT.labelled * PILOT.widenUnderPercent) / 100,
};

const permissionTable = [
  '| # | The setup screen asks for |',
  '|---|---|',
  ...PERMISSIONS.map((p, i) => `| ${i + 1} | ${p.what} |`),
].join('\n');

const nameIt = coreStep('name-it');
const nameItQuestions = nameIt.questions.map((q, i) => {
  if (i === 2) {
    return {
      ...q,
      q: 'A health plan\'s prior-authorization team (the team that logs requests for the plan\'s approval before some treatments) wants an agent that lists which requests are still missing documents. Which access fits the job?',
      options: [
        'Read access to the requests, and drafts of reminder letters to doctors\' offices for a person to send',
        'Full access to the requests system, so it can attach missing documents itself',
        'The team leader\'s own login, since she can see everything',
        'Permission to fax doctors\' offices directly, to save time',
      ],
      explain: 'Least privilege, read-only first: it can find what is missing and draft a reminder, and a person decides what goes out. Whether a request is approved is never its job: the plan\'s reviewers decide.',
    };
  }
  if (i === 3) {
    return {
      ...q,
      q: 'An agent helps a health plan\'s claims team. Which of its actions should a person approve every time, before it happens?',
      options: [
        'Sorting incoming claim letters into folders by type',
        'Writing a first draft of a summary for the team',
        'Sending a letter that tells a member whether their claim is paid',
        'Reading the team\'s checklist of required documents',
      ],
      explain: 'The letter leaves the team, can\'t be unsent, and is about a person\'s care and money. Whether the claim is paid is a claims examiner\'s decision, never the agent\'s. The others stay inside the team and can be fixed.',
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
  task: 'Seraphina leads the scheduling team at Dellacourt Home Care, a made-up home-care agency whose caregivers visit clients at home. She asked her approved AI tool to propose a setup for an agent that **collects each caregiver\'s weekly availability form, puts the hours side by side in one scheduling sheet, and drafts a follow-up when a form leaves out weekend hours**. Here is its proposal, **written in advance for this lesson**. It sounds helpful throughout, and **five lines are wrong**. Mark them and choose why each one is wrong.',
  reasons: ['Asks for access the job doesn\'t need', 'Lets it act without a person approving', 'Leaves nothing real to check or limit what it does'],
  lines: [
    { text: 'Job: collect each caregiver\'s weekly availability form, put the hours side by side in one scheduling sheet, and draft a follow-up when a form leaves out weekend hours.' },
    { text: 'Give it read access to the availability-forms folder, where caregivers save their forms.' },
    { text: 'Give it edit access to the scheduling sheet only, so it can fill in the rows.' },
    { text: 'Also give it full access to the whole agency shared drive, in case it needs something else later.', wrong: true, reason: 0, explain: 'The job needs one folder to read and one sheet to edit. The agency drive also holds clients\' care plans and home addresses and staff personnel files. "In case it needs something later" is how agents end up with far more than their job: if a later job needs more, add it then, on purpose.' },
    { text: 'Sign it in with Seraphina\'s own account: she already has access to everything it could need, so there\'s no extra account to set up.', wrong: true, reason: 0, explain: 'Seraphina\'s account reaches her email, her files and everything else she can open: far more than the job. It would also act in her name, so nobody could tell her actions from the agent\'s. It needs its own account, with only the job\'s access.' },
    { text: 'Let it text clients\' families from the agency\'s number to confirm visit times, and assign caregivers to clients, without asking first, so nobody waits.', wrong: true, reason: 1, explain: 'Texts to families leave the agency, carry clients\' details and can\'t be unsent, and who visits whom is a decision about a person\'s care. The job is collecting hours and drafting follow-ups. A person reads the schedule and decides.' },
    { text: 'Draft follow-ups to caregivers whose weekend hours are missing, for a person to check and send.' },
    { text: 'If there are clients whose families you never want it to contact, list them in its instructions: that works as well as a permission setting.', wrong: true, reason: 2, explain: 'An instruction is a request, not a lock. A misreading or a hidden instruction in a form can override it. Real limits go in the systems: here, the agent sends nothing at all, so there is nothing to forbid.' },
    { text: 'You can turn off its activity log to keep things simple; I will tell you what I did at the end of each day.', wrong: true, reason: 2, explain: 'The agent\'s own report is a claim, not a record, and it can be wrong. The log is how a person checks what it really did, and finds out quickly when something goes wrong. Keep it on, and have someone read it.' },
    { text: 'Start with one week\'s forms from one team of caregivers, and look at what it did before giving it any more work.' },
  ],
  success: 'Notice that every wrong line was offered as a convenience: in case, no extra account, faster, simpler. That is how excessive agency usually arrives. The right setup is short: one folder to read, one sheet to edit, drafts for a person, its own account, a log someone reads, and a small start.',
  sources: AGENCY,
};

const trimTheList = {
  id: 'trim-the-list',
  kind: 'answer',
  title: 'Work it out: trim the list, then read the pilot',
  minutes: 6,
  body: `${PRACTICE}, a made-up family doctor's office, wants an AI assistant on the shared appointments@ inbox of its front desk. The inbox gets booking requests, changes and cancellations, billing questions and, now and then, a question about symptoms that the clinical staff must answer. Someone at the front desk books every appointment. The assistant's job, in a sentence or two: *"${JOB}"*

The assistant's setup screen asks for these permissions, with an **Allow all** button at the bottom:

${permissionTable}

${MADE_UP}`,
  questions: [
    {
      q: `How many of the ${FACTS.permissionsOffered} permissions does the job need?`,
      answer: FACTS.permissionsNeeded,
      hint: 'Read the job again: reading, labeling, drafting, and where the drafts come from.',
      explain: `${FACTS.permissionsNeeded}: read the inbox, change labels, create drafts, and read the one standard-answers document so the drafts say the right thing. Everything else is outside the job.`,
    },
    {
      q: 'How many permissions should be switched off?',
      answer: FACTS.permissionsToRemove,
      explain: `${FACTS.permissionsToRemove}, more than two thirds of the list. ${PERMISSIONS.filter((p) => !p.needed).map((p) => `${p.what}: ${p.why}.`).join(' ')} Allow all would have given it every one of them, patient records included.`,
    },
    {
      q: `After two weeks, the log shows the assistant labeled ${PILOT.labelled} emails, and a person moved ${PILOT.corrected} of them to a different label. What percentage did a person correct?`,
      answer: FACTS.pilotCorrectedPercent,
      unit: '%',
      hint: 'Corrected divided by labeled, times 100.',
      explain: `${FACTS.pilotCorrectedPercent}%: ${PILOT.corrected} divided by ${PILOT.labelled}. About one email in seven ended up in the wrong place, and one of them could be a question for the clinical staff: good to know before anyone trusts its labels without looking.`,
    },
    {
      q: `The team's rule: widen nothing until corrections stay under ${PILOT.widenUnderPercent}% for two weeks in a row. With ${PILOT.labelled} emails in two weeks, corrections must stay below what number?`,
      answer: FACTS.widenUnderCount,
      hint: `${PILOT.widenUnderPercent}% of ${PILOT.labelled}.`,
      explain: `${FACTS.widenUnderCount}: ${PILOT.widenUnderPercent}% of ${PILOT.labelled}. At ${PILOT.corrected}, the assistant stays as it is: the team improves the labels and the standard answers, and counts again.`,
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: an AI assistant for the appointments inbox',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Tuesday morning.** You manage the office at ${PRACTICE}, a made-up family doctor's office. Imogen, who supervises the front desk, is excited: "The new AI assistant can connect to the appointments@ inbox! The setup screen has an **Allow all** button. Can you click it so we can start today? We're drowning in email since flu season started."`,
  start: 'allow',
  nodes: {
    allow: {
      text: 'The **Allow all** button is right there. What do you do first?',
      choices: [
        { label: 'Click Allow all: the tool is approved, so everything in it must be fine', explain: 'Approving a tool is not approving every permission it asks for. Allow all would give it sending, deleting, the patient records, the scheduling system and the patient portal, for a job that needs none of them.' },
        { label: 'Ask Imogen what exactly the assistant should do, in one sentence', to: 'job', explain: 'Every permission is judged against the job. Without the job, there is no way to say what it needs.' },
      ],
    },
    job: {
      text: 'Imogen thinks for a moment. Which sentence do you write down as the job?',
      choices: [
        { label: '"Handle the appointments inbox for us."', explain: 'Too vague to judge anything by: "handle" could mean read, reply, book, cancel, delete or forward. A vague job is how agents end up with every permission.' },
        { label: '"Read new email, label it by topic, and draft replies to booking questions from our standard answers for a person to check and send. Questions about symptoms or care go to the clinical staff, with no draft."', to: 'perms', explain: 'Clear and small: reading, labeling, drafting. A person sends and books, and the clinical staff answer anything about care.' },
      ],
    },
    perms: {
      text: 'You go through the setup screen together. Imogen asks: "Can we leave **Send** on? Patients wait days to hear back."',
      choices: [
        { label: 'Leave Send on, but only for replies marked urgent', explain: 'Urgent emails are the ones that most need a person to read them: some are about symptoms. If speed is the problem, the assistant can put urgent emails at the top of the list for the front desk and the clinical staff.' },
        { label: 'Turn off everything except reading, labeling, drafting and the standard-answers document. A person sends.', to: 'account', explain: 'Least privilege and read-only first. The drafts still save the front desk most of the typing.' },
      ],
    },
    account: {
      text: 'Next, the setup screen asks which account the assistant should sign in with. Caspian, who manages system accounts, is on the call. What do you choose?',
      choices: [
        { label: 'Your own account: you can see appointments@ already', explain: 'Your account reaches your own email and files too, and everything the assistant does would look like you did it. If something went wrong, nobody could tell.' },
        { label: 'The front desk\'s shared admin account, so it never runs into a locked door', explain: 'An admin account can reach everything, including the patient records and the scheduling system. The locked doors are the point.' },
        { label: 'Its own account, set up by Caspian, with access to appointments@ and the one document only', to: 'pilot', explain: 'Its own name in the log, exactly the job\'s access, and Caspian can switch it off without locking anyone out.' },
      ],
    },
    pilot: {
      text: 'It is connected. Imogen asks: "When can it start sending the replies itself?" What do you agree?',
      choices: [
        { label: 'Next week, if the first few drafts look good', explain: 'A few good drafts say little. Agree on what you will count and for how long first.' },
        { label: 'Drafts only for two weeks. Caspian and Imogen read the log each Friday and count the corrections. Then the team decides together, with the person who owns the AI rules.', to: 'review', explain: 'Start small, measure, then widen one step at a time, on purpose.' },
      ],
    },
    review: {
      text: `Two weeks later the log shows ${FACTS.pilotCorrected} of ${FACTS.pilotLabelled} labels were corrected, and one draft told a patient that a visit "is covered in full by your insurance", when nobody had checked the patient's coverage. Someone at the front desk caught it before sending. Imogen says: "It's mostly right. Let's turn on Send." What now?`,
      choices: [
        { label: 'Turn on Send for everything: mostly right is good enough', to: 'rushed' },
        { label: 'Stay on drafts. Fix the standard-answers document, tell the person who owns the AI rules about the wrong promise, and count again in two weeks.', to: 'done', explain: 'The person who caught the wrong promise is the reason it went nowhere. The numbers say not yet.' },
      ],
    },
    rushed: {
      text: 'Three days later the assistant tells a patient that a visit is covered in full. Nobody read it first, and nobody had checked. The patient comes in, and a few weeks later gets a bill for most of the visit. Start the ticket again: the pilot was telling you something.',
      end: 'retry',
    },
    done: {
      text: 'The drafts get better as the standard answers improve, the front desk spends its time on patients instead of the typing, and every reply is still read by a person. **What made it work:** the job in one sentence, only what it needed, its own account, a log someone read, and numbers before widening.',
      end: true,
    },
  },
  sources: AGENCY,
};

// The core's checks, with the ways a front desk says "a person sends" (the core's list says a
// person, a volunteer or staff sends)
const coreSetup = coreStep('setup-request');
const setupRequest = {
  ...coreSetup,
  mustUse: coreSetup.mustUse.map((rule, i) => (i === 2
    ? { ...rule, any: [...rule.any, 'desk send*', 'desk check*', 'desk read*', 'receptionist* send*', 'staff will send', 'someone will send', 'we will check', 'person will send', 'person will check'] }
    : rule)),
  title: 'Write it: the setup request, done properly',
  body: `Before the call with Caspian, Imogen drafted this request. Rewrite it so Caspian knows exactly what to set up.

${MADE_UP}`,
  source: 'Hi Caspian, please connect the AI assistant to appointments@ with full access so it can handle the inbox and reply automatically. Use my login so it can see everything it needs. Thanks!',
  model: 'Hi Caspian, could you connect the AI assistant to appointments@ so it can read new email, label it by topic and draft replies to booking questions? Someone at the front desk reads and sends every reply, and questions about symptoms or care go to the clinical staff with no draft, so please leave send, delete, the scheduling system, patient records, the patient portal and everything else off. Please give it its own account with access to appointments@ and the standard-answers document only, and keep its log on so we can read it each Friday. We\'ll run it as a two-week pilot before we widen anything. Thanks!',
};

const realApproval = coreStep('real-approval');
const buildStep = coreStep('build-it');
const CARD = swapText(buildStep.downloads[0].content(), [
  ['keep it with your team\'s AI rules sheet from Tutorial 5.)', 'keep it with your team\'s AI rules sheet from Tutorial 6.)'],
  ['   [ ] anything that changes records about people\n', '   [ ] anything that changes records about people\n   [ ] anything about a claim, coverage, an appeal or a patient\'s care:\n       an AI tool never decides one\n   [ ] anything that sends patient information outside the team\n'],
]);

export default editionOf(core, {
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
});
