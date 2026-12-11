// Start here (free) of Working with AI: Nonprofit and Development Edition: the edition's own,
// written for staff and volunteers at nonprofits, charities, foundations, community
// organizations and development organizations. Modelled on the core's Start here
// (../../working-with-ai/tutorials/00-start-here.js): how the course works, the promise that no
// live AI runs here, three ground rules for any AI tool at work, one try of each practice kind
// (quiz, check the AI, write it, flashcards), and a first Build it: find your organization's AI
// rules (and any rule a funder you report to has on AI) and write them down. That note feeds the
// course's show-it piece, the one-page use case of Tutorial 7.
//
// Outside facts: only the two the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10; re-read them when editing):
// - NIST AI 600-1 names data privacy (leakage or unauthorized use of personal or sensitive
//   information) and over-reliance as risks of generative AI.
// - OWASP LLM09:2025 Misinformation: overreliance is when users place excessive trust in
//   AI-written content, "failing to verify its accuracy"; mitigations include cross-checking and
//   human oversight.
// Nothing else here is an outside fact: the sector situations are made up and labelled, and the
// habits need no citation.
//
// No live AI model runs on this site: every AI answer in a practice step was written in advance.

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
};

// The course's first download: filled in during this Build it, used again in Tutorial 7
const GROUND_RULES = `MY AI GROUND RULES AT WORK
(Nonprofit and development edition. Fill this in from what your organization
says. Keep it private: it is for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my organization has approved:
   ______________________________________________

2. Where the rules are written (policy, staff or volunteer handbook,
   intranet, an email from my manager or volunteer coordinator):
   ______________________________________________

3. What I may put into it:
   ______________________________________________

4. What I must never put into it (for example: names, case notes or
   situations of the people we serve, donor records, volunteer contact
   details, health details, passwords, anything marked confidential):
   ______________________________________________

5. If I volunteer or work on my own phone or laptop: which tool, if any,
   I may use there for this work:
   ______________________________________________

6. Funders and partners: does any funder I report to, or any partner
   agreement I work under, have its own rule on using AI? Who knows?
   ______________________________________________

7. Who I ask when I'm not sure (a person or a team):
   ______________________________________________

8. If my organization has no rule yet: I use made-up or public
   information only, and I ask ____________ before I use AI on real work.

9. My own rule: AI drafts, I check, I decide. My name, and my
   organization's, is on what I send.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-ground-rules.txt', label: 'my-ai-ground-rules.txt', content: () => GROUND_RULES }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and your ground rules',
  situation: 'Your team, or your volunteers, use an AI tool now, but nobody showed you how to use it well in work for the people you serve. Before the first lesson, set up the rules you will work by. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['the ground rules for AI at work', 'your organization\'s AI policy', 'funders\' and partners\' rules on AI'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, three ground rules for any AI tool in mission-driven work, one try of each kind of practice, and a note of your own organization\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `Many people in nonprofits, charities, foundations and development organizations now have an **AI tool**: a chat window where you type a request and get a draft back. Few were shown how to use it well. Teams are small, funder deadlines are real, and volunteers often work on their own phones. Two worries come up again and again: a wrong number or story going out under your organization's name, and the information of the people you serve going into the wrong place.

This course is about using AI so neither happens. **AI makes you faster. A person stays in charge.**

**About this edition:** it teaches the same core lessons as *Working with AI to Level Up Your Career*, with examples from mission-driven work: food banks, community outreach, grant-makers, field offices, volunteer programs and more. It adds one tutorial of its own, on grants, donor letters and reports.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Do the task for real, on made-up information | In the AI tool your organization approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the organizations, people, programs and figures in the lessons are **made up** for practice. Any likeness to a real organization is a coincidence.

**What you need:**
- A web browser. That is all for the practice steps.
- For the *Build it* steps: **the AI tool your organization approved**, used only on made-up or public information. If you don't have one yet, read the Build it steps now and do them later.
- **No code.** Every term is explained the first time it appears.

**The kinds of practice:** quizzes, flashcards, *check the AI* (mark the wrong lines in an AI answer), *write it* (a short message, checked for the key points), work tickets (a problem told one decision at a time) and small calculations. You try most of them here.

