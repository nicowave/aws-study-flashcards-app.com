// Working with AI: Tech Edition: work-tech.aws-study-flashcards-app.com
// (work-tech.levelupstudyhub.com once that name exists; see docs/launch-corporate-tech-editions.md).
// A sector edition of the flagship (docs/courses-roadmap.md, "AI-first catalog", "Sector editions"):
// a separate product that shares one core, Working with AI to Level Up Your Career
// (src/courses/working-with-ai/). For people at software and tech companies, and on IT teams
// anywhere, who work near code but don't write production code: product managers, project and
// program managers, customer support and customer success, technical writers, QA testers, IT help
// desk and service desk staff, solutions and sales engineers, and scrum masters. Not live yet and
// not a product yet (pricing tier to be decided by the owner): every course footer leaves editions
// out (siblingsOf in src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for tech ones, swapped steps
// keeping their core ids. The core files are never edited for an edition; a core step id rename
// breaks the wrapper that swaps it, on purpose. Then one sector tutorial (AI with tickets, specs
// and code you don't write) right before the core's show-it piece, which becomes Tutorial 7.
//
// The core's rules hold here too: no live AI (practice answers written in advance), made-up
// companies and people labelled as made up, no AI statistics, vendor-neutral (no AI, ticketing,
// chat or code-hosting brands), no legal, security-certification or financial advice, people
// decide, and an AI never runs code or changes production on its own. Free: Start here and
// Tutorial 1, as in the core. meta.json hours is the sum of the tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import howAiWorks from './tutorials/01-how-ai-works';
import learnWithAi from './tutorials/02-learn-with-ai';
import askForUsefulWork from './tutorials/03-ask-for-useful-work';
import readWhatTheAiDid from './tutorials/04-read-what-the-ai-did';
import humanInTheLoop from './tutorials/05-human-in-the-loop';
import ticketsSpecsAndCode from './tutorials/06-tickets-specs-and-code';
import makeTheCase from './tutorials/06-make-the-case';

const course = {
  ...meta,
  mark: 'AI',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Tech Edition',
  headline: 'Use AI on tickets, specs and code you don\'t write, with every fact checked and people in charge of production.',
  lede: 'Working with AI: Tech Edition is for people at software companies and on IT teams who work near code but don\'t write it for a living, and were never shown how to use their AI tool well: product and project managers, customer support, technical writers, QA testers, service desk staff and solutions engineers. Learn what the tool really does, ask it for useful work, keep keys, passwords and customer data out of it, check ticket summaries, specs and release notes against the facts, and read the code, queries and formulas it hands you before anyone runs them. You practice in your browser on AI answers written in advance, then do each task in the tool your employer approved, on made-up information.',
  heroNote: 'Start here and Tutorial 1 are free. No coding experience needed.',
  heroTerminal: `AI draft (written in advance for practice)
"Outage began 09:10. 214 customers hit."

You: Which log? Tickets or customers?
Timeline: first alert 08:52
214 tickets from 131 customers. Fixed. ✓`,
  outcomes: [
    'Explain in plain words **what an AI tool does** when it answers, and why it can be confidently wrong',
    '**Check an AI draft** against the ticket\'s timeline, the logs, the merged changes and your employer\'s rules, and name exactly what is wrong',
    'Keep **keys, passwords and customer data** out of the tools, and use only the approved one',
    'Read **AI-written code, SQL queries and formulas** well enough to ask the right questions, and never run them on live systems on your own',
    'Write **support replies and release notes** that say what is known, without promising fixes or features nobody agreed to',
    'Show your manager a one-page **AI use case** from your own work',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with examples from tech teams',
    'unlock.project': 'A one-page AI use case from your own work, ready to show your manager',
    'home.tutorialsLede': 'Each one starts with something that really happens on a tech team. Read a little, check an AI answer written in advance, practice the decision, then try it in the AI tool your employer approved, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as Working with AI to Level Up Your Career, with the examples swapped for tech ones: a software company\'s support team, a product manager at a small app maker, a service desk at a supply firm, a technical writer, a QA team and solutions engineers. It adds one tutorial of its own, on AI with tickets, specs and code you don\'t write. You don\'t need to take both.' },
    { q: 'Will this teach me to code?', a: 'No. It teaches you to read and check what AI gives you: a ticket summary, a spec, release notes, and the code, SQL queries and formulas it writes, well enough to ask the right questions and to know when to hand them to an engineer. To learn to write code yourself, Level Up has coding courses: Python for AWS, JavaScript for AWS and others, linked from the lessons.' },
    { q: 'Do I need to be technical?', a: 'No. The course is written for people who work near code without writing it for a living. Every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, on made-up or public information.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'Is my company\'s information safe?', a: 'You never put company or customer information into this site. In the Build it steps you use made-up or public information only, and the course teaches you to follow your employer\'s own AI rules and your security team\'s guidance, which come first.' },
    { q: 'Are the examples real?', a: 'No. The companies, people, products, tickets and figures in the lessons are made up for practice. Any likeness to a real company or product is a coincidence.' },
    { q: 'Is this legal or security advice?', a: 'No. The course teaches careful habits for everyday work. It is not legal, security-certification or financial advice, and it does not replace your employer\'s policy or what your security team says.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page AI use case. It is not official training for any certification, and it is not affiliated with any AI company.' },
  ],
  afterCourse: `**Next steps:**
- Take your one-page AI use case to your manager and agree on one small pilot, with a person checking every result before it reaches a customer, a release or a live system.
- Learn the subject behind the work you hand to AI: [Python for AWS](https://python.aws-study-flashcards-app.com) or [JavaScript for AWS](https://js.aws-study-flashcards-app.com) to read and write code, and [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for queries, totals and reports.
- Keep your team's keys and customer data safe when it works with AI: [AI Security](https://ai-security.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 5, the sector tutorial (6), then the
  // core's show-it piece as Tutorial 7.
  tutorials: [startHere, howAiWorks, learnWithAi, askForUsefulWork, readWhatTheAiDid, humanInTheLoop, ticketsSpecsAndCode, makeTheCase],
};

export default course;
