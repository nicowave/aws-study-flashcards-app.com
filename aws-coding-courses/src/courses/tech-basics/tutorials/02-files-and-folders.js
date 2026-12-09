// Tutorial 2: files and folders, where they really live. Your own disk, a shared
// drive and a cloud-synced folder; paths, extensions and formats; versions and the
// recycle bins; a "file disappeared" ticket; then the learner finds a file's real
// location and its version history on their own computer.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - support.microsoft.com, "Common file name extensions in Windows" (ms.date 2025-07-23):
//   "Windows file names have two parts separated by a period ... In expenses.xlsx ... the
//   extension is xlsx"; docx, xlsx, pdf, csv in its table; "You can change a file name
//   extension, but that won't convert the file to another format"; View > Show > File
//   name extensions.
// - support.microsoft.com, "What are file path length limits" (ms.date 2026-07-17): "A
//   file path is the full address of a file on your computer or in the cloud"; "Select the
//   address bar to display the full path"; right-click > Properties > Location.
// - support.apple.com/guide/mac-help, "Show or hide filename extensions on Mac":
//   "Filename extensions are usually hidden in macOS"; Finder > Settings > Advanced >
//   "Show all filename extensions".
// - support.apple.com/guide/mac-help, "Get file, folder and disk information on Mac" (mchlp1774):
//   View > Show Path Bar; File > Get Info, or Command-I.
// - support.microsoft.com, "Save disk space with OneDrive Files On-Demand for Windows"
//   (ms.date 2026-11-30): blue cloud = "only available online"; "When you delete an
//   online-only file from your device, you delete it from your OneDrive on all devices and
//   online"; recycle bin on the web "up to 30 days" (personal) or "up to 93 days" (work or
//   school, SharePoint).
// - support.microsoft.com, "Restore deleted files or folders in OneDrive" (ms.date
//   2026-09-17): 30 days personal, 93 days work or school "unless your administrator
//   changed the retention setting"; "Files deleted from the cloud, including files marked
//   as online-only, don't appear in your computer's Recycle Bin or Trash."
// - support.microsoft.com, "Restore a previous version of a file stored in OneDrive"
//   (ms.date 2026-06-24): right-click > Version history > ... > Restore; "your
//   administrator may have turned off document versioning"; "File version history is
//   retained for 30 days" (left out of the lesson: work accounts' settings vary).
// - support.microsoft.com, SharePoint "Restore items in the Recycle Bin" (applies to OneDrive
//   for work or school): an item deleted from the recycle bin "goes into the site collection
//   recycle bin. It stays there for the remainder of the 93 days."
// - support.apple.com/en-us/111763: Recently Deleted on iPhone, iPad, Vision Pro and
//   iCloud.com; on a Mac, deleted iCloud Drive files go to the Trash.
// Re-checked by an independent reviewer the same day.
// - support.google.com/drive/answer/2409045: "A version might be permanently deleted after
//   30 days or if there are 100 newer versions"; Manage versions, Keep forever.
// - support.google.com/drive/answer/2375102: "Files you move to the Trash are deleted
//   forever after 30 days"; "any files you put in the trash are put in the trash
//   everywhere" when mirroring or streaming.
// - support.apple.com/en-us/111763 (2026-09-24): iCloud Drive "files are removed from
//   Recently Deleted after 30 days".
// Not verified, so not in the lesson: "Copy as path" in File Explorer, Option-Command-C
// on a Mac, and what the Recycle Bin does with files deleted from a network drive.
//
// The "check the AI" step (an AI would empty the recycle bin before restoring) is in checkTheAi.js.

import { filesAndFoldersAi } from './checkTheAi';

