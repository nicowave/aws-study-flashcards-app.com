// Working with AI to Level Up Your Career: work.aws-study-flashcards-app.com (work.levelupstudyhub.com
// once that name exists; see docs/launch-working-with-ai.md). The flagship of the AI-first catalog
// (owner, 2026-12-10; docs/courses-roadmap.md, "AI-first catalog"): for any office worker, in any
// sector, who uses an AI tool at work without having been shown how. AI makes you faster; a person
// stays in charge. Not live yet: every course footer shows it as coming soon (live: false), and
// the hub lists it in NEW_COURSES (aws-study-homepage/src/data/catalog.js) until launch.
//
// Its own Start here: the shared one sets up an AWS account and a terminal, which this course
// doesn't use. Practice is quizzes, flashcards, check the AI (spot: answers written in advance,
// never a live model), write it (rewrite), work tickets (scenario) and small calculations
// (answer); Build it steps happen in the AI tool the learner's employer approved, on made-up or
// public information only.
//
// Published: Start here and Tutorial 1 (how AI works), both free, Tutorial 2 (learn with AI),
// Tutorial 3 (ask for useful work), Tutorial 4 (read what the AI did), Tutorial 5 (human in the
// loop) and Tutorial 6 (make the case: the show-it piece, a one-page AI use case). Every planned
// tutorial, so the unlock card uses the default line. meta.json hours is the sum of the
// tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import howAiWorks from './tutorials/01-how-ai-works';
import learnWithAi from './tutorials/02-learn-with-ai';
import askForUsefulWork from './tutorials/03-ask-for-useful-work';
import readWhatTheAiDid from './tutorials/04-read-what-the-ai-did';
import humanInTheLoop from './tutorials/05-human-in-the-loop';
import makeTheCase from './tutorials/06-make-the-case';

const course = {
  ...meta,
  mark: 'AI',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Beginner',
  headline: 'Use AI to do better work, faster, with you in charge.',
  lede: 'Working with AI to Level Up Your Career is for anyone who has an AI tool at work and was never shown how to use it well. Learn what the tool really does, ask it for useful work, check what it gives you against your company\'s rules, keep private information out, and show your manager you use AI safely. You practice in your browser on AI answers written in advance, then do each task in the tool your employer approved, on made-up information.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no technical background needed.',
  heroTerminal: `AI draft (written in advance for practice)
"Meals are covered up to $75 a day."

You: Where does $75 come from?
Policy, updated June 1: $60 a day
Fixed, linked, sent. You decided. ✓`,
  outcomes: [
    'Explain in plain words **what an AI tool does** when it answers, and why it can be confidently wrong',
    '**Check an AI answer** against its source and your company\'s rules, and name exactly what is wrong',
    'Keep **private information** out of the tools, and keep **a person in charge** of what goes out',
    'Show your manager a one-page **AI use case** from your own job',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck',
    'unlock.project': 'A one-page AI use case from your own job, ready to show your manager',
    'home.tutorialsLede': 'Each one starts with something that really happens at work. Read a little, check an AI answer written in advance, practice the decision, then try it in the AI tool your employer approved, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to be technical?', a: 'No. The course is written for people in any job and any sector. Every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, on made-up or public information.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'Is my company\'s information safe?', a: 'You never put company information into this site. In the Build it steps you use made-up or public information only, and the course teaches you to follow your employer\'s own AI rules, which come first.' },
    { q: 'Are the examples real?', a: 'No. The companies, people and figures in the lessons are made up for practice. Any likeness to a real organization is a coincidence.' },
    { q: 'Is this legal or compliance advice?', a: 'No. The course teaches careful habits for everyday work. It is not legal, medical or financial advice and does not replace your employer\'s policy.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page AI use case. It is not official training for any certification, and it is not affiliated with any AI company.' },
  ],
  afterCourse: `**Next steps:**
- Take your one-page AI use case to your manager and agree on one small pilot, with a person checking every result.
- Learn the subject behind the work you hand to AI: [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) for numbers and reports, [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) for IT, and [Python for AWS](https://python.aws-study-flashcards-app.com) for code.
- Keep your team's data safe when it works with AI: [AI Security](https://ai-security.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, howAiWorks, learnWithAi, askForUsefulWork, readWhatTheAiDid, humanInTheLoop, makeTheCase],
};

export default course;
