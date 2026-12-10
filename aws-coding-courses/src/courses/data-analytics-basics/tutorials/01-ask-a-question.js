// Tutorial 1 (free): ask a question data can answer. A vague request ("are
// disbursements down?") becomes a question with a measure, a time and a comparison, a
// scope and a decision; then a check of an AI rewrite that quietly changed what is
// measured.
//
// No outside facts: everything here is about the sample data (made up, see ../data.js)
// and the way the course frames a question. The AI answer in the spot step was written
// for this lesson; no live model is involved.
import { DISBURSEMENTS_CSV, parseCsv, previewTable, SAMPLE_DOWNLOADS, MADE_UP } from '../data';

const ROWS = parseCsv(DISBURSEMENTS_CSV);
// Months the file covers (a date written another way still counts: 03/15/2026 is March)
export const monthsCovered = new Set(ROWS.map((r) => (/^\d{4}-(\d{2})/.exec(r.date)?.[1] ?? r.date.slice(0, 2)))).size;

const MESSAGE = `**Dana (portfolio manager, Meridian Development Fund), 9:14 AM:** Quick one: are disbursements down? Finance says the money going out to projects looks low lately. Can you pull the numbers before Thursday's portfolio review? We have to decide which country teams to call about the July payment plan.`;

const askAQuestion = {
  slug: 'ask-a-question',
  number: 1,
  title: 'Ask a question data can answer',
  situation: 'Your manager sends a one-line message: "are disbursements down?" It is the kind of request an analyst at a development bank, a UN agency or a non-profit gets every week, and the fund here is made up for practice. You could open the spreadsheet and start making charts. Or you could spend five minutes turning that line into a question with one clear answer, so the numbers you bring on Thursday are the ones the review needs.',
  level: 'Beginner',
  hours: 1,
  free: true,
  skills: ['framing a question', 'what is measured', 'time and comparison', 'scope', 'checking an AI rewrite'],
  aws: [],
  overview: 'Turn a vague request into a question with one clear answer, name the columns it needs, and catch an AI rewrite that changed the question.',
  steps: [
    {
      id: 'vague-to-clear',
      kind: 'read',
      title: 'From a vague request to a clear question',
      minutes: 6,
      body: `Here's the message:

> ${MESSAGE}

"Are disbursements down?" sounds like a question, but it has no single answer. Down compared with what? Counted how: the number of payments, or the dollars paid out? For the whole portfolio, or one country? Two people could pull "the numbers" and both be right, with opposite answers.

A question data can answer has **five parts**:

| Part | Ask yourself | For Dana's message |
|---|---|---|
| **What is measured** | Which number? Count it how? | The amount paid out, in US dollars: Finance talked about *the money going out* |
| **Time** | Which days, months or years? | The latest month in the file |
| **Comparison** | Compared with what? | The month before it |
| **Scope** | All of it, or a part? | The whole portfolio, and each country (Peru, Kenya, Côte d'Ivoire) |
| **Decision** | What will someone do with the answer? | Which country teams to call about the July payment plan |

Put together:

> *Was the Meridian Development Fund's total amount disbursed in June 2026 lower than in May 2026, for the whole portfolio and for each country? (To decide which country teams to call about July.)*

That question has one answer, anyone can check it, and you know you're done when you have it.

**Time hides a trap of its own.** "This year" can mean the calendar year or the organization's fiscal year, which may start in another month. "The latest quarter" changes with it. When a request names a year, ask which one.

**Why bother?** A common analysis mistake isn't a wrong formula. It's a right answer to a different question. Five minutes here saves the meeting where someone says *"that's not what I asked."*

**And when the request really is unclear?** Ask. "Do you mean dollars paid out, or the number of payments?" is a good question to send your manager, not a weak one.`,
    },
    {
      id: 'parts-check',
      kind: 'quiz',
      title: 'Check: the parts of a question',
      minutes: 5,
      questions: [
        {
          q: 'Which of these can be answered with numbers from the data, with no follow-up questions?',
          options: ['Is the programme doing well?', 'Is the Kenya portfolio busy?', 'How many households did Fundación Horizonte interview in May 2026, compared with April 2026?', 'Do the communities like the project?'],
          answer: 2,
          explain: 'It names what is counted (households interviewed), the time (May 2026) and the comparison (April 2026). The others need you to guess what "well", "busy" or "like" means.',
        },
        {
          q: '"Are disbursements down?" Which part is missing?',
          options: ['Only the decision', 'Only the scope', 'Almost all of them: what is measured, the time, the comparison and the scope', 'Nothing: it is a clear question'],
          answer: 2,
          explain: 'It names a topic (disbursements) and a direction (down), not a number, a period, a baseline or a part of the portfolio. That\'s normal for a request. Your job is to fill in the parts.',
        },
        {
          q: 'Finance says "the money going out looks low". Which measure fits?',
          options: ['The number of payments', 'The amount paid out, in dollars', 'The number of projects', 'The number of countries'],
          answer: 1,
          explain: 'Money going out is the amount disbursed. The number of payments can go up while the amount goes down, for example when one large payment is replaced by many small ones.',
        },
        {
          q: 'Dana asks for "this year\'s disbursements". What do you check first?',
          options: [
            'Nothing: a year is a year',
            'Whether she means the calendar year or the organization\'s fiscal year, which may start in another month',
            'Whether the file has a year column',
          ],
          answer: 1,
          explain: 'Many organizations report on a fiscal year that doesn\'t start in January. The same "year" then covers different months, and the totals differ. Ask which one before you add anything up.',
        },
        {
          q: 'Which question can `disbursements.csv` NOT answer on its own?',
          options: ['Which country received the most in March?', 'How much went to health projects in June?', 'Why did Kenya receive less in June?', 'Was February\'s total higher than January\'s?'],
          answer: 2,
          explain: 'The file records what was paid, where and when. It holds no reasons. "Why" needs other evidence: the country team, the project\'s reports, other data. A table of payments can show *that* something changed, not *why*.',
        },
      ],
    },
    {
      id: 'read-the-file',
      kind: 'answer',
      title: 'Find what the file can tell you',
      minutes: 5,
      body: `Before you promise an answer, check the data can give it. Here are the first rows of \`disbursements.csv\` again. Every payment has a date, a country and an amount. (Download the whole file from Start here if you want to look further.)

${previewTable(DISBURSEMENTS_CSV, 6)}

${MADE_UP}`,
      questions: [
        {
          q: 'Which column holds what Finance is worried about, the money each payment sent out?',
          answer: 'amount_usd',
          accept: ['amount', 'the amount_usd column', 'amount_usd column', 'amount usd'],
          hint: 'It\'s in US dollars.',
          explain: '`amount_usd` is what each payment sent out, in US dollars. Adding it up gives the money going out.',
        },
        {
          q: 'Which column do you use to split the answer by country? (One name is enough.)',
          answer: 'iso3',
          accept: ['country', 'the country column', 'the iso3 column', 'iso3 column', 'country column'],
          hint: 'There are two that name the country, one in words and one as a three-letter code.',
          explain: '`country` or `iso3` both work. The code is the safer of the two: a name can be spelled several ways, as Tutorial 2 shows, while PER, KEN and CIV are written one way.',
        },
        {
          q: 'The file runs from January to June 2026. How many months is that?',
          answer: monthsCovered,
          unit: 'months',
          hint: 'Count January, February, March and so on, up to June.',
          explain: 'January to June is 6 months, so the latest month is June and the one before it is May.',
        },
      ],
    },
    {
      id: 'write-the-question',
      kind: 'rewrite',
      title: 'Write the question',
      minutes: 6,
      target: 'en',
      source: MESSAGE,
      task: 'Rewrite Dana\'s request as **one clear question** the data can answer. Say **what is measured**, the **time**, **what it is compared with** and the **scope** (the whole portfolio, a country, or each country). You can add the decision in brackets at the end.',
      minWords: 12,
      mustUse: [
        { any: ['amount*', 'disburs*', 'paid', 'payment*', 'money', 'dollar*', 'usd', 'funds', 'spend*', 'spent'], label: 'what is measured (the amount disbursed)' },
        // No "may": it is also an everyday word ("we may need…")
        { any: ['january', 'february', 'march', 'april', 'june', 'jun', 'month*', 'week*', 'quarter*', 'q2', 'year*', '2026'], label: 'a time period' },
        // A baseline, not just a direction: "down" alone says nothing about compared with what
        { any: ['compar*', 'than', 'versus', 'vs', 'previous', 'prior', 'against', 'below', 'above', 'under', 'less', 'more', 'change* from', 'since'], label: 'what it is compared with (than…, compared with…)' },
        { any: ['total', 'all', 'whole', 'overall', 'portfolio', 'fund', 'each', 'every', 'countr*', 'peru', 'kenya', 'ivoire'], label: 'the scope (whole portfolio, a country, or each country)' },
      ],
      avoid: [
        { any: ['number of disbursements', 'number of payments', 'fewer disbursements', 'fewer payments', 'how many disbursements', 'how many payments', 'count of payments', 'count of disbursements', 'payment count'], why: 'Finance asked about the money going out. Counting payments measures something else: many small payments can send out less than one large one.' },
        { any: ['why'], why: 'The file shows *whether* the amount changed, not *why*. Ask "why" after you have the answer, and look for other evidence.' },
      ],
      model: 'Was the Meridian Development Fund\'s total amount disbursed in June 2026 lower than in May 2026, for the whole portfolio and for each country (Peru, Kenya, Côte d\'Ivoire)? (To decide which country teams to call about the July payment plan.)',
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: did it keep your question?',
      minutes: 8,
      task: `A colleague pasted Dana's message into an AI chat tool and asked it to *"turn this into a clear question and tell me which columns I need"*. Here is its answer. It reads well, and **three lines are wrong**. Mark them and choose why each one is wrong.

> ${MESSAGE}`,
      reasons: ['Changed what is measured', 'Changed who or what is included', 'Claims something the data can\'t show', 'Made up a number'],
      lines: [
        { text: 'Dana wants to know whether disbursements are falling, before the July payment plan.' },
        { text: '**Clear question:** did the number of payments in June 2026 fall compared with May 2026?', wrong: true, reason: 0, explain: 'Finance is worried about *the money going out*, so the measure is the amount disbursed. Counting payments answers a different question: ten small payments can send out less than one road-works payment.' },
        { text: 'Columns you need: `date`, `iso3` (or `country`) and `amount_usd`.' },
        { text: 'Leave out Côte d\'Ivoire: its payments are much bigger than the other two countries\' and would swamp the total.', wrong: true, reason: 1, explain: 'Dana asked about the fund\'s disbursements, all of them, big payments included. Dropping a country changes the question, and nobody asked for it. Show each country as its own line instead.' },
        { text: 'Compare the latest month in the file with the month before it, for the total and for each country.' },
        { text: 'The file already shows that payments fell because the rainy season delays construction.', wrong: true, reason: 2, explain: 'The file has payments, dates and countries, not reasons, and only six months of them, so it can\'t show a seasonal pattern. It can show *whether* the amount fell, never *why*.' },
      ],
      success: 'All three mistakes sound reasonable, which is why they are easy to miss. The first one is easy to make: an AI tool (or a colleague) can answer a nearby question that is easier to count. Always compare the rewritten question with the original request, part by part.',
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da1-five', front: 'The five parts of a question data can answer', back: 'What is measured, the time, the comparison, the scope, and the decision it serves.', hint: 'Measure, time, compared with, which part, what for', tags: ['framing'], difficulty: 'easy' },
        { id: 'da1-measure', front: 'What is measured', back: 'The one number the answer is about, and how it is counted: dollars disbursed, number of payments, households reached.', tags: ['framing'], difficulty: 'easy' },
        { id: 'da1-compare', front: 'Why a question needs a comparison', back: '"Down" only means something against a baseline: last month, the same month last year, or the plan.', tags: ['framing'], difficulty: 'easy' },
        { id: 'da1-scope', front: 'Scope', back: 'Which part of the data the question covers: the whole portfolio, one country, one sector. Changing it quietly changes the answer.', tags: ['framing'], difficulty: 'medium' },
        { id: 'da1-fy', front: '"This year": which year?', back: 'The calendar year or the organization\'s fiscal year, which may start in another month. Ask before you add anything up.', tags: ['framing'], difficulty: 'medium' },
        { id: 'da1-decision', front: 'Why name the decision', back: 'It tells you which detail matters (for example, by country) and how precise the answer must be.', tags: ['framing'], difficulty: 'medium' },
        { id: 'da1-why', front: 'Can a table of payments tell you why disbursements fell?', back: 'No. It can show that something changed, when and where. "Why" needs other evidence.', tags: ['limits'], difficulty: 'medium' },
        { id: 'da1-ai', front: 'The first thing to check in an AI rewrite of your question', back: 'That it measures the same thing, for the same scope and time. AI tools can answer a nearby question that is easier to count.', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a Question tab in your spreadsheet',
      minutes: 15,
      body: `Open your *Meridian analysis* spreadsheet from Start here (or download \`disbursements.csv\` again below and open it).

1. **Add a tab** and name it **Question**. Every analysis in this course starts on this tab.
2. **Write the five parts**, one per row, with the part in column A and your answer in column B:

| A | B |
|---|---|
| Request | Are disbursements down? (Dana, before Thursday's review) |
| Measured | Amount disbursed (the \`amount_usd\` column), in US dollars |
| Time | June 2026 |
| Compared with | May 2026 |
| Scope | Whole portfolio, and each country |
| Decision | Which country teams to call about the July payment plan |
| Question | *your question from the Write step* |

3. **List the columns you need** under it: \`date\`, \`iso3\`, \`amount_usd\`. Next to each, write what you'll use it for (pick the months, split by country, add up).
4. **Write one thing the data can't tell you**, for example *why* the amount changed. You'll say it out loud in the review, before someone asks.
5. **Optional, with your own AI tool:** paste Dana's message into the AI tool you use at work and ask it to turn the message into a clear question. Then compare its question with yours, part by part, as you did in the Check the AI step. Did it keep the dollar amount? Every country? Did it claim a reason? Only paste made-up data like this into an AI tool unless your organization allows more.`,
      checklist: [
        'My spreadsheet has a Question tab',
        'It lists what is measured, the time, the comparison, the scope and the decision',
        'It has my full question in one sentence',
        'It lists the three columns I need and what each is for',
        'It names one thing the data can\'t tell me',
      ],
      downloads: SAMPLE_DOWNLOADS.slice(0, 1),
    },
  ],
};

export default askAQuestion;
