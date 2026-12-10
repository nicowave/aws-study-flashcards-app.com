// The stories the home page's game controller plays when a visitor presses one of its buttons
// (GamepadScene.jsx, GamepadStory.jsx). Each shows, in a few seconds, what learning here leads to at work.
//
// Rules (gamepadStories.test.js checks the ones a machine can):
// - Plain English, short: the panel is about 400 px wide on a laptop and 312 px on a phone. A query line fits a
//   360 px phone (36 characters at most), and the query a few lines (6 at most).
// - Game achievements, never a real result: no real company, agency, person or country, and every SQL table is
//   sample data (the panel says so).
// - A story names only a course or certification whose subject covers its fix (SKILLS). No course teaches SQL.
// - `card`: the story's problem as the attract mode's card shows it (problemCards.js), at most 30 characters, so it
//   fits a card on the narrowest phone. It is a short form of the story's own headache or question: no number the
//   story does not have, no course name, no "AWS" or "SQL". A Data card is a question; the others end with no stop.
// - `found` (investigations): what the data showed, as the second line of a wide box's payoff, at most 42
//   characters, taken from the insight (its numbers and names only).

export const SKILLS = [
  'Bash for AWS',
  'Python for AWS',
  'JavaScript for AWS',
  'TypeScript for AWS',
  'AWS Cloud Practitioner',
  'AWS AI Practitioner',
  'AWS Solutions Architect – Associate',
  'AWS Developer – Associate',
];

// The skill buttons: Automate plays a chore, Modernize a modernize story, AI a problem AI takes off someone's
// hands, RUN any story. AI stories name the AI Practitioner certification: its exam covers reading documents,
// sorting text by topic and mood, speech to text, translation, image labels, summaries and assistants that answer
// from a team's own documents (the AI study game's cards cite the AWS pages), and keeping a person checking the work.
export const AUTOMATIONS = [
  { id: "merge-store-sheets", card: "30 sheets copy-pasted by hand", kind: "chore", headache: "Copy-pasting 30 store spreadsheets into one weekly report", fix: "A Python script merges them all before anyone logs in", saved: "5 hours back every Monday", skill: "Python for AWS" },
  { id: "rename-inspection-photos", card: "600 photos renamed one by one", kind: "chore", headache: "Renaming 600 site inspection photos by hand, one by one", fix: "A Bash loop names them all by site and date in seconds", saved: "A whole afternoon back every week", skill: "Bash for AWS" },
  { id: "friday-status-email", card: "Same status email every Friday", kind: "chore", headache: "Writing the same road repair status email every Friday", fix: "A scheduled cloud function sends it with this week's numbers", saved: "Friday afternoons back", skill: "JavaScript for AWS" },
  { id: "check-servers-one-by-one", card: "20 servers checked one by one", kind: "chore", headache: "Logging in to 20 servers one by one to check disk space", fix: "One Bash script checks them all and flags the full ones", saved: "An hour back every morning", skill: "Bash for AWS" },
  { id: "check-site-links", card: "40 links clicked by hand", kind: "chore", headache: "Clicking through 40 website links after every update", fix: "A Bash script checks every link with curl and lists broken ones", saved: "Broken links found before visitors do", skill: "Bash for AWS" },
  { id: "donor-thank-you-notes", card: "300 thank-you notes by hand", kind: "chore", headache: "Writing 300 donor thank-you notes one at a time", fix: "A Python script fills in each name and gift from one list", saved: "A week back, every note still personal", skill: "Python for AWS" },
  { id: "retype-scanned-invoices", card: "200 invoices retyped by hand", kind: "ai", headache: "Re-typing 200 scanned invoices into the accounts system", fix: "An AI service reads each invoice, and people just check it", saved: "No more typing marathons", skill: "AWS AI Practitioner" },
  { id: "sort-support-emails", card: "2,000 emails sorted by hand", kind: "ai", headache: "Reading 2,000 support emails by hand to find the urgent ones", fix: "An AI service sorts each email by topic and mood, urgent first", saved: "Urgent customers answered in minutes", skill: "AWS AI Practitioner" },
  { id: "type-up-call-notes", card: "Call notes typed up by hand", kind: "ai", headache: "Typing up notes after every hour-long team call", fix: "AI turns each recording into text and a short summary", saved: "Notes ready before the next meeting", skill: "AWS AI Practitioner" },
  { id: "read-long-report", card: "40 pages to read for 3 facts", kind: "ai", headache: "Reading a 40-page report to find the 3 things that matter", fix: "A generative AI model sums it up and points to the pages", saved: "A morning of reading in five minutes", skill: "AWS AI Practitioner" },
  { id: "translate-safety-guide", card: "6 translations done by hand", kind: "ai", headache: "Translating one safety guide into 6 languages by hand", fix: "AI drafts every translation, and a native speaker checks it", saved: "Every crew reads it in their own language", skill: "AWS AI Practitioner" },
  { id: "pole-photos", card: "5,000 photos checked by eye", kind: "ai", headache: "Looking through 5,000 field photos for damaged power poles", fix: "An image model flags the photos that need a second look", saved: "Only the photos that matter get opened", skill: "AWS AI Practitioner" },
  { id: "new-staff-questions", card: "Same 20 questions every week", kind: "ai", headache: "Answering the same 20 questions from new staff every week", fix: "An AI assistant answers from the team handbook, with links", saved: "New staff get answers at any hour", skill: "AWS AI Practitioner" },
  { id: "paper-patient-forms", card: "Same paper form every visit", kind: "modernize", headache: "Patients fill in the same paper form at every visit", fix: "A secure web form keeps answers, so next time they just confirm", saved: "No more clipboards in the waiting room", skill: "JavaScript for AWS" }, // its course builds a serverless form (Tutorial 3) and keeps each person's answers behind a sign-in (Tutorial 4)
  { id: "faxed-delivery-slips", card: "Delivery slips faxed nightly", kind: "modernize", headache: "Faxing signed delivery slips to head office every night", fix: "A web app lets drivers send a phone photo of each slip", saved: "The fax machine retires with honors", skill: "JavaScript for AWS" },
  { id: "budget-sheet-ping-pong", card: "Emailing v7_final_FINAL.xlsx", kind: "modernize", headache: "One budget sheet emailed around as v7_final_FINAL.xlsx", fix: "A small web app holds one budget that each team updates", saved: "No more \"which version is right?\"", skill: "TypeScript for AWS" },
  { id: "nightly-manual-reboot", card: "Server restarted every night", kind: "modernize", headache: "Someone stays late every night to restart the server", fix: "Health checks replace a stuck server on their own, day or night", saved: "Every evening back, for good", skill: "AWS Solutions Architect – Associate" },
  { id: "shared-cloud-passwords", card: "Shared passwords in one sheet", kind: "modernize", headache: "School staff share cloud passwords kept in one spreadsheet", fix: "Everyone gets their own sign-in, with only the access they need", saved: "One big security hole closed", skill: "AWS Cloud Practitioner" },
  { id: "paper-approval-chain", card: "A week waiting on signatures", kind: "modernize", headache: "Supply requests wait a week for five signatures on paper", fix: "A cloud workflow sends each request to the next approver", saved: "Approved the same day, not next week", skill: "AWS Developer – Associate" },
];

