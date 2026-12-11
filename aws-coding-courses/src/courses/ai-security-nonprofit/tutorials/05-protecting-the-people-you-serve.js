// Tutorial 5 of AI Security: Nonprofit Edition, the edition's own sector tutorial: protecting
// the people you serve. Not an editionOf wrapper: a whole tutorial, placed right before the
// core's show-it piece (policy and incidents, Tutorial 6 here). The information nonprofits hold
// about the people they serve, donors, volunteers and partners' staff, and why a leak can hurt
// people who are already in a hard place (case notes, housing or immigration situations,
// health, children, survivors of violence: described plainly, with no legal advice and no law
// named); small-team realities (volunteers on their own phones and free AI apps, free tools with
// unclear settings, shared logins, lists that travel); sharing with partners and funders only
// what the agreement and the person's consent allow (numbers, not names; only the columns a
// report needs; small groups merged; stories and photos only with consent, told with dignity);
// and what to do instead (the approved tool or none, redact first, ask, report fast without
// blame). Practice: a quiz, an AI-drafted volunteer guide with five planted mistakes (spot: a
// free app is fine, first names are anonymous, deleting the chat removes it everywhere,
// partners may have any family's details, the donor list may be pasted), the numbers for a
// funder's table (answer: columns left out, people, cells under the smallest number shown, the
// merged row), the reply to that funder rewritten to share only what is needed (rewrite), a
// volunteer who pasted case notes into a free chatbot on his phone (scenario, pointing ahead to
// Tutorial 6's six moves) and flashcards. Build it: a one-page volunteer AI rules card (two
// downloads: the blank card and a made-up example filled in), filled in for the learner's own
// team by hand, with nothing private in any AI tool.
//
// Outside facts: none. Firecrawl and the core sources' hosts could not be reached on
// 2026-12-11, so this tutorial states nothing that needs a source: the situations are made up
// and labelled, and the habits are the course's own plain-words method, built on what Tutorials
// 1 to 4 already cite (Tutorial 2's direct and indirect identifiers and small groups are
// pointed back to, not restated as new facts). If you add a fact from a standard, read the page
// on the day and cite it in the step's sources.
//
// Nothing here is legal, regulatory, compliance or financial advice: what an agreement allows,
// what consent covers and who must be told after a slip are decided by the organization's own
// policy and the people it names, and the lesson says so. No law is named.
//
// Made-up names, used in no other course folder (checked on 2026-12-11): Marlowgate
// Neighborhood Pantry (the spot step's volunteer guide), Wyckholm Welcome Center (a support
// service for refugees and migrants: the funder's table, the reply, the ticket and the example
// card), Halden Rise Foundation (its funder); people: Pilar (volunteer coordinator), Ifeoma
// (privacy lead), Ruairi (volunteer), Ms. Brennock (program officer); districts North Quay,
// Riverside, Tollbridge and Ashgrove. The people in the AI-drafted reply (Samira, Yonas, Lidia
// and Mateo) are made up too. The AI answers were written in advance for this lesson; no live
// AI runs on the site. Every figure the text quotes is computed below (FACTS).

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

// ---------- Wyckholm Welcome Center (made up) and its funder ----------
const CENTER = 'Wyckholm Welcome Center';
const FUNDER = 'Halden Rise Foundation';
const COORDINATOR = 'Pilar';
const PRIVACY = 'Ifeoma';
const VOLUNTEER = 'Ruairi';
const OFFICER = 'Ms. Brennock';

// ---------- the volunteer guide (spot): Marlowgate Neighborhood Pantry (made up) ----------
const PANTRY = 'Marlowgate Neighborhood Pantry';

// The client export Pilar starts from, and the two columns the funder's table needs
const EXPORT_COLUMNS = [
  ['Case number', false], ['Full name', false], ['Date of birth', false], ['Phone', false], ['Home address', false],
  ['Country of origin', false], ['Immigration status', false], ['District', true], ['Main service', true],
  ['Case notes', false], ['Consent to share story', false],
].map(([name, needed]) => ({ name, needed }));

// People helped this year, each counted once, by district and main service
const SERVICES = ['Housing advice', 'Language classes', 'Job support'];
const DISTRICTS = [
  { name: 'North Quay', counts: [14, 22, 9] },
  { name: 'Riverside', counts: [11, 17, 6] },
  { name: 'Tollbridge', counts: [3, 8, 2] },
  { name: 'Ashgrove', counts: [4, 1, 5] },
];
// The center's own rule (made up): no number under this appears in anything sent outside
const MIN_SHOWN = 5;
const SMALL = DISTRICTS.filter((d) => d.counts.some((n) => n < MIN_SHOWN));
const MERGED = SERVICES.map((_, i) => SMALL.reduce((n, d) => n + d.counts[i], 0));
const sum = (xs) => xs.reduce((n, x) => n + x, 0);

