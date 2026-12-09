// Tutorial 8, the last: troubleshoot like IT, and write a ticket that gets solved. The method
// (identify, theory, test, fix and check, write it down), five short tickets that each turn
// on one question asked in time, a rewrite step that turns a vague ticket into a clear one,
// and the course's "show it" piece: a ticket template for the learner's team.
//
// Facts read on 2026-12-08:
// - comptia.org/en-us/certifications/tech/ (Tech+ FC0-U71): "Troubleshooting methodology:
//   identifying problems, testing theories, implementing solutions, and documenting findings."
// The tickets are made-up everyday situations and name no product's menus or messages, so
// they don't go out of date. Re-checked by an independent reviewer the same day, who also ran
// sample answers through the rewrite check: keep its term lists wide enough for good tickets
// ("Access is denied", coworkers, rebooted, 12 PM) and narrow enough to fail a poor one.
//
// The "check the AI" step (an AI's troubleshooting steps skip "did it ever work?") is in checkTheAi.js.

import { troubleshootLikeItAi } from './checkTheAi';

const TEMPLATE = `TICKET TEMPLATE

Summary (one line): what fails, for whom
  e.g. "Can't open the Budgets folder on S: since 9:00, only me"

Who and where: name, team, computer or device, office or home

What happens: the exact error message (copy it, or add a screenshot)

What I expected: what should have happened

Since when: date and time it started
Did it ever work? yes / no. If yes, what changed since then?

Who else is affected: only me / some people / everyone

What I already tried: e.g. restarted, tried another browser, asked a colleague

How urgent: what it blocks, and by when it's needed (not just "ASAP")

How to reach me: phone, chat, the hours I'm available

Never put a password, sign-in code or other secret in a ticket or a screenshot.
`;

const ticket = (id, title, from, text, start, nodes) => ({
  id,
  kind: 'scenario',
  title,
  minutes: 3,
  ticket: `**From:** ${from}\n\n"${text}"`,
  start,
  nodes,
});

