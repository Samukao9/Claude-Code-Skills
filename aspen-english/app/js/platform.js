// The one door to what claude.ai gives the page. Any of it may be missing: null means "not here".
const asked = new Map();

export const onClaude = () => typeof globalThis.claude?.use === 'function';

export function use(name) {
  if (!asked.has(name)) asked.set(name, onClaude() ? Promise.resolve(globalThis.claude.use(name)).then(x => x ?? null, () => null) : Promise.resolve(null));
  return asked.get(name);
}

/** The learner's private corner of the database, or null. */
export async function remoteStore() {
  const [db, user] = await Promise.all([use('db'), use('user')]);
  const id = await user?.id?.();
  if (!db || !id) return null;
  const home = `data/users/${id}`;
  return {
    async load() {
      const snap = await db.collection(home).get();
      const docs = snap.docs.filter(d => typeof d.data()?.json === 'string');
      return { fresh: !snap.metadata?.fromCache, parts: Object.fromEntries(docs.map(d => [d.id, d.data().json])) };
    },
    save: (name, json) => db.doc(`${home}/${name}`).set({ json }),
    /** What the learner told about themselves, where the first versions of the app kept it. */
    async profile() { const d = await db.doc(`${home}/profile`).get(); return d.exists ? { ...d.data() } : null; },
  };
}

/** Offers a text file to the learner, who may say no: that is an answer, not a failure. Falls back to a plain download outside claude.ai. */
export async function saveFile(filename, text) {
  const downloads = await use('downloads');
  if (downloads) return downloads.save({ filename, data: text }).catch(e => { if (e?.code !== 'declined') throw e; });
  if (onClaude()) throw new Error('unavailable');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
