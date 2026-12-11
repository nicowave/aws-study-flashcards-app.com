// Tutorial 6 of Working with AI: Nonprofit and Development Edition: AI for grants, donors and
// reports. The edition's own sector tutorial (no core counterpart), right before the core's
// show-it piece (06-make-the-case.js, renumbered to 7). The writing nonprofit and development
// staff do most: grant proposals and funder reports (AI drafts structure and wording; every
// number, outcome and quote comes from the organization's own records; follow the funder's
// guidelines and any rule it has on AI, and ask the program officer when unsure), donor
// letters and appeals (dignity, no invented stories, consent before a story or photo is used),
// monitoring and evaluation summaries (indicators, different people versus visits, checking an
// AI summary of a table against the table), translation for the communities served (a draft a
// fluent person checks) and summaries for boards and partners. Practice: a quiz, check an
// AI-drafted funder report paragraph (visits counted as families, reach rounded up, an outcome
// the records don't show, an invented quote), an answer step on a made-up class register
// (attendances, different people, a percentage change), a donor story rewritten with dignity
// and consent, a work ticket ("just let the AI fill in the outcomes section"), and flashcards.
// Build it: in the approved tool, draft a funder report section from a made-up fact sheet (a
// download), then check every claim against the sheet (a second download).
//
// Outside facts: none. Firecrawl and the hosts the core cites could not be reached from the
// session that wrote this tutorial (2026-12-11), so the text states nothing that needs a
// source: the sector situations are made up and labelled, the habits need no citation, and
// what a funder may ask is always said as "your funder's guidelines", never as a rule of any
// real funder or law. If you add a fact from an outside page, read it on the day and cite it
// in the step's sources.
//
// Every organization, person and figure in the examples is made up and labelled so. The AI
// answers were written in advance for this lesson; no live AI runs on the site. Every figure
// the text quotes is computed below (FACTS).

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const round1 = (n) => Math.round(n * 10) / 10;
const num = (n) => n.toLocaleString('en-US');
const pctChange = (from, to) => round1(((to - from) / from) * 100);

const mdTable = (headers, rows) => [
  `| ${headers.join(' | ')} |`,
  `| ${headers.map(() => '---').join(' | ')} |`,
  ...rows.map((r) => `| ${r.join(' | ')} |`),
].join('\n');

// ---------- the check-the-AI step: Wrenfield Community Food Network's mobile pantry ----------
const PANTRY_ORG = 'Wrenfield Community Food Network';
const PANTRY_FUNDER = 'Ondrell Foundation';
const PANTRY_OFFICER = 'Imani';
// The pantry's own records, January to June 2026
const PANTRY = { visits: 2318, households: 587, people: 1642, stops: 9, volunteerHours: 1180, surveyed: 212, helped: 171 };
// The AI draft's rounded-up reach ("more than 1,700 people")
const AI_PEOPLE = 1700;

// ---------- the answer step: Velloran Welcome Center's English conversation class ----------
const CLASS_ORG = 'Velloran Welcome Center';
// Who came to each autumn session, by participant code (codes keep names out of the sheet)
const SESSIONS = [
  ['P01', 'P02', 'P03', 'P04', 'P05'],
  ['P01', 'P02', 'P04', 'P06'],
  ['P01', 'P03', 'P04', 'P06', 'P07'],
  ['P02', 'P04', 'P06', 'P07'],
  ['P01', 'P04', 'P06', 'P08', 'P09'],
  ['P01', 'P02', 'P04', 'P06', 'P07'],
];
// Last term's checked report
const SPRING = { people: 6, attendances: 24 };

const attendances = SESSIONS.reduce((n, s) => n + s.length, 0);
const people = new Set(SESSIONS.flat()).size;

// ---------- the work ticket: Brookvane Wetlands Trust's interim report ----------
const TICKET_ORG = 'Brookvane Wetlands Trust';
const TICKET_FUNDER = 'Quintavelle Fund';
const DIRECTOR = 'Kofi';
const TICKET = { plantsTarget: 5000, plantsLogged: 3400, volunteerDays: 46 };

// ---------- the Build it fact sheet: Thornacre Community Garden Project ----------
const GARDEN_ORG = 'Thornacre Community Garden Project';
const GARDEN_FUNDER = 'Sorrelby Fund';
const GARDEN = { sites: 4, gardeners: 63, visits: 1105, workshops: 38, pounds: 6400, surveyed: 52, eatMore: 41, wordLimit: 250 };

// ---------- the donor story ----------
const STORY_NAME = 'Dalia';
const STORY_QUOTE = 'Saturdays at the pantry mean my kids have fruit in their lunchboxes.';

