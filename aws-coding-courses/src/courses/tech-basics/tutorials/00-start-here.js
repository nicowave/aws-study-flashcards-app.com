// Start here (free): how Tech Basics for Everyone works. A short tour of every
// kind of step the course uses (read, quiz, flashcards, a troubleshooting
// ticket, Build it), on a problem anyone has seen: a monitor that shows nothing.
// One outside fact, read on 2026-12-08: comptia.org/en-us/certifications/tech/ describes
// Tech+ (FC0-U71) as entry-level, "no prior experience necessary". Tutorial 1 onwards cites
// what it reads.

const startHere = {
  slug: 'start-here',
  number: 0,
  free: true,
  title: 'Start here: how this course works',
  situation: 'You came in on Monday, sat down at the computer you leave on all week, and the monitor stayed black. You almost called IT. A minute later you noticed the cable had come loose. Most everyday tech problems are like that: you can find the cause yourself if you know where to look and what to ask first. This course teaches you where to look.',
  level: 'Beginner',
  hours: 0.5,
  skills: ['troubleshooting', 'tickets', 'checking AI advice'],
  overview: 'A quick tour of the course: how each tutorial is built, what each kind of step asks of you, and a first troubleshooting ticket to try.',
  steps: [
    {
      id: 'how-it-works',
      kind: 'read',
      title: 'Do it, check it, show it',
      minutes: 4,
      body: `**Why this course.** Most office jobs run on a computer, a network, files in several places and a few cloud apps. When one of them misbehaves, most people wait for IT, or ask an AI tool and follow whatever it says. Waiting is slow, and following an AI blindly can make things worse. Knowing a little about how the pieces fit lets you fix the everyday problems yourself, and tell good advice from bad.

The tutorials are built on three moves:

| Move | What you do | Why |
|---|---|---|
| **Do it** | Read a short explanation, then work a **troubleshooting ticket**: a problem someone reported, solved one decision at a time | You learn faster by deciding than by reading |
| **Check it** | Read an answer an AI tool gave about the same problem, and find what is wrong in it. These steps are being added to the tutorials now. | AI tools sound sure of themselves even when they are wrong. Checking them is a work skill now. |
| **Show it** | A short **Build it** step on your own computer, and by the end of the course a set of solved tickets and a ticket template | Something you can show your manager or your team |

**Plain words first.** Every technical term is explained the first time it appears in a tutorial, even if an earlier tutorial explained it too. A **ticket**, for example, is a written request for help with a problem, the way IT teams track their work.

**What runs where.** The tickets and quizzes run in this page. Nothing here touches your computer. The AI answers you check were written in advance, so they are the same for everyone and nothing you type is sent to an AI. The Build it steps show you the real thing on your own **Windows** PC or **Mac**. They only look around: nothing is installed or changed.

**An optional next goal.** The course outline follows the topic areas of **CompTIA Tech+**, an entry-level certification about everyday technology. This course is not a CompTIA course and does not prepare you for any particular exam, but if you want a certification later, it is one option.

**In short:** do the ticket, check the AI, show what you did. Next, a quick check that the course makes sense so far.`,
    },
    {
      id: 'check-the-format',
      kind: 'quiz',
      title: 'Check: how the course works',
      minutes: 3,
      questions: [
        {
          q: 'In a **Check it** step, what are you looking for?',
          options: ['A typing mistake in the lesson', 'The fastest way to call IT', 'What is wrong in an answer an AI tool gave', 'Which button to press next'],
          answer: 2,
          explain: 'Check it steps give you an AI answer written in advance with mistakes in it. Finding them is the skill: AI tools can sound sure while being wrong.',
        },
        {
          q: 'When you work a troubleshooting ticket in this course, what happens on your own computer?',
          options: ['Nothing: the ticket runs in this page', 'A program is installed to test it', 'Your settings are changed to match the ticket', 'Your files are scanned'],
          answer: 0,
          explain: 'Tickets, quizzes and flashcards run in the page only. The Build it steps show you real screens on your computer, and they only look, never change anything.',
        },
        {
          q: 'What is a **ticket**?',
          options: ['A receipt for a paid course', 'A password reset code', 'An error message from Windows', 'A written request for help with a problem, the way IT teams track their work'],
          answer: 3,
          explain: 'A ticket records who has the problem, what happens and what has been tried. A clear ticket gets solved faster. Tutorial 8 is all about writing one.',
        },
      ],
    },
    {
      id: 'cards-words',
      kind: 'cards',
      title: 'Flashcards: words for every tutorial',
      minutes: 3,
      body: 'Five words you will meet in every tutorial. Say the meaning before you flip the card.',
      cards: [
        { id: 'ticket', front: 'Ticket', back: 'A written request for help with a problem: who has it, what happens, since when, and what was tried.', difficulty: 'easy', tags: ['troubleshooting'] },
        { id: 'symptom', front: 'Symptom', back: 'What you notice ("the screen is black"). It is not the cause, only the first clue.', difficulty: 'easy', tags: ['troubleshooting'] },
        { id: 'cause', front: 'Root cause', back: 'The thing that really made the problem happen ("the cable is loose"). Fix it, and the symptom goes away for good.', difficulty: 'medium', tags: ['troubleshooting'] },
        { id: 'workaround', front: 'Workaround', back: 'A way to keep working while the cause is still there, such as using another monitor. Useful, but not a fix.', difficulty: 'medium', tags: ['troubleshooting'] },
        { id: 'escalate', front: 'Escalate', back: 'Hand the problem to someone with more access or knowledge, usually IT, with what you found so far.', difficulty: 'easy', tags: ['troubleshooting'] },
      ],
    },
    {
      id: 'first-ticket',
      kind: 'scenario',
      title: 'Your first ticket: a black monitor',
      minutes: 5,
      body: 'A ticket is a problem told one decision at a time, the way you would really work it.',
      ticket: '**From:** Priya, front desk\n\n"My monitor is completely black this morning. The computer was fine on Friday. Can someone come and look?"',
      start: 'arrive',
      nodes: {
        arrive: {
          text: 'You walk over to Priya\'s desk. The monitor is dark. What do you check first?',
          choices: [
            { label: 'Order a new monitor', explain: 'You don\'t know the monitor is broken yet. A black screen has many causes, and most are free to fix. Start with the simplest checks.' },
            { label: 'Look for a light on the monitor and on the computer', to: 'lights', explain: 'Power lights tell you in two seconds whether each device is on, asleep or off.' },
            { label: 'Restart the computer by holding the power button', explain: 'Holding the power button cuts the computer off without saving, and Priya may have open work. Look first, then decide.' },
          ],
        },
        lights: {
          text: 'The computer\'s light is on. The monitor\'s light is **off**. What next?',
          choices: [
            { label: 'Press the monitor\'s own power button', to: 'still-dark', explain: 'Someone may have switched it off. It costs nothing to try.' },
            { label: 'Reinstall the display software', explain: 'If the monitor has no power, no software on the computer can light it up. The light points at power, not software.' },
          ],
        },
        'still-dark': {
          text: 'You press the button. Nothing happens: still no light. What do you check?',
          choices: [
            { label: 'Follow the monitor\'s power cable to the wall', to: 'cable', explain: 'No light at all means no power is reaching the monitor. The cable is the next thing in the chain.' },
            { label: 'Change the computer\'s screen resolution', explain: 'The monitor has no power, so the computer\'s settings can\'t be the cause. Follow the power.' },
          ],
        },
        cable: {
          text: 'The cable is half out of the power strip under the desk. The cleaners were in over the weekend, and the computer itself stayed on.',
          choices: [
            { label: 'Push it back in and press the monitor\'s power button', to: 'fixed', explain: 'Fix the cause you found, then check that the symptom is gone.' },
            { label: 'Write a ticket for a new power strip', explain: 'Nothing points at the power strip yet: the cable was simply loose. Fix the simple thing first and see if it works.' },
          ],
        },
        fixed: {
          text: 'The monitor\'s light comes on and Priya\'s desktop appears, with her work still open. **Root cause:** a loose power cable. **Fix:** plugged back in. You tell Priya what it was, so she can check it herself next time.',
          end: true,
        },
      },
    },
    {
      id: 'build-notebook',
      kind: 'build',
      title: 'Build it: your troubleshooting notes',
      minutes: 5,
      body: `Through the course you will collect solved tickets and, at the end, a ticket template for your team. Give them a home now.

1. Create a document or a note on your own computer called **Troubleshooting notes**. Any app works: Word, Google Docs, Notes, OneNote.
2. Write today's ticket in it, in four short lines: **Symptom** (black monitor), **What I checked** (lights, button, cable), **Root cause** (loose power cable), **Fix** (plugged back in).
3. Think of one tech problem you had at work in the last month. Write its symptom only. You will come back to it later in the course.`,
      checklist: [
        'I created a Troubleshooting notes document',
        'I wrote the black monitor ticket in four lines',
        'I wrote down the symptom of one problem from my own work',
      ],
    },
  ],
};

export default startHere;
