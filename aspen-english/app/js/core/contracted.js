// What 's and 'd stand for before a participle: "she's been" is "she has been", and "it's forbidden" is "it is forbidden".
// Pure, for readings of core/check.js: small letters, no marks, numbers in figures.
import { words } from './agree.js';
import { fromParticiple } from './irregular.js';

const BASES = words('red bed need feed speed breed bleed heed weed seed succeed proceed exceed naked wicked crooked sacred');
export const isParticiple = w => Boolean(w) && !BASES.has(w) && (/^(?:been|got)$/.test(w) || fromParticiple(w).length > 0);

/** What may stand between the helper and the participle. */
const BETWEEN = words('not never always already just ever also even now once both almost nearly still often sometimes seldom');
export const between = w => BETWEEN.has(w) || (/ly$/.test(w ?? '') && !/^(?:family|reply|fly|july|italy|lonely|lovely|friendly|ugly|silly|early)$/.test(w));

/** They have no passive and describe nobody: "is been", "is rained" are never said. */
const NEVER_IS = words('been had got gotten become come begun happened rained snowed slept arrived lived worked laughed cried died sneezed smiled waited fallen sat stayed existed appeared disappeared vanished failed belonged lasted cost lied');
/** Of a person, these say what he or she did: "he's changed" is "he has changed". */
const HE_DID = words('changed left moved returned flown walked traveled climbed jumped escaped run'), PERSON = words('he she');
/** They say how somebody is, unless something comes after them: "she's married", and "she's married a doctor". */
const STATES = words('tired exhausted excited thrilled delighted pleased terrified frightened shocked amazed interested bored scared worried married surprised annoyed disappointed embarrassed confused used crowded limited accustomed supposed');
/** A thing does none of these by itself: "it's made in Wisconsin". */
const DONE_TO = words('forbidden prohibited allowed permitted needed required made built based located called named stamped used covered designed'), DOERS = words('he she who somebody anybody everybody nobody');
/** "He's said to be rich" and "it's known that" tell what people say. The person himself "has said that". */
const OPINION = words('said known believed thought expected considered rumored reported meant'), WISH = words('decided agreed promised refused managed forgotten learned tried started wanted hoped planned chosen threatened');
/** The passive of these keeps a thing after it: "he is given a book". */
const GIVES = words('given told shown offered paid sent asked taught called named considered elected allowed charged handed left denied promised granted awarded');

const WHOM = words('me him us them you her it myself yourself himself herself itself ourselves themselves'), A_THING = words('the a an my your his its our their this that these those some any no many several both another every each all half one something nothing everything anything somebody nobody everybody anybody');
const SPAN = /^(?:second|minute|hour|day|night|week|month|year|time|morning|afternoon|evening|weekend|summer|winter|spring|fall|season|decade|century|centurie|life|way|(?:mon|tues|wednes|thurs|fri|satur|sun)day)s?$/;

/** Whether what comes at `i` is a thing that somebody did something to: "his keys", and not "a lot" nor "all day". */
function thing(rest, i, did) {
  const w = rest[i];
  if (WHOM.has(w)) return true;
  if (/^(?:enough|more|much)$/.test(w)) return /^(?:done|said|eaten|earned|learned|seen)$/.test(did);
  if (!A_THING.has(w) && !/^\d+$/.test(w ?? '')) return false;
  if (/^(?:a|an)$/.test(w) && /^(?:lot|little|bit|while)$/.test(rest[i + 1]) && rest[i + 2] !== 'of') return false;
  let at = i + 1;
  while (/^(?:the|my|his|her|our|their|other|whole|entire|same|last|first|next|few|couple|of|long|single)$/.test(rest[at])) at++;
  return !SPAN.test(rest[at]);
}

/** They are more than one: "other people's lists" is what they have, and never "people is". */
const THEY = words('people children men women police mice geese feet teeth');

/** What 's is, with `who` before it and `rest` after it: "is", "has", both or none. */
export function isOrHas(who, rest) {
  if (THEY.has(who)) return [];
  let at = 0;
  while (between(rest[at])) at++;
  const did = rest[at], next = rest[at + 1];
  if (!isParticiple(did)) return ['is'];
  if (NEVER_IS.has(did) || (WHOM.has(next) && !(OPINION.has(did) && next === 'it'))) return ['has'];
  if ((OPINION.has(did) && next === 'to') || (did === 'known' && next === 'for' && !/^(?:\d+|an?|years|months|weeks|ages)$/.test(rest[at + 2]))) return ['is'];
  if (OPINION.has(did) && /^(?:that|he|she|it|the|they|who)$/.test(next)) return [/^(?:it|that|this)$/.test(who) ? 'is' : 'has'];
  if (WISH.has(did) && next === 'to') return ['has'];
  if (thing(rest, at + 1, did)) return GIVES.has(did) ? ['is', 'has'] : ['has'];
  if (STATES.has(did)) return at && /^(?:married|worried)$/.test(did) ? ['is', 'has'] : ['is'];
  if (HE_DID.has(did) && PERSON.has(who) && !/^(?:alone|behind|out|with|by)$/.test(next)) return ['has'];
  if (did === 'gone' && next && !/^(?:and|but|or|so|because|when|if|while|now|already|today|too|again|forever)$/.test(next) && !(next === 'for' && rest[at + 2] === 'good')) return ['has'];
  if (/^(?:of|by)$/.test(next) || (DONE_TO.has(did) && !DOERS.has(who)) || (/^(?:done|finished)$/.test(did) && next === 'with')) return ['is'];
  return ['is', 'has'];
}
