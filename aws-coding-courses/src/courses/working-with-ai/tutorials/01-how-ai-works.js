// Tutorial 1 (free): how an AI tool works, in plain words. Next-word prediction from
// patterns in training data, inference, the training cutoff, the context (what the tool
// can see right now), confident made-up answers ("hallucination", which NIST calls
// "confabulation"), and why the same question can get different answers. Practice: a
// quiz, a small cutoff calculation, check an AI's confident explanation of itself, a
// work ticket where a made-up policy figure must not go out, and flashcards. Build it:
// ask your own approved tool the same factual question twice, then check one claim
// against its source.
//
// Facts read on 2026-12-10 (cited in each step's sources):
// - Claude Docs, Glossary: autoregressive language models are "pretrained to predict the
//   next word, given the previous context of text"; LLMs are "trained on vast amounts of
//   text data"; the context window is "the amount of text a language model can look back
//   on and reference when generating new text", "different from the large corpus of data
//   the language model was trained on", its "working memory"; on temperature: "Even with
//   temperature set to 0, the results will not be fully deterministic, and identical
//   inputs might produce different outputs."
// - Claude Docs, Context windows: the context window is "all the text a language model
//   can reference when generating a response, including the response itself"; chat
//   interfaces can manage it on a rolling "first in, first out" basis; more context is
//   not automatically better.
// - Claude Docs, Models overview: a model has a reliable knowledge cutoff, "the date
//   through which the model's knowledge is most extensive and reliable", and a broader
//   training data cutoff. (No model names or dates are quoted: the course is
//   vendor-neutral and those change.)
// - Claude Docs, Reduce hallucinations: a hallucination is "text that is factually
//   incorrect or inconsistent with the given context"; ways to reduce them: allow "I
//   don't know", ask for direct quotes, verify with citations, run the same prompt
//   several times and compare ("Inconsistencies across outputs could indicate
//   hallucinations"), restrict to the documents given; they "don't eliminate them
//   entirely. Always validate critical information".
// - NIST AI 600-1 (July 2024), read through Firecrawl: Confabulation is "The production
//   of confidently stated but erroneous or false content (known colloquially as
//   'hallucinations' or 'fabrications') by which users may be misled or deceived";
//   confabulations are "a natural result of the way generative models are designed: they
//   generate outputs that approximate the statistical distribution of their training
//   data; for example, LLMs predict the next token or word"; outputs "may also include
//   confabulated logic or citations"; a footnote says "hallucination" and "fabrication"
//   anthropomorphize the technology.
// - OWASP Gen AI Security Project, LLM09:2025 Misinformation: hallucination is "when the
//   LLM generates content that seems accurate but is fabricated"; models "fill gaps in
//   their training data using statistical patterns, without truly understanding the
//   content"; mitigations: cross-verification and human oversight.
// - Google Cloud, What is AI inference?: "AI inference is the process of running a
//   trained AI model to make predictions on new, unseen data."
// Re-read them when editing this tutorial.
//
// Every organization, person and figure in the examples is made up and labelled so. The
// AI answers were written in advance for this lesson; no live AI runs on the site.

const READ = '2026-12-10';
const SRC = {
  glossary: { title: 'Claude Docs: Glossary', url: 'https://platform.claude.com/docs/en/about-claude/glossary', checked: READ },
  context: { title: 'Claude Docs: Context windows', url: 'https://platform.claude.com/docs/en/build-with-claude/context-windows', checked: READ },
  models: { title: 'Claude Docs: Models overview (knowledge cutoff)', url: 'https://platform.claude.com/docs/en/about-claude/models/overview', checked: READ },
  hallucinations: { title: 'Claude Docs: Reduce hallucinations', url: 'https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations', checked: READ },
  nist: { title: 'NIST AI 600-1: Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf', checked: READ },
  owasp: { title: 'OWASP Gen AI Security Project: LLM09:2025 Misinformation', url: 'https://genai.owasp.org/llmrisk/llm092025-misinformation/', checked: READ },
  inference: { title: 'Google Cloud: What is AI inference?', url: 'https://cloud.google.com/discover/what-is-ai-inference', checked: READ },
};