// Every figure the lesson quotes
export const FACTS = {
  exportColumns: EXPORT_COLUMNS.length,
  columnsNeeded: EXPORT_COLUMNS.filter((c) => c.needed).length,
  columnsLeftOut: EXPORT_COLUMNS.filter((c) => !c.needed).length,
  totalPeople: sum(DISTRICTS.map((d) => sum(d.counts))),
  minShown: MIN_SHOWN,
  smallCells: DISTRICTS.reduce((n, d) => n + d.counts.filter((c) => c < MIN_SHOWN).length, 0),
  mergedDistricts: SMALL.length,
  otherDistrictsTotal: sum(MERGED),
  smallestMergedCell: Math.min(...MERGED),
  moves: 6,
};
const F = FACTS;

const COUNT_TABLE = [
  `| District | ${SERVICES.join(' | ')} |`,
  `|---|${SERVICES.map(() => '---').join('|')}|`,
  ...DISTRICTS.map((d) => `| ${d.name} | ${d.counts.join(' | ')} |`),
].join('\n');

// The AI-drafted reply to the funder, written in advance (the rewrite's source)
const DRAFT_REPLY = `Dear ${OFFICER}, of course! Attached is our full client export for the year, with names, addresses, countries of origin and case notes. Three stories: Samira left a violent husband last spring and now lives with her three children above the bakery on Mill Street. Yonas is waiting for his asylum decision and works nights at the car wash. Lidia's son Mateo, 9, joined our homework club in October, and photos of the children at the club are attached too. Best wishes, ${COORDINATOR}`;

// The show-it piece of this tutorial: the volunteer AI rules card, blank and as a made-up example
const CARD = `VOLUNTEER AI RULES CARD
(AI Security: Nonprofit Edition, Tutorial 5. One page for volunteers, in our
own words. It sits under our organization's AI policy and volunteer
agreement: where they differ, those win, and we ask: ________________)

Organization / team: ______________________   Card owner: ________________
Agreed on: ____________   We look at it again on: ____________

1. THE AI TOOL WE MAY USE
   For this work: __________________________________________________
   On your own phone or laptop: ____________________________________
   (for example: "no AI tools for this work" or "only the approved tool,
   signed in with the account we give you")
   Not for this work: free apps, keyboards that rewrite your text and
   helpers nobody approved.

2. NEVER PUT INTO ANY AI TOOL
   - names, addresses and phone numbers of the people we serve
   - case notes, intake forms, attendance lists
   - housing, immigration, health or money situations
   - anything about children, or about survivors of violence
   - donor lists and volunteer contact details
   - passwords, sign-in codes, door codes
   - and: ___________________________________________________________

3. BEFORE YOU USE AI FOR A TASK
   - Say the task in one sentence. Paste only what it needs.
   - First names, a pickup day, a street or a school can still point to
     one person. Use [placeholders] instead.
   - Not sure? Ask before you paste: ________________________________

4. ACCOUNTS AND DEVICES
   - Your own account, never a shared login.
   - Lock your phone. Don't connect sign-up sheets, inboxes or folders to
     an app nobody approved.

5. SHARING WITH PARTNERS AND FUNDERS
   - Only what our agreement and the person's consent allow.
   - Stories and photos only with the person's consent for that use.
   - Ask first: ______________________________________________________

6. IF SOMETHING GOES WRONG
   - Stop. Don't delete the chat, and don't fix it quietly alone.
   - Tell ________________ (how: ________________) the same day.
   - Describe what happened; don't copy the private details again.
   - You will be thanked, not blamed.

AI drafts. People decide.
`;

const CARD_EXAMPLE = `MADE-UP EXAMPLE: everything below is invented, the organization and the
people included. It shows one way to fill in the card. Write your own from
your organization's rules, not from this example.

VOLUNTEER AI RULES CARD
(AI Security: Nonprofit Edition, Tutorial 5. It sits under our AI policy
and volunteer agreement: where they differ, those win, and we ask Ifeoma.)

Organization / team: ${CENTER}, Saturday drop-in
Card owner: ${COORDINATOR}, volunteer coordinator
Agreed on: (date)   We look at it again on: (date, six months later)

1. THE AI TOOL WE MAY USE
   For this work: the approved tool on the office laptop, signed in with
   the volunteer account ${COORDINATOR} gives you.
   On your own phone or laptop: no AI tools for this work.
   Urgent letter and nobody free? Call the staff member on duty.

2. NEVER PUT INTO ANY AI TOOL
   Everything on the printed list, and: appointment dates, the names of
   children's schools, anything from the case files.

3. BEFORE YOU USE AI FOR A TASK
   Not sure? Ask ${COORDINATOR} or the staff member on duty before you paste.

4. ACCOUNTS AND DEVICES
   One volunteer account each. The laptop locks after five minutes.

5. SHARING WITH PARTNERS AND FUNDERS
   Volunteers don't send client details to anyone outside the center.
   Partners' and funders' questions go to ${COORDINATOR}.
   Stories and photos: ${PRIVACY} checks consent first.

6. IF SOMETHING GOES WRONG
   Tell ${PRIVACY}, our privacy lead (phone, or the staff member on duty
   if she's away), the same day. You will be thanked, not blamed.

AI drafts. People decide.
`;

