// Tutorial 2: learn with AI without fooling yourself. A tutor, not an answer machine
// (automation bias and over-reliance, and the opposite mistake: refusing a useful tool);
// four moves (explain at my level, explain it back, quiz me, check the source); what an
// official source is and how to check an explanation against it; how to study any
// Level Up course with AI as a tutor. Practice: write a tutor request, check an AI
// tutor's explanation of the median (a wrong fact, an authority with no source, and an
// offer to do the thinking for you), recompute its figures, explain Tutorial 1's
// training cutoff back in your own words, a work ticket about learning a new team's
// rules by Thursday, a quiz and flashcards. Build it: a study session with the learner's
// approved tool on a made-up or public topic, logged in a downloadable study log.
//
// Facts read on 2026-12-10 (cited in each step's sources):
// - NIST AI 600-1 (July 2024), section 2.7 Human-AI Configuration, read through
//   Firecrawl: "humans may over-rely on GAI systems or may unjustifiably perceive GAI
//   content to be of higher quality than that produced by other sources. This
//   phenomenon is an example of automation bias, or excessive deference to automated
//   systems"; also "human experts may be unnecessarily 'averse' to GAI systems, and thus
//   deprive themselves or others of GAI's beneficial uses". Section 2.8: high-integrity
//   information "distinguishes fact from fiction, opinion, and inference; acknowledges
//   uncertainties" and "can be linked to the original source(s) with appropriate
//   evidence".
// - OWASP Gen AI Security Project, LLM09:2025 Misinformation: overreliance "occurs when
//   users place excessive trust in LLM-generated content, failing to verify its
//   accuracy"; under Training and Education: "the importance of independent
//   verification of generated content, and the need for critical thinking", and
//   "domain-specific training to ensure users can effectively evaluate LLM outputs
//   within their field of expertise"; Cross-Verification: "cross-check LLM outputs with
//   trusted external sources".
// - Claude Docs, Reduce hallucinations: give the model permission to say "I don't
//   know"; ask for word-for-word quotes; "Verify with citations": have it cite quotes
//   and sources for each claim, and retract a claim it can't support with a quote.
// Re-read them when editing this tutorial.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site.
// Everything this tutorial needs is in this file (sector editions import it as is).

const READ = '2026-12-10';
const SRC = {
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
  hallucinations: { title: 'Claude Docs: Reduce hallucinations', url: 'https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations', checked: READ },
};

const MADE_UP = '*The organization, people and figures in this example are made up for practice.*';

// The AI tutor's example: call lengths at a made-up support desk, in minutes
const CALLS = [4, 6, 7, 9, 44];
const EXTRA_CALL = 5; // a sixth call, for the even-count question
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const SIX_CALLS = [...CALLS, EXTRA_CALL];

export const FACTS = {
  calls: CALLS,
  callsTotal: sum(CALLS), // 70
  callsMean: mean(CALLS), // 14
  callsMedian: median(CALLS), // 7
  tutorMidRange: (Math.min(...CALLS) + Math.max(...CALLS)) / 2, // 24: the tutor's wrong "median"
  callsAboveMean: CALLS.filter((c) => c > mean(CALLS)).length, // 1
  extraCall: EXTRA_CALL,
  sixMedian: median(SIX_CALLS), // 6.5
  sixMean: mean(SIX_CALLS), // 12.5
  // The made-up reporting guide in the ticket, and the AI's wrong figure
  receiptYearsGuide: 7,
  receiptYearsAi: 3,
};

const callList = CALLS.join(', ');

// The Build it download: a study log, kept as evidence for the use case in Tutorial 6
const STUDY_LOG = `MY AI STUDY LOG
(Keep it private: it is for you. Use made-up or public topics only.)

Date: ____________
Topic I studied: ______________________________________________
The official source I checked against (title and link):
   ______________________________________________

1. My tutor request (what I typed):
   ______________________________________________

2. The idea in my own words, written without looking:
   ______________________________________________

3. Gaps the tool pointed out, and what I changed:
   ______________________________________________

4. Quiz: questions asked ____  answered right without looking ____
   What I got wrong, and the right answer:
   ______________________________________________

5. Two claims I checked against the source:
   Claim 1: ____________________  Matched?  yes / no / not in the source
   Claim 2: ____________________  Matched?  yes / no / not in the source

6. Anything the tool got wrong or could not source:
   ______________________________________________

7. What I will ask a person about:
   ______________________________________________

My rule: AI explains and quizzes. I do the thinking. The source decides.
`;

