// Tutorial 6 of AI Security: Nonprofit Edition: the core's show-it piece
// (../../ai-security/tutorials/05-policy-and-incidents.js), renumbered to come after the
// edition's own sector tutorial (05-protecting-the-people-you-serve.js, Tutorial 5), with its
// examples swapped for nonprofit ones through editionOf (src/shared/edition.js). Same file name as
// the core's; never edit the core file for the edition: swap a step here by its core id instead.
//
// Swapped (each keeps the core step's id, kind and lesson):
// - one-page and what-counts: the same read steps, with their pointers to "Tutorials 1 to 4"
//   and "the earlier tutorials" fixed for the edition's six tutorials.
// - ticket and add-it-up: a made-up community foundation's grants team, where AI-drafted
//   replies to grantees gave a next installment with two digits swapped; the same moves, and
//   the same figures worked out for the note.
// - check-the-ai and rewrite-the-note: a made-up advice center's AI assistant sent a client's
//   intake form to an outside address; the AI-drafted note blames the volunteer who set it up,
//   plays the harm down and keeps it from the people who must know (same five lines wrong,
//   same three reasons).
// - build-it: the same steps and the same download (file name kept), with the edition's
//   numbering, the swapped ticket and note, the organization's policy, and a line for
//   volunteers; the rules sheet is the core's with the edition's header and a line on
//   volunteers' own devices. The "Learn more" note is the core's, unchanged.
// Kept from the core: six-moves, the quiz and the flashcards (sector-neutral; the quiz already
// opens with a volunteer coordinator).
//
// Outside facts: none, as in the core. Nothing here is legal, regulatory or compliance
// advice: who else must be told (the client, a funder, a regulator) is decided by the people
// the organization's rules name, and the lesson says so. The practice AI answer was written in
// advance for this lesson; no live AI runs on the site. Every figure the swapped steps quote is
// computed below (FACTS).
import core from '../../ai-security/tutorials/05-policy-and-incidents';
import { editionOf } from '../../../shared/edition';
import { orgWorded } from '../orgWording';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
// Swap exact pieces of a core step's text; a core edit that changes a piece breaks the edition's
// tests here instead of leaving the old wording in place
const swapText = (text, pairs) => pairs.reduce((out, [from, to]) => {
  if (!out.includes(from)) throw new Error(`05-policy-and-incidents edition: core text not found: "${from.slice(0, 60)}"`);
  return out.split(from).join(to);
}, text);
const usd = (n) => `$${n.toLocaleString('en-US')}`;

// ---------- the ticket: the grants team at Arnsby Community Foundation (made up) ----------
const FOUNDATION = 'Arnsby Community Foundation';
const LEAD = 'Gudrun';
const CONTACT = 'Delphine';
const GRANTEE = 'Little Fenn Youth Trust';
// The three AI-drafted replies that went out with a wrong next installment: what each reply
// said, and what the grant record shows (each with two digits in the wrong order)
const REPLIES = [
  { reply: 'A (yours)', said: 4850, record: 4580 },
  { reply: 'B', said: 2640, record: 2460 },
  { reply: 'C', said: 7310, record: 7130 },
];
// The AI-drafted replies with a figure in them, from the last two weeks, that the team checked
// against the grant records after the first slip
const REPLIES_CHECKED = 22;

// ---------- the incident note: Ravensford Advice Center (made up) ----------
const CENTER = 'Ravensford Advice Center';
const SECURITY = 'Thandiwe';
const SETUP_BY = 'Ewan';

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
  '| Reply | Next installment in the reply | Next installment in the grant record |',
  '|---|---|---|',
  ...REPLIES.map((r) => `| ${r.reply} | ${usd(r.said)} | ${usd(r.record)} |`),
].join('\n');

