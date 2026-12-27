// localStorage の読み書き。保存できない場合もメモリ上で動き続ける。

const PREFIX = 'awsquiz:v1:';
const UNAVAILABLE = 'この環境では保存できないため、記録は画面を閉じると消えます。';
const BROKEN = '保存データを読み込めませんでした。成績画面で履歴をリセットすると、保存を再開します。';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0);

function sanitize(raw) {
  const state = { progress: {}, bookmarks: [], flagged: [], domains: null };
  if (!isObject(raw)) return state;
  if (isObject(raw.progress)) {
    for (const [id, p] of Object.entries(raw.progress)) {
      if (!isObject(p)) continue;
      state.progress[id] = {
        attempts: count(p.attempts),
        correct: count(p.correct),
        streak: count(p.streak),
        everWrong: p.everWrong === true,
        lastAt: typeof p.lastAt === 'string' ? p.lastAt : '',
      };
    }
  }
  if (Array.isArray(raw.bookmarks)) state.bookmarks = raw.bookmarks.filter((id) => typeof id === 'string');
  if (Array.isArray(raw.flagged)) state.flagged = raw.flagged.filter((id) => typeof id === 'string');
  if (Array.isArray(raw.domains)) state.domains = raw.domains.filter((id) => typeof id === 'string');
  return state;
}

export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createStore(certId, storage = browserStorage()) {
  const key = PREFIX + certId;
  let warning = '';
  let writable = Boolean(storage);
  let state = sanitize(null);

  if (!storage) {
    warning = UNAVAILABLE;
  } else {
    try {
      const text = storage.getItem(key);
      if (text !== null) state = sanitize(JSON.parse(text));
    } catch {
      // 壊れたデータは、本人がリセットするまで上書きしない
      writable = false;
      warning = BROKEN;
    }
  }

  function save() {
    if (!writable) return;
    try {
      storage.setItem(key, JSON.stringify(state));
      warning = '';
    } catch {
      warning = UNAVAILABLE;
    }
  }

  return {
    get state() { return state; },
    get warning() { return warning; },
    record(id, isCorrect) {
      const p = state.progress[id] ?? { attempts: 0, correct: 0, streak: 0, everWrong: false };
      state.progress[id] = {
        attempts: p.attempts + 1,
        correct: p.correct + (isCorrect ? 1 : 0),
        streak: isCorrect ? p.streak + 1 : 0,
        everWrong: p.everWrong || !isCorrect,
        lastAt: new Date().toISOString(),
      };
      save();
    },
    toggleBookmark(id) {
      state.bookmarks = state.bookmarks.includes(id)
        ? state.bookmarks.filter((x) => x !== id)
        : [...state.bookmarks, id];
      save();
    },
    toggleFlag(id) {
      state.flagged = state.flagged.includes(id)
        ? state.flagged.filter((x) => x !== id)
        : [...state.flagged, id];
      save();
    },
    setDomains(domains) {
      state.domains = [...domains];
      save();
    },
    reset({ bookmarks = false } = {}) {
      state = { ...state, progress: {}, bookmarks: bookmarks ? [] : state.bookmarks };
      writable = Boolean(storage);
      if (writable) warning = '';
      save();
    },
  };
}
