// Tutorial 7 of Working with AI: Nonprofit and Development Edition: the core's show-it piece
// (../../working-with-ai/tutorials/06-make-the-case.js), renumbered to come after the edition's
// own sector tutorial (06-grants-donors-and-reports.js, Tutorial 6). Same file name as the
// core's; never edit the core file for the edition: swap a step here by its core id instead.
//
// Swaps only where the examples need them: the core's worked case (Theo at the made-up Merrowind
// Foundation, summarizing grantee progress reports) is already a nonprofit example, so its read,
// answer, spot and rewrite steps stay as they are. The ticket, a clinic group's billing office
// with patient details, becomes a made-up children's charity's supporter care team drafting first
// replies to supporters' questions about their regular gifts (no tax or gift-aid questions: no tax
// advice). Build it adds the sector tutorial to the "finished the course" line and the template
// names this edition and Tutorial 7.
//
// No outside facts (the core has none either). Every organization and person here is made up and
// labelled so. No figure is quoted by the swapped steps, so FACTS is the core's.
import core, { FACTS as CORE_FACTS } from '../../working-with-ai/tutorials/06-make-the-case';
import { editionOf } from '../../../shared/edition';

const MADE_UP = '*The organizations, people and figures in this example are made up for practice.*';

const coreStep = (id) => core.steps.find((s) => s.id === id);
const swapText = (text, pairs) => pairs.reduce((t, [from, to]) => {
  if (!t.includes(from)) throw new Error(`06-make-the-case edition: "${from}" not found`);
  return t.replace(from, to);
}, text);

export const FACTS = CORE_FACTS;

const ORG = 'Tellbrook Children\'s Fund';
const MANAGER = 'Oonagh';

const ticket = {
  id: 'ticket',
  kind: 'scenario',
  title: 'Work ticket: your manager reads the case',
  minutes: 8,
  body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
  ticket: `**From:** ${MANAGER}, manager of the supporter care team at the ${ORG} (a made-up children's charity)\n\n"I read your one-page case for using our approved AI tool to draft first replies to supporters' questions about their regular gifts: changing the amount or the date, pausing a gift, updating an address. Walk me through it on Thursday. I'll have questions."`,
  start: 'numbers',
  nodes: {
    numbers: {
      text: `${MANAGER} opens with: "Where does your time saving come from?"`,
      choices: [
        { label: 'The tool\'s maker says it saves most of the time on email', explain: 'A maker\'s claim is not a measurement of your team\'s replies, and you can\'t explain how it was worked out. Use your own figures.' },
        { label: 'Say it is obvious: the AI writes much faster than we do', explain: 'Writing speed is not the task. The reply still has to be checked, and the check takes time. "Obvious" is not evidence.' },
        { label: 'Show your own timing: ten replies the usual way, then ten made-up practice questions with the AI draft and your full check, clock running for both', to: 'jobs', explain: 'Your own figures, measured the same way both times, with the check counted. She can ask how you got every number.' },
      ],
    },
    jobs: {
      text: '"Good. So if it\'s that much faster, could we stop asking volunteers to help with the inbox on Wednesdays?"',
      choices: [
        { label: 'Yes: the AI can take over what the volunteers do', explain: 'Ten practice replies can\'t show that, and the case is about a task, not about people. Promising to replace volunteers turns a small, safe pilot into a decision about people who give their time.' },
        { label: 'Say the pilot measures time per reply, not who helps: the saved time goes to the supporters still waiting for an answer, and decisions about staff and volunteer roles are hers, on far more than a month of figures', to: 'data', explain: 'Honest about what the pilot can show, and clear about who decides about people.' },
      ],
    },
    data: {
      text: '"Supporters\' emails are full of names, addresses and bank details. How is that safe?"',
      choices: [
        { label: 'The tool is secure: you asked it, and it said so', explain: 'A tool saying it is safe is a claim, not a policy. The answer comes from the organization\'s rules and the people who own them.' },
        { label: 'Only the approved tool; names, addresses, bank details and gift amounts are replaced with placeholders before anything goes in, as the data policy says; and you have asked the data protection lead to confirm before the pilot starts', to: 'scale', explain: 'The approved tool, what goes in and what never does, and the person who confirms it. Her second fear is answered.' },
      ],
    },
    scale: {
      text: '"Fine. Then let\'s roll it out to all twelve people in the supporter care team next week."',
      choices: [
        { label: 'Agree: everyone starts on Monday', to: 'too-wide' },
        { label: 'Suggest two people for one month, every reply checked before it is sent, the minutes and corrections tracked, a stop rule agreed now, and a review with her at the end', to: 'done', explain: 'Small, checked and measured: a pilot that can teach the team something, and stop if it should.' },
      ],
    },
    'too-wide': {
      text: 'In the first week, twelve people use the tool in twelve ways. Two paste a supporter\'s full bank details before anyone has shown them the placeholders, and nobody is counting minutes or corrections, so at the end of the month nobody can say whether it helped. Start the ticket again and keep the pilot small.',
      end: 'retry',
    },
    done: {
      text: `${MANAGER} agrees to a one-month pilot with two people, signs off the stop rule, and puts the review in her calendar. **What made it work:** your own measurements, the check counted in the time, the supporters' details kept out, the decisions about people left with her, and a pilot small enough to say yes to.`,
      end: true,
    },
  },
};

const coreBuild = coreStep('build-it');
const buildIt = {
  ...coreBuild,
  body: swapText(coreBuild.body, [
    ['how to keep a person in charge and private information out, and now how to show your manager',
      'how to keep a person in charge and private information out, how to use it for grants, donor letters and reports without inventing a fact or a story, and now how to show your manager'],
  ]),
  downloads: coreBuild.downloads.map((d) => ({
    ...d,
    content: () => swapText(d.content(), [
      ['(Working with AI to Level Up Your Career, Tutorial 6)', '(Working with AI: Nonprofit and Development Edition, Tutorial 7)'],
    ]),
  })),
};

export default editionOf(core, {
  number: 7,
  replace: {
    ticket,
    'build-it': buildIt,
  },
});
