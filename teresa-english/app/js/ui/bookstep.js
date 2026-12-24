// The learner's own book: opening it, its original exercises, and checking against its key.
import { h, button, textbox, toast } from './dom.js';
import { verdict, waiting } from './parts.js';
import { isOpen, openFile, onBooks, draw, toImage, explainBook } from '../book.js';
import { aiReady, askFor, canSendImages, explainAi } from '../ai.js';
import { bookPrompt, readBook } from '../core/prompts.js';

/** Where to drop the PDF. The file stays on the device. */
export function dropzone(books, { title = 'Abra o PDF do livro', only } = {}) {
  const say = h('p', { role: 'status', class: 'small' });
  const take = async file => {
    if (!file) return;
    say.textContent = 'Abrindo o livro.';
    try { const { name } = await openFile(file); say.textContent = ''; toast(`${name} aberto.`); } catch (e) { say.textContent = explainBook(e, books); }
  };
  const input = h('input', { type: 'file', accept: 'application/pdf,.pdf', class: 'visually-hidden', tabIndex: -1, 'aria-hidden': 'true', on: { change: e => take(e.target.files[0]) } });
  const box = h('div', { class: 'drop' }, h('h3', {}, title),
    h('p', { class: 'muted' }, only ? `Esta unidade usa o ${books[only].name} (${books[only].pages} páginas). ` : '', 'O arquivo fica no seu aparelho e abre sozinho nas próximas vezes. Com o Claude ligado, só o recorte do exercício que você mandar conferir vai para ele.'),
    input, h('div', { class: 'row' }, button('Escolher o PDF', { icon: 'open', kind: 'main', on: () => input.click() })), say);
  box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('over'); take(e.dataTransfer.files[0]); });
  return box;
}

/** A piece of a page, drawn as wide as the space it has. */
export function sheet(key, pieces, label) {
  const canvas = h('canvas', { role: 'img', 'aria-label': label });
  const box = h('div', { class: 'sheet' }, canvas);
  let width = 0;
  const paint = async () => {
    const w = Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (!w || w === width || !isOpen(key)) return;
    width = w;
    try { await draw(key, pieces, canvas, w); } catch { box.replaceChildren(h('p', { class: 'dim' }, 'Não consegui desenhar esta página.')); }
  };
  new ResizeObserver(paint).observe(box);
  return box;
}

const printed = (book, page) => page - book.offset;

