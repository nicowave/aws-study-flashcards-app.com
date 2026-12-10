// Tutorial 6, the last: make the case. A one-page AI use case a manager can say yes to:
// the problem, how long it takes today (measured by the learner, not guessed), the pilot,
// the checks, the risks, who reviews, what stays human, and how success is measured, with
// a rule for stopping. Time saved is counted with the review in it, and it is time, not
// jobs. Practice: a quiz, an answer step that works out the time saved from made-up
// measurements, check an AI-drafted business case with inflated claims (a saving that
// leaves out the review, an invented statistic, "we can cut two jobs", "error-free", no
// review step), rewrite its summary, a work ticket where a manager questions the case,
// and flashcards. Build it: measure a task of your own, try it on made-up examples in the
// approved tool, and fill in the one-page use-case template (a download): the course's
// show-it piece.
//
// Outside facts: none. On 2026-12-10 the pages this tutorial would have cited (NIST's AI
// Risk Management Framework on www.nist.gov, airc.nist.gov and nvlpubs.nist.gov, OWASP's
// LLM06:2025 Excessive Agency on genai.owasp.org) could not be reached from the session
// that wrote it, so the text states nothing that needs them: the parts of a use case, the
// pilot and the stop rule are the course's own plain-words method, and the lesson quotes
// no statistic about AI. If you add a fact from a standard or a vendor page, read the page
// on the day and cite it in the step's sources.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site. Every
// figure the text quotes is computed below from the made-up measurements (FACTS).

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

// ---------- the made-up measurements: Theo, a program officer at the Merrowind Foundation ----------
const ORG = 'Merrowind Foundation';
const PERSON = 'Theo';
const MANAGER = 'Ruth';
// Minutes to summarize one grantee progress report the usual way, timed over five reports
const TODAY = [48, 55, 46, 52, 49];
// Minutes for the same job with the approved tool: from opening the report to a checked
// summary (removing private details, asking for the draft, checking it against the report,
// fixing it), timed over five other reports
const TRIAL = [22, 19, 24, 18, 17];
// What the check found: the trial drafts Theo had to correct before they could go on
const CORRECTED = 3;
const REPORTS_PER_MONTH = 12;
// The AI-drafted case counts only the tool's own drafting time
const AI_DRAFT_MINUTES = 4;

const sum = (xs) => xs.reduce((n, x) => n + x, 0);
const avg = (xs) => sum(xs) / xs.length;
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

const todayAvg = avg(TODAY);
const trialAvg = avg(TRIAL);
const savedPerReport = todayAvg - trialAvg;
const aiClaimSaved = todayAvg - AI_DRAFT_MINUTES;

// Every figure the lesson quotes
export const FACTS = {
  todayTimes: TODAY,
  trialTimes: TRIAL,
  trialReports: TRIAL.length,
  todayAvg,
  trialAvg,
  savedPerReport,
  shareSaved: round((savedPerReport / todayAvg) * 100),
  reportsPerMonth: REPORTS_PER_MONTH,
  savedPerMonthMinutes: savedPerReport * REPORTS_PER_MONTH,
  savedPerMonthHours: round((savedPerReport * REPORTS_PER_MONTH) / 60),
  corrected: CORRECTED,
  aiDraftMinutes: AI_DRAFT_MINUTES,
  aiClaimSaved,
  aiClaimMonthHours: round((aiClaimSaved * REPORTS_PER_MONTH) / 60),
  overstatedHours: round(((aiClaimSaved - savedPerReport) * REPORTS_PER_MONTH) / 60),
};
const F = FACTS;

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

const TIMES_TABLE = mdTable(
  ['Report', 'The usual way (minutes)', 'Report', 'Approved tool + full check (minutes)'],
  TODAY.map((t, i) => [`A${i + 1}`, t, `B${i + 1}`, TRIAL[i]]),
);