// Rewards: `any` fit every story; the others only the kind of story they name (an investigation saves no evenings,
// and an AI fix or a new sign-in is no script): automation for Automate, modernize for Modernize, ai for AI, sql for
// Data (GamepadStory.jsx KINDS)
export const REWARDS = {
  any: [
    "+250,000,000 points",
    "Promotion unlocked",
    "Employee of the year!",
    "Now you are the boss",
    "Boss Mode unlocked",
    "Level 99 reached!",
    "High score saved to the cloud",
    "The whole team cheers you on!",
  ],
  automation: [
    "Genius script! Go travel anywhere!",
    "Extra life: your evenings are back",
    "Combo x10: copy-paste defeated!",
    "New badge: Automation hero",
    "Secret level found: a free afternoon",
    "Power-up: a long, calm coffee break",
  ],
  modernize: [
    "New badge: Modernizer",
    "Achievement: legacy level cleared",
    "Power-up: the new way just works",
    "Upgrade complete: welcome to today",
    "Combo x2: faster and simpler!",
  ],
  ai: [
    "New badge: AI whisperer",
    "Power-up: your own AI sidekick",
    "Combo x5: busywork deleted!",
    "Achievement: responsible AI",
  ],
  sql: [
    "New badge: Data detective",
    "Mystery solved in 3 rows",
    "Your answer wins the meeting",
    "Combo x3: question, query, answer!",
  ],
};
export const rewardsFor = (set) => [...REWARDS.any, ...REWARDS[set]];

