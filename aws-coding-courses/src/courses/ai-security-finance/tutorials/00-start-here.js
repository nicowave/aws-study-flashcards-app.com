// Start here (free) of AI Security: Finance Edition: the edition's own, written for people in
// finance work who are not engineers: staff at banks and credit unions, insurers' back offices,
// accounting and bookkeeping firms, payroll, accounts payable and receivable, corporate finance
// and FP&A teams, and client service in wealth and retail banking. Modelled on the core's Start
// here (../../ai-security/tutorials/00-start-here.js): how the course works, the promise that no
// live AI runs here and that nothing in it attacks anything, four habits that keep AI use safe,
// one try of each practice kind (quiz, check the AI, a small calculation, a work ticket, write it,
// flashcards), and a first Build it: find your employer's AI rules, whether AI tools here can
// reach the ledger or payment systems, and the person you report AI problems to, in a
// downloadable checklist. That checklist feeds the course's show-it piece, the one-page team AI
// rules sheet of Tutorial 6.
//
// Outside facts: only the ones the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10 through Firecrawl; re-read them when
// editing): OWASP's Top 10 for LLM Applications 2025, LLM01:2025 Prompt Injection (injected
// content need not be visible to people; it is unclear whether any method prevents it
// completely), LLM02:2025 Sensitive Information Disclosure (what counts as sensitive; what users
// give a tool may later turn up in its output) and LLM06:2025 Excessive Agency (too many
// functions, permissions or autonomy; a person approves high-impact actions). Nothing else here
// is an outside fact: the finance situations are made up and labelled, the habits need no
// citation, and no fraud or breach statistic is quoted.
//
// Defence and habits only: nothing here teaches how fraud is done or how to get around a control,
// and nothing is legal, compliance or financial advice. No live AI model runs on this site: every
// AI answer in a practice step was written in advance. Nothing in the course asks the learner to
// test, probe or attack any system.

const READ = '2026-12-10';
const SRC = {
  top10: { title: 'OWASP Gen AI Security Project: Top 10 for LLM Applications 2025', url: 'https://genai.owasp.org/llm-top-10/', checked: READ },
  injection: { title: 'OWASP Gen AI Security Project: LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', checked: READ },
  disclosure: { title: 'OWASP Gen AI Security Project: LLM02:2025 Sensitive Information Disclosure', url: 'https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/', checked: READ },
  agency: { title: 'OWASP Gen AI Security Project: LLM06:2025 Excessive Agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', checked: READ },
};

const MADE_UP = '*The team, messages and figures in this example are made up for practice.*';

// The practice calculation: a made-up accounts payable team's week of AI-assisted drafts, and the
// rule "anything that leaves the team gets a person's review; any figure in it is checked against
// its source".
const WEEK = { drafts: 15, stayedInside: 9, toSuppliers: 4, toAuditors: 2, outsideWithFigures: 5, reviewMinutes: 6 };
export const FACTS = {
  ...WEEK,
  leftTheTeam: WEEK.toSuppliers + WEEK.toAuditors,
  reviewMinutesTotal: (WEEK.toSuppliers + WEEK.toAuditors) * WEEK.reviewMinutes,
};

// The course's first download: filled in during this Build it, used again in Tutorial 6
const CHECKLIST = `MY AI SECURITY CHECKLIST
(Finance edition. Fill this in from what your employer and your compliance
team say. Keep it private: it is for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved for work:
   ______________________________________________

2. Where the rules are written (policy, compliance team's guidance,
   intranet, an email from my manager):
   ______________________________________________

3. What may go into the approved tool:
   ______________________________________________

4. What must never go into any AI tool (for example: client or customer
   names, account or card numbers, balances, salaries, tax ID numbers,
   results that are not public yet, passwords, anything marked
   confidential):
   ______________________________________________

5. Can AI tools here connect to email, files, the ledger, client records
   or payment systems, or take actions? Who approves that?
   (Whatever the answer: an AI tool never approves, releases or changes a
   payment. People do, in the payment system.)
   ______________________________________________

6. Who I tell, and how, when something goes wrong with an AI tool
   (client or account details pasted in the wrong place, a wrong figure
   that went out, a tool that did something nobody approved, a document
   that seems to be giving the AI orders, a payment request that feels
   wrong):
   Person or team: __________________  How: __________________

7. If my employer has no AI rules yet: I use made-up or public
   information only, and I ask ____________ before I use AI on real work.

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
  situation: 'Your team uses AI tools now, on work full of client data, account numbers and payments, and nobody is sure what to do if something goes wrong. Before the first lesson, find out the rules you work under. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['four habits for safe AI use', 'your employer\'s AI rules', 'AI tools and payment systems', 'who to tell when something goes wrong'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, four habits that keep AI use safe in finance work, one try of each kind of practice, and a checklist of your own employer\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `AI tools are now part of ordinary finance work: a chat window that drafts a reply to a client, a tool that sums up a supplier's invoice, an assistant connected to the team's shared inbox. That holds at banks and credit unions, insurance back offices, accounting and bookkeeping firms, payroll, and the teams that pay bills (**accounts payable**) or collect them (**accounts receivable**). They save time, and they bring new ways for things to go wrong.