// The AI-drafted business case, written in advance for this lesson
const DRAFT = [
  { text: `Problem: program officers write a summary of each grantee's progress report for the review panel, about ${F.reportsPerMonth} reports a month.` },
  { text: `Today: each summary takes about ${F.todayAvg} minutes, measured over five reports.` },
  { text: 'Pilot: for one month, the approved AI tool drafts each summary, and the program officer checks it against the report.' },
  { text: `With AI, each summary takes ${F.aiDraftMinutes} minutes instead of ${F.todayAvg}, saving ${F.aiClaimSaved} minutes a report.`, wrong: true, reason: 0, explain: `${F.aiDraftMinutes} minutes is only the time the tool takes to write. ${PERSON}'s trial timed the whole job, removing private details and checking the draft included: ${F.trialAvg} minutes, a saving of ${F.savedPerReport} minutes a report, not ${F.aiClaimSaved}. A saving that leaves out the review leaves out the person.` },
  { text: 'Industry studies show AI tools double the productivity of office staff.', wrong: true, reason: 0, explain: 'No study is named, and none was given to the tool: it produced a figure that sounds like research. Even a real study about other organizations would not tell your manager about this task. Your own measurement is the evidence; leave out any figure you can\'t trace to a source.' },
  { text: 'With the time saved, the foundation can cut two program officer jobs.', wrong: true, reason: 1, explain: `The trial points to about ${F.savedPerMonthHours} hours a month, and a pilot is a test, not a decision about anyone's job. The case is about giving people time for the work only they can do. A claim like this also makes colleagues fear the tool, and the pilot fail.` },
  { text: 'The AI\'s summaries will be accurate and error-free.', wrong: true, reason: 1, explain: `In the trial, ${PERSON} corrected something in ${F.corrected} of the ${F.trialReports} drafts. Nobody can promise an AI tool will make no mistakes; that is why a person checks every summary.` },
  { text: 'To save more time, the summaries can go straight to the panel without a review.', wrong: true, reason: 2, explain: 'The check is what makes the pilot safe, and it is in the foundation\'s AI rules. A summary with a wrong figure would reach the people who decide the funding.' },
  { text: 'Reports go only into the approved tool, with bank details and personal contact details removed first.' },
  { text: 'Success: the minutes per summary and the number of corrections, tracked for the whole month.' },
  { text: 'Funding decisions stay with the review panel.' },
];

const TEMPLATE = `ONE-PAGE AI USE CASE
(Working with AI to Level Up Your Career, Tutorial 6)

Title (the task and what changes, in one line):


1. The problem
   Which task, who does it, how often (times a week or a month), and why
   it matters (what waits while it gets done).


2. How long it takes today (measured, not guessed)
   I timed it ____ times, the usual way, start to finish.
   Times: ____  ____  ____  ____  ____     Average: ____ minutes


3. The pilot
   Who (one or two people), how long (for example one month), which
   tool (the one my employer approved), on which kind of work.
   What I measured in a small trial: average ____ minutes, from start
   to a checked result. Corrections needed: ____ of ____ drafts.
   Time saved: ____ minutes each x ____ a month = ____ minutes
   = ____ hours a month (minutes divided by 60).


4. The checks
   What a person checks before anything is used or leaves the team
   (facts, promises, private details, reader and tone: Tutorial 5).


5. Information and rules
   What goes into the tool and what never does, from my employer's AI
   rules (Start here and Tutorial 5). Who confirmed it: ____________


6. The risks, and what we do about each
   - Wrong answer goes out: ________________________________
   - Private information goes in: __________________________
   - People start approving on autopilot: __________________


7. Who reviews, and what stays human
   Reviewer: ____________
   Decisions that stay with a person: ______________________


8. How we will know it works
   Measures (for example minutes per task, corrections per draft,
   what the saved time went to): ___________________________
   We stop the pilot if: ___________________________________


9. What I'm asking for
   One decision, by whom, by when.


AI drafts. A person reviews. A person decides.
`;

