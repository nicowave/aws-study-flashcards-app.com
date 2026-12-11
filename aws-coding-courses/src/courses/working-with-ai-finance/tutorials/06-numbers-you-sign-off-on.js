// Tutorial 6 of Working with AI: Finance Edition: AI with numbers you sign off on. The edition's
// own sector tutorial (no core counterpart), right before the core's show-it piece
// (06-make-the-case.js, renumbered to 7). The writing finance staff do most around numbers:
// variance commentary, reconciliations and month-end close notes drafted with AI, where every
// number must tie out to its source (totals, periods, signs, units, currencies and exchange-rate
// dates, the base of a percentage); a cause for a variance comes from the account's owner, never
// from the AI; the source extract and the check are kept together so a reviewer can follow them
// (an audit trail, in plain words); and client-facing writing, where AI may draft a plain
// explanation but anything that is or sounds like advice, a recommendation or a promise about
// returns goes through the people and wording the employer's compliance team approved.
// Practice: a quiz, check an AI-drafted variance commentary (a sign flipped, two periods mixed, a
// percentage on the wrong base, an invented cause), an answer step that ties out a made-up ledger
// extract (a credit note added as a cost, the variance, a percentage change on the right base),
// a client email rewritten so it explains without advising or promising and hands the question
// to the right person, a work ticket ("close is tonight: paste the whole ledger into the AI and
// let it write the commentary"), and flashcards. Build it: in the employer-approved tool, draft
// commentary from a made-up expense summary (a download), then tick every figure against it on a
// tie-out sheet (a second download).
//
// Outside facts: none. Firecrawl and the hosts the core cites could not be reached from the
// session that wrote this tutorial (2026-12-11), so the text states nothing that needs a source:
// the finance situations are made up and labelled, the habits need no citation, and who may give
// advice, and in what words, is always said as "your employer's policy and your compliance
// team", never as a rule of any real regulator, law or accounting standard. Nothing here is
// legal, compliance, tax, accounting or investment advice. If you add a fact from an outside
// page, read it on the day and cite it in the step's sources.
//
// Every firm, person and figure in the examples is made up and labelled so (the exchange rate on
// the Build it sheet too). The AI answers were written in advance for this lesson; no live AI
// runs on the site. Every figure the text quotes is computed below (FACTS).

const MADE_UP = '*The firms, people and figures in this example are made up for practice.*';

const round1 = (n) => Math.round(n * 10) / 10;
const num = (n) => n.toLocaleString('en-US');
const usd = (n) => (n < 0 ? `−$${num(-n)}` : `$${num(n)}`);
const pctChange = (from, to) => round1(((to - from) / from) * 100);
const sum = (xs) => xs.reduce((n, x) => n + x, 0);

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// ---------- the check-the-AI step: Tallowmere Outdoor Supply's October management pack ----------
const PACK_ORG = 'Tallowmere Outdoor Supply';
const ANALYST = 'Renata';
// October 2026, whole US dollars: [October actual, October budget, September actual]
const PACK = {
  revenue: [1240000, 1180000, 1105000],
  payroll: [312000, 305000, 289000],
  freight: [96000, 80000, 83000],
  marketing: [41000, 50000, 47000],
  repairs: [18500, 12000, 11200],
};
const COSTS = ['payroll', 'freight', 'marketing', 'repairs'];
const packTotal = (col) => sum(COSTS.map((k) => PACK[k][col]));
const over = (k) => PACK[k][0] - PACK[k][1];

// ---------- the answer step: Brask Ollery Accounting's month-end for Hobwick Bakehouse ----------
const FIRM = 'Brask Ollery Accounting';
const CLIENT = 'Hobwick Bakehouse';
// Packaging supplies, October 2026, from the client's ledger (a credit note is negative)
const EXTRACT = [
  ['Oct 3', 'Invoice 4471', 3850],
  ['Oct 10', 'Invoice 4502', 2940],
  ['Oct 17', 'Credit note CN-118 (damaged boxes sent back)', -1200],
  ['Oct 24', 'Invoice 4538', 4110],
  ['Oct 31', 'Invoice 4561', 3300],
];
const EXTRACT_BUDGET = 12500;
const EXTRACT_SEPTEMBER = 10400;
const extractTotal = sum(EXTRACT.map((r) => r[2]));
// The AI's summary added the credit note as a cost
const aiExtractTotal = sum(EXTRACT.map((r) => Math.abs(r[2])));

// ---------- the client email: Tarnhollow Credit Union ----------
const CU_ORG = 'Tarnhollow Credit Union';
const MEMBER = 'Dariusz';
const ADVISOR = 'Fenna Corrigan';
const CERT_MONTHS = 18;

// ---------- the work ticket: Varrowby Packaging's month-end close ----------
const TICKET_ORG = 'Varrowby Packaging';
const CONTROLLER = 'Ngozi';
const LOGISTICS = 'Halvard';
const TICKET = { shippingActual: 58400, shippingBudget: 51000, ledgerRows: 14260 };

