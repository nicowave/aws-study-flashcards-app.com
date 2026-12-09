// Tutorial 1 (free): what's inside a computer, and why it's slow. The three parts
// that decide speed (processor, memory, storage), the symptoms each one gives, a
// "slow laptop" ticket, then Task Manager or Activity Monitor on the learner's own
// computer.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - comptia.org/en-us/certifications/tech/: Tech+ exam FC0-U71 (V6), domains "Tech
//   concepts and terminology (13%)", "Infrastructure (24%)", "Applications and software
//   (18%)", "Software development concepts (13%)", "Data and database fundamentals (13%)",
//   "Security (19%)"; "Internal components: motherboard, CPU, RAM, storage (HDD, SSD,
//   NVMe), NIC, and GPU"; "Storage types: volatile vs. non-volatile, local, network, and
//   cloud storage"; "Troubleshooting methodology: identifying problems, testing theories,
//   implementing solutions, and documenting findings." (CompTIA's web summary; the
//   objectives PDF itself was not found.)
// - support.microsoft.com, "Tips to improve PC performance in Windows" (updated
//   2026-11-26, Windows 11 and 10): "Low disk space can reduce system performance";
//   Ctrl+Shift+Esc opens Task Manager; "Review the Performance and Startup apps tabs";
//   Start > Settings > System > Storage.
// - support.microsoft.com, "Use a screen reader to navigate Windows support tools"
//   (updated 2026-08-24): type "Task manager" in the Windows search bar, or
//   Ctrl+Shift+Esc; the Performance page shows "CPU usage, memory usage, disk activity,
//   Wi-Fi, and GPU performance".
// - support.microsoft.com, "Free up drive space in Windows": "If your PC is running out
//   of storage space, you may notice slower performance or trouble installing Windows
//   updates." (read as a search excerpt)
// - support.apple.com/guide/mac-help, "If your Mac runs slowly" (mchlp1731, macOS 27
//   guide): "Your computer's startup disk may not have enough free disk space"; "An app
//   you're using may require more memory than your Mac has easily available."
// - support.apple.com/guide/mac-help, "If your Mac sleeps or wakes unexpectedly": "go to
//   Applications > Utilities > Activity Monitor".
// - Activity Monitor User Guide (actmntr34865 "Check if your Mac needs more RAM", actmntr1004
//   "View memory usage", with "Swap Used"): pages for CPU, Memory, Energy, Disk and Network; Memory
//   Pressure "Green ... Yellow: Your computer might eventually need more RAM. Red: Your
//   computer needs more RAM"; "When you have free or unused memory, your computer
//   performance does not necessarily improve." (some read as search excerpts)
// - support.apple.com/en-us/102624 (2026-10-16): "choose System Settings from the Apple
//   menu, click General in the sidebar, then click Storage on the right."
// Re-checked by an independent reviewer the same day. Not verified, so not in the lesson: opening Activity Monitor from Spotlight, and
// right-clicking Start for Task Manager (seen only in a search excerpt).
//
// The "check the AI" step (an AI says "buy more RAM" when the disk is full) is in checkTheAi.js.

import { insideAComputerAi } from './checkTheAi';

