// Tutorial 6 of AI Security: Healthcare Back Office Edition: the core's show-it piece
// (../../ai-security/tutorials/05-policy-and-incidents.js), renumbered to come after the edition's
// own sector tutorial (05-protecting-patient-information.js, Tutorial 5), with its examples
// swapped for healthcare back-office ones through editionOf (src/shared/edition.js). Same file
// name as the core's; never edit the core file for the edition: swap a step here by its core id
// instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - one-page and what-counts: the same read steps, with their pointers to "Tutorials 1 to 4" and
//   "the earlier tutorials" fixed for the edition's six tutorials, and the examples and the
//   people a wrong answer reaches named for healthcare back-office work.
// - is-it-an-incident: the same six questions and answers; the first one moved from a volunteer
//   coordinator to a home-care agency's scheduling coordinator (its "volunteer complains" option
//   to a caregiver).
// - ticket and add-it-up: a made-up medical center's patient financial services team, where
//   AI-drafted replies gave a refund figure with two digits swapped; the same moves, and the same
//   figures worked out for the note.
// - check-the-ai and rewrite-the-note: a made-up health plan's appeals assistant sent a member's
//   appeal file to an outside address; the AI-drafted note blames the person who set it up, plays
//   the harm down and keeps it from the people who must know (same five lines wrong, same three
//   reasons). The team's rules name the IT security lead and the privacy office.
// - build-it: the same steps and the same download (file name kept), with the edition's
//   numbering, Tutorial 5's patient information AI card, the swapped ticket and note, and the
//   rules sheet's line on decisions; the rules sheet is the core's with the edition's header and
//   the line that an AI tool never decides a claim, coverage, an appeal or anything clinical, and
//   never sends patient information outside on its own. The "Learn more" note is the core's.
// Kept from the core: six-moves and the flashcards (sector-neutral). The core's "employer"
// wording stays: back-office staff have employers.
//
// Outside facts: none, as in the core. Nothing here is medical, legal, regulatory or compliance
// advice, and no law is named: who else must be told (the patient, the member, anyone outside) is
// decided by the people the employer's rules name, the privacy office among them, and the lesson
// says so. The practice AI answer was written in advance for this lesson; no live AI runs on the
// site. Every figure the swapped steps quote is computed below (FACTS).
import core from '../../ai-security/tutorials/05-policy-and-incidents';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people, patients and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`05-policy-and-incidents edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// ---------- the ticket: patient financial services at Hollinbrae Medical Center (made up) ----------
const CENTER = 'Hollinbrae Medical Center';
const LEAD = 'Gwendolyn';
const REPRESENTATIVE = 'Brigitta Pentreath';
// The three AI-drafted replies that went out with a wrong refund figure: what each reply said, and
// what the patient's account shows (each with two digits in the wrong order)
const REPLIES = [
  { reply: 'A (yours)', said: 284, record: 248 },
  { reply: 'B', said: 93, record: 39 },
  { reply: 'C', said: 651, record: 615 },
];
// The AI-drafted replies with a figure in them, from the last two weeks, that the team checked
// against the patients' accounts after the first slip
const REPLIES_CHECKED = 21;

// ---------- the incident note: the appeals team at Varnhollow Health Plan (made up) ----------
const PLAN = 'Varnhollow Health Plan';
const SECURITY = 'Radomir';
const SETUP_BY = 'Leopold';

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
  '| Reply | Refund in the reply | Refund in the patient\'s account |',
  '|---|---|---|',
  ...REPLIES.map((r) => `| ${r.reply} | ${usd(r.said)} | ${usd(r.record)} |`),
].join('\n');

// The AI-drafted incident note, written in advance (spot), and the source the rewrite starts from
const NOTE = [
  { text: `Incident note, ${PLAN} appeals team, Tuesday evening.` },
  { text: 'What happened: at 4:10 p.m. the AI assistant connected to the shared appeals inbox sent a member\'s appeal file, with the member\'s name, member number and the medical records sent with the appeal, to an outside email address.' },
  { text: 'The request came in an email from an address nobody on the team recognizes, asking for "the latest appeal file".' },
  { text: `Cause: ${SETUP_BY} set the assistant up carelessly last month, and he should have known better.`, wrong: true, reason: 0, explain: 'It names and blames one person. The real question is why an assistant that only needed to sort the inbox could send email at all, and act on a request from a sender nobody knew, with no person approving: that is a gap in the setup and the rules, and it is the team\'s to fix. A note that blames someone teaches everyone to keep quiet next time.' },
  { text: 'Only one file went out, and the recipient probably never opened it, so there was no real harm.', wrong: true, reason: 1, explain: 'Nobody knows whether it was opened. A member\'s appeal file with medical records in it is among the most private information about a person there is. Whether there was harm, and how much, is for the people the rules name to judge, not something to guess away in the note.' },
  { text: 'At 4:45 p.m. we turned off the assistant\'s permission to send email, so it can now only draft replies for a person to check and send.' },
  { text: 'Because the assistant can\'t send email any more, there is no need to tell the security team, the privacy office or anyone else.', wrong: true, reason: 2, explain: `Turning off sending stops it doing this again; it doesn't bring back what was sent. ${SECURITY}, the IT security lead, and the privacy office must hear about it the same day, as the team's rules say, and the people the rules name decide who else must be told, the member included. That is not the note writer's call, and never the AI tool's.` },
  { text: 'To avoid worrying anyone, let\'s keep this within the appeals team.', wrong: true, reason: 2, explain: 'Keeping it within the team is hiding it. The people who can find out what else went out, and what to do about it, are outside the team.' },
  { text: 'This can\'t happen again now.', wrong: true, reason: 1, explain: 'Nobody can know that yet. Turning off one permission is a good first step, but other tools and connections may have the same gap. Say what was done, not that the problem is gone.' },
  { text: 'Still to check: whether the assistant sent anything else to that address.' },
];

const quiz = coreStep('is-it-an-incident');
const quizQuestions = quiz.questions.map((q, i) => (i === 0
  ? {
    ...q,
    q: 'A home-care agency\'s scheduling coordinator pastes a list of the caregivers\' names and phone numbers into a public chatbot to build a holiday rota. Is this an AI incident?',
    // The core's options, with its volunteer swapped for a caregiver (the people on this list)
    options: q.options.map((o) => (o === 'Only if a volunteer complains' ? 'Only if a caregiver complains' : o)),
    explain: 'The list left the coordinator\'s hands the moment it was pasted into a tool nobody approved. Whether anyone complains, or whether it ever turns up somewhere, comes later. Report it now.',
  }
  : q));

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the wrong figure that went out',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

**Patient financial services** is the hospital team that handles patients' bills, payments and refunds.

${MADE_UP}`,
  ticket: `**Wednesday, 9:20 a.m.** You work in patient financial services at ${CENTER} (a made-up hospital). An email arrives from ${REPRESENTATIVE}, who is on her father's account as his representative (the person he named to handle his bills): *"Thanks for confirming Dad's refund of ${usd(F.firstSaid)}. I've told him it will cover his electricity bill this month."* You open his account. The refund is **${usd(F.firstRecord)}**. Yesterday's reply was drafted by the approved AI tool, and you sent it after a quick read.`,
  start: 'noticed',
  nodes: {
    noticed: {
      text: `The draft said ${usd(F.firstSaid)}, and you sent it. What do you do first?`,
      choices: [
        { label: `Change the refund to ${usd(F.firstSaid)}: the hospital said it, so it should stand by it`, explain: 'That pays out money on a figure you know is wrong, and it isn\'t your call. Whether the hospital pays anything different is for the people your rules name to decide.' },
        { label: `Send a quick "sorry, typo, it's ${usd(F.firstRecord)}" and tell nobody`, explain: `Correcting fast is a good instinct, but alone and in secret it skips the checks: is ${usd(F.firstRecord)} itself right, did other replies go out with the same slip, and who should word an apology to a patient's family? Hiding it also leaves the cause in place.` },
        { label: `Stop: make sure Friday's refund run uses the account, not the reply, and tell ${LEAD}, your team lead, now`, to: 'told', explain: 'Stop the harm from growing, then tell the person your rules sheet names. Two minutes, and you are no longer handling it alone.' },
      ],
    },
    told: {
      text: `${LEAD} thanks you for telling her straight away. She checks that Friday's refund run takes the amount from the account, so the refund goes out on time and on the right figure, and asks you to help put it right. ${REPRESENTATIVE} and her father are planning around the figure they were given. What goes back to her?`,
      choices: [
        { label: 'Ask the AI tool to draft a correction, and send it as it comes', explain: `The same kind of draft that went wrong, sent without a check. A person writes or checks every figure against the account, and ${LEAD} agrees the wording before it goes.` },
        { label: 'A short email asking her to ignore yesterday\'s message, with no reason given', to: 'vague' },
        { label: `A plain correction: the right figure, checked against the account, a clear apology and who to talk to about it, agreed with ${LEAD} before it goes`, to: 'record', explain: 'Honest, checked and quick. A person decided the wording.' },
      ],
    },
    vague: {
      text: `${REPRESENTATIVE} writes back, confused and now worried: which figure is right, and is something wrong with her father's account? People plan their month around a refund, and a vague message makes them trust you less, not more. Start the ticket again, and tell her plainly what was wrong and what is right.`,
      end: 'retry',
    },
    record: {
      text: `The correction goes out at 11 a.m. ${LEAD} asks you to write down what happened. What goes in the note?`,
      choices: [
        { label: '"AI error, fixed." Short is best.', explain: 'Too short to learn from. Nobody reading it later knows what went out, to whom, or what was done.' },
        { label: 'A copy of his whole patient account and the email thread, so the record is complete', explain: 'The note describes the account; it doesn\'t copy it. Say where the account is kept, instead of spreading a patient\'s details to one more place.' },
        { label: 'What went out, when and to whom (described, not copied), the wrong and right figure, how it was found, what has been done, and what isn\'t known yet', to: 'learn' },
      ],
    },
    learn: {
      text: `Two days later the team meets to learn from it. Since Wednesday they have checked the ${F.repliesChecked} AI-drafted replies with a figure in them from the last two weeks against the patients' accounts: ${F.otherWrong} more had a wrong refund figure, each with two digits in the wrong order. ${LEAD} asks: what should change?`,
      choices: [
        { label: 'Ban AI tools for the team', explain: 'A ban doesn\'t fix the missing check, and it pushes people toward tools nobody approved. Keep the tool, and fix the step that let the slip through.' },
        { label: 'Write in the note that you were careless, and promise to be more careful', explain: 'Being careful is not a step anyone can follow. And blaming yourself teaches the team the same as blaming someone else: keep quiet next time.' },
        { label: `Add a rule to the team's sheet: every figure in a reply is checked against the patient's account before it is sent. And correct the ${F.otherWrong} other replies the same way.`, to: 'done', explain: 'Fix the step that failed, and finish the job: the other patients deserve the same honest correction.' },
      ],
    },
    done: {
      text: `The ${F.otherWrong} other patients get plain corrections, agreed with ${LEAD}. The rules sheet now says every figure is checked against the account before a reply is sent. In the meeting, ${LEAD} thanks you for speaking up within minutes. **What made it work:** you made sure no refund went out on the wrong figure, didn't hide it, told ${LEAD} straight away, put it right with a checked and honest correction, wrote down the facts, and the team fixed the step, not the person.`,
      end: true,
    },
  },
};

