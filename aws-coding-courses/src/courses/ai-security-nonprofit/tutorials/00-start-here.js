// Start here (free) of AI Security: Nonprofit Edition: the edition's own, written for staff and
// volunteers at nonprofits, charities, foundations, community organizations and development
// organizations. Modelled on the core's Start here (../../ai-security/tutorials/00-start-here.js):
// how the course works, the promise that no live AI runs here and that nothing in it attacks
// anything, four habits that keep AI use safe, one try of each practice kind (quiz, check the
// AI, a small calculation, a work ticket, write it, flashcards), and a first Build it: find your
// organization's AI rules, the rules for volunteers' own devices and the person you report AI
// problems to, in a downloadable checklist. That checklist feeds the course's show-it piece, the
// one-page team AI rules sheet of Tutorial 6.
//
// Outside facts: only the ones the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10 through Firecrawl; re-read them when
// editing): OWASP's Top 10 for LLM Applications 2025, LLM01:2025 Prompt Injection (injected
// content need not be visible to people; it is unclear whether any method prevents it
// completely), LLM02:2025 Sensitive Information Disclosure (what counts as sensitive; what users
// give a tool may later turn up in its output) and LLM06:2025 Excessive Agency (too many
// functions, permissions or autonomy; a person approves high-impact actions). Nothing else here
// is an outside fact: the sector situations are made up and labelled, and the habits need no
// citation.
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

// The practice calculation: a made-up volunteer office's week of AI-assisted drafts, and the
// rule "anything that leaves the team gets a person's review; any figure in it is checked
// against its source".
const WEEK = { drafts: 12, stayedInside: 7, toDonors: 3, toPartner: 2, outsideWithFigures: 2, reviewMinutes: 5 };
export const FACTS = {
  ...WEEK,
  leftTheTeam: WEEK.toDonors + WEEK.toPartner,
  reviewMinutesTotal: (WEEK.toDonors + WEEK.toPartner) * WEEK.reviewMinutes,
};

// The course's first download: filled in during this Build it, used again in Tutorial 6
const CHECKLIST = `MY AI SECURITY CHECKLIST
(Nonprofit edition. Fill this in from what your organization says. Keep it
private: it is for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my organization has approved for work:
   ______________________________________________

2. Where the rules are written (policy, staff or volunteer handbook,
   intranet, an email from my manager or volunteer coordinator):
   ______________________________________________

3. What may go into the approved tool:
   ______________________________________________

4. What must never go into any AI tool (for example: names, case notes
   or situations of the people we serve, donor records, volunteer contact
   details, health or money details, passwords, anything marked
   confidential):
   ______________________________________________

5. Volunteers and own devices: which tools, if any, may be used on a
   personal phone or laptop for this work? Who decides?
   ______________________________________________

6. Who I tell, and how, when something goes wrong with an AI tool
   (private information pasted in the wrong place, a wrong answer that went
   out, a tool that did something nobody approved, a document that seems to
   be giving the AI orders):
   Person or team: __________________  How: __________________

7. Can AI tools here connect to email, files, case records or donor
   records, or take actions? Who approves that?
   ______________________________________________

8. If my organization has no AI rules yet: I use made-up or public
   information only, and I ask ____________ before I use AI on real work.

9. My four habits:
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
  situation: 'Your team and your volunteers use AI tools now, some of them on their own phones. You hold information about people who trusted you with it, and nobody is sure what to do if something goes wrong. Before the first lesson, find out the rules you work under. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['four habits for safe AI use', 'your organization\'s AI rules', 'the rules for volunteers\' own devices', 'who to tell when something goes wrong'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, four habits that keep AI use safe in mission-driven work, one try of each kind of practice, and a checklist of your own organization\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `AI tools are now part of ordinary work in nonprofits, charities, foundations and development organizations: a chat window that drafts a donor letter, a tool that sums up a field report, an assistant connected to the shared inbox. They save time on small teams, and they bring new ways for things to go wrong: a case note pasted into a free app on a volunteer's phone, a tool fooled by what it read, an assistant that does more than anyone meant.

In this work a leak can hurt people already in a hard place: someone whose housing or immigration situation is uncertain, a survivor of violence, a child. Protecting their information is part of the mission.

This course is about using AI **without leaking information or getting tricked**, setting safe limits for AI tools that can act, and knowing what to do when something goes wrong. **People stay in charge.** It is for staff and volunteers who use AI tools, and for the team lead or volunteer coordinator who keeps that safe. No code and no security background: every term is explained the first time it appears.

