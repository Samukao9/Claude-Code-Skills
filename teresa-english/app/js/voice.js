// Speaking, listening and recording. Claude's voice first, then the browser's.
import { use } from './platform.js';

const CLAUDE_VOICES = ['airy', 'rounded', 'glassy', 'buttery'];
// Most frequent first: when two of them want the same voice, the first one here keeps it. Chosen so that people who share scenes rarely clash.
const CAST = {
  Rafael: 'rounded', Dev: 'buttery', Lucia: 'airy', Maya: 'glassy', Tyler: 'buttery', Grace: 'glassy', 'Mrs. Novak': 'airy', Walt: 'rounded',
  Jim: 'rounded', Eleanor: 'airy', Harriet: 'airy', Okafor: 'glassy', 'Inês': 'glassy', Whitlock: 'buttery', Dolores: 'airy', Gus: 'rounded', Trudy: 'glassy',
  Judge: 'airy', Stan: 'buttery', Pike: 'buttery', Lindgren: 'buttery', 'Mrs. Lindgren': 'glassy', Herman: 'rounded', Margaret: 'airy', Clerk: 'glassy', Lawyer: 'glassy',
};

/** Each speaker of a conversation gets a voice of their own; the regular characters keep the same one across units. */
export function castVoices(names) {
  const out = {}, free = new Set(CLAUDE_VOICES);
  const people = [...new Set(names)];
  const give = (n, v) => { out[n] = v; free.delete(v); };
  for (const n of Object.keys(CAST)) if (people.includes(n) && free.has(CAST[n])) give(n, CAST[n]);
  for (const n of people) if (!out[n]) give(n, free.size ? [...free][0] : CLAUDE_VOICES[people.indexOf(n) % 4]);
  return out;
}

const NOVELTY = /fred|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i;
const RANK = [/natural|neural|premium|enhanced|siri/i, /google us english/i, /samantha|alex|ava|allison|aria|jenny|guy|zira|david/i];

/** American voices, best first; other English voices only when there is no American one. */
export function pickBrowserVoices(list) {
  const lang = v => v.lang.replace('_', '-').toLowerCase();
  const us = list.filter(v => lang(v) === 'en-us'), any = us.length ? us : list.filter(v => lang(v).startsWith('en'));
  const score = v => { const i = RANK.findIndex(r => r.test(v.name)); return (NOVELTY.test(v.name) ? 10 : 0) + (i < 0 ? RANK.length : i); };
  return [...any].sort((a, b) => score(a) - score(b));
}

const synth = globalThis.speechSynthesis ?? null;
const listeners = new Set();
// `halt` ends whatever has the microphone or the learner's own recording playing.
let tts = null, dictation = null, playing = false, denied = false, run = 0, halt = null;
// On a phone the platform draws a sound button and a reading waits until the learner turns it on. `waiting` tells them, once per reading.
let muted = false, waiting = null;
const tellWait = () => { const tell = waiting; waiting = null; tell?.(); };
export const prefs = { source: 'auto', rate: 1 };

const setPlaying = p => { if (p !== playing) { playing = p; listeners.forEach(fn => fn(p)); } };
export const onPlaying = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const isPlaying = () => playing;

export async function initVoice() {
  synth?.getVoices?.();
  [tts, dictation] = await Promise.all([use('tts'), use('dictation')]);
  tts?.onSound?.(({ drawn, on }) => { muted = drawn && !on; if (muted) tellWait(); });
  listeners.forEach(fn => fn(playing));
}

export const voiceSource = () => (denied ? 'denied' : tts && prefs.source !== 'browser' ? 'claude' : synth && pickBrowserVoices(synth.getVoices()).length ? 'browser' : synth ? 'maybe' : 'none');

