// Tech Basics for Everyone: tech.aws-study-flashcards-app.com (tech.levelupstudyhub.com once
// that name exists; see docs/launch-tech-basics.md). The generic IT course of the "Start here"
// track (docs/courses-roadmap.md, "Skills-for-work catalog"): for any office worker who wants
// to understand the computer, network, files and cloud they work on, not a help-desk career.
// Not live yet: every course footer shows it as coming soon (live: false), and the hub lists it
// in NEW_COURSES (aws-study-homepage/src/data/catalog.js) until launch.
//
// Its own Start here: the shared one sets up an AWS account and a terminal, which this course
// doesn't use. Practice is troubleshooting tickets (kind 'scenario'), quizzes and flashcards;
// Build it steps happen on the learner's own Windows PC or Mac.
//
// Published: Start here and Tutorial 1 (both free), then Tutorials 2 to 8 (files and folders,
// networks, software, the cloud and SaaS, data and databases, security basics, troubleshoot like
// IT). Every planned tutorial is published, so the unlock card uses the engine's default line.
// The "check the AI" steps (kind 'spot') are added once that kind is on main.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import insideAComputer from './tutorials/01-inside-a-computer';
import filesAndFolders from './tutorials/02-files-and-folders';
import networks from './tutorials/03-networks';
import software from './tutorials/04-software';
import cloudAndSaas from './tutorials/05-cloud-and-saas';
import dataAndDatabases from './tutorials/06-data-and-databases';
import securityBasics from './tutorials/07-security-basics';
import troubleshootLikeIt from './tutorials/08-troubleshoot-like-it';

const course = {
  ...meta,
  mark: 'IT',
  accent: '#0f9488',
  eyebrow: 'Start here · Beginner',
  headline: 'Understand the tech you work on, and fix the everyday problems yourself.',
  lede: 'Tech Basics for Everyone is for anyone with a computer at work. Learn what is inside the machine, where your files really live, how the network and the cloud work, and how to keep your accounts safe. You practise on troubleshooting tickets in your browser, check the advice an AI tool gives you, then look at the real thing on your own Windows PC or Mac.',
  heroNote: 'Start here and Tutorial 1 are free. No technical background needed.',
  heroTerminal: `TICKET #1042 · from Sam, Accounts
"My laptop has been crawling
 since Monday."

You: What changed around Monday?
You: Settings ► System ► Storage
     3 GB free of 256 GB
Fix: videos moved to the shared
     drive. No new laptop. Solved ✓`,
  outcomes: [
    'Match a slow or broken computer to the part behind it: **processor, memory or disk**',
    'Know where a file really lives: on your computer, a **shared drive** or **cloud sync**',
    'Troubleshoot step by step, and write a **ticket** IT can solve the first time',
    'Check the tech advice an **AI tool** gives you before you follow it',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'unlock.everyTask': 'Every troubleshooting ticket, quiz and flashcard deck',
    'unlock.project': 'Five solved tickets and a ticket template your team can use',
    'home.tutorialsLede': 'Each one starts with a problem someone really has at work. Read a little, work a troubleshooting ticket, check yourself, then look at the real thing on your own computer.',
  },
  pricingLede: 'Every tutorial with every troubleshooting ticket, quiz and flashcard deck. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to be technical?', a: 'No. The course is written for people in any job. Every term is explained the first time it appears, and nothing asks you to write code.' },
    { q: 'Which computer do I need?', a: 'A web browser for the practice tickets. The Build it steps show you the real thing on your own computer, with steps for **Windows 11** and for a **Mac**. They only look: nothing is installed or changed.' },
    { q: 'Does the course use a live AI?', a: 'No. The AI answers you check in the course were written in advance, so they are the same for everyone, cost nothing and keep what you type private. You use your own AI tool, if you have one, only in Build it steps.' },
    pricingFaq(),
    { q: 'Does this prepare me for CompTIA Tech+?', a: 'The course outline follows the topic areas of the CompTIA Tech+ exam, so it can be a next goal. This course is not a CompTIA course, does not award a certification, and we are not affiliated with CompTIA.' },
  ],
  afterCourse: `**Next steps:**
- Keep your ticket template and use it the next time something breaks at work.
- Look at the other courses in the Start here track on the [Level Up Study Hub](https://aws-study-flashcards-app.com/#courses).`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, insideAComputer, filesAndFolders, networks, software, cloudAndSaas, dataAndDatabases, securityBasics, troubleshootLikeIt],
};

export default course;
