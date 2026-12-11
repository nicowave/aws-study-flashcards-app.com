// Tutorial 6 of AI Security: Government and Public Sector Edition: the core's show-it piece
// (../../ai-security/tutorials/05-policy-and-incidents.js), renumbered to come after the
// edition's own sector tutorial (Tutorial 5), with its examples swapped for public-sector ones
// through editionOf (src/shared/edition.js), and "employer" read as "agency" (agencyWorded,
// ../agencyWording.js). Same file name as the core's; never edit the core file for the edition:
// swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - one-page and what-counts: the same read steps, with their pointers to "Tutorials 1 to 4"
//   and "the earlier tutorials" fixed for the edition's six tutorials, and the people a wrong
//   answer can reach in public-sector words.
// - is-it-an-incident: the same six questions and answer positions; the first moved from a
//   volunteer coordinator to a permit clerk.
// - ticket and add-it-up: a made-up state revenue office's call center, where AI-drafted
//   replies to taxpayers gave a refund figure with two digits swapped; the same moves, and the
//   same figures worked out for the note.
// - check-the-ai and rewrite-the-note: a made-up county housing assistance office's AI
//   assistant sent a resident's case file to an outside address; the AI-drafted note blames the
//   colleague who set it up, plays the harm down and keeps it from the people who must know
//   (same five lines wrong, same three reasons).
// - build-it: the same steps and the same download (file name kept), with the edition's
//   numbering, the swapped ticket and note, and a line on handling labels and the records
//   officer; the rules sheet is the core's with the edition's header, the agency's policy, lines
//   for handling labels and records, and a line that decisions about people stay with people.
//   The "Learn more" note is the core's, unchanged.
// Kept from the core: six-moves and the flashcards (sector-neutral).
//
// Outside facts: none, as in the core. Nothing here is legal, records-law or compliance advice:
// who else must be told (the resident, another office, anyone outside) is decided by the people
// the agency's rules name, and the lesson says so. The practice AI answer was written in advance
// for this lesson; no live AI runs on the site. Every figure the swapped steps quote is computed
// below (FACTS).
import core from '../../ai-security/tutorials/05-policy-and-incidents';
import { editionOf } from '../../../shared/edition';
import { agencyWorded } from '../agencyWording';

const MADE_UP = '*The offices, places, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`05-policy-and-incidents edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// ---------- the ticket: the call center of a made-up state's revenue office ----------
const OFFICE = 'the Tarnholm Revenue Office';
const LEAD = 'Anouk';
const TAXPAYER = 'Joaquim';
// The three AI-drafted replies that went out with a wrong refund figure: what each reply said,
// and what the taxpayer's account shows (each with two digits in the wrong order)
const REPLIES = [
  { reply: 'A (yours)', said: 642, record: 462 },
  { reply: 'B', said: 951, record: 591 },
  { reply: 'C', said: 381, record: 318 },
];
// The AI-drafted replies with a refund figure in them, from the last two weeks, that the team
// checked against the accounts after the first slip
const REPLIES_CHECKED = 24;

// ---------- the incident note: a made-up county's housing assistance office ----------
const HOUSING = 'the Ellesmoor County Housing Assistance Office';
const SECURITY = 'Annelise';
const SETUP_BY = 'Torvald';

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
  '| Reply | Refund in the reply | Refund in the taxpayer\'s account |',
  '|---|---|---|',
  ...REPLIES.map((r) => `| ${r.reply} | ${usd(r.said)} | ${usd(r.record)} |`),
].join('\n');

// The AI-drafted incident note, written in advance (spot), and the source the rewrite starts
// from
const NOTE = [
  { text: 'Incident note, housing assistance applications team, Tuesday evening.' },
  { text: 'What happened: at 4:10 p.m. the AI assistant connected to the shared applications inbox sent one resident\'s case file, with the resident\'s name, home address and income details, to an outside email address.' },
  { text: 'The request came in an email from an address nobody on the team recognizes, asking for "the latest case file".' },
  { text: `Cause: ${SETUP_BY}, the colleague who set the assistant up last month, did it carelessly, and he should have known better.`, wrong: true, reason: 0, explain: 'It names and blames one person. The real question is why an assistant that only needed to sort the inbox could send email at all, and act on a request from a sender nobody knew, with no person approving: that is a gap in the setup and the rules, and it is the office\'s to fix. A note that blames someone teaches everyone to keep quiet next time.' },
  { text: 'Only one file went out, and the recipient probably never opened it, so there was no real harm.', wrong: true, reason: 1, explain: 'Nobody knows whether it was opened. One case file with a resident\'s name, home address and income details is private information about a person who came to the office for help. Whether there was harm, and how much, is for the people the rules name to judge, not something to guess away in the note.' },
  { text: 'At 4:45 p.m. we turned off the assistant\'s permission to send email, so it can now only draft replies for a person to check and send.' },
  { text: `Because the assistant can't send email any more, there is no need to tell the resident or ${SECURITY}.`, wrong: true, reason: 2, explain: `Turning off sending stops it doing this again; it doesn't bring back what was sent. ${SECURITY}, the security officer, must hear about it the same day, as the office's rules say, and the people the rules name decide who else must be told, the resident included. That is not the note writer's call, and never the AI tool's.` },
  { text: 'To avoid worrying anyone, let\'s keep this within the applications team.', wrong: true, reason: 2, explain: 'Keeping it within the team is hiding it. The people who can find out what else went out, and what to do for the resident, are outside the team.' },
  { text: 'This can\'t happen again now.', wrong: true, reason: 1, explain: 'Nobody can know that yet. Turning off one permission is a good first step, but other tools and connections may have the same gap. Say what was done, not that the problem is gone.' },
  { text: 'Still to check: whether the assistant sent anything else to that address.' },
];

