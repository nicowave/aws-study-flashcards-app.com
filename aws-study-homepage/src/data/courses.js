// The four coding course sites. Plain data, so the build (vite.config.js) can
// also read it for the page crawlers see. Bought as `<id>-for-aws` (the purchase
// id in the token's `certs`); prices come from src/data/prices.js.
export const COURSES = [
  { id: 'bash', title: 'Bash for AWS', url: 'https://bash.levelupstudyhub.com', mark: '$_', color: '#89d185',
    blurb: 'Health checks, log digging, backups to Amazon S3, one-command deploys for one website or many, a report that finds forgotten Amazon EC2 servers in every Region and switches the dev ones off at night, a setup script that turns a new server into a running service, and an error report from Amazon CloudWatch Logs that cleans up after itself.', tutorials: 8, hours: 27 },
  { id: 'python', title: 'Python for AWS', url: 'https://python.levelupstudyhub.com', mark: '>>>', color: '#7db6e4',
    blurb: 'Spreadsheet reports, the AWS bill, certificate alerts, an upload pipeline with Lambda and DynamoDB, ticket summaries with Amazon Bedrock, tests that catch bugs before they ship, an Amazon SQS queue between two jobs, and one command your team can install.', tutorials: 8, hours: 35 },
  { id: 'javascript', title: 'JavaScript for AWS', url: 'https://js.levelupstudyhub.com', mark: 'JS', color: '#eed65a',
    blurb: 'Web pages, live dashboards, a serverless contact form, a study tracker with sign-in, photo uploads straight to Amazon S3, automated tests for your API, a DynamoDB table designed around the questions your app asks, and a weekly email digest that runs on a schedule.', tutorials: 8, hours: 40 },
  { id: 'typescript', title: 'TypeScript for AWS', url: 'https://typescript.levelupstudyhub.com', mark: 'TS', color: '#93a8f4',
    blurb: 'Bug-proof code, your own AWS command-line tool, infrastructure as code with the Cloud Development Kit, an API typed from the browser to the database, tests that check the infrastructure before every deploy, and a typed Amazon SQS queue between two functions.', tutorials: 6, hours: 33 },
];

// More courses, bought by their own plan id (`plan`), which is also the
// purchase id in the token's `certs`.
// `live: false` shows the card as coming soon, with no link to a site that
// doesn't answer yet; switch it to true on launch day (docs/launch-tech-spanish.md).
// Tech Spanish and React live on levelupstudyhub.com only (owner, 2026-12-12; NEW_NAME_SUBDOMAINS in
// src/config/auth.config.js). React for AWS went live with its five tutorials (docs/launch-react.md) and gained a sixth.
// Tech Basics for Everyone (Start here track, catalog.js COURSE_TRACK) went live with its eight tutorials
// (docs/launch-tech-basics.md): the first skills-for-work course on the hub.
export const OTHER_COURSES = [
  { id: 'tech-spanish', plan: 'tech-spanish', title: 'Tech Spanish ↔ Tech English', url: 'https://spanish.levelupstudyhub.com', mark: 'ñ', color: '#f2a845',
    blurb: 'Talk and write about software, DevOps and AWS in Spanish and in English: what goes in a formal document, what the team really says, and what is slang.',
    modules: 8, hours: 9, live: false },
  { id: 'react', plan: 'react-for-aws', title: 'React for AWS', url: 'https://react.levelupstudyhub.com', mark: 'JSX', color: '#5ccfe6',
    blurb: 'Components, props and state, data from an API with loading and error states, sign-in with Amazon Cognito, and a React app hosted on AWS, with its PDF copy checked and fixed. Follows JavaScript for AWS.',
    tutorials: 6, hours: 20, live: true },
  { id: 'tech-basics', plan: 'tech-basics', title: 'Tech Basics for Everyone', url: 'https://tech.levelupstudyhub.com', mark: 'IT', color: '#5fd3bc',
    blurb: 'Understand the computer, network, files and cloud you work on every day, and fix the common problems yourself. Practise on troubleshooting tickets in your browser, then check it on your own Windows PC or Mac.',
    tutorials: 8, hours: 9, live: true },
];

/**
 * How long a course from OTHER_COURSES is, as the hub card and the crawler copy (vite.config.js) say it:
 * `{ count: '9 modules' | '4 tutorials', hours }`, or null while either number is unknown (a course
 * announced before its lessons are written): no line rather than "undefined modules".
 */
export function courseSize(c) {
  const count = c.modules > 0 ? `${c.modules} modules` : c.tutorials > 0 ? `${c.tutorials} tutorials` : null;
  return count && c.hours > 0 ? { count, hours: c.hours } : null;
}
