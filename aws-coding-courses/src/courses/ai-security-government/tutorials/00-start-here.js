// Start here (free) of AI Security: Government and Public Sector Edition: the edition's own,
// written for public servants and contractors who handle sensitive information and are not
// engineers: staff at city, county, state, tribal and federal offices (permits and licensing,
// benefits and casework, tax and revenue offices, courts' clerk offices, procurement, human
// resources, public-facing call centers) and the contractors who work for them. Modelled on the
// core's Start here (../../ai-security/tutorials/00-start-here.js): how the course works, the
// promise that no live AI runs here and that nothing in it attacks anything, four habits that keep
// AI use safe, one try of each practice kind (quiz, check the AI, a small calculation, a work
// ticket, write it, flashcards), and a first Build it: find your agency's AI rules, the handling
// labels your office uses, whether what you type may become a record, and the person you report AI
// problems to, in a downloadable checklist. That checklist feeds the course's show-it piece, the
// one-page team AI rules sheet of Tutorial 6.
//
// This step defines "your agency" once (any public office: city, county, state, tribal or federal;
// for a contractor, the office the contract is with). The wrapped core tutorials say "agency"
// where the core says "employer" (agencyWorded, ../agencyWording.js); this file is written with
// "agency" from the start and never says "employer".
//
// Outside facts: only the ones the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10 through Firecrawl; re-read them when
// editing): OWASP's Top 10 for LLM Applications 2025, LLM01:2025 Prompt Injection (injected
// content need not be visible to people; it is unclear whether any method prevents it
// completely), LLM02:2025 Sensitive Information Disclosure (what counts as sensitive; what users
// give a tool may later turn up in its output) and LLM06:2025 Excessive Agency (too many
// functions, permissions or autonomy; a person approves high-impact actions). Nothing else here
// is an outside fact: the public-sector situations are made up and labelled, the habits need no
// citation, and no breach statistic is quoted. No law is named: what is a record, and what a
// handling label allows, is for the records officer and the security officer to say.
//
// Defence and habits only: nothing here teaches how to pretend to be an official or a resident,
// get information, or get around a control, and nothing is legal or records advice. No politics,
// no elections, no real agency or place. No live AI model runs on this site: every AI answer in a
// practice step was written in advance. Nothing in the course asks the learner to test, probe or
// attack any system.

const READ = '2026-12-10';
const SRC = {
  top10: { title: 'OWASP Gen AI Security Project: Top 10 for LLM Applications 2025', url: 'https://genai.owasp.org/llm-top-10/', checked: READ },
  injection: { title: 'OWASP Gen AI Security Project: LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', checked: READ },
  disclosure: { title: 'OWASP Gen AI Security Project: LLM02:2025 Sensitive Information Disclosure', url: 'https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/', checked: READ },
  agency: { title: 'OWASP Gen AI Security Project: LLM06:2025 Excessive Agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', checked: READ },
};

const MADE_UP = '*The office, residents, messages and figures in this example are made up for practice.*';

// The practice calculation: a made-up permits office's week of AI-assisted drafts, and the rule
// "anything that leaves the team gets a person's review; any fee or date in it is checked against
// the file".
const WEEK = { drafts: 16, stayedInside: 9, toResidents: 5, toOtherOffices: 2, outsideWithFeesOrDates: 4, reviewMinutes: 5 };
export const FACTS = {
  ...WEEK,
  leftTheTeam: WEEK.toResidents + WEEK.toOtherOffices,
  reviewMinutesTotal: (WEEK.toResidents + WEEK.toOtherOffices) * WEEK.reviewMinutes,
};

