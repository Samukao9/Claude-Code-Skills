import test from 'node:test';
import assert from 'node:assert/strict';
import { toEntry, readings, ipaOf, aloud, annotate, chunk, signs } from '../app/js/core/phonetics.js';

test('converts ARPAbet to American IPA with the stress mark before the syllable', () => {
  assert.equal(toEntry('HH AH0 L OW1').ipa, 'həˈloʊ');
  assert.equal(toEntry('R EH1 N T AH0 L').ipa, 'ˈrɛntəl');
  assert.equal(toEntry('IH0 K S P IH1 R IY0 AH0 N S').ipa, 'ɪkˈspɪriəns');
  assert.equal(toEntry('IH2 N F ER0 M EY1 SH AH0 N').ipa, 'ˌɪnfɚˈmeɪʃən');
  assert.equal(toEntry('W ER1 K').ipa, 'wɝk');
});

test('the R that comes before a strong vowel begins its syllable, and the vowel before an R is written in one way', () => {
  const ipa = a => toEntry(a).ipa;
  assert.equal(ipa('ER0 AY1 V'), 'əˈraɪv');
  assert.equal(ipa('JH EH1 N ER0 EY2 T'), 'ˈdʒɛnəˌreɪt');
  assert.equal(ipa('K AE1 M ER0 AH0'), 'ˈkæmɚə');
  assert.deepEqual([ipa('HH IY1 R'), ipa('HH IH1 R Z')], ['hɪr', 'hɪrz']);
  assert.equal(ipa('Y UW1 R OW0'), 'ˈjʊroʊ');
  assert.equal(ipa('R IY0 AE1 K T'), 'riˈækt');
});

test('in a word made of two, the second one keeps its beginning', () => {
  assert.equal(toEntry('W IY1 K EH2 N D').ipa, 'ˈwiˌkɛnd');
  assert.equal(toEntry('W IY1 K . EH2 N D').ipa, 'ˈwikˌɛnd');
  assert.equal(toEntry('B AE1 TH . R UW2 M').ipa, 'ˈbæθˌrum');
  assert.equal(toEntry('S T AH1 M AH0 K . EY2 K').ipa, 'ˈstʌməkˌeɪk');
  assert.deepEqual(toEntry('W IY1 K . EH2 N D').phones, ['W', 'IY1', 'K', 'EH2', 'N', 'D']);
  assert.deepEqual([toEntry('W IY1 K . EH2 N D').syl, toEntry('W IY1 K . EH2 N D').strong], [2, 1]);
});

test('a sound without a vowel still has its sign', () => {
  assert.deepEqual([toEntry('SH').ipa, toEntry('V Z').ipa, toEntry('Z').ipa], ['ʃ', 'vz', 'z']);
});

test('leaves words of one syllable without a stress mark', () => {
  assert.equal(toEntry('B UW1 T').ipa, 'but');
  assert.equal(toEntry('DH AH0').ipa, 'ðə');
});

test('counts syllables and points at the strong one', () => {
  assert.deepEqual([toEntry('IH0 K S P IH1 R IY0 AH0 N S').syl, toEntry('IH0 K S P IH1 R IY0 AH0 N S').strong], [4, 2]);
  assert.deepEqual([toEntry('B UW1 T').syl, toEntry('B UW1 T').strong], [1, 1]);
});

test('flags the American flap T inside a word', () => {
  assert.equal(toEntry('W AO1 T ER0').flap, true);
  assert.equal(toEntry('AH0 T AE1 K').flap, undefined);
  assert.equal(toEntry('HH OW0 T EH1 L').flap, undefined);
});

const DICT = {
  what: 'W AH1 T', time: 'T AY1 M', is: 'IH1 Z', it: 'IH1 T', get: 'G EH1 T', up: 'AH1 P', did: 'D IH1 D', you: 'Y UW1', eat: 'IY1 T',
  "i'm": 'AY1 M', going: 'G OW1 IH0 NG', to: 'T UW1', leave: 'L IY1 V', the: 'DH AH0', store: 'S T AO1 R', want: 'W AA1 N T', a: 'AH0', coffee: 'K AO1 F IY0',
  can: 'K AE1 N', "can't": 'K AE1 N T', swim: 'S W IH1 M', i: 'AY1', am: 'AE1 M', tired: 'T AY1 ER0 D', go: 'G OW1', out: 'AW1 T', now: 'N AW1', of: 'AH1 V',
};
const look = w => (DICT[w] ? toEntry(DICT[w]) : null);
const strong = s => annotate(s, look).words.filter(w => w.strong).map(w => w.w);
const says = s => annotate(s, look).notes.map(n => [n.span, n.says]);

