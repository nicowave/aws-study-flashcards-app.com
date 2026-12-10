// Tutorial 3: ask for useful work. A request that gets useful work has six parts: the
// task, the context, the audience, examples, the format and the limits. Then improve the
// answer with follow-ups instead of starting over, and still check what comes back.
// Practice: a quiz, check the generic answer a vague request got (spot), write the
// request that leaves no gaps and a follow-up that keeps what works (rewrite), a work
// ticket where a board summary is asked for and improved, and flashcards. Build it: turn
// one of your own vague requests into a six-part one, in the tool your employer approved,
// on made-up information, and keep a request template (a download).
//
// Facts read on 2026-12-10 (cited in each step's sources):
// - Claude Docs, Prompting best practices ("Be clear and direct", "Add context to improve
//   performance", "Use examples effectively", "Control the format of responses"): "Think
//   of Claude as a brilliant but new employee who lacks context on your norms and
//   workflows"; "Key test: Show your prompt to a colleague with minimal context on the
//   task and ask them to follow it. If they'd be confused, Claude will be too"; "Be
//   specific about the output format and constraints you want"; "Providing context or
//   motivation behind your instructions ... can give Claude more information about your
//   goals"; "Examples are one of the most reliable ways to steer Claude's output format,
//   tone, and structure" and should be relevant and diverse; "Tell Claude what to do
//   instead of what not to do". (The old be-clear-and-direct address redirects there.)
// - Microsoft Support, Get started writing prompts in Microsoft Copilot: the parts of a
//   prompt are a goal, context ("Why do you need it, and who is involved?"), source
//   ("What information or samples should Copilot use?") and expectations ("How should
//   Copilot respond?"); "Most likely, you'll follow up on the results with another
//   prompt"; "Expect some back-and-forth conversation"; "Review and verify responses";
//   "Using the same prompt multiple times can result in different responses."
// - Claude Docs, Context windows: "As token count grows, accuracy and recall degrade, a
//   phenomenon known as context rot"; "Chat interfaces ... can also manage the context
//   window on a rolling 'first in, first out' basis." (Why a long chat can drift.)
// Not reachable from this session on the day: help.openai.com and workspace.google.com,
// so nothing here relies on them. Re-read the two pages above when editing this tutorial.
//
// The six parts are this course's own way of putting the guides' advice together; the
// lesson text says so and quotes no vendor's list as a standard. Every organization,
// person and figure in the examples is made up and labelled so. The AI answers were
// written in advance for this lesson; no live AI runs on the site. No figures are
// computed here, so the tutorial exports no FACTS.

const READ = '2026-12-10';
const SRC = {
  bestPractices: { title: 'Claude Docs: Prompting best practices', url: 'https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices', checked: READ },
  prompts: { title: 'Microsoft Support: Get started writing prompts in Microsoft Copilot', url: 'https://support.microsoft.com/en-us/topic/learn-about-copilot-prompts-f6c3b467-f07c-4db1-ae54-ffac96184dd5', checked: READ },
  context: { title: 'Claude Docs: Context windows', url: 'https://platform.claude.com/docs/en/build-with-claude/context-windows', checked: READ },
};

const MADE_UP = '*The organizations, people and details in this example are made up for practice.*';

// The made-up food pantry's change, used by the check-the-AI step and both write steps
const PANTRY = 'Marrowby Community Pantry';
const OLD_START = '9:00';
const NEW_START = '10:00';
const ARRIVE = '9:30';
const FROM_DATE = 'Saturday, April 4';
const VAGUE = 'Write an email about the new Saturday hours.';

const TEMPLATE = `A REQUEST THAT GETS USEFUL WORK
(Working with AI to Level Up Your Career, Tutorial 3)

Before you start: use only the AI tool your employer approved, and only
information your employer's rules allow in it. When in doubt, leave it out.

1. Task: what to do, with a verb.
   e.g. "Draft a short email..." / "Summarize..." / "Suggest five titles..."

2. Context: why you need it and what the AI must know.
   The facts it should use (paste them), and what the result is for.

3. Audience: who will read it, and what they already know.
   e.g. "volunteers who have worked Saturdays for years"

4. Examples: one you like, and what to copy from it (tone, length, layout).
   Use an approved or made-up example, never someone's private message.

5. Format: how the answer should look.
   Length, subject line, bullets or a table, reading level.

6. Limits: what to leave out, and what to do when something is missing.
   e.g. "Use only the facts above. If something is missing, ask me."

Then:
- Follow up instead of starting over: say what to keep and what to change.
- Check every fact against what you gave it before anything goes out.
- You decide what is sent, and your name is on it.
`;

