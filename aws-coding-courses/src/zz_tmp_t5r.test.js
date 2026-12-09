import { test } from 'vitest';
import { checkRewrite } from '../../../../home/user/aws-study-flashcards-app.com/aws-coding-courses/src/engine/steps/rewriteCheck.js';
import { checkAnswer } from '../../../../home/user/aws-study-flashcards-app.com/aws-coding-courses/src/engine/steps/answerCheck.js';
import t from '../../../../home/user/aws-study-flashcards-app.com/aws-coding-courses/src/courses/data-analytics-basics/tutorials/05-honest-charts.js';
test('x', () => {
  const step = t.steps.find((s) => s.kind === 'rewrite');
  for (const s of ['Sales up 66% in June vs May', 'June: +65.7% over May', 'June revenue was 65.7% higher than May',
    'June revenue beat May by 65.7%', 'June revenue 65.7% above May', 'Revenue rose 65.7% in June after May\'s drop',
    'June revenue recovered from May\'s fall, up 65.7%', 'Revenue up 65.7% from May to June', 'June revenue was 65.7 percent more than May', 'In June revenue grew by 66 % over May',
    'June sales jumped 65.73% compared with May', 'Revenue rose 65.7% in June compared with May, not 6.57%', 'June revenue rose 657% on May']) {
    const r = checkRewrite(s, step); console.log(r.ok ? 'PASS' : 'FAIL', s, JSON.stringify(r.missing), JSON.stringify(r.avoided.map(a=>a.term)));
  }
  console.log(t.steps.find(s=>s.kind==='answer').questions.map(q=>q.answer));
});