test('marks content words as strong and function words as weak', () => {
  assert.deepEqual(strong('What time is it?'), ['What', 'time']);
  assert.deepEqual(strong('I can swim.'), ['swim']);
});

test('keeps negatives strong, because "can" and "can\'t" differ by stress', () => {
  assert.deepEqual(strong("I can't swim."), ["can't", 'swim']);
});

test('links a final consonant to the next vowel, never across punctuation', () => {
  const link = s => annotate(s, look).words.map(w => w.link ?? '');
  assert.deepEqual(link('Leave it'), ['‿', '']);
  assert.deepEqual(link('Now, it is'), ['', '‿', '']);
});

test('explains the flap between words', () => {
  assert.ok(says('Get up now').some(([s, x]) => s === 'Get up' && x.includes('ɾ')));
});

test('explains reductions, and reads "going to" as gonna only before a verb', () => {
  assert.deepEqual(says("I'm going to leave")[0], ['going to', 'gonna']);
  assert.ok(!says("I'm going to the store").some(([, x]) => x === 'gonna'));
  assert.ok(says('I want to eat').some(([s, x]) => s === 'want to' && x === 'wanna'));
  assert.ok(says('Did you eat').some(([s, x]) => s === 'Did you' && x === 'didja'));
});

test('splits a long sentence into breath groups for shadowing', () => {
  assert.deepEqual(chunk('If the boots hurt, tell me before you leave the shop.'), ['If the boots hurt,', 'tell me', 'before you leave the shop.']);
  assert.deepEqual(chunk("I'm late."), ["I'm late."]);
});

test('"there" is weak when it only opens the sentence and strong when it is a place', () => {
  const says = (s, i) => annotate(s, w => DICT[w] ? toEntry(DICT[w]) : w === 'there' ? toEntry('DH EH1 R') : null).words[i].ipa;
  assert.equal(says('There is a line.', 0), 'ðɚ');
  assert.equal(says('Is there a line?', 1), 'ðɚ');
  assert.equal(says('The boots over there with them are wet.', 3), 'ðɛr');
  assert.equal(says('It is there.', 2), 'ðɛr');
});

test('sounds stand between slashes, and signs for rhythm, tone and short forms stand alone', () => {
  assert.equal(signs('ʊ u'), '/ʊ/ /u/');
  assert.equal(signs('-ˈtin -ti'), '/-ˈtin/ /-ti/');
  assert.equal(signs('/'), '/');
  assert.equal(signs('ˈ'), 'ˈ');
  assert.equal(signs('↗↘'), '↗↘');
  assert.equal(signs("'m 're 's"), "'m 're 's");
});