**At the end** you build a one-page **AI use case**: one task in your work, how AI helps with it, how you check the result and what stays with a person. It is something you can hand to your manager or your board.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'ground-rules',
      kind: 'read',
      title: 'Three ground rules for any AI tool in mission-driven work',
      minutes: 5,
      body: `Before the lessons, three rules. They hold for every AI tool, whoever makes it, and they come back in every tutorial.

**1. Use the tool your organization approved, the way they say.**
Your organization may have chosen one AI tool, set it up and written rules for it. A free tool you found yourself, or an app on your own phone, may keep what you type, or use it in ways your organization never agreed to. If you are a volunteer, or not sure which tool is approved, ask your manager or volunteer coordinator before you use one on real work.

**2. Keep private information out unless the rules say it may go in.**
A **prompt** is what you type or paste into the tool. Anything in a prompt leaves your hands. The risks have a name in the US government's guidance on generative AI (NIST AI 600-1): **data privacy**, the leakage or unauthorized use of personal or sensitive information. In mission-driven work that information often belongs to people who trusted you with it: the people you serve, your donors, your volunteers. In practice: no names, case notes, addresses, health details, donor records, passwords or documents marked confidential, unless your organization's rules clearly allow it for that tool. In this course you only ever use **made-up** information.

**3. AI drafts. You check. You decide.**
An AI tool's **output** (what it gives back) can be wrong and still sound sure of itself. The same NIST guidance warns about **over-reliance**: trusting the output more than it deserves. OWASP, a nonprofit that writes security guidance, calls it trusting AI-written content "failing to verify its accuracy", and its advice is to cross-check and keep a person overseeing the work. Funders, donors, partners and the people you serve read what you send. Read it, check every number and claim against your own records, and change what is wrong.

**What these rules are not:** they are not legal advice, and they don't replace your organization's policy, your funders' guidelines or your partner agreements. Where those are stricter, they win. When you are not sure what a funder allows, ask the person who manages that grant, or the funder's program officer.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'rules-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the ground rules',
      minutes: 4,
      questions: [
        {
          q: 'A volunteer says: "The office laptop is busy, so I paste the pantry\'s sign-in sheet, with families\' names and phone numbers, into a free AI app on my phone to tidy it up." Which rule does this break?',
          options: [
            'None: any AI tool is fine for a spreadsheet',
            'Rule 1 and rule 2: it is not the approved tool, and the families\' names and phone numbers are private information',
            'Only rule 3: they should check the output',
            'None, as long as they delete the chat afterwards',
          ],
          answer: 1,
          explain: 'The free app is not the tool the organization approved, and the sheet holds private information about the people the pantry serves. Deleting the chat later doesn\'t undo what was sent.',
        },
        {
          q: 'What is a **prompt**?',
          options: [
            'What you type or paste into the AI tool',
            'The answer the AI tool gives back',
            'A warning the AI tool shows before it answers',
            'Your organization\'s AI policy',
          ],
          answer: 0,
          explain: 'A prompt is your side of the conversation: the request, and anything you paste with it. What comes back is the output.',
        },
        {
          q: 'The AI tool drafted a paragraph for a funder report. It reads well and sounds certain. What do you do before it goes in the report?',
          options: [
            'Use it: it sounds certain, so it is probably right',
            'Ask the AI tool whether it is sure, then use it',
            'Add "written by AI" at the end and use it',
            'Read it, check every number and claim against your own records, fix what is wrong, then decide',
          ],
          answer: 3,
          explain: 'Sounding sure is not the same as being right. A funder report is checked against your records, and you decide. Your name, and your organization\'s, is on it.',
        },
        {
          q: 'Your organization\'s rules, or a funder\'s guidelines, are stricter than this course\'s ground rules. Which do you follow?',
          options: [
            'This course\'s rules',
            'Whichever is easier for the task',
            'The stricter rules of your organization or funder',
            'Neither, if the report is due tomorrow',
          ],
          answer: 2,
          explain: 'The ground rules are a starting point. Your organization\'s policy and the agreements you work under are what you follow, and where they are stricter, they win. If you are not sure what a funder allows, ask.',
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
        { text: 'The course teaches staff and volunteers in mission-driven work to use AI so that it makes them faster and a person stays in charge.' },
        { text: 'The AI answers in the practice steps come from a live AI model, so they change every time you open the page.', wrong: true, reason: 0, explain: 'The page says the opposite: every practice answer was written in advance, and no live AI runs on the site. That is why they are the same for everyone.' },
        { text: 'In the Build it steps you use the AI tool your organization approved.' },
        { text: 'For realistic practice, paste a real list of the families your program serves into your AI tool in the Build it steps.', wrong: true, reason: 1, explain: 'A list of the people you serve is private information, and those families trusted you with it. The course uses only made-up or public information, and your organization\'s rules decide what may go into any tool.' },
        { text: 'At the end you build a one-page AI use case you can show your manager or your board.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'tell-your-manager',
      kind: 'rewrite',
      title: 'Try "write it": tell your manager how you will use AI',
      minutes: 6,
      body: 'Your manager (or your volunteer coordinator) has heard you are taking a course on AI and asks, a little worried: *"So what will you be putting into these AI tools? We hold a lot of information about the people we serve."* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say:
- which tool you will use (the one your organization approved);
- what goes in (made-up or public information, nothing about the people you serve, donors or volunteers);
- that you **check** what the AI gives you;
- that **you** make the final decision, not the AI.`,
      minWords: 20,
      mustUse: [
        { any: ['approved', 'our tool', 'organization\'s tool', 'organisation\'s tool', 'tool the organization', 'tool the organisation', 'tool we have', 'allowed tool', 'official tool', 'charity\'s tool', 'nonprofit\'s tool', 'company tool'], label: 'which tool (the approved one)' },
        { any: ['made-up', 'made up', 'fake', 'fictional', 'invented', 'public', 'sample', 'no private', 'nothing private', 'no personal', 'not private', 'no confidential', 'nothing confidential', 'no client', 'no beneficiary', 'no participant', 'no donor', 'no family', 'no families', 'nothing about the people', 'no real names', 'no names'], label: 'what goes in (made-up or public only)' },
        { any: ['check*', 'review*', 'verify*', 'verified', 'proofread*', 'read it', 'read every*', 'read what', 'fact-check*', 'fact check*', 'compare*'], label: 'that you check it' },
        { any: ['i decide', 'i\'ll decide', 'i will decide', 'my decision', 'final decision', 'final call', 'decide*', 'my call', 'i make the', 'in charge', 'i approve', 'i sign off', 'my name', 'responsible', 'up to me'], label: 'that you make the final decision' },
      ],
      avoid: [
        { any: ['ai decides', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*'], why: 'Say the opposite: the AI drafts and you decide.' },
      ],
      model: 'I will only use the AI tool our organization approved, and only with made-up or public information, never anything about the people we serve, our donors or our volunteers. I check everything it writes against our records before I use it, and I make the final decision.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'wn0-tool', front: 'AI tool', back: 'A program you give a request to, in a chat window or inside another app, that writes a draft back: text, a summary, a list, a table.', tags: ['words'], difficulty: 'easy' },
        { id: 'wn0-prompt', front: 'Prompt', back: 'What you type or paste into the AI tool: your request and anything you add to it.', tags: ['words'], difficulty: 'easy' },
        { id: 'wn0-output', front: 'Output', back: 'What the AI tool gives back. A draft for you to check, not a finished answer.', tags: ['words'], difficulty: 'easy' },
        { id: 'wn0-rule1', front: 'Ground rule 1', back: 'Use the tool your organization approved, the way they say. Volunteers: ask before using any tool, on any device.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wn0-rule2', front: 'Ground rule 2', back: 'Keep private information out unless your organization\'s rules say it may go in: the people you serve, donors and volunteers trusted you with it. In practice, use made-up information.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wn0-rule3', front: 'Ground rule 3', back: 'AI drafts. You check against your records. You decide. Your name, and your organization\'s, is on what goes out.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wn0-over', front: 'Over-reliance', back: 'Trusting an AI tool\'s output more than it deserves, and not checking it.', hint: 'A risk named in NIST\'s guidance on generative AI', tags: ['risks'], difficulty: 'medium' },
        { id: 'wn0-funder', front: 'When you\'re not sure what a funder allows', back: 'Read the funder\'s guidelines and ask the person who manages the grant, or the funder\'s program officer. Don\'t guess.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wn0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: write down your organization\'s AI rules',
      minutes: 15,
      body: `Before you use AI on any real work, find out the rules you work under. Download the note below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff or volunteer handbook, or on your intranet, for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager or volunteer coordinator: *"Which AI tool are we allowed to use for this work, and what may we put into it?"*
2. **Write down what may go in, and what must never go in.** Use your organization's own words where you can. Think of the people you serve, your donors and your volunteers.
3. **If you use your own phone or laptop** for this work, write down which tool, if any, you may use there.
4. **Ask about funders and partners.** Ask the person who manages a grant whether the funder, or a partner agreement you work under, says anything about using AI. Write down the answer, or who knows. Don't guess.
5. **Write down who to ask** when you are not sure: a person or a team.
6. **If there is no rule yet**, write that down too. Until there is one, use made-up or public information only, and ask your manager before using AI on real work.
7. **Write your own rule** at the bottom: AI drafts, I check, I decide.

You will use this note again in Tutorial 7, when you write your AI use case.

**Learn what the AI does underneath.** This course teaches you to *use* AI well. To understand the work AI tools help with, Level Up has courses on the subject itself: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for indicators, tables and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services the tools run on. Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tool my organization approved, or that there isn\'t one yet',
        'I wrote down what may go into it and what must never go in',
        'I know whether I may use a tool on my own device for this work',
        'I asked whether a funder or partner agreement I work under says anything about AI',
        'I know who to ask when I\'m not sure, and I wrote my own rule: AI drafts, I check, I decide',
      ],
    },
  ],
};

export default startHere;
