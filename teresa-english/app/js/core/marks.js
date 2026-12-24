// Puts a word-by-word comparison back on top of the text as it was written.
import { tokens } from './check.js';

const MINE = { a: ['same', 'changed', 'extra'], b: ['same', 'changed', 'missing'] };

/**
 * @param {string} text the learner's text ('a') or the corrected one ('b')
 * @param {{op: string}[]} diff from diffWords(learner, corrected)
 * @returns {{text: string, off?: true, hole?: true}[]}
 */
export function marks(text, diff, side) {
  const out = [];
  let k = 0;
  const skip = () => {
    while (k < diff.length && !MINE[side].includes(diff[k].op)) { if (side === 'a') out.push({ text: '', hole: true }); k++; }
  };
  for (const piece of text.split(/(\s+)/)) {
    const n = /^\s*$/.test(piece) ? 0 : tokens(piece).length;
    if (!n) { if (piece) out.push({ text: piece }); continue; }
    skip();
    let off = false;
    for (let i = 0; i < n; i++, k++) off ||= diff[k]?.op !== 'same';
    out.push({ text: piece, ...(off && { off: true }) });
  }
  skip();
  return out;
}
