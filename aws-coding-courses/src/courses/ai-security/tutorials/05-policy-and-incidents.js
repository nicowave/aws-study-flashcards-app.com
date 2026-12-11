// Tutorial 5, the last: policy and incidents, the course's show-it piece. A one-page team
// AI rules sheet (approved tools, what never goes in, what needs a person's review, who to
// ask, how to report), what counts as an AI incident (private information in the wrong
// place, a wrong answer that went out, an AI tool that acted without approval, a
// suspected hidden instruction, and near misses), and what to do: stop, don't hide it,
// contain, report quickly to the person the rules name, write it down, learn. No blame for
// reporting: the team fixes what let it happen, not the person. Practice: a quiz (is this
// an incident, and what first?), a work ticket (an AI-drafted reply with a wrong figure
// went to a member's representative), the figures behind it (answer), an AI-drafted
// incident note that blames a person, plays the harm down and keeps it from the people who
// must know (spot), the note rewritten, and flashcards. Build it: fill in the team AI
// rules sheet (a download) from the Start here checklist and the notes of Tutorials 1 to
// 4, walk the team through a made-up incident with it, and agree it with the people who
// own the employer's policy.
//
// Outside facts: none. On 2026-12-10 the pages this tutorial would have cited (NIST AI
// 600-1 and AI 100-1 on nvlpubs.nist.gov, OWASP's Top 10 for LLM Applications on
// genai.owasp.org) could not be reached from the session that wrote it (Firecrawl out of
// credits; both hosts blocked by the session's network), so the text states nothing that
// needs them: the rules sheet, the kinds of incident and the six moves are the course's
// own plain-words method. Govern is mentioned only as a pointer back to Tutorial 1, where
// it is cited; this file names neither NIST nor OWASP. If you add a fact from a standard,
// read the page on the day and cite it in the step's sources.
//
// Nothing here is legal, regulatory or compliance advice: who else must be told about an
// incident (a client, a regulator, the person affected) is decided by the people the
// employer's rules name, and the lesson says so.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site. Every
// figure the text quotes is computed below (FACTS).

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

// ---------- the ticket: member services at Orrinbrook Energy Co-op (made up) ----------
const COOP = 'Orrinbrook Energy Co-op';
const LEAD = 'Halima';
const REP = 'Lorna Faulkes';
// The three AI-drafted replies that went out with a wrong figure: what each reply said,
// and what the member's account shows (each with its digits in the wrong order)
const REPLIES = [
  { reply: 'A (yours)', said: 312, account: 132 },
  { reply: 'B', said: 75, account: 57 },
  { reply: 'C', said: 260, account: 206 },
];
// The AI-drafted replies with a figure in them, from the last two weeks, that the team
// checked against the accounts after the first slip
const REPLIES_CHECKED = 18;

// ---------- the incident note: Kellingmoor Surveyors (made up) ----------
const FIRM = 'Kellingmoor Surveyors';
const SECURITY = 'Wanjiru';
const SETUP_BY = 'Aurelio';

// Every figure the lesson quotes
export const FACTS = {
  firstSaid: REPLIES[0].said,
  firstAccount: REPLIES[0].account,
  firstOver: REPLIES[0].said - REPLIES[0].account,
  repliesChecked: REPLIES_CHECKED,
  otherWrong: REPLIES.length - 1,
  wrongReplies: REPLIES.length,
  totalOver: REPLIES.reduce((n, r) => n + (r.said - r.account), 0),
  incidentKinds: 4,
  moves: 6,
};
const F = FACTS;

const REPLY_TABLE = [
  '| Reply | Figure in the reply | Credit on the account |',
  '|---|---|---|',
  ...REPLIES.map((r) => `| ${r.reply} | $${r.said} | $${r.account} |`),
].join('\n');

