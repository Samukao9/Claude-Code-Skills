// Page numbers of a scanned book. A scan can skip pages, and an appendix can start over at A1:
// `shift` lists the places where the distance between the PDF and the printed number changes.
const parts = b => [{ from: 1, offset: b.offset }, ...(b.shift ?? [])];

/** The number printed on a page of the PDF, or '' for the pages before the first one. */
export function printed(book, page) {
  const p = parts(book).filter(x => page >= x.from).at(-1), n = page - p.offset;
  return n > 0 ? `${p.prefix ?? ''}${n}` : '';
}

/** The page of the PDF for a printed number, or null when the scan does not have it. */
export function pageOf(book, text) {
  const want = String(text).trim().toUpperCase(), n = Number(/\d+$/.exec(want)?.[0]);
  for (const p of parts(book)) {
    const page = n + p.offset;
    if (page >= 1 && page <= book.pages && printed(book, page) === want) return page;
  }
  return null;
}

/** First and last page, in the PDF, of what a unit takes from a book. */
export const refPages = (book, ref) => (ref.unit ? book.units[ref.unit].p : ref.pages.map(p => pageOf(book, p)));
export const chapterName = (book, c) => (c > (book.chapters ?? Infinity) ? 'apêndice' : `capítulo ${c}`);

/** "ess 7B" is section B of unit 7 and "azar 1-1" is a chart: the page of the PDF, how far down it starts, and its name. */
export function sectionAt(books, text) {
  const [key, at] = text.split(' '), b = books[key];
  const chart = b?.charts?.find(c => c[0] === at), [, n, letter] = /^(\d+)([A-Z])$/.exec(at) ?? [];
  if (chart) return { book: key, page: chart[1], y: chart[2], name: `${b.short}, quadro ${at}` };
  const unit = b?.units?.[n], y = unit?.s[letter.charCodeAt(0) - 65];
  return y === undefined ? null : { book: key, page: unit.p[0], y, name: `${b.short}, ${at}` };
}

/** "página 3", "páginas 3 e 4", "páginas 3 a 7" */
export const span = (a, z, name = p => p) => (a === z ? `página ${name(a)}` : `páginas ${name(a)} ${z - a > 1 ? 'a' : 'e'} ${name(z)}`);

/** Everything a unit takes from one book: "páginas 1 a 11 e A1 a A8". `name` turns a page of the PDF into what is shown. */
export function whereIn(book, refs, name = p => printed(book, p)) {
  const all = refs.map(r => span(...refPages(book, r), name));
  if (all.length === 1) return all[0];
  return `páginas ${new Intl.ListFormat('pt', { type: 'conjunction' }).format(all.map(t => t.replace(/^\S+ /, '')))}`;
}

/** Pieces of pages gathered into at most `max` images, each about a page tall so the print stays legible. */
export function imagesOf(pieces, max) {
  const out = [];
  let tall = 0;
  for (const p of pieces) {
    const t = p[4] - p[2];
    if (out.length && (tall + t <= 1.05 || out.length >= max)) { out.at(-1).push(p); tall += t; } else { out.push([p]); tall = t; }
  }
  return out;
}

/** How many exercises a book has. One in two parts is still one. */
export const exercisesOf = book => (book.ex ? new Set(book.ex.map(e => `${e.c}.${e.n}`)).size : Object.values(book.units).reduce((n, u) => n + u.ex.length, 0));

/** The numbers of pages that a PDF of this book can have. */
export const lengths = book => [...new Set([book.pages, ...(book.copies ?? []).map(c => c.pages)])];

const sameShape = ([w, h], [x, y]) => Math.abs((w / h) / (x / y) - 1) < 0.02;

/**
 * Which book a PDF is. `copy` is null for the PDF where the cuts were measured, or the way in which another PDF shows the same scans.
 * `shape: false`: the right number of pages on another paper, where every cut would be wrong.
 */
export function recognise(books, { pages, width, height }) {
  const all = Object.entries(books), fits = x => x.pages === pages && sameShape(x.page, [width, height]);
  for (const [key, b] of all) {
    const copy = fits(b) ? null : b.copies?.find(fits);
    if (copy !== undefined) return { key, copy };
  }
  const near = all.find(([, b]) => b.pages === pages)?.[0];
  return near ? { key: near, copy: null, shape: false } : null;
}

/**
 * Where page `n` of the book lies in an open PDF, in points from the top left of the PDF's page. Another copy holds the same scan in another place,
 * perhaps stretched, and what surrounds it on the measured page is worked out from the size of the scan.
 */
export function frameOf(book, copy, n) {
  const [W, H] = book.page;
  if (!copy) return { page: n, left: 0, top: 0, width: W, height: H, stretch: 1 };
  const wide = Array.isArray(copy.wide) ? copy.wide[n - 1] : copy.wide, s = Math.min(W / wide, H / copy.tall);
  const [page, y] = copy.at?.[n - 1] ?? [n, copy.image[1]], [x, , w, h] = copy.image;
  const kx = w / (wide * s), ky = h / (copy.tall * s);
  return { page, left: x - ((W - wide * s) / 2) * kx, top: copy.page[1] - y - h - ((H - copy.tall * s) / 2) * ky, width: W * kx, height: H * ky, stretch: kx / ky };
}