// The Data button plays an investigation: a question, the SQL query, a 3-row sample result and what it means.
export const INVESTIGATIONS = [
  {
    id: "storm-outages",
    card: "Where do outages last longest?",
    found: "Repair crews to Coastal Bay before storms",
    topic: "Power outages",
    question: "Where did storm outages last the longest?",
    sql: "SELECT district,\n  MAX(hours) AS max_hours\nFROM outages WHERE cause = 'storm'\nGROUP BY district\nORDER BY max_hours DESC LIMIT 3;",
    columns: ["district", "max_hours"],
    rows: [["Coastal Bay", "72"], ["River Valley", "30"], ["North Ridge", "18"]],
    insight: "Coastal Bay's longest outage was 3 days, so place repair crews there before storms.",
  },
  {
    id: "shelter-aid",
    card: "Which shelters got no aid yet?",
    found: "Next aid truck goes to Hill School",
    topic: "Emergency aid",
    question: "Which shelters have had no aid delivery yet?",
    sql: "SELECT s.name, s.people\nFROM shelters s\nLEFT JOIN deliveries d\n  ON d.shelter_id = s.id\nWHERE d.id IS NULL\nORDER BY s.people DESC;",
    columns: ["name", "people"],
    rows: [["Hill School", "320"], ["Sports Hall", "180"], ["Old Library", "90"]],
    insight: "Hill School has the most people and no aid yet, so send the next truck there.",
  },
  {
    id: "water-loss",
    card: "Which zones lose most water?",
    found: "Leak checks start in Old Town",
    topic: "Water utility",
    question: "Which zones lose the most water?",
    sql: "SELECT zone,\n  pumped - sold AS lost_liters\nFROM water_zones\nORDER BY lost_liters DESC LIMIT 3;",
    columns: ["zone", "lost_liters"],
    rows: [["Old Town", "420000"], ["Mill Road", "210000"], ["Harbor", "150000"]],
    insight: "Old Town loses twice as much as the next zone, so check its pipes for leaks first.",
  },
  {
    id: "farm-income",
    card: "Which crop earns the most?",
    found: "Tomatoes earn 3 times what maize does",
    topic: "Farm income",
    question: "Which crops earn River Valley farms the most per hectare?",
    sql: "SELECT crop,\n  SUM(income) / SUM(hectares)\n  AS per_hectare\nFROM valley_farms\nGROUP BY crop\nORDER BY per_hectare DESC LIMIT 3;",
    columns: ["crop", "per_hectare"],
    rows: [["Tomatoes", "1800"], ["Beans", "900"], ["Maize", "600"]],
    insight: "Tomatoes earn 3 times what maize does, so compare their costs before planting more.",
  },
  {
    id: "clinic-waits",
    card: "Which clinic waits are worst?",
    found: "East Clinic staffing under review",
    topic: "Clinic waiting times",
    question: "Which clinics keep patients waiting the longest?",
    sql: "SELECT clinic,\n  ROUND(AVG(wait_minutes))\n  AS avg_wait\nFROM visits\nGROUP BY clinic\nORDER BY avg_wait DESC LIMIT 3;",
    columns: ["clinic", "avg_wait"],
    rows: [["East Clinic", "74"], ["Lake Clinic", "41"], ["Park Clinic", "38"]],
    insight: "East Clinic patients wait nearly twice as long as elsewhere, so review its staffing.",
  },
  {
    id: "bus-crowding",
    card: "Which bus routes overflow?",
    found: "An extra bus moves to Route 12",
    topic: "Public transport",
    question: "Which bus routes run over capacity most often?",
    sql: "SELECT route, COUNT(*) AS full_trips\nFROM bus_trips\nWHERE riders > capacity\nGROUP BY route\nORDER BY full_trips DESC LIMIT 3;",
    columns: ["route", "full_trips"],
    rows: [["Route 12", "46"], ["Route 7", "31"], ["Route 3", "18"]],
    insight: "Route 12 is overcrowded most often, so move a bus there from a quieter route.",
  },
  {
    id: "food-prices",
    card: "Which food prices rose most?",
    found: "Cooking oil watched first: up 30%",
    topic: "Food prices",
    question: "Which foods have risen most in price since January?",
    sql: "SELECT item,\n  100 * (nov_price - jan_price)\n  / jan_price AS rise_pct\nFROM market_prices\nORDER BY rise_pct DESC LIMIT 3;",
    columns: ["item", "rise_pct"],
    rows: [["Cooking oil", "30"], ["Rice", "25"], ["Beans", "20"]],
    insight: "Cooking oil is up 30% since January, so watch it first when planning food budgets.",
  },
  {
    id: "solar-homes",
    card: "Where is solar take-up lowest?",
    found: "Next solar campaign starts in North Ridge",
    topic: "Solar energy",
    question: "Which districts have the lowest share of solar homes?",
    sql: "SELECT district,\n  100 * solar_homes / homes\n  AS solar_pct\nFROM districts\nORDER BY solar_pct LIMIT 3;",
    columns: ["district", "solar_pct"],
    rows: [["North Ridge", "4"], ["Old Town", "9"], ["River Valley", "12"]],
    insight: "Only 4 in 100 North Ridge homes have solar, so start the next solar campaign there.",
  },
];
