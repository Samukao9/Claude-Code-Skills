// The 13 steps of every unit, in order.
export const STEPS = [
  { key: 'grammar', en: 'Grammar', pt: 'Lógica, forma e uso' },
  { key: 'vocab', en: 'Vocabulary', pt: 'Palavras da unidade em contexto' },
  { key: 'book', en: 'PDF Exercises', pt: 'Exercícios originais do livro' },
  { key: 'listening', en: 'Listening', pt: 'Ouvir antes de ler' },
  { key: 'speaking', en: 'Speaking', pt: 'Conversa com imprevistos' },
  { key: 'pron', en: 'Pronunciation', pt: 'Sons, tonicidade e ritmo' },
  { key: 'shadowing', en: 'Shadowing', pt: 'Imitar a fala em blocos' },
  { key: 'reading', en: 'Reading', pt: 'Ler, interpretar e resumir' },
  { key: 'writing', en: 'Writing', pt: 'Escrever e reescrever' },
  { key: 'translation', en: 'Translation', pt: 'Ida, volta e reconstrução' },
  { key: 'thinking', en: 'Thinking in English', pt: 'Explicar, defender, improvisar' },
  { key: 'review', en: 'Review', pt: 'O que ainda não sai sozinho' },
  { key: 'final', en: 'Final Assessment', pt: 'Situações inéditas, sem pista' },
];
export const stepIndex = key => STEPS.findIndex(s => s.key === key);
export const stepOf = key => STEPS[stepIndex(key)];

/** The four runs, from the first unit to the last. */
export const RUNS = {
  green: { name: 'Pista verde', in: 'da pista verde', level: 'A1 e A2', about: 'A base inteira, na ordem do Essential. Cada unidade tem a página equivalente do Basic, a edição americana.' },
  blue: { name: 'Pista azul', in: 'da pista azul', level: 'B1 e B2', about: 'Tempos, condicionais, relativas e *phrasal verbs*, na ordem do Intermediate.' },
  black: { name: 'Pista preta', in: 'da pista preta', level: 'C1', about: 'O sistema por dentro, com os capítulos do Azar.' },
  double: { name: 'Diamante duplo', in: 'da pista de diamante duplo', level: 'C2', about: 'O que os quatro livros não cobrem: ênfase, tom, ironia, persuasão, fala rápida. Unidades criadas pela Aspen.' },
};
export const numberIn = u => Number(u.id.slice(1));
export const nameOf = u => `Unidade ${numberIn(u)} ${RUNS[u.run].in}`;

/** Word classes, as the learner reads them. */
export const POS = { noun: 'substantivo', verb: 'verbo', adjective: 'adjetivo', adverb: 'advérbio', preposition: 'preposição', phrase: 'expressão', 'phrasal verb': 'phrasal verb', idiom: 'expressão idiomática', conjunction: 'conjunção', pronoun: 'pronome' };