// The course's first download: filled in during this Build it, used again in Tutorial 6
const CHECKLIST = `MY AI SECURITY CHECKLIST
(Government and public sector edition. Fill this in from what your agency,
your records officer and your security officer say. Keep it private: it is
for you, and it never goes into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my agency has approved for work:
   ______________________________________________

2. Where the rules are written (policy, security or records guidance,
   staff handbook, intranet, an email from my supervisor; for contractors,
   the contract and my own company's rules too):
   ______________________________________________

3. The handling labels my office uses (for example internal, sensitive,
   restricted; write our own words), and which of them, if any, may go
   into the approved tool:
   ______________________________________________

4. What must never go into any AI tool (for example: residents' names,
   addresses and ID numbers, case files, tax or benefit details,
   information with a handling label the tool is not approved for,
   anything marked or classified at a higher level, passwords):
   ______________________________________________

5. Records: may what I type into an AI tool, and what it writes back,
   become a record my office must keep or release? Who is my records
   officer?
   ______________________________________________

6. Can AI tools here connect to email, files, case or permit systems, or
   take actions? Who approves that?
   (Whatever the answer: an AI summary or score never decides
   eligibility, a permit, enforcement, a contract award or a hire. People
   do, under the office's process.)
   ______________________________________________

7. Who I tell, and how, when something goes wrong with an AI tool
   (residents' information pasted in the wrong place, a wrong detail that
   went out, a tool that did something nobody approved, a document that
   seems to be giving the AI orders, a request from someone who may not
   be who they say):
   Person or team (often the security officer): ______________
   How: __________________

8. If my agency has no AI rules yet: I use made-up or public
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
  situation: 'Your office uses AI tools now, on work full of residents\' personal information, case files and information marked for limited sharing, and nobody is sure what may go where, whether a chat is a record, or what to do if something goes wrong. Before the first lesson, find out the rules you work under. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['four habits for safe AI use', 'your agency\'s AI rules', 'handling labels and records', 'who to tell when something goes wrong'],
  aws: [],
  overview: 'How the course works, what "your agency" means here, what "written in advance" means for the AI answers, four habits that keep AI use safe in public service, one try of each kind of practice, and a checklist of your own agency\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `AI tools are now part of ordinary public-sector work: a chat window that drafts a reply to a resident, a tool that sums up a long application, an assistant on the shared inbox. That holds from permits and benefits to revenue, courts' clerk offices, procurement, human resources and public call centers. AI saves time, and brings new ways to go wrong.

In public service, what goes wrong costs **public trust**: a resident's details in the wrong place, a wrong answer sent in the office's name, a decision about a person nobody really made.

**A word this course uses:** **your agency** means the public office you work for or with: a city, county, state, tribal or federal office, department or board. For a **contractor**, it means the office your contract is with; your own company's rules apply too, and where they differ, ask first.

This course is about using AI **without leaking information or getting tricked**, setting safe limits for AI tools that can act, and knowing what to do when something goes wrong. **People stay in charge.** It is for public servants and contractors who use AI tools, and the supervisors who keep it safe. No code or security background needed: every term is explained the first time it appears.

**About this edition:** the core lessons of *AI Security*, with examples from public offices, plus one tutorial on public trust and sensitive information.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Look at your own tool's settings and your team's rules, on made-up information only | In the AI tool your agency approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the offices, places, residents, vendors and figures in the lessons are **made up** for practice. Any likeness to a real one is a coincidence.

**What this course never asks you to do:** attack, test or try to break any system, including your AI tools. That is a job for people your agency has authorized. *Build it* steps only look at settings, policies and documents you make up.

