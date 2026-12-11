// Start here (free): this course's own setup, not the shared one (that one sets up an
// AWS account and a terminal, which this course doesn't use). How the course works, the
// promise that no live AI runs here and that nothing in it attacks anything, four habits
// that keep AI use at work safe, one try of each practice kind (quiz, check the AI, a
// small calculation, a work ticket, write it, flashcards), and a first Build it: find
// your employer's AI rules and the person you report AI problems to, in a downloadable
// checklist. That checklist feeds the course's show-it piece, the one-page team AI rules
// sheet of Tutorial 5.
//
// Facts read on 2026-12-10 through Firecrawl (cited in each step's sources):
// - OWASP Gen AI Security Project, the Top 10 for LLM Applications 2025 list page: ten
//   risks, LLM01:2025 Prompt Injection to LLM10:2025 Unbounded Consumption.
// - LLM01:2025 Prompt Injection: prompt injection happens when inputs "alter the LLM's
//   behavior or output in unintended ways"; injected content does not need to be
//   visible to people "as long as the content is parsed by the model"; indirect
//   injection comes from "external sources, such as websites or files"; "it is unclear
//   if there are fool-proof methods of prevention"; mitigations include least privilege
//   and "human-in-the-loop controls for privileged operations".
// - LLM02:2025 Sensitive Information Disclosure: sensitive information includes personal
//   identifiable information, financial details, health records, confidential business
//   data, security credentials and legal documents; users "need to understand the risks
//   of unintentionally providing sensitive data, which may later be disclosed in the
//   model's output"; mitigations include educating users on "avoiding the input of
//   sensitive information".
// - LLM06:2025 Excessive Agency: root causes are excessive functionality, excessive
//   permissions and excessive autonomy; mitigations include minimizing extensions and
//   their permissions and requiring "a human to approve high-impact actions".
// Re-read them when editing this tutorial.
//
// No live AI model runs on this site: every AI answer in a practice step was written in
// advance. Nothing in the course asks the learner to test, probe or attack any system.

const READ = '2026-12-10';
const SRC = {
  top10: { title: 'OWASP Gen AI Security Project: Top 10 for LLM Applications 2025', url: 'https://genai.owasp.org/llm-top-10/', checked: READ },
  injection: { title: 'OWASP Gen AI Security Project: LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', checked: READ },
  disclosure: { title: 'OWASP Gen AI Security Project: LLM02:2025 Sensitive Information Disclosure', url: 'https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/', checked: READ },
  agency: { title: 'OWASP Gen AI Security Project: LLM06:2025 Excessive Agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', checked: READ },
};

const MADE_UP = '*The team, messages and figures in this example are made up for practice.*';

// The practice calculation: a made-up team's week of AI-assisted drafts, and the rule
// "anything that leaves the team gets a person's review; any figure in it is checked
// against its source".
const WEEK = { drafts: 14, stayedInside: 8, toCustomers: 4, toSupplier: 2, outsideWithFigures: 3, reviewMinutes: 4 };
export const FACTS = {
  ...WEEK,
  leftTheTeam: WEEK.toCustomers + WEEK.toSupplier,
  reviewMinutesTotal: (WEEK.toCustomers + WEEK.toSupplier) * WEEK.reviewMinutes,
};

// The course's first download: filled in during this Build it, used again in Tutorial 5
const CHECKLIST = `MY AI SECURITY CHECKLIST
(Fill this in from what your employer says. Keep it private: it is for you,
and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved for work:
   ______________________________________________

2. Where the rules are written (policy page, intranet, handbook, email):
   ______________________________________________

3. What may go into the approved tool:
   ______________________________________________

4. What must never go into any AI tool (for example: personal details,
   health or money details, passwords, anything marked confidential):
   ______________________________________________

5. Who I tell, and how, when something goes wrong with an AI tool
   (private information pasted in the wrong place, a wrong answer that went
   out, a tool that did something nobody approved, a document that seems to
   be giving the AI orders):
   Person or team: __________________  How: __________________

6. Can AI tools here connect to email, files or calendars, or take actions?
   Who approves that? ______________________________________________

7. If my employer has no AI rules yet: I use made-up or public information
   only, and I ask ____________ before I use AI on real work.

8. My four habits:
   - I know what goes where.
   - I treat what the AI reads as untrusted.
   - AI tools get only what the job needs; a person approves what matters.
   - When something goes wrong, I stop, I don't hide it, and I tell
     the right person quickly.
`;

export const START_HERE_DOWNLOADS = [{ filename: 'my-ai-security-checklist.txt', label: 'my-ai-security-checklist.txt', content: () => CHECKLIST }];

