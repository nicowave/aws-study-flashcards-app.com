// Tutorial 7: security basics. Passwords, password managers and passkeys; multi-factor
// sign-in and the "approve this sign-in?" trap; phishing; what never to paste into an AI
// tool; a push-bombing ticket; then the learner turns on two-step sign-in for one account.
// Points forward to Security at Work.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - NIST SP 800-63B-4 (final, July 2025; pages.nist.gov/800-63-4/sp800-63b.html): single-factor
//   passwords "a minimum of 15 characters"; "SHALL NOT impose other composition rules";
//   "SHALL NOT require subscribers to change passwords periodically" but "SHALL force a change if
//   there is evidence that the authenticator has been compromised"; a blocklist of "commonly
//   used, expected, or compromised passwords"; "SHALL allow the use of password managers".
// - cisa.gov Secure Our World pages (marked "Archived Content"): "Make them unique — Use a
//   different strong password for each account"; a password manager "is one of the easiest ways
//   to protect ourselves"; MFA "can make us significantly safer online. Even if an unauthorized
//   user steals your password, they won't be able to meet the second step"; phishing signs
//   ("Urgent or emotionally appealing language", requests for personal and financial
//   information, "Incorrect email addresses or links"), "some emails will now have perfect
//   grammar and spelling", "report the phish", "Look up another way to contact the company or
//   person directly."
// - cisa.gov fact sheet, number matching in MFA: "MFA fatigue, also known as 'push bombing,'
//   occurs when a cyber threat actor bombards a user with mobile application push notifications
//   until the user either approves the request by accident or out of annoyance"; "denied MFA
//   requests could mean the user's password is compromised"; report unknown requests.
// - fidoalliance.org/passkeys: a passkey lets you sign in "with the same process that they use to
//   unlock their device (biometrics, PIN, or pattern)"; "passkeys are phishing-resistant".
//   support.google.com/accounts/answer/13548313: passkeys "can't be shared, copied, written down".
// - support.google.com/accounts/answer/185839: "Block the sign-in if you didn't request it by
//   tapping No"; "Never share your verification codes with anyone"; Google Account > Security &
//   sign-in > Turn on 2-Step Verification.
// - support.microsoft.com, two-step verification: account.microsoft.com/security > Manage how I
//   sign in > Two-step verification > Turn on.
// - support.apple.com/en-us/102660 (2026-08-13): Settings / System Settings > [your name] >
//   Sign-In & Security > two-factor authentication; "Most accounts already use two-factor
//   authentication."
// - support.google.com/gemini/answer/13594961: "Human reviewers ... review some of the data";
//   "Please don't enter confidential information that you wouldn't want a reviewer to see or
//   Google to use to improve our services".
// - consumer.ftc.gov, phishing: contact the company "using a phone number or website you know is
//   real — not the information in the email."
// - comptia.org Tech+, Security: "Password practices: length, complexity, privacy, reuse, and
//   password managers". (NIST now advises against composition rules: the lesson says so.)
// - NIST 800-63B-4 Appendix A: attackers guess common passwords and "passwords from previous
//   breaches"; Appendix B: password stuffing. Google 185839: passkeys "can't be written down or
//   accidentally given to a bad actor".
// Re-checked by an independent reviewer the same day. The CISA pages are archived: check they
// are still up when this tutorial is next edited.
// Left out on purpose: Microsoft's MFA effectiveness percentage (no statistics in the course).
//
// The "check the AI" step (an AI asks for a customer list and a password) is in checkTheAi.js.

import { securityBasicsAi } from './checkTheAi';

