// Start here (free) of Working with AI: Corporate Edition: the edition's own, written for office
// staff at mid-size and large companies who are not engineers: operations, HR and people teams,
// marketing and communications, sales operations, procurement, project and program management,
// customer support, executive assistants, and legal and compliance support staff (not lawyers).
// Modelled on the core's Start here (../../working-with-ai/tutorials/00-start-here.js): how the
// course works, the promise that no live AI runs here, three ground rules for any AI tool at work,
// one try of each practice kind (quiz, check the AI, write it, flashcards), and a first Build it:
// find your employer's AI rules (and what HR and legal say about recording meetings and about AI in
// decisions about people) and write them down. That note feeds the course's show-it piece, the
// one-page use case of Tutorial 7.
//
// Outside facts: only the two the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10; re-read them when editing):
// - NIST AI 600-1 names data privacy (leakage or unauthorized use of personal or sensitive
//   information) and over-reliance as risks of generative AI.
// - OWASP LLM09:2025 Misinformation: overreliance is when users place excessive trust in
//   AI-written content, "failing to verify its accuracy"; mitigations include cross-checking and
//   human oversight.
// Nothing else here is an outside fact: the company situations are made up, and the habits need
// no citation. Nothing here is legal, employment-law, HR-compliance or financial advice: the
// lesson points to the employer's policy, the HR and legal teams and the manager.
//
// No live AI model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 7
const GROUND_RULES = `MY AI GROUND RULES AT WORK
(Corporate edition. Fill this in from what your employer says. Keep it
private: it is for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved:
   ______________________________________________

2. Where the rules are written (AI policy, acceptable use policy,
   intranet, an email from my manager):
   ______________________________________________

3. What I may put into it:
   ______________________________________________

4. What I must never put into it (for example: customer data, employee
   records, salaries, deal terms, plans that are not announced yet,
   passwords, anything marked confidential):
   ______________________________________________

5. Meetings: may an AI tool record or transcribe them, and what must I
   do first (ask everyone, say so at the start)?
   ______________________________________________

6. Decisions about people (hiring, reviews, promotions, schedules):
   what may AI help with, and who sets the rules (HR, legal)?
   ______________________________________________

7. Reports and summaries that go up the chain or to a wide audience:
   who reviews them before they go?
   ______________________________________________

8. Who I ask when I'm not sure (my manager, HR, legal, IT, a person
   or a team):
   ______________________________________________

9. If my employer has no rule yet: I use made-up or public information
   only, and I ask ____________ before I use AI on real work.

10. My own rule: AI drafts, I check, I decide. My name is on what I
    send, and people decide about people.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your company has an AI tool now, but nobody showed you how to use it on the work you do every day: meeting notes, status reports, emails, summaries for leaders, and sometimes work that touches decisions about people. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your employer\'s AI policy', 'what HR and legal say about AI'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool in a company office, one try of each kind of practice, and a note of your own employer\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people in mid-size and large companies now have an **AI tool**: a chat window where you type a request and get a draft back. That includes operations, HR and people teams, marketing and communications, **sales operations** (who keep sales data and forecasts in order), **procurement** (who buy from suppliers), project managers, customer support, executive assistants, and the staff who support the legal and compliance teams. Few were shown how to use it well, and the same worries come up: confidential information in the wrong tool, endless meetings and email, reports that go **up the chain** (to your manager and theirs) under your name, and fairness when AI touches decisions about people.

This course is about using AI so those worries stay small. **AI makes you faster. A person stays in charge.**

**About this edition:** it teaches the same core lessons as *Working with AI to Level Up Your Career*, with examples from company work: a manufacturer's operations team, a retailer's HR team, a logistics firm's procurement office, a services firm's marketing team and an insurer's executive assistants. It adds one tutorial of its own, on AI for meetings, reports and decisions about people.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Do the task for real, on made-up information | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the companies, people and figures in the lessons are **made up** for practice.

**What you need:**
- A web browser for the practice steps.
- For the *Build it* steps: **the AI tool your employer approved**, used only on made-up or public information. If you don't have one yet, read the Build it steps now and do them later.
- **No code.** Every term is explained the first time it appears.

**The kinds of practice:** quizzes, flashcards, *check the AI* (mark the wrong lines in an AI answer), *write it* (a short message, checked for the key points), work tickets (a problem told one decision at a time) and small calculations.

**At the end** you build a one-page **AI use case**: one task in your work, how AI helps with it, how you check the result and what stays with a person. It is something you can hand to your manager.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool at a company',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your employer approved, the way they say.**
Large companies usually choose one AI tool, set it up for their staff and write rules for it, often with the IT, security, HR and legal teams. A free tool you found yourself, a browser add-on, or an app on your own phone may keep what you type, or use it in ways your employer never agreed to. If you are not sure which tool is approved, ask your manager before you use one on real work.

**2. Keep confidential information out unless the rules say it may go in.**
A **prompt** is what you type or paste into the tool. Anything in a prompt leaves your hands. The risks have a name in the US government's guidance on generative AI (NIST AI 600-1): **data privacy**, the leakage or unauthorized use of personal or sensitive information. In a company that means customer data, employee records and salaries, but also **confidential company information**: deal terms, plans that are not announced yet, numbers that are not public. In practice: none of it goes in, nor passwords or documents marked confidential, unless your employer's rules clearly allow it for that tool, and then only what the task needs. In this course you only ever use **made-up** information.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. At a company that check has a plain shape: every fact and figure matches its **source**, the meeting, the tracker or the report it came from, before your name goes on it. And when the work touches a decision about a person, such as hiring or a performance review, a person decides and can explain why.

**What these rules are not:** they are not legal, HR or compliance advice, and they don't replace your employer's policy or what your HR and legal teams say. Where those are stricter, they win. When you are not sure, ask your manager before you act.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A colleague in sales operations says: "The approved tool is slow today, so I pasted next quarter\'s pricing plan, which isn\'t announced yet, into a free AI app on my phone to turn it into slides." Which rule does this break?',
          options: [
            'Rule 1 and rule 2: it is not the approved tool, and an unannounced pricing plan is confidential company information',
            'None: any AI tool is fine for making slides',
            'Only rule 3: they should check the slides',
            'None, as long as they delete the chat afterwards',
          ],
          answer: 0,
          explain: 'The free app is not the tool the employer approved, and an unannounced plan is confidential. Deleting the chat later doesn\'t undo what was sent.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'The answer the AI tool gives back',
            'What you type or paste into the AI tool',
            'A warning the AI tool shows before it answers',
            'Your employer\'s AI policy',
          ],
          answer: 1,
          explain: 'A prompt is your side of the conversation: the request, and anything you paste with it. What comes back is the output.',
        },
        {
          q: 'The AI tool drafted this week\'s project status report for your director. It reads well and says the project is "on track". What do you do before it goes up the chain?',
          options: [
            'Send it: it sounds confident, so it is probably right',
            'Ask the AI tool whether it is sure, then send it',
            'Check every date, figure and claim against the project tracker and your own notes, fix what is wrong, then decide what to send',
            'Add "written by AI" at the end and send it',
          ],
          answer: 2,
          explain: 'Sounding sure is not the same as being right. Every fact ties back to the tracker or the meeting, and you decide. Your name is on the report.',
        },
        {
          q: 'Your employer\'s AI policy, or what your HR and legal teams say, is stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'This course\'s rules',
            'Whichever is easier for the task',
            'Neither, if the deadline is today',
            'The stricter rules of your employer',
          ],
          answer: 3,
          explain: 'The ground rules are a starting point. Your employer\'s policy, and what HR and legal say, are what you follow, and where they are stricter, they win. If you are not sure, ask.',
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
        { text: 'The course teaches office staff at companies to use AI so that it makes them faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your employer approved.' },
        { text: 'For realistic practice, paste your team\'s real performance reviews into your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'Performance reviews are private information about real people. The course uses only made-up or public information, and your employer\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools? We hold customer data and employee records, and legal will ask."* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your employer approved);
- what goes in (made-up or public information, no customer data or employee records);
- that you **check** what the AI gives you;
- that **you** make the final decision, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'our tool', 'company tool', 'company\'s tool', 'tool the company', 'tool we have', 'allowed tool', 'official tool', 'sanctioned'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'dummy', 'no private', 'nothing private', 'no personal', 'not private', 'no confidential', 'nothing confidential', 'no customer', 'no employee', 'no staff', 'nothing about customers', 'no real names', 'no names'], label: 'what goes in (made-up or public only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'proofread*', 'read it', 'read every*', 'read what', 'fact-check*', 'fact check*', 'compare*', 'tie*'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*', 'ai signs off', 'ai approves'], why: 'Say the opposite: the AI drafts and you decide.' },
      ],
      model: 'I will only use the AI tool our employer approved, and only with made-up or public information, never customer data, employee records or anything confidential. I check every fact and figure it writes against the source before I use it, and I make the final decision.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wco0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a list, a table.', tags: ['words'], difficulty: 'easy' },
        { id: 'wco0-prompt', front: 'Prompt', back: 'What you type or paste into the AI tool: your request and anything you add to it.', tags: ['words'], difficulty: 'easy' },
        { id: 'wco0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wco0-confidential', front: 'Confidential company information', back: 'Information the company keeps to itself: deal terms, plans not announced yet, numbers that are not public, customer data, employee records, salaries. It goes only into the approved tool, if the rules allow it, and only what the task needs.', tags: ['words'], difficulty: 'easy' },
        { id: 'wco0-rule1', front: 'Ground rule 1', back: 'Use the tool your employer approved, the way they say. Not sure which one? Ask before you use any tool on real work.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wco0-rule2', front: 'Ground rule 2', back: 'Keep confidential information out unless your employer\'s rules say it may go in, and then only what the task needs. In practice, use made-up information.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wco0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check every fact against its source. You decide. Your name is on what goes up the chain.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wco0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wco0-people', front: 'When AI touches a decision about a person', back: 'Hiring, reviews, promotions: AI may help draft or organize, a person decides and can explain why, and your HR and legal teams set the rules.', tags: ['rules'], difficulty: 'medium' },
        { id: 'wco0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your employer\'s AI rules',
      minutes: 15,
      body: `Before you use AI on any real work, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager: *"Which AI tool are we allowed to use for this work, and what may we put into it?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can. Think of customers, employees, salaries, deals and plans that are not announced yet.
3. **Ask about meetings.** May an AI tool record or transcribe a meeting, and what must you do first? Write down the answer, or who knows. Don't guess.
4. **Ask about decisions about people.** What may AI help with in hiring, reviews or other decisions about staff, and who sets the rules? Usually it is your HR and legal teams. Write down who to ask.
5. **Ask who reviews** reports and summaries that go up the chain or to a wide audience.
6. **If there is no rule yet**, write that down too. Until there is one, use made-up or public information only, and ask your manager before using AI on real work.
7. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 7, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well. To understand the work AI tools help with, Level Up has courses on the subject itself: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for totals, percentages, trackers and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services the tools run on. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tool my employer approved, or that there isn\'t one yet',
        'I wrote down what may go into it and what must never go in',
        'I know the rules for recording or transcribing meetings',
        'I know who sets the rules when AI touches decisions about people',
        'I know who reviews reports that go up the chain, and I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