/** The dictionary of these sentences: ARPAbet by word, or [one reading, the other, when]. */
const MORE = {
  ...DICT, have: 'HH AE1 V', has: 'HH AE1 Z', had: 'HH AE1 D', do: 'D UW1', does: 'D AH1 Z', that: 'DH AE1 T', some: 'S AH1 M', let: 'L EH1 T', used: 'Y UW1 Z D', supposed: 'S AH0 P OW1 Z D', are: 'AA1 R', so: 'S OW1',
  he: 'HH IY1', his: 'HH IH1 Z', her: 'HH ER1', she: 'SH IY1', they: 'DH EY1', we: 'W IY1', how: 'HH AW1', who: 'HH UW1', apple: 'AE1 P AH0 L', car: 'K AA1 R', by: 'B AY1', me: 'M IY1', them: 'DH EH1 M', will: 'W IH1 L',
  read: ['R IY1 D', 'R EH1 D', 'passado, com a mesma escrita', 'verbo no presente'], use: ['Y UW1 Z', 'Y UW1 S', 'substantivo: "no use"', 'verbo: usar'], refund: ['R IY1 F AH2 N D', 'R IH0 F AH1 N D', 'verbo: reembolsar', 'substantivo: reembolso'],
  tears: ['T EH1 R Z', 'T IH1 R Z', 'substantivo: lágrimas', 'verbo: rasga'], live: ['L IH1 V', 'L AY1 V', 'adjetivo: "live music"', 'verbo: morar'], close: ['K L OW1 Z', 'K L OW1 S', 'adjetivo: perto', 'verbo: fechar'],
  excuse: ['IH0 K S K Y UW1 Z', 'IH0 K S K Y UW1 S', 'substantivo: desculpa', 'verbo: desculpar'], record: ['R EH1 K ER0 D', 'R IH0 K AO1 R D', 'verbo: gravar', 'substantivo: registro'], upset: ['AH2 P S EH1 T', 'AH1 P S EH2 T', 'substantivo: surpresa', 'verbo e adjetivo: chatear'],
  data: ['D EY1 T AH0', 'D AE1 T AH0', 'as duas são comuns'], burst: 'B ER1 S T', into: 'IH1 N T UW0', call: 'K AO1 L', music: 'M Y UW1 Z IH0 K', "it's": 'IH1 T S', "we're": 'W IH1 R',
};
const lookMore = (w, pos) => (MORE[w] ? readings(MORE[w], pos) : null);
/** "I >have< a car": the sound of the words between the signs, with ! when they are strong. */
const sound = s => { const text = s.replace(/[<>]/g, ''), marks = s.split(' ').map(w => w.includes('>')); return annotate(text, lookMore).words.filter((_, i) => marks[i]).map(w => w.ipa + (w.strong ? '!' : '')).join(' '); };

test('"have" is strong as the main verb and weak as the helper of a participle', () => {
  assert.equal(sound('I >have< a car.'), 'hæv!');
  assert.equal(sound('He >had< it cut.'), 'hæd!');
  assert.equal(sound('I should >have< gone.'), 'əv');
  assert.equal(sound('They >have< never seen it.'), 'əv');
  assert.equal(sound('How long >have< you >had< it?'), 'əv hæd!');
  assert.equal(sound('>Have< you eaten?'), 'həv');
  assert.equal(sound('>Had< I known, I would >have< gone.'), 'həd əv');
  assert.equal(sound('Prices rose, and so >have< wages.'), 'əv');
  assert.equal(sound('You >had< better leave.'), 'əd');
  assert.equal(sound('I only >had< a coffee, and never >had< the time.'), 'hæd! hæd!');
  assert.equal(sound('I >have< to leave, and she >has< to swim.'), 'hæf hæs');
});

test('"do" is weak only when it opens a question or trades places with the subject', () => {
  assert.equal(sound('>Do< you want it?'), 'də');
  assert.equal(sound('What time >does< it leave?'), 'dəz');
  assert.equal(sound('Who >did< the bank call?'), 'dɪd');
  assert.equal(sound('Neither >do< they.'), 'də');
  assert.equal(sound('Rarely >does< a car leave.'), 'dəz');
  assert.equal(sound('Never >did< she leave.'), 'dɪd');
  assert.equal(sound('It >does< not leave.'), 'dəz');
  for (const s of ['She >does< the dishes.', 'Who >does< the dishes?', 'I know he >does< it.', 'My mother >does< it.', 'She will >do< it now.', 'What do you >do?<', 'You swim, >do< you?', '>Do< the dishes.']) assert.match(sound(s), /^d(u|ʌz)!$/, s);
});

test('"that" is weak when it joins two parts and strong when it points', () => {
  for (const s of ['The man >that< I saw left.', 'I know >that< he left.', 'She said >that< the car left.', 'The bank >that< owns it left.', 'The same storm >that< closed the roads left.', 'Banks >that< lend money leave.', 'He says >that< uncles leave.', 'A deal >that< can\'t fail.', 'I know >that< Maya left.']) assert.equal(sound(s), 'ðət', s);
  for (const s of ['Who told you >that?<', '>That< is my car.', 'I know, and >that< was it.', 'He will buy >that< car.', 'You say >that< in English?', 'She had heard >that< before.', 'Not >that< one.', 'Listen to >that!<']) assert.equal(sound(s), 'ðæt!', s);
});

