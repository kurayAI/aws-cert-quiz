import { h } from '../dom.js';

export function renderGlossary(root, ctx) {
  const used = new Set(ctx.questions.flatMap((q) => q.services));
  const terms = ctx.terms
    .filter((t) => used.has(t.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const list = h('div');

  const draw = (keyword) => {
    const needle = keyword.trim().toLowerCase();
    const hits = terms.filter((t) => `${t.name} ${t.summary} ${t.category}`.toLowerCase().includes(needle));
    const categories = [...new Set(hits.map((t) => t.category))].sort((a, b) => a.localeCompare(b, 'ja'));
    list.replaceChildren(...(hits.length === 0
      ? [h('p', { class: 'muted' }, '該当する用語がありません。')]
      : categories.map((category) => h('section', {},
        h('h3', {}, category),
        h('dl', {}, hits.filter((t) => t.category === category).flatMap((t) => [
          h('dt', {}, t.name),
          h('dd', {}, t.summary),
        ]))))));
  };

  root.append(
    h('h2', {}, '用語ミニ辞典'),
    h('input', {
      type: 'search',
      placeholder: 'サービス名や用途で検索',
      'aria-label': '用語の検索',
      oninput: (event) => draw(event.target.value),
    }),
    list,
  );
  draw('');
}
