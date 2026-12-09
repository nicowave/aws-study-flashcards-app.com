// Tutorial 5: the cloud and SaaS in plain words. What "in the cloud" means, SaaS /
// PaaS / IaaS, what stays your job (data, accounts, sharing), roles and sharing links,
// reading a sharing panel for an over-share, a "the client can see our pricing" ticket,
// then the learner audits who can see one of their own shared folders.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - NIST SP 800-145 (2011): cloud computing is "a model for enabling ubiquitous,
//   convenient, on-demand network access to a shared pool of configurable computing
//   resources (e.g., networks, servers, storage, applications, and services)"; SaaS: "use
//   the provider's applications running on a cloud infrastructure ... accessible from
//   various client devices through ... a web browser (e.g., web-based email)"; the consumer
//   "does not manage or control the underlying cloud infrastructure"; PaaS deploys the
//   consumer's applications; IaaS provisions "processing, storage, networks".
// - comptia.org Tech+ page: "Virtualization and cloud: hypervisors, SaaS, PaaS, IaaS,
//   hybrid, and on-premises models"; "Storage types: ... local, network, and cloud storage".
// - learn.microsoft.com, "Shared responsibility in the cloud" (updated 2026-08-24): "For all
//   cloud deployment types, you own your data and identities"; customer data, configurations
//   and identities stay the customer's job even for SaaS.
// - support.microsoft.com, "Share files and folders in Microsoft OneDrive": work or school
//   link settings "Only people added", "People in <Your Organization>", "Anyone"; "Anyone lets
//   anyone who receives the link open the item without signing in. This access includes people
//   outside your organization and anyone they forward it to."; select the item, then Share, to
//   see who has access, with an "External" badge for people outside; X next to a name removes
//   them; "Can edit ... In a shared folder, they can also copy, move, rename, share, and delete
//   items"; "Owners can prevent editors from sharing"; "A person keeps the highest permission
//   they have through any source".
// - support.google.com/drive/answer/7166529: General access "Restricted: Only people who have
//   been given access can open the file"; "Anyone with the link: Anyone on the internet who has
//   the link can open the file without signing in to a Google Account"; Viewer, Commenter,
//   Editor; "Editors can also change permissions and share items with others by default";
//   More > File information > Details > Manage access; Remove access.
// - learn.microsoft.com, Entra "least privileged" (updated 2026-11-13): "only the minimum level
//   of access and permissions necessary to perform their duties."
// - Same shared-responsibility page: SaaS "Examples include Microsoft 365, Dynamics 365"; IaaS
//   names "Azure Virtual Machines". OneDrive: "If you limit who the link works for, that change
//   also applies to people who already have it"; "Changing the hero link doesn't change or remove
//   extra links" (Other links); "Only people added lets people use the link if they already have
//   access"; "Can review lets people suggest changes in supported file types".
// Re-checked by an independent reviewer the same day. Not used: Microsoft's archived "best
// practices for anonymous sharing" page.
//
// The "check the AI" step (an AI's sharing settings make a folder public) is in checkTheAi.js.

import { cloudAndSaasAi } from './checkTheAi';

