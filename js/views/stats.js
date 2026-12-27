import { h } from '../dom.js';
import { percent, summarize } from '../quiz.js';

function row(name, s) {
  return h('tr', {},
    h('th', { scope: 'row' }, name),
    h('td', {}, percent(s.correct, s.attempts)),
    h('td', {}, `${s.answered} / ${s.total}`));
}

function copyFlagged(ids, status, fallback) {
  const text = ids.join('\n');
  const showFallback = () => {
    fallback.value = text;
    fallback.hidden = false;
    fallback.select();
    status.textContent = 'コピーできませんでした。下の欄を長押しでコピーしてください。';
  };
  if (!navigator.clipboard) {
    showFallback();
    return;
  }
  navigator.clipboard.writeText(text).then(
    () => { status.textContent = `${ids.length}件のIDをコピーしました。`; },
    showFallback,
  );
}

export function renderStats(root, ctx) {
  const { cert, questions, store } = ctx;
  const { flagged } = store.state;

  const status = h('p', { class: 'muted', role: 'status' });
  const fallback = h('textarea', { readonly: true, rows: '5', hidden: true, 'aria-label': '要確認ID' });

  const withBookmarks = h('input', { type: 'checkbox' });
  const confirmBox = h('div', { class: 'confirm', hidden: true },
    h('p', {}, '解答履歴を削除します。元に戻せません。要確認フラグは残ります。'),
    h('label', {}, withBookmarks, ' ブックマークも削除する'),
    h('button', { type: 'button', class: 'danger', onclick: () => {
      store.reset({ bookmarks: withBookmarks.checked });
      ctx.session = null;
      ctx.navigate('stats');
    } }, '削除する'),
    h('button', { type: 'button', class: 'secondary', onclick: () => { confirmBox.hidden = true; } }, 'やめる'));

  root.append(
    h('section', {},
      h('h2', {}, '成績'),
      h('table', {},
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, '分野'),
          h('th', { scope: 'col' }, '正答率'),
          h('th', { scope: 'col' }, '解答済み'))),
        h('tbody', {},
          cert.domains.map((d) => row(d.name, summarize(questions.filter((q) => q.domain === d.id), store.state)))),
        h('tfoot', {}, row('全体', summarize(questions, store.state)))),
      h('p', { class: 'muted' }, '正答率 = 正解した回数 ÷ 解答した回数')),
    h('section', {},
      h('h2', {}, '要確認の問題'),
      h('p', {}, `${flagged.length}件`),
      h('button', {
        type: 'button',
        class: 'secondary',
        disabled: flagged.length === 0,
        onclick: () => copyFlagged(flagged, status, fallback),
      }, '要確認IDをコピー'),
      status,
      fallback),
    h('section', {},
      h('h2', {}, '履歴リセット'),
      h('button', { type: 'button', class: 'secondary', onclick: () => { confirmBox.hidden = false; } }, '解答履歴をリセット'),
      confirmBox),
  );
}
