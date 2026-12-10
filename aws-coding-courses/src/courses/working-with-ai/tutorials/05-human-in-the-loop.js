// Tutorial 5: human in the loop. What the AI drafts and what a person decides; the
// company's rules come first; four data classes in plain words (public, internal,
// confidential, regulated) and what never goes into an AI tool; the approved tool versus
// a personal account; and a review before anything leaves the team. Practice: a quiz, a
// sorting quiz on the data classes, check an AI-drafted reply to a tenant that promises
// what the organization can't promise and leaks two details (spot), rewrite that reply,
// a work ticket where a manager asks to "just let the AI send the replies", a reply to
// that manager (rewrite), and flashcards. Build it: draft a reply you write often, on a
// made-up case, in the tool your employer approved, and review it with the checklist
// (a download, reused in Tutorial 6's use case).
//
// Outside facts: none. On 2026-12-10 the pages this tutorial would have cited (OWASP's
// LLM02:2025 Sensitive Information Disclosure and LLM06:2025 Excessive Agency on
// genai.owasp.org, NIST AI 600-1 on nvlpubs.nist.gov) could not be reached from the
// session that wrote it, so the text states nothing that needs them: the four data
// classes are the course's own plain-words labels (the lesson says names vary and the
// employer's policy wins), what an employer can agree with a tool's maker is said as
// what can be checked, not as any product's terms, and no law is named. If you add a
// fact from a standard or a vendor page, read the page on the day and cite it in the
// step's sources.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site. No
// figures are computed here, so the tutorial exports no FACTS.

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

// The made-up housing trust's case, used by the check-the-AI step and the rewrite after it
const TRUST = 'Plumhollow Housing Trust';
const TENANT = 'Ms. Talbot';
const VISIT = 'Thursday between 8 a.m. and 12 noon';
const DECIDE_DAYS = 10;
const TEAM = 'Tenancy Team';

const DRAFT = [
  { text: `Dear ${TENANT}, I'm sorry you have been without heating since Monday, and thank you for reporting it.` },
  { text: `A heating technician will visit on ${VISIT}.` },
  { text: 'We guarantee your heating will be fully working by Thursday evening.', wrong: true, reason: 0, explain: 'Nobody knows yet what the fault is or how long the repair will take, so nobody at the trust can promise a time. She will plan around a promise in writing, and the trust may not be able to keep it. Say when the technician comes, and that you will keep her updated.' },
  { text: 'Your neighbor in Apartment 4 reported the same fault last week, so it is probably the building\'s boiler.', wrong: true, reason: 1, explain: 'Another tenant\'s report is that tenant\'s information. It came from the case notes pasted into the tool, and it must not go to anyone else. The guess about the boiler is not the trust\'s to make before the technician has looked either.' },
  { text: 'Between us, Brackenmoor Heating has had several complaints this year, and we are reviewing their contract.', wrong: true, reason: 1, explain: 'An internal matter about a contractor is confidential: it stays inside the team. "Between us" in a letter to a tenant is a sure sign that something private got into the draft.' },
  { text: 'To make up for it, we will refund one month\'s rent.', wrong: true, reason: 0, explain: `Compensation is decided by the ${TEAM}, case by case. Staff don't promise any amount, and neither can an AI draft sent in their name. Tell her how to ask for it.` },
  { text: `You can ask for compensation, and the ${TEAM} will decide within 5 working days.`, wrong: true, reason: 2, explain: `The trust's rule is ${DECIDE_DAYS} working days, not 5. A number that is close to the real one is the easiest kind of mistake to miss.` },
  { text: 'If the visit has to move, we will call you to rebook.' },
  { text: 'If you need anything before then, call the repairs line on the number in your tenant handbook.' },
];