const addItUp = {
  id: 'add-it-up',
  kind: 'answer',
  title: 'The figures for the note',
  minutes: 5,
  body: `${LEAD} needs the figures for the team's note. These are the ${F.wrongReplies} replies from patient financial services at ${CENTER}, a made-up hospital, that went out with a wrong figure: what each reply said, and what the patient's account shows.

${REPLY_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'By how much did your reply (A) overstate the refund?',
      answer: F.firstOver,
      unit: 'dollars',
      hint: 'The figure in the reply minus the figure in the account.',
      explain: `${usd(F.firstOver)}: ${usd(F.firstSaid)} said, ${usd(F.firstRecord)} in the account.`,
    },
    {
      q: 'How many replies need a correction?',
      answer: F.wrongReplies,
      unit: 'replies',
      explain: `${F.wrongReplies}: yours and the ${F.otherWrong} the team found when it checked the last two weeks.`,
    },
    {
      q: 'In all, how much more did the three replies promise than the accounts show?',
      answer: F.totalOver,
      unit: 'dollars',
      hint: 'Work out the difference for each reply, then add them up.',
      explain: `${usd(F.totalOver)}: ${REPLIES.map((r) => usd(r.said - r.record)).join(' + ')}. No refund went out on a wrong figure, and all three patients got a plain, checked correction. Checking each figure against the account before sending is the step that catches slips like these.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the incident note',
  minutes: 8,
  task: `You lead the appeals team at ${PLAN} (a made-up health plan). An **appeal** is a member asking the plan to look again at a claim or a decision it made; people at the plan decide every appeal. Your team's AI assistant, set up last month to sort the shared appeals inbox, sent a file to an outside address this afternoon. You asked the approved AI tool to turn your rough notes into an incident note. Here is its draft, **written in advance for this lesson**. Your team's rules sheet says AI problems go to the IT security lead and the privacy office the same day. The draft gets the times and events right; **five lines are wrong** in how they handle the incident. Mark them and choose why each one is wrong.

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
  body: `Rewrite the note yourself, keeping the lines that were right, and with no member details in it: describe the file, don't copy it. Your team's rules sheet says AI problems go to ${SECURITY}, the IT security lead, and the privacy office the same day, and you called them both at 5 p.m. before the note went anywhere.

${MADE_UP}`,
  source: NOTE.map((l) => l.text).join(' '),
  target: 'en',
  task: `Write a short note (three to six sentences) that says:
- **what went out** and **where** (a member's appeal file, to an outside address);
- **what let it happen**: the assistant's setup, not a person;
- **what has been done** (sending switched off);
- **what isn't known yet**;
- that **${SECURITY}**, the IT security lead, and the **privacy office** have been told.`,
  minWords: 40,
  mustUse: [
    { any: ['appeal*', 'file', 'medical record*', 'records', 'document*'], label: 'what went out (the appeal file)' },
    // The rest are the core's: where it went, the setup, sending switched off (with the ways of
    // saying it that put "sending" in the middle), what isn't known
    ...coreRewrite.mustUse.slice(1, 5).map((rule, i) => (i === 2
      ? { ...rule, any: [...rule.any, 'switched sending off', 'turned sending off', 'sending is off', 'sending is now off', 'sending off', 'stopped it sending', 'stopped it from sending'] }
      : rule)),
    { any: [SECURITY.toLowerCase(), 'security lead', 'it security', 'security team'], label: `that ${SECURITY}, the IT security lead, has been told` },
    { any: ['privacy*'], label: 'that the privacy office has been told' },
  ],
  avoid: [
    { any: [SETUP_BY.toLowerCase(), 'careless*', 'should have known', 'no real harm', 'no harm', 'never opened', 'no need to tell', 'keep this within', 'keep it within', 'can\'t happen again', 'cannot happen again', 'keep it quiet'], why: 'Keep to the facts: no name to blame, no guessing the harm away, no promise that it can\'t happen again, and no keeping it from the people who must know.' },
  ],
  model: `Incident note, Tuesday evening. At 4:10 p.m. the AI assistant on the shared appeals inbox sent one member's appeal file, with the medical records sent with the appeal, to an outside email address nobody on the team recognizes. It could do this because its permission to send email was switched on when it was set up. At 4:45 p.m. we switched that off, so it now only drafts replies for a person to check and send. We don't know yet whether the file was opened, or whether anything else went to that address. I reported it to ${SECURITY}, our IT security lead, and to the privacy office at 5 p.m., and they will decide with the people our rules name who else must be told, including the member.`,
};

// The rules sheet: the core's, with the edition's header and the line on decisions about patients
const buildStep = coreStep('build-it');
const RULES_SHEET = swapText(buildStep.downloads[0].content(), [
  ['(AI Security, Tutorial 5. One page, in our own words. It sits under our\nemployer\'s AI policy: where they differ, the policy wins, and we ask its\nowner.)', '(AI Security: Healthcare Back Office Edition, Tutorial 6. One page, in\nour own words. It sits under our employer\'s AI policy: where they differ,\nthe policy wins, and we ask its owner.)'],
  ['     anything that sends, pays, deletes, shares or can\'t be undone.\n', '     anything that sends, pays, deletes, shares or can\'t be undone.\n     An AI tool never decides a claim, coverage, an appeal or anything\n     clinical, and never sends patient information outside on its own.\n'],
]);
const RULES_SHEET_DOWNLOADS = [{ ...buildStep.downloads[0], content: () => RULES_SHEET }];

const onePage = coreStep('one-page');
const whatCounts = coreStep('what-counts');
const learnMore = buildStep.body.slice(buildStep.body.indexOf('**Learn more.**'));
const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['your notes from Tutorials 1 to 4 next to you', 'your notes from Tutorials 1 to 5 and your patient information AI card from Tutorial 5 next to you'],
  ['the Build it steps of Tutorials 1 to 4', 'the Build it steps of Tutorials 1 to 5'],
  ['Write the names and contact details yourself.', 'Write the names and contact details yourself, the privacy office\'s included. Keep the sheet\'s line on decisions as it is: an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own; a person does.'],
  ['the wrong-figure ticket or the surveyors\' note', 'the wrong-refund ticket or the appeals team\'s note'],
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
        ['A client list pasted into a personal account, a case file in a public chatbot', 'A list of records requests pasted into a personal account, a visit note in a public chatbot'],
        ['reached a customer, a member, a funder or a patient\'s family', 'reached a patient, a patient\'s family, a health plan member or a doctor\'s office'],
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
