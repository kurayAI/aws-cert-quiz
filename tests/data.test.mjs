import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateQuestions } from '../js/data.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const cert = read('data/certs.json').certs[0];
const raw = read(cert.questions);
const glossary = read('data/glossary.json');
const { questions, errors } = validateQuestions(raw, cert);

test('全80問が検証を通る', () => {
  assert.deepEqual(errors, []);
  assert.equal(questions.length, 80);
});

test('分野ごとの問題数と、追加分006〜015の複数選択は2〜3問', () => {
  const counts = { concepts: 18, security: 21, technology: 23, billing: 18 };
  for (const { id } of cert.domains) {
    const list = questions.filter((q) => q.domain === id);
    assert.equal(list.length, counts[id], id);
    const added = list.filter((q) => {
      const n = Number(q.id.slice(-3));
      return n >= 6 && n <= 15;
    });
    const multi = added.filter((q) => q.answers.length > 1).length;
    assert.ok(multi >= 2 && multi <= 3, `${id}: 追加分の複数選択が${multi}問`);
  }
});

test('解説の参照先・用語・公式URLがそろっている', () => {
  const termIds = new Set(glossary.terms.map((t) => t.id));
  for (const q of raw.questions) {
    const wrong = q.choices.map((c) => c.id).filter((id) => !q.answers.includes(id));
    assert.deepEqual(q.explanation.others.map((o) => o.choice).sort(), wrong.sort(), q.id);
    for (const service of q.services) assert.ok(termIds.has(service), `${q.id}: ${service}`);
    assert.match(q.reference_url, /^https:\/\/(docs\.)?aws\.amazon\.com\//, q.id);
  }
});
