// Data Analytics Basics: analytics.aws-study-flashcards-app.com (the name is the plan's
// proposal; see docs/launch-data-analytics-basics.md). The first course of the Data
// Analytics track (docs/courses-roadmap.md, "Skills-for-work catalog"). Not live yet:
// every course footer and the hub show it as coming soon.
//
// Its own Start here: the shared one sets up an AWS account and a terminal, which this
// course doesn't use. Practice is quizzes, typed answers (answer), writing (rewrite) and
// checking an AI answer written in advance (spot); Build it steps happen in the learner's
// own spreadsheet. No live AI anywhere on the page.
//
// Published: Start here and Tutorial 1 (both free), Tutorial 2 (data you can trust),
// Tutorial 3 (cleaning), Tutorial 4 (summaries), Tutorial 5 (honest charts), Tutorial 6 (check the AI),
// Tutorial 7 (present it): every planned tutorial, so the unlock card uses the default line.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { pricingFaq } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import askAQuestion from './tutorials/01-ask-a-question';
import dataYouCanTrust from './tutorials/02-data-you-can-trust';
import cleaning from './tutorials/03-cleaning';
import summaries from './tutorials/04-summaries';
import honestCharts from './tutorials/05-honest-charts';
import checkTheAi from './tutorials/06-check-the-ai';
import presentIt from './tutorials/07-present-it';

const course = {
  ...meta,
  mark: '%',
  accent: '#f7a26c',
  eyebrow: 'Data course · Beginner',
  headline: 'Turn "can you pull the numbers?" into an answer your manager can act on.',
  lede: 'Data Analytics Basics teaches the work behind a good answer: ask a question the data can answer, check the data, summarise it, chart it honestly, and check what an AI tool tells you about it. You practise here in your browser on made-up data from the kind of work done at development banks, international organizations, UN agencies and non-profits (payments by country, a household survey, an indicator by country and year), then do each task for real in your own spreadsheet.',
  heroNote: 'Start here and Tutorial 1 are free. No code and no maths beyond percentages.',
  heroTerminal: `disbursements.csv (made-up practice data)
disbursement_id,date,country,iso3,sector,amount_usd
D1001,2026-01-02,Côte d'Ivoire,CIV,Water,156000
D1002,2026-01-04,Côte d'Ivoire,CIV,Health,306000

Question: Was June's total disbursed lower than
May's, for the whole portfolio and each country?`,
  outcomes: [
    'Turn a vague request into a **question with one clear answer**: what is measured, when, compared with what, and for which part of the portfolio',
    'Read a data file\'s columns and **say what it can and can\'t tell you**',
    '**Check an AI answer** about your data and name exactly what it got wrong',
  ],
  // The engine's defaults speak of a practice terminal and an AWS account; this course has neither
  labels: {
    'home.tutorialsLede': 'Each one starts with a request someone really gets at work. Read a little, practise here, check an AI answer for mistakes, then do it for real in your own spreadsheet.',
    'unlock.project': 'A Build it task at the end of each tutorial, in your own spreadsheet, ending in a one-page brief you can show',
  },
  pricingLede: 'Every tutorial with every practice step, quiz, flashcard deck and spreadsheet task. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know how to code?', a: 'No. You work with questions, tables and charts, in your browser and in a spreadsheet.' },
    { q: 'Which software do I need?', a: 'A web browser, and for the Build it steps a spreadsheet: Microsoft Excel, Google Sheets or LibreOffice Calc. The steps give the menus for Excel and Google Sheets.' },
    { q: 'Does the course use a live AI?', a: 'No. The AI answers in the practice steps were written in advance, with mistakes planted on purpose, so they are free, private and the same for everyone. Some Build it steps suggest trying your own AI tool on the made-up sample data.' },
    { q: 'Is the sample data real?', a: 'No. The Meridian Development Fund, Fundación Horizonte and every figure in their files are made up for the course. The countries are real; the numbers are invented, in a plausible range. The examples are written to feel like work at a development bank, an international organization, a UN agency or a non-profit, but the course is not affiliated with or endorsed by any of them.' },
    { q: 'Does this course need AWS?', a: 'No. It stands on its own and is not part of the AWS courses.' },
    pricingFaq(),
    { q: 'Does it award a certification?', a: 'No. The course teaches skills you can show with your own work. It is not affiliated with any certification provider.' },
  ],
  afterCourse: `**Next steps:**
- Pick one question someone asked you at work this month and write it the way Tutorial 1 does: what is measured, when, compared with what, and for which part.
- Find a public dataset you care about (an indicator by country and year, a programme's published results) and check it with the questions from Tutorial 6 before you quote it.`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, askAQuestion, dataYouCanTrust, cleaning, summaries, honestCharts, checkTheAi, presentIt],
};

export default course;
