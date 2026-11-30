// THROWAWAY: React runtime feasibility trial. Not in COURSE_SITES, courses.test.js or deploy.sh.
import meta from './meta.json';
import trial from './tutorials/01-react-trial';

const course = {
  ...meta,
  mark: 'R',
  accent: '#61dafb',
  eyebrow: 'Trial · React',
  headline: 'React trial',
  lede: 'Throwaway prototype of a React practice runtime.',
  heroNote: '',
  heroTerminal: '$ npm run dev',
  outcomes: ['Trial only'],
  pricingLede: '',
  faq: [],
  afterCourse: '',
  siblings: [],
  tutorials: [trial],
};

export default course;
