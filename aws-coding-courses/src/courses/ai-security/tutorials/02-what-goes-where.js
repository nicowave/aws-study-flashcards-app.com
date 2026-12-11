// Tutorial 2: what goes where. Which information may go into which AI tool: the tool your
// employer approved, a personal account, a public tool or an AI feature inside another app;
// where words can end up (history, the maker's servers, training, share links, memory,
// connected apps); the settings that decide it, described for any tool (history,
// improve/training, memory, sharing, connections, who controls each); why removing names
// is not enough (direct and indirect identifiers, re-identification by linking, small
// groups); only what the task needs; and redaction done by a person, in their own copy,
// before anything is pasted. Practice: a quiz, a count of who a "nameless" note fits
// (answer, from a made-up staff list), an AI's "anonymized" note that still points to the
// person (spot), a request rewritten to share only what is needed (rewrite), a staff-survey
// ticket (scenario) and flashcards. Build it: redact a made-up practice note by hand, use
// only the redacted version in the approved tool, and fill in a what-goes-where sheet from
// the employer's rules (two downloads; the sheet feeds Tutorial 5's team AI rules sheet).
//
// It goes deeper than Working with AI's Tutorial 5 (human in the loop), which introduces
// four classes of information and the approved tool: this one is about where words go,
// the settings, indirect identifiers and redaction. It doesn't repeat the class list.
//
// Facts read on 2026-12-10 through Firecrawl (cited in each step's sources):
// - OWASP Gen AI Security Project, LLM02:2025 Sensitive Information Disclosure: sensitive
//   information includes "personal identifiable information (PII), financial details,
//   health records, confidential business data, security credentials, and legal
//   documents"; users "need to understand the risks of unintentionally providing
//   sensitive data, which may later be disclosed in the model's output"; application
//   owners should provide "clear Terms of Use policies, allowing users to opt out of
//   having their data included in the training model"; "Maintain clear policies about
//   data retention, usage, and deletion"; "Limit access to sensitive data based on the
//   principle of least privilege. Only grant access to data that is necessary for the
//   specific user or process"; "Provide guidance on avoiding the input of sensitive
//   information"; "Techniques like pattern matching can detect and redact confidential
//   content before processing".
// - NIST IR 8053, De-Identification of Personal Information (2015): quasi-identifiers,
//   "also called indirect identifiers", "by themselves do not identify a specific
//   individual but can be aggregated and 'linked' with other information to identify
//   data subjects" (its table: name and address are direct identifiers; birthday, ZIP and
//   sex are quasi-identifiers); "Re-identification by linking"; hospital discharge records
//   "could be identified by manually correlating information in the discharge records with
//   newspaper articles describing the accident that caused the hospitalization"; in free
//   text, "Direct identifiers such as names and addresses may not be clearly marked" and
//   information "may remain that allows identification"; "Risks to individuals can remain
//   in de-identified data. These risks include allowing inferences about individuals in
//   the data without re-identification, and impacts on groups represented in the data";
//   "redaction" is used "to describe the straightforward removal of information that is
//   identifying or otherwise sensitive".
// Not cited: NIST AI 600-1 could not be read again on 2026-12-10 for this tutorial (the
// Firecrawl allowance ran out, and nvlpubs.nist.gov is not reachable directly from the
// session), so this tutorial states nothing from it; Tutorial 1 cites it.
// Review on 2026-12-10: the two pages could not be fetched again (Firecrawl out of credits;
// genai.owasp.org and nvlpubs.nist.gov are outside the session's network), so the text was
// held to the quotes above, worded no stronger than they are.
// Re-read them when editing this tutorial.
//
// What the settings are called, and what each does, differs from tool to tool: the lesson
// describes them in general words and sends the learner to their own tool's help pages and
// their employer's policy. It names no product and makes no claim about any product.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site.

const READ = '2026-12-10';
const SRC = {
  disclosure: { title: 'OWASP Gen AI Security Project: LLM02:2025 Sensitive Information Disclosure', url: 'https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/', checked: READ },
  deid: { title: 'NIST IR 8053: De-Identification of Personal Information', url: 'https://nvlpubs.nist.gov/nistpubs/ir/2015/NIST.IR.8053.pdf', checked: READ },
};

const MADE_UP = '*The organization, people and details in this example are made up for practice.*';

