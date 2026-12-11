// Tutorial 5 of Working with AI: Nonprofit and Development Edition: the core lesson
// (../../working-with-ai/tutorials/05-human-in-the-loop.js) with its examples swapped for nonprofit
// and development ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped: the AI-drafted reply that promises too much (check-the-ai) and the rewrite built on it
// (fix-the-reply) answer a client of a made-up refugee welcome service about an English class and
// travel support, instead of a housing trust's tenant about heating (the client's dignity kept:
// nothing about her past, her status or politics); the ticket and the note after it
// (answer-your-manager) follow a made-up youth arts trust's family inbox, with fee waivers instead
// of refunds; the sort-it items are nonprofit records; one quiz question asks about a fee waiver
// instead of a customer refund; build-it names the people nonprofits reply to, points to
// Tutorial 7 and its checklist names this edition. The read steps and the flashcards are
// sector-neutral and stay as they are.
//
// No outside facts (the core step has none either). Every organization, person and detail here is
// made up and labelled so; the AI answers were written in advance for this lesson. Every figure
// the swapped steps quote is in FACTS.
import core from '../../working-with-ai/tutorials/05-human-in-the-loop';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`05-human-in-the-loop edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// The made-up welcome service's case, used by the check-the-AI step and the rewrite after it
const SERVICE = 'Linnet Bay Refugee Welcome Service';
const CLIENT = 'Ms. Petrosyan';
const CALL = 'Tuesday between 2 and 5 p.m.';
const PANEL = 'Support Panel';
const DECIDE_DAYS = 10;
const AI_DAYS = 5;
const ARTS = 'Pennwhistle Youth Arts Trust';
const MANAGER = 'Ottoline';

export const FACTS = {
  decideDays: DECIDE_DAYS,
  aiDecideDays: AI_DAYS,
};

const DRAFT = [
  { text: `Dear ${CLIENT}, thank you for your message, and for wanting to join our English classes.` },
  { text: `A class coordinator will call you on ${CALL} to talk through the classes and find the right level for you.` },
  { text: 'We guarantee you a place in the evening class that starts next month.', wrong: true, reason: 0, explain: 'Places depend on the level check in the call and on which classes have room, so nobody at the service can promise one yet. She will plan around a promise in writing, and the service may not be able to keep it. Say when the call is, and that you will tell her after it.' },
  { text: 'Your neighbor in Apartment 4 also asked about the evening class, so you could travel there together.', wrong: true, reason: 1, explain: 'Another client\'s request is that client\'s information. It came from the case notes pasted into the tool, and it must not go to anyone else, however kind the idea sounds.' },
  { text: 'Between us, our partner college may stop funding the evening class next year.', wrong: true, reason: 1, explain: 'An internal matter about a partner\'s funding is confidential: it stays inside the team, and it would worry her for no reason. "Between us" in a letter to a client is a sure sign that something private got into the draft.' },
  { text: 'We will also give you a free monthly bus pass.', wrong: true, reason: 0, explain: `Travel support is decided by the ${PANEL}, case by case. Staff don't promise any kind or amount of support, and neither can an AI draft sent in their name. Tell her how to ask for it.` },
  { text: `You can ask for help with travel costs, and the ${PANEL} will decide within ${AI_DAYS} working days.`, wrong: true, reason: 2, explain: `The service's rule is ${DECIDE_DAYS} working days, not ${AI_DAYS}. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the call has to move, the coordinator will text you to rebook.' },
  { text: 'If you need anything before then, call the welcome desk on the number on your welcome card.' },
];

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a reply that promises too much',
  minutes: 8,
  body: `**What you know:** ${CLIENT}, a client of the ${SERVICE} (a charity that helps refugees and other newcomers settle in), wrote in. She would like to join the evening English class, and asks whether the service can help with her bus fares to get there.

- A class coordinator will call her on **${CALL}** to talk through the classes and check her level. If the call has to move, the coordinator texts to rebook.
- Which class has a place depends on the level check and on which classes have room. Nobody knows yet.
- For anything urgent before then, clients call the welcome desk. Its number is on every client's welcome card.
- Clients can ask for help with travel costs. The **${PANEL}** decides each request within **${DECIDE_DAYS} working days**. Staff never promise an amount or a kind of support.
- The service's rules: its approved AI tool may be used with client case notes, **a person reviews every reply before it is sent**, and other clients' details and internal matters never go into a reply.

A colleague pasted the whole case file into the approved tool, including a note about another client's request and an internal note about the partner college's funding, and asked for a reply.

${MADE_UP}`,
  task: `Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.`,
  reasons: ['Promises something the organization can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
  lines: DRAFT,
  success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given case notes with private details in them and no list of what the service can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes. Next, write the one that can go out.',
};

const fixTheReply = {
  id: 'fix-the-reply',
  kind: 'rewrite',
  title: 'Write it: the reply that can go out',
  minutes: 8,
  body: `Rewrite the reply to ${CLIENT} so it can be sent. Keep what was right, take out every promise and private detail, and fix the wrong number.

${MADE_UP}`,
  target: 'en',
  source: DRAFT.map((l) => l.text).join(' '),
  task: `Your reply should:
- **thank** her for her message;
- give the coordinator's call: **${CALL}**;
- promise no place in a class and no kind or amount of support;
- tell her she can ask for help with **travel** costs, and that the **${PANEL}** decides within **${DECIDE_DAYS} working days**;
- leave out the other client and the partner college.`,
  minWords: 30,
  mustUse: [
    { any: ['thank*', 'grateful', 'glad'], label: 'thanks for her message' },
    { any: ['tuesday'], label: 'the day of the call' },
    { any: ['2', '2pm', 'two', '5', '5pm', 'five',], label: 'the time of the call' },
    { any: ['travel*', 'bus fare*', 'fares', 'transport*'], label: 'that she can ask for help with travel costs' },
    { any: ['10 working days', 'ten working days', '10 business days', 'ten business days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} working days` },
  ],
  avoid: [
    { any: ['neighbo*', 'apartment 4', 'flat 4', 'unit 4', 'another client', 'other client'], why: 'Another client\'s request is that client\'s information. Leave it out of this reply.' },
    { any: ['between us', 'partner college', 'stop funding', 'funding'], why: 'Internal matters about the partner college stay inside the team.' },
    { any: ['we guarantee', 'i guarantee', 'guarantee you', 'guaranteed place', 'you have a place', 'your place is', 'place is confirmed', 'place is yours'], why: 'Nobody knows yet which class has a place. Give the time of the call, not a place.' },
    { any: ['bus pass', 'free pass', 'free travel', 'we will pay', 'we\'ll pay', 'we will cover', 'we\'ll cover'], why: `The ${PANEL} decides travel support. Say how to ask for it, not what she will get.` },
    { any: ['5 working days', 'five working days', '5 business days', 'five business days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} working days.` },
  ],
  model: `Dear ${CLIENT}, thank you for your message, and for wanting to join our English classes. A class coordinator will call you on ${CALL} to talk through the classes and find the right level for you; if the call has to move, the coordinator will text you to rebook. We can't say yet which class will have a place, but we will tell you after the call. You can ask for help with travel costs: let us know, and the ${PANEL} will decide on your request within ${DECIDE_DAYS} working days. If you need anything before then, call the welcome desk on the number on your welcome card.`,
};

const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q, i) => (i !== 1 ? q : {
    ...q,
    options: q.options.map((o) => (o === 'Whether a customer gets a refund outside the usual rules' ? 'Whether a family gets a fee waiver outside the usual rules' : o)),
    explain: swapText(q.explain, [['A refund outside the rules spends money', 'A fee waiver outside the rules spends money']]),
  })),
};
if (!quiz.questions[1].options.includes('Whether a family gets a fee waiver outside the usual rules')) {
  throw new Error('05-human-in-the-loop edition: quiz option not found');
}

