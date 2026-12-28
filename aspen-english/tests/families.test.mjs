import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, diffWords } from '../app/js/core/check.js';

/** What the learner writes for a sentence in Portuguese whose expected English is another one. */
const verdict = (pt, target, answer) => checkAnswer(answer, [target], { from: pt }).verdict;
const right = rows => rows.forEach(([pt, target, answer]) => assert.equal(verdict(pt, target, answer), 'right', `${answer} (${pt})`));
const wrong = rows => rows.forEach(([pt, target, answer]) => assert.equal(verdict(pt, target, answer), 'wrong', `${answer} (${pt})`));

test('one Portuguese word opens several English ones', () => right([
  ['Estou um pouco cansado, mas estou bem.', "I'm a little tired, but I'm okay.", "I'm kind of tired, but I'm fine."],
  ['Você está bravo comigo?', 'Are you angry with me?', 'Are you mad at me?'],
  ['Diga isso de novo.', 'Say that again.', 'Say that once more.'],
  ['Quero mais uma xícara.', 'I want another cup.', 'I want one more cup.'],
  ['É mais difícil do que parece.', "It's harder than it looks.", "It's more difficult than it looks."],
  ['Eu geralmente acordo cedo.', 'I usually get up early.', 'I normally get up early.'],
  ['De vez em quando ela liga.', 'She calls from time to time.', 'She calls once in a while.'],
  ['Ele saiu imediatamente.', 'He left right away.', 'He left immediately.'],
  ['Ela pediu desculpas.', 'She apologized.', 'She said sorry.'],
  ['Ele dormiu o dia inteiro.', 'He slept all day.', 'He slept the whole day.'],
  ['Preciso de uma mala maior.', 'I need a bigger suitcase.', 'I need a larger suitcase.'],
  ['O que você está procurando?', 'What are you looking for?', 'What are you searching for?'],
  ['Ela mora numa cidade pequena.', 'She lives in a small town.', 'She lives in a small city.'],
  ['Eu fui lá duas vezes.', 'I went there twice.', 'I went there two times.'],
  ['Ele trabalha toda segunda.', 'He works on Mondays.', 'He works every Monday.'],
  ['Ela anda como se estivesse dançando.', "She walks as if she's dancing.", "She walks like she's dancing."],
  ['Embora estivesse cansada, ela riu.', 'Although she was tired, she laughed.', 'Even though she was tired, she laughed.'],
  ['Apesar da chuva, nós fomos.', 'We went despite the rain.', 'We went in spite of the rain.'],
  ['Meu celular caiu na neve.', 'My phone fell in the snow.', 'My cell phone fell in the snow.'],
  ['Meu celular caiu na neve.', 'My phone fell in the snow.', 'My cellphone fell in the snow.'],
]));

test('the article goes with the word that was chosen', () => {
  right([
    ['Que filme incrível!', 'What a great movie!', 'What an amazing movie!'],
    ['Ele é um homem inteligente.', "He's an intelligent man.", "He's a smart man."],
    ['Falei com um advogado.', 'I talked to a lawyer.', 'I talked to an attorney.'],
  ]);
  wrong([
    ['Ele é um homem inteligente.', "He's a smart man.", "He's a intelligent man."],
    ['Que filme incrível!', 'What an amazing movie!', 'What an great movie!'],
  ]);
});

test('British words are right, too, where Portuguese shows what they mean', () => {
  right([
    ['Estamos de férias.', "We're on vacation.", "We're on holiday."],
    ['O elevador está quebrado.', 'The elevator is broken.', 'The lift is broken.'],
    ['Ela mora num apartamento.', 'She lives in an apartment.', 'She lives in a flat.'],
  ]);
  wrong([['O teleférico está quebrado.', 'The chairlift is broken.', 'The elevator is broken.']]);
});

