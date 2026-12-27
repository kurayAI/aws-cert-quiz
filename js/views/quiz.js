import { h } from '../dom.js';
import { grade } from '../quiz.js';

export function renderQuiz(root, ctx) {
  const { cert, store, session } = ctx;
  const question = session.questions[session.index];
  const choices = session.choices[session.index];
  const need = question.answers.length;
  const multiple = need > 1;

  // 同じ画面の描き直し。スクロール位置は動かさない
  const redraw = () => {
    root.replaceChildren();
    renderQuiz(root, ctx);
    ctx.refreshNotice();
  };

  const toggle = (id) => {
    if (!multiple) session.selected = [id];
    else if (session.selected.includes(id)) session.selected = session.selected.filter((x) => x !== id);
    else if (session.selected.length < need) session.selected = [...session.selected, id];
    redraw();
  };

  const submit = () => {
    const correct = grade(question, session.selected);
    session.answered = true;
    session.results.push({ question, correct });
    store.record(question.id, correct);
    redraw();
    root.querySelector('.feedback').scrollIntoView({ block: 'nearest' });
  };

  const next = () => {
    session.index += 1;
    session.selected = [];
    session.answered = false;
    const last = session.index >= session.questions.length;
    ctx.navigate(last ? 'result' : 'quiz');
    window.scrollTo(0, 0);
  };

  const markOf = (id) => {
    if (!session.answered) return null;
    const isAnswer = question.answers.includes(id);
    const picked = session.selected.includes(id);
    if (isAnswer) return { class: 'is-correct', label: picked ? '正解（選択）' : '正解' };
    return picked ? { class: 'is-wrong', label: '不正解（選択）' } : null;
  };

  const choiceButtons = choices.map((choice) => {
    const mark = markOf(choice.id);
    return h('button', {
      type: 'button',
      class: ['choice', multiple && 'multiple', mark?.class].filter(Boolean).join(' '),
      'aria-pressed': String(session.selected.includes(choice.id)),
      disabled: session.answered,
      onclick: () => toggle(choice.id),
    }, h('span', {}, choice.text), mark && h('span', { class: 'mark' }, mark.label));
  });

  const flagButton = (on, onLabel, offLabel, toggleFn) => h('button', {
    type: 'button',
    class: 'toggle',
    'aria-pressed': String(on),
    onclick: () => {
      toggleFn(question.id);
      redraw();
    },
  }, on ? onLabel : offLabel);

  root.append(
    h('div', { class: 'quiz-bar' },
      h('button', { type: 'button', class: 'link', onclick: () => {
        ctx.session = null;
        ctx.navigate('home');
      } }, '× 中断'),
      h('span', {}, `${session.index + 1} / ${session.questions.length}`)),
    h('div', { class: 'quiz-meta' },
      h('span', { class: 'muted' }, cert.domains.find((d) => d.id === question.domain).name),
      h('div', { class: 'toggles' },
        flagButton(store.state.bookmarks.includes(question.id),
          '★ ブックマーク済', '☆ ブックマーク', store.toggleBookmark),
        flagButton(store.state.flagged.includes(question.id),
          '⚑ 要確認中', '⚐ 要確認', store.toggleFlag))),
    h('p', { class: 'question' }, question.text),
    // root.append は false を文字として表示するため、条件付きの要素は展開で渡す
    ...(multiple ? [h('p', { class: 'muted' }, `${need}つ選択してください（${session.selected.length}/${need}）`)] : []),
    h('div', { class: 'stack' }, choiceButtons),
  );

  if (!session.answered) {
    root.append(h('button', {
      type: 'button',
      class: 'primary',
      disabled: session.selected.length !== need,
      onclick: submit,
    }, '解答する'));
    return;
  }

  const { correct } = session.results.at(-1);
  const textOf = (id) => question.choices.find((c) => c.id === id).text;
  root.append(
    h('section', { class: `feedback ${correct ? 'is-correct' : 'is-wrong'}`, 'aria-live': 'polite' },
      h('h2', {}, correct ? '○ 正解' : '× 不正解'),
      h('h3', {}, 'なぜそれが正解か'),
      h('p', {}, question.explanation.why),
      question.explanation.others.length > 0 && [
        h('h3', {}, '他の選択肢との違い'),
        h('dl', {}, question.explanation.others.flatMap((o) => [
          h('dt', {}, textOf(o.choice)),
          h('dd', {}, o.note),
        ])),
      ],
      question.reference_url && h('p', {}, h('a', {
        href: question.reference_url, target: '_blank', rel: 'noopener noreferrer',
      }, '公式ドキュメントを見る ↗'))),
    h('button', { type: 'button', class: 'primary', onclick: next },
      session.index + 1 === session.questions.length ? '結果を見る' : '次の問題'),
  );
}
