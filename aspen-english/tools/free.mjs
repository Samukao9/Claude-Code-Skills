// Reads content/free.txt: conversations that belong to no unit, and who can be on the other side of a subject the learner writes.
import { textProblem } from './validate.mjs';

const clean = s => s.trim().replace(/\s+/g, ' ');
const ROLE = ['they', 'you', 'goal', 'twist'];
const FEWEST = 5;

/** "# key | name | what happens there" is a scene and "@ key | name | how they are" a partner. Under it, who is there and what they say. */
export function parseFree(text) {
  const scenes = [], partners = [], errors = [];
  let now = null;
  const check = () => {
    if (!now) return;
    const { at, of, item: { key, role } } = now, fail = m => errors.push(`free.txt:${at} ${key}: ${m}`);
    for (const k of ROLE) if (!role[k]) fail(`no ${k}`);
    if (role.lines.length < FEWEST) fail(`needs at least ${FEWEST} lines, for a page without Claude`);
    if (of === partners !== /\{subject\}/.test(role.goal ?? '')) fail(of === partners ? 'the goal has to name {subject}' : 'only a partner has a {subject}');
  };
  text.split('\n').forEach((raw, i) => {
    const line = clean(raw), fail = m => errors.push(`free.txt:${i + 1} ${m}`);
    if (!line || line.startsWith('//')) return;
    const head = /^([#@]) (.*)$/.exec(line);
    if (head) {
      check();
      const [key, name, about] = head[2].split(' | ').map(clean), of = head[1] === '@' ? partners : scenes;
      now = { at: i + 1, of, item: { key, name, about, role: { lines: [] } } };
      if (!about) fail('expected "# key | name | what happens there"');
      if (!/^[a-z0-9-]+$/.test(key)) fail(`"${key}" does not fit an address: small letters without accents, digits and hyphens`);
      if (of.some(x => x.key === key)) fail(`"${key}" is here twice`);
      of.push(now.item);
      return;
    }
    if (!now) { fail('a line before the first conversation'); return; }
    const { role } = now.item, field = /^(they|you|goal|twist): (.+)$/.exec(line), said = /^- (.+)$/.exec(line)?.[1];
    const problem = (field || said) && textProblem(field?.[2] ?? said);
    if (problem) fail(problem);
    if (said) role.lines.push(said);
    else if (!field) fail('expected "they:", "you:", "goal:", "twist:" or "- what they say"');
    else if (role[field[1]]) fail(`${field[1]} is here twice`);
    else role[field[1]] = field[2];
  });
  check();
  return { scenes, partners, errors };
}

/** Everything somebody says or reads in English, for the pronunciations. */
export const freeWords = ({ scenes, partners }) => [...scenes, ...partners].flatMap(({ role: { lines, ...who } }) => [...lines, ...Object.values(who)]).flatMap(t => t.replace(/\{\w+\}/g, '').match(/[A-Za-z]+(?:'[a-z]+)?/g) ?? []);