test('quantities follow the noun', () => {
  right([
    ['Comprei alguns livros.', 'I bought some books.', 'I bought a few books.'],
    ['Ela tem muitos amigos.', 'She has a lot of friends.', 'She has many friends.'],
    ['Não temos muito tempo.', "We don't have much time.", "We don't have a lot of time."],
    ['Não temos muito tempo.', "We don't have a lot of time.", "We don't have much time."],
    ['Não tenho dinheiro.', "I don't have any money.", 'I have no money.'],
    ['Não há nenhum problema.', "There's no problem.", "There isn't any problem."],
    ['Eu não tenho carro.', "I don't have a car.", 'I have no car.'],
  ]);
  wrong([
    ['Ela me deu algumas informações.', 'She gave me some information.', 'She gave me a few information.'],
    ['Ela tem muito dinheiro.', 'She has a lot of money.', 'She has many money.'],
    ['Ela tem muito dinheiro.', 'She has a lot of money.', 'She has much money.'],
    ['Quantos amigos você tem?', 'How many friends do you have?', 'How a lot of friends do you have?'],
    ['Não tenho dinheiro.', "I don't have any money.", 'I have not money.'],
    ['Não tenho dinheiro.', 'I have no money.', "I don't have a money."],
  ]);
});

test('"very" and "really" before an adjective, never "very" before a verb', () => {
  right([['A sopa está muito boa.', 'The soup is very good.', 'The soup is really good.'], ['Ela é muito engraçada.', "She's really funny.", "She's very funny."]]);
  wrong([['Eu gosto muito de sopa.', 'I really like soup.', 'I very like soup.'], ['Está nevando muito.', "It's really snowing.", "It's very snowing."]]);
});

test('obligation, advice, possibility and permission', () => {
  right([
    ['Preciso ir embora.', 'I need to leave.', 'I have to leave.'],
    ['Ela tem que trabalhar.', 'She has to work.', 'She needs to work.'],
    ['Você tem que esperar aqui.', 'You have to wait here.', 'You must wait here.'],
    ['Você devia ligar para ela.', 'You should call her.', 'You ought to call her.'],
    ['Posso estar errado.', 'I might be wrong.', 'I could be wrong.'],
    ['Pode não chover.', 'It might not rain.', 'It may not rain.'],
    ['Posso abrir a janela?', 'Can I open the window?', 'May I open the window?'],
  ]);
  wrong([
    ['Ele tem que sair.', 'He has to leave.', 'He have to leave.'],
    ['Ele precisa sair.', 'He has to leave.', 'He need to leave.'],
    ['Pode não chover.', 'It might not rain.', 'It could not rain.'],
    ['Posso estar errado.', 'I might be wrong.', 'I can be wrong.'],
    ['Você não precisa esperar.', "You don't have to wait.", "You mustn't wait."],
  ]);
});

test('"talk" and "speak", except with languages', () => {
  right([['Ele não fala muito.', "He doesn't talk much.", "He doesn't speak much."]]);
  wrong([['Ele fala inglês.', 'He speaks English.', 'He talks English.'], ['Ela fala quatro línguas.', 'She speaks four languages.', 'She talks four languages.'], ['Ele também fala grego.', 'He also speaks Greek.', 'He talks Greek, too.']]);
});

test('"I\'m sorry" may lose its beginning', () => right([['Desculpe pela bagunça.', "I'm sorry about the mess.", 'Sorry about the mess.'], ['Desculpe, estamos fechados.', "Sorry, we're closed.", "I'm sorry, we're closed."]]));

test('a subject that comes back may go', () => {
  right([
    ['Ele sempre chega cedo, mas nunca ajuda.', 'He always comes early, but he never helps.', 'He always comes early, but never helps.'],
    ['Ela abriu a porta e viu a neve.', 'She opened the door and saw the snow.', 'She opened the door and she saw the snow.'],
    ['Ele tem 22 anos e está com fome.', "He's 22 and he's hungry.", "He's 22 and hungry."],
    ['Está tarde e está nevando.', "It's late and it's snowing.", "It's late and snowing."],
  ]);
  wrong([
    ['Ele caiu e ela riu.', 'He fell and she laughed.', 'He fell and laughed.'],
    ['Eu vi o gato e ele se mexeu.', 'I saw it and it moved.', 'I saw it and moved.'],
    ['Ele sempre chega cedo, mas nunca ajuda.', 'He always comes early, but he never helps.', 'He always comes early, but never help.'],
  ]);
});

test('what Portuguese leaves without a subject is "it", "this" or "that"', () => {
  right([
    ['É a sua primeira vez aqui?', 'Is it your first time here?', 'Is this your first time here?'],
    ['Foi um erro sincero.', 'It was an honest mistake.', 'That was an honest mistake.'],
    ['Não conte a ele que eu disse isso.', "Don't tell him I said that.", "Don't tell him I said it."],
  ]);
  wrong([['Este é o meu quarto, e aquele é o seu.', 'This is my room, and that is yours.', 'That is my room, and this is yours.']]);
});