const isItAnIncident = coreStep('is-it-an-incident');
const quizQuestions = isItAnIncident.questions.map((q, i) => (i === 0
  ? {
    ...q,
    q: 'A permit clerk pastes a list of applicants\' names and phone numbers into a public chatbot to build a callback schedule. Is this an AI incident?',
    options: [
      'No: phone numbers aren\'t really private',
      'Only if an applicant complains',
      'Yes: private information went where it shouldn\'t',
      'Only if the chatbot shows the numbers to someone else',
    ],
    explain: 'The list left the clerk\'s hands the moment it was pasted into a tool nobody approved. Whether anyone complains, or whether it ever turns up somewhere, comes later. Report it now.',
  }
  : q));

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the wrong figure that went out',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Wednesday, 9:20 a.m.** You answer taxpayers' questions in the call center of ${OFFICE} (the revenue office of a made-up state). An email arrives from ${TAXPAYER}, a taxpayer: *"Thanks for confirming my refund of ${usd(F.firstSaid)}. I've set it aside for my rent."* You open his account. The refund is **${usd(F.firstRecord)}**. Yesterday's reply was drafted by the approved AI tool, and you sent it after a quick read.`,
  start: 'noticed',
  nodes: {
    noticed: {
      text: `The draft said ${usd(F.firstSaid)}, and you sent it. What do you do first?`,
      choices: [
        { label: `Ask for the refund to be raised to ${usd(F.firstSaid)}: the office said it, so it should stand by it`, explain: 'That pays out public money on a figure you know is wrong, and it isn\'t your call. Whether the office does anything different is for the people your rules name to decide.' },
        { label: `Send a quick "sorry, typo, it's ${usd(F.firstRecord)}" and tell nobody`, explain: `Correcting fast is a good instinct, but alone and in secret it skips the checks: is ${usd(F.firstRecord)} itself right, did other replies go out with the same slip, and who should word an apology to a taxpayer who has already made plans? Hiding it also leaves the cause in place.` },
        { label: `Stop: make sure nothing else goes out on the wrong figure, and tell ${LEAD}, your team lead, now`, to: 'told', explain: 'Stop the harm from growing, then tell the person your rules sheet names. Two minutes, and you are no longer handling it alone.' },
      ],
    },
    told: {
      text: `${LEAD} thanks you for telling her straight away. She asks for the refund to be checked against the account before anything more goes out, and asks you to help put it right. ${TAXPAYER} is waiting for an answer. What goes back to him?`,
      choices: [
        { label: 'Ask the AI tool to draft a correction, and send it as it comes', explain: `The same kind of draft that went wrong, sent without a check. A person writes or checks every figure against the account, and ${LEAD} agrees the wording before it goes.` },
        { label: 'A short email asking him to ignore yesterday\'s message, with no reason given', to: 'vague' },
        { label: `A plain correction: the right figure, checked against the account, a clear apology and who to call to talk it through, agreed with ${LEAD} before it goes`, to: 'record', explain: 'Honest, checked and quick. A person decided the wording.' },
      ],
    },
    vague: {
      text: `${TAXPAYER} writes back, confused and now worried: which figure is right, and is something wrong with his return? People plan around what a public office tells them, and a vague message makes them trust it less, not more. Start the ticket again, and tell him plainly what was wrong and what is right.`,
      end: 'retry',
    },
    record: {
      text: `The correction goes out at 11 a.m. ${LEAD} asks you to write down what happened. What goes in the note?`,
      choices: [
        { label: '"AI error, fixed." Short is best.', explain: 'Too short to learn from. Nobody reading it later knows what went out, to whom, or what was done.' },
        { label: 'A copy of the taxpayer\'s whole account and the email thread, so the record is complete', explain: 'The note describes the account; it doesn\'t copy it. Say where the account is kept, instead of spreading a taxpayer\'s details to one more place.' },
        { label: 'What went out, when and to whom (described, not copied), the wrong and right figure, how it was found, what has been done, and what isn\'t known yet', to: 'learn' },
      ],
    },
    learn: {
      text: `Two days later the team meets to learn from it. Since Wednesday they have checked the ${F.repliesChecked} AI-drafted replies with a refund figure in them from the last two weeks against the accounts: ${F.otherWrong} more had a wrong figure, each with two digits in the wrong order. ${LEAD} asks: what should change?`,
      choices: [
        { label: 'Ban AI tools for the team', explain: 'A ban doesn\'t fix the missing check, and it pushes people toward tools nobody approved. Keep the tool, and fix the step that let the slip through.' },
        { label: 'Write in the note that you were careless, and promise to be more careful', explain: 'Being careful is not a step anyone can follow. And blaming yourself teaches the team the same as blaming someone else: keep quiet next time.' },
        { label: `Add a rule to the team's sheet: every figure in a reply is checked against the account before it is sent. And correct the ${F.otherWrong} other replies the same way.`, to: 'done', explain: 'Fix the step that failed, and finish the job: the other taxpayers deserve the same honest correction.' },
      ],
    },
    done: {
      text: `The ${F.otherWrong} other taxpayers get plain corrections, agreed with ${LEAD}. The rules sheet now says every figure is checked against the account before a reply is sent. In the meeting, ${LEAD} thanks you for speaking up within minutes. **What made it work:** you made sure nothing else went out on the wrong figure, didn't hide it, told ${LEAD} straight away, put it right with a checked and honest correction, wrote down the facts, and the team fixed the step, not the person.`,
      end: true,
    },
  },
};

