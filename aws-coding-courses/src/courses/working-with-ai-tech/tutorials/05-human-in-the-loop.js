// Tutorial 5 of Working with AI: Tech Edition: the core lesson
// (../../working-with-ai/tutorials/05-human-in-the-loop.js) with its examples swapped for tech
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the AI-drafted reply that promises too much (check-the-ai) and the rewrite built on it
// (fix-the-reply) answer a made-up software company's customer whose data export keeps failing,
// instead of a housing trust's tenant about heating; the ticket and the note after it
// (answer-your-manager) follow a made-up analytics company's support inbox, with outage complaints
// and service credits instead of refunds, and a pasted log with a key in it; the sort-it items are
// tech records; build-it keeps real keys, tokens, logs and customer details out of the made-up
// case, adds running code, changing accounts and touching production to what stays with a person,
// and points to Tutorial 7, and its checklist names this edition. The quiz, the read steps and the
// flashcards stay as they are.
//
// No outside facts (the core step has none either). Every organization, person and detail here is
// made up and labelled so; the AI answers were written in advance for this lesson. Every figure
// the swapped steps quote is in FACTS. Nothing here describes how any real company handles
// service credits or security reports.
import core from '../../working-with-ai/tutorials/05-human-in-the-loop';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`05-human-in-the-loop tech edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up software company's case, used by the check-the-AI step and the rewrite after it
const COMPANY = 'Tarrowfield Software';
const CUSTOMER = 'Ms. Ibekwe';
const CALL = 'Thursday between 9 a.m. and 12 noon';
const TEAM = 'Account Team';
const DECIDE_DAYS = 10;
const AI_DAYS = 5;
const ORG = 'Wrenhollow Analytics';
const MANAGER = 'Wystan';

export const FACTS = {
  decideDays: DECIDE_DAYS,
  aiDecideDays: AI_DAYS,
};

const DRAFT = [
  { text: `Dear ${CUSTOMER}, thank you for letting us know that your data export has been failing since Monday.` },
  { text: `One of our support engineers will call you on ${CALL} to go through it with you.` },
  { text: 'We guarantee the export will be working again by Friday.', wrong: true, reason: 0, explain: 'Nobody knows yet what is causing the failure, so nobody at the company can promise when it will be fixed. She will plan around a promise in writing, and the company may not be able to keep it. Say when the call is, and that the engineer will tell her what happens next.' },
  { text: 'Another customer, a law firm in your city, reported the same problem this week, so it is probably a fault in our latest release.', wrong: true, reason: 1, explain: 'Another customer\'s report is that customer\'s information. It came from the ticket notes pasted into the tool, and it must not go to anyone else, however helpful it sounds. "Probably a fault in our latest release" is also a guess, not a finding.' },
  { text: 'Between us, our engineering team is short-staffed this month, so fixes are running behind.', wrong: true, reason: 1, explain: 'How the engineering team is staffed is an internal matter: it stays inside the company, and it doesn\'t help her. "Between us" in a message to a customer is a sure sign that something private got into the draft.' },
  { text: 'We will also give you one month of service credit for the trouble.', wrong: true, reason: 0, explain: `Service credits are decided by the ${TEAM}, case by case. Support staff don't promise them, and neither can an AI draft sent in their name. Tell her how to ask for one.` },
  { text: `You can ask for a service credit, and the ${TEAM} will decide within ${AI_DAYS} business days.`, wrong: true, reason: 2, explain: `The company's rule is ${DECIDE_DAYS} business days, not ${AI_DAYS}. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the call has to move, the engineer will email you to rebook.' },
  { text: 'You can follow the progress of your ticket on the support page at any time.' },
];

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a reply that promises too much',
  minutes: 8,
  body: `**What you know:** ${CUSTOMER} manages a customer account at ${COMPANY} (a made-up company that sells project-planning software). Her team's **data export**, the button that saves all their project data to a file, has been failing since Monday. She asks when it will be fixed, and whether her company can have a **service credit**: money off the next bill for a service that didn't work as promised.

- One of the support engineers will call her on **${CALL}** to go through it. If the call has to move, the engineer emails to rebook.
- Nobody knows yet what is causing the failure, or when it will be fixed.
- Customers can follow their ticket on the support page.
- Customers can ask for a service credit. The **${TEAM}** decides each request within **${DECIDE_DAYS} business days**. Support staff never promise one.
- The company's rules: its approved AI tool may be used with ticket notes, **a person reviews every reply before it is sent**, and other customers' details and internal matters never go into a reply.

A colleague pasted the whole ticket history into the approved tool, including a note about another customer's report and an internal note about the engineering team, and asked for a reply.

${MADE_UP}`,
  task: 'Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.',
  reasons: ['Promises something the organization can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
  lines: DRAFT,
  success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given ticket notes with private details in them and no list of what the company can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes, and why promises about fixes and money stay with people. Next, write the one that can go out.',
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
- give the support engineer's call: **${CALL}**;
- promise no fix date and no credit;
- tell her she can ask for a **service credit**, and that the **${TEAM}** decides within **${DECIDE_DAYS} business days**;
- leave out the other customer and the engineering team's staffing.`,
  minWords: 30,
  mustUse: [
    { any: ['thank*', 'grateful', 'glad'], label: 'thanks for letting you know' },
    { any: ['thursday'], label: 'the day of the call' },
    { any: ['9', '9am', 'nine', '12', 'noon', 'twelve', 'midday'], label: 'the time of the call' },
    { any: ['credit', 'credits'], label: 'that she can ask for a service credit' },
    { any: ['10 business days', 'ten business days', '10 working days', 'ten working days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} business days` },
  ],
  avoid: [
    { any: ['law firm', 'another customer', 'other customer*', 'same problem', 'latest release'], why: 'Another customer\'s report is that customer\'s information. Leave it out of this reply.' },
    { any: ['between us', 'short-staffed', 'short staffed', 'understaffed', 'running behind', 'staffing'], why: 'How the engineering team is staffed stays inside the company.' },
    { any: ['we guarantee', 'i guarantee', 'guarantee you', 'guarantee the export', 'guarantee it', 'by friday', 'will be working again', 'will be fixed by'], why: 'Nobody knows yet what is causing the failure. Give the time of the call, not a fix date.' },
    { any: ['we will give you', 'we\'ll give you', 'one month of service credit', 'one month\'s', 'a month of credit', 'free month', 'we will credit', 'we\'ll credit'], why: `The ${TEAM} decides service credits. Say how to ask for one, not what she will get.` },
    { any: ['5 business days', 'five business days', '5 working days', 'five working days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} business days.` },
  ],
  model: `Dear ${CUSTOMER}, thank you for letting us know that your data export has been failing since Monday. One of our support engineers will call you on ${CALL} to go through it with you; if the call has to move, the engineer will email you to rebook. We can't say yet when it will be fixed, but the engineer will tell you what happens next after looking into it. You can ask for a service credit: let us know, and the ${TEAM} will decide on your request within ${DECIDE_DAYS} business days. You can follow the progress of your ticket on the support page at any time.`,
};

const sortIt = {
  ...coreStep('sort-it'),
  questions: [
    {
      q: 'Release notes your company has already published on its website',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 0,
      explain: 'They are published for anyone to read. Public information can go into an approved tool (and anything you write about it still gets a review before it goes out).',
    },
    {
      q: 'Next month\'s on-call rota (who handles urgent problems out of hours), on the team wiki',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'Meant for people inside the company, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
    },
    {
      q: 'Next year\'s product roadmap (the plan of what will be built and when), before it is announced',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'It could harm the company if it got out early: competitors would read it, and customers would plan around dates that may change. Confidential: only into a tool your policy approves for it.',
    },
    {
      q: 'A screenshot in a support ticket from a hospital customer, showing a patient\'s record',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Health information about a person usually has special rules, and it isn\'t even your company\'s information: it belongs to the customer and their patient. Only into a tool your policy approves for exactly this, and only if the task needs it.',
    },
    {
      q: 'A customer\'s payment card number that turns up in a log attached to a bug report',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Card numbers have strict rules about where they may be stored. They don\'t go into an AI tool: no task there needs one. Tell the person your rules name, so the log can be cleaned up.',
    },
    {
      q: 'The minutes of an all-staff meeting about the office move, with nothing personal in them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'For staff, not for the public, and little harm if seen by accident.',
    },
    {
      q: 'The details of a security flaw in your product that isn\'t fixed yet',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'Before it is fixed, the details could help someone misuse the flaw. Treat them as confidential, and follow your security team\'s rules for who may see them.',
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: "Just let the AI send the replies"',
  minutes: 9,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

An **outage** is a time when the product stops working for customers. A **log** is the record a program writes as it runs. An **API key** is a secret code that lets one program use another's services, so it works like a password.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, support manager at ${ORG} (a made-up company that sells reporting software)\n\n"The AI drafts for ticket replies are really good now. We're always behind on the queue. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"`,
  start: 'ask',
  nodes: {
    ask: {
      text: 'The company\'s AI rules say: *"Approved tool only. AI may draft replies to customers; a person reviews every reply before it is sent."* What do you do first?',
      choices: [
        { label: `Switch on automatic sending in the tool: ${MANAGER} is the manager, and he asked`, explain: `${MANAGER} asked you to look into it, not to switch it on, and the company's own rules say a person reviews every reply. A change like that needs the rules' owner, not a setting.` },
        { label: 'Reply that AI must never touch customer tickets', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
        { label: 'Look at what the tickets are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
      ],
    },
    sort: {
      text: 'You read last week\'s tickets. Most ask how to reset a password, how to add a user and how to export a report. A few are complaints about last Tuesday\'s outage or requests for a service credit. One customer writes that a fault lost a week of her team\'s work, the day before a deadline. What do you suggest for the simple questions?',
      choices: [
        { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong step or a promise is likely to be among them.' },
        { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
      ],
    },
    sensitive: {
      text: `${MANAGER} likes it, then adds: "But the outage complaints and credit requests are the slowest. Couldn't those at least go automatically?"`,
      choices: [
        { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: money, promises about fixes, a customer\'s own situation. Those are exactly the decisions that stay with a person.' },
        { label: 'Explain that those stay with a person: the AI can summarize the ticket and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
      ],
    },
    personal: {
      text: 'While you look into it, a colleague mentions they pasted a customer\'s log into their **personal** AI account last week, "just to work out the error". The log had the customer\'s staff email addresses in it, and an API key. What do you do?',
      choices: [
        { label: 'Nothing: they found the error, and it\'s done now', explain: 'Customer details and a working key have left the company, into a tool it has no agreement with. A key someone else may have seen can be used like a password until it is replaced. The people who can deal with that need to know.' },
        { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is, such as replacing the key.' },
        { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options, such as replacing the key before anyone can use it.' },
      ],
    },
    'write-up': {
      text: `You have a plan. How do you give it to ${MANAGER}?`,
      choices: [
        { label: 'Email all the customers that replies will now be written by AI', to: 'too-wide' },
        { label: `A short note to ${MANAGER}: the AI drafts, a person approves each reply, outage complaints, credit requests and upset customers stay with a person, approved tool only, and a one-month trial where you measure the time per reply`, to: 'done', explain: 'A clear proposal he can decide on, with a way to see whether it works.' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked you to look into it, and he hadn't decided anything yet. A change to how customers are answered is his to decide and announce, with whoever owns the AI rules. Start the ticket again and give the plan to ${MANAGER}.`,
      end: 'retry',
    },
    done: {
      text: `${MANAGER} takes the note to the team meeting and agrees to a one-month trial. The queue moves faster, every reply is still read by a person before it goes, and nothing that needs judgment is left to the tool. **What made it work:** you kept the time the AI saves, and kept the decisions, the review and the private details with people.`,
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
- which tickets stay with a person (for example **outage complaints** and **credit requests**);
- only the **approved** tool is used;
- how you will know it works (a **trial**, and what you will **measure**).`,
  minWords: 30,
  mustUse: [
    { any: ['draft*', 'first version*', 'suggest*', 'write*', 'writes'], label: 'the AI drafts' },
    { any: ['review*', 'approv*', 'check*', 'read*', 'sign off', 'signs off', 'sign-off'], label: 'a person reviews each reply' },
    { any: ['before'], label: 'before it is sent' },
    { any: ['complaint*', 'outage*', 'credit*', 'refund*', 'exception*', 'upset', 'lost work', 'sensitive', 'judgement', 'judgment', 'escalat*'], label: 'what stays with a person' },
    { any: ['approved', 'personal account*', 'company\'s tool', 'official tool', 'our tool', 'company tool'], label: 'the approved tool only' },
    { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
  ],
  avoid: coreStep('answer-your-manager').avoid,
  model: `Thanks, ${MANAGER}, good idea to save time on the queue. I suggest the AI keeps drafting every reply, and a person reviews and approves each one before it is sent, as our rules say. Outage complaints, service credit requests and any customer who has lost work stay with a person from start to finish. We use only the approved tool, never personal accounts. Let's try it for a month and measure the minutes per reply before and after.`,
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['made-up names, made-up dates, made-up figures.', 'made-up names, made-up dates, made-up figures, and never a real key, password, token, log or customer detail.'],
    ['the "checks" and "who reviews" parts of the use case you build in Tutorial 6.', 'the "checks" and "who reviews" parts of the use case you build in Tutorial 7.'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 5)', '(Working with AI: Tech Edition, Tutorial 5)'],
      ['- Anything that spends money or makes an exception to the rules', '- Anything that spends money or makes an exception to the rules\n- Running code, changing an account or touching production (the live systems customers use)'],
    ]),
  })),
};

export default editionOf(core, {
  replace: {
    'sort-it': sortIt,
    'check-the-ai': checkTheAi,
    'fix-the-reply': fixTheReply,
    ticket,
    'answer-your-manager': answerYourManager,
    'build-it': buildIt,
  },
});
