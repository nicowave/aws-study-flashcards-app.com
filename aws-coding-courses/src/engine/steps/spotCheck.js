// "Spot" steps: check what the AI gave you. An AI answer we wrote in advance
// (never a live model) is split into lines; some lines are wrong. The learner
// marks the wrong ones and, when the step lists reasons, picks why each is wrong.
// The step passes when the marked lines are exactly the wrong lines (set
// equality) and every reason is right.
//
// step: { kind: 'spot', title, body?, source?, task?,
//         reasons?: ['Made up a number', 'Changed what is measured', ...],
//         lines: [{ text, wrong?: true, reason?: <index into reasons>, explain? }],
//         success? }
//
// Feedback counts the problems but never says which line, so the learner has
// to look again (the explanations show once the step passes, or on "Show the answer").

/** Indexes of the lines that are wrong. */
export const wrongLines = (step) => (step.lines || []).flatMap((l, i) => (l.wrong ? [i] : []));

/**
 * marks: { [lineIndex]: reasonIndex | null } for every line the learner marked.
 * Returns { ok, missed, extra, wrongReason, noReason }, each a count.
 */
export const checkSpot = (step, marks = {}) => {
  const wrong = new Set(wrongLines(step));
  const marked = Object.keys(marks).map(Number);
  const hasReasons = (step.reasons || []).length > 0;
  const missed = [...wrong].filter((i) => !(i in marks)).length;
  const extra = marked.filter((i) => !wrong.has(i)).length;
  let wrongReason = 0;
  let noReason = 0;
  if (hasReasons) {
    for (const i of marked.filter((m) => wrong.has(m))) {
      if (marks[i] === null || marks[i] === undefined) noReason += 1;
      else if (marks[i] !== step.lines[i].reason) wrongReason += 1;
    }
  }
  return { ok: !missed && !extra && !wrongReason && !noReason, missed, extra, wrongReason, noReason };
};

/** The marks that pass: every wrong line, with its reason. */
export const spotSolution = (step) => Object.fromEntries(wrongLines(step).map((i) => [i, (step.reasons || []).length ? step.lines[i].reason : null]));

/** Problems in a spot step's data ([] = fine). */
export const spotStepProblems = (s, where) => {
  if (s.kind !== 'spot') return [];
  const out = [];
  const lines = s.lines || [];
  if (lines.length < 2) out.push(`${where}: a spot step needs at least two lines`);
  if (lines.some((l) => typeof l.text !== 'string' || !l.text.trim())) out.push(`${where}: every line needs text`);
  const wrong = wrongLines(s);
  if (!wrong.length) out.push(`${where}: no line is marked wrong: true`);
  if (wrong.length === lines.length) out.push(`${where}: every line is wrong, so marking everything passes`);
  const reasons = s.reasons || [];
  if (reasons.some((r) => typeof r !== 'string' || !r)) out.push(`${where}: every reason must be text`);
  for (const i of wrong) {
    const l = lines[i];
    if (!l.explain) out.push(`${where} line ${i + 1}: a wrong line needs explain`);
    if (reasons.length && (!Number.isInteger(l.reason) || reasons[l.reason] === undefined)) out.push(`${where} line ${i + 1}: reason isn't one of the reasons`);
  }
  if (reasons.length === 1) out.push(`${where}: one reason is no choice: list two or more, or none`);
  for (const [i, l] of lines.entries()) if (!l.wrong && l.reason !== undefined) out.push(`${where} line ${i + 1}: a right line has a reason`);
  if (wrong.length && !checkSpot(s, spotSolution(s)).ok) out.push(`${where}: the answer doesn't pass its own check`);
  if (wrong.length && checkSpot(s, {}).ok) out.push(`${where}: marking nothing passes`);
  return out;
};
