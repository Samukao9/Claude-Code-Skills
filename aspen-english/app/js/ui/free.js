// The free practice: a conversation about anything, a text of the learner's own, and an idea to say in English.
import { h, button, textbox } from './dom.js';
import { page, part, later, reach, choice } from './page.js';
import { freeTalk, ownTalk, freeText, freeSay, subjectOf, READERS } from '../core/free.js';
import { aiStatus, onAi } from '../ai.js';
import { loadFree } from '../data.js';

const free = (...x) => { const node = part(...x); node.classList.add('free'); return node; };
/** What was typed or chosen is still here on the way back from a practice. */
const kept = { subject: '', partner: null, reader: 'amigos', idea: '' };

/** A field with its button. Empty, it asks for something and takes the focus. */
function asking(field, go, empty, onGo) {
  const say = h('p', { class: 'small', role: 'status', hidden: true });
  const send = () => { const text = field.value.trim(); say.hidden = !!subjectOf(text); if (!say.hidden) { say.textContent = empty; field.focus(); return; } onGo(text); };
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  go.addEventListener('click', send);
  return say;
}

function talking(actions, { scenes, partners }) {
  const who = key => partners.find(p => p.key === key) ?? partners[0], how = h('span', { class: 'small muted' }, who(kept.partner).about);
  const subject = h('input', { class: 'field pt', type: 'text', maxlength: 120, placeholder: 'Por exemplo: o jogo de ontem', autocomplete: 'off', enterkeyhint: 'go', on: { input: () => { kept.subject = subject.value; } } });
  subject.value = kept.subject;
  const go = button('Conversar sobre isto', { icon: 'talk', kind: 'main' });
  const empty = asking(subject, go, 'Escreva um assunto antes. Uma palavra já serve.', text => actions.practise(`Prática livre: ${subjectOf(text)}`, async () => ownTalk(who(kept.partner), text)));
  return free('Conversar',
    h('p', {}, 'A outra pessoa reage ao que você diz e sempre traz um imprevisto. A correção só vem no fim.'),
    h('ul', { class: 'subjects' }, scenes.map(x => h('li', { id: `assunto-${x.key}` }, h('button', { type: 'button', class: 'btn', on: { click: () => actions.practise(`Prática livre: ${x.name}`, async () => freeTalk(x)) } }, h('strong', {}, x.name), h('span', { class: 'small muted' }, x.about))))),
    h('div', { class: 'own' }, h('label', { class: 'lab' }, 'Outro assunto', subject), empty,
      h('div', { class: 'lab' }, h('span', {}, 'Do outro lado'), choice('Quem está do outro lado', partners.map(p => [p.key, p.name]), who(kept.partner).key, key => { kept.partner = key; how.textContent = who(key).about; }), how), h('div', { class: 'row' }, go)));
}

const bringing = actions => free('Corrigir um texto seu',
  h('p', {}, 'Mensagem, e-mail, legenda, redação: o que você escreveu ou está para escrever. Você vê o seu texto, a correção, o jeito mais natural e o porquê de cada ponto.'),
  h('div', { class: 'lab' }, h('span', {}, 'Quem vai ler'), choice('Quem vai ler o texto', Object.entries(READERS).map(([k, [, name]]) => [k, name]), kept.reader, key => { kept.reader = key; })),
  h('div', { class: 'row' }, button('Trazer um texto', { icon: 'pen', on: () => { const { reader } = kept; actions.practise(`Prática livre: ${READERS[reader][0]}`, async round => freeText(reader, round)); } })));

function saying(actions) {
  const idea = textbox({ rows: 2, lang: 'pt-BR', enterkeyhint: 'go', placeholder: 'Por exemplo: queria trocar de turno, mas sem parecer folgado.', onInput: v => { kept.idea = v; } }), go = button('Tentar em inglês', { icon: 'pen' });
  idea.value = kept.idea;
  idea.classList.add('pt');
  requestAnimationFrame(() => idea.fit());
  const empty = asking(idea, go, 'Escreva antes, em português, o que você quer dizer.', text => actions.practise('Prática livre', async round => freeSay(text, round)));
  return free('Dizer em inglês o que você precisa', h('p', {}, 'Primeiro você tenta. Só depois vê como se diz.'), h('label', { class: 'lab' }, 'O que você quer dizer, em português', idea), empty, h('div', { class: 'row' }, go));
}

/** Without Claude the page still works, in another way, and it says so. */
function without() {
  const node = h('p', { class: 'muted' }, 'O Claude não está nesta página. A conversa segue um roteiro, e no lugar da correção vem uma lista para você conferir, com o pedido pronto para copiar.');
  const draw = () => { node.hidden = aiStatus() !== 'off'; };
  draw();
  const stop = onAi(() => { if (node.isConnected) draw(); else stop(); });
  return node;
}

export const freePart = (app, actions, [key]) => page({ title: 'Prática livre', lead: 'Fora da pista marcada, o assunto é seu.', back: ['#guia', 'Guia'], seed: 61 }, without(),
  later(loadFree, all => {
    if (key) requestAnimationFrame(() => reach(document.getElementById(`assunto-${key}`)));
    return [talking(actions, all), bringing(actions), saying(actions)];
  }));
