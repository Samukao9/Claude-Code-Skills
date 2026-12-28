// Progress, notebook and settings.
import { h, icon, button, runSign, toast, copyText, dialog, coarse } from './dom.js';
import { en, mixed, hear, fixList, wordCard, noVoice } from './parts.js';
import { page, part, choice } from './page.js';
import { shortcuts } from './keys.js';
import { LOOKS, SIZES } from './look.js';
import { s, tree, bookCover } from './art.js';
import { STATUS, statusTag } from './report.js';
import { probeSum } from './probe.js';
import { chooser, PRIVATE } from './bookstep.js';
import { openBook } from './side.js';
import { whereIn } from '../core/books.js';
import { stepOf, stepIndex, RUNS, nameOf } from '../core/plan.js';
import { unitReport, skillReport, passOf, registerText, pending, dropPending, write } from '../core/progress.js';
import { wordDrill } from '../core/drills.js';
import { place } from '../core/session.js';
import { unmarked } from '../core/markup.js';
import { stateOf, isKept, closeBook, onBooks, restoreBooks } from '../book.js';
import { aiStatus, onAi } from '../ai.js';
import { voiceSource, explainSilence, prefs, onPlaying } from '../voice.js';
import { saveFile } from '../platform.js';
import { loadUnit } from '../data.js';


/** The short text that carries the learner to another conversation. */
function register(app, next) {
  const { byId } = app.index, state = { ...app.store.get(), pos: place(app.store.get(), app.index.units) };
  const index = Object.fromEntries(Object.entries(byId).map(([id, u]) => {
    const r = u.refs.find(x => app.books[x.book]), b = r && app.books[r.book];
    return [id, { ...u, book: r && `${b.name}, ${whereIn(b, u.refs.filter(x => x.book === r.book))}` }];
  }));
  return registerText(state, index, { next: next || `${stepOf(state.pos.step).en}, ${byId[state.pos.unit].title}` });
}

export function finishDialog(app, next) {
  const text = register(app, next);
  const box = h('textarea', { class: 'field registro', readOnly: true, 'aria-label': 'Registro da aula' });
  box.value = text;
  dialog('Registro para retomar', h('p', {}, 'Seu ponto já está salvo aqui. Este texto serve para continuar em outra conversa ou em outro aparelho.'), box,
    h('div', { class: 'row' }, button('Copiar', { icon: 'copy', kind: 'main', on: async () => toast((await copyText(text)) ? 'Registro copiado.' : 'O navegador bloqueou a cópia. Selecione o texto e copie.') }),
      button('Guardar arquivo', { icon: 'save', on: () => saveFile('registro-aspen.txt', text).catch(() => toast('Não consegui salvar o arquivo. Use Copiar.')) })));
}

export function pasteDialog(app, onDone) {
  const box = h('textarea', { class: 'field registro', 'aria-label': 'Cole o registro aqui' }), say = h('p', { role: 'alert' });
  const d = dialog('Retomar de um registro', h('p', {}, 'Cole o texto que começa com REGISTRO DA ASPEN, ou o conteúdo de uma cópia de segurança.'), box, say,
    h('div', { class: 'row' }, button('Retomar daqui', { kind: 'main', on: () => {
      const kind = app.store.importText(box.value, app.index.byId);
      if (!kind) { say.textContent = 'Este texto não parece um registro. Copie desde a linha REGISTRO DA ASPEN até o fim.'; box.focus(); return; }
      d.close();
      toast(kind === 'backup' ? 'Cópia restaurada.' : 'Registro lido. A aula continua do ponto anotado.');
      onDone();
    } })));
  box.focus();
}

/** The pass on its card: a stamp of an aspen for each stretch that is done. */
function skiPass(app, here) {
  const state = app.store.get(), { segments, byId } = app.index, u = byId[here.unit], stamps = passOf(state, segments), full = stamps.filter(x => x.full).length;
  return h('div', { class: 'pass wood' }, h('div', { class: 'pass-head' }, h('p', {}, h('strong', {}, app.learner.name || 'Seu passe'), h('br'), h('span', {}, here.fresh ? 'A montanha inteira pela frente' : nameOf(u))), h('p', { class: 'pass-count' }, h('strong', {}, String(state.closed.length)), ` de ${app.index.units.length} unidades`)),
    h('ul', { class: 'stamps' }, stamps.map(x => h('li', { class: x.full ? 'full' : x.done ? 'some' : '', title: `${unmarked(x.pt)}: ${x.done} de ${x.units.length}` }, s('svg', { viewBox: '-16 -46 32 48', 'aria-hidden': 'true' }, tree(x.full ? 'gold-1' : x.done ? 'part-1' : 'bare-1', 0, 1, 46)), h('span', { class: 'visually-hidden' }, `${unmarked(x.pt)}: ${x.done} de ${x.units.length} unidades`)))),
    h('p', { class: 'small' }, `Cada carimbo é um trecho da montanha. ${full ? `${full} ${full === 1 ? 'completo' : 'completos'} de ${stamps.length}.` : `São ${stamps.length}.`}`));
}