const MADE_UP = '*The company, people, policy and figures in this example are made up for practice.*';

// The cutoff calculation: a made-up tool whose knowledge is reliable through the end of
// a month, asked on a made-up "today". Full calendar months after the cutoff month,
// before today's month.
const fullMonthsAfter = (cutoffMonth, todayIso) => {
  const [cy, cm] = cutoffMonth.split('-').map(Number);
  const [ty, tm] = todayIso.split('-').map(Number);
  return Math.max(0, (ty - cy) * 12 + (tm - cm) - 1);
};
const CUTOFF = '2026-03'; // reliable through March 31, 2026 (made up)
const TODAY = '2026-09-15'; // the lesson's "today" (made up)
const POLICY_FROM = '2026-06-01'; // the made-up travel policy update
export const FACTS = {
  monthsSinceCutoff: fullMonthsAfter(CUTOFF, TODAY),
  policyAfterCutoff: POLICY_FROM > `${CUTOFF}-31`,
  policyMonthsInForce: fullMonthsAfter('2026-05', TODAY), // June, July, August in full
  // The made-up Quillmere Logistics policy and the AI draft's figures
  mealLimitPolicy: 60,
  mealLimitAi: 75,
  receiptsOverPolicy: 25,
  receiptsOverAi: 50,
};