const troubleshootLikeIt = {
  slug: 'troubleshoot-like-it',
  number: 8,
  title: 'Troubleshoot like IT, and write a ticket that gets solved',
  situation: 'Two tickets reach IT on the same morning. One says "Nothing works, fix ASAP!!" The other says "Since 9:00 I get Access denied on the Budgets folder on S:. It worked yesterday, colleagues can open it, I restarted." The second gets fixed before lunch. The difference isn\'t technical skill: it\'s asking the right questions in the right order, and writing down the answers.',
  level: 'Beginner',
  hours: 1.5,
  skills: ['troubleshooting method', 'did it ever work?', 'when to escalate', 'writing a clear ticket'],
  overview: 'Learn the method IT teams use (identify the problem, test a theory, fix it, write it down), work five short tickets that each turn on one good question, rewrite a vague ticket into one that gets solved, and finish the course with a ticket template for your team.',
  steps: [
    {
      id: 'the-method',
      kind: 'read',
      title: 'The method: four moves, in order',
      minutes: 6,
      body: `**Why first.** A lot of time in fixing tech is wasted on trying fixes before knowing what is wrong: restarting things, reinstalling, buying new ones. You saw it in many tickets of this course. A fixed order of moves stops that.

The topics of CompTIA Tech+ (see Start here) name the method in four parts: *"identifying problems, testing theories, implementing solutions, and documenting findings."* In plain words:

**1. Identify the problem.** Get the facts before you touch anything:
- **What exactly happens?** The exact message, not "it's broken".
- **When did it start?** And **did it ever work?** Something that worked yesterday and fails today points at a change. Something that never worked points at setup.
- **What changed?** An update, a new app, a move, a new password.
- **Who else?** Just you, some people, or everyone? That tells you whether to look at your device or at something shared.

**2. Make a theory, and test it.** Start with the simplest likely cause that fits every fact: a cable before a broken monitor, a full disk before new memory. Then test it in a way that can't make things worse. If the test says no, make the next theory.

**3. Fix it, then check.** Fix the cause you found, then check the original symptom is gone, the way the person would notice: the file opens, the call has sound.

**4. Write it down.** What happened, the cause, the fix. Next time it takes a minute, for you or for whoever reads the ticket.

**When to stop and escalate.** **Escalate** means handing the problem to someone with more access or knowledge, usually IT. Do it when the cause is shared (many people affected), when the fix needs access you don't have, or when it could be a security problem. Hand over what you found so far: that is what a good ticket is.

**In short:** facts first (what, when, ever worked, what changed, who else), then the simplest theory, a safe test, the fix, a check, and a note.`,
    },
    ticket('ticket-headset', 'Ticket 1: silence on video calls', 'Omar, Sales', 'I can\'t hear anyone on video calls today. My headset is new and it must be broken.', 'first', {
      first: {
        text: 'Which question do you ask first?',
        choices: [
          { label: 'Can you hear sound from other apps, like a video in the browser, through the headset?', to: 'other-apps', explain: 'That separates the headset (broken everywhere) from one app\'s setting (broken in one place).' },
          { label: 'Order a replacement headset', explain: 'Nothing proves the headset is broken yet. Test that first: it takes one minute.' },
        ],
      },
      'other-apps': {
        text: 'A video in the browser plays fine through the headset. Only the call app is silent. What do you check?',
        choices: [
          { label: 'Which speaker the call app has chosen in its audio settings', to: 'fixed', explain: 'The headset works, so the call app is sending sound somewhere else: for example the laptop speakers or a monitor.' },
          { label: 'Reinstall the computer\'s sound software', explain: 'Sound works in other apps, so the computer\'s sound is fine. Look at the one app that\'s silent.' },
        ],
      },
      fixed: { text: 'The call app was sending sound to the monitor\'s speakers, which are turned off. Choosing the headset fixed it. **The question that solved it:** does it fail everywhere, or in one place?', end: true },
    }),
    ticket('ticket-printer', 'Ticket 2: the printer won\'t print', 'Grace, Front desk', 'I can\'t print! I think my laptop needs new printer software.', 'first', {
      first: {
        text: 'Which question do you ask first?',
        choices: [
          { label: 'Can anyone else print to that printer?', to: 'everyone', explain: 'Just you points at your laptop. Everyone points at the printer.' },
          { label: 'Reinstall the printer software on her laptop', explain: 'That\'s a guess, and it takes time. Find out whether the problem is her laptop or the printer first.' },
        ],
      },
      everyone: {
        text: 'Nobody in the office can print to it. What next?',
        choices: [
          { label: 'Walk over and read the printer\'s own screen', to: 'fixed', explain: 'A problem shared by everyone lives at the shared thing. Most printers show what is wrong on their screen or with warning lights.' },
          { label: 'Reinstall the printer software on every laptop', explain: 'Everyone failing at once points at the printer, not at every laptop.' },
        ],
      },
      fixed: { text: 'The printer\'s screen says it is out of paper in tray 2. Filling it fixed printing for everyone. **The question that solved it:** just you, or everyone?', end: true },
    }),
    ticket('ticket-read-only', 'Ticket 3: the spreadsheet won\'t save', 'Priyanka, Finance', 'The team budget spreadsheet won\'t let me save my changes. It says read-only (I can look but not save). I need to finish it today.', 'first', {
      first: {
        text: 'Which question do you ask first?',
        choices: [
          { label: 'Where did you open it from?', to: 'from-email', explain: 'Tutorial 2: a file can live in several places, and the copy she opened may not be the shared one. (Another common cause of read-only is someone else having the file open.)' },
          { label: 'Ask IT to give her edit rights to everything', explain: 'Wider access than the job needs is the over-share Tutorial 5 warned about, and nothing shows that access is the problem yet.' },
        ],
      },
      'from-email': {
        text: 'She opened it from the attachment on last week\'s email. Her colleagues edit the one in the team\'s shared folder. What now?',
        choices: [
          { label: 'Open the shared copy in the team folder and make the changes there', to: 'fixed', explain: 'The attachment is a separate, old copy. Changes belong in the file everyone uses.' },
          { label: 'Save the attachment under a new name and email it round', explain: 'That makes a third version, and the team\'s file still lacks her changes. Edit the shared one.' },
        ],
      },
      fixed: { text: 'Priyanka redoes her changes in the shared file, which saves normally. **The question that solved it:** where does this copy really live?', end: true },
    }),
    ticket('ticket-missing-email', 'Ticket 4: a client\'s emails stopped arriving', 'Daniel, Accounts', 'A client says she sent me three invoices this week. I haven\'t received any. Is our email down?', 'first', {
      first: {
        text: 'Which question do you ask first?',
        choices: [
          { label: 'Are you getting other emails normally, from other people?', to: 'others-fine', explain: 'Everything missing points at email itself. One sender missing points at that sender\'s messages.' },
          { label: 'Tell everyone email is down', explain: 'One person missing one sender\'s emails is no sign that email is down. Check what else arrives.' },
        ],
      },
      'others-fine': {
        text: 'Everything else arrives. Only this client\'s emails are missing. Where do you look?',
        choices: [
          { label: 'The junk (spam) folder, searching for her address', to: 'fixed', explain: 'Email that looks suspicious to the filter is often moved to the junk folder, or held in quarantine, where you or IT can find it.' },
          { label: 'Ask her to send everything again, by fax', explain: 'Resending may land in the same place. Find out where the first three went.' },
        ],
      },
      fixed: { text: 'All three were in the junk folder: something in them looked suspicious to the filter. Daniel first checks they really came from her, calling her on a number he already has (Tutorial 7: fake invoices are a common trick), then marks them as not junk, and new ones arrive normally. **The question that solved it:** everything missing, or one sender?', end: true },
    }),
    ticket('ticket-meeting-room', 'Ticket 5: the Wi-Fi in Room B', 'Tom, Marketing', 'The Wi-Fi keeps dropping every afternoon. Please fix my laptop.', 'first', {
      first: {
        text: 'Which question do you ask first?',
        choices: [
          { label: 'Where does it drop, and does it happen to others there?', to: 'only-room-b', explain: 'Where and who else tell you whether it\'s his laptop or the place.' },
          { label: 'Run a network reset on his laptop', explain: 'Tutorial 3: a network reset should be the last step you try. You don\'t know the laptop is the problem.' },
        ],
      },
      'only-room-b': {
        text: 'Only in meeting Room B, on afternoons when it\'s full, and colleagues lose it there too. His laptop is fine at his desk. What do you do?',
        choices: [
          { label: 'Escalate to IT with what you found: where, when, who else, and that laptops are fine elsewhere', to: 'fixed', explain: 'The cause is shared equipment you don\'t manage. Your facts save IT the first hour.' },
          { label: 'Tell Tom to buy a better laptop', explain: 'Everyone loses Wi-Fi in that room, and his laptop works at his desk. The laptop isn\'t the problem.' },
        ],
      },
      fixed: { text: 'IT finds the room\'s Wi-Fi equipment can\'t handle a full room and adds another access point (the box that gives out Wi-Fi) to it. **The question that solved it:** where, and who else? And the right move was to escalate, with the facts.', end: true },
    }),
    {
      id: 'clear-tickets',
      kind: 'read',
      title: 'A ticket that gets solved the first time',
      minutes: 5,
      body: `**Why first.** Whoever reads your ticket can't see your screen. Every fact you leave out costs a reply and a wait: "What error? Since when? Just you?" A complete ticket skips all of that.

**What a good ticket has:**

| Part | Example |
|---|---|
| **Summary** in one line: what fails, for whom | Can't open the Budgets folder on S: since 9:00, only me |
| **The exact error**, copied or as a screenshot | "Access denied" |
| **What you expected** | The folder opens, as it did yesterday |
| **Since when, and did it ever work?** | Since 9:00 today. It worked yesterday afternoon. |
| **Who else** | Colleagues can open it |
| **What you tried** | Restarted the laptop, signed out and in |
| **How urgent, and why** | Needed for the noon budget report |

**What to leave out:** "nothing works", "broken", "ASAP!!!" They tell the reader how you feel, not what is wrong. Say what it blocks and by when instead.

**In short:** one-line summary, exact error, expected result, since when and did it ever work, who else, what you tried, how urgent and why.`,
    },
    {
      id: 'rewrite-ticket',
      kind: 'rewrite',
      title: 'Write it: turn a vague ticket into a clear one',
      minutes: 8,
      body: 'Here is a real-looking ticket, and below it what you found out by asking. Rewrite it so IT could act on it without asking anything.',
      target: 'en',
      source: `Subject: URGENT nothing works

My computer is broken again, I can't do anything!! Please fix ASAP!!!`,
      task: `What you found out by asking:
- the problem is the **Budgets** folder on the shared drive **S:**, and it says **Access denied** (a typical message);
- it started at **9:00 this morning**; it **worked yesterday**;
- **colleagues can open it**: it's only you;
- you already **restarted** the laptop;
- you need it for the **budget report at noon**.

Write the ticket: a one-line summary, then the facts. Say when it is needed and why, instead of "ASAP".`,
      minWords: 18,
      mustUse: [
        { any: ['access denied', 'access is denied', 'denied'], label: 'the exact error' },
        { any: ['budgets folder*', 'budgets', 's:', 's drive', 'shared drive'], label: 'which folder' },
        { any: ['9:00', '9 am', '9am', 'this morning', 'since*', 'started'], label: 'when it started' },
        { any: ['worked*', 'working', 'used to', 'was fine', 'yesterday'], label: 'did it work before' },
        { any: ['colleague*', 'coworker*', 'co-worker*', 'everyone else', 'no one else', 'nobody else', 'only me', 'just me', 'only for me', 'only my*', 'just my*', 'others', 'other people'], label: 'who else' },
        { any: ['restart*', 'reboot*', 'sign* out', 'log* out', 'turned it off*'], label: 'what you tried' },
        { any: ['noon', '12*', 'midday', 'lunch*', 'deadline'], label: 'when it is needed' },
      ],
      avoid: [
        { any: ['asap'], why: 'Say when you need it and why instead: "for the budget report at noon".' },
        { any: ['nothing works'], why: 'Say exactly what fails: the Budgets folder on S: says Access denied.' },
      ],
      model: `Summary: Access denied on the Budgets folder on S: since 9:00, only me

When I open the Budgets folder on the shared drive S:, I get "Access denied". I expected it to open, as it did yesterday afternoon. It started at 9:00 this morning. Colleagues can open the folder, so it seems to be only my account. I already restarted my laptop and it still happens. I need the folder for the budget report due at noon today.`,
    },
    {
      id: 'check-method',
      kind: 'quiz',
      title: 'Check: the method and the ticket',
      minutes: 4,
      questions: [
        {
          q: 'A colleague says a program "stopped working". Which question tells you the most about where to look?',
          options: ['What brand is your computer?', 'Have you tried turning it off and on?', 'Did it ever work, and what changed since then?', 'Do you like the program?'],
          answer: 2,
          explain: 'Worked before and fails now points at a change: an update, a new setting, a move. Never worked points at setup.',
        },
        {
          q: 'Everyone on your floor loses the Wi-Fi at the same time. What does that tell you?',
          options: ['The cause is something shared, like the network', 'Every laptop needs fixing', 'Someone changed their password', 'It is a phishing attack'],
          answer: 0,
          explain: 'Everyone at once points at the shared thing. That is IT\'s to fix, with your facts.',
        },
        {
          q: 'Which theory should you test first when a laptop\'s screen is black?',
          options: ['The graphics card has failed', 'The operating system needs reinstalling', 'The battery must be replaced', 'The laptop is asleep, or its brightness is turned down'],
          answer: 3,
          explain: 'Start with the simplest likely cause that fits the facts, and a test that can\'t make things worse.',
        },
        {
          q: 'Which line belongs in a good ticket?',
          options: ['"Nothing works, fix ASAP!!!"', '"Since 9:00, Access denied on S:\\\\Budgets; worked yesterday; colleagues can open it; restarted already"', '"My computer hates me"', '"Same problem as last time"'],
          answer: 1,
          explain: 'It has the exact error, where, since when, whether it ever worked, who else, and what was tried.',
        },
        {
          q: 'You fixed a problem. What is the last step?',
          options: ['Close the laptop', 'Tell nobody', 'Write down what happened, the cause and the fix', 'Restart everything to be sure'],
          answer: 2,
          explain: 'Documenting findings is the method\'s fourth part: next time it takes a minute.',
        },
      ],
    },
    {
      id: 'cards-method',
      kind: 'cards',
      title: 'Flashcards: the method',
      minutes: 3,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'method', front: 'The four moves', back: 'Identify the problem, test a theory, fix it (and check), write it down.', difficulty: 'easy', tags: ['troubleshooting'] },
        { id: 'ever-worked', front: '"Did it ever work?"', back: 'Worked before and fails now: look for what changed. Never worked: look at how it was set up.', difficulty: 'medium', tags: ['troubleshooting'] },
        { id: 'who-else', front: '"Who else?"', back: 'Just you: look at your device or account. Everyone: look at the shared thing, and escalate.', difficulty: 'easy', tags: ['troubleshooting'] },
        { id: 'simplest-first', front: 'Simplest theory first', back: 'Test the simplest likely cause that fits every fact, in a way that can\'t make things worse.', difficulty: 'medium', tags: ['troubleshooting'] },
        { id: 'escalate-when', front: 'When to escalate', back: 'The cause is shared, the fix needs access you don\'t have, or it might be a security problem. Hand over your facts.', difficulty: 'medium', tags: ['troubleshooting'] },
        { id: 'good-ticket', front: 'A good ticket has...', back: 'A one-line summary, the exact error, what you expected, since when and did it ever work, who else, what you tried, how urgent and why.', difficulty: 'hard', tags: ['tickets'] },
      ],
    },
    troubleshootLikeItAi,
    {
      id: 'build-template',
      kind: 'build',
      title: 'Build it: a ticket template for your team',
      minutes: 15,
      body: `This is the course's **show it** piece: something you can hand your team or your manager.

1. Download the template below, and open it in any text editor or document app.
2. Adapt it to your team: the name of your IT help channel or form, your shared drive or folder names, the apps you use most.
3. Fill it in once with a real problem from your Troubleshooting notes (Start here asked you to write one down).
4. Share it with your team, or show your manager, with one sentence: "If we write tickets like this, IT can fix them without asking back."

**Look back at your Troubleshooting notes.** Since Start here you have written down tickets you solved, your computer's numbers, a file's real address, your network settings, an app's version, a sharing check, a team number's source and a protected account. That is a record of real IT work: keep it.`,
      downloads: [{ filename: 'ticket-template.txt', label: 'ticket-template.txt', content: () => TEMPLATE }],
      checklist: [
        'I downloaded the ticket template',
        'I adapted it to my team',
        'I filled it in once with a real problem',
        'I shared it with my team or my manager',
      ],
    },
  ],
};

export default troubleshootLikeIt;
