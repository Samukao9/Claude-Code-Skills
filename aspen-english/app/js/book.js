// The learner's own PDF, opened in the browser. Nothing here is uploaded.
import { loadBooks } from './data.js';
import { keepFile, keptFile, keptKeys, dropFile } from './shelf.js';
import { recognise, frameOf, lengths } from './core/books.js';

const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const CHUNK = 262144;
/** Open books: the PDF, and in which copy of the book it shows the pages. */
const docs = new Map(), listeners = new Set();
/** Open books that this browser could not keep: they last for this visit. */
const brief = new Set();
/** Books kept on this device that are not open yet: `coming` while they open, `stuck` when the reader did not load. */
const away = new Map();
let library = null;

export const onBooks = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => listeners.forEach(fn => fn());
export const isOpen = key => docs.has(key);
export const isKept = key => docs.has(key) && !brief.has(key);
/** @returns {'none' | 'coming' | 'stuck' | 'open'} */
export const stateOf = key => (docs.has(key) ? 'open' : away.get(key) ?? 'none');

const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no({ code: 'no_reader' }); document.head.append(s); });

/** A worker that has said it is ready. One that a page refuses may fail at once or only tell it later. */
const background = () => new Promise((ok, no) => {
  const worker = new Worker(URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(`${CDN}pdf.worker.min.js`)});`], { type: 'text/javascript' })));
  worker.addEventListener('message', () => ok(worker), { once: true });
  worker.addEventListener('error', no, { once: true });
});

function loadLibrary() {
  library ??= (async () => {
    await script(`${CDN}pdf.min.js`);
    const lib = globalThis.pdfjsLib;
    try { lib.GlobalWorkerOptions.workerPort = await background(); } catch { await script(`${CDN}pdf.worker.min.js`); }
    return lib;
  })();
  library.catch(() => { library = null; });
  return library;
}

async function read(file) {
  const lib = await loadLibrary();
  const head = new Uint8Array(await file.slice(0, CHUNK).arrayBuffer());
  const transport = new lib.PDFDataRangeTransport(file.size, head);
  transport.requestDataRange = (from, to) => file.slice(from, to).arrayBuffer().then(b => transport.onDataRange(from, new Uint8Array(b)));
  return lib.getDocument({ range: transport, length: file.size, rangeChunkSize: CHUNK, disableAutoFetch: true, disableStream: true, isEvalSupported: false }).promise;
}

/** Opens a PDF and finds out which book it is by its number of pages and their shape. `kept` tells, a moment later, whether it will open by itself next time. `keep` is false for one that comes from this device. */
export async function openFile(file, { keep = true } = {}) {
  let doc;
  try { doc = await read(file); } catch (e) { throw e?.code ? e : { code: 'not_pdf' }; }
  const books = await loadBooks();
  const pages = doc.numPages, [, , width, height] = (await doc.getPage(1)).view, { key, copy, shape } = recognise(books, { pages, width, height }) ?? {};
  if (!key || shape === false) { doc.destroy(); throw { code: key ? 'shape' : 'unknown', pages, key }; }
  if (!keep && !away.has(key)) { doc.destroy(); return null; } // taken away, or opened by hand, on the way here
  docs.get(key)?.doc.destroy();
  docs.set(key, { doc, copy, book: books[key] });
  away.delete(key);
  brief.delete(key);
  const kept = keep ? keepFile(key, file).then(ok => { if (!ok && docs.get(key)?.doc === doc) { brief.add(key); tell(); } return ok; }) : Promise.resolve(true);
  tell();
  return { key, name: books[key].name, kept };
}

export function explainBook(e, books) {
  if (e?.code === 'unknown') return `Este PDF tem ${e.pages} ${e.pages === 1 ? 'página' : 'páginas'} e não corresponde a nenhum dos livros da pista: ${Object.values(books).map(b => `${b.name} (${lengths(b).join(' ou ')} páginas)`).join(', ')}.`;
  if (e?.code === 'shape') return `Este PDF tem as ${e.pages} páginas do ${books[e.key].name}, mas em outro formato de papel, e os exercícios sairiam cortados no lugar errado. Abra o arquivo original, sem reimprimir.`;
  if (e?.code === 'not_pdf') return 'Não consegui ler este arquivo. Confira se é um PDF e se ele abre em outro programa.';
  return 'O leitor de PDF não carregou. Verifique a conexão e tente de novo.';
}

/** Opens what earlier visits left on this device, all at once: the book on screen does not wait for the others. */
export async function restoreBooks() {
  const keys = (await keptKeys()).filter(key => !docs.has(key));
  for (const key of keys) away.set(key, 'coming');
  if (keys.length) tell();
  await Promise.all(keys.map(async key => {
    try { await openFile(await keptFile(key), { keep: false }); } catch (e) {
      if (!away.has(key)) return;
      if (e?.code === 'no_reader') away.set(key, 'stuck'); else away.delete(key);
      tell();
    }
  }));
}
export async function closeBook(key) {
  docs.get(key)?.doc.destroy();
  docs.delete(key);
  away.delete(key);
  brief.delete(key);
  tell();
  await dropFile(key);
}

/**
 * Draws pieces of pages one under the other.
 * @param {[number, number, number, number, number][]} pieces [page, x0, y0, x1, y1] in fractions of the page
 */
export async function draw(key, pieces, canvas, width) {
  const { doc, copy, book } = docs.get(key) ?? {};
  if (!doc) throw { code: 'closed' };
  const turn = (canvas.turn = (canvas.turn ?? 0) + 1);
  const parts = [];
  for (const [n, x0, y0, x1, y1] of pieces) {
    const f = frameOf(book, copy, n), page = await doc.getPage(f.page);
    if (!copy) { const base = page.getViewport({ scale: 1 }); f.width = base.width; f.height = base.height; } // a scan can change its size from page to page
    const scale = width / (f.width * (x1 - x0));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.max(1, Math.round(f.height * (y1 - y0) * scale * f.stretch)) });
    const canvasContext = c.getContext('2d');
    if (copy) canvasContext.clip = () => {}; // the margins of the other paper hide the edges of the scan, which are in the file
    await page.render({ canvasContext, transform: [1, 0, 0, f.stretch, 0, 0], viewport: page.getViewport({ scale, offsetX: -(f.left + x0 * f.width) * scale, offsetY: -(f.top + y0 * f.height) * scale }) }).promise;
    if (turn !== canvas.turn) return false;
    parts.push(c);
  }
  canvas.width = Math.round(width);
  canvas.height = parts.reduce((h, c) => h + c.height, 0);
  const g = canvas.getContext('2d');
  let y = 0;
  for (const c of parts) { g.drawImage(c, 0, y); y += c.height; }
  return true;
}

/** The same pieces as a JPEG small enough to send for checking. */
export async function toImage(key, pieces, width = 1100) {
  const c = document.createElement('canvas');
  await draw(key, pieces, c, width);
  const shrink = Math.min(1, Math.sqrt(1_150_000 / (c.width * c.height)));
  if (shrink < 1) await draw(key, pieces, c, width * shrink);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no({ code: 'no_image' })), 'image/jpeg', 0.85));
}
