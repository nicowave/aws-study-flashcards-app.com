// Tutorial 1 (free): ask a question data can answer. A vague request ("are sales
// down?") becomes a question with a measure, a time and a comparison, a scope and a
// decision; then a check of an AI rewrite that quietly changed what is measured.
//
// No outside facts: everything here is about the sample data (made up, see ../data.js)
// and the way the course frames a question. The AI answer in the spot step was written
// for this lesson; no live model is involved.
import { SALES_CSV, parseCsv, previewTable, SAMPLE_DOWNLOADS } from '../data';

const SALES = parseCsv(SALES_CSV);
// Months the file covers (a date written another way still counts: 03/15/2026 is March)
export const monthsCovered = new Set(SALES.map((r) => (/^\d{4}-(\d{2})/.exec(r.order_date)?.[1] ?? r.order_date.slice(0, 2)))).size;

const MESSAGE = `**Dana (your manager), 9:14 AM:** Quick one: are sales down? Finance says the money coming in looks low lately. Can you pull the numbers before Thursday's meeting? We have to decide how much stock to order for July.`;

const askAQuestion = {
  slug: 'ask-a-question',
  number: 1,
  title: 'Ask a question data can answer',
  situation: 'Your manager sends a one-line message: "are sales down?" You could open the spreadsheet and start making charts. Or you could spend five minutes turning that line into a question with one clear answer, so the numbers you bring on Thursday are the ones the meeting needs.',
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

"Are sales down?" sounds like a question, but it has no single answer. Down compared with what? Sales counted how: orders, items or dollars? For the whole company, or one store? Two people could pull "the numbers" and both be right, with opposite answers.

A question data can answer has **five parts**:

| Part | Ask yourself | For Dana's message |
|---|---|---|
| **What is measured** | Which number? Count it how? | Revenue: Finance talked about *the money coming in* |
| **Time** | Which days, weeks or months? | The latest month in the file |
| **Comparison** | Compared with what? | The month before it |
| **Scope** | All of it, or a part? | The whole company, and each region (North, South, Online) |
| **Decision** | What will someone do with the answer? | How much stock to order for July |

Put together:

> *Was Sample Co.'s total revenue in June 2026 lower than in May 2026, for the whole company and for each region? (To decide the July stock order.)*

That question has one answer, anyone can check it, and you know you're done when you have it.

**Why bother?** A common analysis mistake isn't a wrong formula. It's a right answer to a different question. Five minutes here saves the meeting where someone says *"that's not what I asked."*

**And when the request really is unclear?** Ask. "Do you mean revenue or number of orders?" is a good question to send your manager, not a weak one.`,
    },
    {
      id: 'parts-check',
      kind: 'quiz',
      title: 'Check: the parts of a question',
      minutes: 5,
      questions: [
        {
          q: 'Which of these can be answered with numbers from the data, with no follow-up questions?',
          options: ['Are we doing well?', 'Is the North store busy?', 'How many support tickets did we open in May 2026, compared with April 2026?', 'Do customers like us?'],
          answer: 2,
          explain: 'It names what is counted (tickets opened), the time (May 2026) and the comparison (April 2026). The others need you to guess what "well", "busy" or "like" means.',
        },
        {
          q: '"Are sales down?" Which part is missing?',
          options: ['Only the decision', 'Only the scope', 'Almost all of them: what is measured, the time, the comparison and the scope', 'Nothing: it is a clear question'],
          answer: 2,
          explain: 'It names a topic (sales) and a direction (down), not a number, a period, a baseline or a part of the business. That\'s normal for a request. Your job is to fill in the parts.',
        },
        {
          q: 'Finance says "the money coming in looks low". Which measure fits?',
          options: ['The number of orders', 'Revenue: the money the orders brought in', 'The number of products sold', 'The number of customers'],
          answer: 1,
          explain: 'Money coming in is revenue. The number of orders can go up while revenue goes down, for example when big orders turn into many small ones.',
        },
        {
          q: 'Why name the decision ("how much stock to order for July")?',
          options: ['It makes the question longer', 'It tells you how precise the answer needs to be and which breakdown helps, such as by region', 'Managers like it', 'The data needs it'],
          answer: 1,
          explain: 'A stock decision needs to know where sales changed, not only whether. The decision tells you what detail is worth the time.',
        },
        {
          q: 'Which question can `sales.csv` NOT answer on its own?',
          options: ['Which region brought in the most revenue in March?', 'How many units of ink were sold in June?', 'Why did customers buy less in June?', 'Was February\'s revenue higher than January\'s?'],
          answer: 2,
          explain: 'The file records what was sold, where and when. It holds no reasons. "Why" needs other evidence: asking customers, the store teams, or other data. A table of orders can show *that* something changed, not *why*.',
        },
      ],
    },
    {
      id: 'read-the-file',
      kind: 'answer',
      title: 'Find what the file can tell you',
      minutes: 5,
      body: `Before you promise an answer, check the data can give it. Here are the first rows of \`sales.csv\` again. Every order has a date, a region and its revenue. (Download the whole file from Start here if you want to look further.)

${previewTable(SALES_CSV, 6)}`,
      questions: [
        {
          q: 'Which column holds what Finance is worried about, the money each order brought in?',
          answer: 'revenue',
          accept: ['the revenue column', 'revenue column'],
          hint: 'It\'s units × unit price.',
          explain: '`revenue` is units × unit price for each order. Adding it up gives the money coming in.',
        },
        {
          q: 'Which column do you use to split the answer by store or website?',
          answer: 'region',
          accept: ['the region column', 'region column'],
          hint: 'Its values are North, South and Online.',
          explain: '`region` says where each order was sold: North, South or Online.',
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
      task: 'Rewrite Dana\'s request as **one clear question** the data can answer. Say **what is measured**, the **time**, **what it is compared with** and the **scope** (the whole company, a region, or each region). You can add the decision in brackets at the end.',
      minWords: 12,
      mustUse: [
        { any: ['revenue', 'sales', 'money', 'income', 'dollar*'], label: 'what is measured (revenue)' },
        // No "may": it is also an everyday word ("we may need…")
        { any: ['january', 'february', 'march', 'april', 'june', 'jun', 'month*', 'week*', 'quarter*', 'q2', 'year*', '2026'], label: 'a time period' },
        // A baseline, not just a direction: "down" alone says nothing about compared with what
        { any: ['compar*', 'than', 'versus', 'vs', 'previous', 'prior', 'against', 'below', 'above', 'under', 'less', 'more', 'change* from', 'since'], label: 'what it is compared with (than…, compared with…)' },
        { any: ['total', 'all', 'whole', 'overall', 'company', 'each', 'every', 'region*', 'north', 'south', 'online', 'store*'], label: 'the scope (whole company, a region, or each region)' },
      ],
      avoid: [
        { any: ['number of orders', 'how many orders', 'order count', 'count of orders', 'orders placed', 'number of sales', 'how many sales'], why: 'Finance asked about the money coming in. Counting orders measures something else: many small orders can bring in less than a few big ones.' },
        { any: ['why'], why: 'The file shows *whether* revenue changed, not *why*. Ask "why" after you have the answer, and look for other evidence.' },
      ],
      model: 'Was Sample Co.\'s total revenue in June 2026 lower than in May 2026, for the whole company and for each region (North, South, Online)? (To decide how much stock to order for July.)',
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
        { text: 'Dana wants to know whether sales are falling, before the July stock order.' },
        { text: '**Clear question:** did the number of orders in June 2026 fall compared with May 2026?', wrong: true, reason: 0, explain: 'Finance is worried about *the money coming in*, so the measure is revenue. Counting orders answers a different question: ten small orders of pens bring in less than one desk.' },
        { text: 'Columns you need: `order_date`, `region` and `revenue`.' },
        { text: 'Leave out the Online orders: they are a different kind of sale.', wrong: true, reason: 1, explain: 'Dana asked about sales, not store sales. Dropping a whole region changes the question, and nobody asked for it. Show Online as its own line instead.' },
        { text: 'Compare the latest month in the file with the month before it, for the total and for each region.' },
        { text: 'The file already shows that sales fell because summer is a quiet season.', wrong: true, reason: 2, explain: 'The file has orders, dates and regions, not reasons, and only six months of them, so it can\'t show a seasonal pattern. It can show *whether* revenue fell, never *why*.' },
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
        { id: 'da1-measure', front: 'What is measured', back: 'The one number the answer is about, and how it is counted: revenue in dollars, number of orders, units sold.', tags: ['framing'], difficulty: 'easy' },
        { id: 'da1-compare', front: 'Why a question needs a comparison', back: '"Down" only means something against a baseline: last month, the same month last year, or a target.', tags: ['framing'], difficulty: 'easy' },
        { id: 'da1-scope', front: 'Scope', back: 'Which part of the data the question covers: the whole company, one region, one product. Changing it quietly changes the answer.', tags: ['framing'], difficulty: 'medium' },
        { id: 'da1-decision', front: 'Why name the decision', back: 'It tells you which detail matters (for example, by region) and how precise the answer must be.', tags: ['framing'], difficulty: 'medium' },
        { id: 'da1-why', front: 'Can a table of orders tell you why sales fell?', back: 'No. It can show that something changed, when and where. "Why" needs other evidence.', tags: ['limits'], difficulty: 'medium' },
        { id: 'da1-ai', front: 'The first thing to check in an AI rewrite of your question', back: 'That it measures the same thing, for the same scope and time. AI tools can answer a nearby question that is easier to count.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'da1-ask', front: 'The request is unclear. What do you do?', back: 'Ask a short question back ("revenue or number of orders?") before you start.', tags: ['framing'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: a Question tab in your spreadsheet',
      minutes: 15,
      body: `Open your *Sample Co. analysis* spreadsheet from Start here (or download \`sales.csv\` again below and open it).

1. **Add a tab** and name it **Question**. Every analysis in this course starts on this tab.
2. **Write the five parts**, one per row, with the part in column A and your answer in column B:

| A | B |
|---|---|
| Request | Are sales down? (Dana, before Thursday) |
| Measured | Revenue (the \`revenue\` column), in dollars |
| Time | June 2026 |
| Compared with | May 2026 |
| Scope | Whole company, and each region |
| Decision | How much stock to order for July |
| Question | *your question from the Write step* |

3. **List the columns you need** under it: \`order_date\`, \`region\`, \`revenue\`. Next to each, write what you'll use it for (pick the months, split by region, add up).
4. **Write one thing the data can't tell you**, for example *why* revenue changed. You'll say it out loud in the meeting, before someone asks.
5. **Optional, with your own AI tool:** paste Dana's message into the AI tool you use at work and ask it to turn the message into a clear question. Then compare its question with yours, part by part, as you did in the Check the AI step. Did it keep revenue? The whole company? Did it claim a reason? Only paste made-up data like this into an AI tool unless your company allows more.`,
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
