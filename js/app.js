// 起動、ハッシュルーティング、資格の切替、出題セッションの管理。

import { loadCerts, loadCertData } from './data.js';
import { pickQuestions, shuffle } from './quiz.js';
import { createStore, browserStorage } from './store.js';
import { h } from './dom.js';
import { renderHome } from './views/home.js';
import { renderQuiz } from './views/quiz.js';
import { renderResult } from './views/result.js';
import { renderStats } from './views/stats.js';
import { renderGlossary } from './views/glossary.js';

const SETTINGS_KEY = 'awsquiz:v1:settings';
const ROUTES = {
  home: renderHome,
  quiz: renderQuiz,
  result: renderResult,
  stats: renderStats,
  glossary: renderGlossary,
};

const view = document.getElementById('view');
const notice = document.getElementById('notice');
const tabs = document.getElementById('tabs');
const certSelect = document.getElementById('cert-select');

const ctx = { cert: null, questions: [], terms: [], errors: [], store: null, session: null };

function savedCertId() {
  try {
    return JSON.parse(browserStorage()?.getItem(SETTINGS_KEY))?.certId;
  } catch {
    return undefined;
  }
}

function saveCertId(certId) {
  try {
    browserStorage()?.setItem(SETTINGS_KEY, JSON.stringify({ certId }));
  } catch {
    // 保存できない場合の警告は store 側で表示する
  }
}

ctx.startSession = (pool, mode) => {
  const questions = pickQuestions(pool, mode);
  if (questions.length === 0) return;
  ctx.session = {
    questions,
    choices: questions.map((q) => shuffle(q.choices)),
    index: 0,
    selected: [],
    answered: false,
    results: [],
  };
  ctx.navigate('quiz');
};

ctx.navigate = (route) => {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
};

ctx.refreshNotice = () => {
  const messages = [ctx.store.warning];
  if (ctx.errors.length) {
    messages.push(`不正な問題データを${ctx.errors.length}件除外しました（詳細は開発者コンソール）。`);
  }
  notice.textContent = messages.filter(Boolean).join(' ');
  notice.hidden = notice.textContent === '';
};

function currentRoute() {
  const route = location.hash.slice(1);
  const { session } = ctx;
  const finished = session && session.index >= session.questions.length;
  if (route === 'quiz' && (!session || finished)) return 'home';
  if (route === 'result' && !finished) return 'home';
  return Object.hasOwn(ROUTES, route) ? route : 'home';
}

function render() {
  if (!ctx.store) return;
  const route = currentRoute();
  if (location.hash && location.hash !== `#${route}`) history.replaceState(null, '', `#${route}`);
  tabs.hidden = route === 'quiz';
  for (const link of tabs.querySelectorAll('a')) {
    link.toggleAttribute('aria-current', link.hash === `#${route}`);
  }
  view.replaceChildren();
  ROUTES[route](view, ctx);
  ctx.refreshNotice();
}

async function selectCert(cert) {
  const data = await loadCertData(cert);
  Object.assign(ctx, data, { cert, store: createStore(cert.id), session: null });
  if (data.errors.length) console.warn('除外した問題:', data.errors);
  document.getElementById('app-title').textContent = `${cert.id} 試験対策`;
  document.title = `${cert.id} 試験対策クイズ`;
}

function showFailure(error) {
  console.error(error);
  view.replaceChildren(h('p', { class: 'notice' }, `読み込みに失敗しました: ${error.message}`));
}

async function boot() {
  const certs = await loadCerts();
  const cert = certs.find((c) => c.id === savedCertId()) ?? certs[0];
  await selectCert(cert);

  if (certs.length > 1) {
    certSelect.append(...certs.map((c) => h('option', { value: c.id }, c.id)));
    certSelect.value = cert.id;
    certSelect.hidden = false;
    certSelect.addEventListener('change', async () => {
      try {
        await selectCert(certs.find((c) => c.id === certSelect.value));
        saveCertId(certSelect.value);
        ctx.navigate('home');
      } catch (error) {
        showFailure(error);
      }
    });
  }

  window.addEventListener('hashchange', () => {
    render();
    window.scrollTo(0, 0);
  });
  render();
}

boot().catch(showFailure);