test('"já" is said in more than one way, or not said', () => {
  right([
    ['Eu já fui a Chicago três vezes.', "I've been to Chicago three times.", "I've already been to Chicago three times."],
    ['Você já ligou para ela?', 'Have you called her yet?', 'Have you called her?'],
    ['Você já andou de trenó?', 'Have you ever been on a sled?', 'Have you been on a sled?'],
  ]);
  wrong([['Você já ligou para ela?', 'Have you called her yet?', 'Have you ever called her yet?'], ['Eu ainda não comi.', "I haven't eaten yet.", "I haven't eaten already."]]);
});

test('"também" at the end or before the verb', () => {
  right([['Eu também gosto de chuva.', 'I like rain, too.', 'I also like rain.'], ['Ela também está cansada.', "She's also tired.", "She's tired, too."]]);
  wrong([['Eu também gosto de chuva.', 'I like rain, too.', 'I like also rain.'], ['Está grande demais.', "It's too big.", "It's also big."]]);
});

test('the time of the clock is said in more than one way', () => {
  right([
    ['São sete e meia.', "It's seven thirty.", "It's half past seven."],
    ['São sete e quinze.', "It's seven fifteen.", "It's a quarter past seven."],
    ['São quinze para as oito.', "It's seven forty-five.", "It's a quarter to eight."],
    ['O ônibus sai às dez para as nove.', 'The bus leaves at eight fifty.', 'The bus leaves at ten to nine.'],
    ['A que horas o avião sai?', 'What time does the plane leave?', 'At what time does the plane leave?'],
  ]);
  wrong([['São sete e meia.', "It's seven thirty.", "It's half past six."]]);
});

test('a word of the same family is no difference on the screen', () => {
  const ops = diffWords('I normally get up soon', 'I usually get up early.', { from: 'Eu geralmente acordo cedo.' }).filter(d => d.op !== 'same');
  assert.deepEqual(ops.map(d => [d.a, d.b]), [['soon', 'early']]);
});

test('without the Portuguese, the words stay apart', () => {
  assert.equal(checkAnswer("I'm kind of tired.", ["I'm a little tired."]).verdict, 'wrong');
  assert.equal(verdict('A casa fica longe.', 'The house is far.', 'The house is hard.'), 'wrong');
});

test('a word that only fits in some places stays out of the others', () => {
  right([
    ['As pessoas mais legais da cidade moram na casa mais feia.', 'The nicest people in town live in the ugliest house.', 'The nicest people in the city live in the ugliest house.'],
    ['Posso estar errado.', 'I might be wrong.', 'I might be mistaken.'],
    ['Quantas pessoas estão na fila?', 'How many people are in line?', 'How many people are in the queue?'],
    ['Está escurecendo. Vamos voltar.', "It's getting dark. Let's go back.", "It's getting dark. Let's return."],
    ['Onde estão os capacetes pequenos?', 'Where are the small helmets?', 'Where are the little helmets?'],
    ['Tenho medo do telefone.', "I'm afraid of the phone.", "I'm afraid of the telephone."],
  ]);
  wrong([
    ['As pessoas mais legais da cidade moram na casa mais feia.', 'The nicest people in town live in the ugliest house.', 'The nicest people in city live in the ugliest house.'],
    ['Quantas pessoas estão na fila?', 'How many people are in line?', 'How many people are in queue?'],
    ['Está escurecendo. Vamos voltar.', "It's getting dark. Let's go back.", "It's getting dark. Let's come back."],
    ['Estas botas estão pequenas demais.', 'These boots are too small.', 'These boots are too little.'],
    ['Tenho medo do telefone.', "I'm afraid of the phone.", "I'm afraid of the call."],
    ['Você tem que escolher: crescer rápido ou dormir à noite.', 'You have to choose: grow fast or sleep at night.', 'You have to choose: grow fast or sleep in the evening.'],
    ['Sou o da esquerda, no casamento errado.', "I'm the one on the left, at the wrong wedding.", "I'm the one on the left, at the incorrect wedding."],
    ['Não acorde o bebê.', "Don't wake up the baby.", "Don't get up the baby."],
    ['Se eu não te vir de novo, obrigado pela sopa.', "If I don't see you again, thank you for the soup.", "If I don't see you one more time, thank you for the soup."],
    ['Ela já falou com ele.', "She's already talked to him.", 'She has already spoke to him.'],
    ['Era uma vez uma cidade.', 'Once upon a time there was a town.', 'One time upon a time there was a town.'],
  ]);
});

