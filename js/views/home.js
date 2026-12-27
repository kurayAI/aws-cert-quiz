import { h } from '../dom.js';
import { MODES, RANDOM_COUNT, filterPool } from '../quiz.js';

export function renderHome(root, ctx) {
  const { cert, questions, store } = ctx;
  const allIds = cert.domains.map((d) => d.id);
  const selected = store.state.domains?.filter((id) => allIds.includes(id)) ?? allIds;

  const chips = cert.domains.map((domain) => h('button', {
    type: 'button',
    class: 'chip',
    'aria-pressed': String(selected.includes(domain.id)),
    onclick: () => {
      store.setDomains(selected.includes(domain.id)
        ? selected.filter((id) => id !== domain.id)
        : [...selected, domain.id]);
      ctx.navigate('home');
    },
  }, domain.name));

  const modes = MODES.map((mode) => {
    const pool = filterPool(questions, store.state, selected, mode.id);
    const size = mode.id === 'random' ? Math.min(pool.length, RANDOM_COUNT) : pool.length;
    return h('button', {
      type: 'button',
      class: 'mode',
      disabled: size === 0,
      onclick: () => ctx.startSession(pool, mode.id),
    }, h('span', {}, mode.label), h('span', { class: 'count' }, `${size}問`));
  });

  root.append(
    h('section', {},
      h('h2', {}, '出題分野'),
      h('div', { class: 'chips' }, chips),
      selected.length === 0 && h('p', { class: 'muted' }, '分野を1つ以上選んでください。')),
    h('section', {},
      h('h2', {}, '出題モード'),
      h('div', { class: 'stack' }, modes),
      h('p', { class: 'muted' }, '「間違えた問題」は2回連続で正解すると外れます。')),
  );
}
