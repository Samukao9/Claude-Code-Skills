// Keeps the learner's PDFs on this device, so that they open by themselves on the next visit.
// A browser may take bytes and refuse files (Safari does, in a private window). There the book goes in parts, each one small enough for a phone.

export const PART = 4 * 1024 * 1024;
const partKey = (key, i) => `${key}/${i}`;
const isPart = key => String(key).includes('/');

/** One request to the store. Anything that goes wrong, at once or later, is a rejection. */
const ask = (mode, run) => new Promise((ok, no) => {
  const open = indexedDB.open('teresa-books', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = open.onblocked = () => no(open.error);
  open.onsuccess = () => {
    const db = open.result, end = then => { db.close(); then(); };
    try {
      const tx = db.transaction('files', mode), req = run(tx.objectStore('files'));
      tx.oncomplete = () => end(() => ok(req.result));
      tx.onerror = tx.onabort = () => end(() => no(tx.error));
    } catch (e) { end(() => no(e)); }
  };
});
const keysOf = () => ask('readonly', s => s.getAllKeys());

export async function dropFile(key) {
  for (const k of await keysOf().catch(() => [])) if (k === key || String(k).startsWith(`${key}/`)) await ask('readwrite', s => s.delete(k)).catch(() => {});
}

/** @param {File} file @returns {Promise<boolean>} whether it will be here on the next visit */
export async function keepFile(key, file) {
  await dropFile(key).catch(() => {});
  try { await ask('readwrite', s => s.put(file, key)); return true; } catch { /* bytes, then */ }
  try {
    const count = Math.ceil(file.size / PART);
    for (let i = 0; i < count; i++) { const part = await file.slice(i * PART, (i + 1) * PART).arrayBuffer(); await ask('readwrite', s => s.put(part, partKey(key, i))); }
    // Written last: a book without it was cut in the middle and does not count.
    await ask('readwrite', s => s.put({ size: file.size }, key));
    return true;
  } catch { await dropFile(key).catch(() => {}); return false; }
}

export const keptKeys = async () => { try { return (await keysOf()).filter(k => !isPart(k)); } catch { return []; } };

/** What was kept, with the two things that reading a PDF takes: its size and any slice of it. */
export async function keptFile(key) {
  const kept = await ask('readonly', s => s.get(key)).catch(() => null);
  if (!kept || kept.slice) return kept ?? null;
  const { size } = kept;
  const slice = (from, to) => ({ async arrayBuffer() {
    const end = Math.min(to, size), out = new Uint8Array(Math.max(0, end - from));
    for (let i = Math.floor(from / PART); i * PART < end; i++) {
      const part = new Uint8Array(await ask('readonly', s => s.get(partKey(key, i)))), at = i * PART;
      out.set(part.subarray(Math.max(0, from - at), end - at), Math.max(0, at - from));
    }
    return out.buffer;
  } });
  return { size, slice };
}