test('an H lost in the middle of a phrase comes back at its start', () => {
  assert.equal(sound('>He< is here.'), 'hi');
  assert.equal(sound('Is >he< here?'), 'i');
  assert.equal(sound('>His< car left, and >his< boots are out.'), 'hɪz ɪz');
});

test('"the", "to", "do" and "you" change before a vowel', () => {
  assert.equal(sound('>the< apple in >the< store'), 'ði ðə');
  assert.equal(sound('I want >to< eat, not >to< leave.'), 'tu tə');
  assert.equal(sound('>Do< I swim?'), 'du');
  assert.equal(sound('>You< eat when >you< want, thank >you.<'), 'ju jə ju');
});

test('the helper is strong in a short question, and so is the person in "so do I"', () => {
  assert.equal(sound('You are out, >are< you?'), 'ɑr!');
  assert.equal(sound('How >are< you?'), 'ɑr!');
  assert.equal(sound('So >do< >I,< and so >does< >she.<'), 'du aɪ! dəz ʃi!');
});

test('"some" and "let" are weak only beside what they serve', () => {
  assert.equal(sound('I want >some< coffee.'), 'səm');
  assert.equal(sound('>Some< of them want >some.<'), 'sʌm! sʌm!');
  assert.equal(sound('>Let< me out, or >let< them out.'), 'lɛt lɛt!');
});

test('a word with two readings follows its place in the sentence', () => {
  assert.equal(sound('I >read< it, and it was >read< again, and I have only >read< it now.'), 'rid! rɛd! rɛd!');
  assert.equal(sound('They >refund< it, and the >refund< is out.'), 'rɪˈfʌnd! ˈriˌfʌnd!');
  assert.equal(sound("I >use< it, but it's no >use< now."), 'juz! jus!');
  assert.equal(sound('I >used< to swim. It was >used< to leave. I am >used< to eating.'), 'just! juzd! just!');
  assert.equal(sound('You are >supposed< to leave.'), 'səˈpoʊst!');
});

test('"read" is in the past after he, she and it, and where the sentence says when', () => {
  assert.equal(sound('She >read< it and left.'), 'rɛd!');
  assert.equal(sound('Yesterday I >read< it to them.'), 'rɛd!');
  assert.equal(sound('I >read< it last year.'), 'rɛd!');
  assert.equal(sound('Does she >read< it? She can >read.<'), 'rid! rid!');
  assert.equal(sound('I like to >read.< Yesterday I left.'), 'rid!');
  assert.equal(sound('They want to >read< it. I had them >read< it.'), 'rid! rid!');
});

test('"close" and "live" change where they say how a thing is', () => {
  assert.equal(sound("That was >close,< and it's >close< to the store."), 'kloʊs! kloʊs!');
  assert.equal(sound('We >close< at six. Did he >close< it? >Close< the car.'), 'kloʊz! kloʊz! kloʊz!');
  assert.equal(sound("We're >live< now. I like >live< music."), 'laɪv! laɪv!');
  assert.equal(sound('The people who >live< here say they >live< well.'), 'lɪv! lɪv!');
  assert.equal(sound('I can live >close< to them.'), 'kloʊs!');
});

test('"use to" with "did" has the S of "used to"', () => {
  assert.equal(sound("Did you >use< to swim? I didn't >use< to."), 'jus! jus!');
  assert.equal(sound('The car I >use< to leave is out.'), 'juz!');
});

