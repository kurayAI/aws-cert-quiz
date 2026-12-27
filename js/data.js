// JSON の読込と検証。

const GLOSSARY_PATH = 'data/glossary.json';

const REVIEW_STATUSES = ['draft', 'reviewed', 'verified'];

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isHttpsUrl = (v) => isText(v) && v.startsWith('https://');

function problemOf(q, domainIds, seen) {
  if (!q || typeof q !== 'object') return '問題がオブジェクトではありません';
  if (!isText(q.id)) return 'id がありません';
  if (seen.has(q.id)) return 'id が重複しています';
  if (!domainIds.has(q.domain)) return 'domain が certs.json にありません';
  if (!isText(q.text)) return 'text がありません';
  if (!Array.isArray(q.choices) || q.choices.length < 2
    || !q.choices.every((c) => c && isText(c.id) && isText(c.text))) return 'choices が不正です';
  const ids = new Set(q.choices.map((c) => c.id));
  if (ids.size !== q.choices.length) return 'choices の id が重複しています';
  if (!Array.isArray(q.answers) || q.answers.length < 1 || q.answers.length >= ids.size
    || new Set(q.answers).size !== q.answers.length
    || !q.answers.every((a) => ids.has(a))) return 'answers が不正です';
  if (!isText(q.explanation?.why)) return 'explanation.why がありません';
  if (q.explanation.others !== undefined && !(Array.isArray(q.explanation.others)
    && q.explanation.others.every((o) => o && ids.has(o.choice) && isText(o.note)))) {
    return 'explanation.others が不正です';
  }
  if (q.services !== undefined && !Array.isArray(q.services)) return 'services が不正です';
  return '';
}

export function validateQuestions(raw, cert) {
  const questions = [];
  const errors = [];
  if (raw?.certId !== cert.id || !Array.isArray(raw.questions)) {
    return { questions, errors: ['問題ファイルの certId または questions が不正です'] };
  }
  const domainIds = new Set(cert.domains.map((d) => d.id));
  const seen = new Set();
  raw.questions.forEach((q, i) => {
    const problem = problemOf(q, domainIds, seen);
    if (problem) {
      errors.push(`${q?.id ?? `${i + 1}件目`}: ${problem}`);
      return;
    }
    seen.add(q.id);
    questions.push({
      ...q,
      explanation: { why: q.explanation.why, others: q.explanation.others ?? [] },
      services: q.services ?? [],
      // 任意項目。不正な値は問題ごと除外せず、項目だけ無視する
      reference_url: isHttpsUrl(q.reference_url) ? q.reference_url : '',
      review_status: REVIEW_STATUSES.includes(q.review_status) ? q.review_status : 'draft',
    });
  });
  return { questions, errors };
}

async function fetchJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path} を読み込めません (HTTP ${res.status})`);
  return res.json();
}

export async function loadCerts() {
  const { certs } = await fetchJson('data/certs.json');
  if (!Array.isArray(certs) || certs.length === 0) throw new Error('data/certs.json に資格がありません');
  return certs;
}

export async function loadCertData(cert) {
  const [rawQuestions, glossary] = await Promise.all([
    fetchJson(cert.questions),
    fetchJson(GLOSSARY_PATH),
  ]);
  return { ...validateQuestions(rawQuestions, cert), terms: glossary.terms ?? [] };
}