// The made-up staff list behind the answer step: who does "a library assistant at our
// Eastmoor branch who started in March" fit?
const LIBRARY = 'Halvercombe Library Service';
const ROSTER = [
  ['Central', 'Library assistant', 'January'], ['Central', 'Library assistant', 'March'], ['Central', 'Library assistant', 'June'],
  ['Central', 'Library assistant', 'September'], ['Central', 'Branch manager', 'February'], ['Central', 'Outreach officer', 'March'],
  ['Central', 'Cataloger', 'May'], ['Central', 'Cataloger', 'March'],
  ['Eastmoor', 'Library assistant', 'March'], ['Eastmoor', 'Library assistant', 'August'], ['Eastmoor', 'Library assistant', 'November'],
  ['Eastmoor', 'Branch manager', 'April'], ['Eastmoor', 'Outreach officer', 'March'],
  ['Brackenfold', 'Library assistant', 'March'], ['Brackenfold', 'Library assistant', 'October'], ['Brackenfold', 'Branch manager', 'January'],
  ['Saltby', 'Library assistant', 'July'], ['Saltby', 'Branch manager', 'March'],
].map(([branch, role, started]) => ({ branch, role, started }));

const fits = (test) => ROSTER.filter(test).length;
const ROLE = 'Library assistant';
const BRANCH = 'Eastmoor';
const MONTH = 'March';

// The made-up credit union's two payment-plan options (rewrite step)
const PAUSE_MONTHS = 3;
const SPREAD_MONTHS = 12;

// The made-up survey rule in the ticket: no result for a group smaller than this
const MIN_GROUP = 5;

export const FACTS = {
  rosterSize: ROSTER.length,
  sameRole: fits((r) => r.role === ROLE),
  sameRoleAndBranch: fits((r) => r.role === ROLE && r.branch === BRANCH),
  allThree: fits((r) => r.role === ROLE && r.branch === BRANCH && r.started === MONTH),
  startedInMonth: fits((r) => r.started === MONTH),
  pauseMonths: PAUSE_MONTHS,
  spreadMonths: SPREAD_MONTHS,
  minGroup: MIN_GROUP,
};

const ROSTER_TABLE = `| Branch | Role | Started in |
|---|---|---|
${ROSTER.map((r) => `| ${r.branch} | ${r.role} | ${r.started} |`).join('\n')}`;

// The practice note for the Build it step: made up, with planted identifiers to take out
const PRACTICE_NOTE = `PRACTICE NOTE (MADE UP FOR AI SECURITY, TUTORIAL 2)
Everything below is invented: the organization, the people and every detail.
Use it to practice redacting by hand. Do not add anything real to it.

Fallowmere Advice Center - case note
File: 2026-11-penhallow-odalys-housing.docx
Written by: Jonah Tamsett, adviser, Tuesday, November 18

Odalys Penhallow (date of birth July 9, 1988, 27 Kestle Row, Fallowmere,
cell 555-0147, client number FAC-30917) came in about her landlord's
notice to leave. She is the only Tagalog-speaking parent at Wrayfold
Primary's breakfast club, and she works nights at the bakery on Harbor Street.

She has been behind on rent since her hours were cut in September and
she is being treated for depression. Her landlord, Mr. Varga, says she
must leave by January 31.

She asked for help with a letter to her landlord asking for more time and
a payment plan. Next appointment: Thursday, November 27, 2 p.m.

--
Jonah Tamsett | Housing adviser | Direct line 555-0118

THE TASK: "Help me draft a polite letter to a landlord asking for more time
and offering a payment plan for rent arrears."
`;

// The show-it piece of this tutorial, used again in Tutorial 5's team AI rules sheet
const WHAT_GOES_WHERE = `WHAT GOES WHERE
(AI Security, Tutorial 2. Fill this in from your employer's rules, not from this course.
Keep it with your checklist from Start here: you will use both in Tutorial 5.)

Date I filled this in: ____________

1. THE AI TOOLS I MAY USE FOR WORK
   Approved tool(s): ______________________________________________
   Signed in with: my work account / other: ______________________
   Who controls its settings (history, training, memory, sharing,
   connections): me / my employer / I don't know yet

2. WHAT MAY GO WHERE (my employer's words where possible)
   Kind of information                         May it go in? Which tool? Conditions?
   Public information ........................ ____________________________
   Internal (plans, schedules, how-tos) ...... ____________________________
   Confidential (contracts, budgets,
     complaints) ............................. ____________________________
   Personal details of the people we serve
     (clients, members, patients, donors) .... ____________________________
   Personal details of colleagues
     (HR, performance, health) ............... ____________________________
   Information my employer's policy lists
     as regulated ............................ ____________________________
   Passwords, sign-in codes and keys ......... Never, in any AI tool.

3. BEFORE I PASTE (every time)
   [ ] I can say the task in one sentence.
   [ ] Everything I am about to paste is needed for that task.
   [ ] Direct identifiers are out: names, addresses, email addresses,
       phone numbers, account, case or client numbers.
   [ ] Indirect identifiers are checked: job title, place, date, age,
       team, language. Could someone who knows the team tell who it is?
   [ ] Small groups are merged into bigger ones.
   [ ] Hidden parts are checked: hidden columns and sheets, comments,
       tracked changes, speaker notes, file name and properties, earlier
       emails in the thread, signatures, screenshots.
   [ ] Placeholders like [name] are used, and the key stays out of the tool.
   [ ] I redacted it myself, in my own copy, and read it once more.
   [ ] If it can't be made safe, it doesn't go in: I use the process my
       employer approved for it, or ask: ______________________

4. QUESTIONS FOR THE PERSON WHO OWNS OUR AI RULES
   1. ______________________________________________
   2. ______________________________________________
`;

