// Tutorial 6 of AI Security: Finance Edition: the core's show-it piece
// (../../ai-security/tutorials/05-policy-and-incidents.js), renumbered to come after the
// edition's own sector tutorial (05-payments-accounts-and-fraud.js, Tutorial 5), with its
// examples swapped for finance ones through editionOf (src/shared/edition.js). Same file name as
// the core's; never edit the core file for the edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - one-page and what-counts: the same read steps, with their pointers to "Tutorials 1 to 4"
//   and "the earlier tutorials" fixed for the edition's six tutorials, and the people a wrong
//   answer reaches named for finance work.
// - is-it-an-incident: the same six questions and answers; the first one moved from a volunteer
//   coordinator to a credit union branch supervisor (its "volunteer complains" option to a teller).
// - ticket and add-it-up: a made-up company's payroll team, where AI-drafted replies to
//   employees gave an overtime back-pay figure with two digits swapped; the same moves, and the
//   same figures worked out for the note.
// - check-the-ai and rewrite-the-note: a made-up company's FP&A assistant sent the draft budget
//   workbook, salaries tab included, to an outside address; the AI-drafted note blames the
//   person who set it up, plays the harm down and keeps it from the people who must know (same
//   five lines wrong, same three reasons).
// - build-it: the same steps and the same download (file name kept), with the edition's
//   numbering, the swapped ticket and note, and a line on payments; the rules sheet is the
//   core's with the edition's header and the line that an AI tool never approves, releases or
//   changes a payment. The "Learn more" note is the core's, unchanged.
// Kept from the core: six-moves and the flashcards (sector-neutral). The core's "employer"
// wording stays: finance staff have employers.
//
// Outside facts: none, as in the core. Nothing here is legal, regulatory, compliance or tax
// advice: who else must be told (the employee, a client, a regulator) is decided by the people
// the employer's rules name, and the lesson says so. The practice AI answer was written in
// advance for this lesson; no live AI runs on the site. Every figure the swapped steps quote is
// computed below (FACTS).
import core from '../../ai-security/tutorials/05-policy-and-incidents';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`05-policy-and-incidents edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// ---------- the ticket: the payroll team at Glaisdale Foods (made up) ----------
const COMPANY = 'Glaisdale Foods';
const LEAD = 'Wilhelmina';
const EMPLOYEE = 'Fergus';
// The three AI-drafted replies that went out with a wrong overtime back-pay figure: what each
// reply said, and what the payroll record shows (each with two digits in the wrong order)
const REPLIES = [
  { reply: 'A (yours)', said: 486, record: 468 },
  { reply: 'B', said: 352, record: 325 },
  { reply: 'C', said: 971, record: 917 },
];
// The AI-drafted replies with a figure in them, from the last two weeks, that the team checked
// against the payroll records after the first slip
const REPLIES_CHECKED = 26;

// ---------- the incident note: the FP&A team at Pellingford Brands (made up) ----------
const FIRM = 'Pellingford Brands';
const SECURITY = 'Torsten';
const SETUP_BY = 'Benedikt';

// Every figure the swapped steps quote
export const FACTS = {
  firstSaid: REPLIES[0].said,
  firstRecord: REPLIES[0].record,
  firstOver: REPLIES[0].said - REPLIES[0].record,
  repliesChecked: REPLIES_CHECKED,
  otherWrong: REPLIES.length - 1,
  wrongReplies: REPLIES.length,
  totalOver: REPLIES.reduce((n, r) => n + (r.said - r.record), 0),
  incidentKinds: 4,
  moves: 6,
};
const F = FACTS;

const REPLY_TABLE = [
  '| Reply | Back pay in the reply | Back pay in the payroll record |',
  '|---|---|---|',
  ...REPLIES.map((r) => `| ${r.reply} | ${usd(r.said)} | ${usd(r.record)} |`),
].join('\n');

// The AI-drafted incident note, written in advance (spot), and the source the rewrite starts
// from
const NOTE = [
  { text: `Incident note, ${FIRM} FP&A team, Tuesday evening.` },
  { text: 'What happened: at 4:10 p.m. the AI assistant connected to the shared FP&A inbox sent the draft budget workbook, including its salaries tab with every employee\'s name and pay, to an outside email address.' },
  { text: 'The request came in an email from an address nobody on the team recognizes, asking for "the latest budget file".' },
  { text: `Cause: ${SETUP_BY} set the assistant up carelessly last month, and he should have known better.`, wrong: true, reason: 0, explain: 'It names and blames one person. The real question is why an assistant that only needed to sort the inbox could send email at all, and act on a request from a sender nobody knew, with no person approving: that is a gap in the setup and the rules, and it is the team\'s to fix. A note that blames someone teaches everyone to keep quiet next time.' },
  { text: 'Only one file went out, and the recipient probably never opened it, so there was no real harm.', wrong: true, reason: 1, explain: 'Nobody knows whether it was opened. A workbook with every employee\'s name and pay is private information about real people, and the draft budget is confidential too. Whether there was harm, and how much, is for the people the rules name to judge, not something to guess away in the note.' },
  { text: 'At 4:45 p.m. we turned off the assistant\'s permission to send email, so it can now only draft replies for a person to check and send.' },
  { text: 'Because the assistant can\'t send email any more, there is no need to tell the security team or anyone else.', wrong: true, reason: 2, explain: `Turning off sending stops it doing this again; it doesn't bring back what was sent. ${SECURITY}, the IT security lead, must hear about it the same day, as the team's rules say, and the people the rules name decide who else must be told, the employees whose pay was in it included. That is not the note writer's call, and never the AI tool's.` },
  { text: 'To avoid worrying anyone, let\'s keep this within the FP&A team.', wrong: true, reason: 2, explain: 'Keeping it within the team is hiding it. The people who can find out what else went out, and what to do about it, are outside the team.' },
  { text: 'This can\'t happen again now.', wrong: true, reason: 1, explain: 'Nobody can know that yet. Turning off one permission is a good first step, but other tools and connections may have the same gap. Say what was done, not that the problem is gone.' },
  { text: 'Still to check: whether the assistant sent anything else to that address.' },
];

const quiz = coreStep('is-it-an-incident');
const quizQuestions = quiz.questions.map((q, i) => (i === 0
  ? {
    ...q,
    q: 'A credit union branch supervisor pastes a list of the tellers\' names and phone numbers into a public chatbot to build a holiday rota. Is this an AI incident?',
    // The core's options, with its volunteer swapped for a teller (the people on this list)
    options: q.options.map((o) => (o === 'Only if a volunteer complains' ? 'Only if a teller complains' : o)),
    explain: 'The list left the supervisor\'s hands the moment it was pasted into a tool nobody approved. Whether anyone complains, or whether it ever turns up somewhere, comes later. Report it now.',
  }
  : q));

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the wrong figure that went out',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Wednesday, 9:20 a.m.** You work on the payroll team at ${COMPANY} (a made-up food company). An email arrives from ${EMPLOYEE}, a warehouse supervisor: *"Thanks for confirming my overtime back pay of ${usd(F.firstSaid)}. I've told my landlord the rent will be on time."* You open the payroll record. The back pay is **${usd(F.firstRecord)}**. Yesterday's reply was drafted by the approved AI tool, and you sent it after a quick read.`,
  start: 'noticed',
  nodes: {
    noticed: {
      text: `The draft said ${usd(F.firstSaid)}, and you sent it. What do you do first?`,
      choices: [
        { label: `Change the back pay to ${usd(F.firstSaid)}: payroll said it, so it should stand by it`, explain: 'That pays out money on a figure you know is wrong, and it isn\'t your call. Whether the company pays anything different is for the people your rules name to decide.' },
        { label: `Send a quick "sorry, typo, it's ${usd(F.firstRecord)}" and tell nobody`, explain: `Correcting fast is a good instinct, but alone and in secret it skips the checks: is ${usd(F.firstRecord)} itself right, did other replies go out with the same slip, and who should word an apology about someone's pay? Hiding it also leaves the cause in place.` },
        { label: `Stop: make sure Friday's pay run uses the payroll record, not the reply, and tell ${LEAD}, your payroll lead, now`, to: 'told', explain: 'Stop the harm from growing, then tell the person your rules sheet names. Two minutes, and you are no longer handling it alone.' },
      ],
    },
    told: {
      text: `${LEAD} thanks you for telling her straight away. She checks that Friday's pay run takes the back pay from the payroll record, so ${EMPLOYEE} is paid on time and on the right figure, and asks you to help put it right. ${EMPLOYEE} is planning around the figure he was given. What goes back to him?`,
      choices: [
        { label: 'Ask the AI tool to draft a correction, and send it as it comes', explain: `The same kind of draft that went wrong, sent without a check. A person writes or checks every figure against the payroll record, and ${LEAD} agrees the wording before it goes.` },
        { label: 'A short email asking him to ignore yesterday\'s message, with no reason given', to: 'vague' },
        { label: `A plain correction: the right figure, checked against the payroll record, a clear apology and who to talk to about it, agreed with ${LEAD} before it goes`, to: 'record', explain: 'Honest, checked and quick. A person decided the wording.' },
      ],
    },
    vague: {
      text: `${EMPLOYEE} writes back, confused and now worried: which figure is right, and is something wrong with his pay? People plan their rent around their pay, and a vague message makes them trust you less, not more. Start the ticket again, and tell him plainly what was wrong and what is right.`,
      end: 'retry',
    },
    record: {
      text: `The correction goes out at 11 a.m. ${LEAD} asks you to write down what happened. What goes in the note?`,
      choices: [
        { label: '"AI error, fixed." Short is best.', explain: 'Too short to learn from. Nobody reading it later knows what went out, to whom, or what was done.' },
        { label: 'A copy of his whole payroll record and the email thread, so the record is complete', explain: 'The note describes the payroll record; it doesn\'t copy it. Say where the record is kept, instead of spreading someone\'s pay details to one more place.' },
        { label: 'What went out, when and to whom (described, not copied), the wrong and right figure, how it was found, what has been done, and what isn\'t known yet', to: 'learn' },
      ],
    },
    learn: {
      text: `Two days later the team meets to learn from it. Since Wednesday they have checked the ${F.repliesChecked} AI-drafted replies with a figure in them from the last two weeks against the payroll records: ${F.otherWrong} more had a wrong back-pay figure, each with two digits in the wrong order. ${LEAD} asks: what should change?`,
      choices: [
        { label: 'Ban AI tools for the team', explain: 'A ban doesn\'t fix the missing check, and it pushes people toward tools nobody approved. Keep the tool, and fix the step that let the slip through.' },
        { label: 'Write in the note that you were careless, and promise to be more careful', explain: 'Being careful is not a step anyone can follow. And blaming yourself teaches the team the same as blaming someone else: keep quiet next time.' },
        { label: `Add a rule to the team's sheet: every figure in a reply is checked against the payroll record before it is sent. And correct the ${F.otherWrong} other replies the same way.`, to: 'done', explain: 'Fix the step that failed, and finish the job: the other employees deserve the same honest correction.' },
      ],
    },
    done: {
      text: `The ${F.otherWrong} other employees get plain corrections, agreed with ${LEAD}. The rules sheet now says every figure is checked against the payroll record before a reply is sent. In the meeting, ${LEAD} thanks you for speaking up within minutes. **What made it work:** you made sure no pay went out on the wrong figure, didn't hide it, told ${LEAD} straight away, put it right with a checked and honest correction, wrote down the facts, and the team fixed the step, not the person.`,
      end: true,
    },
  },
};