// Every figure the lesson quotes
export const FACTS = {
  pantry: {
    ...PANTRY,
    visitsPerHousehold: round1(PANTRY.visits / PANTRY.households),
    aiPeople: AI_PEOPLE,
    peopleOverstated: AI_PEOPLE - PANTRY.people,
    familiesOverstated: PANTRY.visits - PANTRY.households,
  },
  classes: {
    sessions: SESSIONS.length,
    attendances,
    people,
    springPeople: SPRING.people,
    springAttendances: SPRING.attendances,
    peopleChange: pctChange(SPRING.people, people),
    attendanceChange: pctChange(SPRING.attendances, attendances),
    aiOverstated: attendances - people,
  },
  ticket: { ...TICKET, plantsShort: TICKET.plantsTarget - TICKET.plantsLogged },
  garden: { ...GARDEN },
};
const P = FACTS.pantry;
const C = FACTS.classes;
const T = FACTS.ticket;
const G = FACTS.garden;

const CLASS_TABLE = mdTable(
  ['Session', 'Who came (participant codes)'],
  SESSIONS.map((s, i) => [String(i + 1), s.join(', ')]),
);

// The AI-drafted funder report paragraph, written in advance for this lesson
const REPORT_DRAFT = [
  { text: `From January to June 2026, the mobile pantry stopped at ${P.stops} sites every week.` },
  { text: `In that time, we served ${num(P.visits)} families.`, wrong: true, reason: 0, explain: `${num(P.visits)} is the number of visits. The same household comes back many times: the records show ${num(P.households)} different households, about ${P.visitsPerHousehold} visits each. Counting every visit as a new family overstates the reach by ${num(P.familiesOverstated)}.` },
  { text: `Those families include more than ${num(P.aiPeople)} people.`, wrong: true, reason: 0, explain: `The records say ${num(P.people)} people live in the households served. "More than ${num(P.aiPeople)}" rounds past the real figure, by ${P.peopleOverstated} people. Rounding is fine only in the honest direction: "more than ${num(1600)}" or the exact figure.` },
  { text: `Volunteers gave ${num(P.volunteerHours)} hours to sort, pack and hand out food.` },
  { text: `Of the ${P.surveyed} households who answered our survey, ${P.helped} said the pantry helped their food budget last the month.` },
  { text: 'As a result, hunger in the neighborhoods we serve has fallen by half.', wrong: true, reason: 1, explain: 'Nothing in the records measures hunger in the neighborhoods, before or after. The survey shows what households said about their own food budget, and that is the outcome to report. A bigger claim the records can\'t back is an invented result.' },
  { text: 'One mother told us: "Because of you, my children no longer go to bed hungry."', wrong: true, reason: 2, explain: 'There is no such quote in the records, and no consent from anyone to use one. The tool wrote what a quote in a report like this usually sounds like. A made-up quote presented as real misleads the funder and puts words in a real person\'s mouth.' },
  { text: `We thank the ${PANTRY_FUNDER} for making this work possible.` },
];

// The AI-drafted donor story, written in advance for this lesson
const STORY_DRAFT = `${STORY_NAME} Moreno, a desperate single mother of three who lost her job last winter, was starving until our pantry saved her family. Without your gift, her children would have gone hungry. Thank you for your support.`;

const FACT_SHEET = `FACT SHEET: ${GARDEN_ORG.toUpperCase()}
(Made up for practice. Working with AI: Nonprofit and Development Edition,
Tutorial 6. Every organization, person and figure here is invented.)

Report to: the ${GARDEN_FUNDER} (a made-up funder)
Period: April to September 2026
Section to write: "Results so far"

The funder's guidelines for this section (made up):
- Up to ${G.wordLimit} words.
- Every figure must come from your own records.
- Tell us about any change to the plan, and why.
- Quotes from participants only with their consent.

From our records
- Garden sites open: ${G.sites}
- Different gardeners (each person counted once): ${G.gardeners}
- Garden visits (sign-ins, one per person per visit): ${num(G.visits)}
- Workshops held (planting, composting, cooking): ${G.workshops}
- Vegetables weighed at harvest days: ${num(G.pounds)} pounds
- Gardeners' survey: ${G.surveyed} answered; ${G.eatMore} said they now eat
  more vegetables than before they joined

Change to the plan
- The fifth site did not open: the land agreement was delayed. We now
  expect to open it in spring 2027.

Not known yet
- Soil test results: samples taken in September, results expected from
  the lab in October. Do not report a result.

Quotes
- Gardener G-14 (written consent on file, for reports and letters):
  "I come for the tomatoes and stay for the neighbors."
- Gardener G-22 (no consent given): do not use.
`;

