// AI Security: Finance Edition: ai-security-finance.aws-study-flashcards-app.com
// (ai-security-finance.levelupstudyhub.com once that name exists; see
// docs/launch-finance-editions.md). The second sector edition of AI Security
// (docs/courses-roadmap.md, "AI-first catalog", "Sector editions"): a separate product that shares
// one core, AI Security (src/courses/ai-security/). For people in finance work who are not
// engineers: staff at banks and credit unions, insurers' back offices, accounting and bookkeeping
// firms, payroll, accounts payable and receivable, corporate finance and FP&A teams, and client
// service in wealth and retail banking, where client and account data, payments and fraud dressed
// up by AI make a slip cost more. Not live yet and not a product yet (pricing tier to be decided
// by the owner): every course footer leaves editions out (siblingsOf in
// src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for finance ones, swapped
// steps keeping their core ids. The core files are never edited for an edition; a core step id
// rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial (payments,
// accounts and fraud) right before the core's show-it piece, which becomes Tutorial 6. Finance
// staff have employers, so unlike the nonprofit edition the core's "employer" wording stays.
//
// The core's rules hold here too: defence and habits only (no attack or fraud recipes, nothing
// about getting around an employer's controls, Build it steps never test or attack a system), no
// live AI, made-up firms labelled as made up, no AI or fraud statistics, vendor-neutral (no AI,
// bank, payment-network or accounting-software brands), no legal, compliance or financial advice,
// people decide, and an AI tool never approves, releases or changes a payment. Free: Start here
// and Tutorial 1, as in the core. meta.json hours is the sum of the tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import whatGoesWrong from './tutorials/01-what-goes-wrong';
import whatGoesWhere from './tutorials/02-what-goes-where';
import promptInjection from './tutorials/03-prompt-injection';
import agentsAndPermissions from './tutorials/04-agents-and-permissions';
import paymentsAccountsAndFraud from './tutorials/05-payments-accounts-and-fraud';
import policyAndIncidents from './tutorials/05-policy-and-incidents';

const course = {
  ...meta,
  mark: 'SEC',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Finance Edition',
  headline: 'Use AI on finance work without leaking client data or falling for a fake payment request.',
  lede: 'AI Security: Finance Edition is for people in finance work who use AI tools, and the team leads who have to keep that safe: at a bank or credit union, an insurer\'s back office, an accounting or bookkeeping firm, payroll, accounts payable or receivable, or an FP&A team. Learn what can go wrong, which information may go into which tool, how content such as an invoice can trick an AI tool, how to set safe limits for AI tools that act, how to keep payment changes and approvals with people, and what to do when something goes wrong. You practice in your browser on AI answers written in advance, then look at your own tool\'s settings and your team\'s rules, on made-up information. People stay in charge.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no security background needed.',
  heroTerminal: `AI summary (written in advance for practice)
"Supplier asks to pay the new account today."

You: New bank details, by email?
Called back on the number on file.
Not paid. A person decided. ✓`,
  outcomes: [
    'Name the **ways AI use at work goes wrong**, in plain words and in the terms NIST and OWASP use',
    'Decide **what information may go into which tool**, and keep client and account data where it belongs',
    'Spot when an AI tool may have been **tricked by what it read**, such as an invoice, and check the source yourself',
    'Set **safe limits for AI tools that act**, with people approving payments and anything else that matters',
    'Write your team\'s **one-page AI rules**, a payment change verification card, and know what to do when something goes wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with finance examples',
    'unlock.project': 'A one-page team AI rules sheet and a payment change verification card, ready to share with your team',
    'home.tutorialsLede': 'Each one starts with something that really happens in finance work. Read a little, check an AI answer written in advance, practice the decision, then look at your own tool\'s settings and your team\'s rules, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as AI Security, with the examples swapped for finance ones: a credit union branch, an accounting firm, an insurer\'s claims office, payroll, FP&A and accounts payable. It adds one tutorial of its own, on payments, accounts and fraud: requests to change bank details or pay urgently, why AI makes them more convincing, and the habits that stop them. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is for people in any finance role who use AI tools at work, and for the team leads who keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, to look at its settings, on made-up information.' },
    { q: 'Will it teach me to hack?', a: 'No. It teaches defence and habits: what to keep out of AI tools, how to notice when one may have been tricked, how to limit what AI tools can do, how to slow down a payment request that feels wrong, and what to do when something goes wrong. It never explains how fraud is done, and it never asks you to attack, test or get around any system or control, including the AI tools you use. Security testing is a job for people your employer has authorized.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'I lead a team. Is this for me?', a: 'Yes. Every tutorial works for the person using the tool and for the lead who sets the rules, and the course ends with a one-page AI rules sheet for your team.' },
    { q: 'Are the examples real?', a: 'No. The firms, people, accounts and figures in the lessons are made up for practice. Any likeness to a real firm is a coincidence.' },
    { q: 'Is this financial or compliance advice?', a: 'No. The course teaches careful habits for everyday work and explains public guidance from NIST and OWASP in plain words. It is not legal, regulatory, compliance or financial advice, it doesn\'t make anyone compliant with any law, rule or standard, and it does not replace your employer\'s policy, your compliance team or the people who own your payment controls.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page team AI rules sheet. It is not official training for any framework, certification or professional qualification, and it is not affiliated with NIST, OWASP, any AI company, bank or professional body.' },
  ],
  afterCourse: `**Next steps:**
- Share your one-page AI rules sheet and your payment change verification card with your team, agree on them together, and put a date in the calendar to look at them again.
- Learn the everyday side of AI in finance work in [Working with AI: Finance Edition](https://work-finance.aws-study-flashcards-app.com), the security basics every AI tool sits on in [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com), and how to check the numbers AI gives you in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 4, the sector tutorial (5), then the
  // core's show-it piece as Tutorial 6.
  tutorials: [startHere, whatGoesWrong, whatGoesWhere, promptInjection, agentsAndPermissions, paymentsAccountsAndFraud, policyAndIncidents],
};

export default course;
