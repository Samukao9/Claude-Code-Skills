// The learner's own PDF, opened in the browser. Nothing here is uploaded.
import { loadBooks } from './data.js';

const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const CHUNK = 262144;
const docs = new Map(), listeners = new Set();
let library = null;

export const onBooks = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => listeners.forEach(fn => fn());
export const isOpen = key => docs.has(key);

const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no({ code: 'no_reader' }); document.head.append(s); });

function loadLibrary() {
  library ??= (async () => {
    await script(`${CDN}pdf.min.js`);
    const lib = globalThis.pdfjsLib;
    try {
      const url = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(`${CDN}pdf.worker.min.js`)});`], { type: 'text/javascript' }));
      lib.GlobalWorkerOptions.workerPort = new Worker(url);
    } catch { await script(`${CDN}pdf.worker.min.js`); }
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

/** Opens a PDF and finds out which book it is by its number of pages. */
export async function openFile(file, { keep = true } = {}) {
  let doc;
  try { doc = await read(file); } catch (e) { throw e?.code ? e : { code: 'not_pdf' }; }
  const books = await loadBooks();
  const key = Object.keys(books).find(k => books[k].pages === doc.numPages);
  if (!key) { const pages = doc.numPages; doc.destroy(); throw { code: 'unknown', pages }; }
  docs.get(key)?.destroy();
  docs.set(key, doc);
  if (keep) shelf('readwrite', s => s.put(file, key)).catch(() => {});
  tell();
  return { key, name: books[key].name };
}

export function explainBook(e, books) {
  if (e?.code === 'unknown') return `Este PDF tem ${e.pages} ${e.pages === 1 ? 'página' : 'páginas'} e não corresponde a nenhum dos livros da pista: ${Object.values(books).map(b => `${b.name} (${b.pages} páginas)`).join(', ')}.`;
  if (e?.code === 'not_pdf') return 'Não consegui ler este arquivo. Confira se é um PDF e se ele abre em outro programa.';
  return 'O leitor de PDF não carregou. Verifique a conexão e tente de novo.';
}

// Keeps the file on this device so it opens by itself next time.
const shelf = (mode, run) => new Promise((ok, no) => {
  const open = indexedDB.open('teresa-books', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction('files', mode), req = run(tx.objectStore('files'));
    tx.oncomplete = () => { open.result.close(); ok(req.result); };
    tx.onerror = tx.onabort = () => { open.result.close(); no(tx.error); };
  };
});

export async function restoreBooks() {
  try {
    for (const key of await shelf('readonly', s => s.getAllKeys())) {
      if (docs.has(key)) continue;
      const file = await shelf('readonly', s => s.get(key));
      if (file) await openFile(file, { keep: false }).catch(() => {});
    }
  } catch { /* no storage here: the learner opens the file again */ }
}
export async function closeBook(key) {
  docs.get(key)?.destroy();
  docs.delete(key);
  await shelf('readwrite', s => s.delete(key)).catch(() => {});
  tell();
}

/**
 * Draws pieces of pages one under the other.
 * @param {[number, number, number, number, number][]} pieces [page, x0, y0, x1, y1] in fractions of the page
 */
export async function draw(key, pieces, canvas, width) {
  const doc = docs.get(key);
  if (!doc) throw { code: 'closed' };
  const turn = (canvas.turn = (canvas.turn ?? 0) + 1);
  const parts = [];
  for (const [n, x0, y0, x1, y1] of pieces) {
    const page = await doc.getPage(n), base = page.getViewport({ scale: 1 });
    const scale = width / (base.width * (x1 - x0));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(width), height: Math.max(1, Math.round(base.height * (y1 - y0) * scale)) });
    await page.render({ canvasContext: c.getContext('2d'), viewport: page.getViewport({ scale, offsetX: -x0 * base.width * scale, offsetY: -y0 * base.height * scale }) }).promise;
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
