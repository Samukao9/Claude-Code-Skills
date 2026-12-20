// Study progress: quick checks, exam results, flashcards, drills and the last lesson.
// Pure functions that never change their inputs (db snapshots arrive frozen).
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const num = x => (Number.isFinite(x) ? x : 0);

export const emptyProgress = () => ({ v: 1, lessons: {}, cards: {}, exams: {}, drills: { right: 0, total: 0, by: {} }, lastLesson: null, at: 0 });

export const hasProgress = p => Object.keys(p.lessons).length > 0 || Object.keys(p.cards).length > 0
  || Object.keys(p.exams).length > 0 || p.drills.total > 0;

export function recordCheck(p, lessonId, idx, ok, now) {
  const prev = p.lessons[lessonId] || { checks: {}, at: 0 };
  const checks = { ...prev.checks, [idx]: Boolean(prev.checks[idx] || ok) };
  return { ...p, lessons: { ...p.lessons, [lessonId]: { checks, at: now } }, at: now };
}

const better = (x, y) => {
  if (!x || !y) return x || y || null;
  if (x.passed !== y.passed) return x.passed ? x : y;
  if (x.correct !== y.correct) return x.correct > y.correct ? x : y;
  return later(x, y);
};

function later(x, y) {
  if (!x || !y) return x || y || null;
  if (x.at !== y.at) return x.at > y.at ? x : y;
  return JSON.stringify(x) >= JSON.stringify(y) ? x : y;
}

export function recordExam(p, examId, r, now) {
  const run = { correct: r.correct, total: r.total, passed: r.passed, criticalMissed: [...(r.criticalMissed || [])], at: now };
  const prev = p.exams[examId] || {};
  return { ...p, exams: { ...p.exams, [examId]: { last: run, best: better(prev.best, run) } }, at: now };
}

export function recordCard(p, card, now) {
  return { ...p, cards: { ...p.cards, [card.id]: { box: card.box, due: card.due, at: now } }, at: now };
}

// Drills are counted per device, so drills done offline on two devices add up after a sync.
// Counts saved before devices were tracked are kept under "before".
function drillsBy(d) {
  const o = obj(d);
  const by = {};
  for (const [k, v] of Object.entries(obj(o.by))) by[k] = { right: num(obj(v).right), total: num(obj(v).total) };
  if (!Object.keys(by).length && num(o.total) > 0) by.before = { right: num(o.right), total: num(o.total) };
  return by;
}
function sumDrills(by) {
  let right = 0;
  let total = 0;
  for (const d of Object.values(by)) { right += d.right; total += d.total; }
  return { right, total, by };
}

export function recordDrill(p, ok, now, device = 'here') {
  const by = drillsBy(p.drills);
  const d = by[device] || { right: 0, total: 0 };
  by[device] = { right: d.right + (ok ? 1 : 0), total: d.total + 1 };
  return { ...p, drills: sumDrills(by), at: now };
}

export const setLastLesson = (p, id, now) => ({ ...p, lastLesson: { id, at: now }, at: now });

function normalize(x) {
  const p = obj(x);
  const e = emptyProgress();
  const lessons = {};
  for (const [id, l] of Object.entries(obj(p.lessons))) {
    const checks = {};
    for (const [i, v] of Object.entries(obj(obj(l).checks))) checks[i] = v === true;
    lessons[id] = { checks, at: num(obj(l).at) };
  }
  const cards = {};
  for (const [id, c] of Object.entries(obj(p.cards))) {
    if (Number.isFinite(obj(c).box)) cards[id] = { box: c.box, due: num(c.due), at: num(c.at) };
  }
  const exams = {};
  for (const [id, ex] of Object.entries(obj(p.exams))) {
    if (obj(ex).last) exams[id] = { last: ex.last, best: ex.best || ex.last };
  }
  const d = obj(p.drills);
  const ll = obj(p.lastLesson);
  return {
    ...e, lessons, cards, exams,
    drills: sumDrills(drillsBy(d)),
    lastLesson: typeof ll.id === 'string' ? { id: ll.id, at: num(ll.at) } : null,
    at: num(p.at),
  };
}

export function mergeProgress(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  const lessons = {};
  for (const id of new Set([...Object.keys(x.lessons), ...Object.keys(y.lessons)])) {
    const l1 = x.lessons[id] || { checks: {}, at: 0 };
    const l2 = y.lessons[id] || { checks: {}, at: 0 };
    const checks = {};
    for (const i of new Set([...Object.keys(l1.checks), ...Object.keys(l2.checks)])) checks[i] = Boolean(l1.checks[i] || l2.checks[i]);
    lessons[id] = { checks, at: Math.max(l1.at, l2.at) };
  }
  const cards = {};
  for (const id of new Set([...Object.keys(x.cards), ...Object.keys(y.cards)])) cards[id] = later(x.cards[id], y.cards[id]);
  const exams = {};
  for (const id of new Set([...Object.keys(x.exams), ...Object.keys(y.exams)])) {
    const e1 = x.exams[id] || {};
    const e2 = y.exams[id] || {};
    exams[id] = { last: later(e1.last, e2.last), best: better(e1.best, e2.best) };
  }
  const by = { ...x.drills.by };
  for (const [k, v] of Object.entries(y.drills.by)) {
    const u = by[k];
    by[k] = !u || v.total > u.total || (v.total === u.total && v.right > u.right) ? v : u;
  }
  return { v: 1, lessons, cards, exams, drills: sumDrills(by), lastLesson: later(x.lastLesson, y.lastLesson), at: Math.max(x.at, y.at) };
}

export function lessonDone(lesson, p) {
  const l = p.lessons[lesson.id];
  return Boolean(l) && lesson.checks.every((_, i) => l.checks[i] === true);
}

export function chapterStats(lessons, p) {
  const out = [];
  for (const l of lessons) {
    let c = out.find(x => x.chapter === l.chapter);
    if (!c) out.push(c = { chapter: l.chapter, lessons: [], done: 0, total: 0, lessonsDone: 0, pct: 0 });
    c.lessons.push(l.id);
    c.total += l.checks.length;
    c.done += l.checks.filter((_, i) => p.lessons[l.id]?.checks[i] === true).length;
    if (lessonDone(l, p)) c.lessonsDone++;
  }
  for (const c of out) c.pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
  return out;
}

export function continueLesson(lessons, p) {
  const last = p.lastLesson && lessons.find(l => l.id === p.lastLesson.id);
  if (last && !lessonDone(last, p)) return last.id;
  const next = lessons.find(l => !lessonDone(l, p));
  return next ? next.id : null;
}

// Same content, whatever the key order (avoids write loops when syncing).
const canon = x => (Array.isArray(x) ? `[${x.map(canon).join(',')}]`
  : x && typeof x === 'object' ? `{${Object.keys(x).sort().map(k => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}`
    : JSON.stringify(x));

export const sameProgress = (a, b) => Boolean(a && b) && canon(a) === canon(b);
