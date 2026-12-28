// Speaking, listening and recording. Claude's voice first, then the browser's.
import { use } from './platform.js';
import { sentences } from './core/markup.js';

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
// `halt` ends whatever has the microphone or the learner's own recording playing. `closing` is a microphone on its way to being off.
let tts = null, dictation = null, playing = false, denied = false, run = 0, halt = null, closing = null;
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
  for (const s of sentences(text)) {
    if (out.length && out.at(-1).length + s.length < BREATH) out.push(`${out.pop()} ${s}`); else out.push(s);
  }
  return out;
}

/** What the browser is saying. Without a hold on it, some browsers throw it away halfway and never tell that it ended. */
let saying = null;
/** The first piece is said before this returns: on a phone the voice has to come straight from the tap. */
async function speakInBrowser(lines, rate, mine, onLine) {
  const voices = pickBrowserVoices(synth.getVoices());
  const people = [...new Set(lines.map(l => l.who))];
  const good = voices.filter(v => !NOVELTY.test(v.name)), cast = good.length ? good : voices;
  for (const l of lines.flatMap((x, i) => breaths(x.text).map(text => ({ i, who: x.who, text })))) {
    if (mine !== run) return;
    onLine?.(l.i);
    const u = saying = new SpeechSynthesisUtterance(l.text), k = people.indexOf(l.who);
    u.lang = 'en-US';
    u.rate = Math.max(0.5, Math.min(1.5, rate * 0.95));
    if (cast.length) u.voice = cast[k % cast.length];
    if (k > 0 && cast.length < 2) u.pitch = k % 2 ? 0.75 : 1.25;
    await new Promise((ok, no) => {
      u.onend = () => ok();
      u.onerror = e => (e.error === 'interrupted' || e.error === 'canceled' ? ok() : no({ code: e.error }));
      synth.speak(u);
    });
  }
}

/**
 * Reads lines aloud and resolves when it ends. Rejects with {code}.
 * @param {string | {text: string, who?: string}[]} what
 */
export async function speak(what, { rate = 1, onLine, onWait } = {}) {
  const lines = (typeof what === 'string' ? [{ text: what }] : what).map(l => ({ who: '', ...l }));
  const busy = stop();
  const mine = ++run, pace = Math.max(0.7, Math.min(1.5, rate * prefs.rate));
  setPlaying(true);
  try {
    // Claude's voice is refused while the microphone is on. With it off nothing is awaited: the voice has to come straight from the click.
    if (busy) { await busy; if (mine !== run) return; }
    if (voiceSource() === 'claude') {
      const cast = castVoices(lines.map(l => l.who).filter(Boolean));
      const off = onLine ? tts.onLine?.(({ line }) => mine === run && onLine(line)) : null;
      waiting = onWait;
      if (muted) tellWait();
      try {
        await tts.speak(lines.map(l => ({ text: l.text, language: 'en-US', ...(cast[l.who] && { voice: cast[l.who] }) })), { rate: pace });
        return;
      } catch (e) {
        if (mine !== run || e?.code === 'stopped') return;
        if (e?.code === 'not_granted') denied = true;
        // Turned off, or stopped a moment ago: the learner chose silence, and the browser's voice would talk over that.
        if (denied || e?.code === 'no_gesture' || !synth) throw e;
      } finally { if (mine === run) waiting = null; if (typeof off === 'function') off(); }
    }
    if (!synth || denied) throw { code: denied ? 'not_granted' : 'no_voice' };
    await speakInBrowser(lines, pace, mine, onLine);
  } finally { if (mine === run) setPlaying(false); }
}

/** Silence: nothing is played, heard or recorded after this. Returns a promise while the microphone is still closing, kept once it has closed. */
export function stop() {
  run++;
  const end = halt;
  halt = null;
  const last = end?.();
  if (last) { closing = last; last.then(() => { if (closing === last) closing = null; }); }
  Promise.resolve(tts?.stop()).catch(() => { /* nothing was playing */ });
  // Safari can lose what is said right after a cancel, so a browser that is quiet is left alone.
  if (synth?.speaking || synth?.pending) synth.cancel();
  setPlaying(false);
  return closing;
}

const OFF = 'A voz está desligada nesta página. Ligue-a nas permissões do artifact e recarregue.';
/** Phones and computers get a voice in English in different ways. */
const none = () => (globalThis.matchMedia?.('(pointer: coarse)').matches ? 'Não encontrei uma voz em inglês neste celular. Baixe uma nos ajustes de acessibilidade do aparelho, na parte de fala.' : 'Este navegador não tem voz em inglês. No Chrome e no Edge, em computador, ela funciona.');
const VOICE_TROUBLE = {
  not_granted: OFF,
  rate_limited: 'O limite da voz foi atingido. Tente de novo mais tarde.',
  no_gesture: 'A voz está em silêncio agora. Espere alguns segundos e toque de novo para ouvir.',
};
export const explainVoice = e => VOICE_TROUBLE[e?.code] ?? (e?.code === 'no_voice' || !synth ? none() : 'A voz do navegador falhou agora. Confira o volume e toque de novo.');
/** Why there are no sound buttons. */
export const explainSilence = () => (denied ? OFF : none());