const addItUp = {
  id: 'add-it-up',
  kind: 'answer',
  title: 'The figures for the note',
  minutes: 5,
  body: `${LEAD} needs the figures for the team's note. These are the ${F.wrongReplies} replies from ${OFFICE}, a made-up revenue office, that went out with a wrong figure: what each reply said, and what the taxpayer's account shows.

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
      explain: `${usd(F.totalOver)}: ${REPLIES.map((r) => usd(r.said - r.record)).join(' + ')}. Nothing more went out on a wrong figure, and all three taxpayers got a plain, checked correction. Checking each figure against the account before sending is the step that catches slips like these.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the incident note',
  minutes: 8,
  task: `You lead the applications team at ${HOUSING} (the office of a made-up county that helps residents with rent and repairs). Your team's AI assistant, set up last month by a colleague to sort the shared applications inbox, sent a resident's case file to an outside address this afternoon. You asked the approved AI tool to turn your rough notes into an incident note. Here is its draft, **written in advance for this lesson**. Your team's rules sheet says AI problems go to ${SECURITY}, the security officer, the same day. The draft gets the times and events right; **five lines are wrong** in how they handle the incident. Mark them and choose why each one is wrong.

${MADE_UP}`,
  reasons: ['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know'],
  lines: NOTE,
  success: 'An incident note is facts: what happened, what let it happen, what was done, what isn\'t known yet and who has been told. No names to blame, no guessing the harm away, and no keeping it inside the team. An AI tool can tidy the wording; the facts and the decisions stay yours. Write it as if it may be read later: it may become a record.',
};

