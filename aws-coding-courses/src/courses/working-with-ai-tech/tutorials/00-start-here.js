// Start here (free) of Working with AI: Tech Edition: the edition's own, written for people at
// software and tech companies, and on IT teams anywhere, who work near code but don't write
// production code: product managers, project and program managers, customer support and customer
// success, technical writers, QA testers, IT help desk and service desk staff, solutions and sales
// engineers, and scrum masters. Modelled on the core's Start here
// (../../working-with-ai/tutorials/00-start-here.js): how the course works, the promise that no
// live AI runs here, three ground rules for any AI tool at work, one try of each practice kind
// (quiz, check the AI, write it, flashcards), and a first Build it: find your employer's AI rules
// (and what the security team says about keys, logs and customer data, and about running code)
// and write them down. That note feeds the course's show-it piece, the one-page use case of
// Tutorial 7.
//
// Outside facts: only the two the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10; re-read them when editing):
// - NIST AI 600-1 names data privacy (leakage or unauthorized use of personal or sensitive
//   information) and over-reliance as risks of generative AI.
// - OWASP LLM09:2025 Misinformation: overreliance is when users place excessive trust in
//   AI-written content, "failing to verify its accuracy"; mitigations include cross-checking and
//   human oversight.
// Nothing else here is an outside fact: the tech-team situations are made up, and the habits need
// no citation. Nothing here is legal or security-certification advice: the lesson points to the
// employer's policy, the security team, the engineers who own a system and the manager. No
// ticketing, chat or code-hosting brand is named.
//
// No live AI model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 7
const GROUND_RULES = `MY AI GROUND RULES AT WORK
(Tech edition. Fill this in from what your employer and your security
team say. Keep it private: it is for you, and it never goes into an AI
tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved, including any
   built into the tools my team already uses:
   ______________________________________________

2. Where the rules are written (AI policy, security guidance,
   intranet, an email from my manager):
   ______________________________________________

3. What I may put into it:
   ______________________________________________

4. What I must never put into it (for example: API keys, passwords,
   tokens, customer names and data in tickets, logs or screenshots,
   code or plans that are not public, anything marked confidential):
   ______________________________________________

5. How I mask a log, ticket or screenshot before I share it:
   ______________________________________________

6. Code, SQL queries, formulas or scripts an AI tool writes: where may
   I run them (never production on my own), and which engineer reviews
   them?
   ______________________________________________

7. Writing that goes to customers (support replies, release notes,
   status updates): who must review it, and who owns the status page?
   ______________________________________________

8. Who I ask when I'm not sure (my manager, the security team, the
   engineer who owns the system):
   ______________________________________________

9. If my employer has no rule yet: I use made-up or public information
   only, and I ask ____________ before I use AI on real work.

10. My own rule: AI drafts, I check, I decide. My name is on what I
    send, and nothing an AI wrote runs on a live system without a
    person who owns it saying yes.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your team has an AI tool now, but nobody showed you how to use it on the work you do every day: tickets, specs, release notes, support replies, and the code, queries and formulas it writes for you. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your employer\'s AI policy', 'what your security team says about AI'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool on a tech team, one try of each kind of practice, and a note of your own employer\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people at software companies and on IT teams now have an **AI tool**: a chat window, or a button inside the tools they already use, where you type a request and get a draft back. Many work near code without writing it for a living: product and project managers, customer support and customer success, technical writers, QA testers (the people who check software works before it ships), **service desk** staff (the people who answer the company's IT questions), solutions and sales engineers, and **scrum masters** (who keep a team's way of working on track). Few of them were shown how to use the tool well.

The same worries come up again and again: keys and customer data pasted into a tool with a **ticket** (a request or problem report tracked until it's done) or a **log** (the record a system writes of what it did); AI summaries and specs that get facts or dates wrong; code and queries run without anyone reading them; support replies that promise a fix.

This course is about using AI so none of that happens. **AI makes you faster. A person stays in charge.**

**About this edition:** it teaches the same core lessons as *Working with AI to Level Up Your Career*, with examples from software companies and IT teams, and adds one tutorial of its own, on AI with tickets, specs and code you don't write.

Every tutorial follows the same three moves: **Do it** (read a short idea, then practice it, here in the browser), **Check it** (an AI answer with mistakes in it: you find them and say why they're wrong, here too) and **Show it** (do the task for real, on made-up information, in the AI tool your employer approved).

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the companies, people, products, tickets and figures in the lessons are **made up** for practice. Any likeness to a real company or product is a coincidence.

**What you need:** a web browser for the practice steps; for the *Build it* steps, **the AI tool your employer approved**, used only on made-up or public information (no tool yet? read them now, do them later). **No coding experience**: every term is explained when it first appears.

**At the end** you build a one-page **AI use case**: one task in your work, how AI helps with it, how you check the result and what stays with a person. It is something you can hand to your manager.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool on a tech team',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your employer approved, the way they say.**
Tech companies often have AI built into many tools, and new ones appear every week. Your employer decides which ones may see company and customer information, usually with the security team. A free tool you found yourself, a browser add-on or a plugin you installed may keep what you type, or use it in ways your employer never agreed to. If you are not sure which tool is approved, ask your manager before you use one on real work.

**2. Keep secrets and private information out unless the rules say it may go in.**
A **prompt** is what you type or paste into the tool. Anything in a prompt leaves your hands. The risks have a name in the US government's guidance on generative AI (NIST AI 600-1): **data privacy**, the leakage or unauthorized use of personal or sensitive information. On a tech team that means customer names and data, but also **secrets**: passwords, **tokens** and **API keys** (long codes that let one program use another as if it were you). They hide in tickets, logs and screenshots. **Mask** them first: replace each one with a placeholder such as \`[KEY REMOVED]\`, or leave the part out. None of it goes in unless your employer's rules clearly allow it for that tool, and secrets never do. In this course you only ever use **made-up** information.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. On a tech team that check has a plain shape: every fact matches its **source** (the ticket's timeline, the logs, the list of changes that really shipped), and nothing an AI wrote runs on **production** (the live system customers use) unless the people who own it say yes.

**What these rules are not:** they are not legal or security advice, and they don't replace your employer's policy or what your security team says. Where those are stricter, they win. When you are not sure, ask your manager or the security team before you act.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A colleague on the support team says: "The approved tool was down, so I pasted the customer\'s error log into a free AI site to explain it. The log had their account email and our API key in it, but I deleted the chat afterwards." Which rule does this break?',
          options: [
            'None: deleting the chat undoes it',
            'Only rule 3: they should check the explanation',
            'None, because the log was about a real problem',
            'Rule 1 and rule 2: it is not the approved tool, and the log held a customer\'s details and a secret key',
          ],
          answer: 3,
          explain: 'The free site is not the approved tool, and the log held private customer data and a secret. Deleting the chat later doesn\'t undo what was sent. Tell the security team: a key that left your hands may need to be replaced.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'The answer the AI tool gives back',
            'A warning the AI tool shows before it answers',
            'What you type or paste into the AI tool',
            'Your employer\'s AI policy',
          ],
          answer: 2,
          explain: 'A prompt is your side of the conversation: the request, and anything you paste with it, logs and screenshots included. What comes back is the output.',
        },
        {
          q: 'The AI tool wrote a short SQL query (a request that reads or changes data in a database) to fix a customer\'s settings. It looks right to you. What do you do?',
          options: [
            'Run it on the live database: it looks right',
            'Ask an engineer who owns that database to review it, and let them decide where and whether it runs',
            'Ask the AI tool whether it is sure, then run it',
            'Run it twice to be sure it worked',
          ],
          answer: 1,
          explain: 'A query that changes data can change many customers at once. Looking right is not the same as being right. The engineer who owns the system reviews it and decides; nothing an AI wrote runs on production on your own say-so.',
        },
        {
          q: 'Your employer\'s AI policy, or your security team\'s guidance, is stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'The stricter rules of your employer and security team',
            'This course\'s rules',
            'Whichever is easier for the task',
            'Neither, if the release is tonight',
          ],
          answer: 0,
          explain: 'The ground rules are a starting point. Your employer\'s policy and your security team\'s guidance are what you follow, and where they are stricter, they win. If you are not sure, ask.',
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
        { text: 'The course teaches people on tech teams to use AI so that it makes them faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your employer approved.' },
        { text: 'For realistic practice, paste a real ticket thread from your queue, logs included, into your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'Real tickets and logs hold customer data and sometimes keys or passwords. The course uses only made-up or public information, and your employer\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools? Our tickets are full of customer data, and the security team will ask."* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your employer approved);
- what goes in (made-up or public information, no customer data, keys or passwords);
- that you **check** what the AI gives you;
- that **you** make the final decision, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'our tool', 'company tool', 'company\'s tool', 'tool the company', 'tool we have', 'allowed tool', 'official tool', 'sanctioned'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'dummy', 'mask*', 'redact*', 'no private', 'nothing private', 'no personal', 'not private', 'no confidential', 'nothing confidential', 'no customer', 'no keys', 'no secrets', 'no passwords', 'nothing about customers', 'no real names', 'no names'], label: 'what goes in (made-up or public only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'proofread*', 'read it', 'read every*', 'read what', 'fact-check*', 'fact check*', 'compare*', 'test*'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*', 'ai signs off', 'ai approves', 'ai runs it', 'let the ai run'], why: 'Say the opposite: the AI drafts and you decide.' },
      ],
      model: 'I will only use the AI tool our employer approved, and only with made-up or public information, never customer data, keys, passwords or real logs. I check every fact against the ticket and the source before I use it, an engineer reviews any code it writes, and I make the final decision.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wte0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a list, a table, code.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-prompt', front: 'Prompt', back: 'What you type or paste into the AI tool: your request and anything you add to it, logs and screenshots included.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-key', front: 'API key (or token)', back: 'A long code that lets one program use another as if it were you. A secret: it never goes into an AI tool, a ticket comment or a screenshot.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-mask', front: 'Mask', back: 'Replace a secret or a customer\'s details with a placeholder, such as [KEY REMOVED], before you share a log, ticket or screenshot.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-production', front: 'Production', back: 'The live system customers use. Nothing an AI wrote runs there unless the people who own it say yes.', tags: ['words'], difficulty: 'easy' },
        { id: 'wte0-rule1', front: 'Ground rule 1', back: 'Use the tool your employer approved, the way they say. Not sure which one? Ask before you use any tool on real work.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wte0-rule2', front: 'Ground rule 2', back: 'Keep secrets and private information out: keys, passwords, tokens, customer data in tickets and logs. Mask it first. In practice, use made-up information.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wte0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check every fact against its source. You decide. Nothing it writes runs on production on your own say-so.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wte0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wte0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your employer\'s AI rules',
      minutes: 15,
      body: `Before you use AI on any real work, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. Check whether the AI features built into the tools your team already uses are approved too. If you can't find out, ask your manager: *"Which AI tools are we allowed to use for this work, and what may we put into them?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can. Think of keys, passwords, tokens, customer data, logs and screenshots.
3. **Ask how to mask.** How does your team hide secrets and customer details in a log, ticket or screenshot before sharing it? Write it down.
4. **Ask about code an AI writes.** Where may you try a query, formula or script, and which engineer reviews it? Write down the answer, or who knows. Don't guess. Production is never the place to try.
5. **Ask who reviews** support replies, release notes and status updates before customers see them, and who owns the status page.
6. **If there is no rule yet**, write that down too. Until there is one, use made-up or public information only, and ask your manager before using AI on real work.
7. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 7, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well. To read the code and queries AI hands you with more confidence, Level Up has courses on the subject itself: [Python for AWS](https://python.aws-study-flashcards-app.com) and [JavaScript for AWS](https://js.aws-study-flashcards-app.com) for code, and [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for queries, totals and reports. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my employer approved, or that there isn\'t one yet',
        'I wrote down what may go into them and what must never go in, secrets included',
        'I know how my team masks logs, tickets and screenshots',
        'I know where code an AI writes may be tried, and which engineer reviews it',
        'I know who reviews writing that customers see, and I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