export const LEARN_WITH_AI_DOWNLOADS = [{ filename: 'my-ai-study-log.txt', label: 'my-ai-study-log.txt', content: () => STUDY_LOG }];

const learnWithAi = {
  slug: 'learn-with-ai',
  number: 2,
  title: 'Learn with AI without fooling yourself',
  situation: 'You need to get up to speed on something new: a rule, a tool, a topic in a course. An AI tool can explain anything in seconds. You want to actually learn it, not just feel as if you did.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['AI as a tutor', 'explaining it back', 'quizzing yourself', 'checking an explanation against its source'],
  aws: [],
  overview: 'Use an AI tool as a tutor, not an answer machine: ask for an explanation at your level, explain it back, let it quiz you, and check what it says against the official source. Then use the same routine on any Level Up course.',
  steps: [
    {
      id: 'tutor-not-answer-machine',
      kind: 'read',
      title: 'A tutor, not an answer machine',
      minutes: 6,
      body: `When you need to learn something new, there are two ways to use an AI tool.

**1. Hand it the work.** "Write the report." "Answer the quiz." "Tell me what the rule says so I don't have to read it." It is fast today. Tomorrow you know no more than before, and you can't tell when the tool is wrong.

**2. Make it your tutor.** A **tutor** is someone who explains, asks you questions and corrects you, so that *you* end up able to do it. The tool explains; **you do the thinking**.

This tutorial is about the second way. Here is why it matters at work.

**You can only check what you understand.** Tutorial 1 showed that an AI answer is a prediction that can be confidently wrong. Spotting the wrong line takes knowing the subject. OWASP, a nonprofit that writes security guidance, recommends training people in their own field so they can judge AI answers there, and stresses independent checking and critical thinking.

**Clear is not the same as correct.** An AI explanation is usually smooth and well organized. That makes it easy to trust too much. The US National Institute of Standards and Technology (NIST) warns that people may **over-rely** on AI tools, or judge AI-written content to be better than other sources without good reason. NIST calls this **automation bias**: too much deference to an automated system. OWASP calls it **overreliance**: trusting AI content without checking it.

**Feeling you understand is not the same as understanding.** Reading a clear explanation can feel like learning. The test is simple: close the window and explain it yourself. If you can't, you haven't learned it yet.

**The opposite mistake is real too.** NIST also notes that experts can be unnecessarily wary of AI tools and miss what they are good for. A tool that explains a hard idea five different ways, at midnight, without getting tired, is a good tutor. You only need to use it like one.

The next step gives you four moves that turn any AI tool into a tutor.`,
      sources: [SRC.nist, SRC.owasp],
    },
    {
      id: 'four-moves',
      kind: 'read',
      title: 'Four moves that turn the tool into a tutor',
      minutes: 6,
      body: `Use these four moves whenever you learn something with AI. They work for a policy, a software feature, a statistics idea or a lesson in a course.

**1. Ask for an explanation at your level.**
Tell the tool who you are and what you already know: *"I'm new to budgeting and I work in a small nonprofit."* Ask for **plain words and one example** from your kind of work. Use made-up details in the example, never real customers or colleagues. Ask it to **say when it isn't sure**: giving the tool permission to answer "I don't know" can sharply cut made-up answers.

**2. Explain it back in your own words.**
Close the explanation, then write the idea yourself, as if to a colleague. Paste your version and ask: *"What did I get wrong or leave out?"* This shows you, and the tool, where the gaps are. Its feedback can be wrong too, so use it as a hint, not a verdict.

**3. Ask it to quiz you.**
*"Ask me three questions, one at a time. Wait for my answer before you correct me."* Answer **before** you look anything up. Questions that ask you to apply the idea to a new case ("what happens if...") teach more than questions that ask you to repeat a definition.

**4. Check it against the official source.**
Ask the tool which source each key point comes from, and to **quote** it word for word. Then open the source yourself and find the quote. Where the tool and the source disagree, **the source wins**. More on this in a later step.

**Two habits around the moves:**
- **Keep your own notes**, in your own words, with the source next to each point. Notes copied from the AI are its words, not your understanding.
- **Do the practice yourself.** When a course gives you an exercise, the exercise is where the learning happens. Asking the AI to do it for you skips exactly the part that works.

**What a tutor request looks like.** Compare *"Explain budgets to me"* with: *"I'm new to budgeting. Explain what a budget variance is in plain words, with one example from a small office. Then quiz me with two questions, one at a time. Tell me which official source I can check, and say so if you're not sure."* The second one asks for teaching, not just text.`,
      sources: [SRC.hallucinations],
    },
    {
      id: 'tutor-request',
      kind: 'rewrite',
      title: 'Write it: turn "explain it to me" into a tutor request',
      minutes: 6,
      body: 'You are studying the median for a data course. The request below gets you a paragraph to read, and nothing more. Rewrite it as a tutor request.',
      target: 'en',
      source: 'Explain the median to me.',
      task: `Write a request of two to five sentences that:
- says **your level** (for example, that you are new to statistics);
- asks for **an example** from your kind of work;
- asks the tool to **quiz you**, or to check your explanation in your own words;
- asks which **source** you can check it against;
- tells the tool it may say it is **not sure**.`,
      minWords: 25,
      mustUse: [
        { any: ['new to', 'i am new', 'i\'m new', 'beginner*', 'novice', 'never studied', 'no background', 'no experience', 'little experience', 'not familiar', 'unfamiliar', 'not an expert', 'just started', 'just starting', 'first time', 'plain words', 'plain english', 'simple words', 'simple terms', 'simply', 'my level', 'not technical', 'non-technical', 'basic*'], label: 'your level' },
        { any: ['example*', 'for instance', 'e.g', 'case from', 'scenario'], label: 'an example from your work' },
        { any: ['quiz*', 'test me', 'ask me', 'question me', 'questions', 'my own words', 'explain it back', 'explain back', 'check my understanding', 'check my explanation', 'check that i understand', 'correct me'], label: 'a quiz, or a check of your own explanation' },
        { any: ['source*', 'cite*', 'citation*', 'official', 'reference*', 'documentation', 'where it says', 'quote*', 'link*', 'evidence'], label: 'the source to check against' },
        { any: ['not sure', 'unsure', 'uncertain*', 'don\'t know', 'do not know', 'doesn\'t know', 'say so', 'admit*', 'not certain', 'not confident', 'guess*'], label: 'permission to say it is not sure' },
      ],
      // Only phrases that ask for the work itself: a good request often says "don't just give
      // me the answer", and the check can't tell a "don't" from a "do"
      avoid: [
        { any: ['do my homework', 'answer the quiz for me', 'do the quiz for me', 'take the quiz for me', 'write my report', 'write the report for me'], why: 'A tutor request asks to be taught, not for the work to be done for you.' },
      ],
      model: 'I\'m new to statistics and I\'m studying a data course. Explain what a median is in plain words, with one example from office work. Then quiz me with three questions, one at a time, and wait for my answer before you correct me. Tell me which official source I can check your explanation against, and if you\'re not sure about something, say so.',
    },
    {
      id: 'check-against-source',
      kind: 'read',
      title: 'Check the explanation against the official source',
      minutes: 6,
      body: `An **official source** is the document that actually decides the answer: the original, not someone's summary of it. Which one depends on what you are learning:

- **Your organization's rules** (expenses, leave, data handling): your organization's own policy, on its intranet or in its handbook.
- **Rules from outside** (a tax deadline, a grant condition, a safety rule): the issuing body's own page or document. Your organization's legal or compliance team interprets them; this course is not legal advice.
- **A software tool or cloud service**: the maker's official documentation.
- **A course**: the lesson text, and the sources it cites. In this course, a step that states outside facts lists them under the step, with the date they were read.

NIST describes information you can trust (it calls it "high-integrity" information) as information that separates fact from opinion, admits uncertainty, and **can be linked to its original source**. Use that as your test for any AI explanation.

**How to check, in four steps:**
1. **Ask for quotes.** *"For each key point, quote the source word for word and say where it is."* Asking a tool to back each claim with a quote, and to drop any claim it can't support, makes its answer easier to check.
2. **Open the source yourself.** Find each quote. A quote that isn't there, or a section number that says something else, is a made-up answer.
3. **Check the parts that matter most:** definitions, numbers, steps in a process, and the words **always** and **never**, which are often where an explanation goes too far.
4. **Decide.** Where the explanation and the source disagree, the source wins. Where the source is unclear, ask a person who knows: a colleague, the policy owner, the course's own text.

**Warning signs in an explanation:**
- **No source at all**, for a claim you would need to rely on.
- **A vague authority**: "experts agree", "every textbook says", "it is standard practice". These sound like sources but name nothing you can open.
- **A source you can't find**, or one that exists but doesn't say what the tool claims.
- **"You don't need to check this."** You always may, and for anything that matters, you should.

OWASP's advice for anyone using AI answers is the same: cross-check them with trusted sources outside the tool.`,
      sources: [SRC.nist, SRC.hallucinations, SRC.owasp],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a tutor explains the median',
      minutes: 8,
      body: `A learner asked an AI tool to explain the **median**, with an example of call lengths at a support desk: ${callList} minutes.

${MADE_UP}`,
      task: `Here is the AI tutor's answer, **written in advance for this lesson**. It reads clearly and sounds sure throughout. **Three lines are wrong**: one gets a fact wrong, one leans on an authority you can't check, and one offers to do your thinking for you. Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact wrong', 'Claims an authority with no source you can check', 'Does your thinking for you'],
      lines: [
        { text: `Good question. The mean is the total divided by the number of values: here ${FACTS.callsTotal} ÷ ${CALLS.length} = ${FACTS.callsMean} minutes.` },
        { text: 'The median is the middle value once the values are sorted from smallest to largest.' },
        { text: `To find it, add the smallest and the largest value and halve the result: (${Math.min(...CALLS)} + ${Math.max(...CALLS)}) ÷ 2 = ${FACTS.tutorMidRange} minutes.`, wrong: true, reason: 0, explain: `That is the midpoint of the range, not the median. Sorted, the calls are ${callList}: the middle one is ${FACTS.callsMedian} minutes. The line even contradicts the one before it, which is one way a made-up step can give itself away.` },
        { text: `One very long call pulls the mean up, so here the mean is higher than ${CALLS.length - FACTS.callsAboveMean} of the ${CALLS.length} calls.` },
        { text: 'With an even number of values, the median is halfway between the two middle ones.' },
        { text: 'Every statistics textbook and every official statistics office uses the median for this kind of data, so you can take that as settled.', wrong: true, reason: 1, explain: '"Every textbook" and "every office" name nothing you can open, and "take that as settled" asks you not to look. Which figure to report depends on the question; a real source would say so, and you could read it.' },
        { text: 'You don\'t need to work through an example yourself: memorize this summary and you\'re ready for the quiz.', wrong: true, reason: 2, explain: 'Working an example yourself is how the idea sticks, and it is how you would have caught the wrong median above. A good tutor gives you the example to do, not the summary to memorize.' },
        { text: 'Want me to quiz you? I\'ll ask one question at a time and wait for your answer.' },
      ],
      success: 'The wrong fact sat right after a correct definition, and the "every textbook" line sounded like reassurance. A clear, friendly explanation is still a claim to check. Next, work out the right figures yourself.',
    },
    {
      id: 'check-the-numbers',
      kind: 'answer',
      title: 'Work it out: check the tutor\'s figures yourself',
      minutes: 6,
      body: `The support desk's call lengths, in minutes: **${callList}**.

${MADE_UP}`,
      questions: [
        {
          q: 'What is the **median** call length, in minutes?',
          answer: FACTS.callsMedian,
          unit: 'minutes',
          hint: 'Sort the values and take the middle one. There are five, so it is the third.',
          explain: `${FACTS.callsMedian}. Sorted: ${callList}. The middle (third) value is ${FACTS.callsMedian}. The tutor's ${FACTS.tutorMidRange} was the midpoint of the range.`,
        },
        {
          q: `The mean is ${FACTS.callsMean} minutes. How many of the ${CALLS.length} calls are **longer than the mean**?`,
          answer: FACTS.callsAboveMean,
          unit: 'calls',
          explain: `${FACTS.callsAboveMean}: only the ${Math.max(...CALLS)}-minute call. One long call pulls the mean above almost every value, which is why the median often describes a typical call better.`,
        },
        {
          q: `A sixth call of **${EXTRA_CALL} minutes** comes in. What is the **median** of the six calls now?`,
          answer: FACTS.sixMedian,
          tolerance: 0.01,
          unit: 'minutes',
          hint: 'With six values there are two in the middle. Take the number halfway between them.',
          explain: `${FACTS.sixMedian}. Sorted: ${[...SIX_CALLS].sort((a, b) => a - b).join(', ')}. The two middle values are 6 and 7, and halfway between them is ${FACTS.sixMedian}.`,
        },
        {
          q: 'And the **mean** of the six calls?',
          answer: FACTS.sixMean,
          tolerance: 0.01,
          unit: 'minutes',
          hint: 'Add all six and divide by 6.',
          explain: `${FACTS.sixMean}. The total is ${sum(SIX_CALLS)}, and ${sum(SIX_CALLS)} ÷ 6 = ${FACTS.sixMean}.`,
        },
      ],
    },
    {
      id: 'study-a-course',
      kind: 'read',
      title: 'Study any Level Up course with AI as your tutor',
      minutes: 5,
      body: `You can use the four moves on any course, this one included. Here is a routine for one lesson.

1. **Read the lesson first, yourself.** The AI tool helps you go deeper; it doesn't replace the first read.
2. **Explain the key idea back.** In your approved AI tool, write the lesson's main idea in your own words and ask what you got wrong or left out. You don't need to paste the lesson: your own words are what you are testing.
3. **Ask it to quiz you** on that idea, one question at a time, with a new case each time.
4. **Check any doubt against the lesson's sources.** In this course, a step that states outside facts lists its sources under the step, with the date they were read. The certification games link each question to the official documentation it comes from. Open those, not a summary of them.
5. **Do the practice steps yourself.** The check-the-AI steps, tickets and calculations are where the skill is built. Asking an AI to mark the wrong lines for you would only train the AI.
6. **Write down what you still don't understand**, and look for the answer in the lesson, its sources, or a person who knows the subject.

**What goes into the tool while you study:** the same rules as at work. Use the tool your employer approved, and only made-up or public information. A question about a concept ("what is a median?") needs no private details at all.

**When the tool and the lesson disagree,** check the lesson's source. Sometimes a lesson is out of date, and a source read recently settles it. Sometimes the tool is simply wrong. Either way, the source decides, not whichever explanation sounds better.`,
    },
    {
      id: 'explain-it-back',
      kind: 'rewrite',
      title: 'Write it: explain the training cutoff back in your own words',
      minutes: 6,
      body: 'This is move 2, explain it back, on an idea from Tutorial 1. A colleague asks you: *"Why did the AI tool give me last year\'s figure?"* Answer without looking back at the lesson.',
      target: 'en',
      task: `In two to four sentences, in your own words, explain:
- that the tool **learned** from training data;
- that this data **stops at a date** (the knowledge cutoff);
- that anything **after** that date may be missing;
- what to do about it (give it the source, or **check** the official page).`,
      minWords: 25,
      mustUse: [
        { any: ['train*', 'learned', 'learnt', 'learns', 'learning'], label: 'what it learned from (its training)' },
        { any: ['date', 'stops', 'stopped', 'ends', 'ended', 'up to', 'until', 'cutoff', 'cut-off', 'cut off', 'point in time'], label: 'that its training data stops at a date' },
        { any: ['after', 'newer', 'recent*', 'latest', 'since', 'changed', 'changes', 'new'], label: 'that later changes may be missing' },
        { any: ['check*', 'source*', 'give it', 'paste*', 'verify*', 'official', 'confirm*'], label: 'what to do about it' },
      ],
      // Not "database" or "looks it up": a right answer often says it doesn't do either
      avoid: [
        { any: ['knows everything', 'knows the latest', 'always up to date'], why: 'The tool doesn\'t look answers up or know everything: it predicts from what it learned before its cutoff.' },
      ],
      model: 'The AI tool learned from training data that stops at a date, its knowledge cutoff. Anything that changed after that date, like a new policy or a new price, may not be in what it learned, so it can give an old answer. For anything recent, give it the source or check the official page yourself.',
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: learn the reporting guide by Thursday',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**From:** Wen, grants manager at Brindlemoor Housing Association (a made-up organization)\n\n"Welcome to the team! By Thursday, please get comfortable with our funder reporting guide. On Friday you\'ll draft the quarterly report with me."',
      start: 'start',
      nodes: {
        start: {
          text: 'The guide is 40 pages long and dense. Your team has an approved AI tool. What do you do first?',
          choices: [
            { label: 'Ask the AI to write Friday\'s report now, so you can skip the guide', explain: 'Wen asked you to learn the rules. A report you can\'t check is a risk with your name on it, and on Friday you would know no more than today.' },
            { label: 'Paste the guide into a free AI app on your phone, which is quicker', explain: 'That is not the tool your organization approved, and the guide is an internal document. Rule 1 and rule 2 from Start here both apply.' },
            { label: 'Check your organization\'s AI rules: may this internal guide go into the approved tool?', to: 'rules', explain: 'The guide is an internal document. The rules decide whether it may go in, before anything else.' },
          ],
        },
        rules: {
          text: 'The AI page on the intranet says internal documents may go into the approved tool, but nothing with tenants\' names or details. The guide has none. What do you ask the tool?',
          choices: [
            { label: '"Tell me everything I need to know, so I don\'t have to read it."', explain: 'You would be trusting a summary you have nothing to check against, and learning very little. That is handing over the work, not being taught.' },
            { label: '"Explain the guide\'s main rules for someone new to grants, and name the section each one comes from."', to: 'explained', explain: 'Your level, plain words, and a section for every rule, so you can check each one.' },
          ],
        },
        explained: {
          text: `The tool explains five rules, each with a section number. One says: *"Receipts must be kept for ${FACTS.receiptYearsAi} years (section 4.2)."* What next?`,
          choices: [
            { label: 'Copy the five rules into your notes: each has a section number, so they are right', explain: 'A section number can be made up, or point to a section that says something else. It only helps once you open it.' },
            { label: 'Open section 4.2 of the guide and read it', to: 'check', explain: 'The section number is a claim. Check it.' },
          ],
        },
        check: {
          text: `Section 4.2 says receipts must be kept for **${FACTS.receiptYearsGuide} years**, not ${FACTS.receiptYearsAi}. The tool was wrong. What now?`,
          choices: [
            { label: 'Give up on AI for this: one wrong rule means it is useless', explain: 'One wrong line tells you to check every rule, not to throw the tool away. NIST notes people can be unnecessarily wary of AI tools and miss what they are good for.' },
            { label: `Fix your note to ${FACTS.receiptYearsGuide} years, then check the other four rules the same way`, to: 'explain-back', explain: 'Fix the claim from the source, then check the rest, because one made-up rule means there could be others.' },
          ],
        },
        'explain-back': {
          text: 'All five rules are checked against the guide, and one is fixed. It is Wednesday. How do you make sure you understand the rules, not just have notes about them?',
          choices: [
            { label: 'Read the AI\'s summary a few more times', explain: 'Rereading feels like learning, but it doesn\'t show whether you could use the rules on your own.' },
            { label: 'Explain the rules back in your own words, and ask the tool to quiz you on tricky cases, one at a time', to: 'thursday', explain: 'Explaining back and answering questions without looking show you exactly what you don\'t know yet.' },
          ],
        },
        thursday: {
          text: 'The quiz showed two cases you got wrong; you looked both up in the guide. Thursday, you meet Wen. What do you bring?',
          choices: [
            { label: 'Your own one-page notes with section numbers, the error you caught, and the two questions you still have', to: 'done' },
            { label: 'A message: "The AI quizzed me and says I\'m ready."', to: 'not-ready' },
          ],
        },
        'not-ready': {
          text: 'A quiz score from the tool is not proof of anything to Wen, and it hides what you checked and what you still don\'t know. Start the ticket again and bring something that shows your own understanding.',
          end: 'retry',
        },
        done: {
          text: `Wen goes through your notes and answers your two questions. On Friday you draft the report with her, and the receipt rule is right: ${FACTS.receiptYearsGuide} years. **What made it work:** the AI explained and quizzed you, the guide decided, and you did the thinking.`,
          end: true,
        },
      },
      sources: [SRC.nist],
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'What is the difference between using an AI tool as a **tutor** and as an **answer machine**?',
          options: [
            'A tutor is a paid version of the tool',
            'There is no difference: both give you the answer',
            'An answer machine is always wrong, and a tutor is always right',
            'A tutor explains, asks you questions and corrects you, so you end up able to do it yourself',
          ],
          answer: 3,
          explain: 'Same tool, different use. As a tutor it makes you do the thinking; as an answer machine it does the thinking for you, and you can\'t tell when it is wrong.',
        },
        {
          q: 'What does NIST call **automation bias**?',
          options: [
            'Too much deference to an automated system, such as trusting AI content more than it deserves',
            'A model that prefers some words over others',
            'Refusing to use any automated tool',
            'A setting that makes answers repeatable',
          ],
          answer: 0,
          explain: 'Automation bias is excessive deference to automation: treating AI content as better than other sources without good reason. Checking against the source is the cure.',
        },
        {
          q: 'You have read the AI\'s explanation and it all made sense. What is the best test of whether you learned it?',
          options: [
            'Read it again tomorrow',
            'Ask the tool whether you understood it',
            'Close the window and explain the idea yourself, then check it against the source',
            'Copy it into your notes',
          ],
          answer: 2,
          explain: 'Feeling you understand is not the same as understanding. Explaining it yourself, without looking, shows the gaps.',
        },
        {
          q: 'The tool says a rule comes from "section 4.2" of your policy. What does that tell you?',
          options: [
            'Where to look: open section 4.2 and check that it says what the tool claims',
            'That the rule is correct',
            'That the tool has read your whole policy',
            'Nothing useful: ignore section numbers',
          ],
          answer: 0,
          explain: 'A section number is a claim like any other. It is useful because it tells you exactly where to check.',
        },
        {
          q: 'Which of these is a **warning sign** in an AI explanation?',
          options: [
            'It quotes the source word for word',
            '"Every expert agrees, so there is no need to check this."',
            'It says it isn\'t sure about one point',
            'It asks you a question to check your understanding',
          ],
          answer: 1,
          explain: 'A vague authority names nothing you can open, and "no need to check" is a warning sign in itself. Admitting uncertainty is a good sign, not a bad one.',
        },
        {
          q: 'The AI tool and the lesson\'s cited source disagree about a fact. What do you do?',
          options: [
            'Go with the AI: it has read more',
            'Go with whichever explanation is clearer',
            'Go with the source, and ask a person if the source itself is unclear',
            'Ask the AI to choose',
          ],
          answer: 2,
          explain: 'The official source decides. If it is unclear or seems out of date, a person who knows the subject is the next step, not the tool.',
        },
      ],
      sources: [SRC.nist],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wa2-tutor', front: 'Using AI as a tutor', back: 'The tool explains, quizzes you and points out gaps. You do the thinking, and the source decides.', tags: ['learning'], difficulty: 'easy' },
        { id: 'wa2-auto-bias', front: 'Automation bias', back: 'Too much deference to an automated system: trusting AI content more than it deserves.', hint: 'NIST\'s term', tags: ['risks'], difficulty: 'medium' },
        { id: 'wa2-overreliance', front: 'Overreliance', back: 'Trusting AI content without checking it. OWASP and NIST both warn about it.', tags: ['risks'], difficulty: 'easy' },
        { id: 'wa2-four', front: 'The four tutor moves', back: 'Explain at my level. Let me explain it back. Quiz me. Check it against the official source.', tags: ['learning'], difficulty: 'easy' },
        { id: 'wa2-explain-back', front: 'Explaining it back', back: 'Writing the idea in your own words, without looking. It shows what you haven\'t understood yet.', tags: ['learning'], difficulty: 'easy' },
        { id: 'wa2-official', front: 'Official source', back: 'The document that actually decides the answer: your organization\'s policy, the issuing body\'s page, the maker\'s documentation, the course text.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wa2-quotes', front: 'Why ask the tool for quotes', back: 'A word-for-word quote with its place is something you can find and check. If it isn\'t in the source, the claim was made up.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wa2-vague', front: '"Every expert agrees"', back: 'A vague authority: it sounds like a source but names nothing you can open. Treat it as no source.', tags: ['checking'], difficulty: 'medium' },
        { id: 'wa2-unsure', front: 'Why tell the tool it may say "I\'m not sure"', back: 'Permission to admit uncertainty can sharply cut made-up answers. It doesn\'t remove them: you still check.', tags: ['learning'], difficulty: 'medium' },
        { id: 'wa2-median', front: 'Median', back: 'The middle value once the values are sorted. With an even number of values, halfway between the two middle ones.', hint: 'Not the midpoint of the smallest and largest', tags: ['example'], difficulty: 'easy' },
      ],
      sources: [SRC.nist, SRC.owasp, SRC.hallucinations],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: one study session with your AI tutor',
      minutes: 25,
      body: `Do this in **the AI tool your employer approved**, on a topic that needs **nothing private**: an idea from a Level Up lesson you have done, or a public topic in your field (a term, a public rule, a feature of software you use). Download the study log below and fill it in as you go.

1. **Pick the topic and its official source.** Write down the source first: the lesson and its cited sources, the issuing body's page, or the maker's documentation.
2. **Send a tutor request.** Say your level, ask for plain words and one example from your kind of work (made-up details only), ask it to quiz you afterwards, ask which source to check, and tell it it may say it isn't sure.
3. **Explain it back.** Close the explanation. Write the idea in your own words, then paste your version and ask what you got wrong or left out.
4. **Get quizzed.** Ask for three questions, one at a time, applying the idea to new cases. Answer each one before looking anything up.
5. **Check two claims against the source.** Ask the tool to quote the source for its two most important points. Open the source yourself and find each quote. Note whether it matched.
6. **Write down** anything the tool got wrong or couldn't back with a source, and one question to ask a person.

Keep your log. Together with your note from Tutorial 1, it is evidence that you learn with AI and check what it says. It helps with the use case you build in Tutorial 6.

**Learn what the AI just did.** The tutor in this lesson explained a median. To learn medians, averages and honest summaries properly, take [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com). To practice checking explanations against official documentation, the [AWS Cloud Practitioner game](https://cloud.aws-study-flashcards-app.com) links every question to the AWS page it comes from.`,
      downloads: LEARN_WITH_AI_DOWNLOADS,
      checklist: [
        'I wrote down the official source before I started',
        'I sent a tutor request with my level, an example, a quiz, a source and permission to say it isn\'t sure',
        'I explained the idea back in my own words and asked what I got wrong',
        'I answered three quiz questions without looking anything up',
        'I checked two claims against the source and wrote down whether they matched',
      ],
    },
  ],
};

export default learnWithAi;