const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
let refused = false;
export const canListen = () => !refused && !!(dictation || Recognition);

// Ways a dictation ends without anything having gone wrong.
const ENDED = ['stopped', 'viewer_stopped', 'hidden', 'time_limit'];
/** How long the last words may take, in milliseconds. After that a dictation is over, whatever the platform says. */
const LAST_WORDS = 2000;

/** Chrome on Android hands over a stretch again each time it grows, always as if it were finished, but without any confidence in it. */
const grew = (one, next) => one[0].confidence === 0 && next?.[0].transcript.trim().toLowerCase().startsWith(one[0].transcript.trim().toLowerCase());

/**
 * Call straight from a click. `onText` gets the whole text so far, `onEnd` a code only when something went wrong.
 * `stop` closes the microphone and still takes the last words, `ended` is kept when they are in, and `drop` ends at once and takes nothing more.
 */
export function listen({ onText, onEnd }) {
  stop();
  let settled = '', closed = false, limit, over;
  const ended = new Promise(ok => { over = ok; });
  const join = extra => `${settled} ${extra}`.trim().replace(/\s+/g, ' ');
  const off = [];
  const end = code => {
    if (closed) return;
    closed = true;
    clearTimeout(limit);
    over();
    if (halt === session) halt = null;
    off.forEach(f => f());
    if (['not_granted', 'no_service'].includes(code)) refused = true;
    if (code === 'unavailable') dictation = null;
    onEnd?.(ENDED.includes(code) ? undefined : code);
  };
  let hush;
  const finish = () => { if (closed) return; limit ??= setTimeout(end, LAST_WORDS); hush(); };
  // Claude's voice is refused until Claude's microphone has closed. The voice of the browser does not wait for the one of the browser.
  const session = dictation ? () => { finish(); return ended; } : finish;
  if (dictation) {
    const ear = dictation;
    // Listens to the platform only once this session is on: what comes earlier belongs to the one that is still finishing.
    const begin = () => {
      if (closed) return ear.stop();
      off.push(ear.onPartial(({ text }) => onText(join(text))), ear.onFinal(({ text }) => { settled = join(text); onText(settled); }), ear.onState(({ state, reason }) => { if (state === 'idle') end(reason); }));
    };
    ear.start({ language: 'en-US' }).then(begin).catch(e => end(e?.code ?? 'failed'));
    hush = () => ear.stop().catch(() => {}).then(() => end());
  } else {
    const r = new Recognition();
    Object.assign(r, { lang: 'en-US', interimResults: true, continuous: true });
    r.onresult = e => {
      if (closed) return;
      const all = [...e.results].filter((x, i, list) => !grew(x, list[i + 1]));
      settled = all.filter(x => x.isFinal).map(x => x[0].transcript).join(' ').trim();
      onText(join(all.filter(x => !x.isFinal).map(x => x[0].transcript).join(' ')));
    };
    r.onerror = e => end({ 'not-allowed': 'not_granted', 'service-not-allowed': 'no_service', 'audio-capture': 'no_mic', 'no-speech': 'silent' }[e.error] ?? 'failed');
    r.onend = () => end();
    hush = () => r.stop();
    // Some browsers say that it ended and go on listening.
    off.push(() => r.abort?.());
    try { r.start(); } catch { end('failed'); }
  }
  if (!closed) halt = session;
  return { stop: session, drop() { finish(); end(); }, ended };
}

const MIC_TROUBLE = {
  not_granted: 'O microfone não está liberado nesta página. Para usar, libere-o nas permissões e recarregue.',
  dismissed: 'O microfone ainda não foi liberado. Toque de novo e permita.',
  no_mic: 'Não encontrei um microfone neste aparelho.',
  no_service: 'Este aplicativo não deixa a página ouvir você. Toque no campo e use o microfone do teclado do aparelho, com o teclado em inglês: o que você disser entra como texto.',
  silent: 'Não ouvi nada. Tente de novo, mais perto do microfone.',
  rate_limited: 'O ditado está ocupado agora, talvez em outra aba. Tente de novo em instantes.',
};
export const explainListen = code => MIC_TROUBLE[code]
  ?? (code === 'unavailable' ? `O ditado do Claude não está disponível nesta conta.${canListen() ? ' Toque de novo para usar o do navegador.' : ''}` : 'O reconhecimento de voz falhou. Tente de novo.');

let noMic = false, tape = '';
export const canRecord = () => !noMic && !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

/** Records the learner for their own comparison. The audio stays in memory and is never sent. `done` gives its address when it ends, whoever ends it. */
export async function record() {
  stop();
  const mine = run;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (e?.name !== 'AbortError') noMic = true; throw { code: e?.name === 'NotFoundError' ? 'no_mic' : 'not_granted' }; }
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
