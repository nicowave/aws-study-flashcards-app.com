// Start here (free) of AI Security: Healthcare Back Office Edition: the edition's own, written for
// non-clinical staff in healthcare who are not engineers: front desk and scheduling, patient call
// centers, billing and coding, claims and prior-authorization teams (at providers and at health
// plans), medical records and release-of-information offices, practice managers and home-care
// agency coordinators. Not for clinicians, and nothing clinical. Modelled on the core's Start here
// (../../ai-security/tutorials/00-start-here.js): how the course works, the promise that no live AI
// runs here and that nothing in it attacks anything, four habits that keep AI use safe, one try of
// each practice kind (quiz, check the AI, a small calculation, a work ticket, write it,
// flashcards), and a first Build it: find your employer's AI rules, which tool (if any) is
// approved for patient information, who handles requests for records, and the person you report
// AI problems to (often the privacy office), in a downloadable checklist. That checklist feeds the
// course's show-it piece, the one-page team AI rules sheet of Tutorial 6.
//
// Outside facts: only the ones the core's Start here cites, for the very same facts, with the
// core's source objects unchanged (read there on 2026-12-10 through Firecrawl; re-read them when
// editing): OWASP's Top 10 for LLM Applications 2025, LLM01:2025 Prompt Injection (injected
// content need not be visible to people; it is unclear whether any method prevents it
// completely), LLM02:2025 Sensitive Information Disclosure (what counts as sensitive, health
// records among it; what users give a tool may later turn up in its output) and LLM06:2025
// Excessive Agency (too many functions, permissions or autonomy; a person approves high-impact
// actions). Nothing else here is an outside fact: the healthcare situations are made up and
// labelled, the habits need no citation, and no breach statistic is quoted.
//
// Defence and habits only: nothing here teaches how to pretend to be a patient or get records, or
// how to get around a control, and nothing is medical, clinical, legal or compliance advice. No
// law or regulation is named: the privacy office says what applies. No live AI model runs on this
// site: every AI answer in a practice step was written in advance. Nothing in the course asks the
// learner to test, probe or attack any system.

