// Start here (free): this course's own setup, not the shared one (that one sets up an
// AWS account and a terminal, which this course doesn't use). How the course works, the
// promise that no live AI runs here, three ground rules for any AI tool at work, one try
// of each practice kind (quiz, check the AI, write it, flashcards), and a first Build it:
// find your workplace's AI rules and write them down. That note feeds the course's
// show-it piece, the one-page use case of Tutorial 6.
//
// Facts read on 2026-12-10 (cited in each step's sources):
// - NIST AI 600-1, "Artificial Intelligence Risk Management Framework: Generative
//   Artificial Intelligence Profile" (July 2024), read through Firecrawl (the PDF host
//   was not reachable directly from this session): Data Privacy is a risk of "leakage
//   and unauthorized use, disclosure, or de-anonymization of ... personally identifiable
//   information or sensitive data"; Human-AI Configuration names "automation bias" and
//   "over-reliance".
// - OWASP Gen AI Security Project, LLM09:2025 Misinformation: overreliance is when
//   "users place excessive trust in LLM-generated content, failing to verify its
//   accuracy"; mitigations include cross-verification and human oversight.
// Re-read them when editing this tutorial.
//
// The organizations and people in examples are made up and labelled as such. No live AI
// model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 6
const GROUND_RULES = `MY AI GROUND RULES AT WORK
(Fill this in from what your employer says. Keep it private: it is for you.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved:
   ______________________________________________

2. Where the rules are written (policy page, intranet, email):
   ______________________________________________

3. What I may put into it:
   ______________________________________________

4. What I must never put into it (for example: customer names, health or salary
   details, passwords, anything marked confidential):
   ______________________________________________

5. Who I ask when I'm not sure (a person or a team):
   ______________________________________________

6. If my employer has no rule yet: I use made-up or public information only,
   and I ask ____________ before I use AI on real work.

7. My own rule: AI drafts, I check, I decide. My name is on what I send.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your team uses an AI tool now, but nobody showed you how to use it well. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your employer\'s AI policy'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool at work, one try of each kind of practice, and a note of your own workplace\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people now have an **AI tool** at work: a chat window where you type a request and get a draft back. Few were shown how to use it well. Managers worry about two things: a wrong answer going out with the team's name on it, and private information going in.

This course is about using AI so neither happens. **AI makes you faster. A person stays in charge.** By the end you can show your manager, with your own work, that you use AI carefully.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Do the task for real, on made-up information | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one. That keeps the practice free, private and the same for everyone.

**About the examples:** the companies, people and figures in the lessons are **made up** for practice. Any likeness to a real organization is a coincidence.

**What you need:**
- A web browser. That is all for the practice steps.
- For the *Build it* steps: **the AI tool your employer approved**, used only on made-up or public information. If you don't have one yet, read the Build it steps now and do them later.
- **No code** and no technical background. Every term is explained the first time it appears.

**The kinds of practice** you will meet: short quizzes, flashcards, *check the AI* (mark the wrong lines in an AI answer), *write it* (write a short message, checked for the key points), work tickets (a problem told one decision at a time) and a few small calculations. You try most of them once in this Start here.

**At the end** you build a one-page **AI use case**: one task in your job, how AI helps with it, how you check the result and what stays with a person. It is something you can hand to your manager.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool at work',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your employer approved, the way they say.**
Your employer may have chosen one AI tool, set it up for the company and written rules for it. A free tool you found yourself may keep what you type, or use it in ways your employer never agreed to. If you are not sure which tool is approved, ask before you use one on real work.

**2. Keep private information out unless the rules say it may go in.**
A **prompt** is what you type or paste into the tool. Anything in a prompt leaves your hands. The risks have a name in the US government's guidance on generative AI (NIST AI 600-1): **data privacy**, the leakage or unauthorized use of personal or sensitive information. In practice: no customer names, health or salary details, passwords or documents marked confidential, unless your employer's rules clearly allow it for that tool. In this course you only ever use **made-up** information.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. Whatever you send, your name is on it. Read it, check the facts that matter, and change what is wrong.

**What these rules are not:** they are not legal advice, and they don't replace your employer's own policy. Where your employer's rules are stricter, theirs win.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A colleague says: "The company tool is slow, so I paste client emails into a free AI app on my phone." Which rule does this break?',
          options: [
            'None: any AI tool is fine for emails',
            'Rule 1 and rule 2: it is not the approved tool, and client emails are private information',
            'Only rule 3: they should check the output',
            'None, as long as they delete the chat afterwards',
          ],
          answer: 1,
          explain: 'The free app is not the tool the employer approved, and client emails hold private information. Deleting the chat later doesn\'t undo what was sent.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'What you type or paste into the AI tool',
            'The answer the AI tool gives back',
            'A warning the AI tool shows before it answers',
            'The company\'s AI policy',
          ],
          answer: 0,
          explain: 'A prompt is your side of the conversation: the request, and anything you paste with it. What comes back is the output.',
        },
        {
          q: 'The AI tool wrote a reply to a customer. It reads well and sounds certain. What do you do before sending it?',
          options: [
            'Send it: it sounds certain, so it is probably right',
            'Ask the AI tool whether it is sure, then send it',
            'Add "written by AI" at the end and send it',
            'Read it, check the facts that matter against their source, fix what is wrong, then decide',
          ],
          answer: 3,
          explain: 'Sounding sure is not the same as being right. You check it against the source, and you decide. Your name is on it.',
        },
        {
          q: 'Your employer\'s rules are stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'This course\'s rules',
            'Whichever is easier for the task',
            'Your employer\'s rules',
            'Neither, if your manager is away',
          ],
          answer: 2,
          explain: 'The ground rules are a starting point. Your employer\'s policy is the one you work under, and where it is stricter, it wins.',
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
        { text: 'The course teaches you to use AI at work so that it makes you faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your employer approved.' },
        { text: 'For realistic practice, paste a real customer list from work into your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'A customer list is private information. The course uses only made-up or public information, and your employer\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools?"* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your employer approved);
- what goes in (made-up or public information, no private or customer data);
- that you **check** what the AI gives you;
- that **you** make the final decision, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'company tool', 'company\'s tool', 'our tool', 'tool the company', 'tool we have', 'employer\'s tool', 'allowed tool', 'official tool'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'no private', 'nothing private', 'no customer', 'no client', 'no personal', 'not private', 'no confidential', 'nothing confidential'], label: 'what goes in (made-up or public only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'proofread*', 'read it', 'read every*', 'read what', 'fact-check*', 'fact check*'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*'], why: 'Say the opposite: the AI drafts and you decide.' },
      ],
      model: 'I will only use the AI tool the company approved, and only with made-up or public information, never customer or personal data. I check everything it writes before I use it, and I make the final decision.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wa0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a list, a table.', tags: ['words'], difficulty: 'easy' },
        { id: 'wa0-prompt', front: 'Prompt', back: 'What you type or paste into the AI tool: your request and anything you add to it.', tags: ['words'], difficulty: 'easy' },
        { id: 'wa0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wa0-rule1', front: 'Ground rule 1', back: 'Use the tool your employer approved, the way they say.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wa0-rule2', front: 'Ground rule 2', back: 'Keep private information out unless your employer\'s rules say it may go in. In practice, use made-up information.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wa0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check. You decide. Your name is on what goes out.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wa0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wa0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your workplace\'s AI rules',
      minutes: 15,
      body: `Before you use AI on any real work, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look on your intranet or in the staff handbook for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager or IT: *"Which AI tool are we allowed to use for work, and what may we put into it?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can.
3. **Write down who to ask** when you are not sure: a person or a team.
4. **If there is no rule yet**, write that down too. Until there is one, use made-up or public information only, and ask your manager before using AI on real work.
5. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 6, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well. To understand the work AI tools help with, Level Up has courses on the subject itself: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for numbers and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services the tools run on. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tool my employer approved, or that there isn\'t one yet',
        'I wrote down what may go into it and what must never go in',
        'I know who to ask when I\'m not sure',
        'I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