export function book(a, env) {
  const { ctx } = a, b = env.books[ctx.book];
  const body = h('div', { class: 'act' });
  let paper = false, off = () => {};
  const paint = () => body.replaceChildren(...(ctx.crop ? exercise() : pages()).flat().filter(Boolean));
  off = onBooks(() => { if (!body.isConnected) off(); else paint(); });

  const notOpen = () => [
    dropzone(env.books, { only: ctx.book }),
    h('div', { class: 'row' }, button('Estou com o livro em papel', { icon: 'book', on: () => { paper = true; paint(); } })),
  ];

  function pages() {
    const [from, to] = ctx.printed;
    if (!isOpen(ctx.book) && !paper) return notOpen();
    env.enable('Terminei estas páginas');
    return [
      h('p', {}, `${b.name}, páginas ${from} a ${to}. Faça os exercícios no seu ritmo e confira cada um no gabarito do fim do livro só depois de tentar.`),
      isOpen(ctx.book) && h('div', { class: 'row' }, button(`Abrir a página ${from}`, { icon: 'book', kind: 'main', on: () => env.openBook(ctx.book, ctx.pages[0]) })),
    ];
  }

  function exercise() {
    if (!isOpen(ctx.book) && !paper) return notOpen();
    const page = ctx.crop[0], open = isOpen(ctx.book);
    const blocks = env.siblings(a), last = blocks.at(-1).id === a.id;
    const saved = env.draftOf(a.id) ?? {};
    const out = h('div', { class: 'act', 'aria-live': 'polite' });
    let tries = 0, closed = false;
    const range = Array.from({ length: ctx.to - ctx.from + 1 }, (_, i) => ctx.from + i);
    const rows = range.map(n => {
      const field = textbox({ lang: 'en', 'aria-label': `Resposta do item ${n}`, onInput: v => { saved[n] = v; env.draft(a.id, saved); } });
      field.value = saved[n] ?? '';
      const note = h('p', { class: 'note small', hidden: true });
      return { n, field, note, el: h('div', { class: 'item' }, h('label', {}, h('span', {}, String(n)), field), note) };
    });
    const tools = h('div', { class: 'row' }, button('Conferir', { kind: 'main', on: check }));
    const answers = () => rows.filter(r => r.field.value.trim()).map(r => `${r.n}. ${r.field.value.trim()}`);
    const end = code => { if (!closed) { closed = true; env.finish(code); } };

    async function check() {
      if (!answers().length) { out.replaceChildren(verdict('', 'Responda pelo menos um item. Os que ficarem em branco não contam.')); return; }
      if (open && aiReady() && await canSendImages()) { await withAi(); return; }
      if (!last) { out.replaceChildren(verdict('', 'Respostas guardadas', h('p', {}, `O gabarito mostra o exercício ${ctx.n} inteiro, então a conferência vem no último bloco, com todas as suas respostas.`))); closed || env.enable('Ir para o próximo bloco'); return; }
      byKey();
    }

    async function withAi() {
      const stopper = new AbortController();
      out.replaceChildren(waiting('A Teresa está conferindo com o gabarito', () => stopper.abort()));
      try {
        const images = await Promise.all([toImage(ctx.book, [[page, 0, ctx.crop[1], 1, ctx.crop[2]]]), toImage(ctx.book, ctx.key, 900)]);
        const r = await askFor(readBook, bookPrompt({ n: ctx.n, from: ctx.from, to: ctx.to, answers: answers(), tries }), { images, signal: stopper.signal });
        tries++;
        let wrong = 0;
        for (const row of rows) {
          const i = r.items.find(x => x.n === row.n), unread = r.unreadable.includes(row.n), used = row.field.value.trim();
          row.el.classList.toggle('right', !!(used && i?.ok));
          row.el.classList.toggle('wrong', !!(used && i && !i.ok));
          if (used && i && !i.ok) wrong++;
          row.note.textContent = used && unread ? 'Ilegível no PDF: ficou nas pendências.' : used && i ? i.note : '';
          row.note.hidden = !row.note.textContent;
          if (unread) env.pending(`${ctx.n}, item ${row.n} ilegível`);
        }
        if (!wrong) { out.replaceChildren(verdict('right', 'Bloco certo')); tools.replaceChildren(); end(tries === 1 ? '1' : '2'); return; }
        out.replaceChildren(verdict('near', wrong === 1 ? 'Um item para rever' : `${wrong} itens para rever`, h('p', {}, tries < 2 ? 'A pista está embaixo de cada um. Ajuste e confira de novo.' : 'A explicação está embaixo de cada um.')));
        if (tries >= 2) { out.append(keySheet()); end('0'); } else tools.replaceChildren(button('Conferir de novo', { kind: 'main', on: check }), button('Ver o gabarito', { on: () => { out.replaceChildren(keySheet()); end('0'); } }));
      } catch (e) { out.replaceChildren(verdict('', explainAi(e), h('div', { class: 'row' }, last && button('Conferir pelo gabarito', { on: byKey })))); }
    }

    const keySheet = () => (open ? sheet(ctx.book, ctx.key, `Gabarito do exercício ${ctx.n}`) : h('p', {}, `Gabarito no fim do livro: procure a unidade ${ctx.n.split('.')[0]}, exercício ${ctx.n}.`));

    /** The key on screen and the learner marking each item of the whole exercise. */
    function byKey() {
      const all = blocks.flatMap(x => Object.entries(x.id === a.id ? saved : env.draftOf(x.id) ?? {})).filter(([, v]) => v.trim()).map(([n, v]) => ({ n: +n, v, ok: null })).sort((x, y) => x.n - y.n);
      const list = h('div', { class: 'items' }, all.map(i => {
        const mark = (ok, text, name) => h('button', { type: 'button', 'aria-pressed': 'false', on: { click: e => { i.ok = ok; [...e.currentTarget.parentNode.children].forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget)); done.disabled = all.some(x => x.ok === null); } } }, text);
        return h('div', { class: 'keyrow' }, h('span', {}, h('strong', {}, `${i.n}. `), h('span', { class: 'en', lang: 'en' }, i.v)), h('span', { class: 'seg-ctl', role: 'group', 'aria-label': `Item ${i.n}` }, mark(true, 'Certo'), mark(false, 'Errado')));
      }));
      const done = button('Concluir a conferência', { kind: 'main', disabled: true, on: () => {
        const wrong = all.filter(i => !i.ok);
        out.append(verdict(wrong.length ? 'near' : 'right', wrong.length ? `${wrong.length} de ${all.length} para rever` : 'Exercício inteiro certo', wrong.length > 0 && h('p', {}, 'Escreva a frase certa de cada item errado antes de seguir. Para mais prática deste ponto, escreva APROFUNDAR no campo de baixo.')));
        end(!wrong.length ? 's' : wrong.length / all.length > 0.3 ? 'n' : '2');
      } });
      tools.replaceChildren();
      out.replaceChildren(h('h3', {}, `Gabarito do exercício ${ctx.n}`), keySheet(), h('p', {}, 'Compare item por item. Outra resposta também pode estar certa: na dúvida, pergunte à Teresa.'), list, h('div', { class: 'row' }, done));
    }

    return [
      h('p', { class: 'muted' }, `${b.name}, página ${printed(b, page)}${open ? ` (${page} do PDF)` : ''}. Itens ${ctx.from} a ${ctx.to}. O exemplo resolvido pode ficar em branco.`),
      open && sheet(ctx.book, [[page, 0, ctx.crop[1], 1, ctx.crop[2]]], `Exercício ${ctx.n} do ${b.name}`),
      open && h('div', { class: 'row' }, button('Ver a explicação do livro', { icon: 'book', on: () => env.openBook(ctx.book, ctx.pages[0]) }), button('Ver a página inteira', { on: () => env.openBook(ctx.book, page) })),
      h('div', { class: 'items' }, rows.map(r => r.el)), tools, out,
    ];
  }

  paint();
  return body;
}
