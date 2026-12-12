// Every course site, for the "More courses" footer. One list, so a new course
// (or a course going live) is one change here instead of one per course.
// `id` is each course's meta.json id; `live: false` shows "(coming soon)"
// with no link until the site answers (switch it on launch day).
// `edition: '<core id>'` marks a sector edition (docs/courses-roadmap.md, "Sector
// editions"): a separate course that shares a core course's lessons. Editions are
// listed here so every site is in one list, but no footer shows them: a dozen sector
// editions would swamp it. An edition's own footer lists the other courses as usual.
export const COURSE_SITES = [
  { id: 'bash-for-aws', title: 'Bash for AWS', url: 'https://bash.levelupstudyhub.com', live: true },
  { id: 'python-for-aws', title: 'Python for AWS', url: 'https://python.levelupstudyhub.com', live: true },
  { id: 'javascript-for-aws', title: 'JavaScript for AWS', url: 'https://js.levelupstudyhub.com', live: true },
  { id: 'typescript-for-aws', title: 'TypeScript for AWS', url: 'https://typescript.levelupstudyhub.com', live: true },
  { id: 'tech-spanish', title: 'Tech Spanish ↔ Tech English', url: 'https://spanish.aws-study-flashcards-app.com', live: false },
  // Old name until react.levelupstudyhub.com exists (docs/launch-react.md)
  { id: 'react-for-aws', title: 'React for AWS', url: 'https://react.aws-study-flashcards-app.com', live: true },
  // The first GIS course; old name until maps.levelupstudyhub.com exists (docs/launch-understanding-gis.md)
  { id: 'understanding-gis', title: 'Understanding GIS', url: 'https://maps.aws-study-flashcards-app.com', live: false },
  // The generic IT course of the Start here track; old name until tech.levelupstudyhub.com exists (docs/launch-tech-basics.md)
  { id: 'tech-basics', title: 'Tech Basics for Everyone', url: 'https://tech.aws-study-flashcards-app.com', live: false },
  // The first data course; old name until analytics.levelupstudyhub.com exists (docs/launch-data-analytics-basics.md)
  { id: 'data-analytics-basics', title: 'Data Analytics Basics', url: 'https://analytics.aws-study-flashcards-app.com', live: false },
  // The flagship of the AI-first catalog; old name until work.levelupstudyhub.com exists (docs/launch-working-with-ai.md)
  { id: 'working-with-ai', title: 'Working with AI to Level Up Your Career', url: 'https://work.aws-study-flashcards-app.com', live: false },
  // The second course of the Work with AI track; old name until ai-security.levelupstudyhub.com exists (docs/launch-ai-security.md)
  { id: 'ai-security', title: 'AI Security', url: 'https://ai-security.aws-study-flashcards-app.com', live: false },
  // Sector editions (docs/launch-nonprofit-editions.md): old names only, not created yet
  { id: 'working-with-ai-nonprofit', title: 'Working with AI: Nonprofit and Development Edition', url: 'https://work-nonprofit.aws-study-flashcards-app.com', live: false, edition: 'working-with-ai' },
  { id: 'ai-security-nonprofit', title: 'AI Security: Nonprofit Edition', url: 'https://ai-security-nonprofit.aws-study-flashcards-app.com', live: false, edition: 'ai-security' },
  // Finance sector editions (docs/launch-finance-editions.md): old names only, not created yet
  { id: 'working-with-ai-finance', title: 'Working with AI: Finance Edition', url: 'https://work-finance.aws-study-flashcards-app.com', live: false, edition: 'working-with-ai' },
  { id: 'ai-security-finance', title: 'AI Security: Finance Edition', url: 'https://ai-security-finance.aws-study-flashcards-app.com', live: false, edition: 'ai-security' },
  // Healthcare and government sector editions of AI Security (docs/launch-healthcare-government-editions.md): old names only, not created yet
  { id: 'ai-security-healthcare', title: 'AI Security: Healthcare Back Office Edition', url: 'https://ai-security-healthcare.aws-study-flashcards-app.com', live: false, edition: 'ai-security' },
  { id: 'ai-security-government', title: 'AI Security: Government and Public Sector Edition', url: 'https://ai-security-government.aws-study-flashcards-app.com', live: false, edition: 'ai-security' },
  // Corporate and tech sector editions of Working with AI (docs/launch-corporate-tech-editions.md): old names only, not created yet
  { id: 'working-with-ai-corporate', title: 'Working with AI: Corporate Edition', url: 'https://work-corporate.aws-study-flashcards-app.com', live: false, edition: 'working-with-ai' },
  { id: 'working-with-ai-tech', title: 'Working with AI: Tech Edition', url: 'https://work-tech.aws-study-flashcards-app.com', live: false, edition: 'working-with-ai' },
  // Data sector edition of Working with AI (docs/launch-data-edition.md): old name only, not created yet
  { id: 'working-with-ai-data', title: 'Working with AI: Data Edition', url: 'https://work-data.aws-study-flashcards-app.com', live: false, edition: 'working-with-ai' },
];

/** The other course sites, for one course's footer. Sector editions are never listed. */
export const siblingsOf = (courseId) => COURSE_SITES.filter((s) => s.id !== courseId && !s.edition);