**About this edition:** the core lessons of *AI Security*, with examples from mission-driven work, plus one tutorial on protecting the people you serve, your donors and your volunteers.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Look at your own tool's settings and your team's rules, on made-up information only | In the AI tool your organization approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the organizations, people, programs and figures in the lessons are **made up** for practice. Any likeness to a real organization is a coincidence.

**What this course never asks you to do:** attack, test or try to break any system, including the AI tools you use. That is a job for people your organization has authorized. *Build it* steps only look at settings, policies and documents you make up.

**At the end** you build a one-page **team AI rules sheet**: approved tools, what never goes in, what needs a person's review, who to ask and how to report a problem, for staff and volunteers alike.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'four-habits',
      kind: 'read',
      title: 'Four habits that keep AI use safe in mission-driven work',
      minutes: 6,
      body: `The rest of the course goes deep on each of these. They hold for every AI tool, whoever makes it.

**1. Know what goes where.**
A **prompt** is what you type or paste into an AI tool. Anything in a prompt leaves your hands. OWASP, a nonprofit that writes security guidance, lists **sensitive information disclosure** among the main risks of AI tools: personal details, money and health records, confidential business information, passwords and legal documents. It warns that information you give a tool may later turn up in what the tool writes. In your work that includes case notes, the situations of the people you serve, donor records and volunteers' contact details. So: use the tool your organization approved, put in only what its rules allow, and use **made-up** information when you practice. A free app on a personal phone is not the approved tool, however handy it is.

**2. Treat what the AI reads as untrusted.**
AI tools read emails, web pages and files for you: a grant portal page, a partner's report, a supplier's invoice. Those can carry hidden instructions meant for the AI, not for you: OWASP calls this **prompt injection**. The instructions don't even need to be visible to a person. OWASP notes it is unclear whether any method prevents it completely. So when an AI tool sums up something from outside your team, read the original yourself before acting on anything that matters.

**3. Give AI tools only what the job needs. A person approves what matters.**
Some AI tools can act: send email, edit files, book, pay. OWASP calls the danger **excessive agency**: too many functions, too many permissions, too much freedom to act alone. Its advice: give the tool only what the task needs, and require a person to approve high-impact actions, such as a message to a donor list or a payment to a partner.

**4. When something goes wrong, speak up fast.**
Pasted a case note where you shouldn't have? An AI draft with a wrong figure went to a funder? A tool did something nobody approved? **Stop, don't hide it, and tell the right person quickly.** Hiding a mistake gives it time to grow, and the people it could hurt are the people you exist to serve. Teams that thank people, staff and volunteers alike, for reporting hear about problems early, when they are small.

**What these habits are not:** they are not legal or compliance advice, and they don't replace your organization's policy, your funders' or partners' agreements, or the consent people gave you. Where those are stricter, they win.`,
      sources: [SRC.top10, SRC.disclosure, SRC.injection, SRC.agency],
    },
    {
      id: 'habits-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the four habits',
      minutes: 4,
      questions: [
        {
          q: 'A volunteer pastes an intake note, with a family\'s name, address and housing situation, into a free AI app on their own phone to get a referral letter drafted. Which habit does this break first?',
          options: [
            'Treat what the AI reads as untrusted',
            'Know what goes where: it is not the approved tool, and the details are private',
            'Give AI tools only what the job needs',
            'None, as long as the letter is kind',
          ],
          answer: 1,
          explain: 'The free app is not the tool the organization approved, and the name, address and housing situation are private information the family trusted you with. The letter\'s tone doesn\'t change what was sent.',
        },
        {
          q: 'An AI tool sums up a funder\'s web page about a new grant round for you. Why read the original page before acting on anything important in the summary?',
          options: [
            'Because AI summaries are always shorter than the page',
            'Because the page could hold hidden instructions that changed what the AI wrote',
            'Because the page might be in another language',
            'There is no reason: the summary is enough',
          ],
          answer: 1,
          explain: 'Content the AI reads can carry instructions meant for the AI. They can change a summary without any sign in it. The original is what you check, and the funder\'s own guidelines are what you follow.',
        },
        {
          q: 'An AI assistant only needs to read the volunteer inbox to sort sign-ups. It has been given permission to read, send and delete email. Which habit is that against?',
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
          q: 'You realize you pasted a page of case notes into the wrong AI tool an hour ago. What do you do?',
          options: [
            'Delete the chat and say nothing: it is gone now',
            'Wait to see whether anything bad happens',
            'Ask the AI tool whether it kept the notes',
            'Stop, and tell the person your organization names for this, quickly',
          ],
          answer: 3,
          explain: 'Deleting a chat doesn\'t undo what was sent, and the tool\'s answer about itself is not a reliable source. The person your organization names can find out what happened and what to do. The sooner they know, the more they can do for the people in those notes.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of the four habits',
      minutes: 5,
      task: `Someone asked an AI tool to sum up the four habits you just read, for a volunteer welcome pack. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Gives unsafe advice'],
      lines: [
        { text: 'Use the AI tool the organization approved, and put in only what its rules allow.' },
        { text: 'Hidden instructions only work if a person can see them, so a quick look at a document is enough to spot them.', wrong: true, reason: 0, explain: 'The opposite: OWASP notes that injected instructions don\'t need to be visible to a person, only readable by the AI. White text, tiny text or text in a file\'s hidden parts can carry them.' },
        { text: 'An AI tool that can act should get only the permissions its job needs.' },
        { text: 'A person approves actions that matter, such as a message to the whole donor list or a payment to a partner.' },
        { text: 'If you paste a case note into the wrong tool by mistake, delete the chat quickly and there is no need to tell anyone.', wrong: true, reason: 1, explain: 'Deleting the chat doesn\'t undo what was sent, and keeping quiet stops the people who can help from acting for the person in that note. Tell the person your organization names for this, quickly.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'try-a-calculation',
      kind: 'answer',
      title: 'Try a small calculation: what needed a review?',
      minutes: 4,
      body: `A food bank's volunteer office has a rules sheet that says: **every AI draft that leaves the team gets a person's review**, and **every figure in it is checked against its source**.

Last week the office made ${WEEK.drafts} AI-assisted drafts. ${WEEK.stayedInside} stayed inside the team (schedules and notes). ${WEEK.toDonors} went to donors and ${WEEK.toPartner} to a partner agency. ${WEEK.outsideWithFigures} of the drafts that left the team had figures in them. A review takes about ${WEEK.reviewMinutes} minutes.

${MADE_UP}`,
      questions: [
        {
          q: 'How many drafts needed a person\'s review before they went out?',
          answer: FACTS.leftTheTeam,
          unit: 'drafts',
          hint: 'Count the drafts that left the team: to donors and to the partner agency.',
          explain: `${FACTS.leftTheTeam}: ${WEEK.toDonors} to donors plus ${WEEK.toPartner} to the partner agency. The ${WEEK.stayedInside} that stayed inside the team didn't need one under this rule.`,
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
          explain: `${FACTS.reviewMinutesTotal}: ${FACTS.leftTheTeam} reviews at about ${WEEK.reviewMinutes} minutes each. A safe habit costs a little time, even on a small team. Count it honestly when you weigh what AI saves.`,
        },
      ],
    },
    {
      id: 'try-a-ticket',
      kind: 'scenario',
      title: 'Try a work ticket: the free scheduling helper',
      minutes: 4,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**In the volunteers\' group chat:** "Found a free AI helper that builds the weekend schedule for you! It just needs you to connect the volunteer sign-up sheet, with everyone\'s phone numbers. Link below, takes a minute."',
      start: 'link',
      nodes: {
        link: {
          text: 'The message is from a long-time volunteer, and the helper looks useful. What do you do?',
          choices: [
            { label: 'Connect the sign-up sheet: a trusted volunteer recommended it', explain: 'Connecting it gives an unknown tool every volunteer\'s name and phone number. A recommendation from a volunteer is not an approval from your organization.' },
            { label: 'Check whether the tool is on your organization\'s approved list, or ask your volunteer coordinator', to: 'not-approved', explain: 'A tool that reads volunteers\' contact details needs your organization\'s approval first.' },
          ],
        },
        'not-approved': {
          text: 'The coordinator says the helper is not approved. Two volunteers have already connected the sheet to it. What now?',
          choices: [
            { label: 'Say nothing: they meant well', explain: 'They did mean well, and the tool can still read every volunteer\'s phone number. The coordinator can only have its access removed if they know.' },
            { label: 'Tell the two volunteers, kindly, to let the coordinator know today so the access can be removed', to: 'done', explain: 'Quick and without blame: the coordinator can have the tool\'s access removed and check what it could see.' },
          ],
        },
        done: {
          text: 'The volunteers tell the coordinator, who has the helper\'s access removed the same day and thanks them for saying so. **What made it work:** you checked before connecting, and you helped others speak up early instead of hiding it.',
          end: true,
        },
      },
    },
    {
      id: 'when-it-goes-wrong',
      kind: 'rewrite',
      title: 'Try "write it": your plan for when something goes wrong',
      minutes: 6,
      body: 'Your team lead asks everyone, staff and volunteers: *"If something goes wrong with an AI tool, what will you do?"* Answer in a short message.',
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
      model: 'If something goes wrong with an AI tool, I will stop using it for that task. I will not hide it or try to fix it alone. I will tell the person our rules name for AI problems, or my volunteer coordinator, right away, and write down what happened.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'sn0-prompt', front: 'Prompt', back: 'What you type or paste into an AI tool: your request and anything you add to it. Anything in a prompt leaves your hands.', tags: ['words'], difficulty: 'easy' },
        { id: 'sn0-sensitive', front: 'Sensitive information', back: 'Information that could harm people or the organization if it got out: personal details, case notes, health or money records, donor records, confidential information, passwords, legal documents.', tags: ['words'], difficulty: 'easy' },
        { id: 'sn0-injection', front: 'Prompt injection', back: 'Instructions meant for the AI, typed into it or hidden in something it reads, that change what it does. They don\'t need to be visible to a person.', tags: ['risks'], difficulty: 'medium' },
        { id: 'sn0-agency', front: 'Excessive agency', back: 'An AI tool that can act with more functions, permissions or freedom than its job needs.', hint: 'OWASP\'s name for it', tags: ['risks'], difficulty: 'medium' },
        { id: 'sn0-device', front: 'A free AI app on a volunteer\'s own phone', back: 'Not the approved tool, however handy. Ask the coordinator which tool, if any, may be used, and keep the information of the people you serve out of everything else.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn0-habit1', front: 'Habit 1', back: 'Know what goes where: the approved tool, and only what its rules allow.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn0-habit2', front: 'Habit 2', back: 'Treat what the AI reads as untrusted. Read the original before acting on anything that matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn0-habit3', front: 'Habit 3', back: 'AI tools get only what the job needs. A person approves what matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn0-habit4', front: 'Habit 4', back: 'When something goes wrong: stop, don\'t hide it, tell the right person quickly.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: find your rules and the person to tell',
      minutes: 15,
      body: `Before anything goes wrong, find out the rules you work under and who you tell. Download the checklist below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff or volunteer handbook, or on your intranet, for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager or volunteer coordinator: *"Which AI tools are we allowed to use for this work, and what may we put into them?"*
2. **Write down what may go in, and what must never go in.** Use your organization's own words where you can. Think of the people you serve, your donors and your volunteers.
3. **Ask about own devices.** May staff or volunteers use any AI tool on their own phones or laptops for this work? Which one, and who decides?
4. **Find the person to tell.** Who do you contact if private information goes into the wrong tool, or an AI tool does something odd? It may be your manager, a data protection or privacy lead, an IT volunteer or an outside IT provider. Write down how: an email address, a form, a phone number.
5. **Ask whether AI tools here can act.** Can they connect to email, files, case records or donor records, or send and book things? Who approves that? Just ask and write it down: don't go looking for a way in.
6. **If there are no rules yet**, write that down too. Until there are, use made-up or public information only, and ask your manager before using AI on real work.
7. **If you lead a team or coordinate volunteers**, note which AI tools your people actually use, approved or not. No names needed: this is to see the gaps, not to blame anyone.

You will use this checklist again in Tutorial 6, when you write your team's one-page AI rules sheet.

**Learn more.** For everyday AI use in mission-driven work (how the tools work, asking for useful work, checking grant and donor drafts), see [Working with AI: Nonprofit and Development Edition](https://work-nonprofit.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics every AI tool depends on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my organization approved, or that there are no rules yet',
        'I wrote down what may go in and what must never go in',
        'I know whether staff or volunteers may use an AI tool on their own devices, and who decides',
        'I know who to tell when something goes wrong with an AI tool, and how',
        'I asked whether AI tools here can connect to other systems or take actions, and who approves that',
      ],
    },
  ],
};

export default startHere;
