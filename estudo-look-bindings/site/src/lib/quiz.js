// Scoring for the Technical Review mock exams (pp.80-81).
export function scoreExam(exam, answers) {
  let correct = 0;
  const criticalMissed = [];
  for (const q of exam.questions) {
    const ok = answers[q.n] === q.answer;
    if (ok) correct++;
    else if (exam.critical.includes(q.n)) criticalMissed.push(q.n);
  }
  return {
    correct,
    total: exam.questions.length,
    passed: correct >= exam.passMin && criticalMissed.length === 0,
    criticalMissed,
  };
}