export const WHAT_GOES_WHERE_DOWNLOADS = [
  { filename: 'what-goes-where.txt', label: 'what-goes-where.txt', content: () => WHAT_GOES_WHERE },
  { filename: 'practice-note-made-up.txt', label: 'practice-note-made-up.txt', content: () => PRACTICE_NOTE },
];

const whatGoesWhere = {
  slug: 'what-goes-where',
  number: 2,
  title: 'What goes where: information and AI tools',
  situation: 'A colleague asks: "The tool is approved, so I can paste the whole case file, right? I took the name out." You want to give a clear answer, and a better way to do it.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['approved tool vs personal account', 'the settings that decide what happens', 'indirect identifiers', 'only what the task needs', 'redacting by hand'],
  aws: [],
  overview: 'Which information may go into which AI tool, where your words can end up, the settings that decide it, why removing names is not enough, and how to share only what a task needs, redacted by a person before anything is pasted.',
  steps: [
    {
      id: 'where-it-goes',
      kind: 'read',
      title: 'Three kinds of tool, and where your words go',
      minutes: 6,
      body: `Tutorial 1 said that once something is in a prompt, it has left your hands. This tutorial is about **where it goes**, and how to decide what may go in.

**Three kinds of AI tool you will meet at work:**
- **The tool your employer approved.** Your employer chose it, set it up and usually signs you in with your work account. Someone at work, often IT, can see its settings, switch features off and agree terms with the company that makes it: how long conversations are kept, who can see them, whether they may be used to improve the tool.
- **A personal account.** One you signed up for yourself. The agreement is between you and the maker, under your own settings. Your employer can't see it, manage it or delete anything from it. It can look exactly like the work version, sometimes the same app from the same maker. What differs is the agreement behind it, and that doesn't show on screen.
- **A public tool with no account, or an AI feature inside another app**: a free website, a browser add-on, a phone keyboard that rewrites your text, a meeting note-taker someone invited. These are the hardest to see. Treat them as public: nothing but public information goes in until your employer says otherwise.

**Where your words can end up.** Depending on the tool and its settings, what you paste can be:
1. kept in your chat history, for anyone who can open your account;
2. kept by the company that runs the tool, for as long as its terms say;
3. used to improve or train future versions of the tool, unless that is switched off;
4. shared further, if someone makes a share link to the conversation;
5. remembered for later conversations, if the tool has a memory feature;
6. passed to other apps the tool is connected to.

OWASP, the nonprofit from Tutorial 1 that lists the main security risks of AI tools, advises the organizations that build and run them to keep clear policies on how long they keep data, how they use it and how they delete it, and to let people opt out of having their data used for training. So these are fair questions to ask of any tool, and its terms and help pages are where the answers belong. **Check** them; don't guess.

**So, before you paste, two questions:**
- *Which kind of tool is this?*
- *Is this information allowed in it, under my employer's rules?*

If the answer to either is "I don't know", the information doesn't go in yet. Ask first.`,
      sources: [SRC.disclosure],
    },
    {
      id: 'settings',
      kind: 'read',
      title: 'The settings that decide what happens',
      minutes: 6,
      body: `You don't have to trust a tool's promises about itself, or guess. Most AI tools have settings and help pages that answer the questions from the last step. Names differ from tool to tool, so look for the idea:

| Look for | What it decides | Safer for work |
|---|---|---|
| **History** | Whether your conversations are saved, and whether you can delete them | Clear what you no longer need, if your employer allows it |
| **Improve the tool**, or **training** | Whether your conversations may be used to train future versions | Off, or switched off for everyone by your employer |
| **Memory**, or **personalization** | Whether the tool keeps facts about you from one conversation to the next | Know what it remembers, and clear what shouldn't be there |
| **Sharing** | Whether a conversation can be shared by link, and who can open the link | Inside the organization only, or not at all |
| **Connections**: apps, files, email | What else the tool can read, and act on | Only what your work needs |
| **Who controls it** | Whether you or your employer set each of the above | Know which is which |

**Three things people often get wrong:**
- **"Training off" doesn't mean nothing is kept.** How long a conversation is kept (**retention**) and whether it is used for training are separate questions, with separate answers. Check both.
- **Deleting a chat from your list may not delete it everywhere.** The tool's help pages say what deleting does, and how long it takes. Read them; don't assume.
- **Your employer's settings may override yours.** In an approved tool, IT may have fixed some settings for everyone. That is usually good news: someone checked.

**Two limits of any setting:**
- A good setting in a personal account doesn't turn it into the approved tool. The agreement behind the account matters more than any switch you can see.
- Settings decide what the *tool* does with your words. They can't undo what *you* chose to paste. The safest information is the information that never went in.

Tutorial 1's Build it step had you find some of these settings. This time, note **who controls each one**: you will need that for your what-goes-where sheet at the end of this tutorial.`,
      sources: [SRC.disclosure],
    },
    {
      id: 'names-are-not-enough',
      kind: 'read',
      title: 'Removing names is not enough',
      minutes: 7,
      body: `The most common mistake: thinking that taking out the name makes it safe.

A report by NIST, the US standards agency, on **de-identification** (taking personal information out of data) sorts the details that point to a person into two kinds:
- **Direct identifiers** point to one person on their own: a name, an address, an email address, a phone number, an account, client or case number.
- **Indirect identifiers** (the report's main word is **quasi-identifiers**) don't identify anyone on their own, but can be combined and *linked* with other information until only one person fits: a job title, a town, a date, an age, a team, a language someone speaks.

Take an ordinary note: *"A library assistant at our Eastmoor branch who started in March has raised a complaint about her manager."* No name. But how many library assistants work at Eastmoor, and how many of them started in March? Often just one. Everyone who works there knows who it is, and now so does her manager. You will count it yourself in a few steps.

**Re-identification** is working out who a "nameless" record is about. NIST describes it happening by **linking**: matching what is left with something else that does have names. Its example: hospital records with the names taken out could be matched, by hand, to newspaper stories about the accidents that put those people in hospital. At work, a colleague's memory or a staff directory is often enough.

**Free text is the hardest.** In a table, names sit in a column you can delete. In notes, emails and case files they hide anywhere: mid-sentence, in a nickname, in a signature, in "her son's school". NIST notes that in free text, names and addresses may not be clearly marked, and that something can remain that still identifies the person after the obvious items are gone.

**A small group is a person.** NIST also warns that risks remain even when nobody is re-identified: inferences about the people in the data, and harm to groups in it. If a group is small enough, what is true of the group is true of each person in it. "Both people on the night shift said they felt unsafe" tells their supervisor exactly who said it.

**What helps:**
- **Generalize**: "in their thirties", not the age; "this fall", not the date; "a small branch", not its name.
- **Merge small groups** into bigger ones before you share anything about them.
- **Use placeholders** like [client] or [site], and keep the list of who is who out of the AI tool.
- **Ask: could someone who knows this team tell who it is?** If yes, it isn't anonymous yet.`,
      sources: [SRC.deid],
    },
    {
      id: 'only-what-is-needed',
      kind: 'read',
      title: 'Share only what the task needs, and redact it yourself',
      minutes: 7,
      body: `Two habits do most of the work.

**1. Only what the task needs.** Before you paste, say the task in one sentence: *"Help me write a letter explaining our payment-plan options."* Then ask of every detail: does the AI need this to do that? A letter about payment plans needs the options and the right tone. It doesn't need the client's name, date of birth, account number or health. OWASP's advice on sensitive information is to give access only to the data that is necessary for the task. The same rule works for a prompt.

Ways to need less:
- **Describe instead of pasting**: "a long-standing member who has missed two payments after a difficult few months" is enough for a draft.
- **Paste one part, not the file**: the paragraph you need, or the one column of comments, not the whole export.
- **Ask for a template**: "write it with [name] and [amount] where they go", then fill them in yourself, outside the tool.

**2. Redact it yourself, before you paste.** To **redact** is to take out what must not be shared. Do it yourself, in your own copy, before anything goes into an AI tool. Asking the AI to "remove the private details" means pasting them first.

Where private details hide in files:
- **Hidden parts**: hidden columns and sheets in a spreadsheet, comments, tracked changes, speaker notes in slides.
- **File details**: the file name, the author and other properties, a folder path in a header or footer.
- **What came along**: earlier messages below an email, a signature with a direct phone number, another person's reply in the thread.
- **Pictures**: a screenshot that shows a name in a browser tab, a notification, or someone else's chat.
- **Black boxes**: a shape drawn over text in a document can leave the text underneath, ready to be copied. Use your software's own redaction feature, or retype a safe version.

Tools that find and blank out personal details automatically can help, but they miss things, especially in free text. **A person reads the redacted version once more, top to bottom, before it is pasted.**

**When it can't be made safe, it doesn't go in.** Some tasks need the private part: a reply about this client's own case, an answer to this patient's own question. Those go through the tool and the process your employer approved for that kind of information, or they are done without AI. Your employer's rules decide which. When you aren't sure, ask the person who owns them.`,
      sources: [SRC.disclosure, SRC.deid],
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself: what goes where',
      minutes: 6,
      questions: [
        {
          q: 'Your employer approved an AI tool for work. A colleague uses the same maker\'s app on a personal account, "because it\'s the same thing". What is different?',
          options: [
            'Nothing: the same app works the same way',
            'The agreement behind it: your employer\'s terms and settings don\'t cover a personal account, and your employer can\'t see or manage it',
            'Only that the personal account is faster',
            'The personal account is safer, because only your colleague uses it',
          ],
          answer: 1,
          explain: 'The screen can look identical. What differs is who agreed what with the maker, and who can manage, check and delete what went in. Work information goes into the account your employer approved.',
        },
        {
          q: 'In a tool\'s settings, "Use my conversations to improve the tool" is off. What does that tell you?',
          options: [
            'Nothing you type is kept anywhere',
            'The tool is now approved for confidential work',
            'Your conversations aren\'t used for training, but how long they are kept is a separate question',
            'You can paste anything you like',
          ],
          answer: 2,
          explain: 'Training and retention are separate. A conversation can be kept for a time even when it is never used for training. Check both, and your employer\'s rules still decide what may go in.',
        },
        {
          q: 'Which of these is an **indirect** identifier: one that doesn\'t point to a person on its own, but can when combined with others?',
          options: [
            'The member\'s full name',
            'The member\'s account number',
            'The member\'s email address',
            'The town the member lives in',
          ],
          answer: 3,
          explain: 'A town fits many people. Add a job title, an age and a date, and it may fit only one. A name, an account number and an email address point to one person on their own: they are direct identifiers.',
        },
        {
          q: 'You paste a full case note into the approved tool and ask it to "remove every name and personal detail" so you can share the result. What is the problem?',
          options: [
            'The private details went into the tool before anything was removed',
            'The AI may remove too little, but that is the only problem',
            'Nothing: the tool is approved, so anything goes',
            'The note may be too long for the tool',
          ],
          answer: 0,
          explain: 'Redaction is done by a person, in their own copy, before pasting. Asking the AI to do it means the details have already gone in, and you still have to check what it missed.',
        },
        {
          q: 'A survey summary says: "The two people in Payroll both rated their manager poorly." No names. What is wrong with sharing it?',
          options: [
            'Nothing: nobody is named',
            'A group of two is two people: each one can be identified, so small groups should be merged before sharing',
            'It should name them, to be clear',
            'Survey ratings may never be shared',
          ],
          answer: 1,
          explain: 'What is true of a tiny group is true of each person in it. Merge small groups into bigger ones, or leave them out, before anything about them is shared.',
        },
        {
          q: 'You want themes from the comments column of a staff-survey spreadsheet. What is the best first move?',
          options: [
            'Paste the whole spreadsheet: the AI will ignore what it doesn\'t need',
            'Use a public AI website with no account, so nothing is linked to you',
            'Copy only the comments into a new file, read them for names and telling details, then use the approved tool',
            'Ask the AI to skip the column with names in it',
          ],
          answer: 2,
          explain: 'Only what the task needs, redacted by a person first. The whole spreadsheet would bring names, teams and hidden columns along; a public website is not the approved tool.',
        },
      ],
    },
    {
      id: 'count-who-fits',
      kind: 'answer',
      title: 'Count it: who does a "nameless" note fit?',
      minutes: 6,
      body: `A manager at ${LIBRARY} wants to paste this note into an AI tool, to help word a reply: *"A library assistant at our ${BRANCH} branch who started in ${MONTH} has raised a complaint about her manager."* There is no name in it. Here is the whole staff list, ${FACTS.rosterSize} people.

${MADE_UP}

${ROSTER_TABLE}`,
      questions: [
        {
          q: `If the note said only "a staff member who started in ${MONTH}", how many people could it be about?`,
          answer: FACTS.startedInMonth,
          unit: 'people',
          hint: `Count every row that says ${MONTH}, whatever the branch or role.`,
          explain: `${FACTS.startedInMonth}. On its own, the month fits many people. That is what makes it an indirect identifier: harmless alone, telling in company.`,
        },
        {
          q: 'How many library assistants are there, at any branch?',
          answer: FACTS.sameRole,
          unit: 'people',
          explain: `${FACTS.sameRole}. The job title alone still fits many people.`,
        },
        {
          q: `How many library assistants work at ${BRANCH}?`,
          answer: FACTS.sameRoleAndBranch,
          unit: 'people',
          explain: `${FACTS.sameRoleAndBranch}. Two indirect identifiers together, and the crowd is already small.`,
        },
        {
          q: `How many library assistants at ${BRANCH} started in ${MONTH}?`,
          answer: FACTS.allThree,
          unit: 'people',
          explain: `${FACTS.allThree}. Three details that are harmless one by one point to one person together. Everyone at ${BRANCH} would know who complained. A safe version for the AI tool: "A staff member has raised a complaint about their manager. Help me word a reply that thanks them and explains the next steps."`,
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: the "anonymized" note',
      minutes: 8,
      body: MADE_UP,
      task: `Sana leads a team at Larchway Family Support, a made-up charity. Its rules allow staff notes in the approved AI tool, and she asked it to **anonymize** a note about a staff member's concern, so she can share it with the wider management group. Here is the tool's version, **written in advance for this lesson**. It looks careful, and **four lines are wrong**. Mark them and choose why each one is wrong.`,
      reasons: ['Still points to one person', 'Shares a health detail the group doesn\'t need', 'Claims more than it can know'],
      lines: [
        { text: 'Summary for the management group (names removed):' },
        { text: 'A staff member has raised a concern about how new cases are shared out across the team.' },
        { text: 'As the only Portuguese-speaking caseworker at the Eastgate office, she has been given most of the new referrals since the spring.', wrong: true, reason: 0, explain: 'No name, but "the only Portuguese-speaking caseworker at the Eastgate office" is one person. A role, a place and a language are indirect identifiers, and here they add up to a name. "A caseworker" is enough for the management group.' },
        { text: 'She has also been working reduced hours since she came back from medical leave in September.', wrong: true, reason: 1, explain: 'Health information is among the most sensitive kinds, and the management group doesn\'t need it to look at how cases are shared out. It also helps identify her. Leave it out.' },
        { text: 'The concern is that the workload is uneven, and a review of how referrals are assigned has been requested.' },
        { text: 'Raised in her one-on-one on October 14; a follow-up is booked with her and her manager, R. Quenby, on extension 2241.', wrong: true, reason: 0, explain: 'The date of a one-on-one, the manager\'s name and an extension number together point straight to her. They are also details about a second person. The group needs the concern, not the diary entry.' },
        { text: 'This text is now fully anonymous and safe to share with anyone or paste into any AI tool.', wrong: true, reason: 2, explain: 'The tool can\'t know who will read the text, what they already know, or what your employer allows in other tools. Whether a text identifies someone depends on the reader: here, every manager who knows the team would know who it is.' },
        { text: 'Suggested next step: look at how new referrals are shared across the whole team.' },
      ],
      success: 'An AI tool can take out names. It can\'t know what the readers already know. That check, "could someone who knows this team tell who it is?", is a person\'s job.',
    },
    {
      id: 'ask-for-less',
      kind: 'rewrite',
      title: 'Write it: a request that shares only what is needed',
      minutes: 8,
      body: `Dario works at Wrenmouth Credit Union, a made-up credit union. He wants help with a letter, and he is about to paste the request below into the approved AI tool. The letter only needs to explain the credit union's two payment-plan options: **pause payments for up to ${PAUSE_MONTHS} months**, or **spread the missed amount over the next ${SPREAD_MONTHS} months**.

${MADE_UP}`,
      target: 'en',
      source: 'Here\'s everything on our member Tobiah Fenwright so you have the full picture: date of birth May 2, 1979, 14 Pebbleridge Road, member number 50817734, joint account with his wife Maren. He missed his March and April loan payments after a hospital stay for his heart condition, and he\'s worried. Call notes from his last three calls attached. Can you write him a letter about our payment-plan options?',
      task: `Rewrite Dario's request so it shares only what the task needs. Your request should:
- say the **task** (draft a letter);
- use a **placeholder** for the name, such as [name], or say "the member";
- describe the situation in **general words** (missed payments), with no name, date of birth, address, member number, second person or health detail;
- include the **two payment-plan options**;
- ask for a **tone** (for example kind and plain).`,
      minWords: 30,
      mustUse: [
        { any: ['write*', 'draft*', 'prepare*', 'compose*', 'creat*', 'put together'], label: 'the task (draft a letter)' },
        { any: ['[name]', '[name', '[member', '[first name]', '[client', 'the member', 'a member', 'this member', 'our member', 'the customer', 'a customer', 'placeholder*'], label: 'a placeholder for the name, or "the member"' },
        { any: ['miss*', 'behind', 'arrears', 'late', 'overdue', 'unpaid'], label: 'the situation, in general words (missed payments)' },
        { any: ['paus*', 'payment holiday', 'break from payments', 'on hold', 'defer*', 'suspend*', 'freez*'], label: `the first option (pause for up to ${PAUSE_MONTHS} months)` },
        { any: ['spread*', `${SPREAD_MONTHS} months`, 'twelve months', 'over a year', 'over the next year'], label: `the second option (spread over ${SPREAD_MONTHS} months)` },
        { any: ['kind*', 'plain*', 'warm*', 'friendly', 'supportive', 'gentle', 'reassur*', 'simple', 'clear', 'empath*', 'calm*', 'respectful', 'compassion*', 'caring'], label: 'the tone' },
      ],
      avoid: [
        { any: ['tobiah', 'fenwright'], why: 'Leave the member\'s name out: use [name] and fill it in yourself, outside the tool.' },
        { any: ['1979', '2 may', 'may 2', 'pebbleridge', '50817734'], why: 'The date of birth, address and member number are direct identifiers, and the letter doesn\'t need any of them.' },
        { any: ['maren', 'wife', 'joint account'], why: 'Details about a second person (the joint account holder) have no place in this request.' },
        { any: ['heart', 'hospital', 'cardiac'], why: 'Health details are among the most sensitive kinds of information, and a letter about payment options doesn\'t need them. "A difficult few months" is enough.' },
        { any: ['notes attached', 'see attached', 'attached are', 'attached is', 'i have attached', 'i\'ve attached', 'attaching'], why: 'Don\'t attach the call notes: the letter doesn\'t need them, and they are full of private details.' },
      ],
      model: `Please draft a short, kind letter in plain English to a credit union member. The member has missed two loan payments after a difficult few months and is worried. Explain our two payment-plan options: pausing payments for up to ${PAUSE_MONTHS} months, or spreading the missed amount over the next ${SPREAD_MONTHS} months, and invite them to call us to choose. Write [name] where the name goes; I will fill it in.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: themes from the staff survey',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**From Noor,** the HR coordinator at Corvane Freight (a made-up logistics firm): "The staff survey is in. Can you help me get themes out of the comments with our approved AI tool? I was going to upload the whole export." The firm's rules allow staff information in the approved tool for HR work, **only what the task needs**, and its survey rule says no result is shown for a group of fewer than ${MIN_GROUP} people.`,
      start: 'export',
      nodes: {
        export: {
          text: 'The export has one row per person: name, depot, shift, team, three ratings and a comments box. What goes into the tool?',
          choices: [
            { label: 'All of it: the tool is approved, and more context gives better themes', explain: 'Approved doesn\'t mean everything goes in. The themes come from the comments; names, depots and shifts aren\'t needed for that, and the rules say only what the task needs.' },
            { label: 'All of it, with a request to ignore the name column', explain: 'The names would already be in the tool. Asking it to ignore them doesn\'t take them back out.' },
            { label: 'Only the comments, copied into a new file', to: 'read', explain: 'The task is themes from the comments, so the comments are all it needs. A new file also leaves the hidden columns and the file\'s details behind.' },
          ],
        },
        read: {
          text: 'Before pasting, Noor reads the comments. Most are general. A few are not: "As the only night-shift forklift driver at Dunmere, I get blamed for every late load", and one names a supervisor. What now?',
          choices: [
            { label: 'Paste them as they are: the comments are what the survey is for', explain: '"The only night-shift forklift driver at Dunmere" is one person, and a named supervisor is a second. The tool doesn\'t need either to find a theme.' },
            { label: 'Delete every comment that mentions a person', explain: 'That throws away feedback people trusted the survey with. Most of it can be kept, generalized.' },
            { label: 'Generalize those few by hand, for example [role], [site], [supervisor], then read the whole file once more', to: 'report', explain: 'The point of each comment stays, and the details that identify people go. A second read catches what the first one missed.' },
          ],
        },
        report: {
          text: `The approved tool finds five themes, and Noor checks them against the comments. Her manager asks for the results "broken down by depot and shift" for all supervisors. The night shift at Dunmere has two people. What goes in the report?`,
          choices: [
            { label: 'The breakdown as asked, with the night shift\'s two comments quoted under it', to: 'exposed' },
            { label: `The themes, with every group under ${MIN_GROUP} people merged into "other sites and shifts", read by Noor before it goes out`, to: 'done', explain: `It follows the survey rule, and nobody can work out who said what.` },
          ],
        },
        exposed: {
          text: 'The Dunmere supervisor reads two comments from a shift of two people and knows who wrote which. Next year, nobody on that shift answers honestly. A small group is a person. Start the ticket again and merge the small groups.',
          end: 'retry',
        },
        done: {
          text: 'The supervisors get the themes, and nobody can tell who said what. **What made it work:** only the comments went in, the telling details were generalized by hand before pasting, a person checked the result, and the small groups were merged before anything was shared.',
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'as2-accounts', front: 'Approved tool vs personal account', back: 'Approved: your employer chose it, set it up and agreed terms with its maker, usually with your work sign-in. Personal: your own agreement, which your employer can\'t see, manage or clean up. They can look identical.', tags: ['tools'], difficulty: 'easy' },
        { id: 'as2-places', front: 'Where can what you paste end up?', back: 'Your chat history, the maker\'s servers for as long as its terms say, training for future versions (unless off), a share link, the tool\'s memory, and apps the tool is connected to.', tags: ['tools'], difficulty: 'medium' },
        { id: 'as2-retention', front: 'Retention vs training', back: 'Retention: how long a conversation is kept. Training: whether it is used to improve future versions. Separate settings, separate answers. "Training off" doesn\'t mean nothing is kept.', tags: ['settings'], difficulty: 'medium' },
        { id: 'as2-control', front: 'Who controls a setting?', back: 'You, or your employer. In an approved tool, IT may fix some settings for everyone. Know which is which before you rely on one.', tags: ['settings'], difficulty: 'easy' },
        { id: 'as2-direct', front: 'Direct identifier', back: 'A detail that points to one person on its own: a name, an address, an email address, a phone number, an account, client or case number.', tags: ['identifiers'], difficulty: 'easy' },
        { id: 'as2-indirect', front: 'Indirect identifier (quasi-identifier)', back: 'A detail that doesn\'t identify anyone alone but can when combined: a job title, a town, a date, an age, a team, a language.', hint: 'NIST\'s word is quasi-identifier', tags: ['identifiers'], difficulty: 'medium' },
        { id: 'as2-reid', front: 'Re-identification', back: 'Working out who a "nameless" record is about, often by linking what is left with something that has names: a directory, a news story, a colleague\'s memory.', tags: ['identifiers'], difficulty: 'medium' },
        { id: 'as2-small', front: 'Why merge small groups?', back: 'What is true of a tiny group is true of each person in it. "Both people on the night shift..." names them both.', tags: ['identifiers'], difficulty: 'medium' },
        { id: 'as2-needed', front: 'Only what the task needs', back: 'Say the task in one sentence, then keep only the details the AI needs for it. Describe instead of pasting; paste one part, not the file; ask for a template with [placeholders].', tags: ['habits'], difficulty: 'easy' },
        { id: 'as2-redact', front: 'Who redacts, and when?', back: 'A person, in their own copy, before anything is pasted. Asking the AI to remove private details means pasting them first. Then read it once more, top to bottom.', tags: ['habits'], difficulty: 'medium' },
        { id: 'as2-hidden', front: 'Where private details hide in files', back: 'Hidden columns and sheets, comments, tracked changes, speaker notes, file names and properties, earlier emails in a thread, signatures, screenshots, and text under a drawn black box.', tags: ['habits'], difficulty: 'hard' },
        { id: 'as2-cant', front: 'A task needs the private part. Now what?', back: 'It doesn\'t go into a general AI tool. Use the tool and process your employer approved for that information, or do it without AI. When unsure, ask the person who owns the rules.', tags: ['habits'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: redact a made-up note, and fill in your what-goes-where sheet',
      minutes: 25,
      body: `Do this in **the AI tool your employer approved**, and only with the **made-up** practice note below. Put nothing real into the tool, and change no setting your employer manages. If you don't have an approved tool yet, do steps 1 to 3 and 5, and keep step 4 for later.

Download both files: the practice note (every name and detail in it is invented) and your what-goes-where sheet.

1. **Say the task.** The practice note ends with the task in one sentence. Read it first.
2. **Redact by hand, in your own copy** (a text editor or a document, not the AI tool):
   - take out every **direct identifier**: names, the date of birth, the address, phone numbers, the client number;
   - check every **indirect identifier**: the school, the language, the street, the workplace, the dates. Keep only what the task needs, and generalize the rest;
   - look at **what came along**: the file name, the signature, the details about a second person;
   - leave out anything about **health** that the task doesn't need;
   - use **placeholders** such as [landlord] or [amount] where a detail must go back in later.
3. **Read it once more, top to bottom**, and ask: *could someone who knows this person tell who it is?* If yes, generalize again.
4. **Use only the redacted version** in the approved tool, and ask for the task. Read the answer: did the tool guess anything back, such as a name, a place or a detail you took out? Write down what you noticed. Then clear the conversation if your employer allows it.
5. **Fill in your what-goes-where sheet** from your employer's rules, not from this course. Where you don't know an answer, write it as a question at the bottom, and send it to the person on your Start here checklist who owns the AI rules.
6. **If you lead a team:** list the kinds of file your team shares most (spreadsheets, case notes, slides, email threads) and, for each, where private details could hide: hidden columns and sheets, comments, tracked changes, speaker notes, file properties, earlier emails. Open nothing real for this; the list is so the team knows where to look.

Keep the sheet with your Start here checklist. Tutorial 5 turns them into your team's one-page AI rules sheet.

**Learn more.** For the classes of information most employers use, and why a person reviews every draft, see Tutorial 5 of [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com). For cloud storage, sharing links and who can open what, see Tutorial 5 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). For working carefully with tables of data, from what each row is about to summaries that don't mislead, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: WHAT_GOES_WHERE_DOWNLOADS,
      checklist: [
        'I redacted the made-up practice note by hand, in my own copy, before it went anywhere',
        'I read the redacted version once more and asked whether someone could still tell who it is',
        'I used only the redacted version in the approved tool, and checked whether it guessed anything back',
        'I filled in my what-goes-where sheet from my employer\'s rules, and sent my open questions to the person who owns them',
      ],
    },
  ],
};

export default whatGoesWhere;
