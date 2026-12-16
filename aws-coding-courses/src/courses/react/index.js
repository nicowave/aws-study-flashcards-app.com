// React for AWS: react.levelupstudyhub.com (new name only, owner 2026-12-12;
// see docs/launch-react.md). Not live yet: the hub and
// every course footer show it as coming soon (live: false).
//
// Start here, the free Tutorial 1 (a first component), Tutorial 2 (the
// flashcard page as components), Tutorial 3 (data from an API), Tutorial 4
// (forms, sign-in with Cognito and protected pages), Tutorial 5 (shipping it
// to AWS: routes, S3 and CloudFront, a deploy pipeline) and Tutorial 6 (a PDF
// copy that breaks the page's icons, fixed from a git worktree; added after
// launch, owner's yes 2026-12-16): every planned tutorial, so the unlock card
// uses the default "All N tutorials, including ..." line.
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import startHere from '../../shared/startHere';
import { pricingFaq } from '../../shared/pricingFaq';
import firstComponent from './tutorials/01-first-component';
import flashcardComponents from './tutorials/02-flashcard-components';
import dataFromApi from './tutorials/03-data-from-api';
import signIn from './tutorials/04-sign-in';
import shipIt from './tutorials/05-ship-it';
import fixThePdfCopy from './tutorials/06-fix-the-pdf-copy';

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
    'Give every page its own address, and host the app on **AWS** (S3 and CloudFront) with the cache and routing rules a single-page app needs',
    'Deploy it on every push with **GitHub Actions**, signed in to AWS with OpenID Connect: no keys anywhere',
    'Find why a PDF copy breaks what the page shows (**icon fonts**, CSS priority and `:not()`), prove it with **pdftotext**, and ship the fix from a **git worktree**, with no redeploy for tool-only changes',
  ],
  pricingLede: 'Every tutorial with every practice task, quiz, flashcard deck and real-AWS project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know JavaScript first?', a: 'Yes. React is JavaScript, so you should be able to write functions, work with arrays and objects, and call an API with `fetch`. The [JavaScript course](https://js.aws-study-flashcards-app.com) teaches exactly that. TypeScript helps but isn\'t required.' },
    { q: 'Is it the real React?', a: 'Yes: React 19 runs in your browser, the development build, so you see the same warnings and error messages as in your own app. Your files are laid out the way a new Vite project lays them out. The only pretend parts are the APIs your pages call, the preview\'s address bar, and the AWS account the deploy steps practise on.' },
    { q: 'Do I need an AWS account?', a: 'Not to start. The **Build it** steps use your own AWS account, and *Start here* shows how to set one up with a budget alert.' },
    pricingFaq(),
    { q: 'Is this an official AWS course?', a: 'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. AWS is a trademark of Amazon.com, Inc.' },
  ],
  afterCourse: `**Next steps:**
- Put the app's address on AWS in its repository's README: it shows you can ship, not just code.
- Give it a domain of your own: an alternate domain name on the CloudFront distribution, with a certificate from AWS Certificate Manager.
- Practice for the exam with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, firstComponent, flashcardComponents, dataFromApi, signIn, shipIt, fixThePdfCopy],
};

export default course;