const sortIt = {
  ...coreStep('sort-it'),
  questions: [
    {
      q: 'A volunteer role description your organization has already published on its website',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 0,
      explain: 'It is published for anyone to read. Public information can go into an approved tool (and the description still gets a review before a new version goes out).',
    },
    {
      q: 'Next month\'s volunteer rota, on the staff shared drive',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'Meant for people inside the organization, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
    },
    {
      q: 'Next year\'s draft budget, before the trustees have approved it',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'It could harm the organization if it got out early. Confidential: only into a tool your policy approves for it.',
    },
    {
      q: 'A client\'s health notes, kept by a community health outreach team',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Health information about a person usually has special rules. Only into a tool your policy approves for exactly this, and only if the task needs it.',
    },
    {
      q: 'A donor\'s payment card number, read out over the phone',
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
      q: 'A grant application your organization hasn\'t sent yet, with its budget',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'Before it is sent, its plans and figures could help a competing applicant or be read out of context. Treat it as confidential.',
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
  ticket: `**From:** ${MANAGER}, your manager at the ${ARTS} (a made-up youth arts charity)\n\n"The AI drafts for emails from families are really good now. We're always behind on the inbox. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"`,
  start: 'ask',
  nodes: {
    ask: {
      text: 'The trust\'s AI rules say: *"Approved tool only. AI may draft messages to families and young people; a person reviews every message before it is sent."* What do you do first?',
      choices: [
        { label: `Switch on automatic sending in the tool: ${MANAGER} is the manager, and she asked`, explain: `${MANAGER} asked you to look into it, not to switch it on, and the trust's own rules say a person reviews every message. A change like that needs the rules' owner, not a setting.` },
        { label: 'Reply that AI must never touch emails to families', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
        { label: 'Look at what the emails are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
      ],
    },
    sort: {
      text: 'You read last week\'s emails. Most ask about workshop dates, what to bring and how to update contact details. A few are complaints or requests to waive the workshop fee. One parent asks for a late place for their child, who has been ill. What do you suggest for the simple questions?',
      choices: [
        { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong date or a promise is likely to be among them.' },
        { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
      ],
    },
    sensitive: {
      text: `${MANAGER} likes it, then adds: "But the complaints and fee waivers are the slowest. Couldn't those at least go automatically?"`,
      choices: [
        { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: money, exceptions, a family\'s own situation. Those are exactly the decisions that stay with a person.' },
        { label: 'Explain that those stay with a person: the AI can summarize the case and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
      ],
    },
    personal: {
      text: 'While you look into it, a colleague mentions they pasted the parent\'s email about the child\'s illness into their **personal** AI account last week, "just to get the wording kind". What do you do?',
      choices: [
        { label: 'Nothing: the reply was kind, and it\'s done now', explain: 'A child\'s health details have left the trust, into a tool it has no agreement with. The people who can deal with that need to know.' },
        { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is.' },
        { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options.' },
      ],
    },
    'write-up': {
      text: `You have a plan. How do you give it to ${MANAGER}?`,
      choices: [
        { label: 'Email all the families that replies will now be written by AI', to: 'too-wide' },
        { label: `A short note to ${MANAGER}: the AI drafts, a person approves each reply, complaints, fee waivers and personal situations stay with a person, approved tool only, and a one-month trial where you measure the time per reply`, to: 'done', explain: 'A clear proposal she can decide on, with a way to see whether it works.' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked you to look into it, and she hadn't decided anything yet. A change to how families are answered is hers to decide and announce, with whoever owns the AI rules. Start the ticket again and give the plan to ${MANAGER}.`,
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
    { any: ['complaint*', 'waiver*', 'waive*', 'refund*', 'exception*', 'personal situation*', 'sensitive', 'health', 'illness', 'judgement', 'judgment'], label: 'what stays with a person' },
    { any: ['approved', 'personal account*', 'official tool', 'our tool', 'trust\'s tool'], label: 'the approved tool only' },
    { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
  ],
  avoid: coreStep('answer-your-manager').avoid,
  model: `Thanks, ${MANAGER}, good idea to save time on the inbox. I suggest the AI keeps drafting every reply, and a person reviews and approves each one before it is sent, as our rules say. Complaints, fee waivers and anything about a child's health or a family's situation stay with a person from start to finish. We use only the approved tool, never personal accounts. Let's try it for a month and measure the minutes per reply before and after.`,
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['answering a customer, member, client or supplier;', 'answering a client, a family, a volunteer, a donor or a partner;'],
    ['the "checks" and "who reviews" parts of the use case you build in Tutorial 6.', 'the "checks" and "who reviews" parts of the use case you build in Tutorial 7.'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 5)', '(Working with AI: Nonprofit and Development Edition, Tutorial 5)'],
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