test('a card shows the reading of its class first, and explains the other one', () => {
  const shown = (w, pos) => { const { ipa, syl, strong, other, note } = lookMore(w, pos); return [ipa, syl, strong, other, note]; };
  assert.deepEqual(shown('excuse', 'noun'), ['ɪkˈskjus', 2, 2, 'ɪkˈskjuz', 'verbo: desculpar']);
  assert.deepEqual(shown('excuse', 'verb'), ['ɪkˈskjuz', 2, 2, 'ɪkˈskjus', 'substantivo: desculpa']);
  assert.deepEqual(shown('record', 'verb'), ['rɪˈkɔrd', 2, 2, 'ˈrɛkɚd', 'substantivo: registro']);
  assert.deepEqual(shown('upset', 'adjective'), ['ˌʌpˈsɛt', 2, 2, 'ˈʌpˌsɛt', 'substantivo: surpresa']);
  assert.deepEqual(shown('data', 'noun'), ['ˈdeɪtə', 2, 1, 'ˈdætə', 'as duas são comuns']);
  assert.equal(lookMore('car', 'noun').other, undefined);
});

test('an expression takes, for each word, the reading that its place asks for', () => {
  assert.equal(ipaOf('burst into tears', lookMore), 'bɝst ˈɪntu tɪrz');
  assert.equal(ipaOf('close call', lookMore), 'kloʊs kɔl');
  assert.equal(ipaOf('to record', lookMore), 'tu rɪˈkɔrd');
  assert.equal(ipaOf('the record', lookMore), 'ðə ˈrɛkɚd');
  assert.equal(ipaOf('car-store', lookMore), 'kɑr stɔr');
  assert.equal(ipaOf('a zzyzx', lookMore), '');
});

test('a word with two readings goes to the voice in company, and the other words go alone', () => {
  const said = (w, pos) => aloud(w, lookMore(w, pos), pos);
  assert.equal(said('excuse', 'noun'), 'the excuse');
  assert.equal(said('excuse', 'verb'), 'to excuse');
  assert.equal(said('record'), 'the record');
  assert.equal(said('use'), 'to use');
  assert.equal(said('upset', 'adjective'), 'upset');
  assert.equal(said('data', 'noun'), 'data');
  assert.equal(said('car', 'noun'), 'car');
  assert.equal(aloud('zzyzx', null), 'zzyzx');
});

test('a title is part of the name, with no pause after it', () => {
  assert.equal(sound('>Did< Mrs. Novak leave?'), 'dɪd');
  assert.deepEqual(chunk('Mrs. Novak, do you know Dr. Reyes?'), ['Mrs. Novak,', 'do you know Dr. Reyes?']);
  assert.deepEqual(chunk('It leaves at 7 a.m. on Monday.'), ['It leaves at 7 a.m. on Monday.']);
  assert.deepEqual(chunk('It leaves at 7 a.m. We walk.'), ['It leaves at 7 a.m.', 'We walk.']);
});

test('a breath never falls inside a fixed group of words', () => {
  const whole = [
    ['The number of people out of work has fallen again.', 'out of work'], ['The rest of us will pay for the correction.', 'The rest of us'], ['She sat on that bench with her book every day.', 'on that bench'],
    ['The money in that drawer bought a very small ring.', 'in that drawer'], ['Your mother is going to be very interested in it.', 'going to be'], ['In 1987 many banks had to explain why they closed.', 'had to explain'],
    ['We might as well wait for them before we sign.', 'as well'], ['The people who say so will probably leave before you.', 'say so'], ['He told me last winter that he knew how to ski.', 'how to ski'],
    ['They will run out of cash by the end of June.', 'run out of cash'], ['Nobody here is used to paying for it on Fridays.', 'used to paying'],
  ];
  for (const [s, part] of whole) assert.ok(chunk(s).some(c => c.includes(part)), chunk(s).join(' | '));
});

test('a joining word goes with what follows it, and "as if", "so that" and "as long as" stay whole', () => {
  assert.deepEqual(chunk("People spend money as if it were somebody else's."), ['People spend money', "as if it were somebody else's."]);
  assert.deepEqual(chunk('Nobody will buy that house as long as rates stay high.'), ['Nobody will buy that house', 'as long as rates stay high.']);
  assert.deepEqual(chunk('A raccoon came in and ate forty granola bars.'), ['A raccoon came in', 'and ate forty granola bars.']);
  assert.deepEqual(chunk("Who will pay for this if the plan doesn't work?"), ['Who will pay for this', "if the plan doesn't work?"]);
  assert.deepEqual(chunk('Speak a little louder so that they can hear you.'), ['Speak a little louder', 'so that they can hear you.']);
});