const cloudAndSaas = {
  slug: 'cloud-and-saas',
  number: 5,
  title: 'The cloud and SaaS in plain words',
  situation: 'A client emails Tom: "Thanks for the brochure. By the way, I can also see your internal pricing folder, is that intended?" It wasn\'t. Tom shared one link, and the cloud did exactly what the link said. The service runs itself; who can see what is still your job.',
  level: 'Beginner',
  hours: 1,
  skills: ['cloud and SaaS', 'shared responsibility', 'sharing roles and links', 'least privilege'],
  overview: 'Learn what "in the cloud" really means, which part the provider runs and which part stays yours, how sharing roles and links work, how to spot an over-share, then work a "the client can see too much" ticket and audit one of your own shared folders.',
  steps: [
    {
      id: 'what-the-cloud-is',
      kind: 'read',
      title: 'What "in the cloud" really means',
      minutes: 6,
      body: `**Why first.** "It's in the cloud" sounds like the file floats somewhere safe and someone else looks after it. Half of that is true. Knowing which half saves you from the most common cloud mistake: sharing more than you meant to.

**The cloud is someone else's computers, rented over the internet.** The US National Institute of Standards and Technology (NIST) defines cloud computing as on-demand *"network access to a shared pool of configurable computing resources (e.g., networks, servers, storage, applications, and services)"*. A **server** is a computer that stores files or runs services for many people. Instead of buying them, you use the **provider's** (the company that runs them), and pay a subscription or for what you use.

**Three ways to rent it.** Think of food:

| Model | What you get | Like | Examples you may know |
|---|---|---|---|
| **SaaS** (software as a service) | A finished app in your browser or as an app. The provider runs almost everything. | Eating at a restaurant | Web email, Microsoft 365 |
| **PaaS** (platform as a service) | A place to run your own apps without managing the computers | A kitchen you rent, with the ovens maintained | What developers use to put a website or web app online |
| **IaaS** (infrastructure as a service) | Bare computers, storage and networks to set up as you like | Renting an empty kitchen | Virtual servers (pretend computers carved out of a real one), such as Azure Virtual Machines |

Most office workers use **SaaS** every day. NIST describes it as using *"the provider's applications"*, reached *"through ... a web browser (e.g., web-based email)"*. The opposite is **on-premises**: software running on your company's own computers, in its own building.

**What stays your job.** In SaaS the provider runs the servers, the app and the updates. But Microsoft's guide to cloud responsibility is clear: *"For all cloud deployment types"* (all the ways of using the cloud), *"you own your data and identities."* An **identity** is an account: who you are when you sign in. So these stay with you and your company, whatever the provider does:
- **your data**: what you put in;
- **your accounts**: who can sign in, and how safely (Tutorial 7);
- **your settings**, above all **who you share with**.

**In short:** the cloud is rented computers. SaaS is a ready-made app on them. The provider keeps it running; what you store and who you share it with stays your job.`,
    },
    {
      id: 'roles-and-links',
      kind: 'read',
      title: 'Roles and sharing links',
      minutes: 6,
      body: `**Why first.** Sharing in OneDrive, SharePoint (your company's shared team sites) or Google Drive takes two clicks, and each click is a decision: **who** can open it, and **what** they can do. The defaults are not always the safe choice.

**What someone can do: the role.**

| Role | Google Drive | OneDrive | Can they... |
|---|---|---|---|
| Look only | **Viewer** | **Can view** | Open and read. Google: they *"cannot make changes, add comments, or share"* |
| Comment or suggest | **Commenter** | **Can review** (Word and some other files) | Add comments, or suggest changes |
| Change | **Editor** | **Can edit** | Change, and in a shared folder also delete and move items. Google: editors *"can also change permissions and share items with others by default"* |
| Own | **Owner** | **Owner** | Everything, including removing other people's access |

**Who can open it: the link.** The words differ a little between apps:

| Link | What it means |
|---|---|
| **Restricted** (Google) / **Only people added** (OneDrive at work) | Only people who already have access: people you named, or who get it from the folder. The safest. |
| **People in your organization** | Anyone signed in to your company's accounts who gets the link |
| **Anyone with the link** / **Anyone** | Microsoft: anyone who receives it can open it *"without signing in"*, including *"people outside your organization and anyone they forward it to"* |

An "Anyone" link is like a key under the doormat: whoever finds it, or is handed it, walks in.

**Share as little as the job needs.** Security teams call it **least privilege**: Microsoft defines it as giving *"only the minimum level of access and permissions necessary"*. In practice:
- Share **the file**, not the whole folder above it.
- Share with **named people**, not "Anyone".
- Give **Viewer** unless they really need to change it.
- Know that a person keeps the **highest** access they get from anywhere: a folder share can give more than the file share you set.

**Where to check.** OneDrive: select the item, then **Share**, to see who has access. People outside your company show an **External** badge. Google Drive: right-click, **More ► File information ► Details**, then **Manage access**.

**In short:** pick the role (view, comment, edit) and the link (named people, your company, anyone) on purpose. Share the smallest thing with the fewest people, and check who has access.`,
    },
    {
      id: 'spot-the-overshare',
      kind: 'quiz',
      title: 'Check: read the sharing panel',
      minutes: 5,
      body: `This is the sharing panel for a folder in a company's Google Drive. All names and addresses are made up.

| Setting | Access |
|---|---|
| **Folder** | Payroll 2027 |
| **General access** | **Anyone with the link**, role **Editor** |
| **Priya Shah** (priya@example.com) | Owner |
| **Sam Lee** (sam@example.com) | Editor |
| **Jo Park** (jo.park@example.net, outside the company) | Viewer |`,
      questions: [
        {
          q: 'What is the biggest problem in this panel?',
          options: ['Priya is the owner', 'Sam is an editor', 'Anyone on the internet who gets the link can open the payroll folder, and even edit it', 'The folder has a year in its name'],
          answer: 2,
          explain: 'Google: with "Anyone with the link", anyone who has it can open the file without signing in. For payroll, and with Editor rights, that is a serious over-share.',
        },
        {
          q: 'Jo works for an outside payroll company and only needs to read one summary file. What is the least-privilege fix for Jo?',
          options: ['Remove Jo from the folder, and share only the summary file with Jo as Viewer', 'Make Jo an editor of the folder', 'Give Jo the "Anyone" link', 'Make Jo the owner'],
          answer: 0,
          explain: 'Share the smallest thing (one file) with the fewest rights (Viewer) that do the job.',
        },
        {
          q: 'Sam is an Editor. By default in Google Drive, what else can Sam do?',
          options: ['Nothing but edit text', 'Delete Priya\'s account', 'See Priya\'s email', 'Change permissions and share the folder with others'],
          answer: 3,
          explain: 'Google: editors can change permissions and share by default. An owner can switch that off.',
        },
        {
          q: 'Priya changes General access to **Restricted**. Who can open the folder now?',
          options: ['Nobody, not even Priya', 'Only the people listed in the panel', 'Anyone in the company', 'Anyone who already had the link'],
          answer: 1,
          explain: 'Restricted means only people who have been given access can open it. The same link now opens only for the people listed.',
        },
      ],
    },
    {
      id: 'cards-cloud',
      kind: 'cards',
      title: 'Flashcards: cloud and sharing words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'cloud', front: 'The cloud', back: 'Someone else\'s computers (servers, storage, apps) that you rent and use over the internet.', difficulty: 'easy', tags: ['cloud'] },
        { id: 'saas', front: 'SaaS', back: 'Software as a service: a finished app the provider runs, used in a browser or an app. Web email, Microsoft 365, Google Workspace.', difficulty: 'easy', tags: ['cloud'] },
        { id: 'paas-iaas', front: 'PaaS and IaaS', back: 'PaaS: a place to run your own apps. IaaS: bare computers, storage and networks you set up yourself.', difficulty: 'medium', tags: ['cloud'] },
        { id: 'on-prem', front: 'On-premises', back: 'Software running on the company\'s own computers, in its own building, instead of in the cloud.', difficulty: 'medium', tags: ['cloud'] },
        { id: 'shared-resp', front: 'What stays your job in SaaS', back: 'Your data, your accounts (identities) and your settings, above all who you share with.', difficulty: 'medium', tags: ['cloud', 'security'] },
        { id: 'anyone-link', front: '"Anyone with the link"', back: 'Anyone who has the link can open it without signing in, including people it was forwarded to.', difficulty: 'easy', tags: ['sharing'] },
        { id: 'least-privilege', front: 'Least privilege', back: 'Give only the access needed for the job: the smallest item, the fewest people, view unless edit is needed.', difficulty: 'medium', tags: ['security'] },
        { id: 'roles', front: 'Viewer, Commenter, Editor, Owner', back: 'Read only; read and comment; change (and often share and delete); everything, including removing access.', difficulty: 'easy', tags: ['sharing'] },
      ],
    },
    {
      id: 'overshare-ticket',
      kind: 'scenario',
      title: 'Ticket: the client can see too much',
      minutes: 6,
      body: 'A ticket is a problem told one decision at a time, the way you would really work it.',
      ticket: '**From:** Tom, Marketing\n\n"A client says that, with the brochure link I sent, they can also see our internal pricing folder! What do I do?"',
      start: 'first',
      nodes: {
        first: {
          text: 'You work it as a ticket (a written request for help): find the root cause, not only the symptom. Tom\'s team works in OneDrive with work accounts, and Tom owns the folder he shared, so he is the one who can change it. You sit with him. What do you do first?',
          choices: [
            { label: 'Delete the Marketing folder so nobody can see it', to: 'deleted' },
            { label: 'Have Tom open the item he shared, select Share, and look at who has access', to: 'access', explain: 'Before changing anything, see exactly what was shared, with whom and how.' },
            { label: 'Ask the client politely not to look', explain: 'An "Anyone" link works for anyone who has it, and it can be forwarded. A promise doesn\'t close it.' },
          ],
        },
        deleted: {
          text: 'The folder vanishes for the whole team in the middle of a campaign, until someone restores it from the recycle bin, and the sharing mistake is still not understood. Fix the sharing, not the files.',
          end: 'retry',
        },
        access: {
          text: 'Tom didn\'t share the brochure file. He shared the whole **Marketing** folder, which holds *Brochure.pdf* and the *Pricing (internal)* folder. Under **File link settings** it says **Anyone** and **Can edit**: Tom chose them so the client wouldn\'t have to sign in. Under **Other links** there is nothing else. What now?',
          choices: [
            { label: 'Change Tom\'s password', explain: 'An "Anyone" link works without signing in, so a new password doesn\'t stop it. Change the link.' },
            { label: 'Under File link settings, change Anyone to Only people added', to: 'link-closed', explain: 'Microsoft: limiting who the link works for also applies to people who already have it. Any extra links under Other links would need removing too; here there are none.' },
          ],
        },
        'link-closed': {
          text: 'The folder link now works only for people who already have access, so the client can no longer open it. They still need the brochure. How do you share it?',
          choices: [
            { label: 'Share just Brochure.pdf with the client\'s email address, as Can view', to: 'shared-right', explain: 'Least privilege: one file, one named person, view only.' },
            { label: 'Share the Marketing folder again with the client\'s email, as Can edit', explain: 'That gives them the pricing folder again, and the right to change and delete it. Share the one file they need.' },
          ],
        },
        'shared-right': {
          text: 'The client confirms the brochure opens and nothing else does. What do you do before closing the ticket?',
          choices: [
            { label: 'Tell your security or IT team, as your company\'s policy asks: what was exposed, for how long, and whether anything was changed (check version history)', to: 'fixed', explain: 'The pricing folder was open, and editable, to anyone with the link. Your company decides whether that needs follow-up, so they need to know.' },
            { label: 'Close it quietly: the problem is fixed', explain: 'The link may have been forwarded, and could edit, while it was open. Whether that matters is your company\'s call, so report it.' },
          ],
        },
        fixed: {
          text: '**Root cause:** the whole folder was shared with an "Anyone" link that could edit. **Fix:** link changed to Only people added, the brochure shared as one file, view only, with the client. Reported as the policy asks. Tom now shares files, not folders, with named people.',
          end: true,
        },
      },
    },
    cloudAndSaasAi,
    {
      id: 'build-audit-sharing',
      kind: 'build',
      title: 'Build it: who can see your shared folder?',
      minutes: 15,
      body: `Pick one folder or file **you own** that is shared with other people. These steps follow Microsoft's and Google's help pages, read on 8 December 2026. Look first; change something only if it is yours and clearly too open.

**In OneDrive or SharePoint (work or school account)**

1. Select the folder, then select **Share**. Review the people, groups and links listed.
2. Look for an **External** badge (someone outside your company) and for any link set to **Anyone**.
3. If it is wider than needed and you own the item: under **File link settings**, select who the link works for, then **Only people added**. Under **Other links**, select **X** next to any link that is too wide, then **Remove link**. To remove a person, select the **X** next to their name.

**In Google Drive**

1. Right-click the folder, choose **More ► File information ► Details**, then **Manage access** in the panel on the right.
2. Read **General access**: **Restricted** or **Anyone with the link**? Then read each person's role.
3. If it is wider than needed and you own it: set General access to **Restricted**, or open the arrow next to a person and choose **Remove access**, then **Save**.

**If anything looks like an over-share of sensitive data that isn't yours,** don't change it: tell its owner, or your IT or security team.

**In your Troubleshooting notes,** write: the folder, who could see it, what you changed (if anything) and why.`,
      checklist: [
        'I opened the sharing panel of one folder I own',
        'I checked the link setting and any outside people',
        'I tightened anything wider than needed, or decided it was right',
        'I wrote down what I found in my Troubleshooting notes',
      ],
    },
  ],
};

export default cloudAndSaas;
