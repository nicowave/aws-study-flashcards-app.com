// Tutorial 6: let AI analyze it, then check its work. Four questions for any AI
// analysis (where is this number, which rows, does it claim a cause, what did it
// divide by), practised on a small table, then a full AI analysis of the sample data
// with three planted errors: a number that is in no cell, a missing filter (all
// three months counted for "June") and a cause claimed from a pattern. Then the
// corrected findings, and what may be pasted into an AI tool at all.
//
// No outside facts: every figure is computed from samples/*.csv (FACTS, pinned by
// course.test.js), and the AI analysis was written in advance for this lesson.
import { SALES_CSV, TICKETS_CSV, parseCsv, SAMPLE_DOWNLOADS } from '../data';

// ---------- the cleaned sales, as Tutorial 3 leaves them ----------
const seen = new Set();
const CLEAN = parseCsv(SALES_CSV).filter((r) => {
  const key = JSON.stringify(r);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}).map((r) => ({
  ...r,
  region: r.region === 'Nroth' ? 'North' : r.region || 'Unknown',
  order_date: r.order_date === '03/15/2026' ? '2026-03-15' : r.order_date,
}));

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const sum = (rows) => round(rows.reduce((s, r) => s + Number(r.revenue), 0), 2);
const revenue = (month) => sum(CLEAN.filter((r) => r.order_date.startsWith(month)));

const tickets = parseCsv(TICKETS_CSV);
const MONTHS = [['2026-04', 'Apr'], ['2026-05', 'May'], ['2026-06', 'Jun']];
const CATEGORIES = [...new Set(tickets.map((t) => t.category))].sort();
const count = (month, category) => tickets.filter((t) => t.opened.startsWith(month) && (!category || t.category === category)).length;
const byChannel = (c) => tickets.filter((t) => t.channel === c);
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const chat = byChannel('Chat');
const chatYes = chat.filter((t) => t.satisfied === 'Yes').length;
const chatNo = chat.filter((t) => t.satisfied === 'No').length;
const channelCounts = Object.fromEntries(['Chat', 'Email', 'Phone'].map((c) => [c, byChannel(c).length]));

// The made-up figure the AI invents (sales.csv has no customer column to count repeats with)
const INVENTED = 38;

// Every figure the lesson quotes (course.test.js pins them)
export const FACTS = {
  orders: CLEAN.length,
  total: sum(CLEAN),
  averageOrder: round(sum(CLEAN) / CLEAN.length, 2),
  may: revenue('2026-05'),
  june: revenue('2026-06'),
  change: round(((revenue('2026-06') - revenue('2026-05')) / revenue('2026-05')) * 100),
  tickets: tickets.length,
  deliveryJune: count('2026-06', 'Delivery'),
  deliveryAll: tickets.filter((t) => t.category === 'Delivery').length,
  ticketsJune: count('2026-06'),
  email: channelCounts.Email,
  chat: chat.length,
  chatYes,
  chatAnswered: chatYes + chatNo,
  chatMedian: median(chat.map((t) => Number(t.minutes_to_first_reply))),
  replyMedian: median(tickets.map((t) => Number(t.minutes_to_first_reply))),
  invented: INVENTED,
  salesColumns: Object.keys(parseCsv(SALES_CSV)[0]),
};
const F = FACTS;

// Tickets by month and category: the small table the checks are done on
const TICKET_TABLE = [
  `| Category | ${MONTHS.map(([, n]) => n).join(' | ')} | All three |`,
  `|---|${MONTHS.map(() => '--:').join('|')}|--:|`,
  ...CATEGORIES.map((c) => `| ${c} | ${MONTHS.map(([m]) => count(m, c)).join(' | ')} | **${tickets.filter((t) => t.category === c).length}** |`),
  `| **All** | ${MONTHS.map(([m]) => `**${count(m)}**`).join(' | ')} | **${F.tickets}** |`,
].join('\n');