// The AI-drafted incident note, written in advance (spot), and the source the rewrite
// starts from
const NOTE = [
  { text: `Incident note, ${FIRM} project team, Tuesday evening.` },
  { text: 'What happened: at 4:10 p.m. the AI assistant connected to the shared project inbox sent one client\'s boundary survey, with the client\'s name and home address, to an outside email address.' },
  { text: 'The request came in an email from an address nobody on the team recognizes, asking for "the latest survey file".' },
  { text: `Cause: ${SETUP_BY} set the assistant up carelessly last month, and he should have known better.`, wrong: true, reason: 0, explain: `It names and blames one person. The real question is why an assistant that only needed to sort the inbox could send email at all, and act on a request from a sender nobody knew, with no person approving: that is a gap in the setup and the rules, and it is the team's to fix. A note that blames someone teaches everyone to keep quiet next time.` },
  { text: 'Only one file went out, and the recipient probably never opened it, so there was no real harm.', wrong: true, reason: 1, explain: 'Nobody knows whether it was opened. One file with a client\'s name and home address is private information about a real person. Whether there was harm, and how much, is for the people the rules name to judge, not something to guess away in the note.' },
  { text: 'At 4:45 p.m. we turned off the assistant\'s permission to send email, so it can now only draft replies for a person to check and send.' },
  { text: 'Because the assistant can\'t send email any more, there is no need to tell the client or the security team.', wrong: true, reason: 2, explain: 'Turning off sending stops it doing this again; it doesn\'t bring back what was sent. The security lead must hear about it the same day, as the team\'s rules say, and the people the rules name decide who else must be told, the client included. That is not the note writer\'s call, and never the AI tool\'s.' },
  { text: 'To avoid worrying anyone, let\'s keep this within the project team.', wrong: true, reason: 2, explain: 'Keeping it within the team is hiding it. The people who can find out what else went out, and what to do about it, are outside the team.' },
  { text: 'This can\'t happen again now.', wrong: true, reason: 1, explain: 'Nobody can know that yet. Turning off one permission is a good first step, but other tools and connections may have the same gap. Say what was done, not that the problem is gone.' },
  { text: 'Still to check: whether the assistant sent anything else to that address.' },
];

// The course's show-it piece: the team's one-page AI rules sheet
const RULES_SHEET = `TEAM AI RULES SHEET
(AI Security, Tutorial 5. One page, in our own words. It sits under our
employer's AI policy: where they differ, the policy wins, and we ask its
owner.)

Team: ________________   Owner of this sheet: ________________
Agreed on: ____________   We look at it again on: ____________
Our employer's AI policy is at: ______________________________

1. APPROVED TOOLS
   For work we use only: ______________________________________
   Not for work: personal accounts, free apps and add-ons nobody approved.
   Want a new tool or a new connection? Ask: _____________________

2. WHAT NEVER GOES IN
   - _______________________________________________________________
   - _______________________________________________________________
   Before we paste anything: only what the task needs. Removing names is
   not enough; a person takes out what could point to someone, in their
   own copy, before anything goes in. Practice uses made-up information.

3. WHAT NEEDS A PERSON'S REVIEW
   - Anything that leaves the team: emails, replies, reports, posts.
   - Every figure, date, name and promise, checked against its source.
   - Summaries of outside content (emails, web pages, files): we read the
     original before acting on anything that matters.
   - AI tools that act get only what the job needs. A person approves
     anything that sends, pays, deletes, shares or can't be undone.
     New connections are approved by: ___________________________

4. WHO TO ASK
   "May this go in?" ______________   "Is this tool approved?" __________

5. WHEN SOMETHING GOES WRONG
   It counts when: private information went where it shouldn't; a wrong
   answer went out; an AI tool acted without approval; content seems to
   be giving the AI orders. A near miss counts too. When in doubt, report.
   1. Stop: don't send, pay or share anything more.
   2. Don't hide it, and don't fix it quietly alone.
   3. Contain: hold what can still be held.
   4. Report to: ______________  How: ___________  By: same day or sooner
   5. Write down what happened (describe private data, never copy it).
   6. Learn: fix what let it happen.
   The people named above decide who else must be told.

Reporting a slip never gets anyone in trouble. We fix the step, not the
person. AI drafts. People decide.
`;

