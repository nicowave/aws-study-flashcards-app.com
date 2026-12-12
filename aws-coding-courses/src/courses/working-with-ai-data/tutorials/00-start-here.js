// Start here (free) of Working with AI: Data Edition: the edition's own, written for people whose
// job runs on numbers and reports but who are not data engineers or statisticians: reporting and
// business analysts, operations and sales analysts, finance-adjacent reporting staff, researchers
// and survey teams, monitoring and evaluation officers at programs, HR and people-analytics staff,
// and the spreadsheet power user every team has. Modelled on the core's Start here
// (../../working-with-ai/tutorials/00-start-here.js): how the course works, the promise that no
// live AI runs here, three ground rules for any AI tool used on data, one try of each practice kind
// (quiz, check the AI, write it, flashcards), and a first Build it: find your employer's AI rules
// (and what the data owner or privacy office says about personal data, small groups and exports,
// and who checks numbers before they go out) and write them down. That note feeds the course's
// show-it piece, the one-page use case of Tutorial 7.
//
// Outside facts: only the two the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10; re-read them when editing):
// - NIST AI 600-1 names data privacy (leakage or unauthorized use of personal or sensitive
//   information) and over-reliance as risks of generative AI.
// - OWASP LLM09:2025 Misinformation: overreliance is when users place excessive trust in
//   AI-written content, "failing to verify its accuracy"; mitigations include cross-checking and
//   human oversight.
// Nothing else here is an outside fact: the data-work situations are made up, and the habits need
// no citation. Nothing here is legal, privacy-law or statistical advice: the lesson points to the
// employer's policy, the data owner, the privacy office and the manager. No spreadsheet, database,
// dashboard or AI brand is named, and no organization: the tutorials' made-up ones come later.
//
// No live AI model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 7
const GROUND_RULES = `MY AI GROUND RULES FOR DATA WORK
(Data edition. Fill this in from what your employer, your data owner
and your privacy office say. Keep it private: it is for you, and it
never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved, including any
   built into the spreadsheet, database or dashboard tool my team
   already uses:
   ______________________________________________

2. Where the rules are written (AI policy, data handling guidance,
   intranet, an email from my manager):
   ______________________________________________

3. What data may go into it (for example: made-up or public data, the
   column names only, a small made-up sample, totals that identify
   nobody):
   ______________________________________________

4. What must never go into it (for example: names, emails, phone
   numbers, ID numbers, free-text comments, salaries, health or
   survey answers about a person, whole exports from a system,
   anything marked confidential):
   ______________________________________________

5. Small groups: below how many people does my team combine or leave
   out a group, so nobody can be picked out (a team of three, one
   person's salary)?
   ______________________________________________

6. How I mask a table before I share it (which columns I remove,
   what placeholder I use):
   ______________________________________________

7. Formulas and queries an AI tool writes: where may I try them
   (a copy, never the source data), and who reviews them before a
   report depends on them?
   ______________________________________________

8. Numbers that go out (reports, dashboards, figures for a manager or
   a funder): who checks them, who approves publishing, and where is
   each metric's definition written down?
   ______________________________________________

9. Who I ask when I'm not sure (my manager, the data owner, the
   privacy office, a data engineer or statistician):
   ______________________________________________

10. If my employer has no rule yet: I use made-up or public data
    only, and I ask ____________ before I use AI on real data.

11. My own rule: AI drafts, I check, I decide. My name is on every
    number I send, and nothing an AI wrote is published, emailed or
    written back to the source data without a person saying yes.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your team has an AI tool now, and it offers to write your formulas, queries, chart captions and monthly summaries. Nobody showed you how to use it on data without putting people\'s information at risk or sending out a wrong number under your name. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your employer\'s AI policy', 'what may go into an AI tool from a data file'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool used on data, one try of each kind of practice, and a note of your own employer\'s AI rules for data work.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people whose job runs on numbers now have an **AI tool**: a chat window, or a button inside the spreadsheet or dashboard tool they already use, where you type a request and get a draft back. They are reporting, business and operations analysts, survey and research teams, **monitoring and evaluation** officers (who track whether a program does what it promised), people-analytics staff, and the person every team asks to "fix the spreadsheet". Few were shown how to use the tool on data.

A few words first. A **table** is data in rows and columns: each **row** is one thing (a sale, a trip, a survey answer), each **column** one fact about it. A **formula** is a short instruction in a spreadsheet cell that calculates a figure. A **query** is a request that pulls rows out of a database, often written in **SQL**, a language for databases. A **dashboard** is a page of charts that updates from the data.

The same worries keep coming up: a formula or query that quietly drops rows; a summary that divides by the wrong total or says one change *caused* another; names and comments pasted into a tool; a group so small it points to one person; a report published unchecked.

This course is about using AI so none of that happens. **AI makes you faster. A person stays in charge.**

**About this edition:** it teaches the core lessons of *Working with AI to Level Up Your Career* with examples from data and reporting work, plus one tutorial of its own on formulas, queries and dashboards. The lessons link to *Data Analytics Basics* for the analysis itself.

Every tutorial follows three moves: **Do it** (a short idea, then practice in the browser), **Check it** (find the mistakes in an AI answer and say why they're wrong) and **Show it** (the task for real, on made-up data, in the AI tool your employer approved).

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the organizations, people, tables and figures in the lessons are **made up** for practice. Any likeness to a real organization is a coincidence.

**What you need:** a web browser; for the *Build it* steps, **the AI tool your employer approved**, used only on made-up or public data (no tool yet? read them now, do them later). **No coding experience**.

**At the end** you build a one-page **AI use case**: one task, how AI helps, how you check the numbers and what stays with a person.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool used on data',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your employer approved, the way they say.**
AI now turns up inside spreadsheets, databases and dashboard tools, and new add-ons appear every week. Your employer decides which ones may see its data, usually with the people who own that data. A free tool you found yourself, or an add-on you installed, may keep what you upload. If you are not sure which tool is approved, ask your manager before you use one on real data.

**2. Keep personal and private data out unless the rules say it may go in.**
A **prompt** is what you type, paste or upload into the tool. Anything in a prompt leaves your hands, and a file you upload is a prompt too. The US government's guidance on generative AI (NIST AI 600-1) names this risk **data privacy**: the leakage or unauthorized use of personal or sensitive information. In data work it hides in the columns: names, emails, ID numbers, free-text comments, salaries, survey answers. It also hides in **small groups**: "the average pay of the three people in the night team" points to real people even with no names. So give the tool only what the task needs: often just the **column names** or a small made-up sample, not the data. **Mask** what must stay (replace a name with a placeholder such as \`[NAME]\`), and **aggregate** small groups (combine them into a larger one, or leave them out). In this course you only ever use **made-up** data.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself, and a wrong number looks exactly like a right one. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. In data work that check has a plain shape: recompute one figure yourself, compare the **row count** (how many rows) before and after, and make sure every figure matches its source. Nothing the AI drafts is published, emailed or written back into the source data until a person says yes.

**What these rules are not:** they are not legal or privacy advice, and they don't replace your employer's policy or what your data owner or privacy office says. Where those are stricter, they win. When you are not sure, ask before you act.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A colleague says: "The approved tool was slow, so I uploaded last quarter\'s customer export to a free AI site to get the chart done. It had names, emails and comments in it, but I deleted the file afterwards." Which rule does this break?',
          options: [
            'None: deleting the file undoes it',
            'Only rule 3: they should check the chart',
            'None, because the chart was for an internal meeting',
            'Rule 1 and rule 2: it is not the approved tool, and the export held people\'s personal data',
          ],
          answer: 3,
          explain: 'The free site is not the approved tool, and the export held names, emails and comments. Deleting the file later doesn\'t undo what was uploaded. Tell your manager or the data owner, so they can decide what happens next.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'The chart or figure the AI tool gives back',
            'A warning the AI tool shows before it answers',
            'What you type, paste or upload into the AI tool, files included',
            'Your employer\'s data policy',
          ],
          answer: 2,
          explain: 'A prompt is your side of the conversation: the request and anything you add to it, a pasted table or an uploaded file included. What comes back is the output.',
        },
        {
          q: 'You need a formula that totals sales by region. What is the safest thing to give the AI tool?',
          options: [
            'The whole sales file, so it can see everything',
            'The column names and what you want calculated, or a few made-up rows',
            'The file with customer names deleted but every comment kept',
            'A screenshot of the file, since a picture isn\'t data',
          ],
          answer: 1,
          explain: 'To write a formula, the tool needs to know the columns and the task, not the data. Free-text comments can name people, and a screenshot of a table is still the table.',
        },
        {
          q: 'Your employer\'s data policy, or what your privacy office says, is stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'The stricter rules of your employer and privacy office',
            'This course\'s rules',
            'Whichever is easier for the report',
            'Neither, if the report is due today',
          ],
          answer: 0,
          explain: 'The ground rules are a starting point. Your employer\'s policy and your privacy office\'s guidance are what you follow, and where they are stricter, they win. If you are not sure, ask.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of this course',
      minutes: 5,
      task: `Someone asked an AI tool to sum up how this course works, from the page you just read. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Would put private information at risk'],
      lines: [
        { text: 'The course teaches people who work with numbers and reports to use AI so that it makes them faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your employer approved.' },
        { text: 'For realistic practice, upload a real export from your team\'s database, names and comments included, to your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'A real export holds people\'s personal data, and comments can name anyone. The course uses only made-up or public data, and your employer\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers and on numbers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools? Our files are full of people\'s details, and the figures we send out have to be right."* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your employer approved);
- what goes in (made-up data or just the column names, no personal data);
- that you **check** what the AI gives you, for example by recomputing a figure;
- that **you** make the final decision before a number goes out, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'our tool', 'company tool', 'company\'s tool', 'tool the company', 'tool we have', 'allowed tool', 'official tool', 'sanctioned'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'dummy', 'column names', 'column headings', 'headers', 'mask*', 'redact*', 'anonymi*', 'no private', 'nothing private', 'no personal', 'not personal', 'no confidential', 'nothing confidential', 'no names', 'no real names', 'no customer', 'no real data'], label: 'what goes in (made-up data or column names only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'recompute*', 'recalculat*', 'reconcil*', 'cross-check*', 'compare*', 'test*', 'read every*', 'read it', 'read what', 'row count*', 'count the rows'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*', 'ai signs off', 'ai approves', 'ai publishes', 'ai will publish', 'let the ai publish', 'ai sends the report', 'ai emails the report', 'ai will send'], why: 'Say the opposite: the AI drafts and you decide what goes out.' },
      ],
      model: 'I will only use the AI tool our employer approved, and only with made-up data or the column names, never people\'s names, IDs or comments. I check every formula and query it writes by recomputing one figure and comparing row counts, and I make the final decision before any number goes out under my name.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wad0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a formula, a query, a chart.', tags: ['words'], difficulty: 'easy' },
        { id: 'wad0-prompt', front: 'Prompt', back: 'What you type, paste or upload into the AI tool: your request and anything you add to it, files included.', tags: ['words'], difficulty: 'easy' },
        { id: 'wad0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wad0-formula', front: 'Formula', back: 'A short instruction in a spreadsheet cell that calculates a figure from other cells.', tags: ['words'], difficulty: 'easy' },
        { id: 'wad0-query', front: 'Query (and SQL)', back: 'A request that pulls rows out of a database. SQL is the language most queries are written in.', tags: ['words'], difficulty: 'easy' },
        { id: 'wad0-rowcount', front: 'Row count', back: 'How many rows a table has. Compare it before and after a formula, filter or query: rows that vanish without a reason are a warning.', tags: ['checking'], difficulty: 'easy' },
        { id: 'wad0-small', front: 'Small group', back: 'A group so small it points to real people, even with no names: a team of three, one person\'s salary. Combine it with a larger group or leave it out.', tags: ['privacy'], difficulty: 'medium' },
        { id: 'wad0-aggregate', front: 'Aggregate', back: 'Combine rows into a total, a count or an average, so the figure describes a group instead of a person.', tags: ['words'], difficulty: 'medium' },
        { id: 'wad0-mask', front: 'Mask', back: 'Replace a name, email or ID with a placeholder, such as [NAME], before a table leaves your hands. Better still: leave the column out.', tags: ['privacy'], difficulty: 'easy' },
        { id: 'wad0-rule1', front: 'Ground rule 1', back: 'Use the tool your employer approved, the way they say. Not sure which one? Ask before you use any tool on real data.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wad0-rule2', front: 'Ground rule 2', back: 'Keep personal and private data out: only the columns the task needs, names and comments masked or removed, small groups combined. In practice, use made-up data.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wad0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check: recompute a figure, compare row counts. You decide what goes out.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wad0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wad0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your employer\'s AI rules for data work',
      minutes: 15,
      body: `Before you use AI on any real data, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. Check whether the AI features built into your spreadsheet, database or dashboard tool are approved too. If you can't find out, ask your manager: *"Which AI tools may we use on our data, and what may we put into them?"*
2. **Write down what data may go in, and what must never go in.** Use your employer's own words where you can. Think of names, emails, ID numbers, free-text comments, salaries and survey answers.
3. **Ask about small groups.** Below what size does your team combine or leave out a group in a report? Ask the **data owner** (the person or team responsible for that data) or your privacy office.
4. **Ask how to mask a table** before it leaves your hands: which columns to remove, which placeholder to use.
5. **Ask about formulas and queries an AI writes.** Where may you try them (a copy, never the source data), and who reviews them before a report depends on them?
6. **Ask who checks numbers before they go out**, who approves publishing a report or dashboard, and where each **metric**'s definition is written down (a metric is a figure you track, such as weekly sales or survey response rate).
7. **If there is no rule yet**, write that down too. Until there is one, use made-up or public data only, and ask your manager before using AI on real data.
8. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 7, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well on data. To learn the analysis itself, the questions, cleaning, summaries and honest charts, Level Up has [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com), and [Python for AWS](https://python.aws-study-flashcards-app.com) to read and write code that works with data. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my employer approved, or that there isn\'t one yet',
        'I wrote down what data may go into them and what must never go in',
        'I know how my team handles small groups and masks a table',
        'I know where a formula or query an AI writes may be tried, and who reviews it',
        'I know who checks and approves numbers before they go out, and I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
