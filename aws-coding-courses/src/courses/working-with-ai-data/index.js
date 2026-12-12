// Working with AI: Data Edition: work-data.aws-study-flashcards-app.com
// (work-data.levelupstudyhub.com once that name exists; see docs/launch-data-edition.md).
// A sector edition of the flagship (docs/courses-roadmap.md, "AI-first catalog", "Sector editions"):
// a separate product that shares one core, Working with AI to Level Up Your Career
// (src/courses/working-with-ai/). For people whose job runs on numbers and reports but who are not
// data engineers or statisticians: reporting and business analysts, operations and sales analysts,
// finance-adjacent reporting staff, researchers and survey teams, monitoring and evaluation officers
// at programs, HR and people-analytics staff, and the spreadsheet power user every team has. Not
// live yet and not a product yet (pricing tier to be decided by the owner): every course footer
// leaves editions out (siblingsOf in src/shared/courseSites.js), and its site isn't created.
//
// How it differs from Data Analytics Basics (src/courses/data-analytics-basics/): that course
// teaches the analysis itself in a spreadsheet; this edition teaches working WITH AI in a data job
// (what to hand the AI, how to check what comes back, who signs off), and points to Data Analytics
// Basics for the fundamentals. It shares none of that course's made-up organizations, data or text.
//
// How it shares the core: its own Start here (written for data work), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for data-work ones, swapped
// steps keeping their core ids. The core files are never edited for an edition; a core step id
// rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial (AI with formulas,
// queries and dashboards) right before the core's show-it piece, which becomes Tutorial 7.
//
// The core's rules hold here too: no live AI (practice answers written in advance), made-up
// organizations and people labelled as made up, no statistics, vendor-neutral (no AI, spreadsheet,
// database, dashboard or office-suite brands), no legal, privacy-law, statistical or financial
// advice, people decide, and an AI never publishes or emails a report, changes source data or
// decides about a person on its own. Free: Start here and Tutorial 1, as in the core. meta.json
// hours is the sum of the tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import howAiWorks from './tutorials/01-how-ai-works';
import learnWithAi from './tutorials/02-learn-with-ai';
import askForUsefulWork from './tutorials/03-ask-for-useful-work';
import readWhatTheAiDid from './tutorials/04-read-what-the-ai-did';
import humanInTheLoop from './tutorials/05-human-in-the-loop';
import formulasQueriesAndDashboards from './tutorials/06-formulas-queries-and-dashboards';
import makeTheCase from './tutorials/06-make-the-case';

const course = {
  ...meta,
  mark: 'AI',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Data Edition',
  headline: 'Use AI on formulas, queries and reports, with every figure checked before it goes out under your name.',
  lede: 'Working with AI: Data Edition is for people whose job runs on numbers and reports, and who were never shown how to use their AI tool well: reporting, business and operations analysts, survey and research teams, monitoring and evaluation officers, people-analytics staff and the spreadsheet expert every team has. Learn what the tool really does, ask it for useful work, keep personal data and small groups out of it, read the formulas and queries it writes before you trust them, recompute a figure, compare row counts, and check every chart and summary before it reaches a manager or a dashboard. You practice in your browser on AI answers written in advance, then do each task in the tool your employer approved, on made-up information.',
  heroNote: 'Start here and Tutorial 1 are free. No coding experience needed.',
  heroTerminal: `AI draft (written in advance for practice)
"Weekly sales: $412,300, up on last week."

You: How many rows went in? Any blanks?
Rows: 48 in, 44 counted. One region blank.
Recomputed, checked, then sent. ✓`,
  outcomes: [
    'Explain in plain words **what an AI tool does** when it answers, and why it can be confidently wrong about numbers',
    '**Check an AI draft** against the source table, the metric\'s definition and your employer\'s rules, and name exactly what is wrong',
    'Keep **personal data and small groups** out of the tools: only the columns the task needs, names and IDs masked, small groups combined',
    'Read **AI-written formulas and queries** well enough to catch the dropped rows, the missing filter and the wrong total, and recompute one figure by hand',
    'Send **charts, summaries and dashboards** that say what the data shows and what it doesn\'t, with a person checking before anything is published',
    'Show your manager a one-page **AI use case** from your own work',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with examples from data and reporting work',
    'unlock.project': 'A one-page AI use case from your own work, ready to show your manager',
    'home.tutorialsLede': 'Each one starts with something that really happens in data and reporting work. Read a little, check an AI answer written in advance, practice the decision, then try it in the AI tool your employer approved, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as Working with AI to Level Up Your Career, with the examples swapped for data and reporting work: a grocery chain\'s sales reports, a transit agency\'s ridership figures, a community health program\'s monitoring data, a subscription company\'s churn report, a university\'s survey office and a warehouse\'s operations numbers, all made up. It adds one tutorial of its own, on AI with formulas, queries and dashboards. You don\'t need to take both.' },
    { q: 'How is this different from Data Analytics Basics?', a: 'Data Analytics Basics teaches the analysis itself: asking a clear question, cleaning data, summaries, honest charts and a one-page brief, in your own spreadsheet. This edition teaches working with AI in a data job: what to hand the AI, how to check the formulas, queries and summaries it gives back, and who signs off before anything goes out. They fit together: the lessons link to Data Analytics Basics wherever you need the fundamentals.' },
    { q: 'Do I need to be technical?', a: 'No. The course is written for people who work with numbers and reports, not for data engineers or statisticians. Every term, from a formula to a query or a join, is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Will this teach me SQL or statistics?', a: 'No. It teaches you to read and check what AI gives you, a formula, a query, a chart or a summary, well enough to ask the right questions and to know when to bring in a data engineer or a statistician. To learn the subject itself, Level Up has Data Analytics Basics and Python for AWS, linked from the lessons.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, on made-up or public information.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product, spreadsheet or database. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'Is my company\'s information safe?', a: 'You never put company data into this site. In the Build it steps you use made-up or public information only, such as the made-up tables the lessons give you to download, and the course teaches you to follow your employer\'s own AI rules and what your data owner or privacy office says, which come first.' },
    { q: 'Are the examples real?', a: 'No. The organizations, people, tables and figures in the lessons are made up for practice. Any likeness to a real organization is a coincidence.' },
    { q: 'Is this legal or privacy advice?', a: 'No. The course teaches careful habits for everyday work with data. It is not legal, privacy-law, statistical or financial advice, and it does not replace your employer\'s policy or what your privacy office or data owner says.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page AI use case. It is not official training for any certification, and it is not affiliated with any AI company.' },
  ],
  afterCourse: `**Next steps:**
- Take your one-page AI use case to your manager and agree on one small pilot, with a person checking every figure before it reaches a report, a dashboard or a manager's inbox.
- Learn the subject behind the work you hand to AI: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for questions, cleaning, summaries and honest charts, and [Python for AWS](https://python.aws-study-flashcards-app.com) to read and write code that works with data.
- Keep your team's data safe when it works with AI: [AI Security](https://ai-security.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 5, the sector tutorial (6), then the
  // core's show-it piece as Tutorial 7.
  tutorials: [startHere, howAiWorks, learnWithAi, askForUsefulWork, readWhatTheAiDid, humanInTheLoop, formulasQueriesAndDashboards, makeTheCase],
};

export default course;
