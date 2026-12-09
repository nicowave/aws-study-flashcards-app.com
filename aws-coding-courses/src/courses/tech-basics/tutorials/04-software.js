// Tutorial 4: software. Where to get it safely, what the warnings and password
// prompts mean, why updates matter, what a licence lets you do, a "won't install"
// ticket, then the learner checks updates and versions on their own computer.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - support.microsoft.com, "How to install programs from online sources": "You should
//   download and install programs only from trusted publishers and retail websites."
// - support.microsoft.com, "Protect your PC from unwanted software" (lists Windows 10):
//   "Download apps only from trusted sources, such as Microsoft Store".
// - learn.microsoft.com, Microsoft Defender SmartScreen: checks downloads against files
//   "well known and downloaded frequently. If the file isn't on that list, Microsoft
//   Defender SmartScreen shows a warning, advising caution"; "If there's no reputation, the
//   item is marked as a higher risk".
// - learn.microsoft.com, User Account Control: "When changes to the system require
//   administrator-level permission, UAC notifies the user, giving the opportunity to approve
//   or deny the change."
// - support.apple.com/en-us/102445 (2026-05-27): Gatekeeper "designed to ensure that only
//   trusted software runs on your Mac"; "The safest place to get apps for your Mac is the App
//   Store"; notarized = "Apple checked it for malicious software and none was detected";
//   Open Anyway in Privacy & Security only if certain it is "from a trustworthy source".
// - support.apple.com/guide/mac-help, "asked for an administrator password": "Be sure you
//   know which app is requesting this information."
// - cisa.gov, "Understanding Patches and Software Updates" (2023-02-23): "only download
//   software updates from trusted vendor websites. Do not trust a link in an email message";
//   "Always visit vendor sites directly rather than clicking on advertisements or email
//   links"; "keep your software up to date".
// - support.microsoft.com, "Install Windows updates": Start > Settings > Windows Update >
//   "Check for Windows updates"; "keep your device running smoothly and securely".
// - support.apple.com/en-us/108382: Apple menu > System Settings > General > Software
//   Update; Apple recommends the latest macOS "To maintain your computer's security,
//   stability, and compatibility". App Store guide: Updates > Update or Update All.
// - support.microsoft.com, "Uninstall or remove apps and programs in Windows": Start >
//   Settings > Apps > Installed apps.
// - support.microsoft.com, "What's the difference between Microsoft 365 and Office 2024":
//   "Microsoft 365 is a subscription service"; "Office 2024 is sold as a one-time purchase";
//   "Security updates are included, but you won't get any new features."
// - support.microsoft.com, "What version of Office am I using?": File > Account (or Help) >
//   About Excel on Windows; on a Mac, Word > About Word shows "the version number as well
//   as the license type".
// - opensource.org/osd: "Open source doesn't just mean access to the source code";
//   creativecommons.org: CC licences give a "some rights reserved" option.
// - comptia.org Tech+ page: its web summary lists "Device security: anti-malware, firewalls,
//   patching" and software types, but not licensing or installation: the lesson doesn't say
//   Tech+ covers them.
// - learn.microsoft.com SmartScreen also checks "a list of reported malicious software sites and
//   programs known to be unsafe". CISA: "Attackers may target vulnerabilities for months or even
//   years after updates are available." Microsoft 365 vs Office 2024: one-time purchases "can be
//   installed once on either a PC or Mac".
// Re-checked by an independent reviewer the same day. Not verified, so not in the lesson: the
// exact SmartScreen dialog text and its colour; that Installed apps
// shows each app's version.
//
// The "check the AI" step (an AI recommends a download site that isn't the vendor's) is in checkTheAi.js.

import { softwareAi } from './checkTheAi';

