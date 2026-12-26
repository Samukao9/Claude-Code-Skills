// The diagnosis: a pole into the snow for each unit, to see how deep the learner already goes, and where to begin.
import { h, icon, button, runSign } from './dom.js';
import { en, mixed, waiting } from './parts.js';
import { page, part, later, reach } from './page.js';
import { s } from './art.js';
import { statusTag, answered } from './report.js';
import { openBook, openChat } from './side.js';
import { RUNS } from '../core/plan.js';
import { printed } from '../core/books.js';
import { judgePrompt, readJudge } from '../core/prompts.js';
import { probeStatus, probeMarks, probeAnswers, probeDrill, toAsk, roundOf, askAgain } from '../core/probe.js';
import { aiReady, askFor, explainAi } from '../ai.js';
import { loadUnit } from '../data.js';

/** Units in a block. After each one, the page of the subject shows what came out. */
const BLOCK = 5;
const TOLD = { solid: ['check', 'Já uso'], weak: ['lesson', 'Vale uma aula'], begun: ['', 'Pela metade'], none: ['', 'Sem resposta ainda'] };
export const probeTag = status => statusTag(status, TOLD[status]);

/** "3 já em uso, 1 vale uma aula", or '' before the first answer. */
export function probeSum(state, ids) {
  const of = status => ids.filter(id => probeStatus(state, id) === status).length, solid = of('solid'), weak = of('weak');
  return [solid && `${solid} já em uso`, weak && `${weak} ${weak === 1 ? 'vale' : 'valem'} uma aula`].filter(Boolean).join(', ');
}

const BIG = { step: 46, snow: 48, layer: 32, foot: 16, tip: 6 }, SMALL = { step: 13, snow: 11, layer: 9, foot: 5, tip: 2.5 };
/** A cut through the snow: a pole goes one layer deeper for each right answer, and three reach the firm ground. The text beside it says the same. */
function snowpack(app, ids, { step, snow, layer, foot, tip }, onPick) {
  const state = app.store.get(), w = (ids.length + 0.5) * step, ground = snow + layer * 3, tall = ground + foot;
  const line = (y, bend) => `M0 ${y}q${step / 2} ${-bend} ${step} 0${`t${step} 0`.repeat(ids.length)}`, wave = (y, bend) => `${line(y, bend)}V${tall}H0Z`;
  return s('svg', { class: `pack ${onPick ? '' : 'small'}`.trim(), viewBox: `0 0 ${w} ${tall}`, style: `max-width:${w}px`, 'aria-hidden': 'true' },
    ['a', 'b', 'c'].map((c, i) => s('path', { class: c, d: wave(snow + layer * i, tip * (1 - i * 0.3)) })), s('path', { class: 'ground', d: wave(ground, tip * 0.3) }), s('path', { class: 'crust', d: line(snow, tip) }),
    ids.map((id, i) => {
      const x = step * (i + 0.75), status = probeStatus(state, id), marks = probeMarks(state, id), u = app.index.byId[id];
      const deep = marks ? snow + layer * marks.replace('0', '').length + (status === 'solid' ? foot / 2 : layer / 2) : snow - tip * 2;
      const g = s('g', { class: `pole ${status}` }, s('title', {}, `${u.title}\n${TOLD[status][1]}`), onPick && s('rect', { class: 'hit', x: x - step / 2, y: 0, width: step, height: tall }), s('path', { d: `M${x} ${tip}V${deep}` }),
        status === 'weak' && s('path', { class: 'tip', d: `M${x - tip} ${deep - tip}l${tip * 2} ${tip * 2}m0 ${-tip * 2}l${-tip * 2} ${tip * 2}` }),
        status === 'solid' && onPick && s('path', { class: 'flag', d: `M${x} ${tip}l17 6-17 7z` }));
      if (onPick) g.addEventListener('click', () => onPick(id));
      return g;
    }));
}

