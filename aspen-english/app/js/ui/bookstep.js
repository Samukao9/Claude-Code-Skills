// The learner's own book: opening it, its original exercises, and checking against its key.
import { h, icon, button, textbox, toast } from './dom.js';
import { mixed, verdict, waiting, copyForClaude } from './parts.js';
import { isOpen, stateOf, openFile, onBooks, restoreBooks, draw, toImage, explainBook } from '../book.js';
import { aiReady, askFor, imageLimit, explainAi } from '../ai.js';
import { bookPrompt, readBook } from '../core/prompts.js';
import { printed, span, imagesOf } from '../core/books.js';

/** What happens to the learner's file, said wherever one can be chosen. */
export const PRIVATE = 'O arquivo fica no seu aparelho e abre sozinho nas próximas vezes. Com o Claude ligado, só o recorte do exercício que você mandar conferir vai para ele.';

/** The ways of choosing a PDF: a button, and `take` for a file that was dropped. `say` is where the answer goes, beside the button. `only` is the book that is needed here. */
export function chooser(books, { only, label = 'Escolher o PDF', kind = 'main' } = {}) {
  const say = h('p', { role: 'status', class: 'small' });
  const take = async file => {
    if (!file) return;
    say.textContent = 'Abrindo o livro.';
    try {
      const { key, name, kept } = await openFile(file), other = only && key !== only;
      say.textContent = other ? `Este é o ${name}, que ficou guardado para as atividades dele. Aqui é o ${books[only].name}.` : '';
      if (!other) toast(`${name} aberto.`);
      if (!await kept) toast(`${name} está aberto, mas este navegador não guarda arquivos desta página. Na próxima visita, abra o PDF de novo.`);
    } catch (e) { say.textContent = explainBook(e, books); }
  };
  const input = h('input', { type: 'file', accept: 'application/pdf,.pdf', class: 'visually-hidden', tabIndex: -1, 'aria-hidden': 'true', on: { change: e => take(e.target.files[0]) } });
  return { input, take, say, open: button(label, { icon: 'open', kind, on: () => input.click() }) };
}

/** What stands in the place of a page while its book is not open: where to choose the PDF, or what became of the one kept on this device. */
export function dropzone(books, only) {
  if (stateOf(only) === 'coming') return h('div', { class: 'drop', role: 'status' }, h('h3', {}, `Abrindo o ${books[only].name}`), h('p', { class: 'muted' }, 'Ele está guardado neste aparelho.'));
  if (stateOf(only) === 'stuck') return h('div', { class: 'drop' }, h('h3', {}, 'O livro está guardado aqui, mas não abriu'), h('p', { class: 'muted' }, 'O leitor de PDF não carregou. Confira a conexão e tente de novo.'), h('div', { class: 'row' }, button('Tentar de novo', { icon: 'again', kind: 'main', on: restoreBooks })));
  const { input, take, say, open } = chooser(books, { only });
  const box = h('div', { class: 'drop' }, h('h3', {}, 'Abra o PDF do livro'),
    h('p', { class: 'muted' }, `Esta unidade usa o ${books[only].name} (${books[only].pages} páginas). ${PRIVATE}`), input, h('div', { class: 'row' }, open), say);
  box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('over'); take(e.dataTransfer.files[0]); });
  return box;
}

/** The width, in CSS pixels, at which the print of a page is as large as the text around it, and the least that still reads without effort. */
const READS = 820, ENOUGH = 570;
/** Whether the learner asked for the large print. It goes from page to page, for this visit. */
let large = false;

/**
 * A piece of a page, drawn as wide as the space it has. Where the print comes out too small it can be enlarged and moved around.
 * `spot` marks how far down something starts.
 */
