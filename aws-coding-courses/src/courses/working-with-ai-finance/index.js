// Working with AI: Finance Edition: work-finance.aws-study-flashcards-app.com
// (work-finance.levelupstudyhub.com once that name exists; see docs/launch-finance-editions.md).
// The second sector edition of the flagship (docs/courses-roadmap.md, "AI-first catalog",
// "Sector editions"): a separate product that shares one core, Working with AI to Level Up Your
// Career (src/courses/working-with-ai/). For people in finance work who are not engineers: staff
// at banks and credit unions, insurers' back offices, accounting and bookkeeping firms, payroll,
// accounts payable and receivable, corporate finance and FP&A (financial planning and analysis)
// teams, and client service in wealth and retail banking. Not live yet and not a product yet
// (pricing tier to be decided by the owner): every course footer leaves editions out (siblingsOf
// in src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for finance ones, swapped
// steps keeping their core ids. The core files are never edited for an edition; a core step id
// rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial (numbers you sign
// off on) right before the core's show-it piece, which becomes Tutorial 7.
//
// The core's rules hold here too: no live AI (practice answers written in advance), made-up firms
// and people labelled as made up, no AI statistics, vendor-neutral (no AI, bank, payment-network
// or accounting-software brands), no legal, compliance, tax, accounting or investment advice,
// people decide and sign off. Free: Start here and Tutorial 1, as in the core. meta.json hours is
// the sum of the tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import howAiWorks from './tutorials/01-how-ai-works';
import learnWithAi from './tutorials/02-learn-with-ai';
import askForUsefulWork from './tutorials/03-ask-for-useful-work';
import readWhatTheAiDid from './tutorials/04-read-what-the-ai-did';
import humanInTheLoop from './tutorials/05-human-in-the-loop';
import numbersYouSignOffOn from './tutorials/06-numbers-you-sign-off-on';
import makeTheCase from './tutorials/06-make-the-case';

const course = {
  ...meta,
  mark: 'AI',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Finance Edition',
  headline: 'Use AI on finance work, with every number tied out and a person signing off.',
  lede: 'Working with AI: Finance Edition is for people in finance work who have an AI tool and were never shown how to use it well: at a bank or credit union, an insurer\'s back office, an accounting or bookkeeping firm, payroll, accounts payable or receivable, or an FP&A team. Learn what the tool really does, ask it for useful work, tie every number it gives you back to the source, keep client and account data out of the wrong tools, and keep a person signing off on what goes out. You practice in your browser on AI answers written in advance, then do each task in the tool your employer approved, on made-up information.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no technical background needed.',
  heroTerminal: `AI draft (written in advance for practice)
"Travel costs rose 12% on last year."

You: Which period? Which report?
Ledger: up 12% on last month, not last year
Fixed before the pack went out. ✓`,
  outcomes: [
    'Explain in plain words **what an AI tool does** when it answers, and why it can be confidently wrong',
    '**Check an AI draft** against the source report, the ledger and your employer\'s rules, and name exactly what is wrong',
    'Keep **client and account data** out of the wrong tools, and keep **a person signing off** on what goes out',
    'Draft **commentary, reconciliation notes and client emails** where every number ties out and nothing sounds like advice',
    'Show your manager a one-page **AI use case** from your own work',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with finance examples',
    'unlock.project': 'A one-page AI use case from your own work, ready to show your manager',
    'home.tutorialsLede': 'Each one starts with something that really happens in finance work. Read a little, check an AI answer written in advance, practice the decision, then try it in the AI tool your employer approved, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as Working with AI to Level Up Your Career, with the examples swapped for finance ones: a credit union branch, an accounting firm\'s month-end, an insurer\'s claims office, payroll, FP&A and accounts payable. It adds one tutorial of its own, on AI with numbers you sign off on: variance commentary, reconciliations, close notes and client emails. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is written for people in any finance role who are not engineers. Every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, on made-up or public information.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'Is client and account information safe?', a: 'You never put client, account or company information into this site. In the Build it steps you use made-up or public information only, and the course teaches you to follow your employer\'s own AI rules and your compliance team\'s guidance, which come first.' },
    { q: 'Are the examples real?', a: 'No. The firms, people, accounts and figures in the lessons are made up for practice. Any likeness to a real firm is a coincidence.' },
    { q: 'Is this financial or compliance advice?', a: 'No. The course teaches careful habits for everyday work. It is not legal, regulatory, compliance, tax, accounting or investment advice, it doesn\'t tell you what any law, rule or standard requires, and it does not replace your employer\'s policy, your compliance team or the people who sign off on your work.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page AI use case. It is not official training for any certification or professional qualification, and it is not affiliated with any AI company, bank or professional body.' },
  ],
  afterCourse: `**Next steps:**
- Take your one-page AI use case to your manager and agree on one small pilot, with a person tying out every figure before it reaches a client, a reviewer or the month-end pack.
- Learn the subject behind the work you hand to AI: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for totals, percentages, tables and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services your team relies on.
- Keep client data safe and payment fraud out when your team works with AI: [AI Security: Finance Edition](https://ai-security-finance.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 5, the sector tutorial (6), then the
  // core's show-it piece as Tutorial 7.
  tutorials: [startHere, howAiWorks, learnWithAi, askForUsefulWork, readWhatTheAiDid, humanInTheLoop, numbersYouSignOffOn, makeTheCase],
};

export default course;