const securityBasics = {
  slug: 'security-basics',
  number: 7,
  title: 'Security basics: passwords, sign-in, phishing and AI',
  situation: 'At 7 in the morning Lena\'s phone starts buzzing: "Approve sign-in?" She isn\'t signing in anywhere. After the tenth one she taps Approve, just to make it stop. Many break-ins at work need no clever hacking: a reused password and one tired tap are enough. A few habits close those doors.',
  level: 'Beginner',
  hours: 1,
  skills: ['strong, unique passwords', 'password managers and passkeys', 'multi-factor sign-in', 'spotting phishing', 'what not to paste into AI'],
  overview: 'Learn what makes a password strong today, why a password manager and passkeys help, how multi-factor sign-in protects you (and the trap that beats it), how to spot phishing, and what never goes into an AI tool. Then work a "my phone keeps asking me to approve" ticket and turn on two-step sign-in for one of your accounts.',
  steps: [
    {
      id: 'passwords-and-passkeys',
      kind: 'read',
      title: 'Passwords, password managers and passkeys',
      minutes: 6,
      body: `**Why first.** Attackers guess common passwords, and they also take passwords leaked from one website and try them on every other site (NIST calls this *password stuffing*). So a password reused across sites is only as safe as the weakest site you used it on.

**What a strong password is today.** The US National Institute of Standards and Technology (NIST) writes the guidance many organizations follow. Its current version (2025) says:
- **Length matters a lot.** A password used with no second step should be at least **15 characters**. A short sentence of random words is easy to remember and hard to guess.
- **No forced mixtures.** NIST says systems should not demand "a capital, a number and a symbol". Those rules lead to \`Password1!\`.
- **No change every 90 days** just because time has passed. But change it at once if there is any sign it was stolen.
- **Unique for every account.** The US Cybersecurity and Infrastructure Security Agency (CISA): *"Use a different strong password for each account."*

Your company may still have its own rules: follow them at work.

**A password manager** is an app that creates and remembers a different strong password for every site, behind one strong password of yours. CISA calls it *"one of the easiest ways to protect ourselves"*. NIST says sites should let you use one and paste from it. At work, use the one your company provides.

**Passkeys** replace the password entirely. The FIDO Alliance, which writes the standard, says a passkey lets you sign in *"with the same process that they use to unlock their device (biometrics, PIN, or pattern)"*: your fingerprint, face or phone PIN. And *"passkeys are phishing-resistant"*: Google explains that they *"can't be written down or accidentally given to a bad actor"*. If a site offers a passkey, consider using it.

**In short:** long and unique beats short and complicated, a password manager makes unique easy, and a passkey removes the password you could give away.`,
    },
    {
      id: 'mfa-and-phishing',
      kind: 'read',
      title: 'Multi-factor sign-in, phishing and AI tools',
      minutes: 7,
      body: `**Why first.** Even a perfect password can be stolen by a fake sign-in page. A second step and a sharp eye for fake messages help stop it.

**Multi-factor sign-in (MFA, also called two-step verification).** Besides your password, you prove it's you a second way: a code from an app, a tap on your phone, a fingerprint. CISA: *"Even if an unauthorized user steals your password, they won't be able to meet the second step."*

**The trap: approving what you didn't start.** If someone has your password, they can trigger "Approve sign-in?" on your phone again and again, hoping you tap Yes. CISA calls this **MFA fatigue** or **push bombing**: requests sent *"until the user either approves the request by accident or out of annoyance"*. The rules:
- If you didn't just sign in, **deny it**: the button may say No, Deny or Don't Allow. Google: *"Block the sign-in if you didn't request it."* Never type in a number you didn't see on your own screen.
- A request you didn't start may mean someone has your password. **Report it** to IT and change the password, with IT's go-ahead.
- *"Never share your verification codes with anyone"* (Google), not even someone who says they are from IT.

**Phishing** is a fake message (email, text, chat or call) made to get you to click, sign in, pay or share. CISA's signs:
- *"Urgent or emotionally appealing language"*: act now, or your account closes;
- requests for personal or financial information;
- *"Incorrect email addresses or links"*: a name that is almost right.

Good spelling proves nothing: CISA warns that with AI *"some emails will now have perfect grammar and spelling."* What to do: don't click, don't reply, **report it** the way your company asks. If it might be real, contact the sender *"using a phone number or website you know is real — not the information in the email"* (US Federal Trade Commission).

**What never goes into an AI tool.** Some AI chat tools keep what you type, and people may read it. Google's privacy page for the Gemini app (personal Google accounts), for example, says human reviewers read some conversations, and asks: *"Please don't enter confidential information that you wouldn't want a reviewer to see or Google to use to improve our services."* So, unless your company has approved a tool for exactly this data:
- no customers' or colleagues' personal details;
- no passwords, sign-in codes or access keys;
- no confidential plans, contracts, salaries or health information.

The coming Security at Work course goes further: scam emails, account safety and incident reports.

**In short:** turn on the second step, never approve a sign-in you didn't start, report fakes instead of clicking, and keep confidential data out of AI tools your company hasn't approved.`,
    },
    {
      id: 'check-security',
      kind: 'quiz',
      title: 'Check: safe sign-in habits',
      minutes: 5,
      questions: [
        {
          q: 'Which password is strongest by NIST\'s current guidance?',
          options: ['`P@ss1!`', '`Summer2026!`', '`copper lantern visits quiet harbor` (but never this one: a published example can end up on attackers\' lists)', 'Your company name and the year'],
          answer: 2,
          explain: 'Length matters a lot: NIST asks for at least 15 characters and advises against forced symbol rules. A few random words are long, easy to remember and hard to guess.',
        },
        {
          q: 'Your phone asks "Approve sign-in?" and you aren\'t signing in anywhere. What do you do?',
          options: ['Deny it, then report it and change your password', 'Approve it, to make it stop', 'Ignore it and keep working', 'Turn off the phone'],
          answer: 0,
          explain: 'A request you didn\'t start may mean someone has your password. Block it, report it, and change the password.',
        },
        {
          q: 'An email says your mailbox is full and you must sign in within one hour. The sender is "it-support@examp1e.example", with a 1 where the l should be. What is the safest move?',
          options: ['Sign in through the link quickly', 'Reply to ask if it is real', 'Forward it to the whole team as a warning', 'Don\'t click: report it, and check your mailbox the usual way if you\'re worried'],
          answer: 3,
          explain: 'Urgency and an address that is almost right are classic phishing signs. Report it, and reach the real service by a way you already know.',
        },
        {
          q: 'Why is a passkey safer than a password?',
          options: ['It is longer', 'It can\'t be typed into a fake page or given away by mistake: you unlock it with your fingerprint, face or device PIN', 'It changes every day', 'It is stored by your IT team'],
          answer: 1,
          explain: 'The FIDO Alliance and Google describe passkeys as phishing-resistant: there is nothing for you to give away.',
        },
        {
          q: 'You want an AI chat tool to summarise a spreadsheet of customer names, emails and complaints. What should you do first?',
          options: ['Paste it into any free AI tool', 'Email it to a friend who knows AI', 'Check whether your company has approved an AI tool for customer data, and remove the personal details if not', 'Post it on social media for feedback'],
          answer: 2,
          explain: 'Some AI tools keep what you type, and people may review it. Customer personal data only goes into a tool your company has approved for it.',
        },
      ],
    },
    {
      id: 'cards-security',
      kind: 'cards',
      title: 'Flashcards: security words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'password-manager', front: 'Password manager', back: 'An app that creates and remembers a different strong password for every site, behind one strong password of yours.', difficulty: 'easy', tags: ['security'] },
        { id: 'passkey', front: 'Passkey', back: 'A sign-in without a password: you unlock it with your fingerprint, face or device PIN. Phishing-resistant, and nothing to write down.', difficulty: 'medium', tags: ['security'] },
        { id: 'mfa', front: 'MFA (multi-factor sign-in)', back: 'Proving it\'s you two ways: your password plus a code, a tap on your phone or a fingerprint. Also called two-step verification.', difficulty: 'easy', tags: ['security'] },
        { id: 'push-bombing', front: 'MFA fatigue (push bombing)', back: 'An attacker sends "Approve sign-in?" again and again until you tap Yes. Deny it and report it.', difficulty: 'medium', tags: ['security'] },
        { id: 'phishing', front: 'Phishing', back: 'A fake message made to get you to click, sign in, pay or share. Signs: urgency, odd requests, almost-right addresses.', difficulty: 'easy', tags: ['security'] },
        { id: 'unique', front: 'Why a unique password for every account?', back: 'Attackers try passwords leaked from one site on every other site. A reused password is only as safe as the weakest site.', difficulty: 'easy', tags: ['security'] },
        { id: 'nist-length', front: 'NIST\'s password advice, in brief', back: 'At least 15 characters when there is no second step, no forced symbol rules, no change on a timer, change at once if stolen.', difficulty: 'hard', tags: ['security'] },
        { id: 'ai-data', front: 'What stays out of AI tools', back: 'Personal details of customers or colleagues, passwords and codes, confidential plans and health data, unless your company approved the tool for it.', difficulty: 'medium', tags: ['security', 'ai'] },
      ],
    },
    {
      id: 'approve-ticket',
      kind: 'scenario',
      title: 'Ticket: "my phone keeps asking me to approve"',
      minutes: 6,
      body: 'Work the ticket one decision at a time, the way you would really work it.',
      ticket: '**From:** Lena, Finance\n\n"Since 7 this morning my phone keeps asking me to approve a sign-in. I\'m not signing in anywhere. I approved one to make it stop. Is that OK?"',
      start: 'first',
      nodes: {
        first: {
          text: 'You work it as a ticket (a written request for help): find the root cause, not only the symptom. What do you do first?',
          choices: [
            { label: 'Tell her it\'s probably a glitch, and to keep tapping No', explain: 'Requests she didn\'t start may mean someone has her password, and she already approved one. This can\'t wait.' },
            { label: 'Treat it as a security incident (something that may have put the account or its data at risk): report it to IT security straight away', to: 'reported', explain: 'CISA: requests like these could mean the password is compromised, and one was approved. The people who can lock the account need to know now.' },
            { label: 'Tell her to turn off sign-in notifications', explain: 'That removes the warning, not the attacker. The second step is the one thing that slowed them down.' },
          ],
        },
        reported: {
          text: 'IT security is on it, and tells Lena to change her password now. She also mentions an email that arrived a minute ago: *"Unusual sign-in detected. Reset your password here."* How does she change it?',
          choices: [
            { label: 'Use the link in that email, since it is about this exact problem', to: 'phished' },
            { label: 'Go to the account\'s sign-in page the usual way, typed in or from a bookmark, and change it there', to: 'changed', explain: 'Reach the real service by a way you already know, never through a link in an unexpected message.' },
          ],
        },
        phished: {
          text: 'The "reset" page was fake, timed to arrive right after the alerts. Lena typed her old and new passwords into it, and the attacker now has both. The urgent email was part of the same attack.',
          end: 'retry',
        },
        changed: {
          text: 'The password is changed, to a new, long one from her password manager. IT security sees one sign-in from an unknown place at 7:12, the one she approved. Lena admits she used the same password on a shopping site. What next?',
          choices: [
            { label: 'Let IT sign the account out everywhere, check its sign-in methods and what that sign-in did, and change the old password wherever else Lena used it', to: 'fixed', explain: 'A new password doesn\'t throw out someone already signed in, who may also have added their own second step or a mail-forwarding rule. And a reused password opens other accounts too.' },
            { label: 'Close the ticket: the password is changed', explain: 'Someone was inside the account, and may still be signed in. What they did, and where else the old password works, still matters.' },
          ],
        },
        fixed: {
          text: '**Root cause:** Lena\'s password had most likely leaked from the shopping site where she reused it, and a tired tap approved the attacker\'s sign-in. **Fix:** reported at once, password changed the safe way, the account signed out everywhere and checked by IT, the old password changed everywhere else. Lena now uses a password manager, and taps No to anything she didn\'t start.',
          end: true,
        },
      },
    },
    securityBasicsAi,
    {
      id: 'build-turn-on-mfa',
      kind: 'build',
      title: 'Build it: turn on two-step sign-in for one account',
      minutes: 15,
      body: `Pick one account: a work account if your company lets you manage it, or a personal one (email matters most: it's where most other accounts send their password-reset links). These steps follow Microsoft's, Google's and Apple's help pages, read on 8 December 2026. At work, two-step sign-in may already be on and managed by IT: if so, note that and pick a personal account.

**Microsoft account** (a personal one, such as Outlook.com; a work Microsoft 365 account is managed by IT)

1. Go to **account.microsoft.com/security** and sign in.
2. Select **Manage how I sign in**.
3. Under **Two-step verification**, choose **Turn on** and follow the steps.

**Google Account**

1. Open your Google Account and select **Security & sign-in**.
2. Under **How you sign in to Google**, select **Turn on 2-Step Verification**, and follow the steps.

**Apple Account**

1. On a Mac: **System Settings**; on an iPhone or iPad: **Settings**. Choose your name, then **Sign-In & Security**.
2. Check that **two-factor authentication** is on. Apple notes that most accounts already have it.

**Then, while you're there:** if the account offers a **passkey**, consider adding one. And if you reused this account's password anywhere else, plan to change it there.

**In your Troubleshooting notes,** write which account you protected, which second step it uses (app, phone, passkey), and one other account to do next.`,
      checklist: [
        'I turned on (or confirmed) two-step sign-in for one account',
        'I know which second step it uses',
        'I checked whether the account offers a passkey',
        'I wrote down one more account to protect next',
      ],
    },
  ],
};

export default securityBasics;