export function sheet(key, pieces, label, { spot, onDraw } = {}) {
  const canvas = h('canvas', { role: 'img', 'aria-label': label }), touched = h('i', { class: 'touched' });
  const paper = h('div', { class: 'paper' }, canvas, touched, spot !== undefined && h('i', { class: 'spot', style: `top:${spot * 100}%` }));
  const view = h('div', { class: 'sheet', 'aria-busy': 'true' }, paper);
  const lens = button('Ampliar', { icon: 'zoom', kind: 'quiet lens', hidden: true, on: () => resize() });
  let width = 0;
  const paint = async () => {
    const room = view.clientWidth;
    if (!room || !isOpen(key)) return;
    const small = room < ENOUGH, grown = small && large;
    lens.hidden = !small;
    lens.replaceChildren(icon(grown ? 'unzoom' : 'zoom'), h('span', {}, grown ? 'Reduzir' : 'Ampliar'));
    paper.style.width = grown ? `${READS}px` : '';
    if (grown) view.tabIndex = 0; else view.removeAttribute('tabindex');
    const w = Math.round((grown ? READS : room) * Math.min(2, devicePixelRatio || 1));
    if (w === width) return;
    width = w;
    try { if (!await draw(key, pieces, canvas, w)) return; view.removeAttribute('aria-busy'); onDraw?.(canvas); onDraw = null; } catch { lens.hidden = true; view.replaceChildren(h('p', { class: 'dim' }, 'Não consegui desenhar esta página.')); }
  };
  /** What was touched stays in view; with the button, what is in the middle of the screen. */
  function resize(x = 0, y) {
    const { top, height } = paper.getBoundingClientRect();
    touched.style.cssText = `left:${x * 100}%;top:${(y ?? Math.max(0, Math.min(1, (innerHeight / 2 - top) / height))) * 100}%`;
    large = !large;
    paint();
    touched.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  canvas.addEventListener('click', e => { if (lens.hidden) return; const r = canvas.getBoundingClientRect(); resize((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
  new ResizeObserver(paint).observe(view);
  return h('div', { class: 'sheetbox' }, view, lens);
}

/** Books the learner has on paper, for this visit. */
const onPaper = new Set();

export function book(a, env) {
  const { ctx } = a, b = env.books[ctx.book];
  const body = h('div', { class: 'act' });
  const spanOf = (from, to) => span(from, to, p => printed(b, p));
  const state = () => (!isOpen(ctx.book) && onPaper.has(ctx.book) ? 'paper' : stateOf(ctx.book)), ready = () => ['open', 'paper'].includes(here);
  let here;
  const paint = () => { here = state(); body.replaceChildren(...(ctx.pieces ? exercise() : pages()).flat().filter(Boolean)); };
  // Only this book matters here: another one that opens must not touch what is being written.
  env.onLeave(onBooks(() => {
    if (state() === here) return;
    env.flush();
    const at = [...body.querySelectorAll('textarea')].indexOf(document.activeElement);
    paint();
    if (at >= 0) body.querySelectorAll('textarea')[at]?.focus();
  }));

  const notOpen = () => [
    dropzone(env.books, ctx.book),
    here !== 'coming' && h('div', { class: 'row' }, button('Estou com o livro em papel', { icon: 'book', on: () => { onPaper.add(ctx.book); paint(); } })),
  ];

  /** Pages to read, or a chapter to work through with the book in hand. */
  function pages() {
    if (!ready()) return notOpen();
    const from = ctx.pages[0], to = ctx.pages.at(-1), open = isOpen(ctx.book);
    env.enable(ctx.look ? 'Já li' : 'Terminei estas páginas');
    return [
      h('p', {}, `${b.name}, ${spanOf(from, to)}. ${ctx.look ? 'Leia sem pressa. Este apêndice completa a unidade e fica nos atalhos do livro para consultar quando quiser.' : 'Faça os exercícios no seu ritmo e confira cada um no gabarito do fim do livro só depois de tentar.'}`),
      open && ctx.look && sheet(ctx.book, ctx.pages.map(p => [p, 0, 0, 1, 1]), `${a.label}, ${b.name}`),
      open && h('div', { class: 'row' }, button(`Abrir a página ${printed(b, from)}`, { icon: 'book', kind: ctx.look ? '' : 'main', on: () => env.openBook(ctx.book, from) })),
    ];
  }

  function exercise() {
    if (!ready()) return notOpen();
    const page = ctx.pieces[0][0], open = isOpen(ctx.book), hasKey = ctx.key.length > 0;
    const blocks = env.siblings(a), last = blocks.at(-1).id === a.id;
    const saved = env.draftOf(a.id) ?? {};
    const out = h('div', { class: 'act', 'aria-live': 'polite' });
    let tries = 0, closed = false, checking = false;
    const range = Array.from({ length: ctx.to - ctx.from + 1 }, (_, i) => ctx.from + i);
    const nameOf = n => (n ? String(n) : 'Sua resposta');
    const rows = range.map(n => {
      const field = textbox({ lang: 'en', rows: n ? 1 : 4, 'aria-label': n ? `Resposta do item ${n}` : 'Sua resposta', onInput: v => { saved[n] = v; env.draft(a.id, saved); } });
      field.value = saved[n] ?? '';
      const note = h('p', { class: 'note small', hidden: true });
      return { n, field, note, el: h('div', { class: 'item' }, h('label', { class: n ? null : 'free' }, h('span', {}, nameOf(n)), field), note) };
    });
    const tools = h('div', { class: 'row' }, button('Conferir', { kind: 'main', on: check }));
    const filled = () => rows.filter(r => r.field.value.trim()), answers = () => filled().map(r => `${r.n}. ${r.field.value.trim()}`);
    const end = code => { if (!closed) { closed = true; env.finish(code); } };

    async function check() {
      if (checking) return;
      checking = true;
      try { await compare(); } finally { checking = false; }
    }
    async function compare() {
      if (!answers().length) { out.replaceChildren(verdict('', 'Responda pelo menos um item. Os que ficarem em branco não contam.')); return; }
      if (open && aiReady() && await imageLimit()) await withAi(); else byHand();
    }
    /** Without Claude: with the key of the book, which shows the whole exercise and so comes after its last block, or without one. */
    function byHand() {
      if (!hasKey) { bySelf(); return; }
      if (!last) { out.replaceChildren(verdict('', 'Respostas guardadas', h('p', {}, `O gabarito mostra o exercício ${ctx.n} inteiro, então a conferência vem no último bloco, com todas as suas respostas.`))); closed || env.enable('Ir para o próximo bloco'); return; }
      byKey();
    }

    const handy = () => h('div', { class: 'row' }, button(!hasKey ? 'Conferir por conta própria' : last ? 'Conferir pelo gabarito' : 'Conferir no último bloco', { on: byHand }));

    async function withAi() {
      const stopper = env.stopper(), written = filled().map(r => r.n);
      out.replaceChildren(waiting(hasKey ? 'A Aspen está conferindo com o gabarito' : 'A Aspen está lendo suas respostas', () => stopper.abort()));
      try {
        const max = await imageLimit(), key = hasKey && max > 1, asked = imagesOf(ctx.pieces, Math.max(1, max - (key ? 1 : 0)));
        const images = await Promise.all([...asked.map(p => toImage(ctx.book, p)), ...(key ? [toImage(ctx.book, ctx.key, 900)] : [])]);
        const r = await askFor(v => readBook(v, written), bookPrompt({ n: ctx.no, from: ctx.from, to: ctx.to, answers: answers(), tries, key, shots: asked.length }), { images, signal: stopper.signal });
        let wrong = 0, blind = 0;
        for (const row of rows) {
          const used = written.includes(row.n), unread = r.unreadable.includes(row.n), i = used && !unread && r.items.find(x => x.n === row.n);
          row.el.classList.toggle('right', !!i?.ok);
          row.el.classList.toggle('wrong', !!i && !i.ok);
          if (i && !i.ok) wrong++;
          if (used && unread) blind++;
          row.note.replaceChildren(...[used && unread ? 'Ilegível no PDF: ficou nas pendências.' : i ? mixed(i.note) : []].flat());
          row.note.hidden = !row.note.textContent;
          if (unread) env.pending(`Exercício ${ctx.n}, item ${row.n} ilegível`);
        }
        if (blind === written.length) { out.replaceChildren(verdict('', 'Não deu para ler estes itens no PDF', handy())); return; }
        tries++;
        if (!wrong) { out.replaceChildren(verdict('right', blind ? 'O que deu para ler está certo' : 'Bloco certo')); tools.replaceChildren(); end(tries === 1 ? '1' : '2'); return; }
        out.replaceChildren(verdict('near', wrong === 1 ? 'Um item para rever' : `${wrong} itens para rever`, h('p', {}, tries < 2 ? 'A pista está embaixo de cada um. Ajuste e confira de novo.' : 'A explicação está embaixo de cada um.')));
        if (tries >= 2) { if (hasKey) out.append(keySheet()); end('0'); } else tools.replaceChildren(...[button('Conferir de novo', { kind: 'main', on: check }), hasKey && button('Ver o gabarito', { on: () => { out.replaceChildren(keySheet()); end('0'); } })].filter(Boolean));
      } catch (e) { out.replaceChildren(verdict('', explainAi(e), handy())); }
    }

    const keySheet = () => (open ? sheet(ctx.book, ctx.key, `Gabarito do exercício ${ctx.n}`) : h('p', {}, `Gabarito no fim do livro: ${ctx.at}.`));

    /** An open exercise: the book has nothing to compare with. */
    function bySelf() {
      const close = code => { tools.replaceChildren(); end(code); };
      out.replaceChildren(verdict('', 'O livro não traz gabarito deste exercício',
        h('p', {}, 'A resposta é aberta. Releia cada frase com a explicação do livro ao lado, procurando uma coisa de cada vez: verbo, concordância, ordem das palavras.'),
        h('div', { class: 'row' }, button('Está como eu queria', { kind: 'main', on: () => close('s') }), button('Preciso voltar nisto', { on: () => close('n') }),
          copyForClaude(() => `Corrija minhas respostas do exercício ${ctx.no} da página ${printed(b, page)} do livro ${b.name}. Para cada erro, mostre minha frase, a correção, uma versão natural em inglês americano e uma explicação breve.\n\n${(ctx.to ? answers() : filled().map(r => r.field.value.trim())).join('\n')}`, 'Copiar o pedido de correção'))));
    }

    /** The key on screen and the learner marking each item of the whole exercise. */
    function byKey() {
      const all = blocks.flatMap(x => Object.entries(x.id === a.id ? saved : env.draftOf(x.id) ?? {})).filter(([, v]) => v.trim()).map(([n, v]) => ({ n: +n, v, ok: null })).sort((x, y) => x.n - y.n);
      const list = h('div', { class: 'items' }, all.map(i => {
        const mark = (ok, text) => h('button', { type: 'button', 'aria-pressed': 'false', on: { click: e => { i.ok = ok; [...e.currentTarget.parentNode.children].forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget)); done.disabled = all.some(x => x.ok === null); } } }, text);
        return h('div', { class: 'keyrow' }, h('span', {}, i.n > 0 && h('strong', {}, `${i.n}. `), h('span', { class: 'en', lang: 'en' }, i.v)), h('span', { class: 'seg-ctl', role: 'group', 'aria-label': i.n ? `Item ${i.n}` : 'Sua resposta' }, mark(true, 'Certo'), mark(false, 'Errado')));
      }));
      const done = button('Concluir a conferência', { kind: 'main', disabled: true, on: () => {
        const wrong = all.filter(i => !i.ok);
        out.append(verdict(wrong.length ? 'near' : 'right', wrong.length ? `${wrong.length} de ${all.length} para rever` : 'Exercício inteiro certo', wrong.length > 0 && h('p', {}, 'Escreva a frase certa de cada item errado antes de seguir. Para mais prática deste ponto, escreva APROFUNDAR no campo de baixo.')));
        done.parentNode.remove();
        end(!wrong.length ? 's' : wrong.length / all.length > 0.3 ? 'n' : '2');
      } });
      tools.replaceChildren();
      out.replaceChildren(h('h3', {}, `Gabarito do exercício ${ctx.n}`), keySheet(), h('p', {}, 'Compare item por item. Outra resposta também pode estar certa: na dúvida, pergunte à Aspen.'), list, h('div', { class: 'row' }, done));
    }

    return [
      h('p', { class: 'muted' }, `${b.name}, ${spanOf(page, ctx.pieces.at(-1)[0])}${open ? ` (${page} do PDF)` : ''}. ${ctx.to ? `Itens ${ctx.from} a ${ctx.to}.${ctx.from <= 1 ? ' O exemplo resolvido pode ficar em branco.' : ''}` : 'Exercício de resposta livre.'}`),
      open && sheet(ctx.book, ctx.pieces, `Exercício ${ctx.n} do ${b.name}`),
      open && h('div', { class: 'row' }, button('Ver a explicação do livro', { icon: 'book', on: () => env.openBook(ctx.book, ctx.read) }), button('Ver a página inteira', { on: () => env.openBook(ctx.book, page) })),
      h('div', { class: 'items' }, rows.map(r => r.el)), tools, out,
    ];
  }

  paint();
  return body;
}
