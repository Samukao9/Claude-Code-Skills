// Pronunciation, shadowing, reading aloud, transcripts and short notes.
import { h, button } from './dom.js';
import { en, hear, hearSlow, noVoice, micButton, compare, verdict, sounded, speechNotes, tapWords } from './parts.js';
import { audioBar, readingBox } from './question.js';
import { diffWords, tokens } from '../core/check.js';
import { annotate, chunk } from '../core/phonetics.js';
import { lookup, ipaOf } from '../data.js';
import { stop, canListen, canRecord } from '../voice.js';

/** The learner decides how it went. The app never grades an accent. */
function selfMark(env, { ask = 'Como saiu?', yes = 'Saiu como eu queria', no = 'Preciso praticar mais' } = {}) {
  const box = h('div', { class: 'act' });
  const done = (code, text) => { stop(); box.replaceChildren(verdict(code === 's' ? 'right' : 'near', text)); env.finish(code); };
  box.append(h('p', {}, h('strong', {}, ask)), h('div', { class: 'row' },
    button(yes, { icon: 'check', on: () => done('s', 'Registrado como avaliação sua') }),
    button(no, { icon: 'again', on: () => done('n', 'Anotado. Este ponto volta na revisão') })));
  return box;
}

/** What speech recognition understood, word by word. It is a clue about clarity, not a grade. */
function heardAs(target, heard) {
  const diff = diffWords(heard, target), missed = diff.filter(d => d.op === 'changed' || d.op === 'missing').map(d => d.b);
  if (!tokens(heard).length) return verdict('', 'Não ouvi nada. Tente de novo, mais perto do microfone.');
  return verdict(missed.length ? 'near' : 'right', missed.length ? 'O reconhecimento de voz entendeu outra coisa em alguns pontos' : 'O reconhecimento de voz entendeu tudo',
    h('p', {}, h('span', { class: 'muted' }, 'Ele ouviu: '), en(heard)),
    missed.length > 0 && h('p', {}, h('span', { class: 'muted' }, 'Capriche em: '), en(missed.join(', '))),
    h('p', { class: 'small muted' }, 'Isto mostra o que o programa entendeu. Não é uma nota da sua pronúncia: sotaque, ruído e microfone também contam.'));
}

/** Talking and recording. Where there is no microphone, or the learner refuses it, a note takes the place of the buttons. */
function speakAndCheck(target) {
  const out = h('div', { 'aria-live': 'polite' }), note = h('p', { class: 'muted' }, 'Sem microfone nesta página: repita em voz alta e compare de ouvido.');
  const look = () => { note.hidden = canListen() || canRecord(); };
  const mic = micButton({ label: 'Falar e ver o que ele entendeu', onText() {}, onEnd: (heard, code) => { look(); if (!code) out.replaceChildren(heardAs(target, heard)); } });
  look();
  return [h('div', { class: 'row' }, mic, compare(target, { onRefused: look })), note, out];
}

export function say(a, env) {
  const entry = a.single ? lookup(a.text) : null;
  return h('div', { class: 'act' },
    a.single ? h('div', { class: 'word' }, en(a.text, 'p', 'stem'), h('span', { class: 'ipa' }, `/${ipaOf(a.text)}/`)) : sounded(a.text),
    entry?.syl > 1 && h('p', { class: 'muted' }, `${entry.syl} sílabas, a forte é a ${entry.strong}ª.`),
    !a.single && speechNotes(a.text),
    noVoice() ? h('p', { class: 'muted small' }, 'Este navegador não tem voz em inglês. Use a transcrição fonética como guia.') : h('div', { class: 'row' }, hear(a.text, { kind: 'main' }), hearSlow(a.text)),
    speakAndCheck(a.text), selfMark(env));
}

export function pair(a, env) {
  const out = h('div', { 'aria-live': 'polite' }), right = a.pair[a.answer];
  const buttons = a.pair.map(w => h('button', { type: 'button', class: 'option', lang: 'en', on: { click: () => choose(w) } }, h('span', {}, w)));
  let tried = false;
  function choose(w) {
    const ok = w === right;
    buttons.forEach((b, i) => { b.disabled = true; b.classList.toggle('right', a.pair[i] === right); b.append(h('span', { class: 'ipa small' }, `/${ipaOf(a.pair[i])}/`)); });
    out.replaceChildren(verdict(ok ? 'right' : 'miss', ok ? 'Seu ouvido pegou' : `Era "${right}"`, h('p', {}, 'Ouça as duas, uma depois da outra, até a diferença ficar clara.'), h('div', { class: 'row' }, a.pair.map(x => hear(x, { label: x })))));
    if (!tried) env.finish(ok ? '1' : '0');
    tried = true;
  }
  return h('div', { class: 'act' }, audioBar({ lines: [['', right]] }), h('div', { class: 'pair' }, buttons), out);
}