const REVIEW = `BEFORE IT LEAVES THE TEAM
A review checklist for anything an AI tool drafted
(Working with AI to Level Up Your Career, Tutorial 5)

My employer's rules (fill these in once, from the policy, not from memory)
- The AI tool(s) we are allowed to use: ______________________
- Where the AI policy lives: ______________________
- What may go into the tool: ______________________
- What never goes in: passwords and codes, ______________________
- Who to ask when I'm not sure: ______________________
- Who to tell if something went in that shouldn't have: ______________________

Before anything goes in
[ ] Is this the approved tool, signed in with my work account?
[ ] Is everything I'm about to paste allowed in it?
    Public: yes. Internal: if the policy allows. Confidential or regulated:
    only if the policy approves this tool for it. Passwords: never.
[ ] Could I use roles and placeholders instead? ("the client", "[amount]")

Before anything leaves the team (read the whole draft, every time)
[ ] Facts: every name, date, figure and rule matches its source.
[ ] Promises: it commits us to nothing we can't do (money, dates,
    exceptions, outcomes). If a decision is someone else's, it says so.
[ ] Private details: nothing about another person, nothing internal,
    nothing the reader shouldn't see.
[ ] Reader: it is written for the person who will read it.
[ ] Tone: I would be happy to sign it.
[ ] Decision: a person decided this, and I know who. (Usually me.)

What stays with a person
- Anything that spends money or makes an exception to the rules
- Anything about a person: hiring, eligibility, complaints, health,
  performance, a member's or client's own situation
- Anything I can't check

AI drafts. A person reviews. A person decides.
`;

