// The hub's Courses section (#courses), grouped by track. Plain data, so the build (vite.config.js) can also
// read it for the page crawlers see; the cards are drawn by CodingCourses.jsx.
//
// Level Up is for people in any job who want enough tech skills to work with AI: Work with AI comes first (the
// AI-first catalog, owner 2026-12-10), then the tracks a beginner starts with, and the coding courses (for people
// who already script or want to) come last.
//
// NEW_COURSES are announced but not written yet. Rules for them (as for the GIS and Tech Spanish cards):
// - shown as "Coming soon", with no price, no date, no lesson count and no link (no site answers yet);
// - no earnings promises or statistics, only what the learner will be able to do;
// - when one launches it moves to courses.js (OTHER_COURSES, with its plan, url, counts and `live`), keeping
//   its id and its track here in COURSE_TRACK.

export const TRACKS = [
  // AI comes first (owner, 2026-12-10: the AI-first catalog, docs/courses-roadmap.md)
  { id: 'work-with-ai', title: 'Work with AI', blurb: 'Use AI well and safely in the job you already have, with a person in charge of what goes out.' },
  { id: 'start-here', title: 'Start Here', blurb: 'Everyday tech, AI and security for any job. No technical background needed.' },
  { id: 'data-analytics', title: 'Data Analytics', blurb: 'From a vague work question to a clear answer and a chart people trust, with spreadsheets, SQL, statistics and Python, and the skills to check the analysis AI gives you.' },
  { id: 'work-smarter', title: 'Work Smarter', blurb: 'Hand the repetitive parts of your week to automations you build yourself.' },
  { id: 'languages', title: 'Languages', blurb: 'The words tech teams really use, in English, Spanish and Brazilian Portuguese.' },
  { id: 'maps', title: 'Maps', blurb: 'GIS: put your data on a map and answer where-questions.' },
  { id: 'code', title: 'Build With Code', blurb: 'For people who are ready to script and build: real tasks practised in your browser, then built on your own AWS account. The first tutorial of every course is free.' },
];

// Courses on the way, in the order their track shows them.
export const NEW_COURSES = [
  { id: 'working-with-ai', track: 'work-with-ai', title: 'Working with AI to Level Up Your Career', mark: 'AI', color: '#7ee0ff',
    blurb: 'Know what your AI tool can and can\'t do, ask it for useful work, check what it gives you against your company\'s rules, and show your manager you use it safely.' },
  { id: 'ai-security', track: 'work-with-ai', title: 'AI Security', mark: 'SEC', color: '#7ee0ff',
    blurb: 'Keep private information out of AI tools, spot tricks hidden in documents and emails, and set safe limits for AI agents. With editions for nonprofits, finance, healthcare back offices and government.' },
  { id: 'tech-basics', track: 'start-here', title: 'Tech Basics for Everyone', mark: 'IT', color: '#5fd3bc',
    blurb: 'Understand the computer, network, files and cloud you work on every day, and fix the common problems yourself.' },
  { id: 'security-at-work', track: 'start-here', title: 'Security at Work', mark: 'MFA', color: '#5fd3bc',
    blurb: 'Spot the scam email, protect your accounts, and know what never goes into an AI tool.' },
  { id: 'data-analytics-basics', track: 'data-analytics', title: 'Data Analytics Basics', mark: '%', color: '#f7a26c',
    blurb: 'Turn a vague work question into a clear answer and one honest chart your manager can act on, and check the analysis AI gives you. Practise on the kind of data used at development banks, UN agencies and non-profits: payments by country, household surveys, indicators by year.' },
  { id: 'spreadsheets', track: 'data-analytics', title: 'Spreadsheets for Data', mark: 'fx', color: '#f7a26c',
    blurb: 'Formulas, lookups and summary tables that update themselves, and how to catch the formula AI got wrong.' },
  { id: 'sql-for-analysts', track: 'data-analytics', title: 'SQL for Analysts', mark: 'SQL', color: '#f7a26c',
    blurb: 'Ask the database your own questions, and read the SQL AI writes before you trust it.' },
  { id: 'dashboards', track: 'data-analytics', title: 'Dashboards and Charts', mark: 'KPI', color: '#f7a26c',
    blurb: 'Build a one-page dashboard people actually read, with charts that never mislead.' },
  { id: 'statistics', track: 'data-analytics', title: 'Statistics for Everyday Decisions', mark: 'σ', color: '#f7a26c',
    blurb: 'Averages, spread and samples, so you can tell a real difference from noise, no maths degree needed.' },
  { id: 'python-for-data', track: 'data-analytics', title: 'Python for Data', mark: 'pd', color: '#f7a26c',
    blurb: 'When the spreadsheet gets too big, use pandas to clean, join and summarize your data.' },
  { id: 'automate-work', track: 'work-smarter', title: 'Automate Your Work', mark: 'auto', color: '#c3a6ff',
    blurb: 'Turn the copy-and-paste chores in your week into flows that run by themselves, without writing an app.' },
  // Start here is written and the eight modules follow (docs/launch-tech-portuguese.md): a card here until launch day
  { id: 'tech-portuguese', track: 'languages', title: 'Tech Portuguese ↔ Tech English', mark: 'ç', color: '#2fbf71',
    blurb: 'Talk and write about software, DevOps and AWS in Brazilian Portuguese and in English: what goes in a formal document, what the team really says, and what is slang.' },
];

// The Courses section's lead (CodingCourses.jsx) and the crawlers' copy (homePage.js): what the courses are for, in
// as few words as we could (the owner's ask, 2026-12-10: be the person who modernizes things at work, so the company
// need not hire a big consulting firm). Plain language, benefit first: no cost claim, no statistic.
// GO_TO: the jobs someone becomes the go-to person for, each with the course or certification that teaches it.
// `id` is a course in courses.js (COURSES, OTHER_COURSES), NEW_COURSES or gis.js, or a certification in
// certifications.js; `title` is its name there (catalog.test.js checks both). A row whose course is not live says
// "coming soon", with no link or price.
export const GO_TO_LINE = { before: 'Fix it in-house. Be your team\'s ', highlight: 'go-to person', after: '.' };
export const GO_TO = [
  { task: 'Reports that build themselves', id: 'python', title: 'Python for AWS' },
  { task: 'Inboxes that AI sorts', id: 'ai-practitioner', title: 'AWS AI Practitioner' },
  { task: 'Paper forms, moved online', id: 'javascript', title: 'JavaScript for AWS' }, // its course builds a serverless contact form
  { task: 'Answers from your data', id: 'data-analytics-basics', title: 'Data Analytics Basics' },
  { task: 'Answers on a map', id: 'understanding-gis', title: 'Understanding GIS' },
  { task: 'Laptop and Wi-Fi fixes', id: 'tech-basics', title: 'Tech Basics for Everyone' },
];

// The GIS track has its own page on the hub (/gis/), so its card links there (a page of this site, not a
// course site). Its courses and their wording live in gis.js, owned by the GIS track.
export const GIS_CARD = {
  id: 'gis', track: 'maps', title: 'GIS Courses', mark: 'GIS', color: '#7fd1a0', href: '/gis/',
  blurb: 'Understand GIS, build web maps with free open-source tools, and use maps to answer real questions at work.',
};

// Which track each course already in courses.js belongs to (COURSES are all coding courses).
export const COURSE_TRACK = { 'tech-spanish': 'languages', react: 'code' };
export const trackOf = (course) => COURSE_TRACK[course.id] || 'code';