const READ = '2026-12-10';
const SRC = {
  top10: { title: 'OWASP Gen AI Security Project: Top 10 for LLM Applications 2025', url: 'https://genai.owasp.org/llm-top-10/', checked: READ },
  injection: { title: 'OWASP Gen AI Security Project: LLM01:2025 Prompt Injection', url: 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/', checked: READ },
  disclosure: { title: 'OWASP Gen AI Security Project: LLM02:2025 Sensitive Information Disclosure', url: 'https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/', checked: READ },
  agency: { title: 'OWASP Gen AI Security Project: LLM06:2025 Excessive Agency', url: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/', checked: READ },
};

const MADE_UP = '*The team, patients, messages and figures in this example are made up for practice.*';

// The practice calculation: a made-up clinic billing office's week of AI-assisted drafts, written
// in the tool the employer approved for patient information, and the rule "anything that leaves
// the team gets a person's review; any procedure code or amount in it is checked against the record".
const WEEK = { drafts: 14, stayedInside: 8, toPatients: 4, toHealthPlans: 2, outsideWithCodes: 3, reviewMinutes: 5 };
export const FACTS = {
  ...WEEK,
  leftTheTeam: WEEK.toPatients + WEEK.toHealthPlans,
  reviewMinutesTotal: (WEEK.toPatients + WEEK.toHealthPlans) * WEEK.reviewMinutes,
};

// The course's first download: filled in during this Build it, used again in Tutorial 6
const CHECKLIST = `MY AI SECURITY CHECKLIST
(Healthcare back office edition. Fill this in from what your employer and
your privacy office say. Keep it private: it is for you, and it never goes
into an AI tool.)

Date I checked: ____________

1. The AI tool (or tools) my employer has approved for work:
   ______________________________________________

2. Is any AI tool approved for patient information? Which one, and for
   which tasks? (If nobody can tell you, the answer is no.)
   ______________________________________________

3. Where the rules are written (policy, privacy office guidance, staff
   handbook, intranet, an email from my manager):
   ______________________________________________

4. What may go into the approved tool:
   ______________________________________________

5. What must never go into any AI tool (for example: patient names,
   dates of birth, member, account or record numbers, diagnoses and
   procedure codes, call notes, insurance cards, passwords, anything
   marked confidential), unless the rules above say this tool may hold it:
   ______________________________________________

6. Can AI tools here connect to email, the fax inbox, scheduling,
   billing, claims or medical records, or take actions? Who approves that?
   (Whatever the answer: an AI tool never decides a claim, coverage, an
   appeal or anything clinical, and never sends patient information
   outside on its own. People do.)
   ______________________________________________

7. Who handles requests for copies of medical records (the release of
   information office, or the person who does that job here):
   ______________________________________________

8. Who I tell, and how, when something goes wrong with an AI tool
   (patient information pasted in the wrong place, a wrong patient
   detail that went out, a tool that did something nobody approved, a
   document that seems to be giving the AI orders, a request for records
   or payment that feels wrong):
   Person or team (often the privacy office): ______________
   How: __________________

9. If my employer has no AI rules yet: I use made-up or public
   information only, and I ask ____________ before I use AI on real work.

10. My four habits:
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
  situation: 'Your team uses AI tools now, on work full of patient names, dates of birth, member numbers and claims, and nobody is sure which tool may hold what, or what to do if something goes wrong. Before the first lesson, find out the rules you work under. This takes about half an hour, once.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['four habits for safe AI use', 'your employer\'s AI rules', 'which tool may hold patient information', 'who to tell when something goes wrong'],
  aws: [],
  overview: 'How the course works, what "written in advance" means for the AI answers here, four habits that keep AI use safe in a healthcare back office, one try of each kind of practice, and a checklist of your own employer\'s AI rules.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'How this course works',
      minutes: 5,
      body: `AI tools are now part of ordinary healthcare back-office work: a chat window that drafts a reply to a patient's billing question, a tool that sums up a call, an assistant on the shared inbox or fax queue. That holds from the front desk and the call center to **billing and coding** (turning a visit into the codes and charges a health plan is billed for), **claims** teams (a claim is a bill sent to a health plan) and **medical records** offices. AI saves time, and brings new ways for things to go wrong.

Here, what goes wrong often lands on a patient: their details in the wrong place, a summary that mixes them up with someone else, their records sent to someone pretending to be them.

This course is about using AI **without leaking information or getting tricked**, setting safe limits for AI tools that can act, and knowing what to do when something goes wrong. **People stay in charge.** It is for people who use AI tools at work, and the team lead or practice manager who keeps that safe: **not for clinicians**, and **nothing clinical**. No code and no security background: every term is explained the first time it appears.

**About this edition:** the core lessons of *AI Security*, with examples from healthcare back offices, plus one tutorial on protecting patient information.

Every tutorial follows the same three moves:

| Move | What you do | Where |
|---|---|---|
| **Do it** | Read a short idea, then practice it | Here in the browser |
| **Check it** | An AI answer with mistakes in it. You find them and say why they're wrong. | Here in the browser |
| **Show it** | Look at your own tool's settings and your team's rules, on made-up information only | In the AI tool your employer approved |

**About the AI answers here:** every AI answer in the practice steps was **written in advance for this lesson**, with mistakes planted on purpose. **No live AI runs on this site**, and nothing you type here is sent to one.

**About the examples:** the clinics, health plans, patients, people and figures in the lessons are **made up** for practice. Any likeness to a real organization or person is a coincidence.

**What this course never asks you to do:** attack, test or try to break any system, including your AI tools. That is a job for people your employer has authorized. *Build it* steps only look at settings, policies and documents you make up.

**At the end** you build a one-page **team AI rules sheet**: approved tools, what never goes in, what needs a person's review, who to ask and how to report a problem.

**Your progress saves automatically** in this browser. Sign in (free) to keep it on every device.`,
    },
    {
      id: 'four-habits',
      kind: 'read',
      title: 'Four habits that keep AI use safe in a healthcare back office',
      minutes: 6,
      body: `The rest of the course goes deep on each of these. They hold for every AI tool, whoever makes it.

**1. Know what goes where.**
A **prompt** is what you type or paste into an AI tool. Anything in a prompt leaves your hands. OWASP, a nonprofit that writes security guidance, lists **sensitive information disclosure** among the main risks of AI tools: personal details, money and health records, confidential business information, passwords and legal documents. It warns that information you give a tool may later turn up in what the tool writes. In your work that means **patient information**: names, dates of birth, member and account numbers, diagnoses and procedure codes on claims, notes from calls. So: put patient information only into a tool your employer approved **for patient information**, put in only what the task needs, and use **made-up** information when you practice. Which privacy rules apply, and how, is for your **privacy office** to say.

**2. Treat what the AI reads as untrusted.**
AI tools read emails, faxes, uploaded files and web pages for you: a referral letter, a health plan's letter, a records request. Those can carry hidden instructions meant for the AI, not for you: OWASP calls this **prompt injection**. The instructions don't even need to be visible to a person. OWASP notes it is unclear whether any method prevents it completely. So when an AI tool sums up something from outside your team, read the original yourself before acting on anything that matters, and check any patient detail against the record.

**3. Give AI tools only what the job needs. A person approves what matters.**
Some AI tools can act: send email, edit files, book, pay. OWASP calls the danger **excessive agency**: too many functions, too many permissions, too much freedom to act alone. Its advice: give the tool only what the task needs, and require a person to approve high-impact actions. Here the line is simple: **an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own.** People do, under your employer's process.

**4. When something goes wrong, speak up fast.**
Pasted call notes where you shouldn't have? An AI draft with the wrong patient's details went out? A tool did something nobody approved? A request for records feels wrong? **Stop, don't hide it, and tell the right person quickly**, often the privacy office. Hiding a mistake gives it time to grow. Teams that thank people for reporting hear about problems early, when they are small.

**What these habits are not:** they are not medical, legal or compliance advice, and they don't replace your employer's policy or what your privacy office says. Where those are stricter, they win.`,
      sources: [SRC.top10, SRC.disclosure, SRC.injection, SRC.agency],
    },
    {
      id: 'habits-quiz',
      kind: 'quiz',
      title: 'Try a quiz: the four habits',
      minutes: 4,
      questions: [
        {
          q: 'A scheduler pastes tomorrow\'s appointment list, with every patient\'s name, date of birth and reason for the visit, into a free AI app on their phone to sort it by time. Which habit does this break first?',
          options: [
            'Treat what the AI reads as untrusted',
            'Know what goes where: it is not a tool approved for patient information, and the details are private',
            'Give AI tools only what the job needs',
            'None, as long as the list comes back sorted',
          ],
          answer: 1,
          explain: 'The free app is not a tool the employer approved for patient information, and names, dates of birth and reasons for visits are private information about every patient on the list. A sorted list doesn\'t change what was sent.',
        },
        {
          q: 'An AI tool sums up a faxed referral letter for you, and the summary says to send the patient\'s records to a new address. Why read the original fax before acting on anything in the summary?',
          options: [
            'Because AI summaries are always shorter than the fax',
            'Because the fax could hold hidden instructions that changed what the AI wrote',
            'Because faxes are sometimes hard to read',
            'There is no reason: the summary is enough',
          ],
          answer: 1,
          explain: 'Content the AI reads can carry instructions meant for the AI, and they can change a summary without any sign in it. The original is what you check, and a request to send records goes through your employer\'s records process, never through the document itself.',
        },
        {
          q: 'An AI assistant only needs to read the claims inbox to sort messages by health plan. It has been given permission to read, send and delete email, and to mark claims as approved or denied. Which habit is that against?',
          options: [
            'Know what goes where',
            'Speak up fast',
            'Give AI tools only what the job needs',
            'Treat what the AI reads as untrusted',
          ],
          answer: 2,
          explain: 'Sorting needs reading. Sending, deleting and deciding claims are permissions the job doesn\'t need, and deciding a claim is a person\'s decision. Every extra permission is something that can go wrong.',
        },
        {
          q: 'You realize you pasted a page of call notes, with a patient\'s name and diagnosis, into the wrong AI tool an hour ago. What do you do?',
          options: [
            'Delete the chat and say nothing: it is gone now',
            'Wait to see whether anything bad happens',
            'Ask the AI tool whether it kept the notes',
            'Stop, and tell the person your employer names for this, often the privacy office, quickly',
          ],
          answer: 3,
          explain: 'Deleting a chat doesn\'t undo what was sent, and the tool\'s answer about itself is not a reliable source. The privacy office, or whoever your employer names, can find out what happened and what to do, and the sooner they know, the more they can do for the patient.',
        },
      ],
    },
    {
      id: 'try-check-the-ai',
      kind: 'spot',
      title: 'Try "check the AI": a summary of the four habits',
      minutes: 5,
      task: `Someone asked an AI tool to sum up the four habits you just read, for a new starter's welcome pack at a clinic's front desk. Here is its answer, **written in advance for this lesson**. **Two lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Gives unsafe advice'],
      lines: [
        { text: 'Put patient information only into a tool the employer approved for it, and only what the task needs.' },
        { text: 'Hidden instructions only work if a person can see them, so a quick look at a fax is enough to spot them.', wrong: true, reason: 0, explain: 'The opposite: OWASP notes that injected instructions don\'t need to be visible to a person, only readable by the AI. White text, tiny text or text in a file\'s hidden parts can carry them.' },
        { text: 'An AI tool that can act should get only the permissions its job needs.' },
        { text: 'To save time, the AI assistant may decide simple claims on its own; a person only needs to look at the complicated ones.', wrong: true, reason: 1, explain: 'An AI tool never decides a claim, however simple it looks. People do, under the employer\'s process, and the same goes for coverage, appeals and anything clinical.' },
        { text: 'When something goes wrong, stop, don\'t hide it, and tell the right person quickly.' },
      ],
      success: 'That is the whole skill in small: read an AI answer line by line, and ask of each line "is it true?" and "is it safe?". You will do this in every tutorial, on longer answers.',
    },
    {
      id: 'try-a-calculation',
      kind: 'answer',
      title: 'Try a small calculation: what needed a review?',
      minutes: 4,
      body: `A clinic's billing office uses the AI tool its employer approved for patient information. Its rules sheet says: **every AI draft that leaves the team gets a person's review**, and **every procedure code or amount in it is checked against the record**.

Last week the office made ${WEEK.drafts} AI-assisted drafts. ${WEEK.stayedInside} stayed inside the team (notes and checklists). ${WEEK.toPatients} went to patients (replies about their bills) and ${WEEK.toHealthPlans} to health plans. ${WEEK.outsideWithCodes} of the drafts that left the team had procedure codes or amounts in them. A review takes about ${WEEK.reviewMinutes} minutes.

${MADE_UP}`,
      questions: [
        {
          q: 'How many drafts needed a person\'s review before they went out?',
          answer: FACTS.leftTheTeam,
          unit: 'drafts',
          hint: 'Count the drafts that left the team: to patients and to health plans.',
          explain: `${FACTS.leftTheTeam}: ${WEEK.toPatients} to patients plus ${WEEK.toHealthPlans} to health plans. The ${WEEK.stayedInside} that stayed inside the team didn't need one under this rule.`,
        },
        {
          q: 'Of those, how many had codes or amounts that also needed checking against the record?',
          answer: WEEK.outsideWithCodes,
          unit: 'drafts',
          explain: `${WEEK.outsideWithCodes}: the drafts that left the team with procedure codes or amounts in them.`,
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
      title: 'Try a work ticket: the free call-notes helper',
      minutes: 4,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**In the call center team\'s group chat:** "Found a free AI helper that writes up your call notes for you! You just upload the day\'s call recordings. Saved me an hour. Link below."',
      start: 'link',
      nodes: {
        link: {
          text: 'The message is from a well-liked colleague, and the queue of patient calls is long today. What do you do?',
          choices: [
            { label: 'Upload your recordings: a trusted colleague recommended it', explain: 'Uploading them gives an unknown tool every caller\'s voice, name, date of birth and reason for calling. A recommendation from a colleague is not an approval from your employer.' },
            { label: 'Check whether the tool is approved for patient information, or ask your supervisor', to: 'not-approved', explain: 'A tool that hears patients\' calls needs your employer\'s approval for patient information first.' },
          ],
        },
        'not-approved': {
          text: 'Your supervisor says the helper is not approved. Two colleagues have already uploaded recordings to it. What now?',
          choices: [
            { label: 'Say nothing: they meant well', explain: 'They did mean well, and an unknown tool still has the recordings. The privacy office can only act if it knows.' },
            { label: 'Tell the two colleagues, kindly, to let the supervisor and the privacy office know today', to: 'done', explain: 'Quick and without blame: the privacy office can find out what the tool could hear and what to do next.' },
          ],
        },
        done: {
          text: 'Your colleagues report it the same day. The privacy office looks into the helper and decides what happens next, and your supervisor thanks them for saying so. **What made it work:** you checked before uploading, and you helped others speak up early instead of hiding it.',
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
- **tell** the right person (name who, such as the privacy office, or "the person our rules name");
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
      model: 'If something goes wrong with an AI tool, I will stop using it for that task. I will not hide it or try to fix it alone. I will tell the privacy office, or the person our rules name for AI problems, right away, and write down what happened.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards: the words so far',
      minutes: 3,
      cards: [
        { id: 'sh0-prompt', front: 'Prompt', back: 'What you type or paste into an AI tool: your request and anything you add to it. Anything in a prompt leaves your hands.', tags: ['words'], difficulty: 'easy' },
        { id: 'sh0-patient-info', front: 'Patient information', back: 'What a back office sees about patients: names, dates of birth, member and account numbers, diagnoses and procedure codes on claims, notes from calls. It goes only into a tool approved for it, and only what the task needs.', tags: ['words'], difficulty: 'easy' },
        { id: 'sh0-privacy-office', front: 'Privacy office', back: 'The person or team your employer names for patient privacy. It says which rules apply and how, and it is often who you tell when patient information goes where it shouldn\'t.', tags: ['words'], difficulty: 'easy' },
        { id: 'sh0-injection', front: 'Prompt injection', back: 'Instructions meant for the AI, typed into it or hidden in something it reads, such as a fax or an uploaded file, that change what it does. They don\'t need to be visible to a person.', tags: ['risks'], difficulty: 'medium' },
        { id: 'sh0-agency', front: 'Excessive agency', back: 'An AI tool that can act with more functions, permissions or freedom than its job needs.', hint: 'OWASP\'s name for it', tags: ['risks'], difficulty: 'medium' },
        { id: 'sh0-decisions', front: 'AI tools and decisions about patients', back: 'An AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own. People do, under the employer\'s process.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sh0-habit1', front: 'Habit 1', back: 'Know what goes where: the approved tool, and only what its rules allow.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sh0-habit2', front: 'Habit 2', back: 'Treat what the AI reads as untrusted. Read the original before acting on anything that matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sh0-habit3', front: 'Habit 3', back: 'AI tools get only what the job needs. A person approves what matters.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sh0-habit4', front: 'Habit 4', back: 'When something goes wrong: stop, don\'t hide it, tell the right person quickly.', tags: ['habits'], difficulty: 'easy' },
        { id: 'sh0-advance', front: 'Why the practice AI answers are written in advance', back: 'So they are free, private and the same for everyone, with mistakes planted on purpose. No live AI runs on this site.', tags: ['course'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: find your rules and the person to tell',
      minutes: 15,
      body: `Before anything goes wrong, find out the rules you work under and who you tell. Download the checklist below and fill it in. It stays with you: don't paste it into an AI tool.

1. **Find the approved tool.** Look in your staff handbook or on your intranet for a page about AI, often called an *AI policy*, *acceptable use* or *generative AI guidance*. If you can't find one, ask your manager: *"Which AI tools are we allowed to use for this work, and what may we put into them?"*
2. **Ask whether any tool is approved for patient information.** A tool approved for general work is not always approved for patient information. Ask which tool, if any, may hold it, and for which tasks. If nobody can tell you, treat the answer as no.
3. **Write down what may go in, and what must never go in.** Use your employer's own words where you can. Think of names, dates of birth, member and account numbers, codes on claims and call notes.
4. **Ask whether AI tools here can act.** Can they connect to email, the fax inbox, scheduling, billing, claims or medical records, or send and book things? Who approves that? Just ask and write it down: don't go looking for a way in.
5. **Find who handles records requests.** In many places it is a **release of information** office: the team that checks who is asking for copies of medical records and whether they may have them. Write down who does that job where you work.
6. **Find the person to tell.** Who do you contact if patient information goes into the wrong tool, an AI tool does something odd, or a request for records or payment feels wrong? It is often the privacy office; it may also be your manager, a security team or an IT help desk. Write down how: an email address, a form, a phone number.
7. **If there are no rules yet**, write that down too. Until there are, use made-up or public information only, and ask your manager before using AI on real work.
8. **If you lead a team**, note which AI tools your people actually use, approved or not. No names needed: this is to see the gaps, not to blame anyone.

You will use this checklist again in Tutorial 6, when you write your team's one-page AI rules sheet.

**Learn more.** For everyday AI use at work (how the tools work, asking for useful work, a person in the loop), see [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics every AI tool depends on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). Every tutorial ends with a pointer like this one.`,
      downloads: START_HERE_DOWNLOADS,
      checklist: [
        'I know which AI tools my employer approved, or that there are no rules yet',
        'I know which tool, if any, is approved for patient information, and for which tasks',
        'I wrote down what may go in and what must never go in',
        'I know who handles requests for medical records, and who to tell when something goes wrong with an AI tool',
        'I know that an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own',
      ],
    },
  ],
};

export default startHere;
