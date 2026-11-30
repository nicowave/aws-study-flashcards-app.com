// TypeScript for AWS: typescript.levelupstudyhub.com
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import startHere from '../../shared/startHere';
import { pricingFaq } from '../../shared/pricingFaq';
import bugProofFlashcards from './tutorials/01-bug-proof-flashcards';
import awsCliTool from './tutorials/02-aws-cli-tool';
import deployWithCode from './tutorials/03-deploy-with-code';
import typedApi from './tutorials/04-typed-api';
import testTheStack from './tutorials/05-test-the-stack';
import eventsAndQueues from './tutorials/06-events-and-queues';

const course = {
  ...meta,
  mark: 'TS',
  accent: '#93a8f4',
  eyebrow: 'Coding course · TypeScript',
  headline: 'Catch the bug before your users do.',
  lede: 'TypeScript for AWS is JavaScript with safety rails, and it\'s what most cloud teams and the AWS Cloud Development Kit use. You\'ll make a page bug-proof, build a typed command-line tool on the AWS SDK, describe a whole app as code so one command deploys it and every push to GitHub updates it, build an API whose types hold from the browser to the database, write the tests that check the infrastructure before it\'s deployed, and connect two functions through a queue with one set of event types both sides share.',
  heroNote: 'Start here and Tutorial 1 are free. The real TypeScript compiler runs in your browser, in strict mode, so you see every error the way your editor would.',
  heroTerminal: `$ npx tsc
app.ts: error TS2551: Property 'fornt' does not
  exist on type 'Card'. Did you mean 'front'?

$ ops usage team-assets
team-assets: 2,350 objects, 4.8 MB

$ npx cdk deploy
✅  StudyTracker

$ npx tsc
client.ts: error TS2339: Property 'index' does
  not exist on type 'SavedProgress'.

$ npm test
✖ prod keeps its AWS::DynamoDB::Table

$ npx tsc
consumer.ts: error TS2322: Type 'EventOf<"badge.earned">'
  is not assignable to type 'never'.`,
  outcomes: [
    'Use types, interfaces, union types and generics, and read compiler errors with confidence',
    'Turn on strict mode and fix the bugs it finds: undefined values, wrong property names, missing cases',
    'Build a typed command-line tool on the **AWS SDK for JavaScript v3**, with clear errors and help text',
    'Describe infrastructure as code with the **AWS Cloud Development Kit**: DynamoDB, Lambda, API Gateway, Cognito',
    'Deploy with one command, and on every push with **GitHub Actions**, using short-lived credentials',
    'Read the CloudFormation template your code produces, and know what each resource does',
    'Write a typed **Lambda** API: checked request bodies, failures as data, and a typed layer over **DynamoDB**',
    'Share one set of types between the page and the function, so a renamed field is a compiler error on both sides',
    'Test the infrastructure before it\'s deployed with **aws-cdk-lib/assertions**: private buckets, the right table keys, data kept in production, least-privilege permissions, every route behind sign-in',
    'Run those tests and a unit test of the handler on every push, so a failing test stops the deploy',
    'Share one event catalogue between two functions with `as const` and `satisfies`, so a producer can\'t send, and a consumer can\'t forget, a kind of event',
    'Connect two Lambda functions with **Amazon SQS**: batches, partial batch responses, a dead-letter queue, all defined in the CDK with least-privilege grants',
  ],
  pricingLede: 'All six tutorials with every practice task, quiz, flashcard deck and real-AWS project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.',
  faq: [
    { q: 'Do I need to know JavaScript first?', a: 'It helps a lot. TypeScript is JavaScript plus types, so the [JavaScript course](https://js.aws-study-flashcards-app.com) is the best start. If you\'ve written some JavaScript before, you\'re ready.' },
    { q: 'Is it the real TypeScript compiler?', a: 'Yes: TypeScript 6 runs in your browser in strict mode, with the same error messages as your editor. The only pretend parts are the AWS account and the AWS Cloud Development Kit, which produces a real-looking CloudFormation template without deploying anything.' },
    { q: 'Do I need an AWS account?', a: 'Not to start. The **Build it** steps of Tutorials 2, 3, 4 and 6 use your own AWS account (Tutorial 5\'s tests run on your computer and on GitHub, without one), and *Start here* shows how to set one up with a budget alert. Tutorial 1\'s project runs on your own computer.' },
    { q: 'Will the real AWS projects cost money?', a: 'Almost nothing: a few cents at most. Each **Build it** step says what it uses and what that costs, and ends with a cleanup that removes what it made. GitHub Actions is free for public repositories.' },
    { q: 'Does this help with the AWS Certified Developer – Associate exam?', a: 'Yes: the deployment part (infrastructure as code, CloudFormation, CI/CD pipelines, least-privilege permissions), the development part (Lambda functions behind API Gateway, DynamoDB reads and writes, the AWS SDK), testing (unit tests, test events, infrastructure tests in a pipeline) and decoupling (Amazon SQS, dead-letter queues, Lambda event sources). Tutorials 2 to 6 each end with exam tips. Pair it with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).' },
    pricingFaq(),
    { q: 'Is this an official AWS course?', a: 'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. AWS is a trademark of Amazon.com, Inc.' },
  ],
  afterCourse: `**Next steps:**
- Put the CDK app on GitHub with its deploy workflow: it shows you can ship, not just code.
- Add the typed API from Tutorial 4 to the same repository, with \`npx tsc\` and Tutorial 5's tests as steps in the workflow, so neither a broken contract nor a permission wider than the function needs can be deployed.
- Let the API from Tutorial 4 call \`publish()\` from Tutorial 6 when a deck is finished, and add an alarm on the dead-letter queue, so a poison message reaches a person, not just a queue.
- Practice for the exam with the [Developer Associate study game](https://developer.aws-study-flashcards-app.com).
- You've finished all four coding courses (Bash, Python, JavaScript and TypeScript). Book the AWS Certified Developer – Associate when your practice scores are steady above 80%.`,
  siblings: siblingsOf(meta.id),
  tutorials: [startHere, bugProofFlashcards, awsCliTool, deployWithCode, typedApi, testTheStack, eventsAndQueues],
};

export default course;
