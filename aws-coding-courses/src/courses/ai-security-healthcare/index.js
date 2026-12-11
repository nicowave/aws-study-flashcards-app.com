// AI Security: Healthcare Back Office Edition: ai-security-healthcare.aws-study-flashcards-app.com
// (ai-security-healthcare.levelupstudyhub.com once that name exists; see
// docs/launch-healthcare-government-editions.md). The third sector edition of AI Security
// (docs/courses-roadmap.md, "AI-first catalog", "Sector editions"): a separate product that shares
// one core, AI Security (src/courses/ai-security/). For non-clinical staff in healthcare who are
// not engineers: front desk and scheduling, patient call centers, billing and coding, claims and
// prior-authorization teams (at providers and at health plans), medical records and
// release-of-information offices, practice managers and home-care agency coordinators, where
// patient information, requests from people pretending to be a patient, an insurer or a doctor's
// office, and AI summaries that get a patient detail wrong make a slip cost more. Not for
// clinicians, and nothing clinical. Not live yet and not a product yet (pricing tier to be
// decided by the owner): every course footer leaves editions out (siblingsOf in
// src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for healthcare back-office
// ones, swapped steps keeping their core ids. The core files are never edited for an edition; a
// core step id rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial
// (protecting patient information) right before the core's show-it piece, which becomes
// Tutorial 6. Back-office staff have employers, so, as in the finance edition, the core's
// "employer" wording stays.
//
// The core's rules hold here too: defence and habits only (nothing that teaches how to pretend
// to be a patient, get records or get around a control; Build it steps never test or attack a
// system), no live AI, made-up organizations labelled as made up, no AI or breach statistics,
// vendor-neutral (no AI, health-record or practice-software brands), no medical, clinical,
// legal, compliance or financial advice and no regulation named as a verdict (the privacy office
// says what applies), people decide, and an AI tool never decides a claim, coverage, an appeal
// or anything clinical, and never sends patient information outside on its own. Free: Start here
// and Tutorial 1, as in the core. meta.json hours is the sum of the tutorials' hours (10).
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import whatGoesWrong from './tutorials/01-what-goes-wrong';
import whatGoesWhere from './tutorials/02-what-goes-where';
import promptInjection from './tutorials/03-prompt-injection';
import agentsAndPermissions from './tutorials/04-agents-and-permissions';
import protectingPatientInformation from './tutorials/05-protecting-patient-information';
import policyAndIncidents from './tutorials/05-policy-and-incidents';

const course = {
  ...meta,
  mark: 'SEC',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Healthcare Back Office Edition',
  headline: 'Use AI in the healthcare back office without exposing patient information or falling for a fake request.',
  lede: 'AI Security: Healthcare Back Office Edition is for the people who keep healthcare running behind the scenes and use AI tools, and the team leads who have to keep that safe: front desk and scheduling, patient call centers, billing and coding, claims and prior authorization, medical records, practice management and home-care coordination. Learn what can go wrong, which information may go into which tool, how a faxed or uploaded document can trick an AI tool, how to set safe limits for AI tools that act, how to protect patient information and check an AI summary against the record, and what to do when something goes wrong. You practice in your browser on AI answers written in advance, then look at your own tool\'s settings and your team\'s rules, on made-up information. People stay in charge.',
  heroNote: 'Start here and Tutorial 1 are free. No code, no security background and no clinical training needed.',
  heroTerminal: `AI call summary (written in advance for practice)
"Caller verified: knew the date of birth."

You: Records to a new email address?
Called back on the number on file.
Not sent. A person decided. ✓`,
  outcomes: [
    'Name the **ways AI use at work goes wrong**, in plain words and in the terms NIST and OWASP use',
    'Decide **what information may go into which tool**, and put patient information only where your employer approved it, and only what the task needs',
    'Spot when an AI tool may have been **tricked by what it read**, such as a faxed or uploaded document, and check the source yourself',
    'Set **safe limits for AI tools that act**, with people deciding claims, coverage and anything clinical',
    'Check an AI summary **against the patient\'s record**, slow down a records request that feels wrong, write your team\'s **one-page AI rules**, and know what to do when something goes wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with healthcare back-office examples',
    'unlock.project': 'A one-page team AI rules sheet and a patient information AI card, ready to share with your team',
    'home.tutorialsLede': 'Each one starts with something that really happens in a healthcare back office. Read a little, check an AI answer written in advance, practice the decision, then look at your own tool\'s settings and your team\'s rules, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as AI Security, with the examples swapped for healthcare back-office ones: a clinic\'s front desk, a billing and coding office, a health plan\'s claims team, a hospital\'s medical records office and a home-care agency\'s scheduling. It adds one tutorial of its own, on protecting patient information: what goes where, checking an AI summary against the record, and slowing down a request for records or payment from someone pretending to be a patient, a family member, an insurer or a doctor\'s office. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is for people in any healthcare back-office role who use AI tools at work, and for the team leads who keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Is it for doctors and nurses?', a: 'No. It is for the non-clinical staff around them: front desk, scheduling, call centers, billing and coding, claims, medical records and practice management. It teaches nothing clinical, and it never asks you to judge a diagnosis, a treatment or a coverage decision: those stay with the people whose job they are.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, to look at its settings, on made-up information.' },
    { q: 'Will it teach me to hack?', a: 'No. It teaches defence and habits: what to keep out of AI tools, how to notice when one may have been tricked, how to limit what AI tools can do, how to slow down a request for records or payment that feels wrong, and what to do when something goes wrong. It never explains how anyone pretends to be a patient or gets records they shouldn\'t, and it never asks you to attack, test or get around any system or control, including the AI tools you use. Security testing is a job for people your employer has authorized.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'I lead a team. Is this for me?', a: 'Yes. Every tutorial works for the person using the tool and for the lead who sets the rules, and the course ends with a one-page AI rules sheet for your team.' },
    { q: 'Are the examples real?', a: 'No. The clinics, health plans, agencies, patients, people and figures in the lessons are made up for practice. Any likeness to a real organization or person is a coincidence.' },
    { q: 'Is this medical, legal or compliance advice?', a: 'No. The course teaches careful habits for everyday work and explains public guidance from NIST and OWASP in plain words. It is not medical, clinical, legal, regulatory, compliance or financial advice, it doesn\'t make anyone compliant with any law, rule or standard, and it does not replace your employer\'s policy, your privacy office or the people who decide what the privacy rules require.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page team AI rules sheet. It is not official training for any framework, certification or professional qualification, and it is not affiliated with NIST, OWASP, any AI company, health plan, hospital or professional body.' },
  ],
  afterCourse: `**Next steps:**
- Share your one-page AI rules sheet and your patient information AI card with your team, agree on them together with your privacy office, and put a date in the calendar to look at them again.
- Learn the everyday side of AI at work in [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com), the security basics every AI tool sits on in [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com), and how to check the numbers AI gives you in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 4, the sector tutorial (5), then the
  // core's show-it piece as Tutorial 6.
  tutorials: [startHere, whatGoesWrong, whatGoesWhere, promptInjection, agentsAndPermissions, protectingPatientInformation, policyAndIncidents],
};

export default course;