const makeTheCase = {
  slug: 'make-the-case',
  number: 6,
  title: 'Make the case: a one-page AI use case for your manager',
  situation: 'You have found a task where your AI tool really helps. Your manager worries about two things: wrong answers going out and private information going in. One honest page, with your own measurements, the checks and what stays human, is how you get a yes.',
  level: 'Beginner',
  hours: 2,
  free: false,
  skills: ['measuring a task', 'time saved with the review counted', 'a pilot with a stop rule', 'checks, risks and who reviews', 'an honest business case'],
  aws: [],
  overview: 'Write a one-page AI use case a manager can say yes to: the problem, how long it takes today (measured), a small pilot, the checks, the risks, who reviews, what stays human and how success is measured. Work out the time saved with the review counted, check an AI-drafted case with inflated claims, rewrite its summary, and fill in the template with a task from your own job.',
  steps: [
    {
      id: 'one-page-case',
      kind: 'read',
      title: 'A use case your manager can say yes to',
      minutes: 6,
      body: `A **use case** is one specific task where a tool helps: "draft the first summary of each progress report", not "use AI more". A **one-page AI use case** puts that task in front of your manager with everything they need to decide.

A manager who hesitates about AI often has two worries: **wrong answers going out**, and **private information going in**. A good page answers both before they are asked. It has eight parts:

1. **The problem.** Which task, who does it, how often, and what waits while it gets done.
2. **How long it takes today.** Measured by you, on the real task, not guessed.
3. **The pilot.** A **pilot** is a small, time-limited trial: one or two people, one task, a few weeks, in the tool your employer approved. It can stop at any time, and it changes nobody's job.
4. **The checks.** What a person checks before anything is used or leaves the team (Tutorial 5's review), and which information may go into the tool at all.
5. **The risks.** What could go wrong, and what you do about each one.
6. **Who reviews.** A named person, usually you.
7. **What stays human.** The decisions the tool never makes: anything that commits the organization or is about a person.
8. **How success is measured.** The figures you will track, and the point at which you would stop.

**Small and specific wins.** "Let the whole team use AI for everything" is hard to say yes to. "Let me try the approved tool on one task for one month, checking every result, and report back with the figures" is easy: the risk is small, the check is built in, and the decision comes later, with evidence.

**Honest beats impressive.** A page that promises a huge saving, perfect results or fewer staff makes a careful manager more worried, not less. A page with a modest figure you measured, the mistakes the tool made in your trial, and how you caught them, shows you can be trusted with the tool. That is what this page really proves: not that AI is good, but that **you use it safely**.

**AI can help you write the page.** It can tidy your wording or ask the questions a skeptical reader would. It must not supply the figures: every number on the page comes from your own measurements.`,
    },
    {
      id: 'measure-it',
      kind: 'read',
      title: 'Measure the time, with the review in it',
      minutes: 7,
      body: `"It will save loads of time" is a hope. "It took ${F.todayAvg} minutes; in a trial it took ${F.trialAvg}" is evidence. Here is how to get evidence.

**Measure today first.** Before you try the tool, time the task the usual way, **five times or more**: one time can be a good or a bad day. Decide where the clock starts and stops (for example, from opening the request to sending the finished piece) and keep that the same every time. Write each time down. Then take the **average**: add the times and divide by how many there are.

**Then measure the trial the same way, start to finish.** The clock runs for **everything** the new way needs:
- removing names and private details before anything goes in;
- writing the request;
- waiting for the draft;
- **reading and checking the whole draft** against its source;
- fixing what was wrong.

**The trap: counting only the tool's time.** A tool may write a draft in a minute or two. That is not how long the task takes with AI, because a person still has to check the draft. Say a task takes 25 minutes today; with the tool, the draft takes 3 minutes and your check 12. The saving is 25 − (3 + 12) = **10 minutes**, not 25 − 3 = 22. Leave the check out and you promise time that never appears.

**Count the corrections too.** Each time you fix something in a draft, make a mark. "I corrected something in 3 of 5 drafts" is not bad news for your case: it is proof that the check works and must stay.

**From one task to a month.** Time saved per task × how many times a month you do it = time saved a month. Turn minutes into hours by dividing by 60. Stop there:
- **don't stretch it** to a year or to the whole team before the pilot has measured that;
- **don't round up**: a manager who checks your sums should get the same figure;
- **say what the time goes to**: the backlog, the calls you never get to, the work only a person can do.

**Time saved is time, not jobs.** A few hours a month spread over a person's week is not a role. Writing it as "we can cut a job" is wrong in the sums and wrong in spirit: the case is about people doing better work with the tool's help.`,
    },
    {
      id: 'time-saved',
      kind: 'answer',
      title: 'Work it out: the time saved',
      minutes: 6,
      body: `**The case:** ${PERSON}, a program officer at the ${ORG} (a made-up grantmaker), summarizes each grantee's progress report for the review panel, about **${F.reportsPerMonth} reports a month**. He timed five reports the usual way (A1 to A5). Then, with his manager's agreement and as the foundation's AI rules allow, he tried the approved tool on five other reports (B1 to B5), timing everything from opening the report to a checked summary. He corrected something in **${F.corrected} of the ${F.trialReports}** drafts.

${TIMES_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'What is the average time per report **the usual way**, in minutes?',
          answer: F.todayAvg,
          unit: 'minutes',
          hint: 'Add the five times in the second column and divide by 5.',
          explain: `${TODAY.join(' + ')} = ${sum(TODAY)}, and ${sum(TODAY)} ÷ 5 = ${F.todayAvg} minutes.`,
        },
        {
          q: 'What is the average time per report with **the approved tool and the full check**, in minutes?',
          answer: F.trialAvg,
          unit: 'minutes',
          hint: 'The same with the last column.',
          explain: `${TRIAL.join(' + ')} = ${sum(TRIAL)}, and ${sum(TRIAL)} ÷ 5 = ${F.trialAvg} minutes. That includes the check: the time it really takes.`,
        },
        {
          q: 'How many minutes does the new way save per report?',
          answer: F.savedPerReport,
          unit: 'minutes',
          explain: `${F.todayAvg} − ${F.trialAvg} = ${F.savedPerReport} minutes a report.`,
        },
        {
          q: `At ${F.reportsPerMonth} reports a month, how many **hours** a month is that?`,
          answer: F.savedPerMonthHours,
          unit: 'hours',
          hint: 'Minutes saved per report × reports a month, then divide by 60.',
          explain: `${F.savedPerReport} × ${F.reportsPerMonth} = ${F.savedPerMonthMinutes} minutes, and ${F.savedPerMonthMinutes} ÷ 60 = ${F.savedPerMonthHours} hours a month. Useful time, and nowhere near a job.`,
        },
        {
          q: `An AI-drafted case says each report takes ${F.aiDraftMinutes} minutes with AI (the tool's writing time only). By how many **hours** a month does that overstate the saving?`,
          answer: F.overstatedHours,
          tolerance: 0.05,
          unit: 'hours',
          hint: `Its saving per report is ${F.todayAvg} − ${F.aiDraftMinutes}. Compare it with the measured saving, per report, then for the month.`,
          explain: `It claims ${F.aiClaimSaved} minutes a report, ${F.aiClaimSaved - F.savedPerReport} more than measured. × ${F.reportsPerMonth} = ${(F.aiClaimSaved - F.savedPerReport) * F.reportsPerMonth} minutes = ${F.overstatedHours} hours a month that would never appear: it claims ${F.aiClaimMonthHours} hours, the trial shows ${F.savedPerMonthHours}.`,
        },
      ],
    },
    {
      id: 'checks-and-people',
      kind: 'read',
      title: 'Checks, risks, and what stays human',
      minutes: 6,
      body: `The figures show the pilot is worth trying. The rest of the page shows it is **safe** to try. Answer your manager's two fears in plain words.

**Wrong answers going out: the checks.** Name the check, who does it, and when. "${PERSON} reads every summary against its report before it goes to the panel" is a check. "We'll keep an eye on quality" is not. Use Tutorial 5's review: facts, promises, private details, reader and tone.

**Private information going in: the rules.** Say which tool (the one your employer approved), what goes into it and what never does, and who confirmed that. "Bank details and personal contact details are removed first; the data policy allows the rest; the privacy lead confirmed it" answers the question before it is asked.

**The risks, each with an answer.** Three come up in almost every case:
- **a wrong answer goes out**: every result is checked by a named person;
- **private information goes in**: the approved tool only, and what is removed first;
- **people start approving on autopilot**: the check is the same every time, and you count the corrections. If the count drops to zero, ask whether the drafts got better or the checking got lighter.

**What stays human.** Write it down: the decisions the tool never makes. Funding, hiring, refunds, exceptions to the rules, anything about a person's own situation, anything that commits the organization. The tool can draft, sort and summarize for those decisions; a person makes them.

**How success is measured, and when you stop.** Pick two or three measures you can count during the pilot: minutes per task, corrections per draft, and what the saved time went to. Add a **stop rule**: a condition, agreed before the pilot starts, that ends it. For example: "We stop if a summary with a wrong figure reaches the panel, or if the drafts need more fixing than they save." A stop rule shows your manager you are testing, not selling.

**End with one clear ask.** "Can I run this pilot, with these checks, for one month, and report back on [date]?" One decision, by one person, by a date.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'In a one-page AI use case, what is a **pilot**?',
          options: [
            'Rolling the tool out to the whole team at once',
            'The person who decides whether the AI\'s answer is right',
            'A small, time-limited trial of one task, in the approved tool, that can stop at any time',
            'A promise of how much time the tool will save in a year',
          ],
          answer: 2,
          explain: 'A pilot is small and limited: one or two people, one task, a few weeks. It produces evidence for a decision, and changes nobody\'s job.',
        },
        {
          q: 'Where should "how long it takes today" come from?',
          options: [
            'Your own timing of the task, done the usual way, five times or more',
            'A figure the AI tool suggests',
            'A study about office work in general',
            'Your best guess, rounded up',
          ],
          answer: 0,
          explain: 'Only your own measurement is about this task, in this team. It is also a figure you can explain when your manager asks.',
        },
        {
          q: 'A task takes 25 minutes today. With the tool, the draft takes 3 minutes and your full check 12. How much time does the new way save per task?',
          options: ['22 minutes', '10 minutes', '12 minutes', '25 minutes'],
          answer: 1,
          explain: '25 − (3 + 12) = 10 minutes. 22 would leave out the check, and the check is part of the job.',
        },
        {
          q: 'Your manager reads your case and asks: "So can we cut a job?" What is the best answer?',
          options: [
            'Yes: the time saved adds up over a year',
            'Yes, if the pilot goes well',
            'No: AI must never be used for real work',
            'The pilot measures time per task, not staffing; the time goes to the work only people can do, and decisions about roles are not part of it',
          ],
          answer: 3,
          explain: 'A pilot tests a task. A few hours a month is not a role, and the case is about people doing better work with the tool\'s help. Decisions about jobs are not the pilot\'s to make.',
        },
        {
          q: 'Which is a good way to measure success in the pilot?',
          options: [
            'Ask the AI tool whether it did well',
            'Track the minutes per task and the corrections per draft for the whole pilot',
            'Count how many times the team opened the tool',
            'Wait to see whether anyone complains',
          ],
          answer: 1,
          explain: 'Minutes per task shows the saving; corrections per draft shows whether the check is still needed (it is) and still done. Both can be counted, and both answer a manager\'s fears.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a business case that claims too much',
      minutes: 8,
      body: `**What you know:** ${PERSON} asked the approved tool to turn his notes into a one-page business case for ${MANAGER}, his manager at the ${ORG}. His notes had his measurements: about ${F.todayAvg} minutes per summary today, ${F.trialAvg} minutes with the tool and his full check, corrections in ${F.corrected} of ${F.trialReports} trial drafts, about ${F.reportsPerMonth} reports a month. The foundation's AI rules say a person reviews AI output before it is used, and bank details and personal contact details never go into the tool.

${MADE_UP}`,
      task: 'Here is the case the tool drafted, **written in advance for this lesson**. It reads well, and **five lines must not go to Ruth**. Mark them and choose why each one is wrong.',
      reasons: ['A figure that is wrong or has no source', 'Claims more than a pilot can show', 'Drops the human check'],
      lines: DRAFT,
      success: `Two figures that weren't ${PERSON}'s, two claims no pilot can back, and a review quietly dropped. Each one would have made a careful manager say no. The lines that are left (the problem, the measurement, the pilot, the rules, the measures, the decisions that stay with the panel) are exactly what earns a yes. Next, write the summary that goes at the top.`,
    },
    {
      id: 'write-the-summary',
      kind: 'rewrite',
      title: 'Write it: the summary at the top of the page',
      minutes: 9,
      body: `Rewrite the summary of ${PERSON}'s case for ${MANAGER}, using only his own measurements.

${MADE_UP}`,
      target: 'en',
      source: DRAFT.map((l) => l.text).join(' '),
      task: `In three to five sentences, say:
- the problem, and how long it takes **today** (**${F.todayAvg} minutes** a report);
- what the trial measured (**${F.trialAvg} minutes** with the full check, or about **${F.savedPerMonthHours} hours** a month saved);
- the **pilot**, in the **approved** tool;
- that a person **checks** every summary before the panel sees it;
- what stays human (the **panel**'s funding decisions);
- how success is **measured** or tracked.

Leave out the ${F.aiDraftMinutes}-minute figure, the "industry studies", the jobs and "error-free".`,
      minWords: 40,
      mustUse: [
        { any: [`${F.todayAvg}`, 'fifty'], label: `how long it takes today (${F.todayAvg} minutes)` },
        { any: [`${F.trialAvg}`, 'twenty', `${F.savedPerReport}`, 'thirty', `${F.savedPerMonthHours} hours`, 'six hours', `${F.savedPerMonthMinutes}`], label: `what the trial measured (${F.trialAvg} minutes a report, or about ${F.savedPerMonthHours} hours a month saved)` },
        { any: ['pilot*', 'one month', 'for a month', 'month-long', 'four weeks', 'a few weeks'], label: 'the pilot' },
        { any: ['approved'], label: 'the approved tool' },
        { any: ['check*', 'verif*', 'reviewed', 'reviewing', 'review every', 'reviews every', 'review each', 'reviews each', 'reads every', 'read every', 'reads each', 'read each'], label: 'a person checks every summary' },
        { any: ['decide*', 'decision*', 'stay* with', 'remain* with', 'up to the panel'], label: 'what stays human (the panel\'s decisions)' },
        { any: ['measure', 'measuring', 'track*', 'count*', 'record*', 'monitor*', 'success'], label: 'how success is measured' },
      ],
      avoid: [
        { any: [`${F.aiDraftMinutes} minutes`, 'four minutes', `${F.aiClaimSaved} minutes`, `${F.aiClaimSaved} min`], why: `That figure counts only the tool's writing time. The trial, check included, took ${F.trialAvg} minutes.` },
        { any: ['studies show', 'industry stud*', 'research shows', 'double the productivity', 'doubles productivity', 'double productivity', 'twice as productive'], why: 'No source was given for that claim. Use only what you measured.' },
        { any: ['cut two', 'cut* jobs', 'cut* a job', 'cut* roles', 'cut* a role', 'cut* two jobs', 'job cut*', 'fewer staff', 'fewer program officers', 'replace program officer*', 'replace two', 'lay off', 'layoff*'], why: 'Leave staffing out: a pilot is about a task, not anyone\'s job. Say what the saved time goes to instead.' },
        { any: ['error-free', 'free of errors', 'never wrong', 'perfectly accurate', 'always accurate', 'completely accurate', 'fully accurate', '100% accurate'], why: `The trial needed corrections in ${F.corrected} of ${F.trialReports} drafts. Promise the check, not perfection.` },
        { any: ['skip* the review', 'skip* review', 'skip* the check*', 'no need to review', 'no need to check', 'no review needed', 'can go straight to the panel'], why: 'A person checks every summary before the panel sees it. Keep the check in.' },
      ],
      model: `Program officers spend about ${F.todayAvg} minutes summarizing each grantee progress report for the review panel, around ${F.reportsPerMonth} reports a month. In a trial on five reports in our approved AI tool, a draft plus my full check took ${F.trialAvg} minutes, so a one-month pilot could save about ${F.savedPerMonthHours} hours a month for calls with grantees. I check every summary against its report before the panel sees it; in the trial I corrected something in ${F.corrected} of the ${F.trialReports} drafts. Bank details and personal contact details are removed before anything goes in, and funding decisions stay with the panel. We will track the minutes per summary and the corrections, and stop if the drafts need more fixing than they save.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: your manager reads the case',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**From:** Marguerite, manager of the billing office at Tamberlyn Health (a made-up clinic group)\n\n"I read your one-page case for using our approved AI tool to draft first replies to patients\' billing questions. Walk me through it on Thursday. I\'ll have questions."',
      start: 'numbers',
      nodes: {
        numbers: {
          text: 'Marguerite opens with: "Where does your time saving come from?"',
          choices: [
            { label: 'The tool\'s maker says it saves most of the time on email', explain: 'A maker\'s claim is not a measurement of your office\'s replies, and you can\'t explain how it was worked out. Use your own figures.' },
            { label: 'Say it is obvious: the AI writes much faster than we do', explain: 'Writing speed is not the task. The reply still has to be checked, and the check takes time. "Obvious" is not evidence.' },
            { label: 'Show your own timing: ten replies the usual way, then ten made-up practice questions with the AI draft and your full check, clock running for both', to: 'jobs', explain: 'Your own figures, measured the same way both times, with the check counted. She can ask how you got every number.' },
          ],
        },
        jobs: {
          text: '"Good. So if it\'s that much faster, could we let the temporary contract end in March?"',
          choices: [
            { label: 'Yes: the AI can take over that work', explain: 'Ten practice replies can\'t show that, and the case is about a task, not a role. Promising a job cut turns a small, safe pilot into a decision about a person.' },
            { label: 'Say the pilot measures time per reply, not staffing: the saved time goes to the backlog of unanswered questions, and decisions about roles are hers, on far more than a month of figures', to: 'data', explain: 'Honest about what the pilot can show, and clear about who decides about people.' },
          ],
        },
        data: {
          text: '"Billing questions are full of patient details. How is that safe?"',
          choices: [
            { label: 'The tool is secure: you asked it, and it said so', explain: 'A tool saying it is safe is a claim, not a policy. The answer comes from the employer\'s rules and the people who own them.' },
            { label: 'Only the approved tool; names, account numbers and health details are replaced with placeholders before anything goes in, as the data policy says; and you have asked the privacy lead to confirm before the pilot starts', to: 'scale', explain: 'The approved tool, what goes in and what never does, and the person who confirms it. Her second fear is answered.' },
          ],
        },
        scale: {
          text: '"Fine. Then let\'s roll it out to all twelve people in the office next week."',
          choices: [
            { label: 'Agree: everyone starts on Monday', to: 'too-wide' },
            { label: 'Suggest two people for one month, every reply checked before it is sent, the minutes and corrections tracked, a stop rule agreed now, and a review with her at the end', to: 'done', explain: 'Small, checked and measured: a pilot that can teach the office something, and stop if it should.' },
          ],
        },
        'too-wide': {
          text: 'In the first week, twelve people use the tool in twelve ways. Two paste a patient\'s full account number before anyone has shown them the placeholders, and nobody is counting minutes or corrections, so at the end of the month nobody can say whether it helped. Start the ticket again and keep the pilot small.',
          end: 'retry',
        },
        done: {
          text: 'Marguerite agrees to a one-month pilot with two people, signs off the stop rule, and puts the review in her calendar. **What made it work:** your own measurements, the check counted in the time, the patient details kept out, the decisions about people left with her, and a pilot small enough to say yes to.',
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wa6-usecase', front: 'An AI use case', back: 'One specific task where a tool helps, with the evidence and the checks a manager needs to decide.', tags: ['use case'], difficulty: 'easy' },
        { id: 'wa6-parts', front: 'The eight parts of a one-page AI use case', back: 'The problem, how long it takes today, the pilot, the checks, the risks, who reviews, what stays human, how success is measured.', tags: ['use case'], difficulty: 'medium' },
        { id: 'wa6-pilot', front: 'A pilot', back: 'A small, time-limited trial of one task in the approved tool. It can stop at any time and changes nobody\'s job.', tags: ['use case'], difficulty: 'easy' },
        { id: 'wa6-measure', front: 'How to measure "today"', back: 'Time the task the usual way five times or more, with the same start and stop, and take the average.', tags: ['measuring'], difficulty: 'easy' },
        { id: 'wa6-review-time', front: 'Time saved per task', back: 'Time today minus the whole new way: removing private details, the request, the draft, the full check and the fixes. Never just the tool\'s writing time.', tags: ['measuring'], difficulty: 'medium' },
        { id: 'wa6-corrections', front: 'Why count corrections in a trial', back: 'They prove the check works and must stay, and a sudden drop to zero is a sign to ask whether the checking got lighter.', tags: ['measuring'], difficulty: 'medium' },
        { id: 'wa6-not-jobs', front: 'Time saved is...', back: 'Time, not jobs. Say what the time goes to: the backlog, the calls, the work only a person can do.', tags: ['honest case'], difficulty: 'easy' },
        { id: 'wa6-stop', front: 'A stop rule', back: 'A condition agreed before the pilot starts that ends it, such as a wrong figure reaching a client, or drafts needing more fixing than they save.', tags: ['use case'], difficulty: 'medium' },
        { id: 'wa6-no-stats', front: 'A statistic in an AI-drafted case with no source', back: 'Leave it out. Only figures you measured or can trace to a source go on the page.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'wa6-ask', front: 'How the page ends', back: 'One clear ask: which pilot, with which checks, for how long, and when you will report back.', tags: ['use case'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your one-page AI use case',
      minutes: 45,
      body: `This is the course's show-it piece: a one-page AI use case from your own job that you could hand to your manager tomorrow.

Do the AI parts in **the AI tool your employer approved**, signed in with your work account, on **made-up information** only. Keep next to you the ground rules you wrote in Start here and the review checklist from Tutorial 5.

1. **Pick one task.** It comes up often, takes real time, produces something a person can check (a summary, a first draft, a table, a checklist), and decides nothing about a person. If you're not sure the task is allowed, ask first.
2. **Measure today.** Time the task the usual way, five times or more, with the same start and stop each time. No AI is needed for this step. Write the times down and work out the average.
3. **Try it on made-up examples.** Make up three to five realistic examples with the same shape as the real work: made-up names, made-up figures, nothing from a real case. In the approved tool, ask for the draft (Tutorial 3), then check every draft with the checklist (Tutorial 5) and fix it. Time each one from start to a checked result, and mark each draft you had to correct.
4. **Work it out.** Average time with the tool and the check; minutes saved per task; times a month you do the task; hours saved a month. Don't round up, and don't stretch it to a year or a team.
5. **Fill in the template** below: the problem, today, the pilot, the checks, the information rules, the risks, who reviews, what stays human, how you will measure success, the stop rule, and your one ask. Write it yourself.
6. **Ask the tool to play the skeptic (optional).** If your rules allow the page in the approved tool, ask it: "Which claims in this page would a careful manager question?" Decide for yourself which points to take, and check that it added no figure of its own.
7. **Read it as your manager would.** Does the page answer both fears, wrong answers going out and private information going in? Does every number come from your own timing? Does it end with one clear ask?

**You've finished the course.** You know what the tool is doing when it answers, how to learn with it and ask it for useful work, how to read what it did, how to keep a person in charge and private information out, and now how to show your manager all of that on one page. Keep the page, your times and your marked-up drafts: they show you use AI safely, with you in charge.

**Learn what the AI just did.** To measure, summarize and present figures that hold up when someone checks them, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com): its last tutorial builds a one-page brief. To keep accounts, files and shared links safe while you work with any tool, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: [{ filename: 'one-page-ai-use-case.txt', label: 'one-page-ai-use-case.txt', content: () => TEMPLATE }],
      checklist: [
        'I picked one task that comes up often and decides nothing about a person',
        'I timed it the usual way five times or more and worked out the average',
        'I tried the approved tool on made-up examples only, checked every draft and counted the corrections',
        'I worked out the time saved with the check counted, without rounding up or stretching it to a year',
        'My page names the checks, the information rules, the risks, who reviews and what stays human',
        'It ends with a stop rule and one clear ask, and every number on it is mine',
      ],
    },
  ],
};

export default makeTheCase;
