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
  aborted: 'Pedido cancelado.',
};
export const explainAi = e => MESSAGE[e?.code] ?? 'O Claude não respondeu agora. Seu texto está guardado: tente de novo ou siga pela conferência manual.';

/** @returns {Promise<string>} */
export async function ask(input, { onText, signal, images } = {}) {
  if (!sample) throw { code: 'not_granted' };
  try {
    const { text } = await sample(input, { cache: false, ...(signal && { signal }), ...(images && { images }), ...(onText && { onText: ({ text: t }) => onText(t) }) });
    return text;
  } catch (e) {
    if (e?.code === 'not_granted' || e?.code === 'sampling_disabled') set('off');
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

export async function canSendImages() {
  try { return !!(await sample?.limits?.())?.images; } catch { return false; }
}
