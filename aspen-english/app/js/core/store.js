// Keeps the learner's state on this device and, when there is one, in the private database.
import { newState, mergeStates, sortErrors, sortPending, parseRegister } from './progress.js';

/** What has a document of its own: each unit, and each kind of practice that belongs to none. The lists alone could fill the one of the learner. */
const HOME = /^(?:[a-z]\d{3}|aux|bench|guia|list|livre|tense|verb)(?=:)/;
/** The name the app had when people started to save progress. It stays, so that nobody loses anything. */
const PREFIX = 'teresa:';
/** The database refuses these for what one document is; the others can still go. */
const REFUSED = ['invalid_argument', 'too_large'];
/** The longest pause between two tries when the database does not answer, in ms. */
const SLOWEST = 300_000;

/** One document for the learner, one per unit and one per kind of practice, so none of them grows past what the database accepts. */
export function split(state) {
  const { units, mem, mine, errors, pend, ...rest } = state;
  const parts = { main: { ...rest, mem: {}, mine: {} } };
  const part = name => (parts[name] ??= { steps: {}, mem: {}, mine: {} });
  const home = key => { const own = HOME.exec(key)?.[0]; return own ? part(own) : parts.main; };
  for (const [unit, u] of Object.entries(units)) part(unit).steps = u.steps;
  // Mistakes ("e:") used to be here too; each one keeps its own count now.
  for (const [k, v] of Object.entries(mem)) if (!k.startsWith('e:')) home(k).mem[k] = v;
  for (const [k, v] of Object.entries(mine)) home(k).mine[k] = v;
  for (const [name, list] of [['errors', errors], ['pend', pend]]) for (const x of list) (home(`${x.unit}:`)[name] ??= []).push(x);
  return parts;
}

export function join({ main = {}, ...parts }) {
  const { mem = {}, mine = {}, errors = [], pend = [], ...rest } = main;
  const state = { ...newState(), ...rest, units: {}, mem: { ...mem }, mine: { ...mine } };
  for (const [unit, p] of Object.entries(parts)) {
    if (Object.keys(p.steps ?? {}).length) state.units[unit] = { steps: p.steps };
    Object.assign(state.mem, p.mem);
    Object.assign(state.mine, p.mine);
  }
  const every = name => Object.values(parts).flatMap(p => p[name] ?? []);
  return { ...state, errors: sortErrors([...errors, ...every('errors')]), pend: sortPending([...pend, ...every('pend')]) };
}

const parse = json => { try { return JSON.parse(json); } catch { return null; } };
const encode = state => Object.fromEntries(Object.entries(split(state)).map(([k, v]) => [k, JSON.stringify(v)]));
const decode = docs => join(Object.fromEntries(Object.entries(docs).map(([k, v]) => [k, parse(v)]).filter(([, v]) => v)));

/**
 * @param {{storage?: Storage|null, now?: () => number, wait?: number, retry?: number, bring?: (read: () => Promise<void>) => unknown}} opts
 * `wait`: pause before sending, in ms. `retry`: pause before the first new try after a failure; it doubles each time.
 * `bring`: runs each read that the store starts by itself, so the page can follow what came.
 */
export function createStore({ storage = null, now = Date.now, wait = 1200, retry = 15_000, bring = read => read() } = {}) {
  const listeners = new Set();
  let local = false, deeds = 0, state = newState(), kept = {};
  let remote = null, ready = false, sent = {}, timer = 0, tries = 0, status = 'local', sending = null;

  try {
    const names = parse(storage?.getItem(`${PREFIX}parts`)) ?? ['main'];
    kept = Object.fromEntries(names.map(n => [n, storage?.getItem(PREFIX + n)]).filter(([, v]) => v));
    if (Object.keys(kept).length) state = decode(kept);
    storage?.setItem(`${PREFIX}ok`, '1');
    local = !!storage;
  } catch { state = newState(); }

  const tell = () => listeners.forEach(fn => fn(state, status));
  const setStatus = s => { if (s !== status) { status = s; tell(); } };

  function keep() {
    if (!local) return;
    const docs = encode(state);
    try {
      for (const [k, v] of Object.entries(docs)) if (kept[k] !== v) storage.setItem(PREFIX + k, v);
      storage.setItem(`${PREFIX}parts`, JSON.stringify(Object.keys(docs)));
      kept = docs;
    } catch { local = false; tell(); }
  }

  let due = false;
  /** One answer can change several things: they are written once, right after them. */
  const keepSoon = () => { if (due) return; due = true; queueMicrotask(() => { due = false; keep(); }); };

  /** Nothing goes out before the first real read: until then, each turn asks for it again. */
  const plan = ms => { clearTimeout(timer); timer = setTimeout(() => (ready ? flush() : bring(sync)), ms); };
  const again = () => plan(Math.min(retry * 2 ** tries++, SLOWEST));

  async function send() {
    const refused = {};
    setStatus('syncing');
    try {
      for (let more = true; more;) {
        more = false;
        for (const [name, json] of Object.entries(encode(state))) {
          if (sent[name] === json || refused[name] === json) continue;
          try { await remote.save(name, json); sent[name] = json; } catch (e) { if (!REFUSED.includes(e?.code)) throw e; refused[name] = json; }
          more = true;
        }
      }
      tries = 0;
      setStatus(Object.keys(refused).length ? 'offline' : 'synced');
    } catch { setStatus('offline'); again(); }
  }
  /** Sends what changed, one document at a time. Safe to call at any moment. */
  function flush() {
    clearTimeout(timer);
    if (!remote || !ready) return Promise.resolve();
    sending ??= send().finally(() => { sending = null; });
    return sending;
  }

  async function sync() {
    if (!remote) return;
    let answer, some;
    try { answer = await remote.load(); } catch { setStatus('offline'); again(); return; }
    try {
      some = Object.keys(answer.parts).length > 0;
      if (some) state = mergeStates(state, decode(answer.parts));
    } catch { setStatus('offline'); return; }
    if (some) {
      sent = { ...answer.parts };
      keep();
      tell();
    }
    if (answer.fresh) { ready = true; tries = 0; }
    if (ready) plan(wait); else again();
  }

  return {
    get local() { return local; },
    /** How many things the learner did here. Opening the lesson where it was is not one of them. */
    get deeds() { return deeds; },
    get: () => state,
    status: () => status,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    /** `quiet` is for what the page does by itself: it must not make this device look like the last one used. */
    update(fn, { quiet = false } = {}) {
      const next = fn(state);
      if (next === state) return state;
      state = quiet ? next : { ...next, saved: now() };
      if (!quiet) deeds++;
      keepSoon();
      tell();
      if (remote) plan(wait);
      return state;
    },
    connect(r) { remote = r; return sync(); },
    sync,
    flush,
    exportText: () => JSON.stringify({ aspen: 1, state }),
    /** @returns {'backup'|'register'|null} what the text turned out to be */
    importText(text, index) {
      const backup = parse(text.trim());
      if ((backup?.aspen || backup?.teresa) && backup.state) {
        this.update(s => mergeStates(s, { ...newState(), ...backup.state }));
        return 'backup';
      }
      const reg = parseRegister(text, index);
      if (!reg) return null;
      this.update(s => ({
        ...s,
        pos: reg.pos,
        closed: [...new Set([...s.closed, ...reg.closed])],
        errors: [...reg.errors.filter(e => !s.errors.some(x => x.fix === e.fix)).map(e => ({ ...e, unit: reg.pos.unit, why: '', tag: e.fix.toLowerCase(), fixed: 0, open: true, at: s.clock })), ...s.errors],
      }));
      return 'register';
    },
  };
}
