// The sounds of American English for someone who grew up with Brazilian Portuguese.
// Vowels: [symbol, word, x, y, how]. x goes from the front of the mouth to the back, y from closed to open.

export const VOWELS = [
  ['i', 'sheep', 0.05, 0.05, 'O "i" de "vida", mais comprido, com os lábios esticados.'],
  ['ɪ', 'ship', 0.23, 0.2, 'No meio do caminho entre "i" e "ê", curto e com a língua solta. Este som não existe em português.'],
  ['eɪ', 'day', 0.15, 0.4, 'O "ei" de "lei". Comece no "ê" e deslize até o "i"; se parar no "ê", o americano estranha.'],
  ['ɛ', 'bed', 0.27, 0.62, 'O "é" de "pé".'],
  ['æ', 'cat', 0.36, 0.87, 'Entre "é" e "a": queixo lá embaixo e lábios esticados. Este som não existe em português.'],
  ['ə', 'about', 0.57, 0.5, 'A vogal das sílabas fracas. Boca quase parada, som curtinho e apagado.'],
  ['ɚ', 'bird', 0.55, 0.26, 'A língua se puxa para trás e a vogal já sai com o *R* dentro. Parece o *R* do interior de São Paulo.'],
  ['ʌ', 'cup', 0.71, 0.66, 'O "a" fechado de "cama", curto e sem passar pelo nariz.'],
  ['ɑ', 'hot', 0.86, 0.92, 'O "a" de "pai", dito mais no fundo da boca. Por isso *hot* não tem som de "ó".'],
  ['ɔ', 'law', 0.95, 0.7, 'O "ó" de "pó". Muitos americanos dizem este igual ao de *hot*, e os dois jeitos estão certos.'],
  ['oʊ', 'go', 0.95, 0.4, 'O "ou" de "vou" dito por inteiro: comece no "ô" e feche os lábios até o "u".'],
  ['ʊ', 'book', 0.8, 0.2, 'Entre "u" e "ô", curto, com os lábios soltos. Este som não existe em português.'],
  ['u', 'food', 0.97, 0.05, 'O "u" de "tudo", mais comprido, com os lábios bem redondos.'],
];
export const GLIDES = [
  ['aɪ', 'time', 'O "ai" de "pai".'],
  ['aʊ', 'house', 'O "au" de "pau", com a boca bem aberta no começo.'],
  ['ɔɪ', 'boy', 'O "ói" de "dói".'],
];
/** The seven vowels of Portuguese: [name, x, y, rx, ry, x of the letter, y of the letter]. Each one covers the English vowels that it swallows. */
export const ZONES = [['i', 0.14, 0.12, 0.2, 0.19, 0.2, 0.05], ['ê', 0.17, 0.4, 0.15, 0.13, 0.27, 0.4], ['é', 0.31, 0.74, 0.17, 0.24, 0.41, 0.7], ['a', 0.72, 0.76, 0.24, 0.29, 0.6, 0.84], ['ó', 0.95, 0.72, 0.11, 0.17, 0.95, 0.84], ['ô', 0.95, 0.4, 0.11, 0.17, 0.95, 0.52], ['u', 0.89, 0.12, 0.17, 0.19, 0.82, 0.05]];

/** Consonants by the place where the air meets something: [symbol, word, how]. */
export const CONSONANTS = [
  { at: 'Os dois lábios', items: [['p', 'pen', 'No começo da palavra solte um sopro junto, como quem apaga uma vela. Sem o sopro, *pen* soa como *Ben*.'], ['b', 'bag', 'Igual ao nosso.'], ['m', 'some', 'No fim da palavra os lábios fecham de verdade. O português só deixa a vogal nasal, como em "som".'], ['w', 'water', 'Um "u" rápido que já escorrega para a vogal seguinte.']] },
  { at: 'Dentes no lábio', items: [['f', 'coffee', 'Igual ao nosso.'], ['v', 'very', 'Igual ao nosso.']] },
  { at: 'Língua entre os dentes', items: [['θ', 'three', 'Só ar, com a ponta da língua para fora. Trocar por *T* dá *tree*.'], ['ð', 'this', 'A mesma posição, com voz. Trocar por *D* dá *dis*.']] },
  { at: 'Língua atrás dos dentes', items: [['t', 'ten', 'Com um sopro no começo da palavra. Antes de "i" continua *T*: *team* não vira "tchim".'], ['d', 'deep', 'Antes de "i" continua *D*: *deep* não vira "djip".'], ['s', 'ski', 'Começa direto no *S*, sem "i" antes.'], ['z', 'zero', 'O "s" de "casa".'], ['n', 'sun', 'No fim da palavra a língua encosta atrás dos dentes.'], ['l', 'full', 'No fim da palavra a língua sobe. Não vira "u".'], ['ɾ', 'city', 'O *T* entre vogais vira o "r" de "caro".']] },
  { at: 'Céu da boca', items: [['ʃ', 'ship', 'O "ch" de "chuva".'], ['ʒ', 'usually', 'O "j" de "janela".'], ['tʃ', 'chair', 'O "tch" de "tchau".'], ['dʒ', 'job', 'O "dj" de "dia", como se diz no Rio.'], ['r', 'red', 'A língua se puxa para trás e não encosta em nada. Nunca soa como o "r" de "rato".'], ['j', 'yes', 'O "i" rápido de "iogurte".']] },
  { at: 'Fundo da boca', items: [['k', 'cold', 'Com um sopro no começo da palavra.'], ['ɡ', 'go', 'O "g" de "gato".'], ['ŋ', 'song', 'O "n" de "manga". O *G* do fim não se ouve.']] },
  { at: 'Garganta', items: [['h', 'help', 'Só um sopro, como embaçar um vidro.']] },
];
