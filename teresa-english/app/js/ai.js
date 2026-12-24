// Asks Claude through the page. When it is not available the lesson goes on without it.
import { use } from './platform.js';
import { readJson } from './core/prompts.js';

const listeners = new Set();
let sample = null, status = 'checking';

const set = s => { if (s !== status) { status = s; listeners.forEach(fn => fn(s)); } };
export const aiReady = () => status === 'on';
export const aiStatus = () => status;
export const onAi = fn => { listeners.add(fn); return () => listeners.delete(fn); };

export async function initAi() {
  sample = await use('sample');
  set(sample ? 'on' : 'off');
}

const MESSAGE = {
  not_granted: 'O acesso ao Claude está desligado nesta página. A aula continua sem ele.',
  sampling_disabled: 'O Claude não está disponível nesta conta. A aula continua sem ele.',
  rate_limited: 'O limite de uso do Claude foi atingido. Seu texto está guardado: tente de novo mais tarde ou siga pela conferência manual.',
  bad_reply: 'A resposta do Claude veio incompleta. Tente de novo.',
  cancelled: 'Pedido cancelado.',
  session_expired: 'Sua sessão no Claude terminou. Entre de novo e repita o pedido: seu texto está guardado.',
  refused: 'O Claude não quis responder a este texto. Mude o texto ou siga pela conferência manual.',
};
const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
export const explainAi = e => MESSAGE[e?.code] ?? 'O Claude não respondeu agora. Seu texto está guardado: tente de novo ou siga pela conferência manual.';

/** Fails as soon as the request is cancelled, even if the other side takes a while to notice. */
const cancelled = signal => new Promise((_, no) => {
  const end = () => no({ code: 'cancelled' });
  if (signal.aborted) end(); else signal.addEventListener('abort', end, { once: true });
});

/** @returns {Promise<string>} */
export async function ask(input, { onText, signal, images } = {}) {
  if (!sample) throw { code: 'not_granted' };
  try {
    const asked = sample(input, { cache: false, ...(signal && { signal }), ...(images && { images }), ...(onText && { onText: ({ text: t }) => { if (!signal?.aborted) onText(t); } }) });
    const { text } = await (signal ? Promise.race([asked, cancelled(signal)]) : asked);
    return text;
  } catch (e) {
    if (GONE.includes(e?.code)) set('off');
    throw e;
  }
}

/** Asks for JSON and only returns what `read` accepts. Tries once more before giving up on a malformed reply. */
export async function askFor(read, input, opts) {
  for (let i = 0; i < 2; i++) {
    const value = read(readJson(await ask(input, opts)));
    if (value) return value;
  }
  throw { code: 'bad_reply' };
}

/** How many images one question can carry. 0 when this view cannot send any. */
export async function imageLimit() {
  try { return (await sample?.limits?.())?.images?.maxCount ?? 0; } catch { return 0; }
}
