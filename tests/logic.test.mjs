import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPool, pickQuestions, grade, summarize } from '../js/quiz.js';
import { createStore } from '../js/store.js';
import { validateQuestions } from '../js/data.js';

const q = (id, domain = 'a', answers = ['x']) => ({
  id, domain, text: id, answers,
  choices: [{ id: 'x', text: 'x' }, { id: 'y', text: 'y' }, { id: 'z', text: 'z' }],
  explanation: { why: 'w', others: [] }, services: [],
});

const memoryStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
};

test('複数選択は完全一致のみ正解', () => {
  const multi = q('m', 'a', ['x', 'y']);
  assert.equal(grade(multi, ['y', 'x']), true);
  assert.equal(grade(multi, ['x']), false);
  assert.equal(grade(multi, ['x', 'y', 'z']), false);
  assert.equal(grade(multi, ['x', 'z']), false);
});

test('誤答は2回連続正解で外れ、再び間違えると戻る', () => {
  const store = createStore('T', memoryStorage());
  const questions = [q('1')];
  const wrong = () => filterPool(questions, store.state, ['a'], 'wrong').length;
  store.record('1', false);
  assert.equal(wrong(), 1);
  store.record('1', true);
  assert.equal(wrong(), 1);
  store.record('1', true);
  assert.equal(wrong(), 0);
  store.record('1', false);
  assert.equal(wrong(), 1);
});

test('一度も間違えていない問題は誤答に入らない', () => {
  const store = createStore('T', memoryStorage());
  store.record('1', true);
  assert.equal(filterPool([q('1')], store.state, ['a'], 'wrong').length, 0);
});

test('分野フィルタは全モードに効く', () => {
  const store = createStore('T', memoryStorage());
  const questions = [q('1', 'a'), q('2', 'b')];
  store.toggleBookmark('1');
  store.toggleBookmark('2');
  for (const mode of ['random', 'unanswered', 'bookmark']) {
    assert.deepEqual(filterPool(questions, store.state, ['b'], mode).map((x) => x.id), ['2'], mode);
  }
  assert.equal(filterPool(questions, store.state, [], 'random').length, 0);
});

test('ランダムは最大10問、他のモードは全問', () => {
  const pool = Array.from({ length: 15 }, (_, i) => q(String(i)));
  assert.equal(pickQuestions(pool, 'random').length, 10);
  assert.equal(pickQuestions(pool, 'unanswered').length, 15);
  assert.equal(pickQuestions(pool.slice(0, 3), 'random').length, 3);
  assert.equal(new Set(pickQuestions(pool, 'unanswered').map((x) => x.id)).size, 15);
});

test('正答率は正解回数÷解答回数', () => {
  const store = createStore('T', memoryStorage());
  store.record('1', true);
  store.record('1', false);
  store.record('2', true);
  const s = summarize([q('1'), q('2'), q('3')], store.state);
  assert.deepEqual(s, { total: 3, answered: 2, attempts: 3, correct: 2 });
});

test('保存した内容は再読込後も残り、リセットはブックマークを残せる', () => {
  const storage = memoryStorage();
  const first = createStore('T', storage);
  first.record('1', false);
  first.toggleBookmark('1');
  first.setDomains(['a']);
  const second = createStore('T', storage);
  assert.equal(second.state.progress['1'].attempts, 1);
  assert.deepEqual(second.state.bookmarks, ['1']);
  assert.deepEqual(second.state.domains, ['a']);
  second.reset();
  assert.deepEqual(createStore('T', storage).state.progress, {});
  assert.deepEqual(createStore('T', storage).state.bookmarks, ['1']);
  second.reset({ bookmarks: true });
  assert.deepEqual(createStore('T', storage).state.bookmarks, []);
});

test('壊れた保存データは上書きせず警告し、リセットで復帰する', () => {
  const storage = memoryStorage();
  storage.setItem('awsquiz:v1:T', '{broken');
  const store = createStore('T', storage);
  assert.ok(store.warning);
  store.record('1', true);
  assert.equal(storage.getItem('awsquiz:v1:T'), '{broken');
  store.reset();
  assert.equal(store.warning, '');
  assert.notEqual(storage.getItem('awsquiz:v1:T'), '{broken');
});

test('保存できない環境でもメモリ上で動く', () => {
  const store = createStore('T', null);
  store.record('1', true);
  assert.equal(store.state.progress['1'].correct, 1);
  assert.ok(store.warning);
});

test('型のおかしい保存値は捨てる', () => {
  const storage = memoryStorage();
  storage.setItem('awsquiz:v1:T', JSON.stringify({ progress: { 1: null, 2: 'x' }, bookmarks: 'x', domains: 5 }));
  const store = createStore('T', storage);
  assert.deepEqual(store.state, { progress: {}, bookmarks: [], flagged: [], domains: null });
});

test('不正な問題は除外する', () => {
  const bad = [
    q('1'), q('1'),
    q('2', 'nope'),
    q('3', 'a', ['missing']),
    { id: '4' }, null,
  ];
  const result = validateQuestions({ certId: 'T', questions: bad }, { id: 'T', domains: [{ id: 'a' }] });
  assert.deepEqual(result.questions.map((x) => x.id), ['1']);
  assert.equal(result.errors.length, 5);
});

test('要確認フラグは保存され、履歴リセットでは消えない', () => {
  const storage = memoryStorage();
  const store = createStore('T', storage);
  store.toggleFlag('1');
  store.toggleFlag('2');
  store.toggleFlag('2');
  store.reset({ bookmarks: true });
  assert.deepEqual(createStore('T', storage).state.flagged, ['1']);
});

test('reference_url は https のみ、review_status は既定が draft', () => {
  const cert = { id: 'T', domains: [{ id: 'a' }] };
  const questions = [
    { ...q('1'), reference_url: 'https://docs.aws.amazon.com/x', review_status: 'verified' },
    { ...q('2'), reference_url: 'javascript:alert(1)', review_status: 'ok' },
  ];
  const result = validateQuestions({ certId: 'T', questions }, cert);
  assert.deepEqual(result.questions.map((x) => [x.reference_url, x.review_status]), [
    ['https://docs.aws.amazon.com/x', 'verified'],
    ['', 'draft'],
  ]);
});
