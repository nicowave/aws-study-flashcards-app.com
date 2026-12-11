// Working with AI: Nonprofit and Development Edition: work-nonprofit.aws-study-flashcards-app.com
// (work-nonprofit.levelupstudyhub.com once that name exists; see docs/launch-nonprofit-editions.md).
// The first sector edition of the AI-first catalog (owner-approved; docs/courses-roadmap.md,
// "AI-first catalog", "Sector editions"): a separate product that shares one core, Working with AI
// to Level Up Your Career (src/courses/working-with-ai/). For staff and volunteers at nonprofits,
// charities, foundations, community organizations and international development organizations:
// program officers, grants and fundraising staff, monitoring and evaluation staff,
// communications, operations, volunteer coordinators and field-office admin. Not live yet and not
// a product yet (pricing tier to be decided by the owner): every course footer leaves editions
// out (siblingsOf in src/shared/courseSites.js), and its site isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for nonprofit and development
// ones, swapped steps keeping their core ids. The core files are never edited for an edition; a
// core step id rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial
// (grants, donors and reports) right before the core's show-it piece, which becomes Tutorial 7.
//
// The core's rules hold here too: no live AI (practice answers written in advance), made-up
// organizations labelled as made up, no AI statistics, vendor-neutral, no legal, compliance, tax
// or financial advice, people decide. Free: Start here and Tutorial 1, as in the core. meta.json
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
import grantsDonorsAndReports from './tutorials/06-grants-donors-and-reports';
import makeTheCase from './tutorials/06-make-the-case';

const course = {
  ...meta,
  mark: 'AI',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Nonprofit and Development Edition',
  headline: 'Use AI to serve your mission better, with people in charge.',
  lede: 'Working with AI: Nonprofit and Development Edition is for staff and volunteers at nonprofits, charities, foundations, community groups and development organizations who have an AI tool and were never shown how to use it well. Learn what the tool really does, ask it for useful work, check what it gives you against your own records and your funders\' rules, keep the information of the people you serve out of the wrong tools, and draft grants, donor letters and reports you can stand behind. You practice in your browser on AI answers written in advance, then do each task in the tool your organization approved, on made-up information.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no technical background needed.',
  heroTerminal: `AI draft (written in advance for practice)
"We served 1,200 families this year."

You: Where does 1,200 come from?
Records: 1,200 visits, 410 families
Fixed before it went to the funder. ✓`,
  outcomes: [
    'Explain in plain words **what an AI tool does** when it answers, and why it can be confidently wrong',
    '**Check an AI draft** against your own records, your funder\'s guidelines and your organization\'s rules, and name exactly what is wrong',
    'Keep the information of **the people you serve**, your donors and your volunteers out of the wrong tools, and keep **a person in charge** of what goes out',
    'Draft **grant reports, donor letters and summaries** where every number, outcome and story comes from your records, with consent',
    'Show your manager a one-page **AI use case** from your own work',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with nonprofit and development examples',
    'unlock.project': 'A one-page AI use case from your own work, ready to show your manager or board',
    'home.tutorialsLede': 'Each one starts with something that really happens in mission-driven work. Read a little, check an AI answer written in advance, practice the decision, then try it in the AI tool your organization approved, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as Working with AI to Level Up Your Career, with the examples swapped for nonprofit and development ones: food banks, community outreach, grant-makers, field offices, volunteer programs and more. It adds one tutorial of its own, on grants, donor letters, monitoring and evaluation summaries, translation and board reports. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is written for staff and volunteers in any role. Every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Is it for volunteers too?', a: 'Yes. Volunteers often use AI on their own phones and laptops, and the course says what that means for the information you handle. Ask your volunteer coordinator which tool you may use, and follow your organization\'s rules first.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own organization\'s approved AI tool only in the Build it steps, on made-up or public information.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your organization approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'Is the information of the people we serve safe?', a: 'You never put real information into this site. In the Build it steps you use made-up or public information only, and the course teaches you to follow your organization\'s own AI rules, your funders\' and partners\' agreements and the consent people gave you, which come first.' },
    { q: 'Are the examples real?', a: 'No. The organizations, people, programs and figures in the lessons are made up for practice. Any likeness to a real organization is a coincidence.' },
    { q: 'Is this legal or compliance advice?', a: 'No. The course teaches careful habits for everyday work. It is not legal, regulatory, tax, medical or financial advice, it doesn\'t tell you what any funder or law requires, and it does not replace your organization\'s policy, your funder\'s guidelines or the people who own them.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page AI use case. It is not official training for any certification, and it is not affiliated with any AI company, funder or network of organizations.' },
  ],
  afterCourse: `**Next steps:**
- Take your one-page AI use case to your manager and agree on one small pilot, with a person checking every result before it reaches a funder, a donor or the people you serve.
- Learn the subject behind the work you hand to AI: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for indicators, tables and reports, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for the computers, files and cloud services your team relies on.
- Keep the information of the people you serve safe when your team works with AI: [AI Security: Nonprofit Edition](https://ai-security-nonprofit.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 5, the sector tutorial (6), then the
  // core's show-it piece as Tutorial 7.
  tutorials: [startHere, howAiWorks, learnWithAi, askForUsefulWork, readWhatTheAiDid, humanInTheLoop, grantsDonorsAndReports, makeTheCase],
};

export default course;