const insideAComputer = {
  slug: 'inside-a-computer',
  number: 1,
  free: true,
  title: "What's inside a computer, and why it's slow",
  situation: 'Sam from Accounts writes: "My laptop has been crawling since Monday. Can I get a new one?" A new laptop costs money and days of setting up. Often the cause is one part being overloaded, and you can see which one in two minutes, if you know the three parts that decide how fast a computer feels.',
  level: 'Beginner',
  hours: 1,
  skills: ['processor (CPU)', 'memory (RAM)', 'storage (SSD, HDD)', 'Task Manager', 'Activity Monitor'],
  overview: 'Learn the three parts that decide how fast a computer feels, the symptom each one gives when it runs out, work a "slow laptop" ticket, then read the real numbers on your own Windows PC or Mac.',
  steps: [
    {
      id: 'three-parts',
      kind: 'read',
      title: 'Three parts decide how fast it feels',
      minutes: 6,
      body: `**Why first.** "The computer is slow" sounds like one problem, but it is usually one of three parts running out. Each one has a different fix, and only one of them is "buy more". Guess wrong, and you spend money and still wait.

Think of a computer as a small kitchen:

| Part | Plain meaning | In the kitchen | Common names |
|---|---|---|---|
| **Processor** | Does the work: every calculation, every click | The cook | **CPU** (central processing unit), "chip" |
| **Memory** | Holds what you are working on *right now* | The countertop | **RAM** (random-access memory) |
| **Storage** | Keeps everything, even when the power is off | The pantry | **Disk**, **drive**, **SSD**, **HDD** |

A fast cook with a tiny countertop keeps walking to the pantry. A huge pantry does not help a cook who is already busy. That is why the question is never "is it a good computer?" but **"which part is running out?"**

**Memory forgets, storage keeps.** Memory is **volatile**: it empties when the computer turns off, which is why unsaved work is lost in a power cut. Storage is **non-volatile**: your files are still there tomorrow. When memory runs short, the computer borrows space on the storage to make room (Windows calls it the paging file, a Mac calls it swap). Storage is much slower than memory, so everything slows down.

**Two kinds of storage.** An **HDD** (hard disk drive) has a spinning disk inside. An **SSD** (solid-state drive) has no moving parts and is much faster. **NVMe** is a newer, faster kind of SSD connection. Space is measured in **gigabytes (GB)**: a laptop's storage is often a few hundred GB.

**The other parts you'll hear about.** The **motherboard** connects everything. The **GPU** (graphics processing unit) draws the screen. The **NIC** (network interface card) connects to the network, which is Tutorial 3. These are usually not the reason a computer feels slow.

CompTIA's **Tech+** exam topics list these same parts: motherboard, CPU, RAM, storage, NIC and GPU.

**In short:** the processor does the work, memory holds the work in progress, storage keeps everything. A slow computer is usually one of the three running out.`,
    },
    {
      id: 'symptoms',
      kind: 'read',
      title: 'Which part is running out? Read the symptoms',
      minutes: 6,
      body: `**Why first.** You can often tell which part is struggling before opening any tool, just from how the slowness looks. Then the tool confirms it.

| What you notice | Most likely part | Why |
|---|---|---|
| Fans are loud, everything lags, one app shows as busy | **Processor** | Something is keeping the cook busy all the time |
| Fine with a few apps open. Slow with many tabs and apps, and switching between them takes seconds | **Memory** | The countertop is full, so the computer keeps moving work to storage and back |
| "Disk almost full" warnings, updates won't install, saving takes long | **Storage, full** | No room left in the pantry |
| Slow for the first minutes after switching on, then fine | **Startup apps** or an **update** | Many programs start at once, or an update is working in the background |

**Storage really matters.** Microsoft's advice for slow PCs says it plainly: *"Low disk space can reduce system performance"*. Its help pages also warn that a PC running out of space may have trouble installing Windows updates. Apple's help for a slow Mac also lists a startup disk without *"enough free disk space"* among the causes.

**More memory isn't always the answer.** Apple's Activity Monitor guide notes that free memory *"does not necessarily improve"* performance. If memory isn't the part that is running out, adding more changes nothing. That's why "buy more RAM" is a guess until you have looked.

**Ask before you open anything.** Two questions often tell you more than any tool:
1. **When did it start?** "Since this morning" points at something that changed: an update, a new program.
2. **What changed?** A new app, a big download, a project with huge files.

IT teams write problems down as **tickets** (a written request for help), and they look for the **root cause**, the thing that really made the problem happen. Asking first is the start of their method, and CompTIA's Tech+ topics name it: identify the problem, test a theory, put the fix in place, write down what you found.

**In short:** match the symptom to the part, ask when it started and what changed, then use a tool to confirm before you spend anything.`,
    },
    {
      id: 'check-symptoms',
      kind: 'quiz',
      title: 'Check: match the symptom to the part',
      minutes: 4,
      questions: [
        {
          q: 'Dana\'s laptop is quick with two apps open, but with 40 browser tabs, email and a video call, switching windows takes several seconds. Which part is most likely running out?',
          options: ['Processor (CPU)', 'Storage (SSD)', 'Memory (RAM)', 'The network'],
          answer: 2,
          explain: 'Slow only when many things are open, and slow to switch between them, is the classic memory symptom. The computer keeps moving work out to storage and back.',
        },
        {
          q: 'Windows keeps saying the C: drive (its main storage) is almost full, and an update has failed three times. What is the most likely cause of the failed update?',
          options: ['Storage is almost full', 'The processor is too old', 'Not enough memory', 'The monitor is set to the wrong resolution'],
          answer: 0,
          explain: 'Microsoft says a PC running out of storage may be slower and have trouble installing updates. Free up space first.',
        },
        {
          q: 'Which part keeps your files when the computer is switched off?',
          options: ['Memory (RAM), because it is non-volatile', 'The processor', 'Memory and storage both lose everything', 'Storage (SSD or HDD), because it is non-volatile'],
          answer: 3,
          explain: 'Storage is non-volatile: it keeps everything with the power off. Memory is volatile, which is why unsaved work is lost in a power cut.',
        },
        {
          q: 'A laptop is slow only for the first five minutes after it starts, then fine. What would you check first?',
          options: ['Whether a faster SSD is on sale', 'The programs that start automatically, and any update running', 'The battery', 'The screen brightness'],
          answer: 1,
          explain: 'Slow at start, fine later, points at many programs starting at once or an update working. On Windows, Task Manager has a Startup apps page for exactly this.',
        },
        {
          q: 'Before opening any tool, which question tells you the most about a sudden slowdown?',
          options: ['How much did the computer cost?', 'Which brand is it?', 'When did it start, and what changed?', 'Have you tried a different mouse?'],
          answer: 2,
          explain: 'A sudden change usually has a cause that changed too: an update, a new app, a big download. Timing narrows the search fast.',
        },
      ],
    },
    {
      id: 'cards-parts',
      kind: 'cards',
      title: 'Flashcards: the parts and their words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'cpu', front: 'CPU (processor)', back: 'Does the work: every calculation and click. Busy all the time? Fans loud and everything lags.', difficulty: 'easy', tags: ['hardware'] },
        { id: 'ram', front: 'RAM (memory)', back: 'Holds what you are working on right now. Volatile: empties when the power goes off.', difficulty: 'easy', tags: ['hardware'] },
        { id: 'storage', front: 'Storage (disk, drive)', back: 'Keeps your files and programs, even with the power off. Non-volatile.', difficulty: 'easy', tags: ['hardware'] },
        { id: 'ssd-hdd', front: 'SSD vs HDD', back: 'An SSD (solid-state drive) has no moving parts and is much faster. An HDD (hard disk drive) has a spinning disk.', difficulty: 'medium', tags: ['hardware'] },
        { id: 'volatile', front: 'Volatile vs non-volatile', back: 'Volatile forgets when the power goes off (memory). Non-volatile keeps it (storage).', difficulty: 'medium', tags: ['hardware'] },
        { id: 'swap', front: 'Page file / swap', back: 'Space on storage the computer borrows when memory is full. Storage is slower, so everything slows down.', difficulty: 'hard', tags: ['performance'] },
        { id: 'startup-apps', front: 'Startup apps', back: 'Programs that start by themselves when you sign in. Too many make the first minutes slow.', difficulty: 'easy', tags: ['performance'] },
        { id: 'memory-pressure', front: 'Memory Pressure (Mac)', back: 'Activity Monitor\'s graph of how well memory keeps up. Green is fine, yellow might need more RAM later, red needs more RAM.', difficulty: 'medium', tags: ['performance', 'mac'] },
      ],
    },
    {
      id: 'slow-laptop-ticket',
      kind: 'scenario',
      title: 'Ticket: the slow laptop',
      minutes: 6,
      ticket: '**From:** Sam, Accounts\n\n"My laptop has been crawling since Monday. Saving a spreadsheet takes ages and it keeps asking me to restart for an update that never finishes. Can I get a new one?"',
      start: 'first',
      nodes: {
        first: {
          text: 'Sam\'s laptop is a Windows 11 machine, two years old. You will fix it as a ticket: find the root cause, not only the symptom. What do you do first?',
          choices: [
            { label: 'Order a new laptop, as Sam asked', explain: 'Nothing says the laptop is worn out yet. A new one costs money and days of setting up. Find which part is struggling first.' },
            { label: 'Ask what changed around Monday', to: 'monday', explain: 'Sam said "since Monday". A sudden change usually has a cause that changed too.' },
            { label: 'Order more memory (RAM)', explain: 'That\'s a guess. Nothing in the ticket points at memory: the clues are slow saving and an update that won\'t finish.' },
          ],
        },
        monday: {
          text: 'Sam thinks: "On Monday I downloaded last year\'s client videos to make a short summary video. Oh, and a warning popped up about the disk, I closed it." What do you look at?',
          choices: [
            { label: 'Storage settings to see how full the drive is, and Task Manager to rule out memory and the processor', to: 'storage', explain: 'A big download, a disk warning, slow saving and a failing update all point at storage running out.' },
            { label: 'Turn off the antivirus (the program that blocks harmful software) to speed things up', explain: 'Turning off protection to gain speed swaps one problem for a worse one, and nothing points at the antivirus. Follow the clues: the disk warning.' },
          ],
        },
        storage: {
          text: 'In **Settings ► System ► Storage**, the C: drive (Windows\' main storage) shows **3 GB free of 256 GB**. File Explorer shows the **Downloads** folder at 140 GB: the client videos. In **Task Manager** (`Ctrl`+`Shift`+`Esc`), the Performance page shows memory at 45% and the processor mostly quiet. What now?',
          choices: [
            { label: 'Delete the whole Downloads folder', to: 'wiped' },
            { label: 'Ask Sam which videos are already saved on the team\'s shared drive (a folder on the company network the team shares), and move the rest there', to: 'moved', explain: 'Free the space without losing anything: check where the other copies are before you delete a single file.' },
            { label: 'Add more memory anyway', explain: 'Memory is at 45%, so it isn\'t what is running out. The drive is almost full: fix that.' },
          ],
        },
        wiped: {
          text: 'The space comes back, but Sam\'s Downloads also held the only copy of two signed contracts. Files this big are too large for the Recycle Bin, so Windows deleted them for good. Deleting before checking what is inside turned a slow laptop into lost work.',
          end: 'retry',
        },
        moved: {
          text: 'All but three videos were already on the shared drive. You move those three there, then delete the local copies. The C: drive now has **143 GB free**. What next?',
          choices: [
            { label: 'Restart and let the update finish, then try saving the spreadsheet', to: 'fixed', explain: 'The update needed space to install. Check the original symptoms are gone before you close the ticket.' },
            { label: 'Close the ticket straight away', explain: 'You haven\'t checked that the problem is gone. Test the symptoms Sam reported: the update and saving.' },
          ],
        },
        fixed: {
          text: 'The update installs, and the spreadsheet saves in a second. **Root cause:** the drive was almost full after a large download. **Fix:** moved the videos to the shared drive. **No new laptop needed.** You write the ticket up and tell Sam to keep big media files on the shared drive.',
          end: true,
        },
      },
    },
    insideAComputerAi,
    {
      id: 'build-look-inside',
      kind: 'build',
      title: 'Build it: read your own computer\'s numbers',
      minutes: 15,
      body: `Now look at the real thing. These steps only **look**: don't end any tasks or delete anything. Follow the steps for your computer. They were checked against Microsoft's and Apple's own help pages on 8 December 2026; if a menu has moved, the help page for your version will have the new path. On a work computer, your company may block some of these tools: if one won't open, that is your IT team's setting. Note it and move on.

**On Windows 11**

1. **Open Task Manager:** press \`Ctrl\`+\`Shift\`+\`Esc\`. Or select **Search** on the taskbar (or press the Windows key), type *Task manager* and press \`Enter\`.
2. Choose **Performance** on the left. Select **CPU**, then **Memory**, then each **Disk**. Write down how busy the processor is (a percentage), how much memory is in use out of the total and, for each disk, its **Active time** (how busy it is, not how full).
3. Choose **Startup apps** on the left. Count how many are **Enabled**. (Look only. Changing them is a decision for another day, or for your IT team.)
4. **Check your storage:** **Start ► Settings ► System ► Storage**. Write down how much space is free, and which category takes the most.

**On a Mac**

1. **Open Activity Monitor:** open a **Finder** window (the Mac's file browser, the smiling face in the Dock) and go to **Applications ► Utilities ► Activity Monitor**.
2. Click **CPU** at the top. At the bottom of the window, **Idle** is the share of time the processor has nothing to do: how busy it is = 100% minus Idle. Then click **Memory** and note the colour of the **Memory Pressure** graph: green means memory is keeping up, yellow that it might need more later, red that it needs more.
3. Click **Disk** and look at the activity.
4. **Check your storage:** **Apple menu ► System Settings ► General ► Storage** (macOS 13 Ventura or later). The bar shows how much each category uses: write down how much is free, and which category takes the most.

**Then, in your Troubleshooting notes** (from Start here), write three lines: processor busy %, memory in use (or Memory Pressure colour), storage free. If your computer ever feels slow, compare with these numbers.`,
      checklist: [
        'I opened Task Manager or Activity Monitor',
        'I wrote down how busy the processor and memory are',
        'I wrote down how much storage is free',
        'I added the three numbers to my Troubleshooting notes',
      ],
    },
  ],
};

export default insideAComputer;