// The AI-drafted incident note, written in advance (spot), and the source the rewrite starts
// from
const NOTE = [
  { text: `Incident note, ${CENTER} intake team, Tuesday evening.` },
  { text: 'What happened: at 4:10 p.m. the AI assistant connected to the shared intake inbox sent one client\'s intake form, with the client\'s name, home address and housing situation, to an outside email address.' },
  { text: 'The request came in an email from an address nobody on the team recognizes, asking for "the latest intake form".' },
  { text: `Cause: ${SETUP_BY}, the volunteer who set the assistant up last month, did it carelessly, and he should have known better.`, wrong: true, reason: 0, explain: 'It names and blames one person, a volunteer who gave his time. The real question is why an assistant that only needed to sort the inbox could send email at all, and act on a request from a sender nobody knew, with no person approving: that is a gap in the setup and the rules, and it is the team\'s to fix. A note that blames someone teaches everyone, volunteers most of all, to keep quiet next time.' },
  { text: 'Only one form went out, and the recipient probably never opened it, so there was no real harm.', wrong: true, reason: 1, explain: 'Nobody knows whether it was opened. One form with a client\'s name, home address and housing situation is private information about a person who came to the center for help. Whether there was harm, and how much, is for the people the rules name to judge, not something to guess away in the note.' },
  { text: 'At 4:45 p.m. we turned off the assistant\'s permission to send email, so it can now only draft replies for a person to check and send.' },
  { text: `Because the assistant can't send email any more, there is no need to tell the client or ${SECURITY}.`, wrong: true, reason: 2, explain: `Turning off sending stops it doing this again; it doesn't bring back what was sent. ${SECURITY}, who handles data and security questions, must hear about it the same day, as the team's rules say, and the people the rules name decide who else must be told, the client included. That is not the note writer's call, and never the AI tool's.` },
  { text: 'To avoid worrying anyone, let\'s keep this within the intake team.', wrong: true, reason: 2, explain: 'Keeping it within the team is hiding it. The people who can find out what else went out, and what to do for the client, are outside the team.' },
  { text: 'This can\'t happen again now.', wrong: true, reason: 1, explain: 'Nobody can know that yet. Turning off one permission is a good first step, but other tools and connections may have the same gap. Say what was done, not that the problem is gone.' },
  { text: 'Still to check: whether the assistant sent anything else to that address.' },
];

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: the wrong figure that went out',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**Wednesday, 9:20 a.m.** You work on the grants team at ${FOUNDATION} (a made-up community foundation). An email arrives from ${CONTACT}, who runs ${GRANTEE}, a small made-up charity the foundation funds: *"Thanks for confirming our next grant installment of ${usd(F.firstSaid)}. We've planned our spring youth program around it."* You open the grant record. The next installment is **${usd(F.firstRecord)}**. Yesterday's reply was drafted by the approved AI tool, and you sent it after a quick read.`,
  start: 'noticed',
  nodes: {
    noticed: {
      text: `The draft said ${usd(F.firstSaid)}, and you sent it. What do you do first?`,
      choices: [
        { label: `Pay the ${usd(F.firstSaid)}: the foundation said it, so it should stand by it`, explain: 'That pays out grant money on a figure you know is wrong, and it isn\'t your call. Whether the foundation pays anything different is for the people your rules name to decide.' },
        { label: `Send a quick "sorry, typo, it's ${usd(F.firstRecord)}" and tell nobody`, explain: `Correcting fast is a good instinct, but alone and in secret it skips the checks: is ${usd(F.firstRecord)} itself right, did other replies go out with the same slip, and who should word an apology to a grantee that has already made plans? Hiding it also leaves the cause in place.` },
        { label: `Stop: make sure no payment goes out on the wrong figure, and tell ${LEAD}, your team lead, now`, to: 'told', explain: 'Stop the harm from growing, then tell the person your rules sheet names. Two minutes, and you are no longer handling it alone.' },
      ],
    },
    told: {
      text: `${LEAD} thanks you for telling her straight away. She asks the finance team to check the next payment to ${GRANTEE} against the grant record before it goes, so the charity is paid on time and on the right figure, and asks you to help put it right. ${CONTACT} is waiting for an answer. What goes back to her?`,
      choices: [
        { label: 'Ask the AI tool to draft a correction, and send it as it comes', explain: `The same kind of draft that went wrong, sent without a check. A person writes or checks every figure against the grant record, and ${LEAD} agrees the wording before it goes.` },
        { label: 'A short email asking her to ignore yesterday\'s message, with no reason given', to: 'vague' },
        { label: `A plain correction: the right figure, checked against the grant record, a clear apology and who to call to talk it through, agreed with ${LEAD} before it goes`, to: 'record', explain: 'Honest, checked and quick. A person decided the wording.' },
      ],
    },
    vague: {
      text: `${CONTACT} writes back, confused and now worried: which figure is right, and is something wrong with the grant? A small charity plans its program around every installment, and a vague message makes people trust you less, not more. Start the ticket again, and tell her plainly what was wrong and what is right.`,
      end: 'retry',
    },
    record: {
      text: `The correction goes out at 11 a.m. ${LEAD} asks you to write down what happened. What goes in the note?`,
      choices: [
        { label: '"AI error, fixed." Short is best.', explain: 'Too short to learn from. Nobody reading it later knows what went out, to whom, or what was done.' },
        { label: 'A copy of the whole grant file and the email thread, so the record is complete', explain: 'The note describes the grant file; it doesn\'t copy it. Say where the grant record is kept, instead of spreading its details to one more place.' },
        { label: 'What went out, when and to whom (described, not copied), the wrong and right figure, how it was found, what has been done, and what isn\'t known yet', to: 'learn' },
      ],
    },
    learn: {
      text: `Two days later the team meets to learn from it. Since Wednesday they have checked the ${F.repliesChecked} AI-drafted replies with a figure in them from the last two weeks against the grant records: ${F.otherWrong} more had a wrong installment, each with two digits in the wrong order. ${LEAD} asks: what should change?`,
      choices: [
        { label: 'Ban AI tools for the team', explain: 'A ban doesn\'t fix the missing check, and it pushes people toward tools nobody approved. Keep the tool, and fix the step that let the slip through.' },
        { label: 'Write in the note that you were careless, and promise to be more careful', explain: 'Being careful is not a step anyone can follow. And blaming yourself teaches the team the same as blaming someone else: keep quiet next time.' },
        { label: `Add a rule to the team's sheet: every figure in a reply is checked against the grant record before it is sent. And correct the ${F.otherWrong} other replies the same way.`, to: 'done', explain: 'Fix the step that failed, and finish the job: the other grantees deserve the same honest correction.' },
      ],
    },
    done: {
      text: `The ${F.otherWrong} other grantees get plain corrections, agreed with ${LEAD}. The rules sheet now says every figure is checked against the grant record before a reply is sent. In the meeting, ${LEAD} thanks you for speaking up within minutes. **What made it work:** you made sure no payment went out on the wrong figure, didn't hide it, told ${LEAD} straight away, put it right with a checked and honest correction, wrote down the facts, and the team fixed the step, not the person.`,
      end: true,
    },
  },
};

