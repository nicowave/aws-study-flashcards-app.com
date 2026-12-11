// AI Security: Nonprofit Edition: ai-security-nonprofit.aws-study-flashcards-app.com
// (ai-security-nonprofit.levelupstudyhub.com once that name exists; see
// docs/launch-nonprofit-editions.md). The first sector edition of AI Security (owner-approved;
// docs/courses-roadmap.md, "AI-first catalog", "Sector editions"): a separate product that shares
// one core, AI Security (src/courses/ai-security/). For staff and volunteers at nonprofits,
// charities, foundations, community organizations and international development organizations,
// where small teams, volunteers on personal devices and people served who may be vulnerable make
// a leak hurt more. Not live yet and not a product yet (pricing tier to be decided by the owner):
// every course footer leaves editions out (siblingsOf in src/shared/courseSites.js), and its site
// isn't created.
//
// How it shares the core: its own Start here (written for the sector), then one wrapper file per
// core tutorial, with the core's file name, that returns editionOf(core, { replace, after, ... })
// (src/shared/edition.js): the core lesson with its examples swapped for nonprofit and development
// ones, swapped steps keeping their core ids. The core files are never edited for an edition; a
// core step id rename breaks the wrapper that swaps it, on purpose. Then one sector tutorial
// (protecting the people you serve) right before the core's show-it piece, which becomes
// Tutorial 6.
//
// The core's rules hold here too: defence and habits only (no attack recipes, nothing about
// getting around an employer's controls, Build it steps never test or attack a system), no live
// AI, made-up organizations labelled as made up, no AI statistics, vendor-neutral, no legal,
// compliance or financial advice, people decide. Free: Start here and Tutorial 1, as in the
// core. meta.json hours is the sum of the tutorials' hours.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import whatGoesWrong from './tutorials/01-what-goes-wrong';
import whatGoesWhere from './tutorials/02-what-goes-where';
import promptInjection from './tutorials/03-prompt-injection';
import agentsAndPermissions from './tutorials/04-agents-and-permissions';
import protectingThePeopleYouServe from './tutorials/05-protecting-the-people-you-serve';
import policyAndIncidents from './tutorials/05-policy-and-incidents';

const course = {
  ...meta,
  mark: 'SEC',
  accent: '#7ee0ff',
  eyebrow: 'Work with AI · Nonprofit Edition',
  headline: 'Use AI in your mission without putting the people you serve at risk.',
  lede: 'AI Security: Nonprofit Edition is for staff and volunteers at nonprofits, charities, foundations, community groups and development organizations who use AI tools, and the team leads who have to keep that safe. Learn what can go wrong, which information may go into which tool, how content can trick an AI tool, how to set safe limits for AI tools that act, how to protect the people you serve, your donors and your volunteers, and what to do when something goes wrong. You practice in your browser on AI answers written in advance, then look at your own tool\'s settings and your team\'s rules, on made-up information. People stay in charge.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no security background needed.',
  heroTerminal: `AI tip (written in advance for practice)
"First names only? That's anonymous."

You: First name + street + pantry day?
That fits one family. Not pasted.
A person decided. ✓`,
  outcomes: [
    'Name the **ways AI use at work goes wrong**, in plain words and in the terms NIST and OWASP use',
    'Decide **what information may go into which tool**, and share with partners and funders only what the agreement and the person\'s consent allow',
    'Spot when an AI tool may have been **tricked by what it read**, and check the source yourself',
    'Set **safe limits for AI tools that act**, with a person approving what matters',
    'Write your team\'s **one-page AI rules**, a rules card for volunteers, and know what to do when something goes wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every check-the-AI exercise, work ticket, quiz and flashcard deck, with nonprofit and development examples',
    'unlock.project': 'A one-page team AI rules sheet and a volunteer AI rules card, ready to share with your team',
    'home.tutorialsLede': 'Each one starts with something that really happens in mission-driven work. Read a little, check an AI answer written in advance, practice the decision, then look at your own tool\'s settings and your team\'s rules, on made-up information.',
  },
  pricingLede: 'Every tutorial with every check-the-AI exercise, work ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'How is this edition different from the core course?', a: 'It teaches the same core lessons as AI Security, with the examples swapped for nonprofit and development ones: food banks, community outreach, grant-makers, field offices, refugee and migrant support, volunteer programs and more. It adds one tutorial of its own, on protecting the information of the people you serve, your donors and your volunteers. You don\'t need to take both.' },
    { q: 'Do I need to be technical?', a: 'No. The course is for staff and volunteers in any role who use AI tools, and for the team leads who keep that safe. It is not a course for security engineers: every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Is it for volunteers too?', a: 'Yes. Volunteers often use AI on their own phones and laptops, and the course says plainly what that means for the information they handle. It ends with a volunteer AI rules card your team can hand out.' },
    { q: 'Does the course use a live AI?', a: 'No. Every AI answer in the practice steps was written in advance, with mistakes planted on purpose, so it is free, private and the same for everyone. Nothing you type on this site is sent to an AI. You use your own organization\'s approved AI tool only in the Build it steps, to look at its settings, on made-up information.' },
    { q: 'Will it teach me to hack?', a: 'No. It teaches defence and habits: what to keep out of AI tools, how to notice when one may have been tricked, how to limit what AI tools can do, and what to do when something goes wrong. It never asks you to attack, test or get around any system, including the AI tools you use. Security testing is a job for people your organization has authorized.' },
    { q: 'Which AI tool do I need?', a: 'None for the practice steps. For the Build it steps, the AI tool your organization approved. The course is written for any tool and never depends on one product. If you don\'t have one yet, you can still do every practice step and read the Build it steps for later.' },
    { q: 'I lead a team or coordinate volunteers. Is this for me?', a: 'Yes. Every tutorial works for the person using the tool and for the lead who sets the rules, and the course ends with a one-page AI rules sheet for your team.' },
    { q: 'Are the examples real?', a: 'No. The organizations, people, programs and figures in the lessons are made up for practice. Any likeness to a real organization is a coincidence.' },
    { q: 'Is this legal or compliance advice?', a: 'No. The course teaches careful habits for everyday work and explains public guidance from NIST and OWASP in plain words. It is not legal, regulatory, compliance, medical or financial advice, it doesn\'t make anyone compliant with any law, standard or funder agreement, and it does not replace your organization\'s policy or the people who own it.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work, ending in a one-page team AI rules sheet. It is not official training for any framework or certification, and it is not affiliated with NIST, OWASP, any AI company, funder or network of organizations.' },
  ],
  afterCourse: `**Next steps:**
- Share your one-page AI rules sheet and your volunteer rules card with your team, agree on them together, and put a date in the calendar to look at them again.
- Learn the everyday side of AI in mission-driven work in [Working with AI: Nonprofit and Development Edition](https://work-nonprofit.aws-study-flashcards-app.com), the security basics every AI tool sits on in [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com), and how to check the numbers AI gives you in [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  // The brief's order: Start here, the core's Tutorials 1 to 4, the sector tutorial (5), then the
  // core's show-it piece as Tutorial 6.
  tutorials: [startHere, whatGoesWrong, whatGoesWhere, promptInjection, agentsAndPermissions, protectingThePeopleYouServe, policyAndIncidents],
};

export default course;
