// The hub's rotating headlines, one per study track. Order matters: the first slide
// is the page's h1, and src/data/homePage.js builds the crawlers' static page from it.
// The first slide says what Level Up is for (tech skills to work with AI, in any job);
// the tracks follow, beginners' tracks first. AWS is one track among others, not the opener.
// Rules for this copy (see the multi-discipline plan):
// - "soon: true" tracks have no product yet: say "coming soon", never a price or a date. Say it in the subtitle
//   too, not only in the badge: the first slide's subtitle is the crawlers' copy (homePage.js), which has no badge.
// - Exam names are other companies' trademarks: plain text only, no logos, never "official".
// - No earnings promises: talk about skills employers ask for, not money people will make.
export const HERO_SLIDES = [
  {
    id: 'every-job',
    track: 'Any Job',
    badge: 'Live now: Tech Basics for Everyone, first tutorial free',
    before: 'Level Up Your Tech Skills to ',
    highlight: 'Work With AI',
    after: ' in the Job You Already Have',
    subtitle:
      'Hands-on courses for people in any role: Tech Basics for Everyone is live, and data and spreadsheet courses are on the way. Learn enough to check what AI gives you, fix it, and show your team the result.',
    actions: [
      { label: 'See the Courses', href: '#courses', primary: true, icon: 'arrow' },
    ],
  },
  {
    id: 'data-analytics',
    track: 'Data Analytics',
    soon: true,
    badge: 'Coming soon: Data Analytics courses',
    before: 'Level Up Your Career With ',
    highlight: 'Data Analytics and AI',
    after: '',
    subtitle:
      'Turn a work question into a clear answer with spreadsheets, SQL and charts, then check what AI tells you before you trust it. New courses in the works.',
    actions: [
      { label: 'See the Data Analytics Courses', href: '#courses', primary: true, icon: 'arrow' },
    ],
  },
  {
    id: 'automation',
    track: 'Automation',
    badge: 'Live now: first tutorial free',
    before: 'Become an ',
    highlight: 'Automation Expert',
    after: ' and Level Up Your Career',
    subtitle:
      'Script the repetitive work away with Bash and Python, then run it on AWS. Real projects, and the first tutorial of each course is free.',
    actions: [
      { label: 'Start Bash Free', href: 'https://bash.levelupstudyhub.com', primary: true, icon: 'code' },
      { label: 'See the Coding Courses', href: '#courses' },
    ],
  },
  {
    id: 'gis',
    track: 'GIS',
    soon: true,
    badge: 'New track: GIS courses coming soon',
    before: 'Become a GIS Professional and Put Your Skills ',
    highlight: 'on the Map',
    after: '',
    subtitle:
      'Learn what GIS is, build web maps with free open-source tools, and use them where maps answer real questions: real estate, city planning and international development work.',
    actions: [
      { label: 'See the GIS Courses', href: '/gis/', primary: true, icon: 'arrow' },
    ],
  },
  {
    id: 'aws',
    track: 'AWS',
    badge: 'New: Developer Associate now live',
    before: 'Pass Your ',
    highlight: 'AWS Certification',
    after: ' First Try',
    subtitle:
      'Exam-style practice questions, flashcards, and full-length timed exam simulators for AWS Cloud Practitioner, AI Practitioner, Solutions Architect – Associate, and Developer – Associate. Know you’re ready before you book the real exam.',
    actions: [
      { label: 'Am I Ready? Free 10-Question Check', href: '#readiness', primary: true, icon: 'target' },
      { label: 'Try It Free, No Account Needed', href: 'https://cloud.levelupstudyhub.com', icon: 'cloud' },
    ],
  },
  {
    id: 'google-cloud',
    track: 'Google Cloud',
    soon: true,
    badge: 'Coming soon: Google Cloud practice exams',
    // Google's naming rules: no colour on Google's name, so the highlight sits on "First Try"
    before: 'Pass Your Google Cloud Certification ',
    highlight: 'First Try',
    after: '',
    subtitle:
      'Practice games for Cloud Digital Leader, Generative AI Leader, Associate Cloud Engineer and more are in the works, built the same way as our AWS sets.',
    actions: [
      { label: 'Practise AWS Free Today', href: '#certifications', primary: true, icon: 'target' },
    ],
  },
];