/** How each of the 13 skills is going, over every unit studied. */
function skills(state) {
  const rows = skillReport(state).filter(r => r.n > 0);
  return rows.length ? h('div', { class: 'tablewrap' }, h('table', { class: 'skills' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Etapa'), h('th', { scope: 'col' }, 'Saiu bem'), h('th', { scope: 'col' }, 'Últimas respostas'))),
    h('tbody', {}, rows.map(r => h('tr', {}, h('th', { scope: 'row' }, stepOf(r.step).en), h('td', {}, h('div', { class: 'share' }, h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(r.share * 100)}%` })), h('span', {}, `${Math.round(r.share * 100)}%`))), h('td', {}, String(r.n)))))))
    : h('p', { class: 'muted' }, 'Aparece depois das primeiras respostas.');
}

export function progressScreen(app, { study, redo, paste, next }) {
  const state = app.store.get(), { segments, byId, units } = app.index, here = place(state, units), u = byId[here.unit];
  const counts = Object.keys(RUNS).map(run => {
    const all = segments.filter(x => x.run === run).flatMap(x => x.units);
    return { run, all: all.length, closed: all.filter(id => state.closed.includes(id)).length };
  }).filter(x => x.all);
  const open = state.errors.filter(e => e.open), owed = pending(state), probed = probeSum(state, units.map(x => x.id));
  return page({ title: 'Progresso', lead: here.fresh ? 'Ainda não há histórico aqui.' : `Você está na ${nameOf(u).toLowerCase()}, etapa ${stepIndex(here.step) + 1} de 13.`, seed: 101 },
    here.fresh && h('div', { class: 'empty' }, h('p', {}, 'Comece a primeira aula ou cole o último registro para retomar de onde parou.'), h('div', { class: 'row' }, button('Começar', { kind: 'main', on: () => study() }), button('Colar meu registro', { on: paste }))),
    skiPass(app, here),
    part('As quatro pistas', h('ul', { class: 'runs' }, counts.map(c => h('li', { data: { run: c.run } }, runSign(c.run), h('strong', {}, `${RUNS[c.run].name}, ${RUNS[c.run].level}`), h('span', { class: 'muted' }, `${c.closed} de ${c.all} unidades`), h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${(100 * c.closed) / c.all}%` })))))),
    !here.fresh && h('div', { class: 'halves' },
      part('Nesta unidade', h('p', {}, en(u.title), h('br'), h('span', { class: 'muted' }, mixed(u.pt))), h('div', { class: 'tablewrap' }, h('table', { class: 'meter' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Etapa'), h('th', { scope: 'col' }, 'Situação'), h('th', { scope: 'col' }, 'Últimas respostas'))),
        h('tbody', {}, unitReport(state, u.id).map(r => h('tr', {}, h('th', { scope: 'row' }, stepOf(r.step).en), h('td', {}, statusTag(r.status)), h('td', {}, String(r.n))))))), h('p', { class: 'small muted' }, `${STATUS.solid[1]}: oito em cada dez respostas recentes saíram sem ajuda. Menos de três respostas ainda não dizem nada.`)),
      part('No curso inteiro', h('p', {}, 'Quanto das últimas respostas de cada etapa saiu certo. Com ajuda conta menos.'), skills(state))),
    part('Pendências', owed.length ? h('ul', { class: 'errs' }, owed.slice(-30).reverse().map(p => h('li', {}, h('p', {}, h('strong', {}, p.why), h('br'), h('span', { class: 'muted' }, `${byId[p.unit]?.title ?? p.unit}, ${stepOf(p.step)?.en ?? ''}`)), h('div', { class: 'row' }, button('Fazer agora', { on: () => redo(p) }), button('Tirar da lista', { kind: 'quiet', on: e => { app.store.update(x => dropPending(x, p.id)); e.currentTarget.closest('li').remove(); } }))))) : h('p', { class: 'muted' }, 'Nada pulado nem ilegível.')),
    part('Erros que voltam', open.length ? h('p', {}, `${open.length} ${open.length === 1 ? 'ponto aberto' : 'pontos abertos'}. O mais frequente: `, en(open.toSorted((a, b) => b.n - a.n)[0].fix)) : h('p', { class: 'muted' }, 'Nenhum erro em aberto.'), open.length > 0 && h('div', { class: 'row' }, button('Revisar agora', { icon: 'again', on: () => study('REVISAR') }), h('a', { class: 'btn', href: '#caderno' }, 'Ver no caderno'))),
    part('Sondagem', h('p', {}, probed ? `Unidades sondadas: ${probed}.` : 'Escolha um assunto e descubra o que você já usa sem ajuda e o que merece uma aula.'), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#guia/sondagem' }, icon('probe'), probed ? 'Ver e continuar' : 'Sondar um assunto'))),
    part('Registro', h('p', {}, 'Um texto curto com unidade, etapa, erros, vocabulário e próxima atividade.'), h('div', { class: 'row' }, button('Gerar registro', { icon: 'flag', kind: 'main', on: () => finishDialog(app, next()) }), button('Colar um registro', { on: paste }))));
}

/** Practice that belongs to no unit keeps its mistakes and its texts under these names. */
const OUTSIDE = { guia: 'Guia', livre: 'Prática livre' };

export function notebookScreen(app, { study, practise }) {
  const state = app.store.get(), { byId } = app.index;
  const met = Object.keys(state.mem).filter(k => /^[a-z]\d{3}:w:/.test(k)).map(k => ({ unit: k.slice(0, 4), w: k.slice(7), strength: state.mem[k].s, at: state.mem[k].at }));
  const saved = Object.entries(state.mine).filter(([k, v]) => v && k.startsWith('w:')).map(([k, v]) => ({ key: k, ...v }));
  const words = h('div', { class: 'part' }), errors = state.errors;
  const texts = Object.entries(state.mine).filter(([k, v]) => typeof v === 'string' && v.trim().split(/\s+/).length > 3 && (/^[a-z]\d{3}:(writing|thinking|reading|vocab|grammar|final):/.test(k) || /^livre:(texto|dizer):/.test(k)));
  const origin = k => { const [unit, of] = k.split(':'); return byId[unit] ? `${byId[unit].title}, ${stepOf(of)?.en ?? ''}` : `${OUTSIDE[unit]}, ${of === 'dizer' ? 'dito em inglês' : 'um texto seu'}`; };
  let turn = 0;
  /** A few cards at a time, so that what comes after the vocabulary stays in reach. */
  async function drawWords(all) {
    const mine = ++turn;
    const list = met.filter(w => all || w.strength < 3).sort((a, b) => a.strength - b.strength || b.at - a.at);
    if (!list.length) { words.replaceChildren(h('p', { class: 'muted' }, mixed(all || !met.length ? 'As palavras aparecem aqui depois que você as encontra na etapa *Vocabulary*.' : 'Nenhuma palavra pedindo reforço.'))); return; }
    const grid = h('div', { class: 'wordlist' }), left = h('p', { class: 'small muted', role: 'status' });
    let shown = 0;
    const next = button('Mostrar mais palavras', { on: async () => { const from = grid.children.length; await add(); grid.children[from]?.focus(); } });
    async function add() {
      const batch = list.slice(shown, shown += 8);
      const found = await Promise.all(batch.map(async x => (await loadUnit(x.unit).catch(() => null))?.words.find(y => y.w === x.w)));
      grid.append(...found.filter(Boolean).map(w => { const card = wordCard(w); card.tabIndex = -1; return card; }));
      left.textContent = `${Math.min(shown, list.length)} de ${list.length} ${list.length === 1 ? 'palavra' : 'palavras'}.`;
      next.hidden = shown >= list.length;
    }
    await add();
    if (mine !== turn) return; // the other list was asked for in the meantime
    words.replaceChildren(grid, h('div', { class: 'row' }, next, left));
  }
  const filter = h('div', { class: 'seg-ctl', role: 'group', 'aria-label': 'Quais palavras mostrar' }, [['Para reforçar', false], ['Todas', true]].map(([t, all], i) => h('button', { type: 'button', 'aria-pressed': String(i === 0), on: { click: e => { [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); drawWords(all); } } }, t)));
  drawWords(false);
  const train = () => { const ids = [...new Set(met.map(w => w.unit))].filter(id => byId[id]), known = new Set(met.map(w => `${w.unit}:${w.w}`)); return practise('Suas palavras', async round => wordDrill((await Promise.all(ids.map(loadUnit))).map(u => ({ ...u, words: u.words.filter(w => known.has(`${u.id}:${w.w}`)) })), app.store.get().mem, round)); };
  return page({ title: 'Caderno', lead: 'O que você já encontrou e o que ainda tropeça.', seed: 111 },
    part('Erros recorrentes', errors.length ? [h('div', { class: 'row' }, button('Praticar os abertos', { icon: 'again', kind: 'main', on: () => study('REVISAR') })), h('ul', { class: 'errs' }, errors.slice(0, 40).map(e => h('li', {}, h('p', { class: 'small muted' }, byId[e.unit] ? en(byId[e.unit].title) : OUTSIDE[e.unit], ` (${e.n} ${e.n === 1 ? 'vez' : 'vezes'}, ${e.open ? 'em aberto' : 'resolvido'})`), fixList([['Você escreveu', e.mine], ['Correção', e.fix], ['Mais natural', e.natural], ['Por quê', mixed(e.why), true]]))))] : h('p', { class: 'muted' }, 'As frases que a Aspen corrigir e os erros que você guardar ficam aqui e voltam nas revisões.')),
    part('Vocabulário', met.length > 0 && h('div', { class: 'row' }, filter, button('Treinar as que encontrei', { icon: 'again', kind: 'main', on: train })), words),
    saved.length > 0 && part('Palavras que você guardou', h('ul', { class: 'errs' }, saved.map(w => h('li', {}, h('div', { class: 'word' }, en(w.w, 'b', 'big'), w.ipa && h('span', { class: 'ipa' }, `/${w.ipa}/`)), en(w.ex, 'p'), h('div', { class: 'row' }, !noVoice() && hear(w.w), button('Tirar', { kind: 'quiet', on: e => { app.store.update(s => write(s, w.key, null)); e.currentTarget.closest('li').remove(); } })))))),
    texts.length > 0 && part('Seus textos', h('ul', { class: 'errs' }, texts.slice(-30).reverse().map(([k, v]) => h('li', {}, h('p', { class: 'small muted' }, origin(k)), h('p', { class: 'en', lang: 'en', style: 'white-space:pre-wrap' }, v))))));
}

const BOOK = { none: 'Ainda não aberto aqui', coming: 'Abrindo', stuck: 'Guardado aqui, mas não abriu', open: 'Aberto neste aparelho' };
const AI = { on: 'Ligado: correção de textos, simulações e conversa com a Aspen.', off: 'Não disponível nesta página. A aula funciona com pistas, gabarito, listas de conferência e textos prontos para copiar.', checking: 'Procurando o Claude nesta página.' };
/** A phone in silent mode also silences the voice of its browser. */
const VOICE = () => ({ claude: 'Voz do Claude.', ...(coarse() ? { browser: 'Voz do aparelho, em inglês. Se não ouvir nada, confira o volume e o modo silencioso.', maybe: 'Voz do aparelho. Se não ouvir nada, confira o volume e o modo silencioso.' } : { browser: 'Voz do navegador, em inglês americano.', maybe: 'Voz do navegador. Se não tocar, abra no Chrome ou no Edge.' }) });

/** Where the progress is, as it is: a browser can refuse to keep anything while the private space works, and the other way around. */
function keptIn({ local, status }) {
  const far = status() !== 'local';
  if (local) return `O progresso é salvo a cada resposta neste navegador${far ? ' e no seu espaço particular do artifact' : ''}.`;
  return `Este navegador não guarda nada desta página. ${far ? 'O progresso fica só no seu espaço particular do artifact.' : 'Baixe a cópia ou gere o registro antes de sair.'}`;
}

export function settingsScreen(app, { paste, saveProfile, setPrefs }) {
  const p = { ...app.learner };
  /** A part of the page that follows what it is about, for as long as it is on the screen. */
  const watch = (on, fn) => { const node = h('div', { class: 'shelf' }), draw = () => node.replaceChildren(...[fn()].flat().filter(Boolean)), off = on(() => { if (node.isConnected) draw(); else off(); }); draw(); return node; };
  const input = (key, label, hint, area) => h('label', { class: 'lab' }, label, h(area ? 'textarea' : 'input', { class: 'field pt', type: area ? null : 'text', rows: area ? 3 : null, value: null, on: { input: e => { p[key] = e.target.value; } } }), hint && h('span', { class: 'small muted' }, hint));
  const fields = [input('name', 'Seu nome'), input('level', 'Nível aproximado', 'Por exemplo: perto do B1.'), input('about', 'Sobre você', 'Trabalho, estudos, interesses e situações em que usa inglês. A Aspen usa isto para escolher exemplos e simulações.', true)];
  ['name', 'level', 'about'].forEach((k, i) => { fields[i].querySelector('.field').value = p[k] ?? ''; });
  const rate = h('div', { class: 'seg-ctl', role: 'group', 'aria-label': 'Velocidade da voz' }, [['Mais lenta', 0.85], ['Natural', 1], ['Mais rápida', 1.15]].map(([t, r]) => h('button', { type: 'button', 'aria-pressed': String(prefs.rate === r), on: { click: e => { prefs.rate = r; app.store.update(s => ({ ...s, prefs: { ...s.prefs, rate: r } })); [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } } }, t)));
  /** The run where most units of a book are gives its color. */
  const runOf = k => Object.keys(RUNS).map(run => [app.index.units.filter(u => u.run === run && u.refs.some(r => r.book === k)).length, run]).sort((a, b) => b[0] - a[0])[0][1];
  const shelf = () => h('ul', { class: 'books' }, Object.entries(app.books).map(([k, b]) => {
    const state = stateOf(k), open = state === 'open', { input, say, open: pick } = chooser(app.books, { label: 'Abrir o PDF', kind: '' });
    return h('li', { class: open ? 'ready' : null, data: { run: runOf(k) } }, bookCover(runOf(k)),
      h('div', {}, h('strong', {}, b.name), h('p', { class: 'muted small' }, `${b.by}. ${b.pages} páginas.`), h('p', { class: `tag ${open ? 'solid' : 'none'}` }, open && icon('check'), open && !isKept(k) ? 'Aberto só nesta visita' : BOOK[state]),
        h('div', { class: 'row' }, state === 'none' ? [input, pick] : [state === 'stuck' ? button('Tentar de novo', { icon: 'again', on: restoreBooks }) : button('Ver o livro', { icon: 'book', on: () => openBook(app.books, k, Math.max(1, b.offset + 1)) }), button('Tirar daqui', { kind: 'quiet', on: () => closeBook(k) })]), say));
  }));
  const now = app.store.get().prefs ?? {};
  return page({ title: 'Ajustes', lead: 'Só você vê o que escreve aqui.', seed: 121 },
    part('Aparência', h('div', { class: 'lab' }, h('span', {}, 'Modo'), choice('Modo claro ou escuro', LOOKS, now.look ?? 'auto', look => setPrefs({ look }))), h('div', { class: 'lab' }, h('span', {}, 'Tamanho das letras'), choice('Tamanho das letras', SIZES, now.size ?? '', size => setPrefs({ size })))),
    part('Sobre você', fields, h('div', { class: 'row' }, button('Salvar', { kind: 'main', on: () => { saveProfile(p); toast('Salvo. A Aspen passa a usar isto nas próximas atividades.'); } }))),
    part('Seus livros', h('p', {}, mixed(`Abra cada PDF uma vez: a página e o exercício certos passam a aparecer na etapa *PDF Exercises*. ${PRIVATE}`)), watch(onBooks, shelf)),
    part('Claude e voz', watch(onAi, () => h('p', {}, h('strong', {}, 'Claude: '), AI[aiStatus()])), watch(onPlaying, () => h('p', {}, h('strong', {}, 'Voz: '), VOICE()[voiceSource()] ?? explainSilence())), rate, h('div', { class: 'row' }, hear('The snow is perfect today, and the first chair is all yours.', { label: 'Testar a voz' }))),
    !coarse() && part('Atalhos do teclado', shortcuts()),
    part('Cópia de segurança', h('p', {}, keptIn(app.store)),
      h('div', { class: 'row' }, button('Baixar tudo', { icon: 'save', on: () => saveFile('aspen-copia.json', app.store.exportText()).catch(async () => toast((await copyText(app.store.exportText())) ? 'O download não está liberado: a cópia foi para a área de transferência.' : 'Não consegui salvar nem copiar.')) }), button('Restaurar de um texto', { icon: 'open', on: paste }), h('claude-share'))));
}