test('"voltar", "saber", "conseguir" and "querer"', () => {
  right([
    ['Ele sabe nadar.', 'He can swim.', 'He knows how to swim.'],
    ['Você sabe cozinhar?', 'Do you know how to cook?', 'Can you cook?'],
    ['Não consigo dormir.', "I can't sleep.", "I'm not able to sleep."],
    ['Ela não conseguiu abrir a porta.', "She couldn't open the door.", "She wasn't able to open the door."],
    ['Você quer um café?', 'Would you like a coffee?', 'Do you want a coffee?'],
    ['Você quer um café?', 'Do you want a coffee?', 'Would you like a coffee?'],
    ['Eu queria um café.', "I'd like a coffee.", 'I want a coffee.'],
  ]);
  wrong([
    ['Ele sabe nadar.', 'He can swim.', 'He know how to swim.'],
    ['Ela não conseguiu abrir a porta.', "She couldn't open the door.", "She weren't able to open the door."],
    ['Eu queria ligar, mas era tarde.', 'I wanted to call, but it was late.', "I'd like to call, but it was late."],
  ]);
});

test('a verb after like, love, hate and start, with "to" or "-ing"', () => {
  right([
    ['Ela gosta de dançar.', 'She likes to dance.', 'She likes dancing.'],
    ['Começou a chover.', 'It started raining.', 'It started to rain.'],
  ]);
  wrong([
    ['Eu gostaria de dançar.', "I'd like to dance.", "I'd like dancing."],
    ['Ele parou de fumar.', 'He stopped smoking.', 'He stopped to smoke.'],
  ]);
});

test('the piece of a phrasal verb goes before or after its object', () => {
  right([
    ['Acenda a luz.', 'Turn on the light.', 'Turn the light on.'],
    ['Ele tirou os sapatos.', 'He took his shoes off.', 'He took off his shoes.'],
  ]);
  wrong([['Acenda-a.', 'Turn it on.', 'Turn on it.']]);
});

test('"não ... mais", "ainda não", "talvez", "às vezes"', () => {
  right([
    ['Ela não mora mais aqui.', "She doesn't live here anymore.", 'She no longer lives here.'],
    ['Ele não é mais meu chefe.', "He isn't my boss anymore.", "He's no longer my boss."],
    ['Ainda não comi.', "I haven't eaten yet.", "I still haven't eaten."],
    ['Talvez eu me atrase.', 'I might be late.', "Maybe I'll be late."],
    ['Às vezes eu cozinho.', 'Sometimes I cook.', 'I sometimes cook.'],
    ['Às vezes eu cozinho.', 'I sometimes cook.', 'I cook sometimes.'],
  ]);
  wrong([['Ela não mora mais aqui.', "She doesn't live here anymore.", 'She no longer live here.']]);
});

test('alone, by yourself and on your own, each with its person', () => {
  right([['Ela mora sozinha.', 'She lives alone.', 'She lives by herself.'], ['Eu fiz tudo sozinho.', 'I did everything by myself.', 'I did everything on my own.']]);
  right([['Uma amiga minha mora sozinha.', 'A friend of mine lives alone.', 'A friend of mine lives by herself.']]);
  wrong([['Ela mora sozinha.', 'She lives alone.', 'She lives by himself.'], ['Uma amiga minha mora sozinha.', 'A friend of mine lives alone.', 'A friend of mine lives by himself.'], ['O meu amigo mora sozinho.', 'My friend lives alone.', 'My friend lives by herself.']]);
});

