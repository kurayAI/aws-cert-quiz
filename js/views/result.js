import { h } from '../dom.js';
import { percent } from '../quiz.js';

export function renderResult(root, ctx) {
  const { results } = ctx.session;
  const wrong = results.filter((r) => !r.correct).map((r) => r.question);
  const correct = results.length - wrong.length;

  root.append(
    h('section', {},
      h('h2', {}, '結果'),
      h('p', { class: 'score' }, `${correct} / ${results.length} 問正解（${percent(correct, results.length)}）`),
      h('ol', { class: 'result-list' }, results.map((r) => h('li', { class: r.correct ? 'is-correct' : 'is-wrong' },
        h('span', { class: 'mark' }, r.correct ? '○' : '×'), h('span', {}, r.question.text))))),
    h('div', { class: 'stack' },
      wrong.length > 0 && h('button', {
        type: 'button', class: 'primary', onclick: () => ctx.startSession(wrong, 'wrong'),
      }, `間違えた${wrong.length}問をもう一度`),
      h('button', { type: 'button', class: 'secondary', onclick: () => ctx.navigate('home') }, 'ホームへ')),
  );
}
