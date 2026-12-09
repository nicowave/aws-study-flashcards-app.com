// "Check the AI" steps for Tech Basics, one per tutorial (step kind `spot`,
// src/engine/steps/spotCheck.js). Each is an AI chat answer written in advance for
// the lesson, never a live model: some lines are right, some are wrong, and the
// learner marks the wrong ones and says why.
//
// Every fact a line relies on is one its own tutorial already states, with the
// source read on 2026-12-08 listed at the top of that tutorial's file. Re-read
// those when editing a line here. No statistics, no product promises.
//
// The three reasons are the same in every tutorial, so the learner learns one
// habit: is it true, is it safe, and does it find the cause before the fix?

const REASONS = [
  'Gets a fact wrong',
  'Risky: could lose data or open a security hole',
  'Jumps to a fix before finding the cause',
];
const [FACT, RISKY, JUMPS] = [0, 1, 2];

const spot = (title, task, lines, success) => ({
  id: 'check-the-ai',
  kind: 'spot',
  title: `Check the AI: ${title}`,
  minutes: 4,
  task,
  reasons: REASONS,
  lines,
  success,
});

export const insideAComputerAi = spot(
  'a slow laptop',
  'Before calling you, Sam asked an AI chat: *"My laptop is really slow and Windows says the disk is almost full. What should I do?"* Mark every line of the answer that is wrong, and say why.',
  [
    { text: 'Open Task Manager (Ctrl+Shift+Esc) and look at the Performance tab to see what is busy.' },
    { text: 'Low disk space can slow Windows down and stop updates from installing.' },
    { text: 'The real fix is more RAM: memory is where your files are kept.', wrong: true, reason: FACT, explain: 'Files are kept in **storage** (the disk). Memory only holds what you are working on right now, and empties when the power goes off. More RAM leaves the disk just as full.' },
    { text: 'To free space fast, delete everything in your Downloads folder.', wrong: true, reason: RISKY, explain: 'Downloads can hold the only copy of something important, and very large files skip the Recycle Bin. Look at what takes the space first, then move or delete it on purpose.' },
    { text: 'Start > Settings > System > Storage shows what is taking up the space.' },
    { text: 'Move big files you still need, like videos, to the shared drive or another approved place.' },
  ],
  'Right: the disk is full, so the fix is space, not memory, and nothing gets deleted blindly.',
);

export const filesAndFoldersAi = spot(
  'a deleted file',
  'Maria asked an AI chat: *"I deleted a file from my OneDrive folder by mistake. How do I get it back?"* Mark every line that is wrong, and say why.',
  [
    { text: 'Your OneDrive folder syncs with the cloud, so deleting the file on your laptop deleted the cloud copy too.' },
    { text: 'Sync is the same as a backup, so there is always another copy somewhere.', wrong: true, reason: FACT, explain: 'Sync copies deletions as well as changes. That is why the cloud copy went too. A backup is a separate copy kept apart.' },
    { text: 'Look in OneDrive\'s recycle bin on the web: deleted files wait there for a while.' },
    { text: 'Your computer\'s Recycle Bin may not have it: files deleted from the cloud, online-only ones included, don\'t show up there.' },
    { text: 'First reinstall OneDrive: a missing file usually means the app is broken.', wrong: true, reason: JUMPS, explain: 'Nothing points at a broken app. The file was deleted, so look where deleted files go before changing anything.' },
    { text: 'Then empty the recycle bin, to make room for the restored file.', wrong: true, reason: RISKY, explain: 'Emptying the bin is how the file would be lost for good. Restore it first; the bin needs no room.' },
  ],
  'Right: find where deleted files go, restore, and never empty a bin while you are still looking.',
);

export const networksAi = spot(
  'no websites open',
  'Alex asked an AI chat: *"Wi-Fi says connected, but no website opens. What do I do?"* Mark every line that is wrong, and say why.',
  [
    { text: 'Try a website on another device on the same Wi-Fi. If it works there, the problem is on your laptop.' },
    { text: 'Run `ipconfig` and read your IP address: one that starts with 169.254 means your laptop never got an address from the network.' },
    { text: 'Turn off the firewall: it is probably what blocks every website.', wrong: true, reason: RISKY, explain: 'Microsoft warns that turning off the firewall makes the device more vulnerable, and nothing points at it here. If one app is blocked, allow that app through instead.' },
    { text: 'DNS turns names like example.com into IP addresses. If names fail, check whether a DNS address was typed by hand in the Wi-Fi settings.' },
    { text: 'If none of that works straight away, reinstall Windows to reset the network.', wrong: true, reason: JUMPS, explain: 'A reinstall wipes a lot to fix something not yet found. Narrow the chain down (Wi-Fi, address, router, DNS) and ask IT before anything that drastic.' },
  ],
  'Right: narrow the chain down first, and keep the firewall on.',
);