const addItUp = {
  id: 'add-it-up',
  kind: 'answer',
  title: 'The figures for the note',
  minutes: 5,
  body: `${LEAD} needs the figures for the team's note. These are the ${F.wrongReplies} replies from the payroll team at ${COMPANY}, a made-up company, that went out with a wrong figure: what each reply said, and what the payroll record shows.

${REPLY_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'By how much did your reply (A) overstate the back pay?',
      answer: F.firstOver,
      unit: 'dollars',
      hint: 'The figure in the reply minus the figure in the payroll record.',
      explain: `${usd(F.firstOver)}: ${usd(F.firstSaid)} said, ${usd(F.firstRecord)} in the payroll record.`,
    },
    {
      q: 'How many replies need a correction?',
      answer: F.wrongReplies,
      unit: 'replies',
      explain: `${F.wrongReplies}: yours and the ${F.otherWrong} the team found when it checked the last two weeks.`,
    },
    {
      q: 'In all, how much more did the three replies promise than the payroll records show?',
      answer: F.totalOver,
      unit: 'dollars',
      hint: 'Work out the difference for each reply, then add them up.',
      explain: `${usd(F.totalOver)}: ${REPLIES.map((r) => usd(r.said - r.record)).join(' + ')}. No pay went out on a wrong figure, and all three employees got a plain, checked correction. Checking each figure against the payroll record before sending is the step that catches slips like these.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the incident note',
  minutes: 8,
  task: `You lead the financial planning and analysis (FP&A) team at ${FIRM} (a made-up maker of household goods), the team that builds the budget and the forecasts. Your team's AI assistant, set up last month to sort the shared FP&A inbox, sent a file to an outside address this afternoon. You asked the approved AI tool to turn your rough notes into an incident note. Here is its draft, **written in advance for this lesson**. Your team's rules sheet says AI problems go to the IT security lead the same day. The draft gets the times and events right; **five lines are wrong** in how they handle the incident. Mark them and choose why each one is wrong.

${MADE_UP}`,
  reasons: ['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know'],
  lines: NOTE,
  success: 'An incident note is facts: what happened, what let it happen, what was done, what isn\'t known yet and who has been told. No names to blame, no guessing the harm away, and no keeping it inside the team. An AI tool can tidy the wording; the facts and the decisions stay yours.',
};