export function shadow(a, env) {
  const { words } = annotate(a.text, lookup), parts = chunk(a.text);
  let k = 0;
  const pieces = parts.map(p => {
    const n = p.split(/\s+/).length, mine = words.slice(k, k += n);
    return h('button', { type: 'button', class: 'chunk', lang: 'en', 'aria-label': `Ouvir o trecho: ${p}`, on: { click: () => player(p) } }, mine.map((x, i) => [i > 0 && !mine[i - 1].link ? ' ' : '', x.pre, x.strong ? h('b', {}, x.w) : x.w, x.post, x.link && h('span', { class: 'link', 'aria-hidden': 'true' }, '‿')]));
  });
  const one = h('div', {});
  const player = p => { const b = hear(p, { rate: 0.85, label: 'Repetir o trecho' }); one.replaceChildren(b); b.click(); };
  return h('div', { class: 'act' },
    h('p', { class: 'muted' }, 'Toque em um trecho para ouvi-lo. Imite trecho por trecho e depois a frase inteira, no mesmo ritmo.'),
    h('div', { class: 'chunks' }, pieces), one,
    h('p', { class: 'small muted' }, 'Em negrito, as palavras fortes. O arco mostra onde uma palavra gruda na outra.'),
    speechNotes(a.text),
    noVoice() ? h('p', { class: 'muted small' }, 'Este navegador não tem voz em inglês. Leia em voz alta seguindo as marcas.')
      : h('div', { class: 'row' }, hearSlow(a.text, { label: 'Frase inteira, devagar' }), hear(a.text, { label: 'Velocidade natural', kind: 'main', rate: 1.05 })),
    speakAndCheck(a.text), selfMark(env, { ask: 'Você já consegue acompanhar na velocidade natural?', yes: 'Sim, junto com o modelo', no: 'Ainda tropeço' }));
}

export function readaloud(a, env) {
  const { text } = a.ctx, whole = text.paragraphs.join(' ');
  const out = h('div', { 'aria-live': 'polite' });
  const mic = micButton({ label: 'Ler em voz alta', kind: 'main', onText() {}, onEnd: (heard, code) => { if (!code) out.replaceChildren(heardAs(whole, heard)); } });
  return h('div', { class: 'act' },
    h('p', { class: 'muted' }, 'Leia uma vez em silêncio e depois em voz alta. Toque em uma palavra para ver a pronúncia.'),
    readingBox(text, env),
    h('div', { class: 'row' }, mic, !noVoice() && hear(whole, { label: 'Ouvir depois de ler' })), out,
    selfMark(env, { ask: 'Como foi a leitura?', yes: 'Li sem travar', no: 'Travei em alguns pontos' }));
}

export function transcript(a, env) {
  const { audio } = a.ctx;
  const items = audio.lines.map(([who, text]) => h('li', {}, hear([[who, text]], { label: '', kind: 'quiet' }), h('div', {}, h('p', { class: 'who' }, who), en(text, 'p'), speechNotes(text))));
  items.forEach((li, i) => li.querySelector('button').setAttribute('aria-label', `Ouvir a fala ${i + 1}, ${audio.lines[i][0]}`));
  const follow = i => items.forEach((li, k) => li.classList.toggle('now', k === i));
  env.enable('Já entendi a conversa');
  return h('div', { class: 'act' }, audioBar(audio, { onLine: follow }), tapWords(h('ol', { class: 'lines' }, items), env.word), h('p', { class: 'small muted' }, 'Toque em uma palavra para ver a pronúncia.'));
}

export function info(a, env) {
  env.enable('Entendi');
  if (!a.sound) return h('div', { class: 'act' }, h('div', { class: 'idea' }, h('p', { class: /[À-ú]/.test(a.text) ? '' : 'en', lang: /[À-ú]/.test(a.text) ? null : 'en' }, a.text)));
  const s = a.sound;
  return h('div', { class: 'act' },
    h('div', { class: 'idea' }, h('p', { class: 'stem' }, h('span', { class: 'ipa' }, s.ipa.split(' ').map(x => `/${x}/`).join('  '))), h('p', {}, s.mouth)),
    h('p', {}, h('strong', {}, 'O tropeço comum: '), s.trap),
    h('ul', { class: 'soundwords' }, s.words.map(w => h('li', {}, hear(w, { label: w }), h('span', { class: 'ipa' }, ipaOf(w) && `/${ipaOf(w)}/`)))));
}
