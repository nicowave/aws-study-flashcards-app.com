// The hub's Courses section (#courses), grouped by track. Plain data, so the build (vite.config.js) can also
// read it for the page crawlers see; the cards are drawn by CodingCourses.jsx.
//
// Level Up is for people in any job who want enough tech skills to work with AI: the tracks a beginner starts
// with come first, the coding courses (for people who already script or want to) come last.
//
// NEW_COURSES are announced but not written yet. Rules for them (as for the GIS and Tech Spanish cards):
// - shown as "Coming soon", with no price, no date, no lesson count and no link (no site answers yet);
// - no earnings promises or statistics, only what the learner will be able to do;
// - when one launches it moves to courses.js (OTHER_COURSES, with its plan, url, counts and `live`), keeping
//   its id and its track here in COURSE_TRACK.

export const TRACKS = [
  { id: 'start-here', title: 'Start Here', blurb: 'Everyday tech, AI and security for any job. No technical background needed.' },
  { id: 'data-analytics', title: 'Data Analytics', blurb: 'From a vague work question to a clear answer and a chart people trust, with spreadsheets, SQL, statistics and Python, and the skills to check the analysis AI gives you.' },
  { id: 'work-smarter', title: 'Work Smarter', blurb: 'Hand the repetitive parts of your week to automations you build yourself.' },
  { id: 'languages', title: 'Languages', blurb: 'The words tech teams really use, in English and in Spanish.' },
  { id: 'maps', title: 'Maps', blurb: 'GIS: put your data on a map and answer where-questions.' },
  { id: 'code', title: 'Build With Code', blurb: 'For people who are ready to script and build: real tasks practised in your browser, then built on your own AWS account. The first tutorial of every course is free.' },
];

// Courses on the way, in the order their track shows them.
export const NEW_COURSES = [
  { id: 'tech-basics', track: 'start-here', title: 'Tech Basics for Everyone', mark: 'IT', color: '#5fd3bc',
    blurb: 'Understand the computer, network, files and cloud you work on every day, and fix the common problems yourself.' },
  { id: 'ai-at-work', track: 'start-here', title: 'AI at Work', mark: 'AI', color: '#5fd3bc',
    blurb: 'Get useful work out of AI tools, and catch their mistakes before anyone else does.' },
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