export const VOLUNTEER_CARD_DOWNLOADS = [
  { filename: 'volunteer-ai-rules-card.txt', label: 'volunteer-ai-rules-card.txt', content: () => CARD },
  { filename: 'volunteer-ai-rules-card-example-made-up.txt', label: 'volunteer-ai-rules-card-example-made-up.txt', content: () => CARD_EXAMPLE },
];

const protectingThePeopleYouServe = {
  slug: 'protecting-the-people-you-serve',
  number: 5,
  title: 'Protecting the people you serve',
  situation: 'A volunteer shows you a free AI app on their phone that "writes the referral letters for you". You hold case notes, donor lists and volunteers\' numbers, and some of the people you serve are in a hard place already. You want plain rules your volunteers can follow, and a calm plan for the day a case note goes where it shouldn\'t.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['why a leak hurts more in this work', 'own phones, free tools and shared logins', 'sharing with partners and funders', 'consent and dignity', 'a volunteer AI rules card'],
  aws: [],
  overview: 'The information nonprofits hold about the people they serve, donors and volunteers, why a leak can hurt people who are already vulnerable, the risks of small teams (own phones, free apps, shared logins), sharing with partners and funders only what the agreement and consent allow, and what to do instead.',
  steps: [
    {
      id: 'who-you-hold',
      kind: 'read',
      title: 'The people whose information you hold',
      minutes: 6,
      body: `Every nonprofit holds information about people who trusted it with that information. Most hold four kinds:

- **The people you serve** (often called beneficiaries, clients or participants): names and addresses, intake forms, case notes, attendance lists, and sometimes the hardest details of their lives.
- **Donors**: names and addresses, what they gave and when, notes from a call, sometimes why they give.
- **Volunteers**: phone numbers, availability, emergency contacts, sometimes background checks.
- **Partners' staff**: the people at the agencies, funders and suppliers you work with.

**Why a leak hurts more here.** Many of the people you serve are already in a hard place. A detail that seems ordinary in an office can put them at risk once it is somewhere it shouldn't be:
- a survivor of violence whose new address reaches the person they left;
- a family whose housing or immigration situation becomes known to a landlord, an employer or the neighbors;
- someone whose health, debts or addiction become the talk of a small community;
- a child whose name, school and photo end up together.

The harm doesn't stop with one person. When people hear that someone's story got out, some stop coming for help. Trust is part of the service.

**This is not a legal lesson.** Rules about personal information differ by country, by funder and by the kind of work, and many are strict about exactly these details. This course doesn't tell you what any law requires. Your organization's policy, your agreements with funders and partners, and the consent people gave you decide what you may do. The person who owns your privacy rules is the one to ask; your Start here checklist is where you wrote down who that is.

**What this means for AI tools.** Everything from Tutorials 1 to 4 applies, with higher stakes: once a case note is in a prompt, it has left your hands. Before you paste anything about a person, ask the two questions from Tutorial 2, *which kind of tool is this?* and *is this information allowed in it?*, and add a third: **if this got out, who could it hurt?**

If the answer is "someone we serve", it doesn't go in until you are sure it may, and then only what the task needs.`,
    },
    {
      id: 'small-team-realities',
      kind: 'read',
      title: 'Small teams, own phones and free tools',
      minutes: 6,
      body: `Big organizations have IT teams that choose tools, set them up and switch risky features off. Many nonprofits have a part-time IT volunteer, an outside provider, or nobody. That makes a few situations common.

**Volunteers on their own phones.** A volunteer drafting a reminder on the bus uses whatever app is on their phone. That is a personal account: the agreement is between the volunteer and the app's maker, and your organization can't see it, manage it or delete anything from it (Tutorial 2). A keyboard that rewrites your text, or an app that "helps" with messages, can be an AI tool too.

**Free tools with unclear settings.** A free tool may keep conversations, use them to improve itself, or let anyone with a link see them, and the settings that decide it can be hard to find. Free doesn't mean unsafe, but someone has to check before work information goes in, and that someone usually isn't the volunteer.

**Shared logins.** One account for the whole office saves money and hassle. It also means nobody can tell who pasted what, everyone who signs in can read everyone's history, and a volunteer who left last year still knows the password. Ask whoever runs your IT for one account each, and change a shared password when someone leaves.

**Lists that travel.** Donor lists, volunteer sign-up sheets and supplier contacts get copied into spreadsheets, emailed around and connected to "helpers" that promise to save time. Each copy is one more place a list can leak from. A tool that asks you to connect a list is asking to read all of it.

**What helps, without a big budget:**
- **One approved tool, or none.** If your organization approved an AI tool, use that, signed in with the account you were given. If it hasn't, use made-up or public information only.
- **Clear rules for own devices.** Write down which tools, if any, may be used on a personal phone or laptop, and for what. The volunteer rules card at the end of this tutorial holds it.
- **One account each**, even for free tools.
- **Ask before you connect.** No list, inbox or folder goes into a tool nobody approved.
- **Make the safe way the easy way.** If volunteers keep reaching for a free app, they need something. Give them an approved way, or a person who will do it.`,
    },
    {
      id: 'partners-and-funders',
      kind: 'read',
      title: 'Sharing with partners and funders',
      minutes: 7,
      body: `Nonprofits share information all the time: a referral to a partner agency, a report to a funder, a story for the newsletter. Two things decide what may go: **the agreement** and **the person's consent**.

**The agreement.** A referral arrangement, a data-sharing agreement or a grant agreement often says what may be shared, with whom and how. You don't need to know it by heart. You need to know it exists, and who to ask about it: your manager, your program lead or your privacy lead.

**Consent is for a purpose.** When someone agreed to "share my housing need with the partner agency", that doesn't cover their immigration situation, their health or their children's school. Agreeing to a story in a funder's report doesn't cover a photo on social media. Treat consent as something a person can take back, and ask how your organization records it.

**What partners usually need.** Less than the whole file: the need, how soon, and how to reach the person through you. When a partner asks for more, it isn't rude to ask why, or to check with the person who owns the agreement.

**What funders usually need.** Most reports need **numbers, not names**: how many people, which services, which places. Two habits keep numbers safe:
- **Only the columns the report needs.** A table of people by district and service doesn't need the export's names, phone numbers or case notes.
- **Merge small groups.** From Tutorial 2: a small group is a person. If only two people in one district used a service, a table that shows "2" points to them. Many organizations set a smallest number they will show, and merge anything below it into "other".

**Stories, with dignity.** A funder may ask for a story or a photo. Use only stories from people who agreed to that use, told in a way they would recognize and be comfortable with: no invented details, no made-up "typical family" presented as real, and nothing that shows someone at their lowest to make a report more moving.

**Where AI tools come in.** An AI tool doesn't know your agreements or anyone's consent. Asked to "write up three family stories for the funder", it uses whatever it was given, and may fill gaps with details that sound true. So a person decides what may be shared before anything goes into the tool, and a person checks what comes out.`,
    },
    {
      id: 'what-to-do-instead',
      kind: 'read',
      title: 'What to do instead',
      minutes: 5,
      body: `Most leaks in small organizations start with someone trying to help: a volunteer who wants the letter done tonight, a coordinator short of time. Rules that only say "don't" leave them stuck. Four habits give them a way through.

**1. The approved tool, or none.** If your organization approved an AI tool, it is the only one for this work. If it approved none, AI gets made-up or public information only, and the real task goes to a person.

**2. Redact first, by hand.** Before anything about a person goes into even the approved tool, take out what the task doesn't need, yourself, in your own copy (Tutorial 2). Remember that first names, a pickup day, a street, a language or a school can add up to one person. Use placeholders like [client] or [school], and keep the list of who is who out of the tool.

**3. Ask.** "May this go in?" "May I send this to the partner?" "Did she agree to her story being used?" Each has a person who answers it. Write their names on your volunteer rules card, so nobody has to guess on a Saturday.

**4. Report fast, without blame.** If a case note went into a free app, or a donor list into the wrong tool: stop, don't delete the chat or hide it, and tell the person your rules name the same day. Describe what went where; don't forward the private details again. Tutorial 6 walks through all ${F.moves} moves.

**For team leads and coordinators.** A volunteer may worry that a slip will cost them their place, and a worried person is quicker to hide one. Say out loud that reporting is thanked, then do it. And when someone reaches for a free app, ask what they needed: the fix is usually a quicker approved way, not a stricter rule.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself: protecting the people you serve',
      minutes: 6,
      questions: [
        {
          q: 'Why can a leak of the information of the people you serve do more harm than a leak of ordinary office information?',
          options: [
            'It can\'t: information is information',
            'Because AI tools sell what is pasted into them',
            'Because many of them are already in a hard place: an address, a housing or immigration situation or a health detail getting out can put them at risk, or stop them asking for help',
            'Because only the organization is harmed, and its reputation matters most',
          ],
          answer: 2,
          explain: 'The harm lands on people who may already be at risk, and on the trust that brings them to you. That is why the third question before you paste is "if this got out, who could it hurt?"',
        },
        {
          q: 'A volunteer drafts reminder texts with a free AI app on their own phone, pasting other volunteers\' names and phone numbers. What is the best response?',
          options: [
            'Thank them for wanting to help, ask them to stop using the app for this, show them the approved way, and tell the coordinator what was already pasted',
            'Nothing, as long as they delete the app afterwards',
            'Nothing: volunteers are not staff, so the rules don\'t apply to them',
            'Ban phones at the center for everyone',
          ],
          answer: 0,
          explain: 'The app is a personal account nobody approved, and the numbers have already left your hands. Deleting the app doesn\'t bring them back. Kindness, an approved way and a quick word to the coordinator fix it; a ban just teaches people to hide.',
        },
        {
          q: 'Your team shares one login to its AI tool. What is the problem?',
          options: [
            'None: it saves money',
            'Only that the tool is slower with several people',
            'The tool gives worse answers to a shared account',
            'Nobody can tell who pasted what, everyone can read everyone\'s history, and people who left still know the password: ask for one account each',
          ],
          answer: 3,
          explain: 'A shared login hides who did what and keeps former volunteers inside. If accounts cost money, ask whoever runs your IT; a shared login has a cost too, it just doesn\'t show on the bill.',
        },
        {
          q: 'A partner agency asks for the whole case file of a family you referred, "to save time". What do you do?',
          options: [
            'Send it: partners are on the same side',
            'Share only what the referral agreement and the family\'s consent allow, and ask your privacy lead or manager if you aren\'t sure',
            'Paste it into the AI tool to shorten it, then send the summary',
            'Stop working with the partner',
          ],
          answer: 1,
          explain: 'Being on the same side doesn\'t widen what the family agreed to. Partners usually need the need, how soon and how to reach the person through you. Asking why they need more is fair; the person who owns the agreement decides.',
        },
        {
          q: 'A funder asks for "a few beneficiary stories with photos" for its annual report. What comes first?',
          options: [
            'Ask the AI tool to write a few typical stories',
            'Pick the most moving stories, with photos where faces are blurred',
            'Consent: stories and photos only from people who agreed to that use, knowing where it will appear',
            'Send the case notes and let the funder choose',
          ],
          answer: 2,
          explain: 'Invented stories mislead the funder, and a blurred face can still be recognized by the people who know someone. Ask first, use only what people agreed to, and tell their story in a way they would be comfortable with.',
        },
        {
          q: 'A volunteer realizes they pasted case notes into a free chatbot an hour ago. What helps most?',
          options: [
            'Telling the person the rules name the same day, describing what went where, and being thanked for it',
            'Deleting the chat, which removes it everywhere',
            'Asking the chatbot to forget it',
            'Waiting to see whether anything happens',
          ],
          answer: 0,
          explain: 'Deleting a chat may not remove it from the app maker\'s servers, and a tool\'s answer about itself is not a reliable source. The person your rules name can find out what happened and act for the person in those notes. The sooner, the better.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: the volunteer guide',
      minutes: 8,
      task: `The volunteer coordinator at ${PANTRY} (a made-up food pantry) asked the approved AI tool to draft a one-page guide to AI for new volunteers. Here is its draft, **written in advance for this lesson**. It sounds friendly and sure of itself, and **five lines are wrong**. Mark them and choose why each one is wrong.

${MADE_UP}`,
      reasons: ['Uses a tool nobody approved', 'Still points to a person', 'Claims more than it can know', 'Shares more than consent or the agreement allows'],
      lines: [
        { text: `Volunteer guide: using AI at ${PANTRY}` },
        { text: 'The pantry\'s approved AI tool can save you time on reminders and thank-you notes to volunteers, as long as no personal details go into what you paste.' },
        { text: 'Any free AI app on your phone is fine for pantry work, as long as you are signed in.', wrong: true, reason: 0, explain: 'A free app on a volunteer\'s phone is a personal account: the pantry never agreed its terms and can\'t see, manage or delete what goes in. Being signed in doesn\'t change that. Use the tool the pantry approved, or none.' },
        { text: 'To stay anonymous, use first names only: "Rosa from the Tuesday pickup, who comes with her two boys and needs a diabetic-friendly box" is fine to paste.', wrong: true, reason: 1, explain: 'No surname, but a first name, a pickup day, two children and a diet add up to one family that every Tuesday volunteer knows. It also carries a health detail the task doesn\'t need. Use [client], and leave the rest out.' },
        { text: 'If you paste something you shouldn\'t have, just delete the chat: that removes it everywhere.', wrong: true, reason: 2, explain: 'The guide can\'t know that. Deleting a chat from your list may not delete it from the maker\'s servers; the tool\'s help pages say what deleting does. And deleting it quietly keeps the coordinator from acting. Tell the coordinator the same day.' },
        { text: 'Never paste passwords, sign-in codes or the door code into any AI tool.' },
        { text: 'Partner agencies are on our side, so you can send them any family\'s details they ask for.', wrong: true, reason: 3, explain: 'Families agreed to share certain things for a certain purpose. Being on the same side doesn\'t widen that. Volunteers pass partners\' requests to the coordinator, who checks the agreement and the family\'s consent.' },
        { text: 'The donor list is fine to paste for thank-you letters, because donors gave us their details willingly.', wrong: true, reason: 3, explain: 'Donors gave their details to the pantry for giving, not to an AI tool for anything at all. Whether a donor list may go into a tool is for the pantry\'s rules to say. A thank-you letter can be drafted with [name] and [amount], filled in outside the tool.' },
        { text: 'A person reads every AI draft before it goes to a volunteer, a donor or a partner.' },
        { text: 'If you aren\'t sure whether something may go in, ask the volunteer coordinator before you paste.' },
      ],
      success: 'A guide can sound kind and confident and still send volunteers the wrong way. Each line gets two questions: "is it true?" and "who could it hurt?". Writing the volunteers\' rules is a person\'s job; an AI tool can only tidy the wording.',
    },
    {
      id: 'funder-table',
      kind: 'answer',
      title: 'Count it: the numbers for the funder',
      minutes: 6,
      body: `${COORDINATOR}, the volunteer coordinator at ${CENTER} (a made-up support service for refugees and migrants), is preparing the numbers for the ${FUNDER}'s report. The client export has ${F.exportColumns} columns: ${EXPORT_COLUMNS.map((c) => c.name).join(', ')}. The grant agreement asks for **the people helped, by district and main service**, and the center's own rule says **no number under ${F.minShown}** appears in anything sent outside.

Here is the count. Each person is counted once, by their main service.

${COUNT_TABLE}

${MADE_UP}`,
      questions: [
        {
          q: 'How many of the export\'s columns stay out of everything sent to the funder?',
          answer: F.columnsLeftOut,
          unit: 'columns',
          hint: 'The table needs only District and Main service.',
          explain: `${F.columnsLeftOut}: of the ${F.exportColumns} columns, the table needs only District and Main service. Names, contact details, immigration status and case notes never leave the center for a report like this.`,
        },
        {
          q: 'How many people did the center help this year, in all?',
          answer: F.totalPeople,
          unit: 'people',
          hint: 'Add every number in the table.',
          explain: `${F.totalPeople}. Each person is counted once, so the cells add up to the number of people.`,
        },
        {
          q: `How many cells in the table show fewer than ${F.minShown} people?`,
          answer: F.smallCells,
          unit: 'cells',
          explain: `${F.smallCells}: ${DISTRICTS.flatMap((d) => d.counts.map((n, i) => (n < MIN_SHOWN ? `${d.name} ${SERVICES[i].toLowerCase()} (${n})` : null)).filter(Boolean)).join(', ')}. Each of those is a group small enough that people who know the district could guess who is in it.`,
        },
        {
          q: `${COORDINATOR} merges the two districts with small cells, ${SMALL.map((d) => d.name).join(' and ')}, into one row called "Other districts". How many people does that row show in all?`,
          answer: F.otherDistrictsTotal,
          unit: 'people',
          hint: 'Add every number in the two districts\' rows.',
          explain: `${F.otherDistrictsTotal}: ${MERGED.map((n, i) => `${n} for ${SERVICES[i].toLowerCase()}`).join(', ')}. Every cell in the merged row is now ${F.minShown} or more (the smallest is ${F.smallestMergedCell}), so the funder gets the numbers it needs and nobody can be picked out.`,
        },
      ],
    },
    {
      id: 'funder-reply',
      kind: 'rewrite',
      title: 'Write it: the reply to the funder',
      minutes: 8,
      body: `${OFFICER}, a program officer at the ${FUNDER}, emails ${COORDINATOR}: *"For our annual report, could you send the list of families you supported this year, with two or three of their stories and some photos of the children?"* ${COORDINATOR} asked the approved AI tool to draft a reply. Its draft, **written in advance for this lesson**, is below. It sends everything.

The grant agreement asks for numbers by district and main service, with no group under ${F.minShown} shown. Nobody has yet agreed to their story or photo appearing in the foundation's report. ${PRIVACY} is the center's privacy lead.

${MADE_UP}`,
      source: DRAFT_REPLY,
      target: 'en',
      task: `Rewrite the reply so it shares only what the agreement and people's consent allow. Your reply should:
- **thank** ${OFFICER};
- offer **the numbers** (people by district and main service), with **small groups merged**;
- say that **names and case details** stay out;
- say that stories and photos come only from people who give their **consent** for that use, and that you will ask them first;
- point to **the agreement**, or to ${PRIVACY}, the privacy lead, for questions.`,
      minWords: 40,
      mustUse: [
        { any: ['thank*', 'grateful', 'appreciate*'], label: `thanks to ${OFFICER}` },
        { any: ['number*', 'figure*', 'total*', 'count*', 'table', 'how many', 'statistic*'], label: 'the numbers (people by district and service)' },
        { any: ['merg*', 'combin*', 'grouped', 'group together', 'small group*', 'smaller group*', 'fewer than 5', 'fewer than five', 'under 5', 'under five', 'less than 5', 'less than five', 'other districts'], label: 'small groups merged' },
        { any: ['name*', 'identif*', 'anonym*', 'personal detail*', 'case detail*', 'case note*', 'case file*', 'private detail*'], label: 'that names and case details stay out' },
        { any: ['consent*', 'permission', 'agreed to', 'agree to', 'agrees to', 'say yes', 'says yes'], label: 'stories and photos only with consent' },
        { any: ['agreement', 'grant terms', 'policy', 'privacy lead', PRIVACY.toLowerCase()], label: `the agreement, or ${PRIVACY} for questions` },
      ],
      avoid: [
        { any: ['samira', 'yonas', 'lidia', 'mateo'], why: 'Leave out the names of the people the center serves: the funder\'s report needs numbers, and stories only from people who agreed.' },
        { any: ['mill street', 'car wash', 'bakery'], why: 'A street or a workplace points to a family, even without a name.' },
        { any: ['violent husband', 'asylum decision'], why: 'These are among the hardest details of a person\'s life. They don\'t go to a funder without that person\'s consent for that use.' },
      ],
      model: `Dear ${OFFICER}, thank you for asking, and for supporting our work this year. Our grant agreement asks for numbers, so here they are: the people we helped by district and main service, with small groups merged into "Other districts" so nobody can be picked out. We don't share names or case details. For stories and photos, we will ask the people first and send only those who give their consent for your report. ${PRIVACY}, our privacy lead, is happy to answer any questions about the agreement. Best wishes, ${COORDINATOR}`,
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: case notes in a free chatbot',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: `**Saturday, 11:40 a.m.** You lead the drop-in shift at ${CENTER} (a made-up support service for refugees and migrants). ${VOLUNTEER}, a volunteer, comes to you looking worried. An hour ago, to get a letter to a school written quickly, he pasted a client's case notes into a free AI chatbot on his own phone: her name and address, the date of her immigration appointment and her children's school. The center's rules say AI problems go to ${PRIVACY}, the privacy lead, the same day.`,
      start: 'told',
      nodes: {
        told: {
          text: `${VOLUNTEER} has just told you. What do you say first?`,
          choices: [
            { label: 'Tell him to delete the chat straight away, and leave it there', explain: 'Deleting the chat may not remove it from the app maker\'s servers, and it wipes the record that shows what went where. Nobody who can act for the client would know.' },
            { label: 'Tell him this is serious, and that he can\'t work with families any more', explain: 'He came to you within the hour, which is exactly what you want everyone to do. Punish that, and the next slip stays hidden.' },
            { label: `Thank him for telling you, ask him to stop using the app for this and not to delete anything yet, and call ${PRIVACY}`, to: 'report', explain: 'Stop, don\'t hide it, and tell the person your rules name. Two minutes, and neither of you is handling it alone.' },
          ],
        },
        report: {
          text: `${PRIVACY} answers. What do you tell her?`,
          choices: [
            { label: 'Forward her a screenshot of the chat, so she has the full notes', explain: 'That is one more copy of the client\'s details, in one more inbox. Describe what went where; she can look at the phone with him.' },
            { label: '"A volunteer made a small mistake with an app. Nothing serious."', to: 'vague' },
            { label: `What happened and when; which app and whose account (a free app, ${VOLUNTEER}'s own phone and account); what kind of information about whom, described, not copied; what he has done since; and what you don't know yet`, to: 'check', explain: 'Facts she can act on, without spreading the details any further.' },
          ],
        },
        vague: {
          text: `${PRIVACY} can't tell what went where, or who could be affected, so she can't decide what to do. "Nothing serious" is a guess, and it isn't yours to make. Start the ticket again, and give her the facts.`,
          end: 'retry',
        },
        check: {
          text: `${PRIVACY} sits down with ${VOLUNTEER} and, with his agreement, looks at the app on his phone. What do they check?`,
          choices: [
            { label: 'Ask the chatbot whether it kept the notes, and go by its answer', explain: 'A tool\'s answer about itself is not a reliable source. Its settings and help pages are where to look.' },
            { label: `The app's own settings and help pages: whether the chat is kept, whether it may be used to improve the app, and whether a share link was made. ${VOLUNTEER} changes nothing until ${PRIVACY} says so.`, to: 'who', explain: `${PRIVACY} now knows where the notes may be, and decides what can still be held.` },
          ],
        },
        who: {
          text: 'The client is back on Tuesday. Who tells her, and what?',
          choices: [
            { label: 'You call her tonight and tell her nothing bad will happen', explain: 'You can\'t know that, and it isn\'t your call alone. A promise nobody can keep makes things worse.' },
            { label: 'Nobody: telling her would only worry her', explain: 'That isn\'t your call either. Keeping it from her decides something about her life without her.' },
            { label: `${PRIVACY} and the people the rules name decide whether and how she is told, with care and in a language she understands. You help with what they ask.`, to: 'learn' },
          ],
        },
        learn: {
          text: `The next week the team meets. ${VOLUNTEER} explains that the letter was urgent and nobody was free to help. What should change?`,
          choices: [
            { label: `Take ${VOLUNTEER} off the schedule, so everyone sees it is serious`, explain: 'Everyone will see that speaking up gets you removed. The next volunteer stays quiet, and the gap that let it happen is still there.' },
            { label: 'Ban phones and AI tools at the center', explain: 'A ban doesn\'t give volunteers what they needed, so the next urgent letter goes somewhere nobody can see.' },
            { label: `Give volunteers what they needed: a volunteer AI rules card that says which tool, if any, they may use and what never goes in, a staff member on call for urgent letters, and a thank-you to ${VOLUNTEER} for speaking up`, to: 'done', explain: 'Fix the step, not the person, and make the safe way the quick way.' },
          ],
        },
        done: {
          text: `The center hands out its first volunteer AI rules card, and ${PRIVACY} thanks ${VOLUNTEER} in front of the team. **What made it work:** he spoke up within the hour, you stopped and told ${PRIVACY} without hiding anything, the report described the information without copying it, the settings were checked instead of the chatbot's word, the people the rules name decided who is told, and the team fixed the step, not the person. Tutorial 6 turns this into ${F.moves} moves for any AI incident.`,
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
        { id: 'sn5-four', front: 'The four kinds of people whose information a nonprofit holds', back: 'The people it serves, donors, volunteers, and partners\' staff.', tags: ['information'], difficulty: 'easy' },
        { id: 'sn5-harm', front: 'Why a leak hurts more in this work', back: 'Many people served are already in a hard place. An address, a housing or immigration situation or a health detail getting out can put them at risk, and stop others asking for help.', tags: ['information'], difficulty: 'medium' },
        { id: 'sn5-third', front: 'The third question before you paste', back: '"If this got out, who could it hurt?" After "which kind of tool is this?" and "is this allowed in it?"', tags: ['habits'], difficulty: 'easy' },
        { id: 'sn5-phone', front: 'A free AI app on a volunteer\'s own phone', back: 'A personal account: the organization never agreed its terms and can\'t see, manage or delete what goes in. Not for this work unless the rules say so.', tags: ['devices'], difficulty: 'easy' },
        { id: 'sn5-shared', front: 'Why not a shared login?', back: 'Nobody can tell who pasted what, everyone reads everyone\'s history, and people who left still know the password. One account each.', tags: ['devices'], difficulty: 'medium' },
        { id: 'sn5-first', front: '"First names only" is anonymous. True?', back: 'No. A first name, a pickup day, a street or a school can add up to one person. Use placeholders like [client].', tags: ['identifiers'], difficulty: 'medium' },
        { id: 'sn5-consent', front: 'Consent is for a purpose', back: 'Agreeing to share a housing need with a partner doesn\'t cover health, immigration or a photo. Treat consent as something a person can take back.', tags: ['sharing'], difficulty: 'medium' },
        { id: 'sn5-funder', front: 'What most funder reports need', back: 'Numbers, not names: only the columns the report needs, with small groups merged into "other". Stories only with consent.', tags: ['sharing'], difficulty: 'medium' },
        { id: 'sn5-dignity', front: 'Stories with dignity', back: 'Only from people who agreed to that use, told in a way they\'d be comfortable with: no invented details, no made-up "typical family" presented as real.', tags: ['sharing'], difficulty: 'hard' },
        { id: 'sn5-instead', front: 'Four habits instead of a free app', back: 'The approved tool or none, redact first by hand, ask, and report fast without blame.', tags: ['habits'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your volunteer AI rules card',
      minutes: 30,
      body: `Make a one-page **volunteer AI rules card** that a new volunteer can read in two minutes on their first day. Download both files below: the blank card, and a **made-up** example filled in for the ${CENTER} (every name and detail in it is invented). Have your Start here checklist next to you.

1. **Read the made-up example** to see how short each part can be. Don't copy its rules: yours come from your organization.
2. **Fill in the blank card by hand**, in your own copy, from your checklist and your organization's rules: the approved tool, the rule for own phones and laptops, what never goes in, who to ask and who to tell. Write names and contact details yourself. Nothing about the people you serve, your donors or your volunteers goes on the card, or into any AI tool.
3. **Make it plain, if you like, in the approved tool.** Paste only the blank card or text with **nothing private** in it, and ask for plainer wording. Check every line it changes: a rule it softened ("try not to paste names") goes back to what you meant ("never paste names").
4. **Check it against the policy.** Read the card next to your organization's AI policy and volunteer agreement. Anything looser comes out. Anything you aren't sure of becomes a question for the person who owns them.
5. **Try it on a made-up case.** Walk one volunteer, or yourself, through this tutorial's ticket with the card in hand. Who would they tell? How? Is there an approved way to get an urgent letter done? Fix any gap.
6. **Agree it, date it and hand it out.** Share it with your coordinator or manager, write who owns it and when you will look at it again. If volunteers read another language better, have a fluent person check any translation before it is handed out.

Your card is a team habit, not legal or compliance advice: it doesn't make anyone compliant with any law, and it never replaces your organization's policy or the consent people gave you. Tutorial 6 turns it, with your checklist and notes, into your team's one-page AI rules sheet.

**Learn more.** For the everyday side of AI in mission-driven work, from who reviews a draft before it leaves the team to funder reports and donor letters that use stories only with consent, see Tutorials 5 and 6 of [Working with AI: Nonprofit and Development Edition](https://work-nonprofit.aws-study-flashcards-app.com). For accounts, passwords and two-step sign-in, the basics behind "one account each", see Tutorial 7 of [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      downloads: VOLUNTEER_CARD_DOWNLOADS,
      checklist: [
        'I read the made-up example and filled in the blank card by hand, from my own organization\'s rules',
        'Nothing about the people we serve, our donors or our volunteers went on the card or into any AI tool',
        'I checked the card against our AI policy and volunteer agreement, and took out anything looser',
        'I walked through a made-up case with the card and fixed the gaps',
        'I shared the card, wrote who owns it, and set a date to look at it again',
      ],
    },
  ],
};

export default protectingThePeopleYouServe;
