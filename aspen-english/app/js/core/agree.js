// Which form of a verb goes with a subject. Pure, for readings of core/check.js: small letters, no marks.
export const words = s => new Set(s.split(' '));
const EITHER = words('there who what which some half most all none any');
const IS = words('he she it this that one nobody somebody everybody anybody nothing something everything'), ARE = words('you we they these those people children kids men women police');

/** Whether the subject goes with that form of "be". Of a noun, only the end is known: "prices are", "the company is". `joined`: it comes after "and". */
export function agrees(be, noun, joined) {
  if (noun === 'i' || be === 'am') return noun === 'i' && be === 'am';
  if (joined && !IS.has(noun) || EITHER.has(noun)) return true;
  return be === (!IS.has(noun) && (ARE.has(noun) || /[^sui']s$/.test(noun)) ? 'are' : 'is');
}
/** "She works", "the bank works": the verb takes -s. */
export const third = who => who !== 'i' && agrees('is', who);