/** The first unit, in the order of the course, that showed it deserves a lesson. */
const firstWeak = (app, ids) => ids.find(id => probeStatus(app.store.get(), id) === 'weak' && !app.store.get().closed.includes(id));
function beginHere(app, actions, id) {
  const u = app.index.byId[id];
  return h('div', { class: 'wood start-here' }, runSign(u.run), h('div', {}, h('p', {}, 'Pelas suas respostas, comece por'), en(u.title, 'strong'), h('p', {}, mixed(u.pt))),
    h('div', { class: 'row' }, button('Estudar esta unidade', { kind: 'main', on: () => actions.study(id) }), h('a', { class: 'linkish', href: `#guia/gramatica/${id}` }, 'Ver o porquê')));
}

/** Where the study guides printed in the books ask about a subject. */
const inBooks = (app, key) => Object.entries(app.books).flatMap(([k, b]) => (b.study ?? []).filter(x => x.of.includes(key)).map(x => h('li', {}, h('button', { type: 'button', class: 'linkish', on: { click: () => openBook(app.books, k, x.page, x.y) } }, `${b.short}, página ${printed(b, x.page)}`), en(x.name))));

export function probePart(app, actions, [key]) {
  const { topics, units } = app.index, topic = topics.find(t => t.key === key);
  if (topic) return subjectPage(app, actions, topic);
  const first = firstWeak(app, units.map(u => u.id)), state = app.store.get();
  return page({ title: 'Sondagem', lead: 'Escolha um assunto e veja o que você já usa sem ajuda e o que merece uma aula. Isso não encerra nenhuma unidade.', back: ['#guia', 'Guia'], seed: 71 },
    first && beginHere(app, actions, first),
    h('ul', { class: 'catalog probes' }, topics.map(t => h('li', {}, h('a', { href: `#guia/sondagem/${t.key}` }, h('strong', {}, mixed(t.pt)), h('span', { class: 'n' }, `${t.units.length} unidades`), h('span', { class: 'muted' }, mixed(t.about)), snowpack(app, t.units, SMALL), h('span', { class: 'came-out' }, probeSum(state, t.units)))))),
    part('O guia de estudo dos livros', h('p', { class: 'measure' }, 'Dois dos seus livros também trazem perguntas para descobrir o que estudar, com o número da unidade ao lado de cada uma. Abra o gabarito só depois de responder.'),
      h('ul', { class: 'shelf-rows' }, Object.entries(app.books).filter(([, b]) => b.study).flatMap(([k, b]) => [['Guia de estudo', b.study[0].page, b.study[0].y], ['Gabarito do guia', b.sections.find(x => x.name === 'Gabarito do guia').from, 0]].map(([name, p, y]) => h('li', {}, h('button', { type: 'button', class: 'linkish', on: { click: () => openBook(app.books, k, p, y) } }, `${b.short}, página ${printed(b, p)}`), h('span', {}, name)))))));
}