const askForUsefulWork = {
  slug: 'ask-for-useful-work',
  number: 3,
  title: 'Ask for useful work, not a generic answer',
  situation: 'You asked your AI tool for "an email about the new hours" and got something polite, generic and partly made up. Fixing it took longer than writing it yourself. You want a request that gets a useful first draft the first time.',
  level: 'Beginner',
  hours: 1.5,
  free: false,
  skills: ['task and context', 'audience', 'examples', 'format and limits', 'follow-up requests'],
  aws: [],
  overview: 'The six parts of a request that gets useful work (task, context, audience, examples, format, limits), why a vague request gets a generic, made-up answer, and how to improve a draft with follow-ups instead of starting over. You still check what comes back.',
  steps: [
    {
      id: 'six-parts',
      kind: 'read',
      title: 'Why a vague request gets a generic answer',
      minutes: 6,
      body: `In Start here you met the word **prompt**: what you type or paste into the AI tool. In this tutorial we call it a **request**, because that is what it is: you are asking for a piece of work.

Remember how the tool answers: it predicts likely text from patterns. When your request leaves a gap (who is this for? which date? how long?), the tool doesn't stop and ask. It fills the gap with whatever is most typical. That is why a vague request gets an answer that is **generic** (it could be for anyone) and sometimes **made up** (a date or a rule it guessed).

Guides from the companies that make these tools say the same thing in different words. One suggests treating the tool like a brilliant **new employee who doesn't know your norms and workflows**: the more precisely you explain, the better the result. Its test: would a colleague with no background on the task be able to follow your request? If they would be confused, so will the tool.

This course puts that advice into **six parts**. Not every request needs all six, but checking for them takes a few seconds:

1. **Task**: what to do, starting with a verb. *Draft, summarize, list, compare, rewrite.*
2. **Context**: why you need it, and the facts it must use. Paste them in: the tool doesn't know your workplace.
3. **Audience**: who will read the result and what they already know.
4. **Examples**: something that shows the tone, length or layout you want.
5. **Format**: how the answer should look: length, bullets or a table, a subject line.
6. **Limits**: what to leave out, and what to do when something is missing.

Here is the difference, at a made-up company:

> *Vague:* "Write something about the new expense form."

> *Useful:* "**Draft** a short message to the sales team (**audience**: they file expenses monthly and know the old form). **Context**: from May 1 the new form replaces the old one; it is on the intranet under Finance; receipts are now uploaded as photos. **Format**: under 100 words, three bullet points. **Limits**: use only these facts and don't add deadlines or rules."

The second takes a minute longer to write, and saves the ten minutes of fixing a generic draft.

${MADE_UP}`,
      sources: [SRC.bestPractices, SRC.prompts],
    },
    {
      id: 'examples-format-limits',
      kind: 'read',
      title: 'Examples, format and limits: the parts people skip',
      minutes: 6,
      body: `Task and context are the parts most people remember. The last three are the ones that turn a first draft into a usable one.

**Examples.** One tool maker's guide describes examples as one of the most reliable ways to steer an answer's format, tone and structure. Show the tool something close to what you want: last quarter's update to the board, a reply your team liked, a release note in your house style. Then say **what to copy from it**: "match its length and tone", not "copy it". If you give several examples, make them different from one another, or the tool may copy an accident (the same opening line every time).

Use only examples your employer's rules allow in the tool: a public page, an approved template, or one you made up. Never paste a colleague's or a customer's private message as an example. (Tutorial 5 covers what may go in.)

**Format.** Say how the answer should look, in words a person could check:
- **length**: "under 120 words", "one page", "three sentences";
- **layout**: bullet points, a table with named columns, a subject line first;
- **reading level**: "plain words, no jargon", "for people who are new to this".

**Limits.** Say what the tool must not do, and give it a way out:
- "Use only the facts above. **Don't add** dates, prices or rules."
- "If something you need is missing, **ask me** instead of guessing."
- "Leave out the names of people."

One more tip from that guide: where you can, say **what to do instead of only what not to do**. "Write in short, plain paragraphs" works better than "don't be formal".

A limit doesn't make the answer true. It makes made-up details less likely, and easier to spot. You still check every fact against what you gave it.

**Context, written down.** A good request often reads like a short brief: what you need, for whom, from which facts, in what shape. If you send the same kind of request every week, save it as a template and change only the facts.`,
      sources: [SRC.bestPractices],
    },
    {
      id: 'iterate',
      kind: 'read',
      title: 'Follow up instead of starting over',
      minutes: 5,
      body: `The first answer is rarely the last. One tool maker's guide says to expect some **back-and-forth**: you read the draft, then follow up with another request. That is normal, not a sign you asked badly.

A **follow-up** is a new request in the same conversation that improves the last answer. It works because the earlier draft and your facts are still in the **context** (what the tool can see right now; Tutorial 1).

A good follow-up says:
- **what to keep**: "Keep the subject line and the facts as they are."
- **what to change**, as specifically as the first request: "Cut it to under 100 words. Put the date and the new time as two bullet points at the top. Make the tone warmer."
- **why**, when it helps: "The volunteers read this on their phones."

Changing one or two things at a time makes it easy to see what each change did.

**Don't start over just because the draft isn't right yet.** A new chat loses everything the tool already got right, and the same request can come back different anyway (that guide says so too). Start a new chat when the **task** changes, or when a long conversation has drifted: as a conversation grows, tools recall its early parts less reliably, and some drop the oldest messages, so the facts you gave at the start may no longer be in view.

**Follow-ups can also introduce mistakes.** "Make it more convincing" can bring in a figure nobody gave it. Each new version is a new draft: compare it against your facts again, not only against the last version.

**The order that works:**
1. Write a request with the six parts.
2. Read the draft against your facts.
3. Follow up with what to keep and what to change.
4. Check the final version again, then decide whether it goes out. You decide; your name is on it.`,
      sources: [SRC.prompts, SRC.context],
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 5,
      questions: [
        {
          q: 'You ask for "an announcement about the new hours" and get a polished email with a date you never mentioned. What most likely happened?',
          options: [
            'The tool looked up your organization\'s calendar',
            'The tool knows something you don\'t, so the date is probably right',
            'The tool copied the announcement from your intranet',
            'Your request left a gap, and the tool filled it with a typical-sounding date',
          ],
          answer: 3,
          explain: 'The tool doesn\'t stop and ask: it fills gaps with what is most typical. Give it the facts, and tell it to ask when something is missing.',
        },
        {
          q: 'Which part of a request answers the question "who will read this, and what do they already know"?',
          options: ['Audience', 'Task', 'Format', 'Limits'],
          answer: 0,
          explain: 'The audience decides the words, the tone and how much to explain. "Volunteers who have worked Saturdays for years" gets a different email from "new volunteers".',
        },
        {
          q: 'You give the tool an example of a past update you liked. What should the request say about it?',
          options: [
            'Nothing: the tool will work out what to do with it',
            'Copy it word for word, changing only the dates',
            'What to copy from it, such as its length and tone',
            'That it is confidential, so the tool keeps it private',
          ],
          answer: 2,
          explain: 'Say what the example is for ("match its length and tone"). And only use examples your employer\'s rules allow in the tool: a private message doesn\'t become safe because you call it an example.',
        },
        {
          q: 'The draft is mostly right but too long and too formal. What is the best next step?',
          options: [
            'Start a new chat and ask the same question again',
            'Follow up: keep the facts and the subject line, cut it to under 100 words, and make the tone warmer',
            'Ask the tool "Is this good?"',
            'Send it: long is safer than short',
          ],
          answer: 1,
          explain: 'A follow-up keeps what the tool got right and names what to change. A new chat throws the good parts away, and the same request can come back different anyway.',
        },
        {
          q: 'Your request says "Use only the facts above. If something is missing, ask me." What does that limit do?',
          options: [
            'It guarantees the answer is true, so you can skip the check',
            'It stops the tool from ever making a mistake',
            'It sends your facts to the tool maker for checking',
            'It makes made-up details less likely and easier to spot, but you still check the answer',
          ],
          answer: 3,
          explain: 'Limits help, but they are not a guarantee. Check every fact in the answer against the facts you gave it.',
        },
      ],
    },
    {
      id: 'check-the-ai',
      kind: 'spot',
      title: 'Check the AI: a vague request, a generic answer',
      minutes: 7,
      body: `**What you know, and the AI tool doesn't:** ${PANTRY} is a food bank run by volunteers. From **${FROM_DATE}**, its Saturday food distribution starts at **${NEW_START}** instead of ${OLD_START}, so the Saturday volunteers should arrive at **${ARRIVE}**. Nothing else changes. The email is for **the volunteers**.

${MADE_UP}`,
      task: `The pantry's coordinator typed only this into an AI tool: *"${VAGUE}"* Here is the answer it got, **written in advance for this lesson**. Compare it with what you know. **Four lines are wrong.** Mark them and choose why each one is wrong.`,
      reasons: ['Makes up a detail it was never given', 'Written for the wrong reader', 'Filler: says nothing the reader can act on'],
      lines: [
        { text: 'Dear valued customers,', wrong: true, reason: 1, explain: 'The email is for the pantry\'s volunteers, not customers. The request never said who would read it, so the tool guessed the most typical reader of an "hours" email: a business\'s customers.' },
        { text: 'We\'re writing to let you know that our Saturday hours are changing.' },
        { text: 'Starting Monday, March 2, we\'ll be open from 8:00 a.m. to 6:00 p.m.', wrong: true, reason: 0, explain: `The request gave no date and no times, so the tool made them up, and they are wrong: the change starts ${FROM_DATE}, and distribution starts at ${NEW_START}. A made-up date in the right format is easy to miss.` },
        { text: 'This change reflects our ongoing commitment to excellence in everything we do.', wrong: true, reason: 2, explain: 'This sentence could be in any email from any organization. It tells the volunteers nothing, and it takes the place of what they need: when to arrive.' },
        { text: 'Please note that appointments are now required for all visits.', wrong: true, reason: 0, explain: 'Nobody said anything about appointments. The tool added a typical-sounding rule, and sent out as it is, it would turn people away.' },
        { text: 'If you have any questions, just reply to this email.' },
        { text: 'Thank you for being part of our community.' },
      ],
      success: 'None of these mistakes is the tool being careless: it filled every gap the request left, with whatever was most typical. The fix is not a cleverer tool but a fuller request. Next, write the one that leaves no gaps.',
    },
    {
      id: 'write-the-request',
      kind: 'rewrite',
      title: 'Write it: the request that leaves no gaps',
      minutes: 8,
      body: `Rewrite the coordinator's request so the AI tool has everything it needs, and nothing to guess.

${MADE_UP}`,
      target: 'en',
      source: VAGUE,
      task: `The facts:
- the email is for **the Saturday volunteers** of ${PANTRY};
- from **${FROM_DATE}**, Saturday distribution starts at **${NEW_START}** instead of ${OLD_START};
- volunteers should arrive at **${ARRIVE}**; nothing else changes.

Write a request that has the **task**, the **audience**, these **facts**, a **format** (for example a length and a subject line) and a **limit** (add nothing you weren't given; ask if something is missing).`,
      minWords: 30,
      mustUse: [
        { any: ['write*', 'draft*', 'compose*', 'prepare*', 'creat*', 'put together'], label: 'the task (draft an email)' },
        { any: ['volunteer*'], label: 'who reads it (the volunteers)' },
        { any: ['10:00*', '10.00', '10 am', '10am', '10 a.m*', '10 o\'clock', 'ten o\'clock', 'ten am'], label: 'the new start time' },
        { any: ['april 4*', '4 april', '4th april', 'apr 4*', 'apr. 4*', '4th of april', 'april fourth'], label: 'the date the change starts' },
        { any: ['9:30*', '9.30', 'half past nine', 'nine thirty'], label: 'when volunteers arrive' },
        { any: ['short*', 'brief*', 'words', 'sentences', 'paragraph*', 'bullet*', 'subject', 'concise', 'list', 'one page', 'length', 'friendly', 'warm*', 'plain*', 'casual', 'tone'], label: 'the format (length, layout or tone)' },
        { any: ['don\'t add', 'do not add', 'don\'t invent', 'do not invent', 'don\'t make up', 'do not make up', 'don\'t guess', 'do not guess', 'don\'t include', 'do not include', 'without adding', 'no extra', 'stick to', 'nothing else', 'only these', 'only the facts', 'only this', 'use only', 'only use', 'no other', 'nothing more', 'ask me', 'check with me', 'if anything is missing', 'if something is missing', 'if unsure', 'if you\'re not sure', 'if you are not sure'], label: 'a limit (add nothing you weren\'t given)' },
      ],
      model: `Draft a short email to the Saturday volunteers of ${PANTRY}. From ${FROM_DATE}, Saturday food distribution starts at ${NEW_START} instead of ${OLD_START}, so volunteers should arrive at ${ARRIVE}. Nothing else changes. Keep it friendly, under 120 words, with a clear subject line. Use only these facts and don't add any others; if something is missing, ask me.`,
    },
    {
      id: 'write-a-follow-up',
      kind: 'rewrite',
      title: 'Write it: a follow-up that keeps what works',
      minutes: 6,
      body: `Your full request worked. The new draft has the right date, times and reader, and a clear subject line. But it is **about 250 words**, it sounds stiff (*"We hereby wish to inform all volunteers..."*), and the date and the arrival time are buried in the third paragraph. The volunteers read these emails on their phones.

${MADE_UP}`,
      target: 'en',
      task: `Write a follow-up in the same conversation. Say what to **keep** (the facts and the subject line), and what to **change**: the **length**, the **tone**, and where the date and arrival time go (for example as bullet points at the top). Don't start over.`,
      minWords: 15,
      mustUse: [
        { any: ['keep*', 'leave', 'same', 'don\'t change', 'do not change', 'don\'t touch', 'do not touch', 'unchanged', 'as they are', 'as it is'], label: 'what to keep' },
        { any: ['shorter', 'short*', 'words', 'cut', 'trim*', 'fewer', 'under', 'brief*', 'concise', 'condens*', 'reduce', 'sentences', 'length'], label: 'the length' },
        { any: ['friendl*', 'warm*', 'less formal', 'casual', 'plain*', 'simpl*', 'informal', 'tone', 'relaxed', 'stiff'], label: 'the tone' },
        { any: ['bullet*', 'list', 'top', 'first', 'start with', 'begin with', 'up front', 'beginning', 'opening'], label: 'where the date and time go' },
      ],
      avoid: [
        { any: ['start over', 'start again', 'from scratch', 'try again', 'new email', 'new chat', 'redo it', 'rewrite everything'], why: 'The draft is mostly right. Keep the conversation going and say exactly what to change.' },
      ],
      model: 'Good, keep the facts and the subject line as they are. Now cut it to under 100 words and make the tone warmer and plainer, since volunteers read it on their phones. Put the date and the 9:30 arrival time as two bullet points at the top.',
    },
    {
      id: 'ticket',
      kind: 'scenario',
      title: 'Work ticket: the board summary',
      minutes: 8,
      body: `A work ticket is a problem told one decision at a time. Nothing here touches your computer or a real AI tool.

${MADE_UP}`,
      ticket: '**From:** Teodora, office manager at Fennick Hill Clinic (a made-up clinic)\n\n"Can you use the AI tool to turn last week\'s operations meeting notes into a one-page summary for the board? They meet Thursday. Our AI rules say: approved tool only, and no patient names or details in it."',
      start: 'first-ask',
      nodes: {
        'first-ask': {
          text: 'You have the meeting notes: four pages about appointment waiting times, a new phone system and staff holidays. They also mention two patients by name, in a complaint. What do you put in the tool first?',
          choices: [
            { label: 'The notes as they are, with "Summarize this."', explain: 'Two problems. The notes name patients, which your clinic\'s AI rules forbid. And "Summarize this" has no audience, length or focus, so you would get a generic summary.' },
            { label: 'The notes with the patient names and details taken out, and a full request: a one-page summary for the board, the three topics, plain words, only facts from the notes', to: 'draft', explain: 'Follow the clinic\'s rules first, then give the tool the task, audience, format and limits.' },
            { label: 'Nothing: ask the tool to write a typical board summary for a clinic', explain: 'Without the notes, the tool can only invent a plausible summary. The facts have to come from your notes.' },
          ],
        },
        draft: {
          text: 'The draft reads well and covers the three topics. But it is two pages long, and it ends with a recommendation to hire two more receptionists, which nobody said at the meeting. What next?',
          choices: [
            { label: 'Start a new chat and send the same request again', explain: 'A new chat throws away what already works, and could bring back a different mistake. A follow-up is faster.' },
            { label: 'Follow up: keep the three topics, cut it to one page, and remove anything that isn\'t in the notes', to: 'check', explain: 'Say what to keep and what to change, including the limit it broke.' },
            { label: 'Ask it to make the summary more convincing for the board', to: 'too-far' },
          ],
        },
        'too-far': {
          text: 'The new version is more convincing because it now has figures: "a 30% rise in calls" and "staff overtime doubled". Neither figure is in the notes. "More convincing" invited the tool to add claims. Start the ticket again and ask for something you can check.',
          end: 'retry',
        },
        check: {
          text: 'The one-page version looks right. You read it against the notes, line by line. It says waiting times fell to 12 days; the notes say 21 days. What do you do?',
          choices: [
            { label: 'Ask the tool which figure is right', explain: 'The notes are the source, not the tool. It can only guess again.' },
            { label: 'Correct it to 21 days from the notes, then send the summary to Teodora to review before the board sees it', to: 'done', explain: 'Fix the claim from the source, and let the person who asked review it.' },
          ],
        },
        done: {
          text: 'Teodora reviews the summary and sends it to the board on Wednesday. It fits on one page, uses only facts from the notes, and has no patient details. **What made it work:** a full request from the start, a follow-up instead of a restart, a line-by-line check against the source, and a person who decided before anything went out.',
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
        { id: 'wa3-gap', front: 'Why a vague request gets a generic answer', back: 'The tool doesn\'t stop and ask. It fills every gap with whatever is most typical, which can be generic or made up.', tags: ['requests'], difficulty: 'easy' },
        { id: 'wa3-six', front: 'The six parts of a request that gets useful work', back: 'Task, context, audience, examples, format, limits.', tags: ['requests'], difficulty: 'easy' },
        { id: 'wa3-task', front: 'Task', back: 'What to do, starting with a verb: draft, summarize, list, compare, rewrite.', tags: ['requests'], difficulty: 'easy' },
        { id: 'wa3-context', front: 'Context (in a request)', back: 'Why you need it, and the facts the tool must use. Paste them in: it doesn\'t know your workplace.', tags: ['requests'], difficulty: 'easy' },
        { id: 'wa3-audience', front: 'Audience', back: 'Who will read the result and what they already know. It decides the words, the tone and how much to explain.', tags: ['requests'], difficulty: 'easy' },
        { id: 'wa3-example', front: 'Giving an example', back: 'Show something close to what you want and say what to copy from it (length, tone, layout). Only examples your employer\'s rules allow in the tool.', tags: ['requests'], difficulty: 'medium' },
        { id: 'wa3-limits', front: 'Limits', back: 'What to leave out, and what to do when something is missing: "Use only these facts. If something is missing, ask me."', hint: 'A limit helps; it is not a guarantee', tags: ['requests'], difficulty: 'medium' },
        { id: 'wa3-followup', front: 'Follow-up', back: 'A new request in the same conversation that improves the last answer: say what to keep and what to change.', tags: ['iterating'], difficulty: 'easy' },
        { id: 'wa3-newchat', front: 'When to start a new chat instead of following up', back: 'When the task changes, or a long conversation has drifted. Not just because the draft isn\'t right yet.', tags: ['iterating'], difficulty: 'medium' },
        { id: 'wa3-check', front: 'After a follow-up, what do you check the new draft against?', back: 'Your facts, not only the last version. A follow-up can add a new mistake.', tags: ['checking'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build-it',
      kind: 'build',
      title: 'Build it: your own request, before and after',
      minutes: 25,
      body: `Do this in **the AI tool your employer approved**, on **made-up information**: change every name, figure and detail so nothing private goes in.

1. **Pick a piece of writing you do often**: a team update, a reply to a common question, a meeting summary, a notice about a change. Make up the details (a made-up team, made-up dates, made-up figures).
2. **Write the request you would normally type**, the short one. Send it in a new chat and copy the answer into a note.
3. **Write a full request** with the six parts: task, context (the made-up facts), audience, an example (made up or from an approved template), format and limits. Download the template below if it helps. Send it in a second new chat and copy the answer.
4. **Compare the two answers.** In the first, mark every detail the tool made up or guessed. Did the second one need fewer fixes?
5. **Follow up once or twice** in the second chat: say what to keep and what to change.
6. **Check the final version** against your made-up facts, line by line. Fix anything that doesn't match.
7. **Save your full request as a template** for next time, with the facts left as blanks.

Keep the before and after side by side. It is good evidence for the use case you build in Tutorial 6: the same task, with less fixing.

**Learn what the AI just did.** A clear request is a clear question. [Data Analytics Basics](https://analytics.aws-study-flashcards-app.com) teaches how to ask a question about data that has one right answer, and [Tech Basics for Everyone](https://tech.aws-study-flashcards-app.com) shows how to turn a vague problem report into one someone can act on.`,
      downloads: [{ filename: 'useful-request-template.txt', label: 'useful-request-template.txt', content: () => TEMPLATE }],
      checklist: [
        'I used the approved tool, with made-up details only',
        'I sent my usual short request and my full six-part request, and kept both answers',
        'I marked what the tool made up in the first answer',
        'I followed up instead of starting over, and checked the final version against my facts',
        'I saved my full request as a template',
      ],
    },
  ],
};

export default askForUsefulWork;