In finance, what goes wrong often costs money or trust: a client's details in the wrong place, a wrong figure under the firm's name, a payment sent to someone who should never have had it. AI can also make a fake request look and sound more real.

This course is about using AI **without leaking information or getting tricked**, setting safe limits for AI tools that can act, and knowing what to do when something goes wrong. **People stay in charge.** It is for people who use AI tools at work, and for the team lead who keeps that safe. No code and no security background: every term is explained the first time it appears.

**About this edition:** the core lessons of *AI Security*, with examples from finance work, plus one tutorial on payments, accounts and fraud.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Look at your own tool's settings and your team's rules, on made-up information only | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the firms, people, accounts and figures in the lessons are **made up** for practice. Any likeness to a real firm is a coincidence.

**What this course never asks you to do:** attack, test or try to break any system, including the AI tools you use. That is a job for people your employer has authorized. *Build it* steps only look at settings, policies and documents you make up.

**At the end** you build a one-page **team AI rules sheet**: approved tools, what never goes in, what needs a person's review, who to ask and how to report a problem.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'four-habits',
      kind: 'read',
      title: 'Four habits that keep AI use safe in finance work',
      minutes: 6,
      body: `The rest of the course goes deep on each of these. They hold for every AI tool, whoever makes it.

**1. Know what goes where.**
A **prompt** is what you type or paste into an AI tool. Anything in a prompt leaves your hands. OWASP, a nonprofit that writes security guidance, lists **sensitive information disclosure** among the main risks of AI tools: personal details, money and health records, confidential business information, passwords and legal documents. It warns that information you give a tool may later turn up in what the tool writes. In finance work that includes client names, account and card numbers, balances, salaries and results that are not public yet. So: use the tool your employer approved, put in only what its rules allow, and use **made-up** information when you practice.

**2. Treat what the AI reads as untrusted.**
AI tools read emails, web pages and files for you: a supplier's invoice, a client's message, a statement. Those can carry hidden instructions meant for the AI, not for you: OWASP calls this **prompt injection**. The instructions don't even need to be visible to a person. OWASP notes it is unclear whether any method prevents it completely. So when an AI tool sums up something from outside your team, read the original yourself before acting on anything that matters, and above all before anything about bank details or a payment.

**3. Give AI tools only what the job needs. A person approves what matters.**
Some AI tools can act: send email, edit files, book, pay. OWASP calls the danger **excessive agency**: too many functions, too many permissions, too much freedom to act alone. Its advice: give the tool only what the task needs, and require a person to approve high-impact actions. In finance the line is simple: **an AI tool never approves, releases or changes a payment.** People do, in the payment system, under the checks your employer set.

**4. When something goes wrong, speak up fast.**
Pasted account details where you shouldn't have? An AI draft with a wrong figure went to a client? A tool did something nobody approved? A payment request feels wrong? **Stop, don't hide it, and tell the right person quickly.** Hiding a mistake gives it time to grow. Teams that thank people for reporting hear about problems early, when they are small.

**What these habits are not:** they are not legal, compliance or financial advice, and they don't replace your employer's policy or what your compliance team says. Where those are stricter, they win.`,
      sources: [SRC.top10, SRC.disclosure, SRC.injection, SRC.agency],
    },
    {
      id: 'habits-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the four habits',
      minutes: 4,
      questions: [
        {
          q: 'A payroll clerk pastes the month\'s payroll export, with every employee\'s name, salary and bank account number, into a free AI app to find a formatting error. Which habit does this break first?',
          options: [
            'Treat what the AI reads as untrusted',
            'Know what goes where: it is not the approved tool, and the details are private',
            'Give AI tools only what the job needs',
            'None, as long as the error gets fixed',
          ],
          answer: 1,
          explain: 'The free app is not the tool the employer approved, and names, salaries and bank details are private information about every employee. Fixing the error doesn\'t change what was sent.',
        },
        {
          q: 'An AI tool sums up a supplier\'s invoice for you, and the summary mentions new bank details. Why read the original invoice before acting on anything in the summary?',
          options: [
            'Because AI summaries are always shorter than the invoice',
            'Because the invoice could hold hidden instructions that changed what the AI wrote',
            'Because the invoice might be in another currency',
            'There is no reason: the summary is enough',
          ],
          answer: 1,
          explain: 'Content the AI reads can carry instructions meant for the AI, and they can change a summary without any sign in it. The original is what you check, and a change of bank details is confirmed with the supplier through a channel you already know, never through the document itself.',
        },
        {
          q: 'An AI assistant only needs to read the accounts payable inbox to sort invoices by supplier. It has been given permission to read, send and delete email, and to mark invoices as approved. Which habit is that against?',
          options: [
            'Know what goes where',
            'Speak up fast',
            'Give AI tools only what the job needs',
            'Treat what the AI reads as untrusted',
          ],
          answer: 2,
          explain: 'Sorting needs reading. Sending, deleting and approving are permissions the job doesn\'t need, and approving invoices is a person\'s decision. Every extra permission is something that can go wrong.',
        },
        {
          q: 'You realize you pasted a client\'s account statement into the wrong AI tool an hour ago. What do you do?',
          options: [
            'Delete the chat and say nothing: it is gone now',
            'Wait to see whether anything bad happens',
            'Ask the AI tool whether it kept the statement',
            'Stop, and tell the person your employer names for this, quickly',
          ],
          answer: 3,
          explain: 'Deleting a chat doesn\'t undo what was sent, and the tool\'s answer about itself is not a reliable source. The person your employer names can find out what happened and what to do, and the sooner they know, the more they can do.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of the four habits',
      minutes: 5,
      task: `Someone asked an AI tool to sum up the four habits you just read, for a new starter's welcome pack. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Gives unsafe advice'],
      lines: [
        { text: 'Use the AI tool the employer approved, and put in only what its rules allow.' },
        { text: 'Hidden instructions only work if a person can see them, so a quick look at an invoice is enough to spot them.', wrong: true, reason: 0, explain: 'The opposite: OWASP notes that injected instructions don\'t need to be visible to a person, only readable by the AI. White text, tiny text or text in a file\'s hidden parts can carry them.' },
        { text: 'An AI tool that can act should get only the permissions its job needs.' },
        { text: 'To save time, the AI assistant may release small payments on its own; a person only needs to approve large ones.', wrong: true, reason: 1, explain: 'An AI tool never approves, releases or changes a payment, whatever its size. People do, in the payment system, under the checks the employer set.' },
        { text: 'When something goes wrong, stop, don\'t hide it, and tell the right person quickly.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'try-a-calculation',
      kind: 'answer',
      title: 'Try a small calculation: what needed a review?',
      minutes: 4,
      body: `An accounts payable team has a rules sheet that says: **every AI draft that leaves the team gets a person's review**, and **every figure in it is checked against its source**.

Last week the team made ${WEEK.drafts} AI-assisted drafts. ${WEEK.stayedInside} stayed inside the team (notes and checklists). ${WEEK.toSuppliers} went to suppliers and ${WEEK.toAuditors} to the firm's outside auditors (the accountants who check the books once a year). ${WEEK.outsideWithFigures} of the drafts that left the team had figures in them. A review takes about ${WEEK.reviewMinutes} minutes.

${MADE_UP}`,
      questions: [
        {
          q: 'How many drafts needed a person\'s review before they went out?',
          answer: FACTS.leftTheTeam,
          unit: 'drafts',
          hint: 'Count the drafts that left the team: to suppliers and to the auditors.',
          explain: `${FACTS.leftTheTeam}: ${WEEK.toSuppliers} to suppliers plus ${WEEK.toAuditors} to the auditors. The ${WEEK.stayedInside} that stayed inside the team didn't need one under this rule.`,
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
      title: 'Try a work ticket: the free reconciliation helper',
      minutes: 4,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**In the finance team\'s group chat:** "Found a free AI helper that matches the bank statement to the ledger for you! You just upload the month\'s bank statement export. Saved me an hour. Link below."',
      start: 'link',
      nodes: {
        link: {
          text: 'The message is from a well-liked colleague, and month-end close (the days when the team finishes the month\'s books) is busy. What do you do?',
          choices: [
            { label: 'Upload the statement: a trusted colleague recommended it', explain: 'Uploading it gives an unknown tool every account number, payee and amount on the statement. A recommendation from a colleague is not an approval from your employer.' },
            { label: 'Check whether the tool is on your employer\'s approved list, or ask your manager', to: 'not-approved', explain: 'A tool that reads bank statements needs your employer\'s approval first.' },
          ],
        },
        'not-approved': {
          text: 'Your manager says the helper is not approved. Two colleagues have already uploaded statements to it. What now?',
          choices: [
            { label: 'Say nothing: they meant well', explain: 'They did mean well, and an unknown tool still has the statements. The people your employer names can only act if they know.' },
            { label: 'Tell the two colleagues, kindly, to let your manager and the person your rules name know today', to: 'done', explain: 'Quick and without blame: the right people can find out what the tool could see and what to do next.' },
          ],
        },
        done: {
          text: 'Your colleagues report it the same day. The team that handles security looks into the helper, and your manager thanks them for saying so. **What made it work:** you checked before uploading, and you helped others speak up early instead of hiding it.',
          end: true,
        },
      },
    },
    {
      id: 'when-it-goes-wrong',
      kind: 'rewrite',
      title: 'Try "write it": your plan for when something goes wrong',
      minutes: 6,
      body: 'Your team lead asks everyone: *"If something goes wrong with an AI tool, what will you do?"* Answer in a short message.',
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
      model: 'If something goes wrong with an AI tool, I will stop using it for that task. I will not hide it or try to fix it alone. I will tell the person our rules name for AI problems, or my manager, right away, and write down what happened.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'sf0-prompt', front: 'Prompt', back: 'What you type or paste into an AI tool: your request and anything you add to it. Anything in a prompt leaves your hands.', tags: ['words'], difficulty: 'easy' },
        { id: 'sf0-sensitive', front: 'Sensitive information', back: 'Information that could harm people or the firm if it got out: personal details, client and account details, salaries, money and health records, results not yet public, passwords, legal documents.', tags: ['words'], difficulty: 'easy' },
        { id: 'sf0-injection', front: 'Prompt injection', back: 'Instructions meant for the AI, typed into it or hidden in something it reads, such as an invoice, that change what it does. They don\'t need to be visible to a person.', tags: ['risks'], difficulty: 'medium' },
        { id: 'sf0-agency', front: 'Excessive agency', back: 'An AI tool that can act with more functions, permissions or freedom than its job needs.', hint: 'OWASP\'s name for it', tags: ['risks'], difficulty: 'medium' },
        { id: 'sf0-payments', front: 'AI tools and payments', back: 'An AI tool never approves, releases or changes a payment. People do, in the payment system, under the checks the employer set.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf0-habit1', front: 'Habit 1', back: 'Know what goes where: the approved tool, and only what its rules allow.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf0-habit2', front: 'Habit 2', back: 'Treat what the AI reads as untrusted. Read the original before acting on anything that matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf0-habit3', front: 'Habit 3', back: 'AI tools get only what the job needs. A person approves what matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf0-habit4', front: 'Habit 4', back: 'When something goes wrong: stop, don\'t hide it, tell the right person quickly.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sf0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: find your rules and the person to tell',
      minutes: 15,
      body: `Before anything goes wrong, find out the rules you work under and who you tell. Download the checklist below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager: *"Which AI tools are we allowed to use for this work, and what may we put into them?"*
2. **Write down what may go in, and what must never go in.** Use your employer's own words where you can. Think of clients and customers, accounts, salaries and results that are not public yet.
3. **Ask whether AI tools here can act.** Can they connect to email, files, the ledger, client records or payment systems, or send and book things? Who approves that? Just ask and write it down: don't go looking for a way in.
4. **Find the person to tell.** Who do you contact if client or account details go into the wrong tool, an AI tool does something odd, or a payment request feels wrong? It may be your manager, the compliance team, a security or privacy team, or an IT help desk. Write down how: an email address, a form, a phone number.
5. **If there are no rules yet**, write that down too. Until there are, use made-up or public information only, and ask your manager before using AI on real work.
6. **If you lead a team**, note which AI tools your people actually use, approved or not. No names needed: this is to see the gaps, not to blame anyone.

You will use this checklist again in Tutorial 6, when you write your team's one-page AI rules sheet.

**Learn more.** For everyday AI use in finance work (how the tools work, asking for useful work, checking numbers you sign off on), see [Working with AI: Finance Edition](https://work-finance.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics every AI tool depends on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my employer approved, or that there are no rules yet',
        'I wrote down what may go in and what must never go in',
        'I asked whether AI tools here can connect to the ledger, client records or payment systems, and who approves that',
        'I know who to tell when something goes wrong with an AI tool, and how',
        'I know that an AI tool never approves, releases or changes a payment',
      ],
    },
  ],
};

export default startHere;