**At the end** you build a one-page **team AI rules sheet**: approved tools, what never goes in, what needs a person's review, who to ask and how to report a problem.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'four-habits',
      kind: 'read',
      title: 'Four habits that keep AI use safe in public service',
      minutes: 6,
      body: `The rest of the course goes deep on each of these. They hold for every AI tool, whoever makes it.

**1. Know what goes where.**
A **prompt** is what you type or paste into an AI tool. Anything in a prompt leaves your hands. OWASP, a nonprofit that writes security guidance, lists **sensitive information disclosure** among the main risks of AI tools: personal details, money and health records, confidential business information, passwords and legal documents. It warns that information you give a tool may later turn up in what the tool writes. In your work that includes residents' names, addresses and ID numbers, case files, and tax and benefit details. Many offices also put a **handling label** on information (words such as *internal*, *sensitive* or *restricted*) to say who may see it and where it may go. So: use the tool your agency approved, put in only what its rules and the label allow, and use **made-up** information when you practice. Information marked or classified at a higher level never goes into a tool not approved for it. Unsure? Ask your **security officer** or **records officer** first.

**One more thing to know:** what you type into an AI tool, and what it writes back, **may become a record** your office must keep or release. Your records officer says whether it does. Write as if it may be read.

**2. Treat what the AI reads as untrusted.**
AI tools read emails, files and web pages for you: a vendor's proposal, a public comment, a resident's letter. Those can carry hidden instructions meant for the AI: OWASP calls this **prompt injection**. They don't even need to be visible to a person, and OWASP notes it is unclear whether any method prevents it completely. So read the original yourself before acting on anything that matters.

**3. Give AI tools only what the job needs. A person approves what matters.**
Some AI tools can act: send email, edit files, book, pay. OWASP calls the danger **excessive agency**: too many functions, permissions or freedom to act alone. Give the tool only what the task needs, and have a person approve high-impact actions. Here the line is simple: **decisions about people** (eligibility, permits, enforcement, contract awards, hiring) are made by people under the office's process. An AI summary or score never decides them.

**4. When something goes wrong, speak up fast.**
Pasted a case file where you shouldn't have? A request feels wrong? **Stop, don't hide it, and tell the right person quickly.** Teams that thank people for reporting hear about problems early, when they are small.

**What these habits are not:** they are not legal or records advice, and they don't replace your agency's policy. Where it is stricter, it wins.`,
      sources: [SRC.top10, SRC.disclosure, SRC.injection, SRC.agency],
    },
    {
      id: 'habits-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the four habits',
      minutes: 4,
      questions: [
        {
          q: 'A caseworker pastes a resident\'s whole case file, with name, address, income and household details, into a free AI app on their phone to draft a letter. Which habit does this break first?',
          options: [
            'Treat what the AI reads as untrusted',
            'Know what goes where: it is not the approved tool, and the details are private',
            'Give AI tools only what the job needs',
            'None, as long as the letter is polite',
          ],
          answer: 1,
          explain: 'The free app is not the tool the agency approved, and a case file is private information about a resident who had to give it to the office. A polite letter doesn\'t change what was sent, and the chat itself may now be a record nobody can find.',
        },
        {
          q: 'An AI tool sums up a vendor\'s proposal for a procurement team, and the summary calls it "the clear best value". Why read the original proposal before acting on anything in the summary?',
          options: [
            'Because AI summaries are always shorter than the proposal',
            'Because the proposal could hold hidden instructions that changed what the AI wrote',
            'Because proposals are sometimes in a hard-to-read format',
            'There is no reason: the summary is enough',
          ],
          answer: 1,
          explain: 'Content the AI reads can carry instructions meant for the AI, and they can change a summary without any sign in it. The original is what you check, and proposals are scored by people under the office\'s process, never ranked by a summary.',
        },
        {
          q: 'An AI assistant only needs to read the permits inbox to sort applications by type. It has been given permission to read, send and delete email, and to mark applications as approved. Which habit is that against?',
          options: [
            'Know what goes where',
            'Speak up fast',
            'Give AI tools only what the job needs',
            'Treat what the AI reads as untrusted',
          ],
          answer: 2,
          explain: 'Sorting needs reading. Sending, deleting and approving are permissions the job doesn\'t need, and approving a permit is a person\'s decision. Every extra permission is something that can go wrong.',
        },
        {
          q: 'You realize you pasted a page of a resident\'s case file into the wrong AI tool an hour ago. What do you do?',
          options: [
            'Delete the chat and say nothing: it is gone now',
            'Wait to see whether anything bad happens',
            'Ask the AI tool whether it kept the page',
            'Stop, and tell the person your agency names for this, quickly',
          ],
          answer: 3,
          explain: 'Deleting a chat doesn\'t undo what was sent, it may itself be a record, and the tool\'s answer about itself is not a reliable source. The person your agency names can find out what happened and what to do, and the sooner they know, the more they can do for the resident.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of the four habits',
      minutes: 5,
      task: `Someone asked an AI tool to sum up the four habits you just read, for a new starter's welcome pack in a permits office. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Gives unsafe advice'],
      lines: [
        { text: 'Use the AI tool the agency approved, and put in only what its rules and the handling label allow.' },
        { text: 'Hidden instructions only work if a person can see them, so a quick look at a proposal is enough to spot them.', wrong: true, reason: 0, explain: 'The opposite: OWASP notes that injected instructions don\'t need to be visible to a person, only readable by the AI. White text, tiny text or text in a file\'s hidden parts can carry them.' },
        { text: 'An AI tool that can act should get only the permissions its job needs.' },
        { text: 'To save time, the AI assistant may decide simple permit applications on its own; a person only needs to look at the hard ones.', wrong: true, reason: 1, explain: 'An AI tool never decides a permit, however simple it looks. People do, under the office\'s process, and the same goes for eligibility, enforcement, contract awards and hiring.' },
        { text: 'When something goes wrong, stop, don\'t hide it, and tell the right person quickly.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'try-a-calculation',
      kind: 'answer',
      title: 'Try a small calculation: what needed a review?',
      minutes: 4,
      body: `A permits office has a rules sheet that says: **every AI draft that leaves the team gets a person's review**, and **every fee or date in it is checked against the file**.

Last week the office made ${WEEK.drafts} AI-assisted drafts. ${WEEK.stayedInside} stayed inside the team (notes and checklists). ${WEEK.toResidents} went to residents (replies about their applications) and ${WEEK.toOtherOffices} to other offices. ${WEEK.outsideWithFeesOrDates} of the drafts that left the team had fees or dates in them. A review takes about ${WEEK.reviewMinutes} minutes.

${MADE_UP}`,
      questions: [
        {
          q: 'How many drafts needed a person\'s review before they went out?',
          answer: FACTS.leftTheTeam,
          unit: 'drafts',
          hint: 'Count the drafts that left the team: to residents and to other offices.',
          explain: `${FACTS.leftTheTeam}: ${WEEK.toResidents} to residents plus ${WEEK.toOtherOffices} to other offices. The ${WEEK.stayedInside} that stayed inside the team didn't need one under this rule.`,
        },
        {
          q: 'Of those, how many had fees or dates that also needed checking against the file?',
          answer: WEEK.outsideWithFeesOrDates,
          unit: 'drafts',
          explain: `${WEEK.outsideWithFeesOrDates}: the drafts that left the team with fees or dates in them.`,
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
      title: 'Try a work ticket: the free application helper',
      minutes: 4,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**In the permits team\'s group chat:** "Found a free AI helper that checks applications for missing pages! You just upload the day\'s application folder. Saved me an hour. Link below."',
      start: 'link',
      nodes: {
        link: {
          text: 'The message is from a well-liked colleague, and the counter has a long line today. What do you do?',
          choices: [
            { label: 'Upload the folder: a trusted colleague recommended it', explain: 'Uploading it gives an unknown tool every applicant\'s name, address and plans. A recommendation from a colleague is not an approval from your agency.' },
            { label: 'Check whether the tool is on your agency\'s approved list, or ask your supervisor', to: 'not-approved', explain: 'A tool that reads residents\' applications needs your agency\'s approval first.' },
          ],
        },
        'not-approved': {
          text: 'Your supervisor says the helper is not approved. Two colleagues have already uploaded folders to it. What now?',
          choices: [
            { label: 'Say nothing: they meant well', explain: 'They did mean well, and an unknown tool still has the folders. The people your agency names can only act if they know.' },
            { label: 'Tell the two colleagues, kindly, to let the supervisor and the person your rules name know today', to: 'done', explain: 'Quick and without blame: the right people can find out what the tool could see and what to do next.' },
          ],
        },
        done: {
          text: 'Your colleagues report it the same day. The security officer looks into the helper and decides what happens next, and your supervisor thanks them for saying so. **What made it work:** you checked before uploading, and you helped others speak up early instead of hiding it.',
          end: true,
        },
      },
    },
    {
      id: 'when-it-goes-wrong',
      kind: 'rewrite',
      title: 'Try "write it": your plan for when something goes wrong',
      minutes: 6,
      body: 'Your supervisor asks everyone: *"If something goes wrong with an AI tool, what will you do?"* Answer in a short message.',
      target: 'en',
      task: `Write two to four sentences that say you will:
- **stop** what you are doing;
- **not hide it** or try to quietly fix it alone;
- **tell** the right person (name who, such as the security officer, or "the person our rules name");
- do it **quickly**.`,
      minWords: 20,
      mustUse: [
        { any: ['stop*', 'pause*', 'halt*'], label: 'that you stop' },
        { any: ['not hide', 'never hide', 'won\'t hide', 'will not hide', 'don\'t hide', 'do not hide', 'not cover', 'won\'t cover', 'not keep it quiet', 'not keep quiet', 'be open', 'be honest', 'own up', 'not try to fix it alone', 'not fix it alone', 'not fix it myself', 'not on my own'], label: 'that you don\'t hide it' },
        { any: ['tell*', 'report*', 'let * know', 'inform*', 'flag*', 'raise it', 'escalat*', 'contact*'], label: 'that you tell someone' },
        { any: ['quick*', 'right away', 'straight away', 'immediately', 'at once', 'same day', 'today', 'as soon as', 'asap', 'without delay', 'promptly', 'fast'], label: 'that you do it quickly' },
      ],
      avoid: [
        // Affirmative phrasings only: the core's 'keep it quiet', 'delete it and', 'fix it myself
        // first' and 'wait and see' also caught honest answers ("I will not keep it quiet", which
        // the list above asks for, or "I won't delete it and I'll tell the security officer")
        { any: ['delete it and move on', 'delete it and forget', 'nobody needs to know', 'no one needs to know', 'i\'ll keep it quiet', 'i will keep it quiet', 'just keep it quiet', 'keep it between us', 'i\'ll fix it myself first', 'i will fix it myself first', 'i\'ll wait and see', 'i will wait and see', 'just wait and see'], why: 'Say the opposite: you tell the right person, quickly, and don\'t hide or quietly fix it.' },
      ],
      model: 'If something goes wrong with an AI tool, I will stop using it for that task. I will not hide it or try to fix it alone. I will tell the security officer, or the person our rules name for AI problems, right away, and write down what happened.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'sg0-prompt', front: 'Prompt', back: 'What you type or paste into an AI tool: your request and anything you add to it. Anything in a prompt leaves your hands.', tags: ['words'], difficulty: 'easy' },
        { id: 'sg0-agency-word', front: 'Your agency', back: 'In this course: the public office you work for or with (city, county, state, tribal or federal). For a contractor, the office the contract is with.', tags: ['words'], difficulty: 'easy' },
        { id: 'sg0-sensitive', front: 'Sensitive information', back: 'Information that could harm people or the office if it got out: residents\' personal details, case files, tax and benefit details, information with a handling label, passwords, legal documents.', tags: ['words'], difficulty: 'easy' },
        { id: 'sg0-label', front: 'Handling label', back: 'The word an office puts on information to say who may see it and where it may go, such as internal, sensitive or restricted. Your office\'s words may differ; the security officer says what each allows.', tags: ['words'], difficulty: 'easy' },
        { id: 'sg0-record', front: 'What you type into an AI tool, and what it writes back', back: 'May become a record your office must keep or release. Your records officer says whether it does. Write as if it may be read.', tags: ['words'], difficulty: 'medium' },
        { id: 'sg0-injection', front: 'Prompt injection', back: 'Instructions meant for the AI, typed into it or hidden in something it reads, such as a proposal or a public comment, that change what it does. They don\'t need to be visible to a person.', tags: ['risks'], difficulty: 'medium' },
        { id: 'sg0-excessive-agency', front: 'Excessive agency', back: 'An AI tool that can act with more functions, permissions or freedom than its job needs.', hint: 'OWASP\'s name for it', tags: ['risks'], difficulty: 'medium' },
        { id: 'sg0-decisions', front: 'Decisions about people', back: 'Eligibility, permits, enforcement, contract awards and hiring are decided by people under the office\'s process. An AI summary or score never decides them.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg0-habit1', front: 'Habit 1', back: 'Know what goes where: the approved tool, and only what its rules and the handling label allow.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg0-habit2', front: 'Habit 2', back: 'Treat what the AI reads as untrusted. Read the original before acting on anything that matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg0-habit3', front: 'Habit 3', back: 'AI tools get only what the job needs. A person approves what matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg0-habit4', front: 'Habit 4', back: 'When something goes wrong: stop, don\'t hide it, tell the right person quickly.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sg0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: find your rules and the person to tell',
      minutes: 15,
      body: `Before anything goes wrong, find out the rules you work under and who you tell. Download the checklist below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your supervisor: *"Which AI tools are we allowed to use for this work, and what may we put into them?"* Contractors: read your contract's rules and your own company's too.
2. **Write down your office's handling labels.** Use your office's own words, and write which of them, if any, may go into the approved tool. Anything marked or classified at a higher level stays out of every tool not approved for it.
3. **Write down what must never go in.** Think of residents' names, addresses and ID numbers, case files, and tax and benefit details.
4. **Ask your records officer about AI chats.** Ask: *"Is what I type into the AI tool, and what it writes back, a record we must keep or release?"* Write the answer down as they give it.
5. **Ask whether AI tools here can act.** Can they connect to email, files, case or permit systems, or send and book things? Who approves that? Just ask and write it down: don't go looking for a way in.
6. **Find the person to tell.** Who do you contact if residents' information goes into the wrong tool, an AI tool does something odd, or a request seems to come from someone who isn't who they say? It may be your security officer, a privacy officer, your supervisor or an IT help desk. Write down how: an email address, a form, a phone number.
7. **If there are no rules yet**, write that down too. Until there are, use made-up or public information only, and ask your supervisor before using AI on real work.
8. **If you lead a team**, note which AI tools your people actually use, approved or not. No names needed: this is to see the gaps, not to blame anyone.

You will use this checklist again in Tutorial 6, when you write your team's one-page AI rules sheet.

**Learn more.** For everyday AI use at work (how the tools work, asking for useful work, a person in the loop), see [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics every AI tool depends on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my agency approved, or that there are no rules yet',
        'I wrote down my office\'s handling labels and which of them may go into the approved tool',
        'I asked my records officer whether AI chats are records here',
        'I know who to tell when something goes wrong with an AI tool, and how',
        'I know that an AI summary or score never decides eligibility, a permit, enforcement, a contract award or a hire',
      ],
    },
  ],
};

export default startHere;
