// AI Security: Government and Public Sector Edition: ai-security-government.aws-study-flashcards-app.com
// (ai-security-government.levelupstudyhub.com once that name exists; see
// docs/launch-healthcare-government-editions.md). The fourth sector edition of AI Security
// (docs/courses-roadmap.md, "AI-first catalog", "Sector editions"): a separate product that shares
// one core, AI Security (src/courses/ai-security/). For public servants and contractors who handle
// sensitive information and are not engineers: staff at city, county, state, tribal and federal
// offices (permits and licensing, benefits and casework, tax and revenue offices, courts' clerk
// offices, procurement, human resources, public-facing call centers) and the contractors who work
// for them, where residents' personal information, information an office marks with a handling
// label, records that may have to be kept or released, people pretending to be officials or
// residents, and decisions about people make a slip cost public trust. Not live yet and not a
// product yet (pricing tier to be decided by the owner): every course footer leaves editions out
// (siblingsOf in src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector, and the place that defines
// "your agency"), then one wrapper file per core tutorial, with the core's file name, that returns
// agencyWorded(editionOf(core, { replace, after, ... })) (src/shared/edition.js, ./agencyWording.js):
// the core lesson with its examples swapped for public-sector ones, swapped steps keeping their
// core ids, and "employer" read as "agency", as the nonprofit edition reads it as "organization".
// The core files are never edited for an edition; a core step id rename breaks the wrapper that
// swaps it, on purpose. Then one sector tutorial (public trust and sensitive information) right
// before the core's show-it piece, which becomes Tutorial 6.
//
// The core's rules hold here too: defence and habits only (nothing that teaches how to pretend to
// be an official or a resident, get records or get around a control; Build it steps never test or
// attack a system), no live AI, made-up offices and places labelled as made up (no real city,
// county, state or agency), no politics or elections, no AI or breach statistics, vendor-neutral
// (no AI, government-software or other product brands), no legal, records-law or compliance
// advice and no law named as a verdict (the records officer and the security officer say what
// applies), people decide, and an AI summary or score never decides eligibility, a permit,
// enforcement, a contract award or a hire. Free: Start here and Tutorial 1, as in the core.
// meta.json hours is the sum of the tutorials' hours (10).
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import whatGoesWrong from './tutorials/01-what-goes-wrong';
import whatGoesWhere from './tutorials/02-what-goes-where';
import promptInjection from './tutorials/03-prompt-injection';
import agentsAndPermissions from './tutorials/04-agents-and-permissions';
import publicTrustAndSensitiveInformation from './tutorials/05-public-trust-and-sensitive-information';
import policyAndIncidents from './tutorials/05-policy-and-incidents';

const course = {
  ...meta,
  mark: 'SEC',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Government and Public Sector Edition',
  headline: 'Use AI in public service without putting residents\' information or public trust at risk.',
  lede: 'AI Security: Government and Public Sector Edition is for public servants and contractors who use AI tools, and the team leads who have to keep that safe: at city, county, state, tribal and federal offices, in permits and licensing, benefits and casework, tax and revenue, a court clerk\'s office, procurement, human resources or a public call center. Learn what can go wrong, which information may go into which tool, how a proposal or a public comment can trick an AI tool, how to set safe limits for AI tools that act, why what you type may become a record, how to keep decisions about people with people, and what to do when something goes wrong. You practice in your browser on AI answers written in advance, then look at your own tool\'s settings and your team\'s rules, on made-up information. People stay in charge.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no security background needed.',
  heroTerminal: `AI note (written in advance for practice)
"Eligibility score 82: approve."

You: A score doesn't decide a case.
Checked the file. Followed the process.
A person decided. ✓`,
  outcomes: [
    'Name the **ways AI use at work goes wrong**, in plain words and in the terms NIST and OWASP use',
    'Decide **what information may go into which tool**, keep residents\' information and anything with a handling label where its rules allow, and write as if what you type may become a record',
    'Spot when an AI tool may have been **tricked by what it read**, such as a vendor proposal or a public comment, and check the source yourself',
    'Set **safe limits for AI tools that act**, with people deciding eligibility, permits, enforcement, awards and hiring',
    'Slow down a request from someone pretending to be an official or a resident, write your team\'s **one-page AI rules**, and know what to do when something goes wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with public-sector examples',
    'unlock.project': 'A one-page team AI rules sheet and a public servant\'s AI handling card, ready to share with your team',
    'home.tutorialsLede': 'Each one starts with something that really happens in public service. Read a little, check an AI answer written in advance, practice the decision, then look at your own tool\'s settings and your team\'s rules, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as AI Security, with the examples swapped for public-sector ones: a permits office, a benefits office, a revenue office\'s call center, a procurement office, a court clerk\'s office and a contractor team, all made up. Where the core says "your employer", this edition says "your agency". It adds one tutorial of its own, on public trust and sensitive information: handling labels, records, people pretending to be officials or residents, and decisions about people that a person must make. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is for public servants in any role who use AI tools at work, and for the team leads who keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Is it for contractors too?', a: 'Yes. If you work for a public office under a contract, "your agency" means the office your contract is with. Its rules apply to the work, and so do your own company\'s: where they differ, ask before you use an AI tool on the work.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own agency-approved AI tool only in the Build it steps, to look at its settings, on made-up information.' },
    { q: 'Will it teach me to hack?', a: 'No. It teaches defence and habits: what to keep out of AI tools, how to notice when one may have been tricked, how to limit what AI tools can do, how to slow down a request from someone pretending to be an official or a resident, and what to do when something goes wrong. It never explains how anyone pretends to be someone else or gets information they shouldn\'t, and it never asks you to attack, test or get around any system or control, including the AI tools you use. Security testing is a job for people your agency has authorized.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your agency approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'I lead a team. Is this for me?', a: 'Yes. Every tutorial works for the person using the tool and for the lead who sets the rules, and the course ends with a one-page AI rules sheet for your team.' },
    { q: 'Are the examples real?', a: 'No. The offices, places, residents, vendors, people and figures in the lessons are made up for practice. Any likeness to a real office, place or person is a coincidence.' },
    { q: 'Is this legal or records advice?', a: 'No. The course teaches careful habits for everyday work and explains public guidance from NIST and OWASP in plain words. It is not legal, regulatory, compliance or records advice: it doesn\'t say what any law requires your office to keep, release or protect, it doesn\'t make anyone compliant with any law, rule or standard, and it does not replace your agency\'s policy, your records officer, your security officer or your legal counsel.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page team AI rules sheet. It is not official training for any framework, certification or clearance, and it is not affiliated with NIST, OWASP, any AI company or any government.' },
  ],
  afterCourse: `**Next steps:**
- Share your one-page AI rules sheet and your public servant's AI handling card with your team, agree on them together with your records officer and your security officer, and put a date in the calendar to look at them again.
- Learn the everyday side of AI at work in [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com), the security basics every AI tool sits on in [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com), and how to check the numbers AI gives you in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 4, the sector tutorial (5), then the
  // core's show-it piece as Tutorial 6.
  tutorials: [startHere, whatGoesWrong, whatGoesWhere, promptInjection, agentsAndPermissions, publicTrustAndSensitiveInformation, policyAndIncidents],
};

export default course;