test('a wrong sentence does not come in through a rule that is right elsewhere', () => wrong([
  ['Estou cansado e quero ir para casa.', "I'm tired and I want to go home.", "I'm tired and I'm want to go home."],
  ['Fui lá e gostei muito.', 'I went there and really liked it.', 'I went there and very liked it.'],
  ['Não tenho muitos amigos.', "I don't have many friends.", "I don't have much friends."],
  ['Não tenho muitos amigos.', "I don't have a lot of friends.", "I don't have much friends."],
  ['Gasto muito dinheiro com ingressos.', 'I spend a lot of money on tickets.', 'I spend many money on tickets.'],
  ['Tenho algumas notícias.', 'I have some news.', 'I have a few news.'],
  ['Você já ligou para ela?', 'Have you called her yet?', 'Have already you called her?'],
  ['A sopa é bem boa.', 'The soup is pretty good.', 'The soup is pretty well.'],
  ['A porta não pode ser encontrada.', "The door can't be found.", "The door isn't able to be found."],
  ['Queria saber se você pode me ajudar.', 'I was wondering if you can help me.', 'I was wondering if you know how to help me.'],
  ['Quantas vezes eu tenho que te dizer?', 'How many times do I have to tell you?', 'How many times do I must tell you?'],
  ['O rei não está mais zangado. Agora está cozinhando.', "The king is no longer angry. Now he's cooking.", "The king isn't angry. Now he's cooking anymore."],
  ['Ele olhou pela janela.', 'He looked out the window.', 'He looked the window out.'],
  ['Ela trabalhou no relatório.', 'She worked on the report.', 'She worked the report on.'],
  ['Me diga mais uma vez.', 'Tell me one more time.', 'Tell me another time.'],
  ['Eu gosto muito do seu irmão, em doses pequenas.', 'I really like your brother in small doses.', 'I like your brother in small doses a lot.'],
  ['Ele não tem muito a dizer.', "He doesn't have a lot to say.", 'He has no lot to say.'],
  ['Ninguém precisa ler isso.', 'Nobody has to read this.', 'Nobody must read this.'],
]));

test('the same rules from the other side', () => right([
  ['Pode chover.', 'It may rain.', 'It might rain.'],
  ['Pode chover.', 'It may rain.', 'It could rain.'],
  ['Começou a chover.', 'It began to rain.', 'It began raining.'],
  ['Desligue as luzes e tranque a porta.', 'Turn off the lights and lock the door.', 'Turn the lights off and lock the door.'],
  ['Ela colocou um chapéu.', 'She put on a hat.', 'She put a hat on.'],
  ['Tenho uns amigos em Chicago.', 'I have a few friends in Chicago.', 'I have some friends in Chicago.'],
  ['Ela tem muitos amigos.', 'She has many friends.', 'She has a lot of friends.'],
  ['Ela é muito engraçada.', "She's very funny.", "She's really funny."],
  ['Ela gosta muito de sopa.', 'She really likes soup.', 'She likes soup a lot.'],
]));

test('a long sentence is compared in no time', () => {
  const pt = 'Eu também não consigo mais encontrar a minha outra luva debaixo da mesa velha da cozinha perto da porta dos fundos da loja de aluguel.';
  const en = "I also can't find my other glove under the old kitchen table near the back door of the rental shop on the other side of the parking lot";
  const started = performance.now();
  assert.equal(checkAnswer(`${en} of the lodge anymore`, [`${en}.`], { from: pt }).verdict, 'wrong');
  assert.ok(performance.now() - started < 500, `${Math.round(performance.now() - started)} ms`);
});