// ---------- the Build it sheet: Tollquist Print Co., November 2026 ----------
const PRINT_ORG = 'Tollquist Print Co.';
// [line, November actual, November budget, October actual, owner's note]
const PRINT = [
  ['Paper and ink', 28600, 26000, 24900, 'Confirmed by the production manager: two large catalogue orders.'],
  ['Equipment leases', 9800, 9800, 9800, 'No change.'],
  ['Software subscriptions', 4350, 3900, 3900, 'Includes $435 for one supplier billed in euros: EUR 400 at a made-up rate of 1.0875, the rate on the invoice date (Nov 12).'],
  ['Courier and delivery', 3150, 3600, 3700, 'No explanation yet: ask the dispatch lead.'],
  ['Supplier rebate (a credit: money back)', -1200, 0, 0, 'The paper supplier\'s yearly volume rebate, confirmed by purchasing.'],
];
const printTotal = (col) => sum(PRINT.map((r) => r[col]));

// The worked example in the tie-out read step and the quiz (made up)
const EXAMPLE = { from: 40000, to: 50000, inThousands: 84 };

// Every figure the lesson quotes
export const FACTS = {
  example: {
    ...EXAMPLE,
    change: pctChange(EXAMPLE.from, EXAMPLE.to), // 25
    wrongBase: round1(((EXAMPLE.to - EXAMPLE.from) / EXAMPLE.to) * 100), // 20
    inDollars: EXAMPLE.inThousands * 1000,
  },
  pack: {
    revenue: PACK.revenue[0],
    revenueBudget: PACK.revenue[1],
    revenueOver: over('revenue'),
    payroll: PACK.payroll[0],
    payrollSeptember: PACK.payroll[2],
    payrollChange: pctChange(PACK.payroll[2], PACK.payroll[0]),
    freight: PACK.freight[0],
    freightBudget: PACK.freight[1],
    freightOver: over('freight'),
    freightOverPct: round1((over('freight') / PACK.freight[1]) * 100),
    freightWrongBasePct: round1((over('freight') / PACK.freight[0]) * 100),
    marketing: PACK.marketing[0],
    marketingBudget: PACK.marketing[1],
    marketingUnder: PACK.marketing[1] - PACK.marketing[0],
    repairs: PACK.repairs[0],
    repairsBudget: PACK.repairs[1],
    repairsOver: over('repairs'),
    costs: packTotal(0),
    costsBudget: packTotal(1),
    costsOver: packTotal(0) - packTotal(1),
  },
  extract: {
    lines: EXTRACT.length,
    creditNote: -EXTRACT.find((r) => r[2] < 0)[2],
    total: extractTotal,
    aiTotal: aiExtractTotal,
    aiOverstated: aiExtractTotal - extractTotal,
    budget: EXTRACT_BUDGET,
    overBudget: extractTotal - EXTRACT_BUDGET,
    september: EXTRACT_SEPTEMBER,
    rise: extractTotal - EXTRACT_SEPTEMBER,
    change: pctChange(EXTRACT_SEPTEMBER, extractTotal),
    wrongBaseChange: round1(((extractTotal - EXTRACT_SEPTEMBER) / extractTotal) * 100),
  },
  client: { months: CERT_MONTHS },
  ticket: { ...TICKET, shippingOver: TICKET.shippingActual - TICKET.shippingBudget },
  print: {
    lines: PRINT.length,
    actual: printTotal(1),
    budget: printTotal(2),
    october: printTotal(3),
    overBudget: printTotal(1) - printTotal(2),
    change: pctChange(printTotal(3), printTotal(1)),
    rebate: -PRINT[4][1],
    eurAmount: 400,
    eurRate: 1.0875,
    eurInDollars: Math.round(400 * 1.0875),
  },
};
const X = FACTS.example;
const K = FACTS.pack;
const E = FACTS.extract;
const T = FACTS.ticket;
const F = FACTS.print;

const PACK_TABLE = mdTable(
  ['Line', 'October 2026 actual', 'October 2026 budget', 'September 2026 actual', 'Owner\'s note'],
  [
    ['Revenue', usd(PACK.revenue[0]), usd(PACK.revenue[1]), usd(PACK.revenue[2]), ''],
    ['Payroll', usd(PACK.payroll[0]), usd(PACK.payroll[1]), usd(PACK.payroll[2]), ''],
    ['Freight', usd(PACK.freight[0]), usd(PACK.freight[1]), usd(PACK.freight[2]), 'Second warehouse route started October 6 (confirmed by the logistics manager)'],
    ['Marketing', usd(PACK.marketing[0]), usd(PACK.marketing[1]), usd(PACK.marketing[2]), ''],
    ['Repairs and maintenance', usd(PACK.repairs[0]), usd(PACK.repairs[1]), usd(PACK.repairs[2]), 'No explanation yet: the facilities manager is checking'],
    ['**Total operating expenses**', usd(K.costs), usd(K.costsBudget), usd(packTotal(2)), ''],
  ],
);

const EXTRACT_TABLE = mdTable(['Date', 'Document', 'Amount'], EXTRACT.map(([d, doc, amt]) => [d, doc, usd(amt)]));

