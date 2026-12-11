// Start here (free) of Working with AI: Finance Edition: the edition's own, written for people in
// finance work who are not engineers: staff at banks and credit unions, insurers' back offices,
// accounting and bookkeeping firms, payroll, accounts payable and receivable, corporate finance
// and FP&A teams, and client service in wealth and retail banking. Modelled on the core's Start
// here (../../working-with-ai/tutorials/00-start-here.js): how the course works, the promise that
// no live AI runs here, three ground rules for any AI tool at work, one try of each practice kind
// (quiz, check the AI, write it, flashcards), and a first Build it: find your employer's AI rules
// (and what your compliance team says about AI and client-facing writing) and write them down.
// That note feeds the course's show-it piece, the one-page use case of Tutorial 7.
//
// Outside facts: only the two the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10; re-read them when editing):
// - NIST AI 600-1 names data privacy (leakage or unauthorized use of personal or sensitive
//   information) and over-reliance as risks of generative AI.
// - OWASP LLM09:2025 Misinformation: overreliance is when users place excessive trust in
//   AI-written content, "failing to verify its accuracy"; mitigations include cross-checking and
//   human oversight.
// Nothing else here is an outside fact: the finance situations are made up and labelled, and the
// habits need no citation. Nothing here is legal, compliance, tax, accounting or investment
// advice: the lesson points to the employer's policy, the compliance team and the manager.
//
// No live AI model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 7
const GROUND_RULES = `MY AI GROUND RULES AT WORK
(Finance edition. Fill this in from what your employer and your compliance
team say. Keep it private: it is for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved:
   ______________________________________________

2. Where the rules are written (policy, compliance team's guidance,
   intranet, an email from my manager):
   ______________________________________________

3. What I may put into it:
   ______________________________________________

4. What I must never put into it (for example: client or customer names,
   account or card numbers, balances, salaries, tax ID numbers, results
   that are not public yet, passwords, anything marked confidential):
   ______________________________________________

5. Writing that goes to clients or customers: who must review it, and
   is there wording my compliance team has approved?
   ______________________________________________

6. Numbers I sign off on (reports, reconciliations, commentary): what
   my team expects me to keep to show how I checked them:
   ______________________________________________

7. Who I ask when I'm not sure (my manager, the compliance team, a
   person or a team):
   ______________________________________________

8. If my employer has no rule yet: I use made-up or public information
   only, and I ask ____________ before I use AI on real work.

9. My own rule: AI drafts, I check, I decide. My name is on what I send,
   and every number in it ties back to its source.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your team has an AI tool now, but nobody showed you how to use it on finance work, where a wrong number goes out under your name and client data must stay where it belongs. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your employer\'s AI policy', 'what your compliance team says about AI'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool in finance work, one try of each kind of practice, and a note of your own employer\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people in finance work now have an **AI tool**: a chat window where you type a request and get a draft back. That includes staff at banks and credit unions, insurance back offices, accounting and bookkeeping firms, payroll, and the teams that pay bills (**accounts payable**) or collect them (**accounts receivable**). It includes **FP&A** (financial planning and analysis: the team that builds budgets and forecasts) and client service in banking. Few of them were shown how to use it well. Three worries come up again and again: a wrong number going out under your name, client or account details going into the wrong tool, and fraud made more convincing by AI.

This course is about using AI so none of that happens. **AI makes you faster. A person stays in charge.**

**About this edition:** it teaches the same core lessons as *Working with AI to Level Up Your Career*, with examples from finance work: a credit union branch, an accounting firm's month-end, an insurer's claims office, payroll, FP&A and accounts payable. It adds one tutorial of its own, on AI with numbers you sign off on.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Do the task for real, on made-up information | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the firms, people, accounts and figures in the lessons are **made up** for practice. Any likeness to a real firm is a coincidence.

**What you need:**
- A web browser. That is all for the practice steps.
- For the *Build it* steps: **the AI tool your employer approved**, used only on made-up or public information. If you don't have one yet, read the Build it steps now and do them later.
- **No code.** Every term is explained the first time it appears.

**The kinds of practice:** quizzes, flashcards, *check the AI* (mark the wrong lines in an AI answer), *write it* (a short message, checked for the key points), work tickets (a problem told one decision at a time) and small calculations. You try most of them here.

**At the end** you build a one-page **AI use case**: one task in your work, how AI helps with it, how you check the result and what stays with a person. It is something you can hand to your manager.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool in finance work',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your employer approved, the way they say.**
Your employer may have chosen one AI tool, set it up and written rules for it, often with the compliance team: the people who make sure the firm follows the rules it must follow. A free tool you found yourself, or an app on your own phone, may keep what you type, or use it in ways your employer never agreed to. If you are not sure which tool is approved, ask your manager before you use one on real work.

**2. Keep private information out unless the rules say it may go in.**
A **prompt** is what you type or paste into the tool. Anything in a prompt leaves your hands. The risks have a name in the US government's guidance on generative AI (NIST AI 600-1): **data privacy**, the leakage or unauthorized use of personal or sensitive information. In finance work that means client and customer names, account and card numbers, balances, salaries, tax ID numbers and results that are not public yet. In practice: none of it goes in, nor passwords or documents marked confidential, unless your employer's rules clearly allow it for that tool. In this course you only ever use **made-up** information.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. In finance that check has a plain shape: every number **ties out**, which means it matches its **source**, the report or **ledger** (the record of every transaction) it came from. Read the draft, tie out every figure, and change what is wrong.

**What these rules are not:** they are not legal, compliance, tax or investment advice, and they don't replace your employer's policy or what your compliance team says. Where those are stricter, they win. When you are not sure, ask your manager or the compliance team before you act.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A colleague in accounts payable says: "The shared laptop is slow, so I paste the supplier statement, with the suppliers\' bank account numbers, into a free AI app on my phone to tidy it up." Which rule does this break?',
          options: [
            'None: any AI tool is fine for tidying a table',
            'Rule 1 and rule 2: it is not the approved tool, and the bank account numbers are private information',
            'Only rule 3: they should check the output',
            'None, as long as they delete the chat afterwards',
          ],
          answer: 1,
          explain: 'The free app is not the tool the employer approved, and the statement holds the suppliers\' bank details. Deleting the chat later doesn\'t undo what was sent.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'What you type or paste into the AI tool',
            'The answer the AI tool gives back',
            'A warning the AI tool shows before it answers',
            'Your employer\'s AI policy',
          ],
          answer: 0,
          explain: 'A prompt is your side of the conversation: the request, and anything you paste with it. What comes back is the output.',
        },
        {
          q: 'The AI tool drafted two sentences explaining why travel costs went up this month. They read well and sound certain. What do you do before they go in the month-end pack?',
          options: [
            'Use them: they sound certain, so they are probably right',
            'Ask the AI tool whether it is sure, then use them',
            'Add "written by AI" at the end and use them',
            'Tie every figure out to the report it came from, check the reason with the person who owns that budget, fix what is wrong, then decide',
          ],
          answer: 3,
          explain: 'Sounding sure is not the same as being right. Every figure ties out to its source, the reason comes from a person who knows, and you decide. Your name is on the pack.',
        },
        {
          q: 'Your employer\'s rules, or your compliance team\'s guidance, are stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'This course\'s rules',
            'Whichever is easier for the task',
            'The stricter rules of your employer and compliance team',
            'Neither, if month-end close is tonight',
          ],
          answer: 2,
          explain: 'The ground rules are a starting point. Your employer\'s policy and your compliance team\'s guidance are what you follow, and where they are stricter, they win. If you are not sure, ask.',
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
        { text: 'The course teaches people in finance work to use AI so that it makes them faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your employer approved.' },
        { text: 'For realistic practice, paste a real export of your clients\' accounts into your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'Client names, account numbers and balances are private information. The course uses only made-up or public information, and your employer\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools? We hold our clients\' account details, and compliance will ask."* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your employer approved);
- what goes in (made-up or public information, no client details or account numbers);
- that you **check** what the AI gives you;
- that **you** make the final decision, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'our tool', 'company tool', 'company\'s tool', 'firm\'s tool', 'bank\'s tool', 'tool the company', 'tool the firm', 'tool we have', 'allowed tool', 'official tool', 'sanctioned'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'dummy', 'no private', 'nothing private', 'no personal', 'not private', 'no confidential', 'nothing confidential', 'no client', 'no customer', 'no account', 'nothing about clients', 'no real names', 'no names'], label: 'what goes in (made-up or public only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'proofread*', 'read it', 'read every*', 'read what', 'fact-check*', 'fact check*', 'compare*', 'tie out', 'ties out', 'tie it out', 'tie every*', 'reconcil*'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*', 'ai signs off', 'ai approves'], why: 'Say the opposite: the AI drafts and you decide.' },
      ],
      model: 'I will only use the AI tool our employer approved, and only with made-up or public information, never client details, account numbers or anything confidential. I check every figure it writes against the source before I use it, and I make the final decision.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wf0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a list, a table.', tags: ['words'], difficulty: 'easy' },
        { id: 'wf0-prompt', front: 'Prompt', back: 'What you type or paste into the AI tool: your request and anything you add to it.', tags: ['words'], difficulty: 'easy' },
        { id: 'wf0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wf0-tie-out', front: 'Tie out', back: 'Check that a number matches its source, the report or ledger it came from. Every figure in an AI draft gets tied out before it goes anywhere.', tags: ['words'], difficulty: 'easy' },
        { id: 'wf0-rule1', front: 'Ground rule 1', back: 'Use the tool your employer approved, the way they say. Not sure which one? Ask before you use any tool on real work.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wf0-rule2', front: 'Ground rule 2', back: 'Keep private information out unless your employer\'s rules say it may go in: client names, account numbers, balances, salaries. In practice, use made-up information.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wf0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check, and every number ties out. You decide. Your name is on what goes out.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wf0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wf0-compliance', front: 'When you\'re not sure what the rules allow', back: 'Read your employer\'s policy and ask your manager or the compliance team. Don\'t guess.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wf0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your employer\'s AI rules',
      minutes: 15,
      body: `Before you use AI on any real work, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager: *"Which AI tool are we allowed to use for this work, and what may we put into it?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can. Think of clients and customers, accounts, salaries and results that are not public yet.
3. **Ask about writing that goes to clients.** Who must review it before it goes out, and is there wording your compliance team has approved? Write down the answer, or who knows. Don't guess.
4. **Ask about numbers you sign off on.** What does your team expect you to keep to show how you checked a figure? Write it down.
5. **Write down who to ask** when you are not sure: your manager, the compliance team, a person or a team.
6. **If there is no rule yet**, write that down too. Until there is one, use made-up or public information only, and ask your manager before using AI on real work.
7. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 7, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well. To understand the work AI tools help with, Level Up has courses on the subject itself: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for totals, percentages, tables and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services the tools run on. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tool my employer approved, or that there isn\'t one yet',
        'I wrote down what may go into it and what must never go in',
        'I know who reviews writing that goes to clients, and whether compliance has approved wording',
        'I know what my team expects me to keep to show how I checked a number',
        'I know who to ask when I\'m not sure, and I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
