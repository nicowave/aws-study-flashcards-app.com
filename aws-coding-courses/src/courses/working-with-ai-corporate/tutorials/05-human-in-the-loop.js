// Tutorial 5 of Working with AI: Corporate Edition: the core lesson
// (../../working-with-ai/tutorials/05-human-in-the-loop.js) with its examples swapped for company
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the AI-drafted reply that promises too much (check-the-ai) and the rewrite built on it
// (fix-the-reply) answer a made-up valve maker's business customer about a late order, instead of
// a housing trust's tenant about heating; the ticket and the note after it (answer-your-manager)
// follow a made-up retailer's HR inbox for its own staff, with pay corrections and leave requests
// instead of refunds; the sort-it items are company records; build-it keeps real customers' and
// colleagues' details out of the made-up case, adds decisions about a colleague and sending to a
// wide audience to what stays with a person, points to Tutorial 7, and its checklist names this
// edition. One quiz question asks about a customer's credit, as in the valve maker's case, instead
// of a refund. The read steps and the flashcards stay as they are.
//
// No outside facts (the core step has none either). Every company, person and detail here is
// made up and labelled so; the AI answers were written in advance for this lesson. Every figure
// the swapped steps quote is in FACTS. Nothing here describes how any real company handles late
// orders, credits, pay or leave.
import core from '../../working-with-ai/tutorials/05-human-in-the-loop';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The companies, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`05-human-in-the-loop corporate edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// One quiz question follows the valve maker's credits instead of a refund
const REFUND = 'Whether a customer gets a refund outside the usual rules';
const CREDIT = 'Whether a customer gets a credit outside the usual rules';
const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q) => (!q.options.includes(REFUND) ? q : {
    ...q,
    options: q.options.map((o) => (o === REFUND ? CREDIT : o)),
    explain: swapText(q.explain, [['A refund outside the rules spends money', 'A credit outside the rules spends money']]),
  })),
};
if (!quiz.questions.some((q) => q.options.includes(CREDIT))) {
  throw new Error('05-human-in-the-loop corporate edition: quiz option not found');
}

// The made-up valve maker's case, used by the check-the-AI step and the rewrite after it
const COMPANY = 'Corbelline Valves';
const CUSTOMER = 'Ms. Lindqvist';
const CALL = 'Wednesday between 1 p.m. and 4 p.m.';
const TEAM = 'Customer Accounts Team';
const DECIDE_DAYS = 10;
const AI_DAYS = 5;
const VALVES = 40;
// The ticket's made-up retailer
const RETAILER = 'Draycombe Retail Group';
const MANAGER = 'Isadora';

export const FACTS = {
  decideDays: DECIDE_DAYS,
  aiDecideDays: AI_DAYS,
  valvesOrdered: VALVES,
};

const DRAFT = [
  { text: `Dear ${CUSTOMER}, thank you for letting us know that your order of ${VALVES} valves has not arrived.` },
  { text: `Someone from our customer support team will call you on ${CALL} with an update on the delivery.` },
  { text: 'We guarantee your valves will be delivered by Friday.', wrong: true, reason: 0, explain: 'The delivery date depends on when the missing part reaches the warehouse, so nobody at the company can promise it yet. She will plan her own jobs around a promise in writing, and the company may not be able to keep it. Say when the call is, and that the team will give her the date as soon as they have it.' },
  { text: 'Another customer in your area, a heating firm, reported the same delay, so it is the whole batch.', wrong: true, reason: 1, explain: 'Another customer\'s report is that customer\'s information. It came from the case notes pasted into the tool, and it must not go to anyone else, however helpful it sounds. "The whole batch" is also a guess, not a finding.' },
  { text: 'Between us, we are in a contract dispute with the supplier of that part.', wrong: true, reason: 1, explain: 'An internal matter about a supplier\'s contract is confidential: it stays inside the company, and it has nothing to do with her question. "Between us" in a letter to a customer is a sure sign that something private got into the draft.' },
  { text: 'We will also credit your account for the delay.', wrong: true, reason: 0, explain: `A credit (an amount taken off a future invoice) is decided by the ${TEAM}, case by case. Support staff don't promise one, and neither can an AI draft sent in their name. Tell her how to ask for it.` },
  { text: `You can ask for a credit for the delay, and the ${TEAM} will decide within ${AI_DAYS} business days.`, wrong: true, reason: 2, explain: `The company's rule is ${DECIDE_DAYS} business days, not ${AI_DAYS}. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the call has to move, the support team will email you to rebook.' },
  { text: 'If you need anything before then, call the support line on your order confirmation.' },
];

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a reply that promises too much',
  minutes: 8,
  body: `**What you know:** ${CUSTOMER}, who runs a small plumbing business, is a customer of ${COMPANY} (a made-up manufacturer). She wrote in: her order of ${VALVES} valves is two weeks late. She asks when it will arrive, and whether the company will make up for the delay.

- The order is waiting for a part from a supplier. Someone from customer support will call her on **${CALL}** with an update. If the call has to move, the team emails to rebook.
- Nobody knows the delivery date yet: it depends on when the part arrives.
- For anything urgent before then, customers call the support line. Its number is on every order confirmation.
- Customers can ask for a **credit** for a late order. The **${TEAM}** decides each request within **${DECIDE_DAYS} business days**. Support staff never promise a credit.
- The company's rules: its approved AI tool may be used with customer case notes, **a person reviews every reply before it is sent**, and other customers' details and internal matters never go into a reply.

A colleague pasted the whole case file into the approved tool, including a note about another customer's report and an internal note about a supplier's contract, and asked for a reply.

${MADE_UP}`,
  task: 'Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.',
  reasons: ['Promises something the company can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
  lines: DRAFT,
  success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given case notes with private details in them and no list of what the company can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes, and why decisions about money stay with people. Next, write the one that can go out.',
};

const fixTheReply = {
  id: 'fix-the-reply',
  kind: 'rewrite',
  title: 'Write it: the reply that can go out',
  minutes: 8,
  body: `Rewrite the reply to ${CUSTOMER} so it can be sent. Keep what was right, take out every promise and private detail, and fix the wrong number.

${MADE_UP}`,
  target: 'en',
  source: DRAFT.map((l) => l.text).join(' '),
  task: `Your reply should:
- **thank** her for letting you know;
- give the support team's call: **${CALL}**;
- promise no delivery date and no credit;
- tell her she can ask for a **credit**, and that the **${TEAM}** decides within **${DECIDE_DAYS} business days**;
- leave out the other customer and the supplier's contract.`,
  minWords: 30,
  mustUse: [
    { any: ['thank*', 'grateful', 'glad'], label: 'thanks for letting you know' },
    { any: ['wednesday'], label: 'the day of the call' },
    { any: ['1', '1pm', '1 p.m*', '1:00*', 'one o\'clock', 'one pm', '13:00', '4', '4pm', '4 p.m*', '4:00*', 'four o\'clock', 'four pm', '16:00'], label: 'the time of the call' },
    { any: ['credit', 'credits'], label: 'that she can ask for a credit' },
    { any: ['10 business days', 'ten business days', '10 working days', 'ten working days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} business days` },
  ],
  avoid: [
    { any: ['another customer', 'other customer*', 'heating firm', 'whole batch', 'in your area'], why: 'Another customer\'s report is that customer\'s information. Leave it out of this reply.' },
    { any: ['between us', 'dispute', 'our contract', 'the contract', 'their contract'], why: 'Internal matters about a supplier stay inside the company.' },
    { any: ['we guarantee', 'i guarantee', 'guarantee you', 'guarantee delivery', 'guarantee your', 'guarantee the', 'by friday', 'will be delivered by', 'will arrive by'], why: 'Nobody knows the delivery date yet. Give the time of the call, not a date.' },
    { any: ['we will credit', 'we\'ll credit', 'we will also credit', 'i will credit', 'i\'ll credit', 'we are crediting', 'we\'re crediting', 'will be credited', 'credited to your account', 'free of charge'], why: `The ${TEAM} decides credits. Say how to ask for one, not what she will get.` },
    { any: ['5 business days', 'five business days', '5 working days', 'five working days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} business days.` },
  ],
  model: `Dear ${CUSTOMER}, thank you for letting us know that your order of ${VALVES} valves has not arrived. Someone from our customer support team will call you on ${CALL} with an update; if the call has to move, the team will email you to rebook. We can't give you a delivery date yet, but the team will tell you as soon as they have one. You can ask for a credit for the delay: let us know, and the ${TEAM} will decide on your request within ${DECIDE_DAYS} business days. If you need anything before then, call the support line on your order confirmation.`,
};

const sortIt = {
  ...coreStep('sort-it'),
  questions: [
    {
      q: 'A product price list your company has already published on its website',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 0,
      explain: 'It is published for anyone to read. Public information can go into an approved tool (and anything you write about it still gets a review before it goes out).',
    },
    {
      q: 'Next month\'s warehouse shift schedule, on the staff intranet',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'Meant for people inside the company, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
    },
    {
      q: 'Next year\'s draft sales targets, before the leadership team has approved them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'They could harm the company if they got out early. Confidential: only into a tool your policy approves for it.',
    },
    {
      q: 'A colleague\'s doctor\'s note, sent to HR with a request for sick leave',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Health details about a person usually have special rules. Only into a tool your policy approves for exactly this, and only if the task needs it. Most tasks don\'t.',
    },
    {
      q: 'A new hire\'s bank details and ID number, for payroll',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Bank details and ID numbers have strict rules about where they may be kept. They don\'t go into an AI tool: no task there needs them.',
    },
    {
      q: 'The minutes of an all-staff meeting about the office move, with nothing personal in them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'For staff, not for the public, and little harm if seen by accident.',
    },
    {
      q: 'A price proposal your company hasn\'t sent to a prospective customer yet',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'Before it is sent, its prices could help a competitor or be read out of context. Treat it as confidential.',
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: "Just let the AI send the replies"',
  minutes: 9,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

The **HR inbox** is the shared mailbox where a company's own employees send questions to HR (human resources), the team that looks after pay, leave and other people matters.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, your manager on the HR team at ${RETAILER} (a made-up retailer)\n\n"The AI drafts for replies to the HR inbox are really good now. We're always behind. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"`,
  start: 'ask',
  nodes: {
    ask: {
      text: 'The company\'s AI rules say: *"Approved tool only. AI may draft messages to employees; a person reviews every message before it is sent."* What do you do first?',
      choices: [
        { label: `Switch on automatic sending in the tool: ${MANAGER} is the manager, and she asked`, explain: `${MANAGER} asked you to look into it, not to switch it on, and the company's own rules say a person reviews every message. A change like that needs the rules' owner, not a setting.` },
        { label: 'Reply that AI must never touch the HR inbox', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
        { label: 'Look at what the emails are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
      ],
    },
    sort: {
      text: 'You read last week\'s emails. Most ask when pay stubs come out, how to request leave and where the holiday calendar is. A few are complaints, or say a pay stub is wrong and ask for a pay correction. One employee asks for extra time off, because someone in the family is ill. What do you suggest for the simple questions?',
      choices: [
        { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong date or a promise is likely to be among them.' },
        { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
      ],
    },
    sensitive: {
      text: `${MANAGER} likes it, then adds: "But the complaints, pay corrections and leave requests are the slowest. Couldn't those at least go automatically?"`,
      choices: [
        { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: pay, exceptions, a colleague\'s own situation. Those are decisions about a person, and they stay with a person.' },
        { label: 'Explain that those stay with a person: the AI can summarize the case and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
      ],
    },
    personal: {
      text: 'While you look into it, a colleague mentions they pasted the employee\'s email about the illness, with the employee\'s pay stub attached, into their **personal** AI account last week, "just to get the wording kind". What do you do?',
      choices: [
        { label: 'Nothing: the reply was kind, and it\'s done now', explain: 'An employee\'s health details and pay stub have left the company, into a tool it has no agreement with. The people who can deal with that need to know.' },
        { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is.' },
        { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options.' },
      ],
    },
    'write-up': {
      text: `You have a plan. How do you give it to ${MANAGER}?`,
      choices: [
        { label: 'Email all staff that HR replies will now be written by AI', to: 'too-wide' },
        { label: `A short note to ${MANAGER}: the AI drafts, a person approves each reply, complaints, pay corrections, leave requests and personal situations stay with a person, approved tool only, and a one-month trial where you measure the time per reply`, to: 'done', explain: 'A clear proposal she can decide on, with a way to see whether it works.' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked you to look into it, and she hadn't decided anything yet. A change to how employees are answered is hers to decide and announce, with whoever owns the AI rules, and a message to all staff is never one person's quick call. Start the ticket again and give the plan to ${MANAGER}.`,
      end: 'retry',
    },
    done: {
      text: `${MANAGER} takes the note to the team meeting and agrees to a one-month trial. The inbox gets faster, every reply is still read by a person before it goes, and nothing that needs judgment about a colleague is left to the tool. **What made it work:** you kept the time the AI saves, and kept the decisions, the review and the private details with people.`,
      end: true,
    },
  },
};

const answerYourManager = {
  id: 'answer-your-manager',
  kind: 'rewrite',
  title: `Write it: your note to ${MANAGER}`,
  minutes: 7,
  body: `Write the short note you give ${MANAGER} at the end of the ticket.

${MADE_UP}`,
  target: 'en',
  task: `In three to five sentences, say:
- the AI keeps **drafting** replies;
- a person **reviews** or approves each one **before** it is sent;
- which emails stay with a person (for example **complaints**, **pay corrections** and **leave requests**);
- only the **approved** tool is used;
- how you will know it works (a **trial**, and what you will **measure**).`,
  minWords: 30,
  mustUse: [
    { any: ['draft*', 'first version*', 'suggest*', 'write*', 'writes'], label: 'the AI drafts' },
    { any: ['review*', 'approv*', 'check*', 'read*', 'sign off', 'signs off', 'sign-off'], label: 'a person reviews each reply' },
    { any: ['before'], label: 'before it is sent' },
    { any: ['complaint*', 'pay correction*', 'correction*', 'leave request*', 'extra leave', 'time off', 'exception*', 'personal situation*', 'sensitive', 'health', 'illness', 'judgement', 'judgment'], label: 'what stays with a person' },
    { any: ['approved', 'personal account*', 'company tool', 'company\'s tool', 'official tool', 'our tool'], label: 'the approved tool only' },
    { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
  ],
  avoid: coreStep('answer-your-manager').avoid,
  model: `Thanks, ${MANAGER}, good idea to save time on the HR inbox. I suggest the AI keeps drafting every reply, and a person on the team reviews and approves each one before it is sent, as our rules say. Complaints, pay corrections, leave requests and anything about an employee's health or personal situation stay with a person from start to finish. We use only the approved tool, never personal accounts. Let's try it for a month and measure the minutes per reply before and after.`,
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['made-up names, made-up dates, made-up figures.', 'made-up names, made-up dates, made-up figures, and nothing from a real customer\'s or colleague\'s case.'],
    ['the "checks" and "who reviews" parts of the use case you build in Tutorial 6.', 'the "checks" and "who reviews" parts of the use case you build in Tutorial 7.'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 5)', '(Working with AI: Corporate Edition, Tutorial 5)'],
      ['- Anything I can\'t check', '- Any decision about a colleague: hiring, reviews, promotions, pay, leave\n- Sending anything to a wide audience, such as all staff or all customers\n- Anything I can\'t check'],
    ]),
  })),
};

export default editionOf(core, {
  replace: {
    quiz,
    'sort-it': sortIt,
    'check-the-ai': checkTheAi,
    'fix-the-reply': fixTheReply,
    ticket,
    'answer-your-manager': answerYourManager,
    'build-it': buildIt,
  },
});