function subjectPage(app, actions, t) {
  const { byId } = app.index, state = app.store.get(), left = toAsk(state, t.units, roundOf(state, t.key)), begun = t.units.some(id => probeStatus(state, id) !== 'none'), first = firstWeak(app, t.units);
  const ask = (ids, opts) => actions.practise(`Sondagem: ${t.pt}`, async () => { const units = await Promise.all(ids.map(loadUnit)), now = app.store.get(); return probeDrill(units, now, roundOf(now, t.key), opts); }, { report: true });
  const over = () => { app.store.update(x => askAgain(x, t.key, t.units)); return ask(t.units.slice(0, BLOCK)); };
  const where = () => ({ unit: null, step: 'Diagnosis', activity: `Looking at the result of a diagnosis about "${t.pt}". Already in use: ${names('solid')}. Deserves a lesson: ${names('weak')}.`, open: false, learner: app.learner });
  const names = status => t.units.filter(id => probeStatus(state, id) === status).map(id => byId[id].title).join('; ') || 'nothing yet';
  const show = id => reach(document.getElementById(`sonda-${id}`));

  /** The learner says that a refused answer is also right. Aspen judges it when Claude is here; without Claude, the learner's word counts. */
  function defend(unit, { act, answer }) {
    const box = h('div', { class: 'row', 'aria-live': 'polite' });
    const accept = code => { app.store.update(x => act.keep(x, code, answer)); actions.redraw(); show(unit.id); };
    const words = Array.isArray(answer) ? act.q.stem.map(p => (Array.isArray(p) ? answer[act.q.stem.filter(Array.isArray).indexOf(p)] : p)).join('') : answer;
    async function plead() {
      if (!aiReady()) { accept('s'); return; }
      const stopper = new AbortController();
      box.replaceChildren(waiting('A Aspen está avaliando a sua resposta', () => stopper.abort()));
      try {
        const j = await askFor(readJudge, judgePrompt({ q: act.q, answer: words, unit }), { signal: stopper.signal });
        if (!box.isConnected) return;
        if (j.accept) accept('1'); else box.replaceChildren(h('p', {}, mixed(j.why)));
      } catch (e) { box.replaceChildren(h('p', {}, explainAi(e)), again()); }
    }
    const again = () => button('Minha resposta também vale', { kind: 'quiet', on: plead });
    box.append(again());
    return box;
  }

  /** One line for each unit. The ones with answers open to show them. */
  function row(id) {
    const u = byId[id], status = probeStatus(state, id), line = [h('span', {}, en(u.title), h('span', { class: 'pt' }, mixed(u.pt))), probeTag(status)], box = h('div', {});
    if (status === 'none') return h('li', { id: `sonda-${id}` }, h('a', { class: 'probed', href: `#guia/gramatica/${id}` }, line));
    const ways = h('div', { class: 'row' }, status === 'weak' && button('Estudar esta unidade', { icon: 'lesson', on: () => actions.study(id) }), button('Perguntar de novo', { icon: 'again', on: () => ask([id], { again: true }) }), h('a', { class: 'btn quiet', href: `#guia/gramatica/${id}` }, icon('root'), 'Ver o porquê'));
    const fill = () => { if (!box.children.length) box.append(later(() => loadUnit(id), unit => [h('ul', { class: 'errs' }, probeAnswers(app.store.get(), unit).map(r => answered(r, !r.ok && r.answer !== '' && defend(unit, r)))), ways])); };
    return h('li', { id: `sonda-${id}` }, h('details', { on: { toggle: fill } }, h('summary', { class: 'probed' }, line, icon('down')), box));
  }

  return page({ title: `Sondagem: ${t.pt}`, lead: 'São até três perguntas por unidade, sem pista. Quando uma não sai, a sondagem passa para a unidade seguinte. Pare onde quiser: o que você respondeu fica guardado.', back: ['#guia/sondagem', 'Sondagem'], seed: t.units.length + 71 },
    h('div', { class: 'row' }, left.length ? button(begun ? 'Continuar a sondagem' : 'Começar a sondagem', { icon: 'probe', kind: 'main', on: () => ask(left.slice(0, BLOCK)) }) : button('Sondar de novo', { icon: 'again', kind: 'main', on: over }),
      begun && button('Perguntar', { icon: 'chat', on: () => openChat(where) }),
      h('span', { class: 'muted' }, begun ? `${probeSum(state, t.units) || 'Nenhuma unidade completa ainda'}. ${left.length ? `${left.length === 1 ? 'Falta' : 'Faltam'} ${left.length} de ${t.units.length}.` : 'Todas as unidades responderam.'}` : `${t.units.length} unidades.`)),
    first && beginHere(app, actions, first),
    h('p', { class: 'measure' }, 'No desenho, cada haste é uma unidade. Ela desce uma camada de neve a cada resposta certa, e com três chega ao chão firme.'),
    Object.entries(RUNS).map(([run, r]) => { const mine = t.units.filter(id => byId[id].run === run); return mine.length > 0 && h('section', { class: 'part', data: { run } }, h('h2', { class: 'line' }, runSign(run), `${r.name}, ${r.level}`), snowpack(app, mine, BIG, show), h('ul', { class: 'probed-list' }, mine.map(row))); }),
    inBooks(app, t.key).length > 0 && part('No guia de estudo dos livros', h('ul', { class: 'shelf-rows' }, inBooks(app, t.key))));
}