// The AI-drafted variance commentary, written in advance for this lesson
const COMMENTARY_DRAFT = [
  { text: `Revenue was ${usd(K.revenue)} in October, ${usd(K.revenueOver)} above budget.` },
  { text: `Payroll was ${K.payrollChange}% higher than in October last year.`, wrong: true, reason: 1, explain: `The pack has no figures for last year. ${K.payrollChange}% is the rise on September: (${num(K.payroll)} − ${num(K.payrollSeptember)}) ÷ ${num(K.payrollSeptember)} × 100. Month on month and year on year answer different questions, and a reader would take this as a yearly trend.` },
  { text: `Freight ran ${K.freightWrongBasePct}% over budget, as the second warehouse route started on October 6.`, wrong: true, reason: 2, explain: `Freight was ${usd(K.freightOver)} over a budget of ${usd(K.freightBudget)}, so it ran ${K.freightOverPct}% over: ${num(K.freightOver)} ÷ ${num(K.freightBudget)} × 100. The draft divided by the actual, ${usd(K.freight)}, instead of the budget. The cause is fine: the logistics manager confirmed it.` },
  { text: `Marketing ran ${usd(K.marketingUnder)} over budget.`, wrong: true, reason: 0, explain: `Marketing spent ${usd(K.marketing)} against a budget of ${usd(K.marketingBudget)}: ${usd(K.marketingUnder)} under budget, not over. The size is right and the direction is flipped, the easiest slip to miss and the one a reader notices first.` },
  { text: `Repairs and maintenance were ${usd(K.repairsOver)} over budget after storm damage at two stores.`, wrong: true, reason: 3, explain: `The figure is right, but nothing in the pack mentions a storm. The owner's note says the facilities manager is still checking. The tool wrote a cause that sounds likely. Until the owner confirms one, the line says the cause is being checked.` },
  { text: `In total, operating expenses were ${usd(K.costs)}, ${usd(K.costsOver)} over budget.` },
];

// The AI-drafted reply to a member, written in advance for this lesson
const EMAIL_DRAFT = `Hi ${MEMBER}, great question! You should definitely move your savings into our ${CERT_MONTHS}-month certificate. Rates are expected to fall soon, so locking in now guarantees you the best return. You will earn far more than in savings, with no risk at all.`;

const EXPENSE_SHEET = `EXPENSE SUMMARY: ${PRINT_ORG.toUpperCase()}, NOVEMBER 2026
(Made up for practice. Working with AI: Finance Edition, Tutorial 6.
Every firm, person, figure and exchange rate here is invented.)

For: the monthly management pack, operating expenses section
Figures: whole US dollars. A minus sign is a credit (money back).
Variance: actual minus budget. For a cost, a plus means over budget.

Line                          Nov actual   Nov budget   Oct actual
Paper and ink                     ${num(PRINT[0][1])}       ${num(PRINT[0][2])}       ${num(PRINT[0][3])}
Equipment leases                   ${num(PRINT[1][1])}        ${num(PRINT[1][2])}        ${num(PRINT[1][3])}
Software subscriptions             ${num(PRINT[2][1])}        ${num(PRINT[2][2])}        ${num(PRINT[2][3])}
Courier and delivery               ${num(PRINT[3][1])}        ${num(PRINT[3][2])}        ${num(PRINT[3][3])}
Supplier rebate (a credit)        ${num(PRINT[4][1])}            ${num(PRINT[4][2])}            ${num(PRINT[4][3])}
TOTAL                             ${num(F.actual)}       ${num(F.budget)}       ${num(F.october)}

Account owners' notes
${PRINT.map(([line, , , , note]) => `- ${line}: ${note}`).join('\n')}

Section to write: about 120 words of commentary on November against
budget, for managers who did not see the figures being made.
`;

const TIE_OUT = `TIE-OUT CHECK FOR AI-DRAFTED COMMENTARY
(Working with AI: Finance Edition, Tutorial 6)

Go through the draft one figure at a time. Every number must match
the source: the same figure, the same period, the same sign, the same
unit. If you can't find it in the source, it comes out, or you find
the right figure.

Source used (report name, date, who ran it): ______________________

| Figure in the draft | Where in the source | Period, sign, unit OK? | OK / Fix / Cut |
|---------------------|---------------------|------------------------|----------------|
|                     |                     |                        |                |
|                     |                     |                        |                |
|                     |                     |                        |                |
|                     |                     |                        |                |
|                     |                     |                        |                |

Before it goes
[ ] Totals: the lines add up to the total, and the total matches the source.
[ ] Periods: this month against budget, or against last month, or against
    last year, as the draft says. Nothing borrowed from another column.
[ ] Signs: over or under budget, up or down, credits as credits.
[ ] Units and currencies: dollars or thousands; any foreign currency
    converted at the rate and date the source shows.
[ ] Percentages: divided by the right base (the budget, or the earlier
    period).
[ ] Causes: only ones the account's owner confirmed. Otherwise "being
    checked", with who is checking.
[ ] Nothing in the prompt beyond what the task needed, in the approved tool.
[ ] This sheet and the source are saved together, so a reviewer can follow
    how each figure was checked.

AI drafts the words. The source supplies the numbers. A person signs off.
`;