const coreRewrite = coreStep('rewrite-the-note');
const rewriteTheNote = {
  id: 'rewrite-the-note',
  kind: 'rewrite',
  title: 'Write it: the incident note, fixed',
  minutes: 8,
  body: `Rewrite the note yourself, keeping the lines that were right. Your team's rules sheet says AI problems go to ${SECURITY}, the IT security lead, the same day, and you called him at 5 p.m. before the note went anywhere.

${MADE_UP}`,
  source: NOTE.map((l) => l.text).join(' '),
  target: 'en',
  task: `Write a short note (three to six sentences) that says:
- **what went out** and **where** (the budget workbook, to an outside address);
- **what let it happen**: the assistant's setup, not a person;
- **what has been done** (sending switched off);
- **what isn't known yet**;
- that **${SECURITY}**, the IT security lead, has been told.`,
  minWords: 40,
  mustUse: [
    { any: ['workbook*', 'budget*', 'salar*', 'file', 'spreadsheet*'], label: 'what went out (the budget workbook)' },
    // The rest are the core's: where it went, the setup, sending switched off, what isn't known
    ...coreRewrite.mustUse.slice(1, 5),
    { any: [SECURITY.toLowerCase(), 'security lead', 'it security', 'security team'], label: `that ${SECURITY}, the IT security lead, has been told` },
  ],
  avoid: [
    { any: [SETUP_BY.toLowerCase(), 'careless*', 'should have known', 'no real harm', 'no harm', 'never opened', 'no need to tell', 'keep this within', 'keep it within', 'can\'t happen again', 'cannot happen again', 'keep it quiet'], why: 'Keep to the facts: no name to blame, no guessing the harm away, no promise that it can\'t happen again, and no keeping it from the people who must know.' },
  ],
  model: `Incident note, Tuesday evening. At 4:10 p.m. the AI assistant on the shared FP&A inbox sent the draft budget workbook, including its salaries tab with every employee's name and pay, to an outside email address nobody on the team recognizes. It could do this because its permission to send email was switched on when it was set up. At 4:45 p.m. we switched that off, so it now only drafts replies for a person to check and send. We don't know yet whether the file was opened, or whether anything else went to that address. I reported it to ${SECURITY}, our IT security lead, at 5 p.m., and he will decide with the people our rules name who else must be told, including the employees.`,
};

