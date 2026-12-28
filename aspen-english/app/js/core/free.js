// Practice that belongs to no unit: a conversation about anything, a text of the learner's own, an idea to say in English.
import { slug } from './find.js';

/** Where its answers and its mistakes are kept. */
export const FREE = 'livre';
const act = (id, step, more) => ({ id: `${FREE}:${id}`, origin: 'aspen', unit: FREE, step, ctx: {}, ...more });

/** A subject in one short line, with nothing that could end the sentence it goes into. */
export const subjectOf = text => String(text).replace(/["“”<>{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

/** Once corrected, the next conversation about the same thing starts from nothing. */
const TALK = { kind: 'role', label: 'Conversa', once: true };
/** One of the conversations of the page. */
export const freeTalk = ({ key, about, role }) => [act(`conversa:${key}`, 'speaking', { ...TALK, lead: about, role })];

/** A conversation about what the learner wrote, with the partner they chose. */
export function ownTalk({ key, role }, text) {
  const subject = subjectOf(text);
  return [act(`conversa:${key}-${slug(subject) || subject}`, 'speaking', { ...TALK, role: { ...role, goal: role.goal.replace('{subject}', subject), subject } })];
}

/** Who is going to read the text decides what sounds right in it: the name of the text, the reader, the request and what the correction has to weigh. */
export const READERS = {
  amigos: ['Texto para amigos', 'Amigos', 'Write or paste a message to a friend.', 'It is for a friend: contractions and everyday words sound right, and formal ones sound off.'],
  trabalho: ['Texto de trabalho', 'Trabalho', 'Write or paste something for work.', 'It is for someone at work: friendly, clear and polite.'],
  formal: ['Texto formal', 'Formal', 'Write or paste a formal text: an application, an essay, a letter.', 'It is a formal text: complete sentences and no slang.'],
};
export function freeText(reader, round) {
  const [, , prompt, weigh] = READERS[reader];
  return [act(`texto:${round}`, 'writing', { kind: 'open', label: 'Um texto seu', prompt, task: `${prompt} The text comes from the student's own life. ${weigh}`, checks: [], rewrite: true, own: true })];
}

/** The learner knows what to say, in Portuguese, and tries it in English before seeing how it is said. */
export const freeSay = (idea, round) => [act(`dizer:${round}-${slug(idea).slice(0, 80)}`, 'translation', { kind: 'open', label: 'Diga em inglês', prompt: idea, promptLang: 'pt', idea, task: 'Say in English an idea of their own, the way an American would say it. A literal translation is fine only when it sounds natural.', checks: [], rewrite: true, own: true, mini: true })];