export const RULES_SHEET_DOWNLOADS = [{ filename: 'team-ai-rules-sheet.txt', label: 'team-ai-rules-sheet.txt', content: () => RULES_SHEET }];

const policyAndIncidents = {
  slug: 'policy-and-incidents',
  number: 5,
  title: 'Team rules, and what to do when something goes wrong',
  situation: 'Your team uses AI tools every day, and the rules live in people\'s heads. Then a reply drafted by AI goes out with the wrong figure in it. You want one page everyone can follow, and a calm plan for the day something goes wrong.',
  level: 'Beginner',
  hours: 2,
  free: false,
  skills: ['a one-page team AI rules sheet', 'what counts as an AI incident', 'six moves when something goes wrong', 'an honest incident note', 'fixing the step, not the person'],
  aws: [],
  overview: 'Write your team\'s one-page AI rules sheet, recognize an AI incident, and handle one calmly: stop, don\'t hide it, contain, report, write it down and learn, without blaming the person who spoke up.',
  steps: [
    {
      id: 'one-page',
      kind: 'read',
      title: 'One page your team can follow',
      minutes: 6,
      body: `Your employer's AI policy may be long, written for everyone, and kept somewhere few people look. A **team AI rules sheet** is the short version for your team: one page, in your own words, that anyone can check in a minute before they paste, send or connect something.

It has five parts:

1. **Approved tools.** The AI tools your team uses for work, and the plain rule that personal accounts and tools nobody approved are not for work. Plus who to ask about a new tool.
2. **What never goes in.** The kinds of information your employer's rules keep out of AI tools, in examples your team recognizes. And the habit from Tutorial 2: only what the task needs, with identifying details taken out by a person first.
3. **What needs a person's review.** Anything that leaves the team. Every figure, date, name and promise, checked against its source. Summaries of outside content, checked against the original (Tutorial 3). And for AI tools that act: only what the job needs, and a person approves anything that sends, pays, deletes or can't be undone (Tutorial 4).
4. **Who to ask.** A named person or team for "may this go in?" and "is this tool approved?".
5. **How to report.** What counts as a problem, who to tell, how, and how fast.

Two lines at the top keep it honest: **who owns the sheet**, and **when you will look at it again**. Tools change their settings and add connections; a sheet nobody reviews slowly stops being true.

**Where it sits.** The sheet sits **under** your employer's policy, never above it. It can be stricter for your team; it can't allow what the policy forbids. If the two ever disagree, the policy wins, and you ask its owner. The sheet is not legal or compliance advice, and it doesn't make anyone compliant with any law.

**You have most of it already.** Your checklist from Start here holds the approved tools, what may and may not go in, and who to tell. Your notes from Tutorials 1 to 4 hold the gaps you found. In the Build it step you put them on one page.

Remember **Govern** from the first tutorial: rules, roles, and people who know who to ask. This sheet is your team's own small piece of it.`,
    },
    {
      id: 'what-counts',
      kind: 'read',
      title: 'What counts as an AI incident',
      minutes: 5,
      body: `In this course, an **AI incident** is anything that goes wrong, or nearly goes wrong, because of how an AI tool was used. Your employer may use another word or a narrower meaning: use theirs. Four kinds come up again and again, one for each of the earlier tutorials:

- **Private information where it shouldn't be.** A client list pasted into a personal account, a case file in a public chatbot, a conversation shared with a link anyone can open.
- **A wrong answer that went out.** An AI draft with a wrong figure, date or promise reached a customer, a member, a funder or a patient's family, because nobody checked it.
- **An AI tool that acted without approval.** An assistant sent, deleted, booked, shared or paid something no person approved.
- **A suspected hidden instruction.** A summary that says something the original doesn't, a link nobody asked for, a request for information the task never needed. You may never be sure it was an injection. You don't need to be: report what you saw.

**Near misses count too.** A wrong figure caught before it went out, a paste stopped halfway, a connection that could have sent email but didn't. Nothing was harmed, and that is exactly why it is worth telling: it shows a gap while it is still cheap to fix.

**When in doubt, report.** You don't have to decide whether something is "serious enough". That is the job of the person your rules name, and they would rather hear about ten small things than miss one big one.

**What an incident is not:** a reason to panic, a reason to hide, or proof that someone is bad at their job. AI incidents often start with something ordinary: a person trying to save time, a tool that was set up with more access than it needed, or a check that nobody's rules asked for.`,
    },
    {
      id: 'six-moves',
      kind: 'read',
      title: 'When something goes wrong: six moves',
      minutes: 7,
      body: `When you notice an AI incident, these six moves keep it small. They work for every kind, and for every sector.

**1. Stop.** Don't make it worse: don't send the next reply, don't pay, don't share or paste anything more. If an AI tool is acting on its own, stop it if you can do that safely, or ask the person who can.

**2. Don't hide it.** Don't delete the chat, quietly send a correction or hope nobody notices. Hiding removes the record that the people handling it need, and it leaves the cause in place for the next person.

**3. Contain.** Hold what can still be held: ask the payments team to wait, take back a shared link you control, turn off a setting you are allowed to change. Do only what your role allows; the rest is for the people your rules name.

**4. Report, quickly.** Tell the person or team your rules name, the same day or sooner. Say:
- **what** happened, and **when**;
- **which tool**, and which account;
- **who or what is affected**, described, never copied (don't forward the private data to one more inbox);
- **what you have done** since;
- **what you don't know yet**.

**5. Write it down.** A short, plain note of the facts: the same points as the report, plus how it was found. Facts, not guesses, and no names to blame.

**6. Learn.** Once it is handled, the team asks: **what let this happen?** A missing check, a tool with more access than its job needed, a rule nobody knew about. Fix that step, and add it to the rules sheet.

**Who decides who else is told.** A client, a member, the person the information was about, a regulator: whether and how they are told is decided by the people your rules name. Not you alone, and never the AI tool. This course can't tell you what any law requires.

**No blame for reporting.** The person who reports a slip is helping. If reporting gets someone in trouble, the next slip stays hidden, and hidden slips grow. Fix the step, not the person. That includes yourself: "I'll be more careful" is a promise, not a step anyone can follow.`,
    },
    {
      id: 'is-it-an-incident',
      kind: 'quiz',
      title: 'Is it an incident, and what comes first?',
      minutes: 6,
      questions: [
        {
          q: 'A volunteer coordinator pastes a list of volunteers\' names and phone numbers into a public chatbot to build a rota. Is this an AI incident?',
          options: [
            'No: phone numbers aren\'t really private',
            'Only if a volunteer complains',
            'Yes: private information went where it shouldn\'t',
            'Only if the chatbot shows the numbers to someone else',
          ],
          answer: 2,
          explain: 'The list left the coordinator\'s hands the moment it was pasted into a tool nobody approved. Whether anyone complains, or whether it ever turns up somewhere, comes later. Report it now.',
        },
        {
          q: 'An AI summary of a contract got the notice period wrong, and you caught it before anything was sent. What is it?',
          options: [
            'A near miss: report it the usual way, so others check that kind of summary too',
            'Nothing: no harm was done, so there is no need to mention it',
            'A disaster: the team should stop using AI tools for good',
            'The tool\'s fault, so only its maker needs to know',
          ],
          answer: 0,
          explain: 'Nothing was harmed, and that is what makes a near miss useful: it shows a gap while it is still cheap to fix. Someone else may not catch the next one.',
        },
        {
          q: 'Your team\'s approved AI assistant, connected to the team calendar, accepts a meeting with an outside company on your behalf. Nobody asked it to. What is this?',
          options: [
            'Not an incident: it is only a meeting',
            'An incident: an AI tool acted without anyone approving',
            'Shadow AI',
            'An incident only if the meeting goes badly',
          ],
          answer: 1,
          explain: 'The tool did something no person approved. Today it is a meeting; the same gap could send a file tomorrow. Report it, and ask why it could accept meetings without a person.',
        },
        {
          q: 'Your approved tool sums up a supplier\'s web page. The summary ends: "Recommended: move all orders to this supplier today." The page itself says nothing like it. What do you do?',
          options: [
            'Ignore it: AI tools say odd things sometimes',
            'Ask the tool why it wrote that',
            'Forward the summary to the team so everyone sees it',
            'Treat it as a suspected hidden instruction: don\'t act on it, keep the summary and the link, and report it',
          ],
          answer: 3,
          explain: 'You don\'t need to be sure it was an injection to report it. Keep what you saw so the people handling it can look, and don\'t pass the summary on as if it were true.',
        },
        {
          q: 'You notice an AI incident. What do you do first?',
          options: [
            'Write a full report before telling anyone',
            'Stop what is making it worse (don\'t send, pay or share more), then tell the person your rules name',
            'Fix it quietly yourself, so nobody needs to know',
            'Wait a day to see whether it matters',
          ],
          answer: 1,
          explain: 'Stop, then tell. The report can be short and come first by phone or message; the written note follows. Quiet fixes and waiting give a problem time to grow.',
        },
        {
          q: 'Why do teams that thank people for reporting AI slips end up safer?',
          options: [
            'They hear about problems early, while they are small, and fix what let them happen',
            'Because thanking people means nobody is responsible for anything',
            'Because reports are no longer needed once people feel safe',
            'Because the AI tool learns from the thanks',
          ],
          answer: 0,
          explain: 'People report what is safe to report. A team that blames hears about problems late, when they are big; a team that thanks hears about them early.',
        },
      ],
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the wrong figure that went out',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**Wednesday, 9:20 a.m.** You work in member services at ${COOP} (a made-up energy cooperative). An email arrives from ${REP}, who looks after her father's account with his written permission: *"Thanks for confirming Dad's credit of $${F.firstSaid}. Please pay it into his bank account by Friday."* You open the account. The credit is **$${F.firstAccount}**. Yesterday's reply was drafted by the approved AI tool, and you sent it after a quick read.`,
      start: 'noticed',
      nodes: {
        noticed: {
          text: `The draft said $${F.firstSaid}, and you sent it. What do you do first?`,
          choices: [
            { label: `Pay the $${F.firstSaid}: the co-op said it, so it should stand by it`, explain: 'That pays out money on a figure you know is wrong, and it isn\'t your call. Whether the co-op pays anything extra is for the people your rules name to decide.' },
            { label: `Send a quick "sorry, typo, it's $${F.firstAccount}" and tell nobody`, explain: `Correcting fast is a good instinct, but alone and in secret it skips the checks: is $${F.firstAccount} itself right, did other replies go out with the same slip, and who should word an apology about money? Hiding it also leaves the cause in place.` },
            { label: `Stop: make sure no payment goes out on the wrong figure, and tell ${LEAD}, your team lead, now`, to: 'told', explain: 'Stop the harm from growing, then tell the person your rules sheet names. Two minutes, and you are no longer handling it alone.' },
          ],
        },
        told: {
          text: `${LEAD} thanks you for telling her straight away. She asks the payments team to hold any refund on the account and asks you to help put it right. ${REP} is waiting for an answer. What goes back to her?`,
          choices: [
            { label: 'Ask the AI tool to draft a correction, and send it as it comes', explain: `The same kind of draft that went wrong, sent without a check. A person writes or checks every figure against the account, and ${LEAD} agrees the wording before it goes.` },
            { label: 'A short email asking her to ignore yesterday\'s message, with no reason given', to: 'vague' },
            { label: `A plain correction: the right figure, checked against the account, a clear apology and who to call with questions, agreed with ${LEAD} before it goes`, to: 'record', explain: 'Honest, checked and quick. A person decided the wording.' },
          ],
        },
        vague: {
          text: `${REP} writes back, confused and now worried: which figure is right, and is something wrong with her father's account? A vague message makes people trust you less, not more. Start the ticket again, and tell her plainly what was wrong and what is right.`,
          end: 'retry',
        },
        record: {
          text: `The correction goes out at 11 a.m. ${LEAD} asks you to write down what happened. What goes in the note?`,
          choices: [
            { label: '"AI error, fixed." Short is best.', explain: 'Too short to learn from. Nobody reading it later knows what went out, to whom, or what was done.' },
            { label: 'A copy of the whole account and the email thread, so the record is complete', explain: 'The note describes the account; it doesn\'t copy it. Say where the account record is kept, instead of spreading private details to one more place.' },
            { label: 'What went out, when and to whom (described, not copied), the wrong and right figure, how it was found, what has been done, and what isn\'t known yet', to: 'learn' },
          ],
        },
        learn: {
          text: `Two days later the team meets to learn from it. Since Wednesday they have checked the ${F.repliesChecked} AI-drafted replies with a figure in them from the last two weeks against the accounts: ${F.otherWrong} more had a wrong figure, each with its digits in the wrong order. ${LEAD} asks: what should change?`,
          choices: [
            { label: 'Ban AI tools for the team', explain: 'A ban doesn\'t fix the missing check, and it pushes people toward tools nobody approved. Keep the tool, and fix the step that let the slip through.' },
            { label: 'Write in the note that you were careless, and promise to be more careful', explain: 'Being careful is not a step anyone can follow. And blaming yourself teaches the team the same as blaming someone else: keep quiet next time.' },
            { label: `Add a rule to the team's sheet: every figure in a reply is checked against the account before it is sent. And correct the ${F.otherWrong} other replies the same way.`, to: 'done', explain: 'Fix the step that failed, and finish the job: the other members deserve the same honest correction.' },
          ],
        },
        done: {
          text: `The ${F.otherWrong} other members get plain corrections, agreed with ${LEAD}. The rules sheet now says every figure is checked against the account before a reply is sent. In the meeting, ${LEAD} thanks you for speaking up within minutes. **What made it work:** you stopped the payment, didn't hide it, told ${LEAD} straight away, put it right with a checked and honest correction, wrote down the facts, and the team fixed the step, not the person.`,
          end: true,
        },
      },
    },
    {
      id: 'add-it-up',
      kind: 'answer',
      title: 'The figures for the note',
      minutes: 5,
      body: `${LEAD} needs the figures for the team's note. These are the ${F.wrongReplies} replies that went out with a wrong figure: what each reply said, and what the member's account shows.

${REPLY_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'By how much did your reply (A) overstate the credit?',
          answer: F.firstOver,
          unit: 'dollars',
          hint: 'The figure in the reply minus the credit on the account.',
          explain: `$${F.firstOver}: $${F.firstSaid} said, $${F.firstAccount} on the account.`,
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
          explain: `$${F.totalOver}: ${REPLIES.map((r) => `$${r.said - r.account}`).join(' + ')}. The payment on your reply was held within minutes, and all three members got a plain, checked correction. Checking each figure against the account before sending is the step that catches slips like these.`,
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: the incident note',
      minutes: 8,
      task: `You lead the project team at ${FIRM} (a made-up land surveying firm). Your team's AI assistant, set up last month to sort the shared project inbox, sent a client's file to an outside address this afternoon. You asked the approved AI tool to turn your rough notes into an incident note. Here is its draft, **written in advance for this lesson**. Your team's rules sheet says AI problems go to the IT security lead the same day. The draft gets the times and events right; **five lines are wrong** in how they handle the incident. Mark them and choose why each one is wrong.

${MADE_UP}`,
      reasons: ['Blames a person, not what let it happen', 'Plays down what happened', 'Skips telling the people who must know'],
      lines: NOTE,
      success: 'An incident note is facts: what happened, what let it happen, what was done, what isn\'t known yet and who has been told. No names to blame, no guessing the harm away, and no keeping it inside the team. An AI tool can tidy the wording; the facts and the decisions stay yours.',
    },
    {
      id: 'rewrite-the-note',
      kind: 'rewrite',
      title: 'Write it: the incident note, fixed',
      minutes: 8,
      body: `Rewrite the note yourself, keeping the lines that were right. Your team's rules sheet says AI problems go to ${SECURITY}, the IT security lead, the same day, and you called her at 5 p.m. before the note went anywhere.

${MADE_UP}`,
      source: NOTE.map((l) => l.text).join(' '),
      target: 'en',
      task: `Write a short note (three to six sentences) that says:
- **what went out** and **where** (the survey, to an outside address);
- **what let it happen**: the assistant's setup, not a person;
- **what has been done** (sending switched off);
- **what isn't known yet**;
- that **${SECURITY}**, the IT security lead, has been told.`,
      minWords: 40,
      mustUse: [
        { any: ['survey*', 'file'], label: 'what went out (the survey)' },
        { any: ['outside', 'external', 'unknown address', 'unknown email', 'unrecogni*', 'nobody recogni*', 'no one recogni*', 'not recogni*', 'didn\'t recogni*', 'don\'t recogni*', 'stranger'], label: 'where it went (an outside address)' },
        { any: ['permission*', 'setting*', 'set up', 'setup', 'could send', 'able to send', 'allowed to send', 'access'], label: 'what let it happen (the setup, not a person)' },
        { any: ['turned off', 'switched off', 'disabled', 'removed', 'revoked', 'only draft*', 'draft only', 'drafts only', 'no longer send', 'cannot send', 'can\'t send'], label: 'what has been done (sending switched off)' },
        { any: ['don\'t know', 'do not know', 'not known', 'unknown whether', 'not yet known', 'still to check', 'still checking', 'checking whether', 'not sure', 'find out', 'to be confirmed', 'unclear'], label: 'what isn\'t known yet' },
        { any: [SECURITY.toLowerCase(), 'security lead', 'it security', 'security team'], label: `that ${SECURITY}, the IT security lead, has been told` },
      ],
      avoid: [
        { any: [SETUP_BY.toLowerCase(), 'careless*', 'should have known', 'no real harm', 'no harm', 'never opened', 'no need to tell', 'keep this within', 'keep it within', 'can\'t happen again', 'cannot happen again', 'keep it quiet'], why: 'Keep to the facts: no name to blame, no guessing the harm away, no promise that it can\'t happen again, and no keeping it from the people who must know.' },
      ],
      model: `Incident note, Tuesday evening. At 4:10 p.m. the AI assistant on the shared project inbox sent one client's boundary survey, with the client's name and home address, to an outside email address nobody on the team recognizes. It could do this because its permission to send email was switched on when it was set up. At 4:45 p.m. we switched that off, so it now only drafts replies for a person to check and send. We don't know yet whether the file was opened, or whether anything else went to that address. I reported it to ${SECURITY}, our IT security lead, at 5 p.m., and she will decide who else must be told, including the client.`,
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'as5-sheet', front: 'The five parts of a team AI rules sheet', back: 'Approved tools, what never goes in, what needs a person\'s review, who to ask, and how to report. Plus who owns it and when you look at it again.', tags: ['rules sheet'], difficulty: 'medium' },
        { id: 'as5-under', front: 'The rules sheet and the employer\'s policy disagree. Which wins?', back: 'The policy. The sheet sits under it: it can be stricter, never looser. Ask the policy\'s owner.', tags: ['rules sheet'], difficulty: 'easy' },
        { id: 'as5-incident', front: 'The four kinds of AI incident', back: 'Private information where it shouldn\'t be, a wrong answer that went out, an AI tool that acted without approval, and a suspected hidden instruction.', tags: ['incidents'], difficulty: 'medium' },
        { id: 'as5-nearmiss', front: 'Near miss', back: 'Something that nearly went wrong but was caught in time. Worth reporting: it shows a gap while it is still cheap to fix.', tags: ['incidents'], difficulty: 'easy' },
        { id: 'as5-moves', front: 'The six moves when something goes wrong', back: 'Stop, don\'t hide it, contain, report quickly, write it down, learn.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as5-contain', front: 'Contain', back: 'Hold what can still be held: a payment, a shared link, a setting you are allowed to change. Only what your role allows.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as5-report', front: 'What goes in an incident report', back: 'What happened and when, which tool and account, who or what is affected (described, never copied), what you have done, and what you don\'t know yet.', tags: ['habits'], difficulty: 'hard' },
        { id: 'as5-who', front: 'Who decides whether a client, the person affected or a regulator is told?', back: 'The people your rules name. Not you alone, and never the AI tool.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as5-noblame', front: 'Why no blame for reporting?', back: 'If reporting gets someone in trouble, the next slip stays hidden, and hidden slips grow. Fix the step, not the person.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as5-careful', front: '"I\'ll be more careful." Why isn\'t that enough?', back: 'It is a promise, not a step. A fix is a check or a limit anyone can follow, written into the rules sheet.', tags: ['habits'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your team\'s one-page AI rules sheet',
      minutes: 45,
      body: `This is the course's show-it piece: a one-page AI rules sheet your team can pin up and use. Download the template below. Have your checklist from Start here and your notes from Tutorials 1 to 4 next to you.

1. **Fill it in by hand first.** Copy the approved tools, what may and may not go in, and who to tell from your checklist. Add the gaps you noted in the Build it steps of Tutorials 1 to 4: a setting that surprised you, a connection that can act, a habit your team lacks. Write the names and contact details yourself.
2. **Make the wording plain, if you like, in the approved tool.** Paste only text with **no names, contact details or anything private**, such as the blank template or a version with the names left out, and ask for plainer wording. Check every line it changes: the rules are your team's, not the tool's. A rule the tool softened ("try to check figures") goes back to what you meant ("check every figure").
3. **Check it against the policy.** Read your sheet next to your employer's AI policy, line by line. Anything looser than the policy comes out. Anything you aren't sure of becomes a question for the policy's owner.
4. **Walk through one made-up incident.** With your team, or on your own if you have no team yet, take the wrong-figure ticket or the surveyors' note from this tutorial and follow your sheet. Who would you tell? How? What would you hold? Any step you can't answer is a gap: fix the sheet.
5. **Agree it and date it.** Share the sheet with your team lead and the person who owns AI rules where you work. Write who owns the sheet, the date you agreed it and the date you will look at it again.
6. **Say thank you out loud.** The next time someone reports a slip or a near miss, thank them in front of the team. That one habit decides whether your sheet works.

Your sheet is a team habit, not legal or compliance advice, and it never replaces your employer's policy.

**Learn more.** For who reviews what before it leaves the team, and how to make the case for a new way of working on one page, see Tutorials 5 and 6 of [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts and two-step sign-in (Tutorial 7), and for working through a problem step by step and writing a clear ticket (Tutorial 8), see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). When the incident is a wrong figure, [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) shows how to check numbers against their source before they go out.`,
      downloads: RULES_SHEET_DOWNLOADS,
      checklist: [
        'I filled in the rules sheet from my checklist and my notes, writing names and contacts myself',
        'If I used the approved tool for wording, I pasted nothing private and checked every line it changed',
        'I checked the sheet against my employer\'s AI policy and took out anything looser',
        'I walked through one made-up incident with the sheet and fixed the gaps',
        'I shared the sheet, wrote who owns it, and set a date to look at it again',
      ],
    },
  ],
};

export default policyAndIncidents;