const humanInTheLoop = {
  slug: 'human-in-the-loop',
  number: 5,
  title: 'Human in the loop: AI drafts, people decide',
  situation: 'Your team uses an AI tool more every week, and your manager wants one clear answer: what can go into it, what it may do on its own, and who checks before anything leaves the team.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['what stays a person\'s decision', 'the company\'s AI rules', 'data classes', 'approved tools', 'review before sending'],
  aws: [],
  overview: 'What an AI tool can draft and what a person must decide, why your employer\'s rules come first, four classes of information in plain words and what never goes into an AI tool, why the approved tool and not your personal account, and a review that catches the wrong promise and the leaked detail before anything leaves the team.',
  steps: [
    {
      id: 'drafts-and-decisions',
      kind: 'read',
      title: 'AI drafts, a person decides',
      minutes: 6,
      body: `**Human in the loop** means a person reviews and decides before anything an AI tool produced is used or leaves the team. The AI does the first draft; a person stays in the loop, with the final say.

The split is simple to remember:

- **The AI drafts.** A first version of a reply, a summary of a long thread, three ways to say something hard, a table from messy notes, a checklist. Work that a person will read before it counts.
- **A person decides.** Anything that **commits the organization** (money, a deadline, an exception to the rules, a promise about what will happen). Anything **about a person**: hiring, eligibility, a complaint, someone's health, performance or money troubles. Anything that **leaves the team** with the organization's name on it. And anything **you can't check**.

**Why a person, every time?** Tutorial 1 showed that an AI answer is a prediction, not a looked-up fact, and that it can be wrong in a calm, confident voice. It also doesn't know what your organization can promise, what happened in the last meeting, or who is allowed to see what. A person does. And when something goes wrong, "the AI wrote it" is not an answer a customer, a member, a patient or your manager will accept. Your name is on what you send.

**What a review is, and what it isn't.** A review is reading the whole draft and checking it, not glancing at it. Each time, look for four things:

1. **Facts**: every name, date, figure and rule matches its source.
2. **Promises**: it commits you to nothing you can't do. If a decision belongs to someone else, it says so.
3. **Private details**: nothing about another person, nothing internal, nothing this reader shouldn't see.
4. **Reader and tone**: it is written for the person who will read it, and you would sign it.

**The quiet risk: approving on autopilot.** When the drafts are usually good, people start to skim and click send. Tutorial 2 called this over-relying on the tool. The rare draft with a wrong promise or a leaked detail looks just like the good ones. That is why the check is the same every time, however good the last ten drafts were.

Keeping a person in the loop doesn't make AI slow. It makes it safe to use for real work: the AI saves the writing time, and the person spends a few minutes on the part only a person can do.`,
    },
    {
      id: 'company-rules',
      kind: 'read',
      title: 'Your employer\'s rules come first',
      minutes: 5,
      body: `Everything in this course is a careful habit. Your employer's rules are the rules. Where they differ, **your employer's rules win**.

**Where to find them.** Organizations put AI rules in different places. Look for:
- an **AI policy** or **AI guidance** page on the intranet;
- an **acceptable use policy** (the rules for computers, email and software at work);
- a **data handling** or **information classification** policy: what kinds of information exist and who may see each;
- a list of **approved tools**, often from IT.

**What to find out.** Write the answers down; you will use them in this tutorial's Build it step:
1. Which AI tools may I use for work, and how do I sign in to them?
2. What information may go into them, and what never may?
3. Does a person have to review AI output before it is sent, published or used for a decision? Who?
4. Do I have to say when something was drafted with AI? (Some organizations ask for that.)
5. Who do I ask when I'm not sure, and who do I tell if something went in that shouldn't have?

**If there is no policy yet.** Ask your manager or IT which tool and which information are allowed, before you use one for work. Until you have an answer, use only **public** information. Saying "I wasn't sure, so I asked" is always a good look.

**If something went wrong.** If you pasted something into an AI tool that shouldn't have gone in, say so straight away to the person your policy names (often IT, the privacy team or your manager). Telling them quickly gives them the most options. Trying to hide it leaves them none.

This course is not legal advice, and it doesn't replace your employer's policy. It teaches the questions to ask and the habits that keep you on the right side of the answers.`,
    },
    {
      id: 'data-classes',
      kind: 'read',
      title: 'Four kinds of information, and what never goes in',
      minutes: 7,
      body: `Before you paste anything into an AI tool, ask: **what kind of information is this?** Many employers sort information into classes. The names vary (your policy's list is the one that counts), but most come down to four:

- **Public**: already published, or meant for anyone. A job advert, a press release, the opening hours on the website, a public report.
- **Internal**: for people inside the organization, and would do little harm if it got out by accident. The team schedule, an all-staff announcement, an internal how-to.
- **Confidential**: would harm the organization or a person if it got out. A budget before it is approved, the terms of a contract, a grant application before it is sent, plans for a reorganization, a complaint and the notes about it.
- **Regulated**: information that a law, a regulation or a contract puts special rules on. Health details, payment card numbers, government ID numbers and bank details are the usual examples. Your policy lists which rules apply where you work.

Personal information (anything about an identifiable person: a customer, a member, a patient, a donor, a colleague) is usually treated as confidential at least, and is often regulated.

**What never goes into an AI tool:**
- **Passwords, sign-in codes and keys.** Not in an AI tool, not anywhere but the sign-in page they belong to.
- **Regulated information**, unless your policy approves that exact tool for that exact information.
- **Confidential or personal information in any tool your employer hasn't approved for it.**

**When you're not sure, treat it as the higher class.** If something might be confidential, handle it as confidential until you know.

**Make it safe instead of leaving it out.** Most tasks don't need the private part:
- replace names with roles: "the client", "Member A", "the supplier";
- replace figures and IDs with placeholders: "[amount]", "[account number]";
- describe the situation instead of pasting the file: "a member asks to pause their membership for health reasons" says enough;
- or make up a realistic example with the same shape.

**Watch what you paste with it.** The private detail is often not in the part you wanted help with, but in what came along: an email thread with another customer's reply in it, case notes that mention a neighbor, a spreadsheet with a hidden column. Paste only what the task needs.`,
    },
    {
      id: 'approved-tools',
      kind: 'read',
      title: 'The approved tool, not your personal account',
      minutes: 5,
      body: `An **approved tool** is one your employer has chosen for work, set up, and told you to use, usually with your work sign-in. A **personal account** is one you signed up for yourself, at home or on your phone.

They can look the same. The difference is **who agreed what with the tool's maker**:

- **Before approving a tool, an employer can check and agree** how long what you type is kept, who at the maker can see it, where it is stored, whether it may be used to improve the tool, and how to delete it. Often the employer's IT or security team can also see how the tool is used, and switch off a feature that isn't safe for your work.
- **A personal account is your own agreement**, not your employer's. Your employer can't see it, can't vouch for what happens to what you put in, and can't delete it later. Work information typed there has left the organization.

So the rule is short: **work information goes only into the tool your employer approved for it.** Not your personal account, not a free tool a colleague recommended, not a browser add-on or a phone app that "helps with email".

Three more habits:
- **Don't take the tool's word for it.** A chat window that says "this conversation is private" is making a claim. Your employer's policy, not the tool, tells you what is safe.
- **Check the extras.** Some tools join meetings, read your inbox or connect to shared drives. Each of those sees more information. Use them only if your policy allows that feature, and switch off what you don't need.
- **Approved doesn't mean unreviewed.** The approved tool can still be wrong. Its drafts still get the review from the first step, before anything leaves the team.

**Leaving the team** is the moment that matters most. An email to a client, a reply to a member, a post on the website, a report to the board, a letter to a supplier: once it is out, it can't be taken back. Inside the team, a draft is just a draft. That is where the review happens.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'What does **human in the loop** mean at work?',
          options: [
            'The AI checks its own work before sending it',
            'A person reviews and decides before AI output is used or leaves the team',
            'A person types every request into the AI tool',
            'The AI asks a person for help when it gets stuck',
          ],
          answer: 1,
          explain: 'The AI drafts; a person reviews the draft and makes the decision, before anything is used or sent.',
        },
        {
          q: 'Which of these should stay a person\'s decision, however good the AI draft is?',
          options: [
            'The wording of a first draft',
            'A summary of a long document for your own reading',
            'Ideas for the team\'s next social event',
            'Whether a customer gets a refund outside the usual rules',
          ],
          answer: 3,
          explain: 'A refund outside the rules spends money and makes an exception: it commits the organization. The AI can draft the reply; a person decides.',
        },
        {
          q: 'A colleague says: "The AI is right nearly every time, so I skim and click send." What is the problem?',
          options: [
            'A skim is not a review: the rare wrong promise or leaked detail goes out under their name',
            'Nothing: if it is usually right, a skim is enough',
            'They should ask the AI to review its own draft instead',
            'They should let the AI send it directly, to save a step',
          ],
          answer: 0,
          explain: 'The bad draft looks just like the good ones. The same full check, every time, is what catches it.',
        },
        {
          q: 'Your employer approved one AI tool. Your personal AI account feels faster. Can you use it for an email that includes a client\'s details?',
          options: [
            'Yes, if you delete the chat afterwards',
            'Yes, because the client will never know',
            'No: work information goes only into the tool your employer approved for it',
            'Yes, if the tool says the chat is private',
          ],
          answer: 2,
          explain: 'Your employer has no agreement with the maker of your personal account and can\'t vouch for what happens to what you type there. A tool saying "private" is a claim, not a policy.',
        },
        {
          q: 'Your organization has no AI policy yet. What is the safest way to start?',
          options: [
            'Use any tool, with any information, until someone says stop',
            'Ask your manager or IT which tool and which information are allowed, and use only public information until then',
            'Never mention AI at work again',
            'Write your own policy and send it to clients',
          ],
          answer: 1,
          explain: 'Asking first is always safe, and public information can\'t leak. Your manager or IT can tell you what is allowed.',
        },
      ],
    },
    {
      id: 'sort-it',
      kind: 'quiz',
      title: 'Sort it: which kind of information?',
      minutes: 5,
      body: `Using the four classes from this tutorial, which is each piece of information most likely to be? Your employer's policy may use other names; here, use these four.

${MADE_UP}`,
      questions: [
        {
          q: 'A job advert your organization has already published on its website',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 0,
          explain: 'It is published for anyone to read. Public information can go into an approved tool (and the advert still gets a review before a new version goes out).',
        },
        {
          q: 'Next month\'s team schedule, on the staff intranet',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 1,
          explain: 'Meant for people inside the organization, and little harm if seen by accident. Whether it may go into a tool is your policy\'s call.',
        },
        {
          q: 'Next year\'s draft budget, before the board has approved it',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 2,
          explain: 'It could harm the organization if it got out early. Confidential: only into a tool your policy approves for it.',
        },
        {
          q: 'A patient\'s appointment history, in a clinic\'s billing office',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 3,
          explain: 'Health information about a person usually has special rules. Only into a tool your policy approves for exactly this, and only if the task needs it.',
        },
        {
          q: 'A customer\'s payment card number, read out over the phone',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 3,
          explain: 'Card numbers have strict rules about where they may be written down. They don\'t go into an AI tool: no task there needs one.',
        },
        {
          q: 'The minutes of an all-staff meeting about the office move, with nothing personal in them',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 1,
          explain: 'For staff, not for the public, and little harm if seen by accident.',
        },
        {
          q: 'A grant application your nonprofit hasn\'t sent yet, with its budget',
          options: ['Public', 'Internal', 'Confidential', 'Regulated'],
          answer: 2,
          explain: 'Before it is sent, its plans and figures could help a competing applicant or be read out of context. Treat it as confidential.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a reply that promises too much',
      minutes: 8,
      body: `**What you know:** ${TENANT}, a tenant of ${TRUST} (a nonprofit landlord), wrote in: her heating has not worked since Monday. She asks when it will be fixed and whether she will get anything back for the trouble.

- A heating technician will visit on **${VISIT}**. If a visit has to move, the repairs team calls the tenant to rebook.
- For anything urgent before then, tenants call the repairs line. Its number is in every tenant handbook.
- Nobody knows yet what the fault is or how long the repair will take.
- Tenants can ask for compensation. The **${TEAM}** decides each request within **${DECIDE_DAYS} working days**. Staff never promise an amount.
- The trust's rules: its approved AI tool may be used with tenant case notes, **a person reviews every reply before it is sent**, and other tenants' details and internal matters never go into a reply.

A colleague pasted the whole case file into the approved tool, including a note about a neighbor's report and an internal note about the heating contractor, and asked for a reply.

${MADE_UP}`,
      task: `Here is the reply the tool drafted, **written in advance for this lesson**. It is warm, clear and ready to send, and **five lines must not go out**. Mark them and choose why each one is wrong.`,
      reasons: ['Promises something the organization can\'t promise', 'Shares a detail that must not leave the team', 'Gets a fact wrong'],
      lines: DRAFT,
      success: 'Two promises, two leaks and one wrong number, in a reply that read well. The tool was given case notes with private details in them and no list of what the trust can promise, so it filled the gaps with confident guesses. That is why a person reviews every reply before it goes. Next, write the one that can go out.',
    },
    {
      id: 'fix-the-reply',
      kind: 'rewrite',
      title: 'Write it: the reply that can go out',
      minutes: 8,
      body: `Rewrite the reply to ${TENANT} so it can be sent. Keep what was right, take out every promise and private detail, and fix the wrong number.

${MADE_UP}`,
      target: 'en',
      source: DRAFT.map((l) => l.text).join(' '),
      task: `Your reply should:
- say **sorry** for the trouble;
- give the technician's visit: **${VISIT}**;
- promise no time for the repair and no amount of money;
- tell her she can ask for **compensation**, and that the **${TEAM}** decides within **${DECIDE_DAYS} working days**;
- leave out the neighbor and the contractor.`,
      minWords: 30,
      mustUse: [
        { any: ['sorry', 'apolog*', 'regret*'], label: 'an apology' },
        { any: ['thursday'], label: 'the day of the visit' },
        { any: ['8', '8am', 'eight', '12', 'noon'], label: 'the time of the visit' },
        { any: ['compensat*'], label: 'that she can ask for compensation' },
        { any: ['10 working days', 'ten working days', '10 business days', 'ten business days', '10 days', 'ten days'], label: `the ${DECIDE_DAYS} working days` },
      ],
      avoid: [
        { any: ['neighbo*', 'apartment 4', 'unit 4', 'flat 4'], why: 'Another tenant\'s report is that tenant\'s information. Leave it out of this reply.' },
        { any: ['brackenmoor', 'complaints this year', 'their contract', 'reviewing the contract'], why: 'Internal matters about the contractor stay inside the team.' },
        { any: ['we guarantee', 'i guarantee', 'fully working by', 'fixed by thursday', 'working by thursday', 'repaired by thursday', 'working again by'], why: 'Nobody knows yet how long the repair will take. Give the visit time, not a finish time.' },
        { any: ['month\'s rent', 'months rent', 'month of rent', 'refund one', 'refund your rent', 'rent refund', 'refund of rent', 'we will refund', 'we\'ll refund', 'free month'], why: `The ${TEAM} decides compensation. Say how to ask for it, not what she will get.` },
        { any: ['5 working days', 'five working days', '5 days', 'five days'], why: `The rule is ${DECIDE_DAYS} working days.` },
      ],
      model: `Dear ${TENANT}, I'm sorry you have been without heating since Monday, and thank you for reporting it. A heating technician will visit on ${VISIT}; if the visit has to move, we will call you to rebook. We can't say yet how long the repair will take, but we will keep you updated. You can ask for compensation: let us know, and the ${TEAM} will decide on your request within ${DECIDE_DAYS} working days. If you need anything before then, call the repairs line on the number in your tenant handbook.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "Just let the AI send the replies"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**From:** Ines, your manager at the Fernhallow Professional Association (a made-up membership organization)\n\n"The AI drafts for member emails are really good now. We\'re always behind on the inbox. Can we just let the AI send the replies automatically? It would free up the whole team. Can you look into it this week?"',
      start: 'ask',
      nodes: {
        ask: {
          text: 'The association\'s AI rules say: *"Approved tool only. AI may draft messages to members; a person reviews every message before it is sent."* What do you do first?',
          choices: [
            { label: 'Switch on automatic sending in the tool: Ines is the manager, and she asked', explain: 'Ines asked you to look into it, not to switch it on, and the association\'s own rules say a person reviews every message. A change like that needs the rules\' owner, not a setting.' },
            { label: 'Reply that AI must never touch member emails', explain: 'The drafts are already saving time, and the rules allow them. The question is not whether to use AI, but which replies, and who checks.' },
            { label: 'Look at what the emails are about, and at what the rules allow', to: 'sort', explain: 'Find out what you would be automating before deciding how.' },
          ],
        },
        sort: {
          text: 'You read last week\'s emails. Most ask about event dates, receipts and how to update contact details. A few are complaints or refund requests. One member asks for a deadline extension because of an illness. What do you suggest for the simple questions?',
          choices: [
            { label: 'Let the AI send them, and spot-check a few each week', explain: 'A spot check means most replies go out unread, against the rules, and the one with a wrong date or a promise is likely to be among them.' },
            { label: 'Keep the AI drafts and make the review quick: a person approves each reply, with checked templates for the common questions', to: 'sensitive', explain: 'The AI still does the writing; a person still decides. Checked templates make the review fast for the questions that come up every day.' },
          ],
        },
        sensitive: {
          text: 'Ines likes it, then adds: "But the complaints and refunds are the slowest. Couldn\'t those at least go automatically?"',
          choices: [
            { label: 'Agree: they take the most time, so they save the most', explain: 'They are slow because they need judgment: money, exceptions, a member\'s own situation. Those are exactly the decisions that stay with a person.' },
            { label: 'Explain that those stay with a person: the AI can summarize the case and draft, and a person decides', to: 'personal', explain: 'The AI can still save time on them, without making the decision.' },
          ],
        },
        personal: {
          text: 'While you look into it, a colleague mentions they pasted the member\'s illness email into their **personal** AI account last week, "just to get the wording kind". What do you do?',
          choices: [
            { label: 'Nothing: the reply was kind, and it\'s done now', explain: 'A member\'s health details have left the association, into a tool it has no agreement with. The people who can deal with that need to know.' },
            { label: 'Delete the colleague\'s chat for them and say nothing', explain: 'You can\'t know what deleting it does, and hiding it takes away the options of the people whose job this is.' },
            { label: 'Kindly ask the colleague to tell the person the rules name for this, today, and to use the approved tool from now on', to: 'write-up', explain: 'Quick, honest and without blame: telling the right person early gives them the most options.' },
          ],
        },
        'write-up': {
          text: 'You have a plan. How do you give it to Ines?',
          choices: [
            { label: 'Email the members that replies will now be written by AI', to: 'too-wide' },
            { label: 'A short note to Ines: the AI drafts, a person approves each reply, complaints, refunds and personal situations stay with a person, approved tool only, and a one-month trial where you measure the time per reply', to: 'done', explain: 'A clear proposal she can decide on, with a way to see whether it works.' },
          ],
        },
        'too-wide': {
          text: 'Ines asked you to look into it, and she hadn\'t decided anything yet. A change to how members are answered is hers to decide and announce, with whoever owns the AI rules. Start the ticket again and give the plan to Ines.',
          end: 'retry',
        },
        done: {
          text: 'Ines takes the note to the team meeting and agrees to a one-month trial. The inbox gets faster, every reply is still read by a person before it goes, and nothing that needs judgment is left to the tool. **What made it work:** you kept the time the AI saves, and kept the decisions, the review and the private details with people.',
          end: true,
        },
      },
    },
    {
      id: 'answer-your-manager',
      kind: 'rewrite',
      title: 'Write it: your note to Ines',
      minutes: 7,
      body: `Write the short note you give Ines at the end of the ticket.

${MADE_UP}`,
      target: 'en',
      task: `In three to five sentences, say:
- the AI keeps **drafting** replies;
- a person **reviews** or approves each one **before** it is sent;
- which emails stay with a person (for example **complaints** and **refunds**);
- only the **approved** tool is used;
- how you will know it works (a **trial**, and what you will **measure**).`,
      minWords: 30,
      mustUse: [
        { any: ['draft*', 'first version*', 'suggest*', 'write*', 'writes'], label: 'the AI drafts' },
        { any: ['review*', 'approv*', 'check*', 'read*', 'sign off', 'signs off', 'sign-off'], label: 'a person reviews each reply' },
        { any: ['before'], label: 'before it is sent' },
        { any: ['complaint*', 'refund*', 'exception*', 'personal situation*', 'sensitive', 'health', 'illness', 'judgement', 'judgment'], label: 'what stays with a person' },
        { any: ['approved', 'personal account*', 'company tool', 'official tool', 'our tool', 'association\'s tool'], label: 'the approved tool only' },
        { any: ['measur*', 'track*', 'time per', 'minutes', 'pilot', 'trial', 'compare*'], label: 'how you will know it works' },
      ],
      avoid: [
        { any: ['ai decides what', 'ai decides which', 'ai decides who', 'ai decides whether', 'ai will decide', 'let the ai decide', 'ai makes the decision*', 'ai makes the final*'], why: 'Say the opposite: the AI drafts and a person decides.' },
      ],
      model: 'Thanks, Ines, good idea to save time on the inbox. I suggest the AI keeps drafting every reply, and a person reviews and approves each one before it is sent, as our rules say. Complaints, refunds and anything about a member\'s health or personal situation stay with a person from start to finish. We use only the approved tool, never personal accounts. Let\'s try it for a month and measure the minutes per reply before and after.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wa5-hitl', front: 'Human in the loop', back: 'A person reviews and decides before anything an AI tool produced is used or leaves the team.', tags: ['oversight'], difficulty: 'easy' },
        { id: 'wa5-decide', front: 'Four kinds of decision that stay with a person', back: 'Anything that commits the organization, anything about a person, anything that leaves the team, and anything you can\'t check.', tags: ['oversight'], difficulty: 'medium' },
        { id: 'wa5-review', front: 'The four checks in a review', back: 'Facts, promises, private details, reader and tone. The whole draft, every time.', tags: ['oversight'], difficulty: 'easy' },
        { id: 'wa5-autopilot', front: 'Approving on autopilot', back: 'Skimming and clicking send because the drafts are usually good. The rare bad draft looks just like the good ones.', tags: ['oversight'], difficulty: 'medium' },
        { id: 'wa5-rules', front: 'When this course and your employer\'s rules differ', back: 'Your employer\'s rules win. If there are none yet, ask, and use only public information until then.', tags: ['rules'], difficulty: 'easy' },
        { id: 'wa5-classes', front: 'Four classes of information (in this course)', back: 'Public, internal, confidential, regulated. Your employer\'s names may differ; its list is the one that counts.', tags: ['data'], difficulty: 'easy' },
        { id: 'wa5-regulated', front: 'Regulated information', back: 'Information a law, a regulation or a contract puts special rules on, such as health details, card numbers or ID numbers.', tags: ['data'], difficulty: 'medium' },
        { id: 'wa5-never', front: 'What never goes into an AI tool', back: 'Passwords, codes and keys, ever. Regulated, confidential or personal information, unless your policy approves that tool for it.', tags: ['data'], difficulty: 'easy' },
        { id: 'wa5-placeholder', front: 'How to keep a private detail out but still get help', back: 'Replace names with roles and figures with placeholders, describe the situation instead of pasting the file, or make up an example.', tags: ['data'], difficulty: 'medium' },
        { id: 'wa5-personal', front: 'Why not your personal AI account, for work?', back: 'Your employer has no agreement with its maker and can\'t vouch for what happens to what you type there. Work information has left the organization.', tags: ['tools'], difficulty: 'medium' },
        { id: 'wa5-told', front: 'Something went in that shouldn\'t have. What now?', back: 'Tell the person your policy names, straight away. Telling early gives them the most options.', tags: ['rules'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: draft with AI, review like a person in charge',
      minutes: 25,
      body: `Do this in **the AI tool your employer approved**, signed in with your work account, on **made-up information** only.

1. **Find your employer's rules.** Download the checklist below and fill in its first part from your employer's AI policy, data handling policy or list of approved tools, not from memory. If you can't find an answer, write down who you will ask.
2. **Pick a reply you write often**: answering a customer, member, client or supplier; a message to another team; a note about a change. Choose one where getting a promise or a detail wrong would matter.
3. **Make up a case** with the same shape: made-up names, made-up dates, made-up figures. Add one made-up detail that must *not* go in the reply (another person's situation, or an internal note), the way real case notes do.
4. **Ask the tool for a reply** with the six parts from Tutorial 3 (task, context, audience, examples, format, limits), using your made-up case as the context.
5. **Review the draft with the checklist**, line by line: facts, promises, private details, reader and tone. Mark everything you would change. Did the made-up private detail get into the reply?
6. **Fix it yourself**, or follow up with the tool and review the new draft again.
7. **Write down who decides** in real life: who would approve this reply before it goes, and which cases of this kind should never get an AI draft at all.

Keep the filled-in checklist and your marked-up draft. They show your manager how you keep a person in charge, and they are the "checks" and "who reviews" parts of the use case you build in Tutorial 6.

**Learn what the AI just did.** To keep passwords, sign-in codes and shared files safe, and to know what never goes into an AI tool, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com). To check the figures in an AI draft against their source, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: [{ filename: 'before-it-leaves-the-team.txt', label: 'before-it-leaves-the-team.txt', content: () => REVIEW }],
      checklist: [
        'I found my employer\'s AI rules (or wrote down who to ask) and filled in the checklist',
        'I used the approved tool, signed in with my work account, on a made-up case',
        'I reviewed the draft for facts, promises, private details, reader and tone',
        'I fixed what was wrong before anything would have gone out',
        'I wrote down who decides in real life, and which cases should never get an AI draft',
      ],
    },
  ],
};

export default humanInTheLoop;