const CLAIMS_CHECK = `CLAIMS CHECK FOR AN AI-DRAFTED REPORT SECTION
(Working with AI: Nonprofit and Development Edition, Tutorial 6)

Go through the draft one sentence at a time. Every number, outcome and
quote needs a source in your own records. If you can't find one, it
comes out, or you find the right figure.

| Sentence (short) | Number, outcome or quote | Where in our records | OK / Fix / Cut |
|------------------|--------------------------|----------------------|----------------|
|                  |                          |                      |                |
|                  |                          |                      |                |
|                  |                          |                      |                |
|                  |                          |                      |                |
|                  |                          |                      |                |

Before it goes
[ ] People or visits? Each figure counts what the indicator says it counts.
[ ] Rounding: never rounded up past the real figure.
[ ] Outcomes: only changes the records show. Targets are not results.
[ ] Quotes and stories: word for word, from a person who agreed to share them.
[ ] Gaps: anything not known yet is said plainly, with when it will be known.
[ ] The funder's guidelines: word limit, headings, and any rule on AI.
[ ] Nothing about a person in the tool beyond what our rules and their
    consent allow.
[ ] A person who knows the program read it, and the right person signs it.

AI drafts the words. Our records supply the facts. A person decides.
`;

const grantsDonorsAndReports = {
  slug: 'grants-donors-and-reports',
  number: 6,
  title: 'AI for grants, donors and reports',
  situation: 'A funder report is due, the spring donor letter needs a story, and the board wants a one-page summary of the program. Your AI tool can draft all three in minutes. Every number, outcome and story in them still has to be true.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['funder reports from your own records', 'donor stories with dignity and consent', 'people versus visits', 'checking an AI summary of a table', 'translation as a draft', 'board and partner summaries'],
  aws: [],
  overview: 'Use AI for the writing mission-driven teams do most, grant proposals and funder reports, donor letters, monitoring and evaluation summaries, translations and board summaries, while every number, outcome and quote comes from your own records, every story has the person\'s consent, and a person checks before anything goes out.',
  steps: [
    {
      id: 'grants-and-reports',
      kind: 'read',
      title: 'Grants and funder reports: AI drafts the words, your records supply the facts',
      minutes: 6,
      body: `A **grant proposal** asks a funder for money to do a piece of work. A **funder report** tells the funder what happened with the money. Both take hours, and both carry your organization's name and its relationship with the funder.

**What the AI tool is good at here:**
- turning your notes into a first draft under the funder's own headings;
- shortening a section to the word limit, or making it plainer;
- checking that every question in the funder's form has an answer;
- suggesting a clearer order for a long section.

**What it must never supply:** numbers, results, people, dates, budget figures and quotes. Those come from your **records**: sign-in sheets, registers, survey forms, the finance system, the case files your team keeps. An AI tool doesn't know what happened in your program. Asked to write a results section, it writes what a results section usually says, in a confident voice.

**Two words to keep apart:**
- An **output** is what you did or delivered: sessions held, food parcels handed out, trees planted.
- An **outcome** is a change for people or a place because of that work: families whose food lasts the month, students who passed a test, a cleaner creek.

Funders often ask for outcomes. The trap is a draft that turns an output, or a **target** from your proposal, into an outcome that was never measured. "We aimed to plant 5,000 trees" in a proposal can become "we planted 5,000 trees" in an AI draft.

**Never invent results, beneficiaries or quotes.** A **beneficiary** (or participant, client, member: words vary) is a person your work serves. If a figure is behind target, say so and say why. If a result isn't known yet, say when it will be. Funders read many reports. An honest gap is far better than a polished claim nobody can back.

**Follow the funder's own guidelines.** Each funder sets its own word limits, headings and rules, and a funder may have its own rule on using AI in proposals or reports. Read the guidelines for that grant. If they say nothing about AI and you are not sure, ask the person who manages the grant, or the funder's **program officer** (the person at the funder who looks after your grant). Your organization's AI rules apply too.

**Keep it in the approved tool.** A proposal before it is sent, and a report with budget lines in it, are usually confidential (Tutorial 5). They go only into the tool your organization approved, with names of the people you serve left out.`,
    },
    {
      id: 'donor-letters',
      kind: 'read',
      title: 'Donor letters and appeals: true stories, told with dignity',
      minutes: 6,
      body: `Thank-you letters, appeals and newsletters keep donors close to the work. An AI tool can draft them fast, suggest a warmer opening, or write three versions of a subject line. Three habits keep them right.

**1. Dignity first.** The people you serve are people, not props for a fundraising letter. Avoid words that reduce someone to their worst day: *desperate*, *helpless*, *starving*, *saved*. Some appeals use **poverty porn**: pictures or stories that show people only as suffering, to move donors to give. It strips people of dignity, and it gives donors a false picture of the work. Describe what changed, in plain words, and let people speak for themselves where they agreed to.

AI tools have read many old appeals, so their drafts often reach for that pity language. Read every draft for it.

**2. No invented stories.** An AI tool will happily write "Maria, a mother of three, came to us in despair..." It sounds real, and nobody named Maria said it. A story, a name or a quote in a donor letter must come from a real person who agreed to share it, word for word. If you have no consented story, write about the work itself: what a gift pays for, what happened this season, what the team saw. That is honest, and it is enough.

**3. Consent before a story or a photo is used.** **Consent** here means the person agreed, knowing where their story or picture will appear and who will see it.
- It covers what they agreed to, and no more. Agreeing to a first name and one quote is not agreeing to a surname, a photo or details of their life.
- For a child, follow your organization's consent process, which involves a parent or guardian.
- People can change their minds. Keep the consent record with the story, and check it before you reuse a story next year.

Your organization's consent process and its rules on photos come first; ask your communications lead if you are not sure. This course is not legal advice.

**And the tool itself:** give it only what the consent allows, in the approved tool. A case file is not a story source. If a detail isn't in the consent form, it doesn't go into the prompt or the letter.

${MADE_UP}`,
    },
    {
      id: 'me-summaries',
      kind: 'read',
      title: 'Monitoring and evaluation: count the right thing',
      minutes: 7,
      body: `**Monitoring and evaluation (M&E)** is how an organization tracks its work and judges whether it is making a difference. Monitoring counts as you go; evaluation asks, at set points, what changed and why.

An **indicator** is a measure you agreed to track, often with the funder: "number of different households receiving food", "share of trainees who find work within six months". Its exact words matter, because they say what to count.

**People or visits?** The mistake that comes up most:
- A **visit** (or attendance, contact, session) is one person, or one household, coming once.
- A **unique** count (different people) counts each person once, however often they came.

A family that comes to the pantry four times is four visits and one household. Both numbers are useful; they answer different questions. "How many people did you reach?" means different people. Ask an AI tool "how many people came?" about a sign-in sheet and it may count the rows, which are visits.

**Two more to watch:**
- **People or households?** One household may have five people in it. Say which you counted.
- **A percentage change needs its base.** Change = (new − old) ÷ old × 100. From 8 people to 10 is a rise of 25%, because the base is 8.

**When the AI summarizes a data table,** check the summary against the table, every time:
1. **Recount one figure yourself** from the table, the one that matters most.
2. **Check the definition:** is it counting what the indicator says (people, households, visits)?
3. **Check the period:** the right months, all of them.
4. **Look for rows it dropped** or added: a site, a month, a blank cell.
5. **Look for claims beyond the table.** A table of attendance says nothing about why people came or what changed for them.

**Keep names out.** Records you paste into a tool should use codes, not names (P01, Household 14), and only in the approved tool. Most M&E questions don't need to know who anyone is.

To learn to check counts, percentages and tables yourself, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
    },
    {
      id: 'translation-and-board',
      kind: 'read',
      title: 'Translation and summaries for boards and partners',
      minutes: 6,
      body: `**Translation for the communities you serve.** An AI tool can translate a notice, a form or a letter in seconds. Treat the result as a **draft**:
- **Meaning can shift** where it matters most: a date, an amount, who is eligible, what to bring, what happens if someone misses an appointment.
- **The tone may be wrong**: too formal, too casual, or words a community doesn't use.
- **A fluent person checks it** before it goes out, ideally someone who knows how the community speaks. Your organization may have a volunteer or partner for this; ask.
- **Start plain.** Short sentences in the original translate better and help every reader, including people reading in their second or third language.
- **Keep personal details out.** Translate the template, not a letter that names someone, unless your rules allow that tool for it.

For anything about safety, health, legal status or eligibility, a person who is fluent checks every time. A wrong word there can stop someone getting help.

**Summaries for boards and partners.** Boards and partner organizations read many reports, and an AI tool is good at turning forty pages into one. Check the summary against the source, as you would any AI work:
- **Every figure and claim** is in the source document, with the same meaning.
- **What was left out.** Summaries tend to keep the good news and drop the problem a partner flagged on page 31: a delay, a safety concern, money spent late. A board needs those most.
- **Say what it is:** name the source and its date, so readers can go to it.
- **Board papers are often confidential.** Draft them only in the approved tool.

Whoever signs or presents the summary is answering for it. "The AI left it out" is not an answer a board will accept.

**The pattern in this tutorial:** AI drafts the words. Your records, your consent forms and the people who know the work supply the facts. A person checks, and a person decides.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'An AI tool drafted the results section of a funder report. Where should its numbers, outcomes and quotes come from?',
          options: [
            'The AI tool: it has read many reports like this one',
            'The targets in your original proposal',
            'Your organization\'s own records, and for quotes, people who agreed to share them',
            'Typical figures from similar organizations',
          ],
          answer: 2,
          explain: 'The tool doesn\'t know what happened in your program, and a target is not a result. Every number, outcome and quote comes from your records.',
        },
        {
          q: 'The funder\'s guidelines say nothing about AI, and you are not sure it may be used for the report. What do you do?',
          options: [
            'Follow your organization\'s AI rules, and ask the person who manages the grant or the funder\'s program officer',
            'Use it and say nothing: if it isn\'t forbidden, it\'s fine',
            'Never use AI for any writing again',
            'Ask the AI tool what the funder allows',
          ],
          answer: 0,
          explain: 'When a funder\'s rules are unclear, ask the people who know them. The AI tool can\'t tell you what a funder allows.',
        },
        {
          q: 'A sign-in sheet shows 120 visits made by 45 different people. How many **people** did the program reach?',
          options: ['120', '45', '165', 'About 100'],
          answer: 1,
          explain: 'People reached means different people: 45. The 120 is visits, a useful figure for a different question.',
        },
        {
          q: 'The AI tool translated your food distribution schedule into Spanish for the families you serve. What happens before it is posted?',
          options: [
            'Nothing: AI translation is good enough now',
            'Run it through a second translation tool and compare',
            'Post it with "translated by AI" at the top',
            'A fluent person, ideally one who knows the community, checks the dates, places and meaning',
          ],
          answer: 3,
          explain: 'A machine translation is a draft. A wrong date or place could leave a family without food. A fluent person checks it before it goes out.',
        },
        {
          q: 'The communications lead wants to use a photo of a child at last month\'s pantry day in the year-end appeal. What do you check first?',
          options: [
            'That the photo is in focus',
            'That the AI tool can write a caption for it',
            'That your organization\'s consent process was followed for this use, with a parent or guardian, and that the picture shows the child with dignity',
            'Nothing: the event was public',
          ],
          answer: 2,
          explain: 'A photo needs consent for the use it is put to, and for a child your organization\'s process involves a parent or guardian. Dignity matters as much as permission.',
        },
        {
          q: 'An AI tool turned a partner\'s 40-page report into one paragraph for your board. What do you check?',
          options: [
            'Every figure and claim against the report, and what it left out, such as a delay or a problem the partner flagged',
            'Only the spelling',
            'Whether it sounds positive enough',
            'Nothing: the AI read the whole report',
          ],
          answer: 0,
          explain: 'Summaries tend to keep the good news and drop the problems. A board needs both, and whoever presents the summary answers for it.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a funder report paragraph',
      minutes: 9,
      body: `**What you know:** ${PANTRY_OFFICER} writes the reports at the ${PANTRY_ORG}, which runs a mobile pantry: a van that brings food to neighborhoods every week. The ${PANTRY_FUNDER} funds it and asks, in its report form: *"How many people did the program reach, and what changed for them?"*

The pantry's records, January to June 2026:

${mdTable(['From the records', 'Figure'], [
  ['Stops on the weekly route', String(P.stops)],
  ['Visits (one household collecting food once)', num(P.visits)],
  ['Different households served', num(P.households)],
  ['People living in those households', num(P.people)],
  ['Volunteer hours', num(P.volunteerHours)],
  ['Households who answered the survey', String(P.surveyed)],
  ['Of those, said the pantry helped their food budget last the month', String(P.helped)],
])}

- The records hold no measure of hunger in the neighborhoods, and no quotes. Nobody has given consent for a quote to be used.
- The funder's guidelines (made up): figures from your own records; quotes only with the person's consent.
- The network's AI rules: the approved tool may draft from this summary table (no names in it), and a person checks every figure before a report goes out.

${PANTRY_OFFICER} pasted the table into the approved tool and asked for the paragraph.

${MADE_UP}`,
      task: 'Here is the paragraph the tool drafted, **written in advance for this lesson**. It reads well and would please any funder, and **four lines must not go out**. Mark them and choose why each one is wrong.',
      reasons: ['Gets a number wrong', 'Claims a result the records don\'t show', 'Invents a quote or a story'],
      lines: REPORT_DRAFT,
      success: `Two wrong numbers, one invented result and one invented quote, in a paragraph that read like a good report. The tool counted visits as families, rounded the reach up, and filled the gaps with what reports like this usually say. The fix is not to stop using the tool: it is to check every figure and claim against the records. The honest paragraph says ${num(P.households)} households, ${num(P.people)} people, and what ${P.helped} of ${P.surveyed} surveyed households said.`,
    },
    {
      id: 'count-people',
      kind: 'answer',
      title: 'Work it out: people or attendances?',
      minutes: 6,
      body: `The ${CLASS_ORG} runs a free English conversation class for newcomers to the town. Its register uses participant codes, not names. Here is the autumn term:

${CLASS_TABLE}

Last term's checked report: **${C.springPeople} different people**, **${C.springAttendances} attendances**.

An AI summary of the register, **written in advance for this lesson**, says: *"${C.attendances} people joined the class this autumn."*

${MADE_UP}`,
      questions: [
        {
          q: 'How many **attendances** are in the autumn register (one person at one session counts as one)?',
          answer: C.attendances,
          unit: 'attendances',
          hint: 'Count the codes in every row and add them up.',
          explain: `${C.attendances}: ${SESSIONS.map((s) => s.length).join(' + ')}.`,
        },
        {
          q: 'How many **different people** came at least once?',
          answer: C.people,
          unit: 'people',
          hint: 'Count each code once, however many rows it is in.',
          explain: `${C.people}: P01 to P0${C.people}. P01, P04 and P06 came most often, so they appear many times among the attendances.`,
        },
        {
          q: 'By how many people is the AI\'s "people joined" figure too high?',
          answer: C.aiOverstated,
          unit: 'people',
          explain: `${C.aiOverstated}: the AI reported ${C.attendances}, the attendances, as people. ${C.attendances} − ${C.people} = ${C.aiOverstated}.`,
        },
        {
          q: 'By what percentage did the number of **different people** change from spring to autumn?',
          answer: C.peopleChange,
          unit: '%',
          hint: '(new − old) ÷ old × 100, with spring as the base.',
          explain: `+${C.peopleChange}%: (${C.people} − ${C.springPeople}) ÷ ${C.springPeople} × 100.`,
        },
        {
          q: 'And the number of **attendances**, spring to autumn, to the nearest whole percent?',
          answer: C.attendanceChange,
          tolerance: 0.4,
          unit: '%',
          explain: `About +${Math.round(C.attendanceChange)}% (${C.attendanceChange}%): (${C.attendances} − ${C.springAttendances}) ÷ ${C.springAttendances} × 100. Both rises are real, and they say different things: many more people came, but each came less often on average. That is a question worth asking the class leader, not one for the AI to answer.`,
        },
      ],
    },
    {
      id: 'donor-story',
      kind: 'rewrite',
      title: 'Write it: a donor story with dignity and consent',
      minutes: 8,
      body: `${PANTRY_OFFICER} at the ${PANTRY_ORG} is writing the spring thank-you letter to donors. One person served, ${STORY_NAME}, signed the network's consent form. She agreed that the network may use, in letters to donors:
- her **first name**;
- that she **comes to the Saturday pantry**;
- these words, exactly: *"${STORY_QUOTE}"*

She did not agree to a photo, her surname, or anything else about her life.

${PANTRY_OFFICER} gave the approved tool the consent form and, by mistake, a note from ${STORY_NAME}'s case file. Here is the paragraph it drafted, **written in advance for this lesson**:

> ${STORY_DRAFT}

${MADE_UP}`,
      target: 'en',
      source: STORY_DRAFT,
      task: `Rewrite the paragraph so it can go in the letter. It should:
- **thank** the donor;
- say plainly what the **gift** pays for (food at the Saturday pantry);
- use only what ${STORY_NAME} agreed to share: her **first name**, that she comes to the Saturday pantry, and her **own words**, exactly;
- leave out the pity words and everything she didn't agree to.`,
      minWords: 30,
      mustUse: [
        { any: ['thank*', 'grateful', 'gratitude'], label: 'thanks to the donor' },
        { any: ['gift*', 'donation*', 'support*', 'giving', 'generosity', 'generous'], label: 'what the gift does' },
        { any: ['saturday*'], label: 'the Saturday pantry' },
        { any: ['dalia'], label: 'her first name (she agreed to it)' },
        { any: ['fruit', 'lunchbox*', 'lunch box*'], label: 'her own words, as she gave them' },
      ],
      avoid: [
        { any: ['moreno'], why: `${STORY_NAME} agreed to her first name only.` },
        { any: ['desperate', 'starving', 'starved', 'helpless', 'in despair'], why: 'Words like these reduce a person to her worst day. Describe the work and let her words speak.' },
        { any: ['single mother', 'single mom', 'mother of three', 'three children', 'three kids', 'lost her job', 'job loss', 'last winter'], why: 'These details came from her case file. She didn\'t agree to share them.' },
        { any: ['saved her', 'saved their', 'saved the family', 'saved dalia', 'rescued'], why: 'She is not a rescue story. Say what the pantry provides.' },
        { any: ['would have gone hungry', 'would go hungry', 'would be hungry'], why: 'Nobody said that, and the records don\'t show it. Don\'t claim what you don\'t know.' },
      ],
      model: `Thank you for your gift this spring. It keeps the shelves full at our Saturday pantry, where families choose fresh food for the week. ${STORY_NAME}, who comes to the Saturday pantry, told us in her own words: "${STORY_QUOTE}" Your support makes that possible, week after week.`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: "Just let the AI fill in the outcomes"',
      minutes: 9,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**From:** ${DIRECTOR}, director of the ${TICKET_ORG} (a made-up environmental group)\n\n"The interim report to the ${TICKET_FUNDER} is due tomorrow at 5. I've done everything except the outcomes section. Can you just let the AI fill in the outcomes from our proposal tonight? It'll sound great."`,
      start: 'ask',
      nodes: {
        ask: {
          text: 'The report form\'s "Outcomes" section asks about three things the proposal promised: two outputs (native plants planted along the creek, and volunteer days) and one outcome (the creek\'s water quality). The trust\'s AI rules say: *"Approved tool only. AI may draft; a person checks every figure against our records."* What do you do first?',
          choices: [
            { label: 'Paste the proposal into the approved tool and ask it to write the outcomes section', explain: 'The proposal says what the trust hoped to do, not what happened. A draft written from it would report targets as results, in the trust\'s name.' },
            { label: 'Email the funder straight away to say the report will be late', explain: 'You don\'t know yet what is missing. Look at the records first: most of the section may be ready tonight.' },
            { label: 'Open the records and see what they show for each outcome', to: 'records', explain: 'Find the facts before anyone writes a word.' },
          ],
        },
        records: {
          text: `The planting log shows **${num(T.plantsLogged)}** native plants in the ground; the proposal aimed for **${num(T.plantsTarget)}** by the end of the grant. The volunteer sign-in sheets show **${T.volunteerDays}** volunteer days. What goes in the report for planting?`,
          choices: [
            { label: `${num(T.plantsTarget)}, the target: the team will get there by the end of the grant`, explain: 'That reports a hope as a result. The funder asked what happened so far.' },
            { label: `${num(T.plantsLogged)} from the log, with one honest sentence on why it is behind and the plan to catch up`, to: 'water', explain: 'An interim report is the place for an honest gap and a plan.' },
          ],
        },
        water: {
          text: 'The water samples went to the lab last week. The results are not back. What goes in the report for water quality?',
          choices: [
            { label: 'Ask the AI to estimate the improvement: it knows how wetlands usually recover', explain: 'An estimate written as a result is an invented outcome. The tool has never seen this creek.' },
            { label: 'Say the samples were taken and the results are due from the lab, that you will send them on arrival, and ask the program officer tomorrow whether that works', to: 'quote', explain: 'A plain "not known yet, and when" is what a funder needs to plan. Asking is better than guessing what they accept.' },
          ],
        },
        quote: {
          text: `${DIRECTOR} reads your notes and replies: "Fine. But it needs a human touch. Have the AI write a quote from one of the volunteers, it won't hurt anyone."`,
          choices: [
            { label: 'Let the AI write a quote and put a volunteer\'s first name on it', explain: 'A made-up quote presented as real misleads the funder and puts words in a real person\'s mouth.' },
            { label: 'Use a line from the volunteer feedback forms, word for word, from a volunteer who agreed it may be shared, or no quote at all', to: 'use-ai', explain: 'A real voice, with consent, or none. Both are honest.' },
          ],
        },
        'use-ai': {
          text: 'The section now has true figures, an honest gap and one real quote. It is still rough. How can the AI tool help tonight?',
          choices: [
            { label: 'Paste in your checked figures and notes (no names) and ask it to draft clear wording within the funder\'s word limit, then check every sentence against the records', to: 'send', explain: 'The tool saves the writing time; the facts stay yours.' },
            { label: 'Ask it to add two or three more outcomes, to make the section stronger', explain: 'Any outcome not in the records is invented, however strong it sounds.' },
          ],
        },
        send: {
          text: 'It is 9 p.m. and the section is checked. What happens before it goes to the funder?',
          choices: [
            { label: 'Submit the report tonight, before the director has seen the section', to: 'too-soon' },
            { label: `Send ${DIRECTOR} the section with a short note: what the records show, what is still to come, that nothing was made up, and that he signs off before 5 tomorrow`, to: 'done', explain: 'The director signs the report. He needs to see what changed from what he asked for, and why.' },
          ],
        },
        'too-soon': {
          text: `${DIRECTOR} asked for an AI-written outcomes section and would be surprised by what went out: a figure behind target, a result still to come, no invented quote. It is his report to sign, and the funder's relationship is his to manage. Start the ticket again and give him the section first.`,
          end: 'retry',
        },
        done: {
          text: `${DIRECTOR} reads it at breakfast, adds a line about the new planting dates, and signs it. The program officer replies that the water results can come with the next report. **What made it work:** the AI saved the writing time, the records supplied every figure, the gap was said plainly, and a person who answers for the report decided.`,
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
        { id: 'wn6-records', front: 'Where the numbers, outcomes and quotes in a funder report come from', back: 'Your organization\'s own records, and for quotes, people who agreed to share them. Never the AI tool.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wn6-output', front: 'Output', back: 'What you did or delivered: sessions held, parcels handed out, trees planted.', tags: ['m&e'], difficulty: 'easy' },
        { id: 'wn6-outcome', front: 'Outcome', back: 'A change for people or a place because of the work. Report only the outcomes your records show.', tags: ['m&e'], difficulty: 'medium' },
        { id: 'wn6-target', front: 'A target in the proposal', back: 'A hope, not a result. If you are behind, say so, why, and the plan.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wn6-officer', front: 'Program officer', back: 'The person at the funder who looks after your grant. Ask them when the guidelines are unclear, including on using AI.', tags: ['reports'], difficulty: 'easy' },
        { id: 'wn6-unique', front: 'People reached versus visits', back: 'Visits count every time someone came. People reached counts each person once. A family that came four times is four visits and one household.', tags: ['m&e'], difficulty: 'medium' },
        { id: 'wn6-indicator', front: 'Indicator', back: 'A measure you agreed to track, often with the funder. Its exact words say what to count: people, households or visits.', tags: ['m&e'], difficulty: 'medium' },
        { id: 'wn6-change', front: 'Percentage change', back: '(new − old) ÷ old × 100. The old figure is the base.', tags: ['m&e'], difficulty: 'medium' },
        { id: 'wn6-dignity', front: 'Poverty porn', back: 'Pictures or stories that show people only as suffering, to move donors. Describe what changed, in plain words, and let people speak for themselves.', tags: ['donors'], difficulty: 'medium' },
        { id: 'wn6-consent', front: 'Consent for a story or photo', back: 'The person agreed, knowing where it will appear. It covers what they agreed to, no more, and they can change their minds. Follow your organization\'s process.', tags: ['donors'], difficulty: 'easy' },
        { id: 'wn6-translate', front: 'An AI translation for the community', back: 'A draft. A fluent person, ideally one who knows the community, checks dates, amounts, eligibility and tone before it goes out.', tags: ['translation'], difficulty: 'easy' },
        { id: 'wn6-board', front: 'Checking an AI summary for the board', back: 'Every figure and claim against the source, and what it left out: delays, problems, risks.', tags: ['summaries'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: draft a report section, then check every claim',
      minutes: 30,
      body: `Do this in **the AI tool your organization approved**, signed in with your work account. The fact sheet below is **made up**, so it is safe to paste; never paste real records of the people you serve unless your rules allow that tool for them.

1. **Download the fact sheet** for the ${GARDEN_ORG} and the claims check. Read the fact sheet first, including the funder's (made-up) guidelines and the "Not known yet" part.
2. **Ask the tool for the "Results so far" section**, with the six parts from Tutorial 3: the task, the context (paste the fact sheet), the audience (the ${GARDEN_FUNDER}'s program officer), an example of the tone you want, the format (up to ${G.wordLimit} words, plain paragraphs), and the limits (*"Use only figures and quotes from the fact sheet. Don't add results it doesn't show. Say what is not known yet."*).
3. **Fill in the claims check**, one sentence at a time. For each number, outcome or quote, find where it is on the fact sheet.
4. **Look hard at four places:** people or visits (gardeners or garden visits?), any rounding, any outcome beyond what the survey says, and the quotes. Did gardener G-22's words, or a quote nobody said, get in? Did the soil tests turn into a result?
5. **Fix what is wrong**, yourself or with a follow-up request, and check the new draft again.
6. **Check it against the funder's guidelines:** word limit, the change to the plan, quotes with consent.
7. **Write down who would sign** a section like this in real life, and who would read it first.

Keep the draft, your marked-up claims check and the final section. They are evidence for the one-page use case you write in Tutorial 7: how long the section took, and what the check caught.

**Learn what the AI just did.** The tool counted, rounded and summarized figures for you, and you checked them. To work out unique counts, percentages and summary tables yourself, and to spot a chart or a summary that misleads, see [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com).`,
      downloads: [
        { filename: 'made-up-garden-fact-sheet.txt', label: 'made-up-garden-fact-sheet.txt', content: () => FACT_SHEET },
        { filename: 'report-claims-check.txt', label: 'report-claims-check.txt', content: () => CLAIMS_CHECK },
      ],
      checklist: [
        'I used the approved tool, signed in with my work account, on the made-up fact sheet only',
        'I asked for the section with the task, context, audience, example, format and limits',
        'I checked every number, outcome and quote in the draft against the fact sheet',
        'I fixed people versus visits, rounding, invented outcomes and quotes without consent',
        'I checked the section against the funder\'s guidelines and wrote down who would sign it',
      ],
    },
  ],
};

export default grantsDonorsAndReports;