const software = {
  slug: 'software',
  number: 4,
  title: 'Software: installs, updates and licences',
  situation: 'Ana from Marketing needs to make a video smaller for an email. She finds a free converter through a search ad, and Windows shows a warning, then asks for an administrator password she doesn\'t have. Those two prompts are doing their job. Knowing what they mean, and where software should come from, saves her laptop and the company a bad week.',
  level: 'Beginner',
  hours: 1,
  skills: ['safe downloads', 'warnings and admin prompts', 'updates', 'licences'],
  overview: 'Learn where software should come from, what the warnings and password prompts protect you from, why updates matter and what a licence lets you do. Then work a "won\'t install" ticket and check updates and versions on your own computer.',
  steps: [
    {
      id: 'where-software-comes-from',
      kind: 'read',
      title: 'Where software should come from',
      minutes: 6,
      body: `**Why first.** Installing a program gives it the keys to your computer: your files, your browser, often your network. A fake "free" download is one of the easiest ways for harmful software (**malware**) to get in. Where you get software from matters more than which button you click.

**Safe sources, in order:**

| Source | Why it is safer |
|---|---|
| **Your company's way of installing software** (ask IT) | Checked and licensed for work |
| **The app store**: Microsoft Store on Windows, App Store on a Mac | Apple calls the App Store *"the safest place to get apps for your Mac"*. A Microsoft support page (written for Windows 10) names the Store as a trusted source. |
| **The maker's own website**, typed in yourself | Microsoft: download *"only from trusted publishers and retail websites"* |

Not on the list: links in ads, pop-ups and emails. The US Cybersecurity and Infrastructure Security Agency (CISA) says: *"Always visit vendor sites directly rather than clicking on advertisements or email links."* A **vendor** is the company that makes the software.

**The two warnings, and what they mean.**
- **A warning on Windows** usually comes from **SmartScreen**. Microsoft says it warns when a download is on a list of programs *"known to be unsafe"*, or when it isn't among files that are *"well known and downloaded frequently"*: no reputation means *"higher risk"*.
- **A Mac that won't open an app** is **Gatekeeper**, which Apple says is *"designed to ensure that only trusted software runs on your Mac"*. Apple's **Open Anyway** button exists, but only for an app you are sure is *"from a trustworthy source"*.

**The password prompt.** Installing often changes the whole computer, so it needs an **administrator** (an account allowed to change system settings). On Windows this is **User Account Control**, which *"notifies the user, giving the opportunity to approve or deny the change"*. On a Mac you're asked for an administrator name and password, and Apple's advice is: *"Be sure you know which app is requesting this information."* At work you often aren't an administrator on purpose. Don't borrow someone's password to get past it.

**In short:** company source, app store, or the maker's site typed in yourself. A warning or a password prompt is a moment to stop and check, not an obstacle to click past.`,
    },
    {
      id: 'updates-and-licences',
      kind: 'read',
      title: 'Updates and licences',
      minutes: 6,
      body: `**Why first.** "Remind me tomorrow" on an update feels harmless, and so does installing a "free" tool for work. The first leaves a known hole open. The second can break the rules your company agreed to.

**Updates close holes.** CISA's advice is simple: *"keep your software up to date"*. It warns that *"attackers may target vulnerabilities for months or even years after updates are available"*. A **vulnerability** is a weakness in software that an attacker can use. Apple recommends the latest macOS *"to maintain your computer's security, stability, and compatibility"*. Where to check:
- **Windows 11:** **Start ► Settings ► Windows Update**, then **Check for updates**.
- **Mac:** **Apple menu ► System Settings ► General ► Software Update**. Apps from the App Store update under **Updates** in the App Store.
- **Other apps** often have their own **Check for updates**, or update themselves.

Updates come only from the same safe places as the software itself. CISA: *"Do not trust a link in an email message"* that offers one.

**A licence is the permission to use software.** Usually you don't own the program itself, only the right to use it on the licence's terms. Three kinds you will meet:

| Kind | What it means | Source |
|---|---|---|
| **Subscription** | You pay monthly or yearly, and get new versions while you pay | *"Microsoft 365 is a subscription service"* |
| **One-time purchase** | You pay once for one version. It gets security fixes but no new features. | *"Office 2024 is sold as a one-time purchase"* |
| **Open source** | The source code (the program's written instructions) comes with it, and the licence lets anyone use, change and pass it on | The Open Source Initiative: open source *"doesn't just mean access to the source code"*: the terms matter |

Pictures, icons and music have licences too. **Creative Commons** licences give a *"some rights reserved"* option, such as "use it, but credit the creator".

**At work, the company's licence is what counts.** Before using a free tool for work, read its licence or ask IT: some are free only for personal use. Licences can also limit the number of computers: Microsoft says its one-time purchases *"can be installed once on either a PC or Mac"*.

**In short:** update from safe places, and soon. Know whether a tool is a subscription, a one-time purchase or open source, and use work software under the company's licence.`,
    },
    {
      id: 'check-software',
      kind: 'quiz',
      title: 'Check: safe installs and updates',
      minutes: 4,
      questions: [
        {
          q: 'You need a PDF tool. Which source is the safest?',
          options: ['The first ad in the search results', 'A link a stranger emailed you', 'Your company\'s approved software, or the app store', 'Any site that says "free download"'],
          answer: 2,
          explain: 'Company-approved software and the app stores come first. CISA warns against clicking ads or email links for software.',
        },
        {
          q: 'Windows shows a SmartScreen warning when you open a download. What does it mean?',
          options: ['The file may be unsafe, or isn\'t well known yet: stop and check where it came from', 'The file is certainly a virus', 'Your computer needs more memory', 'The file is too big'],
          answer: 0,
          explain: 'SmartScreen warns about files known to be unsafe, and about files that aren\'t well known and frequently downloaded. It doesn\'t always mean the file is harmful, but it is a reason to stop and check the source.',
        },
        {
          q: 'An installer asks for an administrator password you don\'t have. What should you do?',
          options: ['Ask a colleague for theirs', 'Try passwords until one works', 'Turn off User Account Control', 'Stop, and ask IT whether the software is approved'],
          answer: 3,
          explain: 'The prompt exists because installing changes the whole computer. At work, IT decides what gets installed, and borrowing a password breaks that safety net.',
        },
        {
          q: 'An email says "Your browser is out of date, click here to update". What do you do?',
          options: ['Click the link quickly', 'Update from the browser\'s own settings or the app store, not from the email', 'Forward it to colleagues', 'Reply to ask if it is real'],
          answer: 1,
          explain: 'CISA: do not trust a link in an email message offering an update. Use the software\'s own update feature.',
        },
        {
          q: 'What is the difference between a subscription and a one-time purchase?',
          options: ['There is none', 'A one-time purchase gets every future version free', 'A subscription is paid monthly or yearly and gets new versions; a one-time purchase is paid once for one version', 'A subscription can\'t get security updates'],
          answer: 2,
          explain: 'Microsoft\'s comparison: Microsoft 365 is a subscription; Office 2024 is a one-time purchase that gets security updates but no new features.',
        },
      ],
    },
    {
      id: 'cards-software',
      kind: 'cards',
      title: 'Flashcards: software words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'malware', front: 'Malware', back: 'Harmful software: it steals, spies, shows ads or locks your files. Often hides in fake "free" downloads.', difficulty: 'easy', tags: ['security'] },
        { id: 'vendor', front: 'Vendor', back: 'The company that makes and sells a piece of software. Get it from their own site, typed in yourself.', difficulty: 'easy', tags: ['software'] },
        { id: 'smartscreen', front: 'SmartScreen (Windows)', back: 'Warns when a download is known to be unsafe, or isn\'t well known yet. A reason to stop and check.', difficulty: 'medium', tags: ['security', 'windows'] },
        { id: 'gatekeeper', front: 'Gatekeeper (Mac)', back: 'Lets only trusted software open: from the App Store or developers Apple identifies.', difficulty: 'medium', tags: ['security', 'mac'] },
        { id: 'admin', front: 'Administrator account', back: 'An account allowed to change system settings and install software. At work, often only IT has one.', difficulty: 'easy', tags: ['security'] },
        { id: 'uac', front: 'User Account Control (UAC)', back: 'The Windows prompt that asks you to approve a change needing administrator rights, such as an install.', difficulty: 'medium', tags: ['security', 'windows'] },
        { id: 'licence', front: 'Licence', back: 'The permission to use software on certain terms. Usually you don\'t own the program, only the right to use it.', difficulty: 'easy', tags: ['licensing'] },
        { id: 'open-source', front: 'Open source', back: 'Software whose source code comes with it, under a licence that lets anyone use, change and pass it on.', difficulty: 'medium', tags: ['licensing'] },
      ],
    },
    {
      id: 'wont-install-ticket',
      kind: 'scenario',
      title: 'Ticket: it won\'t install',
      minutes: 6,
      body: 'A ticket is a problem told one decision at a time, the way you would really work it.',
      ticket: '**From:** Ana, Marketing\n\n"The video converter won\'t install! Windows showed a warning, I clicked Run anyway, and now it asks for an admin password I don\'t have. Can someone type it in for me?"',
      start: 'first',
      nodes: {
        first: {
          text: 'You work it as a ticket (a written request for help): find the root cause, the thing that really started the problem, not only the symptom you see. Ana\'s laptop is a work Windows 11 machine. What do you do first?',
          choices: [
            { label: 'Ask where the converter came from', to: 'source', explain: 'The warning was about the file, so where it came from decides everything else.' },
            { label: 'Turn off SmartScreen so the warning goes away', explain: 'The warning was the first thing that tried to stop the file. Turning protection off to make a warning disappear is never the fix.' },
            { label: 'Ask IT to wipe the laptop at once', explain: 'Too early: the password prompt stopped the install. Find out what the file is first, so IT can decide what needs checking.' },
          ],
        },
        source: {
          text: 'Ana found it through an ad at the top of the search results, on a site called *free-video-tools.example*. The file is *VideoConverterPRO_setup.exe* (an **installer**: a program that puts another program on your computer). What now?',
          choices: [
            { label: 'Type in a colleague\'s administrator password', to: 'borrowed' },
            { label: 'Delete the download, tell IT security the file\'s name and the site, and ask Ana what she needs to get done', to: 'need', explain: 'An ad, a site that isn\'t the maker\'s, and a warning: reasons enough not to go on. Some installers run a little before asking for the password, so IT should know what was opened.' },
            { label: 'Go on, but only if the website looks professional', explain: 'Fake installers often look professional. CISA says to go to vendor sites directly, never through ads.' },
          ],
        },
        borrowed: {
          text: 'The "converter" installs, along with a program that fills Ana\'s browser with pop-ups and reads what she types. Security has to take the laptop away and wipe it, and the colleague has to change their password. The warning and the password prompt were right.',
          end: 'retry',
        },
        need: {
          text: 'Ana needs to send a 300 MB video to a client. What do you do?',
          choices: [
            { label: 'Ask IT for an approved way to do it', to: 'approved', explain: 'The safest software is the one already approved and licensed for work.' },
            { label: 'Search for another free converter', explain: 'That is the same risk again, through a different ad. Check what the company already has.' },
          ],
        },
        approved: {
          text: 'IT replies: the video editor the company already licenses can export a smaller file, and it\'s in the company\'s **software portal** (the app IT uses to give out approved programs). What now?',
          choices: [
            { label: 'Install it from the software portal', to: 'fixed', explain: 'Approved, licensed and from a safe source: no warning, and no borrowed password.' },
            { label: 'Download the same editor from another download site, because it\'s faster', explain: 'A copy from another site may not be the real one. Use the source IT named.' },
          ],
        },
        fixed: {
          text: 'The editor installs from the portal without a warning, and Ana\'s video is small enough to send. **Root cause:** an installer from a search ad. The password prompt stopped the install. **Fix:** deleted it, reported it to IT security so they could check the laptop, and used the company\'s approved editor.',
          end: true,
        },
      },
    },
    softwareAi,
    {
      id: 'build-updates-and-versions',
      kind: 'build',
      title: 'Build it: check your updates and versions',
      minutes: 15,
      body: `Look at the real thing. These steps follow Microsoft's and Apple's help pages, read on 8 December 2026. On a work computer, your company may manage updates for you, and some screens may be blocked: if so, note it and move on.

**On Windows 11**

1. **Updates:** select **Start ► Settings ► Windows Update**, then **Check for updates**. Note whether you are up to date. Install only if your company lets you, or ask IT.
2. **Installed apps:** select **Start ► Settings ► Apps ► Installed apps**. Count roughly how many there are. Find one you don't recognise and look up who makes it. **Don't uninstall anything.**
3. **A version and its licence:** open Word or Excel and select **Account** (or **File ► Account**, or **Help**), then **About Word** or **About Excel**. Note the version number. On the Account page, the product name (a Microsoft 365 plan, or Office 2024) tells you whether it's a subscription or a one-time purchase.

**On a Mac**

1. **Updates:** choose **Apple menu ► System Settings**, click **General**, then **Software Update**. Note whether you are up to date. Install only if your company lets you, or ask IT.
2. **App Store apps:** open the **App Store** and click **Updates** in the sidebar. Note how many apps are waiting.
3. **A version and its licence:** in Word, choose **Word ► About Word**. Microsoft says it shows the version number and the licence type.

**In your Troubleshooting notes,** write: up to date or not, one app you didn't recognise and who makes it, and one app's version and licence type.`,
      checklist: [
        'I checked for system updates',
        'I looked through my installed apps without removing any',
        'I found one app\'s version number',
        'I wrote the three notes in my Troubleshooting notes',
      ],
    },
  ],
};

export default software;