const numbersYouSignOffOn = {
  slug: 'numbers-you-sign-off-on',
  number: 6,
  title: 'AI with numbers you sign off on',
  situation: 'Close is in two days. The management pack needs its commentary, two reconciliations need notes, and a client has emailed a question about their savings. Your AI tool can draft all of it in minutes. Every number in it still has to tie out, and your name is on it.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['variance commentary that ties out', 'reconciliation and close notes', 'periods, signs, units and the base of a percentage', 'causes from the account owner', 'keeping your check where a reviewer can follow it', 'client emails that explain without advising'],
  aws: [],
  overview: 'Use AI for the writing that sits next to numbers, variance commentary, reconciliation and month-end close notes, and client emails, while every figure ties out to its source, every cause comes from the person who owns the account, your check is kept where a reviewer can follow it, and anything that sounds like advice goes through the people and wording your compliance team approved.',
  steps: [
    {
      id: 'commentary-and-close',
      kind: 'read',
      title: 'Commentary and close notes: AI drafts the words, the source supplies the numbers',
      minutes: 6,
      body: `Much of finance work is numbers with words next to them. A few terms first:
- **Budget:** the figures the team planned for a period.
- **Variance:** the difference between two figures, most often the actual and the budget, or this month and an earlier one. A cost $5,000 above budget has a variance of $5,000 over.
- **Variance commentary:** the short text in a monthly report (a **management pack**) that says what moved and why.
- **Month-end close:** the days when the accounting team finishes the month's books, so the figures can be reported.
- **Reconciliation:** comparing two records of the same money, such as the bank statement and the **ledger** (the record of every transaction), and explaining every difference. A **close note** says what was checked and what is still open.
- **FP&A** (financial planning and analysis): the team that builds budgets and forecasts, and explains results against them.

**What the AI tool is good at here:**
- turning your notes and a summary table into clear sentences;
- keeping the same order and style every month;
- shortening commentary to fit the pack;
- drafting a reconciliation note from the differences you already found.

**What it must never supply:** the numbers and the reasons. Asked to write commentary, a tool writes what commentary usually says, in a confident voice. It may copy a figure from the wrong column, round it, flip "over" to "under", or explain a variance with a cause that sounds likely. It doesn't know your business, and it can't see what happened in your accounts.

**So the order of work matters:**
1. Run the report the commentary is about, and keep a copy: this is the **source**.
2. Give the tool only what the task needs, in the approved tool: usually the summary lines, not the whole ledger, and no client, customer or employee names.
3. Let it draft the words.
4. **Tie out** every figure: check it against the source, one by one.
5. Fill in the causes from the people who know them.
6. A person reviews and signs off before it goes anywhere.

The rest of this tutorial takes steps 4 to 6 in turn, then client emails.

${MADE_UP}`,
    },
    {
      id: 'tie-out',
      kind: 'read',
      title: 'Tie every number out to the source',
      minutes: 6,
      body: `**Tying out** a figure means finding it in the source and checking that it is the same number, saying the same thing. A figure can be the right size and still wrong. Six things to check, every time:

**1. Totals.** Do the lines add up to the total, and does the total match the source report? A summary can drop a line, or count one twice.

**2. Periods.** Which months are being compared? "Up 8%" on last month and "up 8%" on last year are different claims. A draft can take the figure from one column and the words from another.

**3. Signs.** Over budget or under? Up or down? A **credit note** (a supplier's document that lowers what you owe) or a refund is a minus in the ledger. Added as a plus, it makes a cost look bigger by twice its size.

**4. Units.** Whole dollars or thousands? A report "in thousands" that shows ${X.inThousands} means ${usd(X.inDollars)}. A draft that writes "$${X.inThousands}" is off by a thousand times.

**5. Currencies and exchange-rate dates.** An amount billed in another currency is converted at a rate on a date. Check which rate and which date the source used, and that the draft uses the same converted figure. Don't let a tool convert it again at a rate of its own.

**6. The base of a percentage.** Change = (new − old) ÷ old × 100. Against budget, the base is the budget. From ${usd(X.from)} to ${usd(X.to)} is a rise of ${X.change}%, because the base is ${usd(X.from)}. Divided by the new figure, the same rise comes out as ${X.wrongBase}%.

**A quick way to work:**
- Print or open the source next to the draft.
- Tick each figure in the draft once you have found it in the source.
- Recompute one or two figures yourself, the ones that matter most.
- Anything you can't tie out comes out, or you find the right figure.

Your employer may have its own review steps and sign-off rules for each report. Follow them; this habit sits inside them.

To practice totals, percentages and the base of a change, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
    },
    {
      id: 'causes-and-trail',
      kind: 'read',
      title: 'Causes come from the account owner, and your check stays where a reviewer can find it',
      minutes: 5,
      body: `**Never let the AI invent a cause.** A variance commentary has two halves: *what* moved, and *why*. The figures answer the first. Only people answer the second.

Every line in the accounts has an **account owner**: the manager who runs that budget and knows what happened, such as the logistics manager for freight or the facilities manager for repairs. An AI tool has never met them. Asked "why did repairs go up?", it will offer something likely, such as storm damage, a price rise or a one-off order, and write it as fact. A reader then acts on a reason nobody gave.

**So:**
- Ask the account owner, and write down what they said and when.
- If they haven't answered by the deadline, say so plainly: *"Repairs were ${usd(K.repairsOver)} over budget; the cause is being confirmed with facilities."* That is honest, and it tells the reader who to ask.
- A cause the owner gave goes in their words, checked, not polished into something stronger.

**Keep your check where a reviewer can follow it.** An **audit trail**, in plain words, is the record that lets someone else see how a number was made and how it was checked, without asking you. Reviewers, your manager and auditors may all need it. For AI-drafted work, keep together:
- the **source** extract or report, with its date and who ran it;
- the **draft** with your ticks on it, and what you changed;
- the **owners' answers** on the causes;
- where your team's rules ask for it, a note that an AI tool drafted the words.

Save them where your team keeps close work, not in a chat history that disappears. Your employer may have its own rules for what is kept and where; they come first.

**Signing off.** When you sign off, or pass work to the person who does, you are saying the figures are right. "The AI wrote it" is not an answer a reviewer will accept. AI drafts. A person checks, and a person signs.`,
    },
    {
      id: 'client-writing',
      kind: 'read',
      title: 'Writing to clients: explain plainly, never advise or promise',
      minutes: 6,
      body: `Client service in banking, wealth management and insurance means many emails and letters. An AI tool can help:
- turning a dense product description into plain words;
- making a reply shorter, kinder or clearer;
- drafting a first version from the facts you give it.

**The line not to cross.** Explaining what a product *is*, from your employer's approved descriptions, is one thing. Telling someone what to *do* with their money is another. Three kinds of sentence sound helpful and are not yours, or the tool's, to write on your own:
- **Advice or a recommendation:** "You should move your savings into...", "This is the best option for you."
- **A promise about returns:** "This guarantees you the best return", "You'll earn far more."
- **A forecast stated as fact:** "Rates are going to fall."

AI tools write these sentences easily, because helpful-sounding replies often contain them. Read every client draft for them.

**What to do instead:**
- Explain the product in the **wording your compliance team approved**. Many employers keep approved descriptions, templates and phrases for client writing. Use them, and don't let the tool improve them.
- **Hand the question to the right person.** Who may discuss options with a client, and how, is set by your employer's policy and the rules it works under. Name that person or team, and offer a way to reach them.
- **Say what you don't know.** Nobody knows where rates will go. Don't let a draft pretend to.

**Keep client details out of the prompt.** You rarely need a name, an account number or a balance to draft an explanation. Draft the reply from the question alone, in the approved tool, then add what is needed in your own system.

**When you are not sure** whether a sentence counts as advice, ask your manager or the compliance team before it goes. This course doesn't decide that for you, and it gives no legal, compliance or investment advice: your employer's policy and your compliance team come first.

${MADE_UP}`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'An AI tool drafted this month\'s variance commentary. Where should its numbers come from?',
          options: [
            'The AI tool: it is good at arithmetic',
            'Last month\'s commentary, updated',
            'The source report the commentary is about, with every figure tied out to it',
            'Typical figures for a business like yours',
          ],
          answer: 2,
          explain: 'Every figure ties out to the report the commentary describes. The tool can copy from the wrong column, round or flip a sign.',
        },
        {
          q: 'The AI draft says utilities rose "because of higher energy prices". Nothing in the report or the owners\' notes says why. What do you do?',
          options: [
            'Take the cause out, ask the account owner, and write "being confirmed" if they haven\'t answered by the deadline',
            'Keep it: energy prices did rise this year',
            'Ask the AI tool to double-check its reason',
            'Replace it with a cause that sounds more certain',
          ],
          answer: 0,
          explain: 'A cause comes from the person who owns the account. A likely-sounding reason nobody gave is an invented one.',
        },
        {
          q: `A cost went from ${usd(X.from)} last month to ${usd(X.to)} this month. By what percentage did it rise?`,
          options: [`${X.wrongBase}%`, `${X.change}%`, '10%', '80%'],
          answer: 1,
          explain: `(${num(X.to)} − ${num(X.from)}) ÷ ${num(X.from)} × 100 = ${X.change}%. The base is the earlier figure. Dividing by ${num(X.to)} gives ${X.wrongBase}%, the wrong base.`,
        },
        {
          q: `The source report shows its figures in thousands of dollars. The AI draft says: "Rent was $${X.inThousands} over budget." What is wrong?`,
          options: [
            'Nothing: it copied the figure exactly',
            'The period',
            'The sign',
            `The unit: ${X.inThousands} in a report in thousands means ${usd(X.inDollars)}`,
          ],
          answer: 3,
          explain: 'Check units every time. The tool copied the number and dropped the "thousands", so the draft is off by a thousand times.',
        },
        {
          q: 'A reviewer asks how you checked the AI-drafted close notes. What helps most?',
          options: [
            'Telling them the AI checked its own work',
            'The source extract kept with your ticked draft, the owners\' answers and what you changed',
            'A screenshot of the AI chat',
            'Nothing: the totals looked right',
          ],
          answer: 1,
          explain: 'That is an audit trail in plain words: the record that lets someone else follow how each figure was made and checked.',
        },
        {
          q: 'A client emails: "Should I move my savings into your 12-month certificate?" The AI drafted a reply recommending it. What do you do?',
          options: [
            'Send it: the AI has no reason to be biased',
            'Add "this is not advice" at the end and send it',
            'Explain the product in your employer\'s approved wording, and hand the question to the person who may discuss options',
            'Don\'t reply',
          ],
          answer: 2,
          explain: 'Who may discuss options, and in what words, is set by your employer and its compliance team. A recommendation with a line added at the end is still a recommendation.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: variance commentary for the management pack',
      minutes: 9,
      body: `**What you know:** ${ANALYST} works in FP&A at ${PACK_ORG}, a chain of outdoor shops. Each month she writes the commentary for the management pack. This is the October summary she ran from the accounts, in whole US dollars, with the account owners' notes:

${PACK_TABLE}

- **Variance** here is actual minus budget. For a cost, a plus means over budget.
- The pack compares October with the **budget** and with **September**. It has no figures for last year.
- The team's AI rules: the approved tool may draft from this summary (no names in it), and a person ties out every figure before the pack goes out.

${ANALYST} pasted the table into the approved tool and asked for six sentences of commentary.

${MADE_UP}`,
      task: 'Here is the commentary the tool drafted, **written in advance for this lesson**. It reads like a good pack, and **four lines must not go out**. Mark them and choose why each one is wrong.',
      reasons: ['Flips a sign: over budget or under', 'Compares the wrong periods', 'Puts a percentage on the wrong base', 'Gives a cause nobody confirmed'],
      lines: COMMENTARY_DRAFT,
      success: `Four slips in six sentences: three of the six tie-out checks (a sign, a period, a base) and a cause nobody gave. The two lines that were right still needed checking to know they were right. The honest commentary says marketing came in ${usd(K.marketingUnder)} under budget, payroll rose ${K.payrollChange}% on September, freight ran ${K.freightOverPct}% over budget, and the repairs cause is being confirmed with facilities.`,
    },
    {
      id: 'tie-out-extract',
      kind: 'answer',
      title: 'Work it out: tie out a ledger extract',
      minutes: 7,
      body: `${FIRM} keeps the books for ${CLIENT}, a small bakery, and does its month-end close. This is the October extract for packaging supplies from the client's ledger:

${EXTRACT_TABLE}

- The October budget for packaging is **${usd(E.budget)}**.
- September's checked figure was **${usd(E.september)}**.

An AI summary of the extract, **written in advance for this lesson**, says: *"Packaging supplies came to ${usd(E.aiTotal)} in October."*

${MADE_UP}`,
      questions: [
        {
          q: 'What is the **October total** for packaging supplies, in dollars?',
          answer: E.total,
          unit: 'dollars',
          hint: 'Add the lines, and take the credit note away: it is money back.',
          explain: `${usd(E.total)}: ${EXTRACT.map((r) => num(r[2])).join(' + ').replace(/\+ -/g, '− ')}.`,
        },
        {
          q: 'By how many dollars is the AI\'s total too high?',
          answer: E.aiOverstated,
          unit: 'dollars',
          explain: `${usd(E.aiOverstated)}: ${num(E.aiTotal)} − ${num(E.total)}. The AI added the ${usd(E.creditNote)} credit note as a cost instead of taking it away, so the total is off by twice its size.`,
        },
        {
          q: 'What is the **variance against budget** (actual minus budget), in dollars?',
          answer: E.overBudget,
          unit: 'dollars',
          hint: 'October total − budget. A plus means over budget.',
          explain: `${usd(E.overBudget)} over budget: ${num(E.total)} − ${num(E.budget)}.`,
        },
        {
          q: 'By what percentage did packaging rise from September to October?',
          answer: E.change,
          unit: '%',
          hint: '(new − old) ÷ old × 100, with September as the base.',
          explain: `${E.change}%: (${num(E.total)} − ${num(E.september)}) ÷ ${num(E.september)} × 100 = ${num(E.rise)} ÷ ${num(E.september)} × 100.`,
        },
        {
          q: 'A colleague divided the same rise by the October total instead. What percentage do they get?',
          answer: E.wrongBaseChange,
          unit: '%',
          explain: `${E.wrongBaseChange}%: ${num(E.rise)} ÷ ${num(E.total)} × 100. Same rise, wrong base. A change is measured against where you started, so the right answer is ${E.change}%.`,
        },
      ],
    },
    {
      id: 'client-email',
      kind: 'rewrite',
      title: 'Write it: a reply that explains without advising',
      minutes: 8,
      body: `${MEMBER} is a member of ${CU_ORG} (a credit union calls its customers members). He emailed the branch: *"Should I move my savings into your ${CERT_MONTHS}-month certificate, or keep them in savings? Will rates go up?"*

The credit union's **approved product descriptions** (made up), from the compliance team:
- **${CERT_MONTHS}-month certificate:** your money stays in for ${CERT_MONTHS} months, at a rate that is fixed on the day you open it. Taking money out early costs a fee, set out in the account terms.
- **Savings account:** you can take money out at any time. The rate can go up or down.

The branch's rule: staff explain products in the approved words; questions about which option suits a member go to a **member advisor**. ${ADVISOR} is the branch's member advisor, and members can book a time with her.

A colleague asked the approved tool for a reply, giving it only the question. Here is the draft, **written in advance for this lesson**:

> ${EMAIL_DRAFT}

${MADE_UP}`,
      target: 'en',
      source: EMAIL_DRAFT,
      task: `Rewrite the reply so it can go to ${MEMBER}. It should:
- **thank** him for his question;
- explain both products in the approved words: the certificate's **fixed** rate and **term**, the **fee** for taking money out early, and that savings can be taken out at any time;
- **hand his question** to the member advisor, ${ADVISOR}, with a way to **book** a time;
- recommend nothing, promise nothing and forecast nothing.`,
      minWords: 40,
      mustUse: [
        { any: ['thank*'], label: 'thanks for his question' },
        { any: ['fixed'], label: 'the certificate\'s fixed rate' },
        { any: ['fee*', 'charge*', 'cost*'], label: 'the fee for taking money out early' },
        { any: ['any time', 'anytime', 'whenever', 'at any point', 'when you need', 'when you want'], label: 'savings can be taken out at any time' },
        { any: ['advisor*', 'adviser*', 'fenna', 'corrigan'], label: 'the member advisor' },
        { any: ['book*', 'appointment*', 'schedul*', 'arrange*'], label: 'a way to book a time' },
      ],
      avoid: [
        { any: ['should move', 'should put', 'should keep', 'should definitely', 'should choose', 'should go with'], why: 'That tells him what to do with his money. Which option suits him is a question for the member advisor.' },
        { any: ['recommend the certificate', 'recommend the savings', 'recommend the 18', 'recommend moving', 'recommend keeping', 'recommend switching', 'suggest the certificate', 'suggest moving', 'suggest keeping', 'if i were you', 'i would choose', 'i would go', 'i would move', 'i would keep', 'best option', 'best choice', 'right choice', 'better choice', 'better option', 'smart choice', 'smart move'], why: 'A recommendation, even a gentle one, is not yours or the tool\'s to give here. Explain, then hand the question on.' },
        { any: ['we guarantee', 'i guarantee', 'guarantees you', 'guarantee you', 'guaranteed return*', 'no risk', 'risk-free', 'risk free', 'best return', 'far more', 'earn more'], why: 'A promise about returns. Nobody can promise him what he will earn.' },
        { any: ['expected to fall', 'expected to rise', 'expected to drop', 'expected to go', 'going to fall', 'going to rise', 'going to drop', 'going to go up', 'going to go down', 'will fall soon', 'will rise soon', 'will drop soon', 'will go up soon', 'will go down soon', 'rates will definitely', 'locking in now', 'lock in now', 'lock in before'], why: 'A forecast stated as fact. Nobody knows where rates will go; say what the products are, not what rates will do.' },
      ],
      model: `Thank you for your question, ${MEMBER}. Here is how the two accounts work. With our ${CERT_MONTHS}-month certificate, your money stays in for a term of ${CERT_MONTHS} months, at a rate that is fixed on the day you open it. Taking money out early costs a fee, set out in the account terms. With a savings account, you can take money out at any time, and the rate can go up or down. Which one suits your plans is a good question for our member advisor, ${ADVISOR}. You can book a time with her at the branch or by phone, and she will go through it with you.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "Close is tonight: let the AI write the commentary"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** ${CONTROLLER}, controller at ${TICKET_ORG} (a made-up manufacturer; the **controller** runs the accounting team and the books)\n\n"Close is tonight and the pack goes to the leadership team at 8 tomorrow. Just paste the whole general ledger export into the AI and let it write the variance commentary. It'll be quicker than doing it by hand."`,
      start: 'ask',
      nodes: {
        ask: {
          text: `The general ledger export for the month has ${num(T.ledgerRows)} rows: every transaction, with customer names on the sales lines and employee names on the payroll lines. The team's AI rules say: *"Approved tool only. No customer, client or employee names, no account numbers. AI may draft; a person ties out every figure."* What do you do first?`,
          choices: [
            { label: 'Paste the whole export into the approved tool, as asked', explain: 'The export holds names the rules keep out, and far more than the commentary needs. The commentary is about the summary lines, not every transaction.' },
            { label: 'Paste it into a free AI tool at home, so the work tool isn\'t touched', explain: 'That moves customer and employee details into a tool your employer never approved. It is the worst of both.' },
            { label: 'Run the summary report the commentary is about (totals by line, against budget, no names) and save a copy as the source', to: 'draft', explain: 'Give the tool only what the task needs, and keep the source for the tie-out.' },
          ],
        },
        draft: {
          text: `The approved tool drafts the commentary from the summary. One line reads: *"Shipping was ${usd(T.shippingOver)} over budget because of higher fuel prices."* The summary shows shipping at ${usd(T.shippingActual)} against a budget of ${usd(T.shippingBudget)}, and no reason. What do you do with that line?`,
          choices: [
            { label: 'Keep it: fuel prices are a likely reason', explain: 'Likely is not confirmed. The tool wrote a cause it has no way of knowing.' },
            { label: `Keep the figure, take the cause out, and message ${LOGISTICS}, the logistics manager who owns the shipping budget`, to: 'owner', explain: 'The figure ties out to the summary. The cause comes from the account owner.' },
          ],
        },
        owner: {
          text: `It is 8 p.m. ${LOGISTICS} hasn't answered. The pack goes at 8 tomorrow. What does the shipping line say?`,
          choices: [
            { label: 'Put fuel prices back in: it will probably turn out to be right', explain: 'If it is wrong, the leadership team acts on a reason nobody gave, under your team\'s name.' },
            { label: `"Shipping was ${usd(T.shippingOver)} over budget; the cause is being confirmed with logistics." Then tell ${LOGISTICS} the wording`, to: 'tie-out', explain: 'An honest gap, and the reader knows who to ask.' },
          ],
        },
        'tie-out': {
          text: 'The draft is finished. How do you check it?',
          choices: [
            { label: 'Trust the figures: the tool only had the summary, so it can\'t have got them wrong', explain: 'A tool working from the right table can still take a figure from the wrong column, round it or flip a sign.' },
            { label: 'Tick every figure in the draft against the saved summary, recompute the totals and percentages, and save the summary and your ticked draft together', to: 'send', explain: 'That is the tie-out, and the saved pair is the trail a reviewer can follow.' },
          ],
        },
        send: {
          text: 'It is 9 p.m. and the commentary is tied out. What happens before the pack goes?',
          choices: [
            { label: 'Send the pack to the leadership team yourself tonight', to: 'too-soon' },
            { label: `Send ${CONTROLLER} the commentary with a short note: what changed from what she asked for and why, the open cause on shipping, and where the source and the tie-out are saved, for her review before 8`, to: 'done', explain: 'The controller signs off the pack. She needs to see what changed from her request, and why.' },
          ],
        },
        'too-soon': {
          text: `${CONTROLLER} asked for the whole ledger to go into the AI and would be surprised by what went out: a summary, an open cause and no review. It is her pack to sign off, and the leadership team will ask her about it. Start the ticket again and give her the commentary first.`,
          end: 'retry',
        },
        done: {
          text: `${CONTROLLER} reads it at 7, checks two figures against the saved summary, and signs off. ${LOGISTICS} answers at 7:30: a new carrier contract started mid-month, and the controller adds his words to the line. **What made it work:** the AI saved the writing time, the summary supplied every figure, the cause came from its owner, the check was saved for the reviewer, and a person signed off.`,
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wf6-variance', front: 'Variance', back: 'The difference between two figures, usually actual and budget, or this period and an earlier one. For a cost, say plainly whether it is over or under.', tags: ['commentary'], difficulty: 'easy' },
        { id: 'wf6-commentary', front: 'Variance commentary', back: 'The short text in a monthly report that says what moved and why. The AI drafts the words; the source report supplies the figures; the account owner supplies the reasons.', tags: ['commentary'], difficulty: 'easy' },
        { id: 'wf6-reconciliation', front: 'Reconciliation', back: 'Comparing two records of the same money, such as the bank statement and the ledger, and explaining every difference.', tags: ['close'], difficulty: 'easy' },
        { id: 'wf6-close', front: 'Month-end close', back: 'The days when the accounting team finishes the month\'s books so the figures can be reported. A close note says what was checked and what is still open.', tags: ['close'], difficulty: 'easy' },
        { id: 'wf6-tie-out', front: 'Tie out', back: 'Find each figure in the source and check it is the same: total, period, sign, unit, currency and the base of any percentage.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wf6-base', front: 'Percentage change', back: '(new − old) ÷ old × 100. Against budget, the base is the budget. Dividing by the new figure gives the wrong answer.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wf6-credit', front: 'A credit note in a total', back: 'Money back, so a minus. Added as a cost, it makes the total too high by twice its size.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wf6-owner', front: 'The cause of a variance', back: 'Comes from the account owner, the manager who runs that budget. If they haven\'t answered, write "being confirmed", never a cause the AI suggested.', tags: ['commentary'], difficulty: 'easy' },
        { id: 'wf6-trail', front: 'Audit trail (plain words)', back: 'The record that lets someone else follow how a number was made and checked: the source, your ticked draft, the owners\' answers and what you changed.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wf6-client', front: 'A client asks which product to choose', back: 'Explain the products in your employer\'s approved wording and hand the question to the person who may discuss options. No recommendation, promise or forecast.', tags: ['clients'], difficulty: 'medium' },
        { id: 'wf6-fpa', front: 'FP&A', back: 'Financial planning and analysis: the team that builds budgets and forecasts, and explains results against them.', tags: ['commentary'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: draft commentary, then tie out every figure',
      minutes: 30,
      body: `Do this in **the AI tool your employer approved**, signed in with your work account. The expense summary below is **made up**, so it is safe to paste; never paste real ledgers, client data or results that are not public yet unless your rules allow that tool for them.

1. **Download the expense summary** for ${PRINT_ORG} and the tie-out check. Read the summary first, including the owners' notes. Note which line has no explanation yet, which one is a credit, and which one was billed in another currency.
2. **Ask the tool for about 120 words of commentary** on November against budget, with the six parts from Tutorial 3: the task, the context (paste the summary), the audience (managers who did not see the figures being made), an example of the tone you want, the format (short sentences, one per line that moved), and the limits (*"Use only figures and reasons from the summary. If a reason isn't given, say it is being confirmed. Keep minus signs as credits."*).
3. **Fill in the tie-out check**, one figure at a time. For each number in the draft, find it in the summary and check the period, the sign and the unit.
4. **Look hard at four places:** the rebate (did it stay a credit?), the courier line (did a cause appear that nobody gave?), the software line (did the tool convert the euros again?) and every percentage (which base?). The summary's total is ${usd(F.actual)} against a budget of ${usd(F.budget)}: ${usd(F.overBudget)} over.
5. **Fix what is wrong**, yourself or with a follow-up request, and tie out the new draft again.
6. **Save the summary and your ticked check together**, as you would for a reviewer.
7. **Write down who would sign off** commentary like this in real life, and who would review it first.

Keep the draft, your tie-out check and the final commentary. They are evidence for the one-page use case you write in Tutorial 7: how long the commentary took, and what the check caught.

**Learn what the AI just did.** The tool added, compared and turned figures into percentages, and you checked them. To work out totals, variances and percentage changes yourself, and to spot a summary or a chart that misleads, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: [
        { filename: 'made-up-expense-summary.txt', label: 'made-up-expense-summary.txt', content: () => EXPENSE_SHEET },
        { filename: 'commentary-tie-out-check.txt', label: 'commentary-tie-out-check.txt', content: () => TIE_OUT },
      ],
      checklist: [
        'I used the approved tool, signed in with my work account, on the made-up expense summary only',
        'I asked for the commentary with the task, context, audience, example, format and limits',
        'I tied out every figure in the draft against the summary: total, period, sign, unit and base',
        'I kept the rebate as a credit, the euros at the summary\'s rate, and no cause nobody gave',
        'I saved the summary with my tie-out check and wrote down who would sign off',
      ],
    },
  ],
};

export default numbersYouSignOffOn;