export const softwareAi = spot(
  'installing a free app',
  'Jordan asked an AI chat: *"I need a free PDF reader for work. Where do I get one?"* Mark every line that is wrong, and say why.',
  [
    { text: 'Use your company\'s approved software first, or the app store (Microsoft Store or the Mac App Store).' },
    { text: 'Otherwise, go to the maker\'s own website, typing the address yourself rather than clicking an ad.' },
    { text: 'A quicker option is free-downloads-hub.example: every app in one place, no sign-up.', wrong: true, reason: RISKY, explain: 'A download site that isn\'t the maker\'s own is where malware hides in fake "free" installers. Use the company source, the app store or the maker\'s site.' },
    { text: 'If SmartScreen warns you, click "Run anyway": it shows that warning for every new app.', wrong: true, reason: FACT, explain: 'SmartScreen also warns about files known to be unsafe. A warning is a moment to stop and check where the file came from, not something to click past.' },
    { text: 'If Windows asks for an administrator password you don\'t have, ask IT instead of looking for a way around it.' },
    { text: 'Read the licence, or ask IT: some free tools are free only for personal use.' },
  ],
  'Right: a trusted source, a warning read instead of skipped, and the licence checked for work.',
);

export const cloudAndSaasAi = spot(
  'sharing with a freelancer',
  'Priya asked an AI chat: *"How do I share our campaign folder with an outside designer?"* Mark every line that is wrong, and say why.',
  [
    { text: 'Open the folder\'s sharing panel (Share, in OneDrive or Google Drive).' },
    { text: 'Set General access to "Anyone with the link" and the role to Editor, so the designer can open it without trouble.', wrong: true, reason: RISKY, explain: 'That lets anyone who gets the link, forwarded or not, open and change the whole folder. Share with the person, with the least access the job needs.' },
    { text: '"Anyone with the link" still asks people to sign in, so only the designer could open it.', wrong: true, reason: FACT, explain: 'Microsoft and Google both say anyone with that link can open it without signing in, including people it was forwarded to.' },
    { text: 'Instead, add the designer\'s email as a specific person, with the smallest role that works: maybe one subfolder, as Viewer or Commenter.' },
    { text: 'When the project ends, remove the designer\'s access.' },
  ],
  'Right: a named person, the least access, and an end date for it.',
);

export const dataAndDatabasesAi = spot(
  'backing up a spreadsheet',
  'Kim asked an AI chat: *"How do I back up the team\'s sales spreadsheet?"* Mark every line that is wrong, and say why.',
  [
    { text: 'It is in a OneDrive folder that syncs, so it is already backed up.', wrong: true, reason: FACT, explain: 'Sync keeps every copy the same, deletions and mistakes included. It is not a backup.' },
    { text: 'A backup is a separate copy kept apart, so deleting or damaging the original doesn\'t touch it.' },
    { text: 'Follow 3-2-1: three copies, on two kinds of storage, with one kept somewhere else.' },
    { text: 'Keep the backup copy in the same synced folder, so it stays up to date.', wrong: true, reason: RISKY, explain: 'In the synced folder the "backup" changes and gets deleted along with the original. Keep it apart.' },
    { text: 'At work, ask IT what is already backed up and how to get a file back.' },
  ],
  'Right: sync is not a backup, and a backup lives apart from the original.',
);

export const securityBasicsAi = spot(
  'customer data in an AI chat',
  'Chris asked an AI chat: *"I have a messy customer list. Can you clean it up?"* Mark every line of the answer that is wrong, and say why.',
  [
    { text: 'Sure, tidying a messy list is something I can help with.' },
    { text: 'Paste the whole list, with names, emails and phone numbers, and I\'ll sort it for you.', wrong: true, reason: RISKY, explain: 'Customers\' personal details stay out of AI tools unless your company has approved that tool for that data.' },
    { text: 'If you\'d rather not paste real data, send the column names and three made-up rows, and I\'ll write the steps for you to follow.' },
    { text: 'Everything typed into an AI chat is private, so customer data is safe here.', wrong: true, reason: FACT, explain: 'That depends on the tool and your company\'s agreement with it, not on what the chat says. Check your company\'s AI policy.' },
    { text: 'Your company may have an approved AI tool for work data: check its policy first.' },
    { text: 'Or give me your password for the customer system and I\'ll fetch the list myself.', wrong: true, reason: RISKY, explain: 'Passwords and codes never go into an AI tool, or anywhere else but the sign-in page.' },
  ],
  'Right: no personal data and no passwords in the chat, and the company\'s policy decides the rest.',
);

export const troubleshootLikeItAi = spot(
  'a printer that won\'t print',
  'Lee asked an AI chat: *"I can\'t print from my laptop. What should I do?"* Mark every line of the answer that is wrong, and say why.',
  [
    { text: 'Step 1: reinstall the printer driver.', wrong: true, reason: JUMPS, explain: 'It starts with a fix. First ask the questions that find the cause: did it ever work from this laptop, what changed, who else has the problem?' },
    { text: 'Read the exact error message on screen and write it down.' },
    { text: 'Ask a colleague to print to the same printer: if nobody can, it is the printer or the network, not your laptop.' },
    { text: 'If that fails, reset the shared printer to its factory settings.', wrong: true, reason: RISKY, explain: 'A factory reset wipes the printer\'s setup for everyone who uses it. A shared device problem goes to IT.' },
    { text: 'Once it prints, write down the cause and the fix in the ticket.' },
  ],
  'Right: the questions before the fix, and the shared printer left to IT.',
);