const rewriteTheNote = {
  id: 'rewrite-the-note',
  kind: 'rewrite',
  title: 'Write it: the incident note, fixed',
  minutes: 8,
  body: `Rewrite the note yourself, keeping the lines that were right. Your team's rules sheet says AI problems go to ${SECURITY}, the security officer, the same day, and you called her at 5 p.m. before the note went anywhere.

${MADE_UP}`,
  source: NOTE.map((l) => l.text).join(' '),
  target: 'en',
  task: `Write a short note (three to six sentences) that says:
- **what went out** and **where** (the case file, to an outside address);
- **what let it happen**: the assistant's setup, not a person;
- **what has been done** (sending switched off);
- **what isn't known yet**;
- that **${SECURITY}**, the security officer, has been told.`,
  minWords: 40,
  mustUse: [
    { any: ['case file', 'file', 'case', 'resident\'s details', 'resident details', 'application'], label: 'what went out (the case file)' },
    { any: ['outside', 'external', 'unknown address', 'unknown email', 'unrecogni*', 'nobody recogni*', 'no one recogni*', 'not recogni*', 'didn\'t recogni*', 'don\'t recogni*', 'stranger'], label: 'where it went (an outside address)' },
    { any: ['permission*', 'setting*', 'set up', 'setup', 'could send', 'able to send', 'allowed to send', 'access'], label: 'what let it happen (the setup, not a person)' },
    { any: ['turned off', 'switched off', 'disabled', 'removed', 'revoked', 'only draft*', 'draft only', 'drafts only', 'no longer send', 'cannot send', 'can\'t send'], label: 'what has been done (sending switched off)' },
    { any: ['don\'t know', 'do not know', 'don\'t yet know', 'do not yet know', 'not known', 'unknown whether', 'not yet known', 'still to check', 'still checking', 'checking whether', 'not sure', 'find out', 'to be confirmed', 'unclear', 'not yet clear', 'can\'t tell yet', 'cannot tell yet', 'can\'t say yet', 'cannot say yet', 'yet to confirm', 'yet to find'], label: 'what isn\'t known yet' },
    { any: [SECURITY.toLowerCase(), 'security officer', 'security team', 'privacy officer'], label: `that ${SECURITY} has been told` },
  ],
  avoid: [
    { any: [SETUP_BY.toLowerCase(), 'careless*', 'should have known', 'no real harm', 'no harm', 'never opened', 'no need to tell', 'keep this within', 'keep it within', 'can\'t happen again', 'cannot happen again', 'keep it quiet'], why: 'Keep to the facts: no name to blame, no guessing the harm away, no promise that it can\'t happen again, and no keeping it from the people who must know.' },
  ],
  model: `Incident note, Tuesday evening. At 4:10 p.m. the AI assistant on the shared applications inbox sent one resident's case file, with the resident's name, home address and income details, to an outside email address nobody on the team recognizes. It could do this because its permission to send email was switched on when it was set up. At 4:45 p.m. we switched that off, so it now only drafts replies for a person to check and send. We don't know yet whether the file was opened, or whether anything else went to that address. I reported it to ${SECURITY}, the security officer, at 5 p.m., and she will decide with the people our rules name who else must be told, including the resident.`,
};

// The rules sheet: the core's, with the edition's header, the agency's policy, handling labels
// and records, and decisions about people kept with people
const RULES_SHEET = swapText(coreStep('build-it').downloads[0].content(), [
  ['(AI Security, Tutorial 5. One page, in our own words. It sits under our\nemployer\'s AI policy: where they differ, the policy wins, and we ask its\nowner.)', '(AI Security: Government and Public Sector Edition, Tutorial 6. One page,\nin our own words. It sits under our agency\'s AI policy: where they\ndiffer, the policy wins, and we ask its owner.)'],
  ['Our employer\'s AI policy is at:', 'Our agency\'s AI policy is at:'],
  ['   Not for work: personal accounts, free apps and add-ons nobody approved.\n', '   Not for work: personal accounts, free apps and add-ons nobody approved.\n   Handling labels that may go into the approved tool: _______________\n   What our records officer said about AI chats and drafts: __________\n'],
  ['     New connections are approved by: ___________________________\n', '     New connections are approved by: ___________________________\n   - Decisions about people (eligibility, permits, enforcement, contract\n     awards, hiring) are made by a person, never by an AI tool.\n'],
]);
const RULES_SHEET_DOWNLOADS = [{ ...coreStep('build-it').downloads[0], content: () => RULES_SHEET }];

const onePage = coreStep('one-page');
const whatCounts = coreStep('what-counts');
const buildStep = coreStep('build-it');
const learnMore = buildStep.body.slice(buildStep.body.indexOf('**Learn more.**'));
const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['your notes from Tutorials 1 to 4 next to you', 'your notes from Tutorials 1 to 5 next to you'],
  ['the Build it steps of Tutorials 1 to 4', 'the Build it steps of Tutorials 1 to 5'],
  ['Write the names and contact details yourself.', 'Write the names and contact details yourself. Add your office\'s handling labels and what your records officer said about AI chats, in their words.'],
  ['the wrong-figure ticket or the surveyors\' note', 'the wrong-figure ticket or the housing office\'s note'],
])}${learnMore}`;

export default agencyWorded(editionOf(core, {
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
        ['reached a customer, a member, a funder or a patient\'s family', 'reached a resident, an applicant, a vendor or another office'],
      ]),
    },
    'is-it-an-incident': { ...isItAnIncident, questions: quizQuestions },
    ticket,
    'add-it-up': addItUp,
    'check-the-ai': checkTheAi,
    'rewrite-the-note': rewriteTheNote,
    'build-it': { ...buildStep, body: buildBody, downloads: RULES_SHEET_DOWNLOADS },
  },
}));
