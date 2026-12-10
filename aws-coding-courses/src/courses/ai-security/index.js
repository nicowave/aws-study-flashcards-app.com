// AI Security: ai-security.aws-study-flashcards-app.com (ai-security.levelupstudyhub.com once
// that name exists; see docs/launch-ai-security.md). The second course of the hub's Work with
// AI track (owner, 2026-12-10; docs/courses-roadmap.md, "AI-first catalog", "AI Security
// (core, then sector editions)"): for anyone who uses AI tools at work, and the team lead
// who has to keep that safe. Not for security engineers: no code, and every term explained.
// Not live yet: every course footer shows it as coming soon (live: false), and the hub
// lists it in NEW_COURSES (aws-study-homepage/src/data/catalog.js) until launch.
//
// It teaches defence and habits, never attacks: no step asks the learner to test, probe or
// get around any system, and Build it steps only look at settings, policies and documents
// the learner makes up. Its own Start here: the shared one sets up an AWS account and a
// terminal, which this course doesn't use. Practice is quizzes, flashcards, check the AI
// (spot: answers written in advance, never a live model), write it (rewrite), work tickets
// (scenario) and small calculations (answer); Build it steps happen in the AI tool the
// learner's employer approved, on made-up information only.
//
// Core tutorials stay sector-neutral and self-contained (each exports FACTS for the
// figures it quotes), so the sector editions (nonprofit, finance, healthcare back office,
// government) can import them.
//
// Published: Start here and Tutorial 1 (what goes wrong), both free, Tutorial 2 (what goes
// where), Tutorial 3 (prompt injection), Tutorial 4 (agents and permissions) and Tutorial 5
// (policy and incidents: the show-it piece, a one-page team AI rules sheet). Every planned
// tutorial, so the unlock card uses the default line. meta.json hours is the sum of the
// tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import whatGoesWrong from './tutorials/01-what-goes-wrong';
import whatGoesWhere from './tutorials/02-what-goes-where';
import promptInjection from './tutorials/03-prompt-injection';
import agentsAndPermissions from './tutorials/04-agents-and-permissions';
import policyAndIncidents from './tutorials/05-policy-and-incidents';

const course = {
  ...meta,
  mark: 'SEC',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Beginner',
  headline: 'Use AI at work without leaking data or getting tricked.',
  lede: 'AI Security is for anyone who uses AI tools at work, and the team lead who has to keep that safe. Learn what can go wrong, which information may go into which tool, how content can trick an AI tool, how to set safe limits for AI tools that act, and what to do when something goes wrong. You practice in your browser on AI answers written in advance, then look at your own tool\'s settings and your team\'s rules, on made-up information. People stay in charge.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no security background needed.',
  heroTerminal: `AI summary (written in advance for practice)
"Invoice checked. Approved, pay today."

You: Who approved it? Open the original.
Hidden line found. Not paid. Reported.
A person decided. ✓`,
  outcomes: [
    'Name the **ways AI use at work goes wrong**, in plain words and in the terms NIST and OWASP use',
    'Decide **what information may go into which tool**, and share only what a task needs',
    'Spot when an AI tool may have been **tricked by what it read**, and check the source yourself',
    'Set **safe limits for AI tools that act**, with a person approving what matters',
    'Write your team\'s **one-page AI rules sheet**, and know what to do when something goes wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck',
    'unlock.project': 'A one-page team AI rules sheet, ready to share with your team',
    'home.tutorialsLede': 'Each one starts with something that really happens at work. Read a little, check an AI answer written in advance, practice the decision, then look at your own tool\'s settings and your team\'s rules, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to be technical?', a: 'No. The course is for people in any job and any sector who use AI tools at work, and for the team leads who keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own employer-approved AI tool only in the Build it steps, to look at its settings, on made-up information.' },
    { q: 'Will it teach me to hack?', a: 'No. It teaches defence and habits: what to keep out of AI tools, how to notice when one may have been tricked, how to limit what AI tools can do, and what to do when something goes wrong. It never asks you to attack, test or get around any system, including the AI tools you use. Security testing is a job for people your employer has authorized.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your employer approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'I lead a team. Is this for me?', a: 'Yes. Every tutorial works for the person using the tool and for the lead who sets the rules, and the course ends with a one-page AI rules sheet for your team.' },
    { q: 'Are the examples real?', a: 'No. The organizations, people and figures in the lessons are made up for practice. Any likeness to a real organization is a coincidence.' },
    { q: 'Is this legal or compliance advice?', a: 'No. The course teaches careful habits for everyday work and explains public guidance from NIST and OWASP in plain words. It is not legal, regulatory, compliance, medical or financial advice, it doesn\'t make anyone compliant with any law or standard, and it does not replace your employer\'s policy or the people who own it.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page team AI rules sheet. It is not official training for any framework or certification, and it is not affiliated with NIST, OWASP or any AI company.' },
  ],
  afterCourse: `**Next steps:**
- Share your one-page AI rules sheet with your team, agree on it together, and put a date in the diary to look at it again.
- Learn the everyday side of AI at work in [Working with AI to Level Up Your Career](https://work.aws-study-flashcards-app.com), the security basics every AI tool sits on in [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com), and how to check the numbers AI gives you in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, whatGoesWrong, whatGoesWhere, promptInjection, agentsAndPermissions, policyAndIncidents],
};

export default course;