const BREATH = 200;
/** A long text in pieces that end where a sentence ends. Chrome's online voices go silent after some seconds of one piece. */
export function breaths(text) {
  const out = [];
  for (const s of text.split(/(?<=[.!?]["')]?)(?<!\b(?:Mr|Mrs|Ms|Dr|St|[A-Z])\.) (?=["'(]?[A-Z])/)) {
    if (out.length && out.at(-1).length + s.length < BREATH) out.push(`${out.pop()} ${s}`); else out.push(s);
  }
  return out;
}

function speakInBrowser(lines, rate, mine, onLine) {
  const voices = pickBrowserVoices(synth.getVoices());
  const people = [...new Set(lines.map(l => l.who))];
  const pieces = lines.flatMap((l, i) => breaths(l.text).map(text => ({ i, who: l.who, text })));
  return pieces.reduce((before, l) => before.then(() => new Promise((ok, no) => {
    if (mine !== run) return ok();
    onLine?.(l.i);
    const u = new SpeechSynthesisUtterance(l.text), k = people.indexOf(l.who);
    u.lang = 'en-US';
    u.rate = Math.max(0.5, Math.min(1.5, rate * 0.95));
    const good = voices.filter(v => !NOVELTY.test(v.name));
    const voice = (good.length ? good : voices)[k % Math.max(1, (good.length || voices.length))];
    if (voice) u.voice = voice;
    if (k > 0 && (good.length || voices.length) < 2) u.pitch = k % 2 ? 0.75 : 1.25;
    u.onend = () => ok();
    u.onerror = e => (e.error === 'interrupted' || e.error === 'canceled' ? ok() : no({ code: e.error }));
    synth.speak(u);
  })), Promise.resolve());
}

/**
 * Reads lines aloud and resolves when it ends. Rejects with {code}.
 * @param {string | {text: string, who?: string}[]} what
 */
export async function speak(what, { rate = 1, onLine, onWait } = {}) {
  const lines = (typeof what === 'string' ? [{ text: what }] : what).map(l => ({ who: '', ...l }));
  stop();
  const mine = ++run, pace = Math.max(0.7, Math.min(1.5, rate * prefs.rate));
  setPlaying(true);
  try {
    if (voiceSource() === 'claude') {
      const cast = castVoices(lines.map(l => l.who).filter(Boolean));
      const off = onLine ? tts.onLine?.(({ line }) => mine === run && onLine(line)) : null;
      waiting = onWait;
      if (muted) tellWait();
      try {
        await tts.speak(lines.map(l => ({ text: l.text, language: 'en', ...(cast[l.who] && { voice: cast[l.who] }) })), { rate: pace });
        return;
      } catch (e) {
        if (mine !== run || e?.code === 'viewer_stopped' || e?.code === 'stopped') return;
        if (e?.code === 'not_granted') { denied = true; throw e; }
        if (!synth) throw e;
      } finally { if (mine === run) waiting = null; if (typeof off === 'function') off(); }
    }
    if (!synth || denied) throw { code: denied ? 'not_granted' : 'no_voice' };
    await speakInBrowser(lines, pace, mine, onLine);
  } finally { if (mine === run) setPlaying(false); }
}

/** Silence: nothing is played, heard or recorded after this. */
export function stop() {
  run++;
  const end = halt;
  halt = null;
  end?.();
  try { tts?.stop?.(); } catch { /* nothing was playing */ }
  synth?.cancel?.();
  setPlaying(false);
}

export const explainVoice = e => (e?.code === 'not_granted' ? 'A voz está desligada nesta página. Ligue-a no menu do artifact ou leia o texto em voz alta.'
  : e?.code === 'rate_limited' ? 'O limite da voz foi atingido. Tente de novo mais tarde.' : 'Este navegador não tem voz em inglês. No Chrome e no Edge, em computador, ela funciona.');

const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
let refused = false;
export const canListen = () => !refused && !!(dictation || Recognition);

/** Call straight from a click. `onText` gets the whole text so far. */
export function listen({ onText, onEnd }) {
  stop();
  let settled = '', closed = false;
  const join = extra => `${settled} ${extra}`.trim().replace(/\s+/g, ' ');
  const end = code => { if (closed) return; closed = true; if (halt === session) halt = null; off.forEach(f => typeof f === 'function' && f()); if (code === 'not_granted') refused = true; onEnd?.(code); };
  const off = [];
  let session;
  if (dictation) {
    off.push(dictation.onPartial(({ text }) => onText(join(text))), dictation.onFinal(({ text }) => { settled = join(text); onText(settled); }));
    off.push(dictation.onState(({ state, reason }) => { if (state === 'idle' && reason !== undefined) end(); }));
    dictation.start({ language: 'en-US' }).catch(e => end(e?.code ?? 'failed'));
    session = () => Promise.resolve(dictation.stop()).catch(() => {}).then(() => end());
  } else {
    const r = new Recognition();
    Object.assign(r, { lang: 'en-US', interimResults: true, continuous: true });
    r.onresult = e => {
      const all = [...e.results];
      settled = all.filter(x => x.isFinal).map(x => x[0].transcript).join(' ').trim();
      onText(join(all.filter(x => !x.isFinal).map(x => x[0].transcript).join(' ')));
    };
    r.onerror = e => end(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'not_granted' : e.error === 'no-speech' ? 'silent' : 'failed');
    r.onend = () => end();
    try { r.start(); } catch { end('failed'); }
    session = () => r.stop();
  }
  if (!closed) halt = session;
  return { stop: session };
}

export const explainListen = code => (code === 'not_granted' ? 'O microfone não está liberado nesta página. Para usar, libere-o nas permissões e recarregue.'
  : code === 'dismissed' ? 'O microfone ainda não foi liberado. Toque de novo e permita.'
  : code === 'silent' ? 'Não ouvi nada. Tente de novo, mais perto do microfone.' : code ? 'O reconhecimento de voz falhou. Tente de novo.' : '');

let noMic = false, tape = '';
export const canRecord = () => !noMic && !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

/** Records the learner for their own comparison. The audio stays in memory and is never sent. `done` gives its address when it ends, whoever ends it. */
export async function record() {
  stop();
  const mine = run;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (e?.name !== 'AbortError') noMic = true; throw { code: 'not_granted' }; }
  const free = () => stream.getTracks().forEach(t => t.stop());
  if (mine !== run) { free(); throw { code: 'cancelled' }; }
  const rec = new MediaRecorder(stream), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const done = new Promise(ok => { rec.onstop = () => { free(); URL.revokeObjectURL(tape); ok(tape = URL.createObjectURL(new Blob(parts, { type: rec.mimeType }))); }; });
  const end = () => { if (halt === end) halt = null; if (rec.state !== 'inactive') rec.stop(); return done; };
  halt = end;
  rec.start();
  return { stop: end, done };
}

export function playBack(url) {
  stop();
  const player = new Audio(url);
  halt = () => player.pause();
  player.play().catch(() => { /* stopped before it began */ });
}