const checkTheAi = {
  slug: 'check-the-ai',
  number: 6,
  title: 'Let AI analyze it, then check its work',
  situation: 'An AI tool can read a whole spreadsheet and write a tidy analysis in seconds. The text reads well whether the numbers are right or not. This tutorial is the habit that makes AI useful for data: let it draft, then check every number, every set of rows and every "because" before anyone acts on it.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['tracing a number to the data', 'checking which rows were used', 'pattern or cause', 'checking an AI analysis', 'what to share with an AI tool'],
  aws: [],
  overview: 'Four questions for any AI analysis, a full AI analysis of the sample data with three planted errors, the corrected findings, and what you may paste into an AI tool.',
  steps: [
    {
      id: 'four-questions',
      kind: 'read',
      title: 'Four questions for any AI analysis',
      minutes: 7,
      body: `An AI tool writes an analysis the way it writes everything: fluently. A wrong number reads as smoothly as a right one, so how it *sounds* tells you nothing. Ask four questions of every claim instead.

**1. Where is this number in the data?** Every figure should come from cells you can point to, or a formula you can repeat. If you can't find it, or the data has no column it could come from, treat it as made up until shown otherwise.

**2. Which rows did it use?** "Delivery tickets in June" needs two filters: the category **and** the month. Drop one and the number is still a real count, of the wrong rows. This is the hardest mistake to see, because the number does exist in the data.

**3. Does it say *why*?** Words like *because*, *caused*, *led to*, *drives* claim a cause. A spreadsheet shows what happened together, not why. Two things that rise together may both follow a third thing, or a different mix of customers. "Chat customers were more satisfied" is a pattern; "chat **makes** customers satisfied" is a claim the data can't support.

**4. What did it divide by?** Tutorial 4's question, still the most common slip: a percentage of all tickets, or of the ones that answered?

**A habit:** before you share an AI's analysis, put a mark next to each number: ✓ found it, ✗ wrong, ? can't check. Anything with a ? doesn't go to your manager until it has a ✓.`,
    },
    {
      id: 'which-question',
      kind: 'quiz',
      title: 'Which question catches it?',
      minutes: 5,
      questions: [
        {
          q: `An AI analysis of \`sales.csv\` says: *"${F.invented}% of orders came from repeat customers."* The file's columns are: ${F.salesColumns.map((c) => `\`${c}\``).join(', ')}. Which question catches the problem?`,
          options: ['Where is this number in the data?', 'Which rows did it use?', 'Does it say why?', 'What did it divide by?'],
          answer: 0,
          explain: 'To count repeat customers you need a column that says who the customer is, and this file has none. The number can\'t have come from the data, however precise it looks.',
        },
        {
          q: `It says: *"There were ${F.deliveryAll} Delivery tickets in June."* Which question catches the problem?`,
          options: ['Where is this number in the data?', 'Which rows did it use?', 'Does it say why?'],
          answer: 1,
          explain: `${F.deliveryAll} is a real count: Delivery tickets in **all three months**. The month filter was dropped. June alone had ${F.deliveryJune}.`,
        },
        {
          q: 'It says: *"Phone customers were the least satisfied because phone calls take longer."* What is wrong with it, at least?',
          options: [
            'Nothing, if phone replies really are slower',
            'It claims a cause: slow replies and low satisfaction can go together without one causing the other',
            'Phone has too few tickets to count',
          ],
          answer: 1,
          explain: 'Even if both halves are true, "because" joins them as cause and effect. Phone may get harder problems, or different customers. You could say "phone had the lowest satisfaction"; the reason needs more than this table.',
        },
      ],
    },
    {
      id: 'recount',
      kind: 'answer',
      title: 'Count it again: the right rows',
      minutes: 6,
      body: `Tickets by month and category, from \`tickets.csv\` (${F.tickets} tickets, April to June 2026):

${TICKET_TABLE}`,
      questions: [
        {
          q: 'How many **Delivery** tickets were opened in **June**?',
          answer: F.deliveryJune,
          hint: 'Find the Delivery row, then the Jun column.',
          explain: `${F.deliveryJune}. Two filters: category Delivery and month June.`,
        },
        {
          q: 'How many Delivery tickets in **all three months**?',
          answer: F.deliveryAll,
          hint: 'The Delivery row, last column.',
          explain: `${F.deliveryAll}. A count with the month filter dropped is still a real number, which is why the missing filter is so easy to believe.`,
        },
        {
          q: 'What share of **June\'s** tickets were about Delivery? A percentage, one decimal place.',
          answer: round((F.deliveryJune / F.ticketsJune) * 100),
          tolerance: 0.1,
          unit: '%',
          hint: 'June\'s Delivery tickets divided by all of June\'s tickets, times 100. Both numbers come from the Jun column.',
          explain: `${F.deliveryJune} ÷ ${F.ticketsJune} × 100 = ${round((F.deliveryJune / F.ticketsJune) * 100)}%. The filter applies to the denominator too: all of **June\'s** tickets, not all ${F.tickets}.`,
        },
      ],
    },
    {
      id: 'check-the-analysis',
      kind: 'spot',
      title: 'Check the AI: a full analysis',
      minutes: 10,
      task: `A colleague gave an AI tool both sample files and asked: *"Analyze Sample Co.'s sales (January to June) and support tickets (April to June). What should the manager know?"* Here is its analysis. **Three lines are wrong.** Mark them and choose why. To check it you have the ticket table in the step before, the figures from Tutorials 4 and 5, and these counts:\n\n| Figure | Value |\n|---|--:|\n| Orders in the **cleaned** sales file (Tutorial 3: the duplicate removed) | ${F.orders} |\n| Their revenue, all six months | ${money(F.total)} |\n| Tickets by channel | Chat ${F.chat}, Email ${F.email}, Phone ${F.tickets - F.chat - F.email} |`,
      reasons: ['A number that is not in the data', 'Used the wrong rows (a missing filter)', 'Claims a cause the data can\'t show'],
      lines: [
        { text: `Sample Co. took ${F.orders} orders from January to June, worth ${money(F.total)} in all.` },
        { text: `The average order was worth ${money(F.averageOrder)}.` },
        { text: `June revenue was ${money(F.june)}, up ${F.change}% on May.` },
        { text: `${F.invented}% of orders came from repeat customers, so loyalty is strong.`, wrong: true, reason: 0, explain: `\`sales.csv\` has no column that says who the customer is, so nothing in it can count repeat customers. The ${F.invented}% was made up.` },
        { text: `Support handled ${F.tickets} tickets; Email had the most, ${F.email}.` },
        { text: `Delivery was June's biggest problem: ${F.deliveryAll} tickets that month.`, wrong: true, reason: 1, explain: `${F.deliveryAll} is Delivery for all three months. June had ${F.deliveryJune}, tied with Account.` },
        { text: `Half of all tickets got a first reply within ${F.replyMedian} minutes.` },
        { text: `Every chat customer who answered was satisfied (${F.chatYes} of ${F.chatAnswered}) because chat replies are fast, so moving every customer to chat would make them all happy.`, wrong: true, reason: 2, explain: `The ${F.chatYes} of ${F.chatAnswered} is right, and chat's median reply is ${F.chatMedian} minutes. But the data only shows them together. Chat may get different kinds of tickets, or different customers choose it. "Would make them all happy" is a promise no table can make.` },
      ],
      success: 'All three sounded confident, and two of them used real numbers. That is the trap: the made-up figure, the dropped filter and the "because" read exactly like the true lines around them. The four questions catch them; reading for tone doesn\'t.',
    },
    {
      id: 'corrected-findings',
      kind: 'rewrite',
      title: 'Write the corrected findings',
      minutes: 6,
      target: 'en',
      source: '**Support lead:** The AI says Delivery was our big problem in June and chat makes customers happy. Can you confirm before I take it to the team?',
      task: `Reply in two or three sentences with what the data really shows: how many Delivery tickets June had (and that the AI's ${F.deliveryAll} was all three months), and what you can and can't say about chat. Leave out the AI's ${F.invented}% figure.`,
      minWords: 20,
      mustUse: [
        { any: ['delivery'], label: 'the Delivery tickets' },
        { any: [`${F.deliveryJune}`, 'five'], label: `June's real count (${F.deliveryJune})` },
        { any: [`${F.deliveryAll}`, 'three months', 'all months', 'april to june', 'whole quarter', 'all quarter'], label: `where the AI's ${F.deliveryAll} came from (all three months)` },
        { any: ['chat'], label: 'what about chat' },
        { any: ['not prove*', "doesn't prove*", "don't prove*", 'no proof', 'not proof', 'not cause*', 'not the cause', 'not necessarily', "can't say*", 'cannot say*', "can't tell", 'cannot tell', 'not why', 'together', 'link*', 'associat*', 'pattern', 'correlat*', 'coincid*'], label: 'that a pattern is not proof of a cause' },
      ],
      avoid: [
        { any: [`${F.invented}%`, `${F.invented} %`, `${F.invented} percent`, 'repeat customer*'], why: 'Leave the repeat-customer figure out entirely, even to correct it: it was made up (sales.csv has no customer column).' },
        { any: ['chat makes', 'make them all happy', 'make every customer happy'], why: 'The data shows chat and satisfaction together, not that chat causes it.' },
      ],
      model: `Not quite. June had ${F.deliveryJune} Delivery tickets, tied with Account; the AI's ${F.deliveryAll} is Delivery for all three months. Every chat customer who answered was satisfied (${F.chatYes} of ${F.chatAnswered}), but that is a pattern, not proof that chat causes it: chat may simply get different tickets.`,
    },
    {
      id: 'what-to-share',
      kind: 'quiz',
      title: 'What goes into an AI tool, and what comes back out',
      minutes: 4,
      questions: [
        {
          q: 'Which of these is fine to paste into an AI tool for practice, whatever tool you use?',
          options: [
            'This course\'s made-up `sales.csv`',
            'Last month\'s real customer list, with names and emails',
            'Staff salaries, to "spot anything odd"',
          ],
          answer: 0,
          explain: 'Made-up practice data harms nobody. Real customer or staff data may only go where your organization\'s rules allow, often an approved company tool, or nowhere. Ask before you paste, not after.',
        },
        {
          q: 'The AI gives you a figure you can\'t find in the data. What should you do first?',
          options: [
            'Use it if it sounds about right',
            'Ask it which rows and which formula it used, then recompute it yourself',
            'Ask it whether it is sure',
          ],
          answer: 1,
          explain: 'A figure you can recompute is a figure you can defend. Asking "are you sure?" may just get you more confident text. The check is your own formula on the rows it names.',
        },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'da6-four', front: 'The four questions for an AI analysis', back: 'Where is this number in the data? Which rows did it use? Does it say why? What did it divide by?', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-madeup', front: 'A made-up number', back: 'A figure no cell or formula produces, often for something the data has no column for. Precise is not the same as real.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'da6-filter', front: 'A missing filter', back: 'A real count of the wrong rows ("June" counted over three months). Check every condition in the question.', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-cause', front: 'Pattern or cause', back: 'Data shows what happened together. "Because", "caused", "drives" claim why, and need more than a table.', tags: ['check the AI'], difficulty: 'medium' },
        { id: 'da6-marks', front: 'Marking an AI analysis', back: '✓ found it, ✗ wrong, ? can\'t check. Nothing with a ? goes to your manager.', tags: ['check the AI'], difficulty: 'easy' },
        { id: 'da6-share', front: 'What to paste into an AI tool', back: 'Made-up or public data freely; real customer or staff data only where your organization allows it.', tags: ['check the AI'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: check your own AI\'s analysis',
      minutes: 25,
      body: `This step uses the AI tool you already have (any chatbot or the AI in your spreadsheet), with **the course's made-up files only**. If your workplace has rules about AI tools, follow them; if you have no AI tool, ask a colleague to share an answer, or skip to step 3 with the analysis from the Check the AI step.

**1. Ask for an analysis.** Give it \`sales.csv\` and \`tickets.csv\` (upload or paste them) with this prompt:

\`\`\`text
These are a small company's sales (January to June 2026) and support tickets (April to June 2026).
Write a short analysis for a manager: revenue by month, the change from May to June,
the biggest ticket category in June, and satisfaction by channel.
For every number, say which rows and which calculation you used.
\`\`\`

**2. Copy its answer** into a new tab of *Sample Co. analysis* named **ai check**, one claim per row in column A.

**3. Check each claim** against your **summary** tab from Tutorials 4 and 5, or with a new COUNTIFS or SUMIFS. In column B write ✓, ✗ or ?, and in column C the formula or cell that proves it. Expect these: May ${money(F.may)}, June ${money(F.june)} (+${F.change}%), ${F.deliveryJune} Delivery tickets in June.

**4. Ask the four questions** of every sentence with *because*, *so*, *drives* or *led to*, and every figure with no column to come from.

**5. Write a "How I checked it" line** at the top of the tab: how many claims you checked, how many were wrong and what you would tell your manager. You'll use it in Tutorial 7's one-page brief.`,
      downloads: SAMPLE_DOWNLOADS,
      checklist: [
        'I used only the course\'s made-up files with an AI tool',
        'My ai check tab lists every claim on its own row',
        'Each claim has ✓, ✗ or ? and the formula or cell that proves it',
        'I checked every "because" and every figure with no column behind it',
        'The tab starts with a "How I checked it" line',
      ],
    },
  ],
};

export default checkTheAi;