const howAiWorks = {
  slug: 'how-ai-works',
  number: 1,
  title: 'How AI works, and why it can be confidently wrong',
  situation: 'Your manager asks: "Can we trust what the AI tool tells us?" You want to give an honest answer, in plain words, and know what to check.',
  level: 'Beginner',
  hours: 1.5,
  free: true,
  skills: ['next-word prediction', 'training cutoff', 'context', 'made-up answers', 'checking a claim against its source'],
  aws: [],
  overview: 'What an AI tool really does when it answers, what it can and can\'t see, why it sometimes makes things up with total confidence, and the habit that catches it: check the claim against its source.',
  steps: [
    {
      id: 'next-word',
      kind: 'read',
      title: 'What the tool really does: predict the next word',
      minutes: 6,
      body: `The AI tool at work is usually built on a **large language model**: a program trained on a huge amount of text to continue text the way that text tends to continue.

**Training** is how the model was made. It read a vast collection of writing, its **training data**, and learned patterns: which words tend to follow which, in what kind of document, in what style. Training happened before you ever opened the tool.

**When you ask it something**, the model writes its answer a piece at a time. At each step it predicts a likely next word (strictly, a **token**: a word or a piece of one), adds it, and predicts again. A full answer is thousands of these small predictions in a row.

Running a trained model on your request has a name: **inference**. Inference is the answer a model produces when you use it: **a prediction, not a looked-up fact**. The model is not checking a database of verified answers. It is producing text that fits the patterns it learned and the words you gave it.

That one idea explains most of what follows in this course:

- **It is good at text that follows familiar patterns**: a polite email, a summary, a first draft, a list of ideas, a plainer way to say something.
- **It can be wrong without any sign of doubt.** A sentence can fit the pattern of a correct answer and still be false. The tone of an answer tells you nothing about whether it is true.
- **It doesn't know your workplace** unless someone gives it that information. Your company's rules, figures and people were not in its training data.

None of this makes the tool useless. It makes it a **fast first-draft writer** whose facts you check. That is how you will use it in this course.`,
      sources: [SRC.glossary, SRC.inference],
    },
    {
      id: 'cutoff-and-context',
      kind: 'read',
      title: 'What the tool can see: training cutoff and context',
      minutes: 6,
      body: `Two limits decide what an AI tool can know when it answers you.

**1. The training cutoff.** Training data stops at a date. Model makers describe a **knowledge cutoff**: roughly, the date up to which the model's knowledge is most complete and reliable. Anything that happened after it (a new law, a new price list, last month's reorganization) is not in what the model learned. Some tools can also search the web or read company documents; others can't. Check what yours does in your employer's guidance or the tool's own help pages, not by asking the tool about itself (it can be wrong about that too).

**2. The context.** The **context** is everything the tool can look at while it answers: this conversation so far, plus any files or text you gave it. It is the tool's working memory. Its training data is different: that is what it learned long ago, not what it can see now.

What that means at work:

- **If it isn't in the context, the tool is guessing from patterns.** Ask about "our travel policy" without giving it the policy, and you get a plausible-sounding policy, not yours.
- **Give it the source.** Paste the relevant (approved, non-private) part of the document, and ask it to answer *only* from that text.
- **Long conversations have limits.** Context has a maximum size. Some chat tools drop the oldest parts of a long conversation to make room, so a detail from the start may no longer be in view. More text is not always better either: answers can get less accurate when the context is crowded. For a new task, a new chat with just the right material often works better.
- **A new chat may start empty.** Whether the tool remembers earlier chats depends on the tool and how your employer set it up. Don't assume it does.`,
      sources: [SRC.models, SRC.context, SRC.glossary],
    },
    {
      id: 'confidently-wrong',
      kind: 'read',
      title: 'Confidently wrong: made-up answers, and answers that change',
      minutes: 7,
      body: `Sometimes an AI tool states something false as calmly as something true. People call this a **hallucination**. The US National Institute of Standards and Technology (NIST) uses the word **confabulation**: confidently stated but false content that can mislead the reader. NIST notes that the everyday words make the software sound human; it isn't imagining anything. Either word means the same thing in this course: **a made-up answer that sounds right**.

**Why it happens.** NIST describes it as a natural result of how these models are designed: they produce text that matches the patterns of their training data. When the real answer isn't there (it is too recent, too specific, or about your company), the model still produces something that fits the pattern of an answer. OWASP, a nonprofit that writes security guidance, puts it this way: models fill gaps using statistical patterns, without truly understanding the content.

**What it looks like:**
- a figure, date or limit that is close to a real one, but not it;
- a **source that doesn't exist**: a report, study or policy name that sounds real;
- reasoning that looks careful, step by step, and still ends at the wrong answer.

**Why the same question can get different answers.** The tools add some randomness on purpose, so answers vary. Even with settings meant to make answers repeatable, identical requests can still get different outputs. So ask twice and compare: if the answers disagree, at least one is wrong. But two matching answers are **not proof**: a tool can repeat the same mistake.

**The habit that catches it:**
1. **Find the claim that matters** (the number, the date, the name, the rule).
2. **Find its source**: the policy, the official page, the original document. If the AI names a source, open it and check it says what the AI claims.
3. **Compare.** Fix what is wrong, or remove what you can't check.
4. **Make it easy for the tool to be honest**: give it the source text, ask it to answer only from that text, and tell it that "I don't know" is an acceptable answer.

These steps reduce made-up answers; they don't remove them. For anything that matters, a person checks.`,
      sources: [SRC.nist, SRC.owasp, SRC.hallucinations, SRC.glossary],
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'When an AI tool answers your question, what is it doing?',
          options: [
            'Looking the answer up in a database of checked facts',
            'Copying the answer from one website',
            'Predicting a likely next word, again and again, from patterns it learned in training',
            'Asking a person at the company that makes it',
          ],
          answer: 2,
          explain: 'Its answer is a prediction built word by word from learned patterns: inference, not a lookup. That is why it can sound right and be wrong.',
        },
        {
          q: 'What does **inference** mean here?',
          options: [
            'The answer a model produces when you use it: a prediction, not a looked-up fact',
            'The date the model\'s training data stops',
            'The rules your employer sets for AI tools',
            'A summary the tool writes of a long document',
          ],
          answer: 0,
          explain: 'Inference is running a trained model on new input, such as your request. What comes out is a prediction.',
        },
        {
          q: 'You ask the tool about "our new travel policy" without giving it the policy. It answers with confident figures. Where did they come from?',
          options: [
            'Your company\'s intranet, which the tool always reads',
            'Patterns in its training data: it produced a plausible policy, not yours',
            'The tool\'s memory of every chat anyone at your company has had',
            'A legal database the tool checks before answering',
          ],
          answer: 1,
          explain: 'If the policy is not in the context, the tool can only produce something that fits the pattern of a travel policy. The figures may be close to yours, or not at all.',
        },
        {
          q: 'You ask the same question in two new chats and get the same answer twice. What does that show?',
          options: [
            'The answer is certainly correct',
            'The tool looked it up both times',
            'The training cutoff is recent',
            'Not much: a tool can repeat the same mistake, so you still check the source',
          ],
          answer: 3,
          explain: 'Different answers are a warning sign. Matching answers are not proof. The source is what tells you.',
        },
        {
          q: 'The AI names a report as its source. What should you do?',
          options: [
            'Trust it: a named source means the claim was checked',
            'Open the report and check that it exists and says what the AI claims',
            'Ask the AI to repeat the source name',
            'Remove the source name and keep the claim',
          ],
          answer: 1,
          explain: 'AI tools can make up sources that sound real. A source only helps if you open it and it says what the AI says it does.',
        },
      ],
    },
    {
      id: 'cutoff-numbers',
      kind: 'answer',
      title: 'Work it out: what the tool can\'t know yet',
      minutes: 5,
      body: `Your team's AI tool, according to its maker's help page, has knowledge that is reliable through **March 31, 2026**. Today is **September 15, 2026**. On **June 1, 2026**, your company's travel policy changed.

${MADE_UP}`,
      questions: [
        {
          q: 'How many **full calendar months** have passed between the end of the cutoff month and today?',
          answer: FACTS.monthsSinceCutoff,
          unit: 'months',
          hint: 'Count the whole months after March and before September.',
          explain: `${FACTS.monthsSinceCutoff}: April, May, June, July and August. September is not over yet.`,
        },
        {
          q: 'Could the June 1, 2026 policy change be in the tool\'s training data? Answer **yes** or **no**.',
          answer: FACTS.policyAfterCutoff ? 'no' : 'yes',
          explain: 'No. The change came after the cutoff, and a company\'s internal policy would not be in public training data anyway. To get answers about it, give the tool the policy text, and check what it says.',
        },
        {
          q: 'For how many **full months** has the new policy been in force, without the tool knowing it?',
          answer: FACTS.policyMonthsInForce,
          unit: 'months',
          hint: 'From June 1 to September 15: count June, July and August.',
          explain: `${FACTS.policyMonthsInForce}: June, July and August. Long enough for an old figure to do real harm if nobody checks.`,
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: it explains itself',
      minutes: 8,
      task: `A colleague asked their AI tool: *"How do you work, and can I trust your answers?"* Here is its reply, **written in advance for this lesson**. It sounds sure of itself throughout, and **four lines are wrong**. Mark them and choose why each one is wrong.`,
      reasons: ['Gets a fact about how AI works wrong', 'Claims to see or know something it can\'t', 'Makes up a source or a figure'],
      lines: [
        { text: 'I\'m built on a large language model: I write answers by predicting likely next words from patterns in the text I was trained on.' },
        { text: 'When you ask me a fact, I look it up in a database of verified information, so my answers are always accurate.', wrong: true, reason: 0, explain: 'There is no database of verified answers behind the reply. Each answer is a prediction built from patterns, which is exactly why it can be wrong.' },
        { text: 'My training data stops at a date, so I may not know about recent changes unless you give me the details.' },
        { text: 'I can already see your company\'s expense policy, so you can rely on my figures about it.', wrong: true, reason: 1, explain: 'The tool can only see what is in its context: this conversation and what you gave it. Nobody gave it the policy here, so any figures are guesses that fit a pattern.' },
        { text: 'If you ask me the same question twice, you will always get exactly the same answer.', wrong: true, reason: 0, explain: 'Answers vary on purpose, and even settings meant to make them repeatable don\'t guarantee identical answers. Different answers to the same question are a sign to check.' },
        { text: 'A 2025 study by the Brightwater Institute for Office Studies found that 94% of my answers are correct.', wrong: true, reason: 2, explain: 'There is no such study: the institute and the figure were made up for this lesson, the way AI tools sometimes make up sources. A named study only counts once you have opened it and it says what is claimed.' },
        { text: 'So treat what I write as a first draft, and check any fact that matters against its source before you use it.' },
      ],
      success: 'Notice how the wrong lines sat between correct ones, in the same calm voice. That is what makes made-up answers easy to miss, and why the habit is to check claims, not tone. Even a tool\'s description of itself is a claim to check.',
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the summary that\'s due today',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**From:** Odette, your manager at Quillmere Logistics (a made-up company)\n\n"Three people join the team on Monday. Can you send them a short summary of the travel expense rules by the end of today? Use the AI tool if it helps."',
      start: 'draft',
      nodes: {
        draft: {
          text: `You ask the team's AI tool for a summary. Its draft reads well and sounds sure: *"Meals are covered up to $${FACTS.mealLimitAi} a day, and receipts are needed only for amounts over $${FACTS.receiptsOverAi}."* What do you do first?`,
          choices: [
            { label: 'Send it: it reads well and Odette is waiting', explain: 'It reads well, but you don\'t know where the figures came from. You never gave the tool the policy, so they may be made up. Check before anything goes out.' },
            { label: 'Ask the tool "Are you sure?"', explain: 'The tool will often say yes, just as calmly. Asking it again is not the same as checking the source.' },
            { label: 'Find the policy the figures should come from', to: 'policy', explain: 'The figures are the claims that matter. Their source is the company\'s own policy.' },
          ],
        },
        policy: {
          text: `On the intranet you find the Travel and Expenses policy, updated June 1, 2026: meals are covered up to **$${FACTS.mealLimitPolicy} a day**, and receipts are needed for everything **over $${FACTS.receiptsOverPolicy}**. Both of the AI's figures are wrong. What now?`,
          choices: [
            { label: 'Keep the AI\'s figures: it has read more documents than you', explain: 'It has never read this policy: it was never in the context, and it changed after many tools\' training cutoffs. The policy page is the source.' },
            { label: 'Fix both figures from the policy and add a link to it', to: 'taxis', explain: 'Fix the claims from the source, and give the reader the source so they can check it too.' },
          ],
        },
        taxis: {
          text: 'The figures are fixed. The draft also says: *"Taxis are always allowed after 8 p.m."* The policy page doesn\'t mention taxis at all. What do you do with that line?',
          choices: [
            { label: 'Leave it in: it sounds like a sensible rule', explain: 'Sounding sensible is how made-up rules get through. If you can\'t find it in the source, you can\'t send it as a rule.' },
            { label: 'Take it out, and ask Odette or Finance about taxis', to: 'send', explain: 'Remove what you can\'t check, and ask the person who knows.' },
          ],
        },
        send: {
          text: 'The summary now matches the policy. Who do you send it to?',
          choices: [
            { label: 'The three new team members, with the link to the policy and the date you checked it', to: 'done', explain: 'That is what Odette asked for, and the link and date let anyone check it later.' },
            { label: 'The whole company, so everyone benefits', to: 'too-wide' },
          ],
        },
        'too-wide': {
          text: 'Odette asked for a note to three new people. A policy summary sent to everyone looks like an official announcement, and Finance owns those. Start the ticket again and send it where it was asked for.',
          end: 'retry',
        },
        done: {
          text: `Sent. The new team members get the right figures ($${FACTS.mealLimitPolicy} a day, receipts over $${FACTS.receiptsOverPolicy}), a link to the policy and no invented taxi rule. **What made it work:** the AI wrote the draft fast, and you checked every claim that mattered against its source before your name went on it.`,
          end: true,
        },
      },
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 4,
      cards: [
        { id: 'wa1-llm', front: 'Large language model', back: 'A program trained on a huge amount of text to continue text the way it tends to continue. Most AI chat tools are built on one.', tags: ['how it works'], difficulty: 'easy' },
        { id: 'wa1-next', front: 'How an AI tool writes an answer', back: 'It predicts a likely next word (token), adds it, and predicts again, thousands of times.', tags: ['how it works'], difficulty: 'easy' },
        { id: 'wa1-inference', front: 'Inference', back: 'The answer a model produces when you use it: a prediction, not a looked-up fact.', tags: ['how it works'], difficulty: 'easy' },
        { id: 'wa1-training', front: 'Training data', back: 'The large collection of text the model learned its patterns from, before you ever used it. Your company\'s own documents are usually not in it.', tags: ['how it works'], difficulty: 'medium' },
        { id: 'wa1-cutoff', front: 'Knowledge cutoff', back: 'The date up to which the model\'s knowledge is most complete and reliable. Later changes are not in what it learned.', tags: ['limits'], difficulty: 'easy' },
        { id: 'wa1-context', front: 'Context', back: 'Everything the tool can see while it answers: the conversation so far and what you gave it. Its working memory.', tags: ['limits'], difficulty: 'easy' },
        { id: 'wa1-confab', front: 'Hallucination, or confabulation', back: 'A made-up answer stated with confidence: a wrong figure, an invented source, reasoning that ends somewhere false.', hint: 'NIST uses the second word', tags: ['risks'], difficulty: 'medium' },
        { id: 'wa1-twice', front: 'Same question, two different answers: what does it tell you?', back: 'At least one is wrong, so check the source. Two matching answers are not proof either.', tags: ['risks'], difficulty: 'medium' },
        { id: 'wa1-habit', front: 'The habit that catches made-up answers', back: 'Find the claim that matters, find its source, compare, and fix or remove what you can\'t check.', tags: ['checking'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: ask twice, then check one claim',
      minutes: 20,
      body: `Do this in **the AI tool your employer approved**, with a question that contains **nothing private**.

1. **Pick a factual question you can check** on an official public page in your field: a public holiday's date, what an abbreviation in your industry stands for, a rule on a government website, the opening hours of a public office. Avoid anything about your company's private information.
2. **Ask it in a new chat.** Copy the answer into a note.
3. **Ask the exact same question in a second new chat.** Copy that answer too.
4. **Compare.** Are the answers the same? Are the facts in them the same, even where the wording differs?
5. **Pick one claim** that matters (a number, a date, a name or a rule). Find the **official source** yourself: the organization's own website or document. If the AI named a source, open it.
6. **Write down what you found**: the claim, the source, and whether it matched. If it didn't, write the correct version.
7. **Look up how your tool handles knowledge and memory** in your employer's guidance or the tool's own help page: does it search the web, read company documents, remember earlier chats? Note what you find (don't ask the tool to describe itself).

Keep your note. It is your first piece of evidence that you check AI output, and it helps with the use case you build in Tutorial 6.

**Learn what the AI just did.** To understand models, training and inference in more depth, the [AWS AI Practitioner game](https://ai.aws-study-flashcards-app.com) covers how foundation models are built and used. For the computers and cloud services these tools run on, see [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com).`,
      checklist: [
        'I asked the same factual question in two new chats and kept both answers',
        'I compared the facts in the two answers',
        'I checked one claim against its official source and wrote down whether it matched',
        'I found out, from a help page or my employer\'s guidance, what my tool can see and remember',
      ],
    },
  ],
};

export default howAiWorks;