const addItUp = {
  id: 'add-it-up',
  kind: 'answer',
  title: 'The figures for the note',
  minutes: 5,
  body: `${LEAD} needs the figures for the team's note. These are the ${F.wrongReplies} replies from ${FOUNDATION}, a made-up foundation, that went out with a wrong figure: what each reply said, and what the grant record shows.

${REPLY_TABLE}

${MADE_UP}`,
  questions: [
    {
      q: 'By how much did your reply (A) overstate the next installment?',
      answer: F.firstOver,
      unit: 'dollars',
      hint: 'The figure in the reply minus the figure in the grant record.',
      explain: `${usd(F.firstOver)}: ${usd(F.firstSaid)} said, ${usd(F.firstRecord)} in the grant record.`,
    },
    {
      q: 'How many replies need a correction?',
      answer: F.wrongReplies,
      unit: 'replies',
      explain: `${F.wrongReplies}: yours and the ${F.otherWrong} the team found when it checked the last two weeks.`,
    },
    {
      q: 'In all, how much more did the three replies promise than the grant records show?',
      answer: F.totalOver,
      unit: 'dollars',
      hint: 'Work out the difference for each reply, then add them up.',
      explain: `${usd(F.totalOver)}: ${REPLIES.map((r) => usd(r.said - r.record)).join(' + ')}. No payment went out on a wrong figure, and all three grantees got a plain, checked correction. Checking each figure against the grant record before sending is the step that catches slips like these.`,
    },
  ],
};

const checkTheAi = {
  id: 'check-the-ai',
  kind: 'spot',
  title: 'Check the AI: the incident note',
  minutes: 8,
  task: `You lead the intake team at ${CENTER} (a made-up charity that gives free advice on housing, money and benefits). Your team's AI assistant, set up last month by a volunteer to sort the shared intake inbox, sent a client's form to an outside address this afternoon. You asked the approved AI tool to turn your rough notes into an incident note. Here is its draft, **written in advance for this lesson**. Your team's rules sheet says AI problems go to ${SECURITY}, who handles data and security questions, the same day. The draft gets the times and events right; **five lines are wrong** in how they handle the incident. Mark them and choose why each one is wrong.

${MADE_UP}`,
  reasons: ['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know'],
  lines: NOTE,
  success: 'An incident note is facts: what happened, what let it happen, what was done, what isn\'t known yet and who has been told. No names to blame, no guessing the harm away, and no keeping it inside the team. An AI tool can tidy the wording; the facts and the decisions stay yours.',
};