test('what a rule leaves alone', () => {
  wrong([
    ['Qualquer um pode votar.', 'Anyone may vote.', 'Anyone might vote.'],
    ['Qualquer pessoa pode votar.', 'Any person may vote.', 'Any person might vote.'],
    ['A quem possa interessar.', 'To whom it may concern.', 'To whom it might concern.'],
    ['Talvez você se surpreenda.', 'You might be surprised.', "Maybe you're surprised."],
    ['Talvez ela não venha.', "Maybe she's not coming.", 'She might be not coming.'],
    ['Só sobraram alguns lugares.', 'There are only a few seats left.', 'There are only several seats left.'],
    ['Em poucas palavras, perdemos tudo.', 'In a few words, we lost everything.', 'In several words, we lost everything.'],
    ['Ela ganha muito dinheiro, mas não faz nada.', "She makes a lot of money, but she doesn't do anything.", "She makes much money, but she doesn't do anything."],
    ['Não havia muita gente, mas havia muito barulho.', "There weren't many people, but there was a lot of noise.", "There weren't many people, but there was much noise."],
    ['Você não pode estacionar aqui, mas pode estacionar atrás do chalé.', "You can't park here, but you can park behind the lodge.", "You can't park here, but park behind the lodge."],
    ['Não temos pão, mas temos ovos.', 'We have no bread, but we have eggs.', 'We have no bread, but eggs.'],
    ['Tenho meus próprios problemas e já te emprestei dois.', "I have my own problems, and I've lent you two.", 'I have my own problems and lent you two.'],
    ['Coloquei os óculos para ler.', 'I put on my glasses to read.', 'I put my glasses to read on.'],
    ['O avião decolou com uma hora de atraso.', 'The plane took off an hour late.', 'The plane took an hour late off.'],
    ['É bem possível.', "It's very possible.", "It's really possible."],
    ['"Estou cansado." "Eu também."', '"I\'m tired." "Me too."', '"I\'m also tired." "Me."'],
  ]);
  right([
    ['Você pode estar certo.', 'You may be right.', 'You might be right.'],
    ['Talvez ela esteja doente.', 'She might be sick.', "Maybe she's sick."],
    ['Talvez ela não venha.', "Maybe she's not coming.", 'She might not be coming.'],
    ['Tinha muita gente na fila.', 'There were a lot of people in line.', 'There were many people in line.'],
    ['Tyler não fala muito antes das dez.', "Tyler doesn't talk much before ten.", "Tyler doesn't talk a lot before ten."],
    ['Tenho um carro e tenho uma dívida.', 'I have a car and I have a debt.', 'I have a car and a debt.'],
    ['Ela saiu do banho.', 'She got out of the shower.', 'She got out of the shower.'],
  ]);
});

test('a rule for both sentences looks at what is around', () => {
  wrong([
    ['Já recebi conselhos demais.', "I've already gotten too much advice.", 'I already gotten too much advice.'],
    ['Eu já perdoei ele.', "I've already forgiven him.", 'I already forgiven him.'],
    ['Ela comeu uma pizza inteira sozinha.', 'She ate a whole pizza by herself.', 'She ate a entire pizza by herself.'],
    ['Ela comeu uma pizza inteira sozinha.', 'She ate a whole pizza by herself.', 'She ate an whole pizza by herself.'],
    ['O que a sua filha gostaria de beber?', 'What would your daughter like to drink?', 'What would your daughter like drinking?'],
    ['Com um pouco de disciplina, pequenas economias viram liberdade.', 'With a little discipline, small savings become freedom.', 'With a small discipline, small savings become freedom.'],
    ['Meu italiano não está bem.', "My Italian isn't good.", "My Italian isn't well."],
    ['A cama era curta. Além disso, estava ocupada.', 'The bed was short. Moreover, it was occupied.', 'The bed was short. Moreover, that was occupied.'],
    ['Ele é um pouco mais alto que uma geladeira.', "He's slightly taller than a refrigerator.", "He's kind of taller than a refrigerator."],
    ['Ele estava perdido no seu primeiro dia.', 'He was lost on his own first day.', 'He was lost alone first day.'],
    ['Ele usava um sorriso meio gasto.', 'He wore a slightly worn-out smile.', 'He wore a a little worn-out smile.'],
  ]);
  right([
    ['Já recebi conselhos demais.', "I've already gotten too much advice.", 'I already got too much advice.'],
    ['Eu já perdoei ele.', "I've already forgiven him.", 'I already forgave him.'],
    ['Ela comeu uma pizza inteira sozinha.', 'She ate a whole pizza by herself.', 'She ate an entire pizza by herself.'],
    ['O cavalo está bem.', 'The horse is fine.', 'The horse is okay.'],
    ['Você está bem?', 'Are you okay?', 'Are you all right?'],
    ['Estou bem, obrigado.', "I'm fine, thanks.", "I'm good, thanks."],
    ['Está tudo bem agora.', "Everything's fine now.", "Everything's good now."],
    ['Como é morar lá?', "What's it like to live there?", "What's it like living there?"],
    ['Ele é um pouco mais alto que uma geladeira.', "He's slightly taller than a refrigerator.", "He's a little taller than a refrigerator."],
    ['Ele usava um sorriso meio gasto.', 'He wore a slightly worn-out smile.', 'He wore a somewhat worn-out smile.'],
    ['Ela pediu demissão no dia em que disse isso.', 'She quit the day she said that.', 'She quit the day she said it.'],
    ['Ela mora sozinha em Paris.', 'She lives alone in Paris.', 'She lives on her own in Paris.'],
  ]);
});
