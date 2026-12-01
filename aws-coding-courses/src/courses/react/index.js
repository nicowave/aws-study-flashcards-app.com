// React for AWS: react.aws-study-flashcards-app.com (react.levelupstudyhub.com
// once that name exists; see docs/launch-react.md). Not live yet: the hub and
// every course footer show it as coming soon (live: false).
//
// Start here, the free Tutorial 1 (a first component), Tutorial 2 (the
// flashcard page as components) and Tutorial 3 (data from an API). Tutorials 4
// and 5 (forms and Cognito sign-in, shipping it to AWS) come in their own pull
// requests. The outline in docs/courses-roadmap.md ("React for AWS") numbers
// them 3 and 4: the numbers here are one higher because the free
// first-component tutorial stayed.
// Update the copy below (outcomes,
// FAQ, pricingLede, hours) as they land. Drop the 'unlock.allTutorials' label
// once every planned tutorial is published: until then the default ("All 1
// tutorials, including ...") would read as if the course were complete.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import startHere from '../../shared/startHere';
import { pricingFaq } from '../../shared/pricingFaq';
import firstComponent from './tutorials/01-first-component';
import flashcardComponents from './tutorials/02-flashcard-components';
import dataFromApi from './tutorials/03-data-from-api';

const course = {
  ...meta,
  mark: 'JSX',
  accent: '#5ccfe6',
  eyebrow: 'Coding course · React',
  headline: 'Build the page once, as components.',
  lede: 'React for AWS takes the JavaScript you already write and turns it into the way most front-end teams build today: components, props and state, data from an API with honest loading and error states, sign-in with Amazon Cognito, and an app hosted on AWS. You practice with real React 19 in your browser, then build each project on your own AWS account.',
  heroNote: 'Start here and Tutorial 1 are free. Real React 19 runs in your browser, with the same error messages you would see in your own app.',
  heroTerminal: `$ npm run dev
  ➜  Local:   http://localhost:5173/

App.jsx: <Card front="What is Amazon S3?" />
App.jsx: <Card front="What is AWS Lambda?" />

$ npm run build
✓ built in 1.40s

$ aws s3 sync dist/ s3://my-flashcards-site
upload: dist/index.html to s3://my-flashcards-site/index.html`,
  outcomes: [
    'Write components with **JSX**, pass them data with props, and split a page into pieces you can reuse',
    'Keep what changes in **state**, and update the page by changing state instead of the page itself',
    'Load data from an API with **effects**, and show loading and error states a user can trust',
    'Read React\'s error messages and fix the bug they point at',
    'Add sign-in with **Amazon Cognito**, and keep pages for signed-in users only',
    'Build the app and host it on **AWS**, with the cache and routing rules a single-page app needs',
  ],
  // More tutorials are on the way: name the ones published, and say the rest follow
  labels: {
    'unlock.allTutorials': (count, titles) => `${titles}, and the next tutorials as each one is published`,
  },
  pricingLede: 'Every tutorial with every practice task, quiz, flashcard deck and real-AWS project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know JavaScript first?', a: 'Yes. React is JavaScript, so you should be able to write functions, work with arrays and objects, and call an API with `fetch`. The [JavaScript course](https://js.aws-study-flashcards-app.com) teaches exactly that. TypeScript helps but isn\'t required.' },
    { q: 'Is it the real React?', a: 'Yes: React 19 runs in your browser, the development build, so you see the same warnings and error messages as in your own app. Your files are laid out the way a new Vite project lays them out. The only pretend parts are the APIs your pages call.' },
    { q: 'Do I need an AWS account?', a: 'Not to start. The **Build it** steps use your own AWS account, and *Start here* shows how to set one up with a budget alert.' },
    pricingFaq(),
    { q: 'Is this an official AWS course?', a: 'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. AWS is a trademark of Amazon.com, Inc.' },
  ],
  afterCourse: `**Next steps:**
- Put the app on GitHub, with its address on AWS in the README: it shows you can ship, not just code.
- Practice for the exam with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, firstComponent, flashcardComponents, dataFromApi],
};

export default course;