const filesAndFolders = {
  slug: 'files-and-folders',
  number: 2,
  title: 'Files and folders: where they really live',
  situation: 'Maria from Finance opens her laptop at 1 pm: "The Q3 budget spreadsheet is gone, and I present it at 2." It was in her OneDrive folder yesterday. Is it lost? Usually not, if you know the three places a work file can live, and where each one keeps what you delete.',
  level: 'Beginner',
  hours: 1,
  skills: ['file paths', 'file extensions', 'cloud sync', 'version history', 'recycle bins'],
  overview: 'Learn where a work file really lives (your disk, a shared drive, a cloud-synced folder), read a file\'s full address and type, understand versions and recycle bins, work a "my file disappeared" ticket, then find a real file\'s location and history on your own computer.',
  steps: [
    {
      id: 'three-places',
      kind: 'read',
      title: 'Three places a work file can live',
      minutes: 6,
      body: `**Why first.** "Where did you save it?" is the first question for every lost file, and most people don't know the answer. That isn't carelessness: the same folder on screen can be on your laptop, on a **server** (a computer that stores files or runs services for many people) down the hall, or in the cloud. Each place keeps, shares and deletes files differently.

| Place | Plain meaning | Like | Who sees it |
|---|---|---|---|
| **Your computer's disk** | Storage inside your own laptop (Tutorial 1) | Your desk drawer | Only you, on that computer |
| **A shared drive** | Storage on a server your company runs, reached over the company **network** (its private connection between computers), often shown as a **drive letter** such as \`S:\` (Windows gives each storage place a letter: \`C:\` is your own disk) | The office filing room | Everyone given access |
| **A cloud-synced folder** | A folder on your computer that keeps a copy in a cloud service: **OneDrive**, **Google Drive**, **iCloud Drive** or **Dropbox** | A filing cabinet with an automatic copier | You, on every device you sign in on, and anyone you share with |

**A file's address.** Every file has a **path**: the list of folders you open to reach it, then its name. Microsoft defines it as *"the full address of a file on your computer or in the cloud"*. For example \`C:\\Users\\maria\\OneDrive - Example Co\\Budgets\\Q3 budget.xlsx\` tells you it is in Maria's work OneDrive, in the Budgets folder. (Example Co is a made-up company.)

**Sync is not a backup.** **Sync** (synchronize) means "keep every copy the same". That includes deletions. Microsoft says that when you delete an online-only OneDrive file, *"you delete it from your OneDrive on all devices and online"*. Google says the same for Drive: files you put in the trash *"are put in the trash everywhere"*. A **backup** is a separate copy that a deletion doesn't touch.

**Online-only files.** To save space on your computer's disk, OneDrive can keep a file in the cloud and show it on your computer with a **blue cloud** status icon (the small symbol beside a file's name). Microsoft: *"Online-only files don't take up space on your computer."* The file downloads when you open it.

**In short:** ask which of the three places a file is in. A synced folder copies your mistakes as faithfully as your work, so it is not a backup.`,
    },
    {
      id: 'names-and-versions',
      kind: 'read',
      title: 'Names, types and versions',
      minutes: 6,
      body: `**Why first.** Two files called "Q3 budget" can be a spreadsheet and a PDF of it, or last week's version and today's. The name you see often hides the part that tells them apart.

**The extension tells you the type.** Microsoft: *"Windows file names have two parts separated by a period"*. The second part, the **extension**, defines the **format** (the way the file is written inside). In \`expenses.xlsx\`, the extension is \`xlsx\`.

| Extension | What it is |
|---|---|
| \`.docx\` | A Word document |
| \`.xlsx\` | An Excel workbook |
| \`.pdf\` | A PDF: looks the same everywhere, hard to edit |
| \`.csv\` | Comma-separated values: a plain-text table any spreadsheet or database can read |

Both Windows and a Mac can hide extensions. Apple says that *"filename extensions are usually hidden in macOS"*. Turn them on (the Build it step shows how) and you can always tell two files apart. **Renaming the extension doesn't change the format.** Microsoft: changing it *"won't convert the file to another format"*. To convert, open the file and use **Save As** or **Export**.

**Versions.** OneDrive, SharePoint (Microsoft's shared team sites) and Google Drive keep earlier **versions** of a file, so you can go back to yesterday's copy:

- **OneDrive and SharePoint:** right-click the file and choose **Version history**. At work, your administrator (the IT person who sets up your company's accounts) may have turned versioning off.
- **Google Drive:** for a file you uploaded, such as a PDF or an Excel file, choose **More ► File information ► Manage versions**. Google Docs, Sheets and Slides keep their own, separate version history. Google says an old version *"might be permanently deleted after 30 days or if there are 100 newer versions"*, unless it is marked **Keep forever**.

**Where deleted files go.** Each place has its own bin, and they keep files for different times:

| Place | Where deleted files go | How long (read 8 December 2026) |
|---|---|---|
| OneDrive, personal | OneDrive's recycle bin, on the web | 30 days |
| OneDrive at work, or SharePoint | OneDrive's or the site's recycle bin, on the web | 93 days, unless your administrator changed it |
| Google Drive | Trash | 30 days |
| iCloud Drive | Recently Deleted on iCloud.com and iPhone; the Trash on a Mac | 30 days in Recently Deleted |

One trap: Microsoft notes that files deleted from the cloud, *"including files marked as online-only, don't appear in your computer's Recycle Bin or Trash"*. Look in the cloud service's own bin.

**In short:** show extensions so you can tell files apart, use version history to go back, and look for a deleted cloud file in that service's bin, not only on your computer.`,
    },
    {
      id: 'check-files',
      kind: 'quiz',
      title: 'Check: where does it live?',
      minutes: 4,
      questions: [
        {
          q: 'You delete a file from your OneDrive folder on your laptop. What happens to it in the cloud and in OneDrive on your phone?',
          options: ['Nothing: the cloud keeps a backup', 'Only the phone keeps it', 'It is deleted there too, because sync keeps every copy the same', 'It moves to a shared drive'],
          answer: 2,
          explain: 'Sync copies deletions as well as changes. You can usually restore it from OneDrive\'s recycle bin, but sync on its own is not a backup.',
        },
        {
          q: 'A colleague renames `report.pdf` to `report.docx` so she can edit it in Word. What has she done?',
          options: ['Changed only the name: it is still a PDF inside, and may not open properly', 'Converted it into a Word document', 'Made a backup', 'Shared it with the team'],
          answer: 0,
          explain: 'The extension is a label. Changing it does not convert the file. To convert, open it and use Save As or Export.',
        },
        {
          q: 'Which of these tells you exactly where a file is?',
          options: ['Its file name', 'Its icon', 'The app that opens it', 'Its full path, such as `S:\\Finance\\Budgets\\Q3.xlsx`'],
          answer: 3,
          explain: 'The path is the file\'s full address: every folder from the top, then the name. Two files can share a name in different folders.',
        },
        {
          q: 'A file in your work OneDrive was deleted last week. Where do you look first?',
          options: ['Your computer\'s Recycle Bin only', 'OneDrive\'s recycle bin on the web', 'The Downloads folder', 'It is gone for good after one day'],
          answer: 1,
          explain: 'OneDrive\'s web recycle bin has every file deleted from your OneDrive, from any device. Your computer\'s bin only has files that were stored on it. At work, OneDrive keeps them for 93 days unless your administrator changed that.',
        },
        {
          q: 'Your team keeps a contract on a shared drive (`S:`). Who can open it?',
          options: ['Only you', 'Anyone on the internet', 'Everyone your company gave access to that drive', 'Only people with a Mac'],
          answer: 2,
          explain: 'A shared drive lives on a company server. Access is whatever the company set for that drive or folder.',
        },
      ],
    },
    {
      id: 'cards-files',
      kind: 'cards',
      title: 'Flashcards: files and where they live',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'path', front: 'Path', back: 'A file\'s full address: every folder from the top, then the file name. `C:\\Users\\maria\\Budgets\\Q3.xlsx`', difficulty: 'easy', tags: ['files'] },
        { id: 'extension', front: 'File extension', back: 'The part after the last dot (`xlsx`, `pdf`). It tells the computer the file\'s type. Renaming it doesn\'t convert the file.', difficulty: 'easy', tags: ['files'] },
        { id: 'shared-drive', front: 'Shared drive', back: 'Storage on a company server, reached over the network, often as a drive letter like `S:`. Everyone with access sees the same files.', difficulty: 'easy', tags: ['files'] },
        { id: 'sync', front: 'Sync', back: 'Keeping every copy of a file the same on every device and in the cloud, deletions included.', difficulty: 'medium', tags: ['cloud'] },
        { id: 'backup', front: 'Backup', back: 'A separate copy kept apart, so deleting or damaging the original doesn\'t touch it. Sync is not a backup.', difficulty: 'medium', tags: ['cloud'] },
        { id: 'online-only', front: 'Online-only file (OneDrive)', back: 'Shown with a blue cloud. Kept in the cloud, takes no space on your computer, downloads when you open it.', difficulty: 'medium', tags: ['cloud'] },
        { id: 'version-history', front: 'Version history', back: 'Earlier saved copies of a file that OneDrive, SharePoint or Google Drive keep, so you can go back to one.', difficulty: 'easy', tags: ['cloud'] },
        { id: 'csv', front: 'CSV', back: 'Comma-separated values: a table saved as plain text, one row per line. Any spreadsheet or database can read it.', difficulty: 'medium', tags: ['files'] },
      ],
    },
    {
      id: 'missing-file-ticket',
      kind: 'scenario',
      title: 'Ticket: the file that disappeared',
      minutes: 6,
      body: 'A ticket is a problem told one decision at a time, the way you would really work it.',
      ticket: '**From:** Maria, Finance\n\n"The Q3 budget spreadsheet is gone from my OneDrive folder. I present it at 2 pm. Please help!"',
      start: 'first',
      nodes: {
        first: {
          text: 'It is 1:05 pm. Maria is close to panic. You work it as a ticket (a written request for help): find the root cause, the thing that really made the file vanish. What do you do first?',
          choices: [
            { label: 'Rebuild the spreadsheet from her printed draft', explain: 'That takes hours and loses every change since the printout. Most "lost" files can be found: look first.' },
            { label: 'Ask her the file\'s exact name and when and where she last saved it', to: 'facts', explain: 'Name, time and place decide where to look: her disk, a shared drive or OneDrive.' },
            { label: 'Restart her laptop', explain: 'A restart doesn\'t bring back a file, and it closes anything she has open. Nothing points at the laptop.' },
          ],
        },
        facts: {
          text: '"Q3 budget.xlsx, in OneDrive, in a folder called Budgets. I worked on it yesterday at 5 on my office PC. This morning, on my laptop, I tidied up and deleted an old folder called *Budgets - copy*." What next?',
          choices: [
            { label: 'Look in OneDrive\'s recycle bin on the web', to: 'onedrive-bin', explain: 'It holds everything deleted from her OneDrive, from any device, whatever the file\'s icon. The laptop\'s own bin only has files that were stored on the laptop.' },
            { label: 'Search the laptop\'s Recycle Bin', to: 'device-bin', explain: 'It takes seconds, so it does no harm to look.' },
            { label: 'Tell her it is gone, because sync deletes everywhere', explain: 'Sync does delete everywhere, but cloud services keep deleted files in their own bin for a while. Don\'t give up yet.' },
          ],
        },
        'device-bin': {
          text: 'It isn\'t in the laptop\'s Recycle Bin. The files still in her OneDrive folder show a **blue cloud** icon: online-only, never downloaded to this laptop. Where do you look now?',
          choices: [
            { label: 'OneDrive\'s recycle bin on the web', to: 'onedrive-bin', explain: 'Microsoft says files deleted from the cloud, online-only ones included, don\'t appear in the computer\'s Recycle Bin. OneDrive has its own.' },
            { label: 'The laptop\'s disk is broken, so call IT to replace it', explain: 'A blue cloud means "kept in the cloud, not on this computer". It says nothing about the disk.' },
          ],
        },
        'onedrive-bin': {
          text: 'You sign in to OneDrive on the web and open the **Recycle bin**. *Budgets - copy* is there, deleted at 9:12 this morning, and Maria confirms: that was the folder she really used, with the budget in it. What now?',
          choices: [
            { label: 'Empty the recycle bin first, to tidy up', to: 'emptied' },
            { label: 'Send her last week\'s version from an old email', explain: 'It would be a week out of date, and the real file would stay deleted, with any links colleagues have to it broken. Put the real one back.' },
            { label: 'Select the folder and Restore it', to: 'restored', explain: 'Restoring puts it back where it was, and sync brings it back to her devices.' },
          ],
        },
        emptied: {
          text: 'Emptying the bin took the budget out of it. At work, OneDrive keeps a second-stage recycle bin that may still have it, but getting it back now takes extra steps or IT, with under an hour to go. Rescue first, tidy later.',
          end: 'retry',
        },
        restored: {
          text: 'The folder is back in OneDrive and appears on Maria\'s laptop. She opens the budget: yesterday\'s 5 pm changes are there. What do you do before closing the ticket?',
          choices: [
            { label: 'Show Maria where the recycle bin is, and that she deleted the wrong folder', to: 'fixed', explain: 'Next time she can rescue it herself in a minute. Writing down the cause also helps the team.' },
            { label: 'Turn off OneDrive on her laptop so it can\'t happen again', explain: 'Then her new work would stop being copied to the cloud and would get no version history. The cause was a mistaken delete, not OneDrive.' },
          ],
        },
        fixed: {
          text: 'Maria presents at 2. **Root cause:** she deleted the folder she was really using, thinking it was a copy. **Fix:** restored from OneDrive\'s recycle bin on the web. **Lesson:** a deleted cloud file is usually in that service\'s bin, not on the computer.',
          end: true,
        },
      },
    },
    filesAndFoldersAi,
    {
      id: 'build-find-a-file',
      kind: 'build',
      title: 'Build it: find a file\'s real address and history',
      minutes: 15,
      body: `Pick one work file you use often. These steps only **look** and change one display setting; nothing is moved or deleted. They follow Microsoft's and Apple's help pages, read on 8 December 2026.

**On Windows 11**

1. **Show extensions:** in File Explorer, select **View ► Show ► File name extensions**.
2. **Find the full path:** go to the file, then select the address bar at the top. It shows the folder's full path; the file's path is that plus its name. (Or right-click the file, choose **Properties** and read **Location**.)
3. **Which of the three places is it?** A drive letter such as \`C:\` with \`OneDrive\` in the path is a synced folder. Another letter, such as \`S:\`, or a name starting with \`\\\\\`, is usually a shared drive. Ask IT if you are not sure.
4. **If it is in OneDrive:** look at the status icon. A blue cloud means online-only. Then right-click the file and choose **Version history** to see its earlier versions (if you don't see it, choose **Show more options** first). Don't restore anything.

**On a Mac**

1. **Show extensions:** in the Finder, choose **Finder ► Settings**, click **Advanced**, and select **Show all filename extensions**.
2. **Find the full path:** choose **View ► Show Path Bar**. The bar at the bottom of the window shows every folder above the file. **File ► Get Info** (\`Command\`+\`I\`) shows more.
3. **Which of the three places is it?** If the path bar shows **iCloud Drive**, **OneDrive** or **Google Drive**, it is a synced folder. If it shows the name of a server, it is a shared drive. Ask IT if you are not sure.
4. **If it is in Google Drive:** open drive.google.com, select the file and choose **More ► File information ► Manage versions**. (A Google Doc, Sheet or Slides file has its own version history inside it.) **If it is in iCloud Drive:** on a Mac, a deleted file goes to the **Trash**; on iCloud.com and an iPhone it waits in **Recently Deleted** for 30 days.

**In your Troubleshooting notes,** write the file's full path, which of the three places it lives in, and where you would look if it were deleted tomorrow.`,
      checklist: [
        'I turned on file name extensions',
        'I found one work file\'s full path',
        'I know which of the three places it lives in',
        'I wrote down where its deleted copy would go',
      ],
    },
  ],
};

export default filesAndFolders;
