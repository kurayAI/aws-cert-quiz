// 出題の絞込・抽出・採点。DOM に依存しない純関数だけを置く。

export const RANDOM_COUNT = 10;
export const CLEAR_STREAK = 2;

export const MODES = [
  { id: 'random', label: 'ランダム10問' },
  { id: 'unanswered', label: '未解答のみ' },
  { id: 'wrong', label: '間違えた問題のみ' },
  { id: 'bookmark', label: 'ブックマークのみ' },
];

const MATCHERS = {
  random: () => true,
  unanswered: (q, state) => !state.progress[q.id]?.attempts,
  wrong: (q, state) => {
    const p = state.progress[q.id];
    return Boolean(p?.everWrong) && p.streak < CLEAR_STREAK;
  },
  bookmark: (q, state) => state.bookmarks.includes(q.id),
};

export function filterPool(questions, state, domains, mode) {
  return questions.filter((q) => domains.includes(q.domain) && MATCHERS[mode](q, state));
}

export function shuffle(items, random = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickQuestions(pool, mode) {
  const shuffled = shuffle(pool);
  return mode === 'random' ? shuffled.slice(0, RANDOM_COUNT) : shuffled;
}

export function grade(question, selected) {
  return selected.length === question.answers.length
    && question.answers.every((id) => selected.includes(id));
}

export function summarize(questions, state) {
  const total = { total: questions.length, answered: 0, attempts: 0, correct: 0 };
  for (const q of questions) {
    const p = state.progress[q.id];
    if (!p?.attempts) continue;
    total.answered += 1;
    total.attempts += p.attempts;
    total.correct += p.correct;
  }
  return total;
}

export function percent(correct, attempts) {
  return attempts ? `${Math.round((correct / attempts) * 100)}%` : '—';
}