// The rules sheet: the core's, with the edition's header and the line on payments
const buildStep = coreStep('build-it');
const RULES_SHEET = swapText(buildStep.downloads[0].content(), [
  ['(AI Security, Tutorial 5. One page, in our own words. It sits under our\nemployer\'s AI policy: where they differ, the policy wins, and we ask its\nowner.)', '(AI Security: Finance Edition, Tutorial 6. One page, in our own words.\nIt sits under our employer\'s AI policy: where they differ, the policy\nwins, and we ask its owner.)'],
  ['     anything that sends, pays, deletes, shares or can\'t be undone.\n', '     anything that sends, pays, deletes, shares or can\'t be undone.\n     An AI tool never approves, releases or changes a payment.\n'],
]);
const RULES_SHEET_DOWNLOADS = [{ ...buildStep.downloads[0], content: () => RULES_SHEET }];

const onePage = coreStep('one-page');
const whatCounts = coreStep('what-counts');
const learnMore = buildStep.body.slice(buildStep.body.indexOf('**Learn more.**'));
const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['your notes from Tutorials 1 to 4 next to you', 'your notes from Tutorials 1 to 5 next to you'],
  ['the Build it steps of Tutorials 1 to 4', 'the Build it steps of Tutorials 1 to 5'],
  ['Write the names and contact details yourself.', 'Write the names and contact details yourself. Keep the sheet\'s line on payments as it is: an AI tool never approves, releases or changes a payment; a person does, in the payment system.'],
  ['the wrong-figure ticket or the surveyors\' note', 'the wrong-figure ticket or the FP&A team\'s note'],
])}${learnMore}`;

export default editionOf(core, {
  number: 6,
  replace: {
    'one-page': {
      ...onePage,
      body: swapText(onePage.body, [['Your notes from Tutorials 1 to 4 hold the gaps you found.', 'Your notes from Tutorials 1 to 5 hold the gaps you found.']]),
    },
    'what-counts': {
      ...whatCounts,
      body: swapText(whatCounts.body, [
        ['Four kinds come up again and again, one for each of the earlier tutorials:', 'Four kinds come up again and again, each met in Tutorials 1 to 4:'],
        ['reached a customer, a member, a funder or a patient\'s family', 'reached a customer, a member, a client, a policyholder or an employee'],
      ]),
    },
    'is-it-an-incident': { ...quiz, questions: quizQuestions },
    ticket,
    'add-it-up': addItUp,
    'check-the-ai': checkTheAi,
    'rewrite-the-note': rewriteTheNote,
    'build-it': { ...buildStep, body: buildBody, downloads: RULES_SHEET_DOWNLOADS },
  },
});
