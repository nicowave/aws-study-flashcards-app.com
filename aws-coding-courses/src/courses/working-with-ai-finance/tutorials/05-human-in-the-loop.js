// Tutorial 5 of Working with AI: Finance Edition: the core lesson
// (../../working-with-ai/tutorials/05-human-in-the-loop.js) with its examples swapped for finance
// ones through editionOf (src/shared/edition.js). Never edit the core file for the edition: swap a
// step here by its core id instead.
//
// Swapped: the AI-drafted reply that promises too much (check-the-ai) and the rewrite built on it
// (fix-the-reply) answer a made-up credit union's member about a card payment he doesn't
// recognize, instead of a housing trust's tenant about heating; the ticket and the note after it
// (answer-your-manager) follow a made-up bookkeeping firm's client inbox, with late-fee waivers and
// deadline extensions instead of refunds; the sort-it items are finance records; build-it keeps
// real account and card numbers out of the made-up case, adds payments to what stays with a
// person, points to Tutorial 7, and its checklist names this edition. The quiz (its refund
// question is already finance work), the read steps and the flashcards stay as they are.
//
// No outside facts (the core step has none either). Every organization, person and detail here is
// made up and labelled so; the AI answers were written in advance for this lesson. Every figure
// the swapped steps quote is in FACTS. Nothing here describes how any real institution handles
// disputes or fees.
import core from '../../working-with-ai/tutorials/05-human-in-the-loop';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`05-human-in-the-loop finance edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up credit union's case, used by the check-the-AI step and the rewrite after it
const CREDIT_UNION = 'Ambersett Credit Union';
const MEMBER = 'Mr. Okafor';
const CALL = 'Thursday between 9 a.m. and 12 noon';
const TEAM = 'Member Care Team';
const DECIDE_DAYS = 10;
const AI_DAYS = 5;
const PAYMENT = 186;
const CARD_FEE = 25;
const FIRM = 'Thrushcombe Bookkeeping';
const MANAGER = 'Celestine';

export const FACTS = {
  decideDays: DECIDE_DAYS,
  aiDecideDays: AI_DAYS,
  payment: PAYMENT,
  cardFee: CARD_FEE,
};

const DRAFT = [
  { text: `Dear ${MEMBER}, thank you for letting us know about the card payment you don't recognize.` },
  { text: `Someone from our card disputes team will call you on ${CALL} to go through it with you.` },
  { text: `We guarantee the $${PAYMENT} will be back in your account by Friday.`, wrong: true, reason: 0, explain: 'Whether the money is returned, and when, depends on what the disputes team finds, so nobody at the credit union can promise it yet. He will plan around a promise in writing, and the credit union may not be able to keep it. Say when the call is, and that the team will tell him what happens next.' },
  { text: 'Another member on your street reported the same online store last week, so it is probably the same fraud.', wrong: true, reason: 1, explain: 'Another member\'s report is that member\'s information. It came from the case notes pasted into the tool, and it must not go to anyone else, however helpful it sounds. "Probably the same fraud" is also a guess, not a finding.' },
  { text: 'Between us, our contract with the card processor is up for renewal and we may switch providers.', wrong: true, reason: 1, explain: 'An internal matter about a supplier\'s contract is confidential: it stays inside the team, and it has nothing to do with his question. "Between us" in a letter to a member is a sure sign that something private got into the draft.' },
  { text: `We will also refund the $${CARD_FEE} replacement-card fee.`, wrong: true, reason: 0, explain: `Fee refunds are decided by the ${TEAM}, case by case. Staff don't promise them, and neither can an AI draft sent in their name. Tell him how to ask for it.` },
  { text: `You can ask for the replacement-card fee to be refunded, and the ${TEAM} will decide within ${AI_DAYS} business days.`, wrong: true, reason: 2, explain: `The credit union's rule is ${DECIDE_DAYS} business days, not ${AI_DAYS}. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the call has to move, the disputes team will text you to rebook.' },
  { text: 'If you need anything before then, call the 24-hour card line on the back of your card.' },
];

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a reply that promises too much',
  minutes: 8,
  body: `**What you know:** ${MEMBER}, a member of ${CREDIT_UNION} (a member-owned savings and lending cooperative), wrote in. There is a card payment of $${PAYMENT} to an online store on his statement that he doesn't recognize. His card has been blocked and replaced. He asks whether he will get the money back, and whether the $${CARD_FEE} replacement-card fee will be refunded.

- Someone from the card disputes team will call him on **${CALL}** to go through it. If the call has to move, the team texts to rebook.
- Whether the payment is returned depends on what the disputes team finds. Nobody knows yet.
- For anything urgent before then, members call the 24-hour card line. Its number is on the back of every card.
- Members can ask for a fee to be refunded. The **${TEAM}** decides each request within **${DECIDE_DAYS} business days**. Staff never promise a refund.
- The credit union's rules: its approved AI tool may be used with member case notes, **a person reviews every reply before it is sent**, and other members' details and internal matters never go into a reply.

A colleague pasted the whole case file into the approved tool, including a note about another member's report and an internal note about the card processor's contract, and asked for a reply.

${MADE_UP}`,
  task: 'Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.',
  reasons: ['Promises something the organization can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
  lines: DRAFT,
  success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given case notes with private details in them and no list of what the credit union can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes, and why decisions about money stay with people. Next, write the one that can go out.',
};

const fixTheReply = {
  id: 'fix-the-reply',
  kind: 'rewrite',
  title: 'Write it: the reply that can go out',
  minutes: 8,
  body: `Rewrite the reply to ${MEMBER} so it can be sent. Keep what was right, take out every promise and private detail, and fix the wrong number.

${MADE_UP}`,
  target: 'en',
  source: DRAFT.map((l) => l.text).join(' '),
  task: `Your reply should:
- **thank** him for letting you know;
- give the disputes team's call: **${CALL}**;
- promise no outcome for the payment and no refund of the fee;
- tell him he can ask for the **fee** to be refunded, and that the **${TEAM}** decides within **${DECIDE_DAYS} business days**;
- leave out the other member and the card processor.`,
  minWords: 30,
  mustUse: [
    { any: ['thank*', 'grateful', 'glad'], label: 'thanks for letting you know' },
    { any: ['thursday'], label: 'the day of the call' },
    { any: ['9', '9am', 'nine', '12', 'noon', 'twelve', 'midday'], label: 'the time of the call' },
    { any: ['fee', 'fees'], label: 'that he can ask for the fee to be refunded' },
    { any: ['10 business days', 'ten business days', '10 working days', 'ten working days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} business days` },
  ],
  avoid: [
    { any: ['neighbo*', 'your street', 'another member', 'other member', 'same fraud'], why: 'Another member\'s report is that member\'s information. Leave it out of this reply.' },
    { any: ['between us', 'processor', 'our contract', 'the contract', 'renewal', 'switch provider*'], why: 'Internal matters about the card processor stay inside the team.' },
    { any: ['we guarantee', 'i guarantee', 'guarantee you', 'guarantee the money', 'guarantee the payment', 'guarantee your money', 'by friday', 'will be back in your account', 'you will get your money back', 'you\'ll get your money back'], why: 'Nobody knows yet what the disputes team will find. Give the time of the call, not an outcome.' },
    { any: ['we will refund', 'we\'ll refund', 'we will also refund', 'fee will be refunded', 'we will waive', 'we\'ll waive', 'free of charge'], why: `The ${TEAM} decides fee refunds. Say how to ask for one, not what he will get.` },
    { any: ['5 business days', 'five business days', '5 working days', 'five working days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} business days.` },
  ],
  model: `Dear ${MEMBER}, thank you for letting us know about the card payment you don't recognize. Someone from our card disputes team will call you on ${CALL} to go through it with you; if the call has to move, the team will text you to rebook. We can't say yet what will happen with the payment, but the team will tell you after they have looked into it. You can ask for the replacement-card fee to be refunded: let us know, and the ${TEAM} will decide on your request within ${DECIDE_DAYS} business days. If you need anything before then, call the 24-hour card line on the back of your card.`,
};

const sortIt = {
  ...coreStep('sort-it'),
  questions: [
    {
      q: 'A savings account\'s interest rate that your bank has already published on its website',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 0,
      explain: 'It is published for anyone to read. Public information can go into an approved tool (and anything you write about it still gets a review before it goes out).',
    },
    {
      q: 'Next month\'s branch staff rota, on the staff intranet',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'Meant for people inside the organization, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
    },
    {
      q: 'Next year\'s draft budget forecast, before the finance director has approved it',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'It could harm the organization if it got out early. Confidential: only into a tool your policy approves for it.',
    },
    {
      q: 'A customer\'s loan application, with their income and the debts they owe',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Financial information about a person usually has special rules. Only into a tool your policy approves for exactly this, and only if the task needs it.',
    },
    {
      q: 'A customer\'s payment card number, read out over the phone',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Card numbers have strict rules about where they may be written down. They don\'t go into an AI tool: no task there needs one.',
    },
    {
      q: 'The minutes of an all-staff meeting about the office move, with nothing personal in them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'For staff, not for the public, and little harm if seen by accident.',
    },
    {
      q: 'A fee proposal your firm hasn\'t sent to a prospective client yet',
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

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, your manager at ${FIRM} (a made-up bookkeeping firm for small businesses)\n\n"The AI drafts for client emails are really good now. We're always behind on the inbox. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"`,
  start: 'ask',
  nodes: {
    ask: {
      text: 'The firm\'s AI rules say: *"Approved tool only. AI may draft messages to clients; a person reviews every message before it is sent."* What do you do first?',
      choices: [
        { label: `Switch on automatic sending in the tool: ${MANAGER} is the manager, and she asked`, explain: `${MANAGER} asked you to look into it, not to switch it on, and the firm's own rules say a person reviews every message. A change like that needs the rules' owner, not a setting.` },
        { label: 'Reply that AI must never touch client emails', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
        { label: 'Look at what the emails are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
      ],
    },
    sort: {
      text: 'You read last week\'s emails. Most ask when receipts are due, how to upload bank statements and how to update contact details. A few are complaints or requests to waive a late fee. One client asks for more time to send their records, because someone in the family is ill. What do you suggest for the simple questions?',
      choices: [
        { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong deadline or a promise is likely to be among them.' },
        { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
      ],
    },
    sensitive: {
      text: `${MANAGER} likes it, then adds: "But the complaints and fee waivers are the slowest. Couldn't those at least go automatically?"`,
      choices: [
        { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: money, exceptions, a client\'s own situation. Those are exactly the decisions that stay with a person.' },
        { label: 'Explain that those stay with a person: the AI can summarize the case and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
      ],
    },
    personal: {
      text: 'While you look into it, a colleague mentions they pasted the client\'s email about the illness, with the client\'s bank statement attached, into their **personal** AI account last week, "just to get the wording kind". What do you do?',
      choices: [
        { label: 'Nothing: the reply was kind, and it\'s done now', explain: 'A client\'s health details and bank statement have left the firm, into a tool it has no agreement with. The people who can deal with that need to know.' },
        { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is.' },
        { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options.' },
      ],
    },
    'write-up': {
      text: `You have a plan. How do you give it to ${MANAGER}?`,
      choices: [
        { label: 'Email all the clients that replies will now be written by AI', to: 'too-wide' },
        { label: `A short note to ${MANAGER}: the AI drafts, a person approves each reply, complaints, fee waivers, extensions and personal situations stay with a person, approved tool only, and a one-month trial where you measure the time per reply`, to: 'done', explain: 'A clear proposal she can decide on, with a way to see whether it works.' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked you to look into it, and she hadn't decided anything yet. A change to how clients are answered is hers to decide and announce, with whoever owns the AI rules. Start the ticket again and give the plan to ${MANAGER}.`,
      end: 'retry',
    },
    done: {
      text: `${MANAGER} takes the note to the team meeting and agrees to a one-month trial. The inbox gets faster, every reply is still read by a person before it goes, and nothing that needs judgment is left to the tool. **What made it work:** you kept the time the AI saves, and kept the decisions, the review and the private details with people.`,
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
- which emails stay with a person (for example **complaints** and **fee waivers**);
- only the **approved** tool is used;
- how you will know it works (a **trial**, and what you will **measure**).`,
  minWords: 30,
  mustUse: [
    { any: ['draft*', 'first version*', 'suggest*', 'write*', 'writes'], label: 'the AI drafts' },
    { any: ['review*', 'approv*', 'check*', 'read*', 'sign off', 'signs off', 'sign-off'], label: 'a person reviews each reply' },
    { any: ['before'], label: 'before it is sent' },
    { any: ['complaint*', 'waiver*', 'waive*', 'late fee*', 'refund*', 'extension*', 'exception*', 'personal situation*', 'sensitive', 'health', 'illness', 'judgement', 'judgment'], label: 'what stays with a person' },
    { any: ['approved', 'personal account*', 'firm\'s tool', 'official tool', 'our tool', 'company tool'], label: 'the approved tool only' },
    { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
  ],
  avoid: coreStep('answer-your-manager').avoid,
  model: `Thanks, ${MANAGER}, good idea to save time on the inbox. I suggest the AI keeps drafting every reply, and a person reviews and approves each one before it is sent, as our rules say. Complaints, late-fee waivers, extensions and anything about a client's health or personal situation stay with a person from start to finish. We use only the approved tool, never personal accounts. Let's try it for a month and measure the minutes per reply before and after.`,
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['made-up names, made-up dates, made-up figures.', 'made-up names, made-up dates, made-up figures, and never a real account or card number.'],
    ['the "checks" and "who reviews" parts of the use case you build in Tutorial 6.', 'the "checks" and "who reviews" parts of the use case you build in Tutorial 7.'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 5)', '(Working with AI: Finance Edition, Tutorial 5)'],
      ['- Anything that spends money or makes an exception to the rules', '- Anything that spends money or makes an exception to the rules\n- Approving, releasing or changing any payment'],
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
