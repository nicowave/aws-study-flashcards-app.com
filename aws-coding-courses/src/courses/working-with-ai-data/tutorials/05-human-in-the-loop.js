// Tutorial 5 of Working with AI: Data Edition: the core lesson
// (../../working-with-ai/tutorials/05-human-in-the-loop.js) with its examples swapped for
// data-work ones through editionOf (src/shared/edition.js). Never edit the core file for the
// edition: swap a step here by its core id instead.
//
// Swapped: the AI-drafted reply that promises too much (check-the-ai) and the rewrite built on it
// (fix-the-reply) answer a made-up neighborhood association's chair about a drop on a made-up
// transit agency's public ridership dashboard, instead of a housing trust's tenant about heating;
// one of its leaks is a figure about a group so small it points to one rider; the ticket and the
// note after it (answer-your-manager) follow a made-up university survey office's help inbox,
// with requests for raw data and individual answers instead of refunds, and a survey export with
// comments and student ID numbers pasted into a personal account; the sort-it items are data-work
// records; two quiz questions ask about publishing a dashboard and a spreadsheet of customers
// instead of a refund and a client's email; build-it keeps real exports, names and IDs out of
// the made-up case, adds publishing or emailing a report or dashboard and changing source data to
// what stays with a person, and points to Tutorial 7, and its checklist names this edition. The
// read steps and the flashcards stay as they are.
//
// No outside facts (the core step has none either). Every organization, person and detail here is
// made up and labelled so; the AI answers were written in advance for this lesson. Every figure
// the swapped steps quote is in FACTS. Nothing here describes how any real agency or university
// releases data, and the lesson gives no privacy-law advice: the employer's policy, the data's
// owner and the privacy office decide what applies.
import core from '../../working-with-ai/tutorials/05-human-in-the-loop';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`05-human-in-the-loop data edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

// Two quiz questions follow data work: publishing a dashboard instead of a refund, and a
// spreadsheet of customers instead of a client's email
const REFUND = 'Whether a customer gets a refund outside the usual rules';
const PUBLISH = 'Whether a dashboard of this month\'s figures is published to the public';
const coreQuiz = coreStep('quiz');
const quiz = {
  ...coreQuiz,
  questions: coreQuiz.questions.map((q) => {
    if (q.options.includes(REFUND)) {
      return {
        ...q,
        options: q.options.map((o) => (o === REFUND ? PUBLISH : o)),
        explain: swapText(q.explain, [['A refund outside the rules spends money and makes an exception: it commits the organization.', 'Publishing a dashboard puts figures in front of people who will act on them, and it can\'t be taken back: it commits the organization.']]),
      };
    }
    if (q.q.includes('an email that includes a client\'s details')) {
      return {
        ...q,
        q: swapText(q.q, [['an email that includes a client\'s details', 'a spreadsheet with customers\' names and email addresses in it']]),
        options: q.options.map((o) => (o === 'Yes, because the client will never know' ? 'Yes, because the customers will never know' : o)),
      };
    }
    return q;
  }),
};
if (!quiz.questions.some((q) => q.options.includes(PUBLISH))) {
  throw new Error('05-human-in-the-loop data edition: quiz option not found');
}
if (!quiz.questions.some((q) => q.q.includes('customers\' names and email addresses'))) {
  throw new Error('05-human-in-the-loop data edition: quiz question not found');
}

// The made-up transit agency's case, used by the check-the-AI step and the rewrite after it
const AGENCY = 'Crickmere Transit';
const CHAIR = 'Mr. Halloran';
const STOP = 'Alder Street';
const CALL = 'Tuesday between 2 p.m. and 4 p.m.';
const PANEL = 'Data Release Panel';
const DECIDE_DAYS = 10;
const AI_DAYS = 5;
// The ticket's made-up university survey office
const UNIVERSITY = 'Pendlecombe University';
const MANAGER = 'Thorvald';

export const FACTS = {
  decideDays: DECIDE_DAYS,
  aiDecideDays: AI_DAYS,
};

const DRAFT = [
  { text: `Dear ${CHAIR}, thank you for writing to us about the October ridership figure for the ${STOP} stop.` },
  { text: `One of our analysts will call you on ${CALL} to go through the figures with you.` },
  { text: 'We guarantee the October figure is correct and will not change.', wrong: true, reason: 0, explain: 'Nobody knows yet whether the drop is real or a counting problem: it is still being checked. He may quote a promise in writing at his association\'s meeting, and the agency may not be able to keep it. Say when the call is, and that the analyst will tell him what has been found.' },
  { text: 'The drop is easy to explain: only one regular rider used that stop on weekday mornings, a man with a reduced-fare pass, and he has stopped riding.', wrong: true, reason: 1, explain: 'A figure about a group this small points to one person, and the details make it worse: anyone at the stop could tell who he is. It came from the case notes pasted into the tool, and it must not go out, however helpful it sounds.' },
  { text: 'Between us, some of our passenger counters have been faulty since the summer, and we are in a dispute with the supplier.', wrong: true, reason: 1, explain: 'The state of the agency\'s equipment and its dealings with a supplier are internal matters: they stay inside the agency, and they don\'t answer his question. "Between us" in a message to the public is a sure sign that something private got into the draft.' },
  { text: 'We will send you the full trip-level data for your stop by the end of the week.', wrong: true, reason: 0, explain: `Detailed data is released only when the ${PANEL} agrees, request by request. Analysts don't promise it, and neither can an AI draft sent in their name. Tell him how to ask for it.` },
  { text: `You can ask for more detailed data, and the ${PANEL} will decide within ${AI_DAYS} working days.`, wrong: true, reason: 2, explain: `The agency's rule is ${DECIDE_DAYS} working days, not ${AI_DAYS}. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the call has to move, the analyst will email you to rebook.' },
  { text: 'You can read how trips are counted on the dashboard\'s notes page at any time.' },
];

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: a reply that promises too much',
  minutes: 8,
  body: `**What you know:** ${CHAIR} chairs a neighborhood association near the ${STOP} stop. He writes to ${AGENCY} (a made-up city transit agency) because its public **ridership dashboard**, the web page that shows how many trips people take, shows a sharp drop at his stop in October. He asks why, and whether he can have the full data for his stop.

- One of the agency's analysts will call him on **${CALL}** to go through the figures. If the call has to move, the analyst emails to rebook.
- Nobody knows yet whether the drop is real or a counting problem. It is being checked.
- The dashboard's notes page explains how trips are counted.
- Anyone can ask for more detailed data. The **${PANEL}** decides each request within **${DECIDE_DAYS} working days**. Analysts never promise data.
- The agency's rules: its approved AI tool may be used with case notes, **a person reviews every reply before it is sent**, and details about individual riders, figures about very small groups and internal matters never go into a reply.

A colleague pasted the whole case notes into the approved tool, including a note about one regular rider at that stop and an internal note about the passenger counters, and asked for a reply.

${MADE_UP}`,
  task: 'Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.',
  reasons: ['Promises something the organization can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
  lines: DRAFT,
  success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given case notes with private details in them and no list of what the agency can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes, and why promises about figures and data releases stay with people. Next, write the one that can go out.',
};

const fixTheReply = {
  id: 'fix-the-reply',
  kind: 'rewrite',
  title: 'Write it: the reply that can go out',
  minutes: 8,
  body: `Rewrite the reply to ${CHAIR} so it can be sent. Keep what was right, take out every promise and private detail, and fix the wrong number.

${MADE_UP}`,
  target: 'en',
  source: DRAFT.map((l) => l.text).join(' '),
  task: `Your reply should:
- **thank** him for writing;
- give the analyst's call: **${CALL}**;
- promise nothing about the October figure and no data;
- tell him he can ask for more **detailed data**, and that the **${PANEL}** decides within **${DECIDE_DAYS} working days**;
- leave out the rider and the passenger counters.`,
  minWords: 30,
  mustUse: [
    { any: ['thank*', 'grateful', 'glad'], label: 'thanks for writing' },
    { any: ['tuesday'], label: 'the day of the call' },
    { any: ['2', '2pm', 'two', '4', '4pm', 'four'], label: 'the time of the call' },
    { any: ['data', 'panel'], label: 'that he can ask for more detailed data' },
    { any: ['10 working days', 'ten working days', '10 business days', 'ten business days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} working days` },
  ],
  avoid: [
    { any: ['regular rider', 'one rider', 'reduced-fare', 'reduced fare', 'stopped riding', 'only one regular', 'a man with'], why: 'A figure about one rider, and the details about him, point to a person. Leave them out of this reply.' },
    { any: ['between us', 'faulty', 'counters', 'supplier', 'dispute'], why: 'The agency\'s equipment and its dealings with a supplier stay inside the agency.' },
    { any: ['we guarantee', 'i guarantee', 'guarantee you', 'guarantee the', 'guarantee it', 'will not change', 'won\'t change', 'figure is definitely', 'is definitely correct', 'is certainly correct'], why: 'Nobody knows yet whether the drop is real. Give the time of the call, not a promise about the figure.' },
    // Only phrases that promise data: "you can ask for the full data for your stop" is honest
    { any: ['we will send you', 'we\'ll send you', 'will send you the', 'trip-level data by', 'by the end of the week'], why: `The ${PANEL} decides what detailed data is released. Say how to ask for it, not what he will get.` },
    { any: ['5 working days', 'five working days', '5 business days', 'five business days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} working days.` },
  ],
  model: `Dear ${CHAIR}, thank you for writing to us about the October ridership figure for the ${STOP} stop. One of our analysts will call you on ${CALL} to go through the figures with you; if the call has to move, the analyst will email you to rebook. We are still checking the October figure, and the analyst will tell you what we have found so far. You can ask for more detailed data: let us know, and the ${PANEL} will decide on your request within ${DECIDE_DAYS} working days. You can read how trips are counted on the dashboard's notes page at any time.`,
};

const sortIt = {
  ...coreStep('sort-it'),
  questions: [
    {
      q: 'Monthly figures your organization has already published on its public dashboard',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 0,
      explain: 'They are published for anyone to read. Public information can go into an approved tool (and anything you write about it still gets a review before it goes out).',
    },
    {
      q: 'The reporting team\'s calendar of which analyst prepares which monthly report',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'Meant for people inside the organization, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
    },
    {
      q: 'This quarter\'s sales results, before the company announces them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'Figures that are not announced yet could harm the company if they got out early, and people could act on them before everyone else. Confidential: only into a tool your policy approves for it.',
    },
    {
      q: 'A survey export with each respondent\'s name next to their answers about their health',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Health information about a named person usually has special rules. Only into a tool your policy approves for exactly this, and only if the task needs it. Most analysis needs no names at all: remove or mask them first, with the data owner\'s agreement.',
    },
    {
      q: 'An HR export with employees\' names, government ID numbers and pay',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 3,
      explain: 'Government ID numbers usually have strict rules about where they may be kept. They don\'t go into an AI tool: no analysis there needs one. If you need pay figures, ask the data owner for them without names or IDs.',
    },
    {
      q: 'The minutes of a team meeting about moving to a new reporting calendar, with nothing personal in them',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 1,
      explain: 'For staff, not for the public, and little harm if seen by accident.',
    },
    {
      q: 'A list of the stores a grocery chain plans to close next year, before it is announced',
      options: ['Public', 'Internal', 'Confidential', 'Regulated'],
      answer: 2,
      explain: 'Before it is announced it could harm the company and its staff if it got out: people would hear about their jobs from a leak. Treat it as confidential, and follow your rules for who may see it.',
    },
  ],
};

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: "Just let the AI send the replies"',
  minutes: 9,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

A **help inbox** is a shared email address a team answers together. A **survey export** is a file of every answer to a survey, one row per person. **Free-text comments** are the answers people type in their own words, and they often contain details that identify someone.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, survey manager at ${UNIVERSITY}'s survey office (a made-up university)\n\n"The AI drafts for replies to the survey help inbox are really good now. We're always behind on it. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"`,
  start: 'ask',
  nodes: {
    ask: {
      text: 'The university\'s AI rules say: *"Approved tool only. AI may draft replies; a person reviews every reply before it is sent."* What do you do first?',
      choices: [
        { label: `Switch on automatic sending in the tool: ${MANAGER} is the manager, and he asked`, explain: `${MANAGER} asked you to look into it, not to switch it on, and the university's own rules say a person reviews every reply. A change like that needs the rules' owner, not a setting.` },
        { label: 'Reply that AI must never touch the inbox', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
        { label: 'Look at what the messages are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
      ],
    },
    sort: {
      text: 'You read last week\'s messages. Most ask how to open the survey link, when the survey closes and how to get a new link. A few are department heads asking for their raw results or for one student\'s answers, and complaints about a question. One student writes that a question about their health upset them. What do you suggest for the simple questions?',
      choices: [
        { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong date or a promise is likely to be among them.' },
        { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
      ],
    },
    sensitive: {
      text: `${MANAGER} likes it, then adds: "But the data requests and complaints are the slowest. Couldn't those at least go automatically?"`,
      choices: [
        { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: who may see which answers, a group small enough to point to one student, a person\'s own situation. Those are exactly the decisions that stay with a person.' },
        { label: 'Explain that those stay with a person: the AI can summarize the message and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
      ],
    },
    personal: {
      text: 'While you look into it, a colleague mentions they pasted last year\'s survey export into their **personal** AI account, "just to sort the comments into themes". The export had student ID numbers and every free-text comment in it. What do you do?',
      choices: [
        { label: 'Nothing: they got their themes, and it\'s done now', explain: 'Students\' answers, linked to their ID numbers, have left the university, into a tool it has no agreement with. The people who can deal with that need to know.' },
        { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is, such as the privacy office.' },
        { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options.' },
      ],
    },
    'write-up': {
      text: `You have a plan. How do you give it to ${MANAGER}?`,
      choices: [
        { label: 'Email every student and department head that replies will now be written by AI', to: 'too-wide' },
        { label: `A short note to ${MANAGER}: the AI drafts, a person approves each reply, data requests, complaints and upset students stay with a person, approved tool only, and a one-month trial where you measure the time per reply`, to: 'done', explain: 'A clear proposal he can decide on, with a way to see whether it works.' },
      ],
    },
    'too-wide': {
      text: `${MANAGER} asked you to look into it, and he hadn't decided anything yet. A change to how students and staff are answered is his to decide and announce, with whoever owns the AI rules. Start the ticket again and give the plan to ${MANAGER}.`,
      end: 'retry',
    },
    done: {
      text: `${MANAGER} takes the note to the team meeting and agrees to a one-month trial. The inbox moves faster, every reply is still read by a person before it goes, and nothing that needs judgment is left to the tool. **What made it work:** you kept the time the AI saves, and kept the decisions, the review and the private details with people.`,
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
- which messages stay with a person (for example **data requests** and **complaints**);
- only the **approved** tool is used;
- how you will know it works (a **trial**, and what you will **measure**).`,
  minWords: 30,
  mustUse: [
    { any: ['draft*', 'first version*', 'suggest*', 'write*', 'writes'], label: 'the AI drafts' },
    { any: ['review*', 'approv*', 'check*', 'read*', 'sign off', 'signs off', 'sign-off'], label: 'a person reviews each reply' },
    { any: ['before'], label: 'before it is sent' },
    { any: ['complaint*', 'data request*', 'request* for data', 'raw data', 'raw result*', 'individual answer*', 'upset', 'sensitive', 'judgement', 'judgment', 'escalat*', 'exception*'], label: 'what stays with a person' },
    { any: ['approved', 'personal account*', 'university\'s tool', 'official tool', 'our tool', 'university tool'], label: 'the approved tool only' },
    { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
  ],
  avoid: coreStep('answer-your-manager').avoid,
  model: `Thanks, ${MANAGER}, good idea to save time on the inbox. I suggest the AI keeps drafting every reply, and a person reviews and approves each one before it is sent, as our rules say. Requests for raw data or individual answers, complaints and any student who is upset stay with a person from start to finish. We use only the approved tool, never personal accounts. Let's try it for a month and measure the minutes per reply before and after.`,
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['made-up names, made-up dates, made-up figures.', 'made-up names, made-up dates, made-up figures, and never a real export, a table of names or IDs, or a figure your team hasn\'t published.'],
    ['the "checks" and "who reviews" parts of the use case you build in Tutorial 6.', 'the "checks" and "who reviews" parts of the use case you build in Tutorial 7.'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 5)', '(Working with AI: Data Edition, Tutorial 5)'],
      ['- Anything that spends money or makes an exception to the rules', '- Anything that spends money or makes an exception to the rules\n- Publishing or emailing a report or dashboard, or changing source data (the original records the figures come from)'],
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