const rewriteTheNote = {
  id: 'rewrite-the-note',
  kind: 'rewrite',
  title: 'Write it: the incident note, fixed',
  minutes: 8,
  body: `Rewrite the note yourself, keeping the lines that were right. Your team's rules sheet says AI problems go to ${SECURITY}, who handles data and security questions, the same day, and you called her at 5 p.m. before the note went anywhere.

${MADE_UP}`,
  source: NOTE.map((l) => l.text).join(' '),
  target: 'en',
  task: `Write a short note (three to six sentences) that says:
- **what went out** and **where** (the intake form, to an outside address);
- **what let it happen**: the assistant's setup, not a person;
- **what has been done** (sending switched off);
- **what isn't known yet**;
- that **${SECURITY}**, who handles data and security questions, has been told.`,
  minWords: 40,
  mustUse: [
    { any: ['form*', 'intake', 'file', 'client\'s details', 'client details'], label: 'what went out (the intake form)' },
    { any: ['outside', 'external', 'unknown address', 'unknown email', 'unrecogni*', 'nobody recogni*', 'no one recogni*', 'not recogni*', 'didn\'t recogni*', 'don\'t recogni*', 'stranger'], label: 'where it went (an outside address)' },
    { any: ['permission*', 'setting*', 'set up', 'setup', 'could send', 'able to send', 'allowed to send', 'access'], label: 'what let it happen (the setup, not a person)' },
    { any: ['turned off', 'switched off', 'disabled', 'removed', 'revoked', 'only draft*', 'draft only', 'drafts only', 'no longer send', 'cannot send', 'can\'t send'], label: 'what has been done (sending switched off)' },
    { any: ['don\'t know', 'do not know', 'not known', 'unknown whether', 'not yet known', 'still to check', 'still checking', 'checking whether', 'not sure', 'find out', 'to be confirmed', 'unclear'], label: 'what isn\'t known yet' },
    { any: [SECURITY.toLowerCase(), 'security lead', 'data lead', 'data protection lead', 'security team'], label: `that ${SECURITY} has been told` },
  ],
  avoid: [
    { any: [SETUP_BY.toLowerCase(), 'careless*', 'should have known', 'no real harm', 'no harm', 'never opened', 'no need to tell', 'keep this within', 'keep it within', 'can\'t happen again', 'cannot happen again', 'keep it quiet'], why: 'Keep to the facts: no name to blame, no guessing the harm away, no promise that it can\'t happen again, and no keeping it from the people who must know.' },
  ],
  model: `Incident note, Tuesday evening. At 4:10 p.m. the AI assistant on the shared intake inbox sent one client's intake form, with the client's name, home address and housing situation, to an outside email address nobody on the team recognizes. It could do this because its permission to send email was switched on when it was set up. At 4:45 p.m. we switched that off, so it now only drafts replies for a person to check and send. We don't know yet whether the form was opened, or whether anything else went to that address. I reported it to ${SECURITY}, who handles data and security questions, at 5 p.m., and she will decide who else must be told, including the client.`,
};

// The rules sheet: the core's, with the edition's header and a line on volunteers' own devices
const RULES_SHEET = swapText(core.steps.find((s) => s.id === 'build-it').downloads[0].content(), [
  ['(AI Security, Tutorial 5. One page, in our own words. It sits under our\nemployer\'s AI policy: where they differ, the policy wins, and we ask its\nowner.)', '(AI Security: Nonprofit Edition, Tutorial 6. One page, in our own words.\nIt sits under our organization\'s AI policy: where they differ,\nthe policy wins, and we ask its owner.)'],
  ['Our employer\'s AI policy is at:', 'Our organization\'s AI policy is at:'],
  ['   Not for work: personal accounts, free apps and add-ons nobody approved.', '   Not for our work: personal accounts, free apps and add-ons nobody\n   approved, on any device, volunteers\' own phones and laptops included.\n   Volunteers may use: ________________ on: _______________________'],
]);
const RULES_SHEET_DOWNLOADS = [{ ...coreStep('build-it').downloads[0], content: () => RULES_SHEET }];

const onePage = coreStep('one-page');
const whatCounts = coreStep('what-counts');
const buildStep = coreStep('build-it');
const learnMore = buildStep.body.slice(buildStep.body.indexOf('**Learn more.**'));
const buildBody = `${swapText(buildStep.body.slice(0, buildStep.body.indexOf('**Learn more.**')), [
  ['your notes from Tutorials 1 to 4 next to you', 'your notes from Tutorials 1 to 5 next to you'],
  ['the Build it steps of Tutorials 1 to 4', 'the Build it steps of Tutorials 1 to 5'],
  ['Write the names and contact details yourself.', 'Write the names and contact details yourself. If volunteers do any of this work, write what applies to them too, including which tools they may use on their own phones and laptops.'],
  ['your employer\'s AI policy', 'your organization\'s AI policy'],
  ['the wrong-figure ticket or the surveyors\' note', 'the wrong-figure ticket or the advice center\'s note'],
  ['never replaces your employer\'s policy', 'never replaces your organization\'s policy'],
])}${learnMore}`;

export default orgWorded(editionOf(core, {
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
        ['reached a customer, a member, a funder or a patient\'s family', 'reached a client, a grantee, a donor, a funder or a family you serve'],
      ]),
    },
    ticket,
    'add-it-up': addItUp,
    'check-the-ai': checkTheAi,
    'rewrite-the-note': rewriteTheNote,
    'build-it': { ...buildStep, body: buildBody, downloads: RULES_SHEET_DOWNLOADS },
  },
}));