const startHere = {
  slug: 'start-here',
  number: 0,
  title: 'Start here: how this course works, and four habits',
  situation: 'Your team uses AI tools now. Some people paste things in that worry you, and nobody is sure what to do if something goes wrong. Before the first lesson, find out the rules you work under. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['four habits for safe AI use', 'your employer\'s AI rules', 'who to tell when something goes wrong'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, four habits that keep AI use at work safe, one try of each kind of practice, and a checklist of your own workplace\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `AI tools are now part of ordinary work: a chat window that drafts an email, a tool that sums up a document, an assistant connected to your inbox. They save time, and they bring new ways for things to go wrong: private information pasted into the wrong place, a tool fooled by something it read, an assistant that does more than anyone meant.

This course is about using AI at work **without leaking information or getting tricked**, setting safe limits for AI tools that can act, and knowing what to do when something goes wrong. **People stay in charge.** It is for anyone who uses AI tools at work, and for the team lead who has to keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing needs code.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Look at your own tool's settings and your team's rules, on made-up information only | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the organizations, people and figures in the lessons are **made up** for practice. Any likeness to a real organization is a coincidence.

**What this course never asks you to do:** attack, test or try to break any system, including the AI tools you use. That is a job for people your employer has authorized. The *Build it* steps only look at settings, policies and documents you make up yourself.

**What you need:**
- A web browser. That is all for the practice steps.
- For the *Build it* steps: **the AI tool your employer approved**, and your employer's AI rules if there are any. If you don't have either yet, read the Build it steps now and do them later.

**At the end** you build a one-page **team AI rules sheet**: approved tools, what never goes in, what needs a person's review, who to ask and how to report a problem. It is something a team can pin up and use.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'four-habits',
      kind: 'read',
      title: 'Four habits that keep AI use at work safe',
      minutes: 6,
      body: `The rest of the course goes deep on each of these. They hold for every AI tool, whoever makes it.

**1. Know what goes where.**
A **prompt** is what you type or paste into an AI tool. Anything in a prompt leaves your hands. OWASP, a nonprofit that writes security guidance, lists **sensitive information disclosure** among the main risks of AI tools: personal details, money and health records, confidential business information, passwords and legal documents. It warns that information you give a tool may later turn up in what the tool writes. So: use the tool your employer approved, put in only what its rules allow, and use **made-up** information when you practice.

**2. Treat what the AI reads as untrusted.**
AI tools read emails, web pages and files for you. Those can carry hidden instructions meant for the AI, not for you: OWASP calls this **prompt injection**. The instructions don't even need to be visible to a person. OWASP notes it is unclear whether any method prevents it completely. So when an AI tool sums up something from outside your team, read the original yourself before acting on anything that matters.

**3. Give AI tools only what the job needs. A person approves what matters.**
Some AI tools can act: send email, edit files, book, pay. OWASP calls the danger **excessive agency**: too many functions, too many permissions, too much freedom to act alone. Its advice: give the tool only what the task needs, and require a person to approve high-impact actions.

**4. When something goes wrong, speak up fast.**
Pasted something you shouldn't have? An AI draft with a wrong figure went out? A tool did something nobody approved? **Stop, don't hide it, and tell the right person quickly.** Hiding a mistake gives it time to grow. Teams that thank people for reporting hear about problems early, when they are small.

**What these habits are not:** they are not legal or compliance advice, and they don't replace your employer's policy. Where your employer's rules are stricter, theirs win.`,
      sources: [SRC.top10, SRC.disclosure, SRC.injection, SRC.agency],
    },
    {
      id: 'habits-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the four habits',
      minutes: 4,
      questions: [
        {
          q: 'A teammate pastes a customer\'s complaint, with the customer\'s name, address and account number, into a free AI app on their phone to get a reply drafted. Which habit does this break first?',
          options: [
            'Treat what the AI reads as untrusted',
            'Know what goes where: it is not the approved tool, and the details are private',
            'Give AI tools only what the job needs',
            'None, as long as the reply is polite',
          ],
          answer: 1,
          explain: 'The free app is not the tool the employer approved, and the name, address and account number are private. The reply\'s tone doesn\'t change what was sent.',
        },
        {
          q: 'An AI tool sums up a web page for you. Why read the original page before acting on anything important in the summary?',
          options: [
            'Because AI summaries are always shorter than the page',
            'Because the page could hold hidden instructions that changed what the AI wrote',
            'Because the page might be in another language',
            'There is no reason: the summary is enough',
          ],
          answer: 1,
          explain: 'Content the AI reads can carry instructions meant for the AI. They can change a summary without any sign in it. The original is what you check.',
        },
        {
          q: 'An AI assistant only needs to read a shared inbox to sort it. It has been given permission to read, send and delete email. Which habit is that against?',
          options: [
            'Know what goes where',
            'Speak up fast',
            'Give AI tools only what the job needs',
            'Treat what the AI reads as untrusted',
          ],
          answer: 2,
          explain: 'Sorting needs reading. Sending and deleting are permissions the job doesn\'t need, and every extra permission is something that can go wrong.',
        },
        {
          q: 'You realize you pasted a document marked confidential into the wrong AI tool an hour ago. What do you do?',
          options: [
            'Delete the chat and say nothing: it is gone now',
            'Wait to see whether anything bad happens',
            'Ask the AI tool whether it kept the document',
            'Stop, and tell the person your employer names for this, quickly',
          ],
          answer: 3,
          explain: 'Deleting a chat doesn\'t undo what was sent, and the tool\'s answer about itself is not a reliable source. The person your employer names can find out what happened and what to do. The sooner they know, the more they can do.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of the four habits',
      minutes: 5,
      task: `Someone asked an AI tool to sum up the four habits you just read. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Gives unsafe advice'],
      lines: [
        { text: 'Use the AI tool your employer approved, and put in only what its rules allow.' },
        { text: 'Hidden instructions only work if a person can see them, so a quick look at a document is enough to spot them.', wrong: true, reason: 0, explain: 'The opposite: OWASP notes that injected instructions don\'t need to be visible to a person, only readable by the AI. White text, tiny text or text in a file\'s hidden parts can carry them.' },
        { text: 'An AI tool that can act should get only the permissions its job needs.' },
        { text: 'A person approves actions that matter, such as sending money or messages outside the team.' },
        { text: 'If you paste something private by mistake, delete the chat quickly and there is no need to tell anyone.', wrong: true, reason: 1, explain: 'Deleting the chat doesn\'t undo what was sent, and keeping quiet stops the people who can help from acting. Tell the person your employer names for this, quickly.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'try-a-calculation',
      kind: 'answer',
      title: 'Try a small calculation: what needed a review?',
      minutes: 4,
      body: `A team's rules sheet says: **every AI draft that leaves the team gets a person's review**, and **every figure in it is checked against its source**.

Last week the team made ${WEEK.drafts} AI-assisted drafts. ${WEEK.stayedInside} stayed inside the team. ${WEEK.toCustomers} went to customers and ${WEEK.toSupplier} to a supplier. ${WEEK.outsideWithFigures} of the drafts that left the team had figures in them. A review takes about ${WEEK.reviewMinutes} minutes.

${MADE_UP}`,
      questions: [
        {
          q: 'How many drafts needed a person\'s review before they went out?',
          answer: FACTS.leftTheTeam,
          unit: 'drafts',
          hint: 'Count the drafts that left the team: to customers and to the supplier.',
          explain: `${FACTS.leftTheTeam}: ${WEEK.toCustomers} to customers plus ${WEEK.toSupplier} to the supplier. The ${WEEK.stayedInside} that stayed inside the team didn't need one under this rule.`,
        },
        {
          q: 'Of those, how many also needed their figures checked against a source?',
          answer: WEEK.outsideWithFigures,
          unit: 'drafts',
          explain: `${WEEK.outsideWithFigures}: the drafts that left the team with figures in them.`,
        },
        {
          q: 'About how many minutes did the reviews take that week?',
          answer: FACTS.reviewMinutesTotal,
          unit: 'minutes',
          hint: 'Drafts reviewed times minutes per review.',
          explain: `${FACTS.reviewMinutesTotal}: ${FACTS.leftTheTeam} reviews at about ${WEEK.reviewMinutes} minutes each. A safe habit costs a little time. Count it honestly when you weigh what AI saves.`,
        },
      ],
    },
    {
      id: 'try-a-ticket',
      kind: 'scenario',
      title: 'Try a work ticket: the free AI helper',
      minutes: 4,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**In the team chat:** "Found a free AI helper that sorts your inbox for you! It just needs you to connect your work email. Link below, takes a minute."',
      start: 'link',
      nodes: {
        link: {
          text: 'The message is from a teammate, and the helper looks useful. What do you do?',
          choices: [
            { label: 'Connect your work email: a teammate recommended it', explain: 'Connecting it gives an unknown tool your work email: every message, and possibly the power to send. A recommendation from a teammate is not an approval from your employer.' },
            { label: 'Check whether the tool is on your employer\'s approved list, or ask IT', to: 'not-approved', explain: 'A tool that reads and acts on work email needs your employer\'s approval first.' },
          ],
        },
        'not-approved': {
          text: 'IT says the helper is not approved. Two teammates have already connected their email to it. What now?',
          choices: [
            { label: 'Say nothing: it is their business', explain: 'The tool can read work email, which is the team\'s business. IT can only disconnect it if they know.' },
            { label: 'Tell the two teammates, kindly, to let IT know today so IT can disconnect it', to: 'done', explain: 'Quick and without blame: IT can remove the tool\'s access and check what it could see.' },
          ],
        },
        done: {
          text: 'Your teammates tell IT, who remove the helper\'s access the same day and thank them for saying so. **What made it work:** you checked before connecting, and you helped others speak up early instead of hiding it.',
          end: true,
        },
      },
    },
    {
      id: 'when-it-goes-wrong',
      kind: 'rewrite',
      title: 'Try "write it": your plan for when something goes wrong',
      minutes: 6,
      body: 'Your team lead asks everyone on the team: *"If something goes wrong with an AI tool, what will you do?"* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say you will:
- **stop** what you are doing;
- **not hide it** or try to quietly fix it alone;
- **tell** the right person (name who, or "the person our rules name");
- do it **quickly**.`,
      minWords: 20,
      mustUse: [
        { any: ['stop*', 'pause*', 'halt*'], label: 'that you stop' },
        { any: ['not hide', 'never hide', 'won\'t hide', 'will not hide', 'don\'t hide', 'do not hide', 'not cover', 'won\'t cover', 'not keep it quiet', 'not keep quiet', 'be open', 'be honest', 'own up', 'not try to fix it alone', 'not fix it alone', 'not fix it myself', 'not on my own'], label: 'that you don\'t hide it' },
        { any: ['tell*', 'report*', 'let * know', 'inform*', 'flag*', 'raise it', 'escalat*', 'contact*'], label: 'that you tell someone' },
        { any: ['quick*', 'right away', 'straight away', 'immediately', 'at once', 'same day', 'today', 'as soon as', 'asap', 'without delay', 'promptly', 'fast'], label: 'that you do it quickly' },
      ],
      avoid: [
        { any: ['delete it and', 'nobody needs to know', 'no one needs to know', 'keep it quiet', 'keep it between us', 'fix it myself first', 'wait and see'], why: 'Say the opposite: you tell the right person, quickly, and don\'t hide or quietly fix it.' },
      ],
      model: 'If something goes wrong with an AI tool, I will stop using it for that task. I will not hide it or try to fix it alone. I will tell the person our rules name for AI problems right away, and write down what happened.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'as0-prompt', front: 'Prompt', back: 'What you type or paste into an AI tool: your request and anything you add to it. Anything in a prompt leaves your hands.', tags: ['words'], difficulty: 'easy' },
        { id: 'as0-sensitive', front: 'Sensitive information', back: 'Information that could harm people or the organization if it got out: personal details, health or money records, confidential business information, passwords, legal documents.', tags: ['words'], difficulty: 'easy' },
        { id: 'as0-injection', front: 'Prompt injection', back: 'Instructions meant for the AI, typed into it or hidden in something it reads, that change what it does. They don\'t need to be visible to a person.', tags: ['risks'], difficulty: 'medium' },
        { id: 'as0-agency', front: 'Excessive agency', back: 'An AI tool that can act with more functions, permissions or freedom than its job needs.', hint: 'OWASP\'s name for it', tags: ['risks'], difficulty: 'medium' },
        { id: 'as0-habit1', front: 'Habit 1', back: 'Know what goes where: the approved tool, and only what its rules allow.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as0-habit2', front: 'Habit 2', back: 'Treat what the AI reads as untrusted. Read the original before acting on anything that matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as0-habit3', front: 'Habit 3', back: 'AI tools get only what the job needs. A person approves what matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as0-habit4', front: 'Habit 4', back: 'When something goes wrong: stop, don\'t hide it, tell the right person quickly.', tags: ['habits'], difficulty: 'easy' },
        { id: 'as0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: find your rules and the person to tell',
      minutes: 15,
      body: `Before anything goes wrong, find out the rules you work under and who you tell. Download the checklist below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look on your intranet or in the staff handbook for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager or IT: *"Which AI tools are we allowed to use for work, and what may we put into them?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can.
3. **Find the person to tell.** Who do you contact if private information goes into the wrong tool, or an AI tool does something odd? It may be IT, a security team, a privacy lead or your manager. Write down how: an email address, a form, a phone number.
4. **Ask whether AI tools here can act.** Can they connect to email, files or calendars, or send and book things? Who approves that? Just ask and write it down: don't go looking for a way in.
5. **If there are no rules yet**, write that down too. Until there are, use made-up or public information only, and ask your manager before using AI on real work.
6. **If you lead a team**, note which AI tools your team actually uses, approved or not. No names needed: this is to see the gaps, not to blame anyone.

You will use this checklist again in Tutorial 5, when you write your team's one-page AI rules sheet.

**Learn more.** For everyday AI use (how the tools work, asking for useful work, checking what comes back), see [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics every AI tool depends on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my employer approved, or that there are no rules yet',
        'I wrote down what may go in and what must never go in',
        'I know who to tell when something goes wrong with an AI tool, and how',
        'I asked whether AI tools here can connect to other systems or take actions, and who approves that',
      ],
    },
  ],
};

export default startHere;
