import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from '../app/js/core/check.js';

/** What the learner writes for a sentence in Portuguese whose expected English is another one. */
const verdict = ([pt, target, answer]) => checkAnswer(answer, [target], { from: pt }).verdict;
/** Every answer that goes the other way, at once: a table tells more than its first line. A row has the Portuguese, the expected English and one answer or more. */
const all = (want, rows) => assert.deepEqual(rows.flatMap(([pt, target, ...answers]) => answers.map(answer => [verdict([pt, target, answer]), `${answer}  (${target})`]))
  .filter(([got]) => got !== want).map(([got, row]) => `${got}: ${row}`), []);
const right = rows => all('right', rows), wrong = rows => all('wrong', rows);

test('things and places that English calls by more than one name', () => {
  right([
    ['A loja fecha às seis.', 'The store closes at six.', 'The shop closes at six.'],
    ['A loja fecha às seis.', 'The shop closes at six.', 'The store closes at six.'],
    ['O mar está calmo.', 'The sea is calm.', 'The ocean is calm.'],
    ['Esta pista é azul.', 'This run is blue.', 'This trail is blue.'],
    ['A minha bolsa sumiu.', 'My purse is gone.', 'My bag is gone.'],
    ['Eu quebrei a cafeteira.', 'I broke the coffee maker.', 'I broke the coffee machine.'],
    ['Ele vendeu as ações.', 'He sold the shares.', 'He sold the stocks.'],
    ['Eu moro nos Estados Unidos.', 'I live in the United States.', 'I live in the U.S.'],
    ['Eu moro nos Estados Unidos.', 'I live in the United States.', 'I live in the US.'],
    ['A gasolina está cara.', 'Gas is expensive.', 'Petrol is expensive.'],
    ['Tem um peixe na banheira.', "There's a fish in the bathtub.", "There's a fish in the tub."],
    ['Enterramos o tesouro no quintal.', 'We buried the treasure in the yard.', 'We buried the treasure in the backyard.'],
    ['Ela tinha um relógio antigo.', 'She had an old clock.', 'She had an old watch.'],
    ['Achei uma vaga.', 'I found a parking space.', 'I found a parking spot.'],
    ['O sapo pediu um advogado.', 'The frog asked for a lawyer.', 'The toad asked for a lawyer.'],
    ['Eles fecharam a fábrica.', 'They closed the factory.', 'They closed the plant.'],
    ['Foi um enterro alegre.', 'It was a happy funeral.', 'It was a happy burial.'],
    ['Meus colegas riram.', 'My coworkers laughed.', 'My colleagues laughed.'],
    ['Um especialista falou.', 'An expert talked.', 'A specialist talked.'],
    ['Tivemos uma discussão.', 'We had an argument.', 'We had a discussion.'],
    ['Fui à faculdade.', 'I went to college.', 'I went to university.'],
    ['Vamos ao cinema.', "Let's go to the movies.", "Let's go to the movie theater."],
    ['Quero um café, por favor.', "I'd like a coffee, please.", "I'd like a cup of coffee, please."],
    ['Eles moram na praia.', 'They live at the beach.', 'They live on the beach.'],
    ['Ele disse que a Terra é redonda.', 'He said the Earth is round.', 'He said Earth is round.'],
    ['Os bancos têm que guardar registros.', 'Banks have to keep records.', 'The banks have to keep records.'],
  ]);
  wrong([
    ['Ela corre rápido na pista.', 'She runs fast on the trail.', 'She trails fast on the trail.'],
    ['Ele comprou duas ações.', 'He bought two shares.', 'He bought two actions.'],
    ['A minha família é parte da empresa.', 'My family is part of the company.', 'My family is some of the company.'],
    ['Quero um café, por favor.', "I'd like a coffee, please.", "I'd like a cup of a coffee, please."],
    ['Ela nos deu um conselho.', 'She gave us some advice.', 'She gave us some council.'],
  ]);
});

test('verbs with a twin', () => {
  right([
    ['Eu preciso treinar.', 'I need to practice.', 'I need to train.'],
    ['Ele se machucou.', 'He hurt himself.', 'He injured himself.'],
    ['Eles reformaram a casa.', 'They renovated the house.', 'They remodeled the house.'],
    ['Eu não percebi.', "I didn't notice.", "I didn't realize."],
    ['Não aguento esse barulho.', "I can't stand this noise.", "I can't put up with this noise."],
    ['Ninguém aguentou.', 'Nobody could stand it.', 'Nobody could handle it.'],
    ['Apague a luz.', 'Turn off the light.', 'Switch off the light.'],
    ['Apague a luz.', 'Turn off the light.', 'Switch the light off.'],
    ['Começa às oito.', 'It starts at eight.', 'It begins at eight.'],
    ['Feche a janela.', 'Close the window.', 'Shut the window.'],
    ['O que aconteceu?', 'What happened?', 'What occurred?'],
    ['Ela ganha muito dinheiro.', 'She makes a lot of money.', 'She earns a lot of money.'],
    ['Quem lavou a louça?', 'Who washed the dishes?', 'Who did the dishes?'],
    ['O banco nos convenceu a esperar.', 'The bank persuaded us to wait.', 'The bank convinced us to wait.'],
    ['Ele conseguiu irritar todo mundo.', 'He managed to annoy everyone.', 'He managed to irritate everyone.'],
    ['Pare de gritar comigo!', 'Stop yelling at me!', 'Stop shouting at me!'],
    ['O tio apareceu.', 'The uncle turned up.', 'The uncle showed up.'],
    ['Ele inventou um tio.', 'He made up an uncle.', 'He invented an uncle.'],
    ['Devolvi a aliança.', 'I gave back the ring.', 'I returned the ring.'],
    ['Devolvi a aliança.', 'I gave the ring back.', 'I returned the ring.'],
    ['Ele recusou a coroa.', 'He turned down the crown.', 'He refused the crown.'],
    ['Aperte este botão.', 'Press this button.', 'Push this button.'],
    ['Eu chorei.', 'I cried.', 'I wept.'],
    ['Recebi a sua carta.', 'I got your letter.', 'I received your letter.'],
    ['Escolha um número.', 'Choose a number.', 'Pick a number.'],
    ['O mercado despencou.', 'The market plunged.', 'The market crashed.'],
    ['O preço disparou.', 'The price soared.', 'The price skyrocketed.'],
    ['Muitos bancos quebraram.', 'Many banks failed.', 'Many banks went bankrupt.'],
    ['Fico me perguntando quem ele é.', 'I keep wondering who he is.', 'I keep asking myself who he is.'],
    ['Nada impede uma avó.', 'Nothing prevents a grandmother.', 'Nothing stops a grandmother.'],
    ['Quem respondeu?', 'Who answered?', 'Who replied?'],
    ['Ele respondeu à carta.', 'He answered the letter.', 'He replied to the letter.'],
    ['Eles brigam com um pato.', 'They fight with a duck.', 'They fight a duck.'],
    ['Nos divertimos muito.', 'We had a great time.', 'We had a lot of fun.'],
    ['Divirta-se!', 'Have fun!', 'Enjoy yourself!'],
    ['Ela ficou nervosa.', 'She got nervous.', 'She became nervous.'],
  ]);
  wrong([
    ['Preciso treinar o meu inglês.', 'I need to practice my English.', 'I need to train my English.'],
    ['Responda à pergunta.', 'Answer the question.', 'Reply the question.'],
    ['Ele se recusou a levantar.', 'He refused to get up.', 'He turned down to get up.'],
    ['O preço disparou.', 'The price soared.', 'The price shot.'],
    ['Eles brigam muito.', 'They fight a lot.', 'They fight with a lot.'],
    ['Ela ficou em casa.', 'She stayed home.', 'She became home.'],
    ['Eu chorei.', 'I cried.', 'I weeped.'],
  ]);
});

test('prices go up and down, and people raise them', () => {
  right([
    ['Os preços caíram.', 'Prices fell.', 'Prices dropped.'],
    ['Os preços caíram.', 'Prices dropped.', 'Prices went down.'],
    ['Os juros vão subir.', 'Interest rates are going to rise.', 'Interest rates are going to go up.'],
    ['Os preços subiram.', 'Prices rose.', 'Prices increased.'],
    ['Os preços têm subido.', 'Prices have been rising.', 'Prices have been going up.'],
    ['A empresa aumentou os preços.', 'The company raised its prices.', 'The company increased its prices.'],
  ]);
  wrong([
    ['Os preços subiram.', 'Prices rose.', 'Prices raised.'],
    ['Os preços subiram.', 'Prices increased.', 'Prices raised.'],
    ['A empresa aumentou os preços.', 'The company raised its prices.', 'The company rose its prices.'],
    ['Os preços caíram.', 'Prices fell.', 'Prices felt.'],
    ['O preço caiu na caixa.', 'The price fell into the box.', 'The price fell into the drop.'],
  ]);
});

test('to come in, to leave', () => {
  right([
    ['Ele entrou na sala.', 'He entered the room.', 'He came into the room.'],
    ['Ele entrou na sala.', 'He walked into the room.', 'He went into the room.'],
    ['Entre!', 'Come in!', 'Get in!'],
    ['Ela foi embora.', 'She left.', 'She went away.'],
    ['Preciso ir embora.', 'I have to leave.', 'I have to go.'],
    ['É melhor a gente ir embora.', "We'd better leave.", "We'd better get going."],
  ]);
  wrong([
    ['Ele entrou na sala.', 'He entered the room.', 'He entered in the room.'],
    ['Ele entrou na sala.', 'He entered the room.', 'He came the room.'],
    ['Ela foi embora.', 'She left.', 'She went.'],
    ['Ela foi embora.', 'She left.', 'She has go away.'],
    ['Ele fica entre os dois rios.', "It's between the two rivers.", "It's in the two rivers."],
  ]);
});

test('time, manner and little words', () => {
  right([
    ['Me ligue quando chegar mais tarde.', 'Call me later.', 'Call me later.'],
    ['A gente se fala depois.', "We'll talk later.", "We'll talk afterward."],
    ['Fale mais devagar.', 'Speak more slowly.', 'Speak slower.'],
    ['Assim que eu chegar, eu te ligo.', "As soon as I get there, I'll call you.", "The minute I get there, I'll call you."],
    ['Eu te liguei sem querer.', 'I called you by mistake.', 'I called you by accident.'],
    ['Tem um banco aqui perto?', 'Is there a bank near here?', 'Is there a bank nearby?'],
    ['Um dia eu vou te contar.', "Someday I'll tell you.", "One day I'll tell you."],
    ['Um dia eu vou te contar.', "One day I'll tell you.", "Someday I'll tell you."],
    ['O crédito cresce rápido.', 'Credit grows fast.', 'Credit grows quickly.'],
    ['Estou ocupado agora.', "I'm busy now.", "I'm busy right now."],
    ['Ele se veste mal.', 'He dresses badly.', 'He dresses poorly.'],
    ['Em teoria, funciona.', 'In theory, it works.', 'Theoretically, it works.'],
    ['Fale baixo.', 'Speak quietly.', 'Speak softly.'],
    ['Não respire tão alto.', "Don't breathe so loud.", "Don't breathe so loudly."],
    ['Você está acordado?', 'Are you awake?', 'Are you up?'],
    ['Quase não há açúcar.', "There's hardly any sugar.", "There's hardly any sugar."],
    ['Não há quase nenhum açúcar.', "There's hardly any sugar.", "There's almost no sugar."],
    ['Eu vou, desde que você vá.', "I'll go as long as you go.", "I'll go provided you go."],
    ['É cedo demais para rir.', "It's too early to laugh.", "It's too soon to laugh."],
    ['Todos vieram, menos ela.', 'Everyone came except for her.', 'Everyone came except her.'],
    ['A caixa está cheia de luz.', 'The box is full of light.', 'The box is filled with light.'],
    ['Leia a última página.', 'Read the last page.', 'Read the final page.'],
    ['Isso é provavelmente verdade.', "That's probably true.", "That's likely true."],
    ['Eu fico em casa porque está frio.', "I'm staying home because it's cold.", "I'm staying home since it's cold."],
    ['Como estava chovendo, ficamos em casa.', 'Since it was raining, we stayed home.', 'As it was raining, we stayed home.'],
    ['Fora desta sala, ninguém sabe.', 'Outside this room, nobody knows.', 'Outside of this room, nobody knows.'],
  ]);
  wrong([
    ['Um dia eu vi um urso.', 'One day I saw a bear.', 'Someday I saw a bear.'],
    ['Uma vez por dia.', 'Once a day.', 'As soon as a day.'],
    ['Isso é tarde.', 'It was late last night.', 'It was late final night.'],
    ['Ele é um carro rápido.', "It's a fast car.", "It's a quickly car."],
    ['O volume está alto.', 'The volume is loud.', 'The volume is loudly.'],
    ['Ela é alta demais.', "She's too loud.", "She's too loudly."],
    ['Ele chegou há pouco.', 'He arrived just now.', 'He arrived just right now.'],
  ]);
});

test('small pieces that come and go', () => {
  right([
    ['Eu esquio no inverno.', 'I ski in the winter.', 'I ski in winter.'],
    ['Ela toca bateria.', 'She plays the drums.', 'She plays drums.'],
    ['Quero aprender a tocar violão.', 'I want to learn how to play the guitar.', 'I want to learn to play guitar.'],
    ['Estou pensando em viajar.', "I'm thinking of traveling.", "I'm thinking about traveling."],
    ['Eu te vejo no sábado.', "I'll see you on Saturday.", "I'll see you Saturday."],
    ['Mais da metade saiu.', 'Over half left.', 'More than half left.'],
    ['É melhor perder do que ganhar.', "It's better to lose than to win.", "It's better to lose than win."],
    ['O problema é que ninguém sabe.', 'The problem is that nobody knows.', 'The problem is nobody knows.'],
    ['Só sei que a porta estava aberta.', 'All I know is that the door was open.', 'All I know is the door was open.'],
    ['Qual você quer?', 'Which one do you want?', 'Which do you want?'],
    ['A Maya está em casa?', 'Is Maya at home?', 'Is Maya home?'],
    ['Ela vive reclamando.', 'She keeps on complaining.', 'She keeps complaining.'],
    ['Ele foi o primeiro a rir.', 'He was the first one to laugh.', 'He was the first to laugh.'],
    ['As pessoas que saíram cedo perderam tudo.', 'The people who left early missed everything.', 'People who left early missed everything.'],
    ['Ela me perguntou se eu estava bem.', 'She asked me whether I was okay.', 'She asked me if I was okay.'],
    ['Não sei se ele vem.', "I don't know if he's coming.", "I don't know whether he's coming."],
    ['Você se lembra do dia em que nos conhecemos?', 'Do you remember the day we met?', 'Do you remember the day that we met?'],
    ['No dia em que nos conhecemos, choveu.', 'The day we met, it rained.', 'On the day we met, it rained.'],
    ['Sente aqui.', 'Sit down here.', 'Sit here.'],
    ['Um homem se senta do meu lado.', 'A man sits next to me.', 'A man sits by my side.'],
    ['Eles vieram se despedir, e aí foram embora.', 'They came to say goodbye, and then they left.', 'They came to say goodbye, and then left.'],
    ['Os dois vieram.', 'Both of them came.', 'The two of them came.'],
    ['Nunca abra a caixa.', 'Never open the box.', "Don't ever open the box."],
    ['Parece que vai chover.', "It looks like it's going to rain.", "Looks like it's going to rain."],
    ['Ainda não vi tanta neve.', "I've never seen so much snow.", "I've never seen this much snow."],
    ['Algumas delas ainda têm dez dedos.', 'A few of them still have ten fingers.', 'Some of them still have ten fingers.'],
    ['Todos os ingressos foram vendidos.', 'All the tickets were sold.', 'All tickets were sold.'],
  ]);
  wrong([
    ['Ela toca bateria.', 'She plays the drums.', 'She plays a drums.'],
    ['Quero aprender a esquiar.', 'I want to learn how to ski.', 'I want to learn ski.'],
    ['Eu te vejo no sábado.', "I'll see you on Saturday.", "I'll see you in Saturday."],
    ['Eu te vejo no sábado que vem.', "I'll see you next Saturday.", "I'll see you on next Saturday."],
    ['Ele foi o único a rir.', 'He was the only one to laugh.', 'He was the only to laugh.'],
    ['Eu falei sobre se devemos ir.', 'I talked about whether we should go.', 'I talked about if we should go.'],
    ['Não me lembro se era azul ou não.', "I don't remember whether or not it was blue.", "I don't remember if or not it was blue."],
    ['No inverno de 1961, nevou.', 'In the winter of 1961, it snowed.', 'In winter of 1961, it snowed.'],
    ['Ela é tão alta que bate na porta.', "She's so tall that she hits the door.", "She's this tall that she hits the door."],
  ]);
});

test('a form that is now and then goes by the Portuguese', () => {
  right([
    ['Ele fechou a porta.', 'He shut the door.', 'He closed the door.'],
    ['Eu me machuquei.', 'I hurt myself.', 'I injured myself.'],
    ['Ele voltou.', 'He has come back.', 'He has returned.'],
    ['O homem fechou a porta?', 'Did the man shut the door?', 'Did the man close the door?'],
    ['Ele deve ter voltado.', 'He must have come back.', 'He must have returned.'],
    ['Ele vai voltar amanhã.', "He's going to come back tomorrow.", "He's going to return tomorrow."],
    ['Eu fecho a loja às seis.', 'I shut the store at six.', 'I close the store at six.'],
  ]);
  wrong([
    ['Ele fechou a porta.', 'He shut the door.', 'He close the door.'],
    ['Eu me machuquei.', 'I hurt myself.', 'I injure myself.'],
    ['Ele voltou.', 'He has come back.', 'He has return.'],
    ['O homem fechou a porta?', 'Did the man shut the door?', 'Did the man closed the door?'],
    ['Ele vai voltar amanhã.', "He's going to come back tomorrow.", "He's going to returned tomorrow."],
  ]);
});

test('one past of Portuguese, two of English', () => {
  right([
    ['Eu perdi as minhas chaves.', "I've lost my keys.", 'I lost my keys.'],
    ['Foi um dia longo.', "It's been a long day.", 'It was a long day.'],
    ['Todos os ingressos foram vendidos.', 'All the tickets have been sold.', 'All the tickets were sold.'],
    ['Você viu a minha mala?', 'Have you seen my suitcase?', 'Did you see my suitcase?'],
    ['O que você fez?', 'What have you done?', 'What did you do?'],
    ['Ela comprou um carro.', 'She has bought a car.', 'She bought a car.'],
    ['Quem roubou a minha sopa?', 'Who has stolen my soup?', 'Who stole my soup?'],
    ['Ela não ligou.', "She hasn't called.", "She didn't call."],
    ['A empresa fechou três lojas.', 'The company has closed three stores.', 'The company closed three stores.'],
    ['Eu morava em Lima.', 'I used to live in Lima.', 'I lived in Lima.'],
    ['Eu ia à escola a pé.', 'I used to walk to school.', 'I would walk to school.'],
    ['Você fumava?', 'Did you use to smoke?', 'Did you smoke?'],
    ['Ela trabalhava num banco.', 'She worked at a bank.', 'She used to work at a bank.'],
    ['Ele disse que ia ligar.', 'He said he would call.', 'He said he was going to call.'],
    ['Eles disseram que iam ajudar.', 'They said they were going to help.', 'They said they would help.'],
    ['Não tomei café da manhã.', "I haven't had breakfast.", "I didn't have breakfast."],
  ]);
  wrong([
    ['Eu moro aqui há dez anos.', "I've lived here for ten years.", 'I lived here for ten years.'],
    ['Ela nunca viu neve.', "She's never seen snow.", 'She never saw snow.'],
    ['Eu ainda não terminei.', "I haven't finished yet.", "I didn't finish yet."],
    ['Tem nevado muito ultimamente.', "It's been snowing a lot lately.", 'It was snowing a lot lately.'],
    ['Eu perdi as minhas chaves ontem.', 'I lost my keys yesterday.', "I've lost my keys yesterday."],
    ['Você viu a minha mala?', 'Have you seen my suitcase?', 'Did you saw my suitcase?'],
    ['Quem roubou a minha sopa?', 'Who has stolen my soup?', 'Who did steal my soup?'],
    ['Eu morava em Lima.', 'I used to live in Lima.', 'I would live in Lima.'],
    ['Ela trabalhava num banco quando me conheceu.', 'She worked at a bank when she met me.', 'She used to work at a bank when she met me.'],
    ['Eu tinha fome.', 'I was hungry.', 'I used to be hungry.'],
    ['Ele disse que ia ligar.', 'He said he would call.', 'He said he will call.'],
  ]);
});

test('sentences that English turns around', () => {
  right([
    ['Eu não tenho dinheiro.', "I don't have money.", 'I have no money.'],
    ['Ele não tem amigos.', 'He has no friends.', "He doesn't have friends."],
    ['Ele não tem amigos.', 'He has no friends.', "He doesn't have any friends."],
    ['Ela não tinha casaco.', "She didn't have a coat.", 'She had no coat.'],
    ['Quanto custa este chapéu?', 'How much is this hat?', 'How much does this hat cost?'],
    ['Quanto custam os ingressos?', 'How much do the tickets cost?', 'How much are the tickets?'],
    ['Eu não o vejo há dez anos.', "I haven't seen him for ten years.", "I haven't seen him in ten years."],
    ['Eu não como há dois dias.', "I haven't eaten in two days.", "I haven't eaten for two days."],
    ['Nós esperamos três horas.', 'We waited for three hours.', 'We waited three hours.'],
    ['É difícil dizer não.', "It's hard to say no.", 'Saying no is hard.'],
    ['É bom ver você.', "It's nice to see you.", "It's nice seeing you."],
    ['Escove os dentes antes de dormir.', 'Brush your teeth before you go to bed.', 'Brush your teeth before going to bed.'],
    ['Depois de comer, ela saiu.', 'After eating, she left.', 'After she ate, she left.'],
    ['Lave as mãos antes de comer.', 'Wash your hands before eating.', 'Wash your hands before you eat.'],
    ['Ela canta enquanto cozinha.', "She sings while she's cooking.", 'She sings while cooking.'],
    ['Eu caí enquanto esquiava.', 'I fell while I was skiing.', 'I fell while skiing.'],
    ['Com quem você falou?', 'Who did you talk to?', 'To whom did you talk?'],
    ['Que cor você prefere?', 'Which color do you prefer?', 'What color do you prefer?'],
    ['Ela vive reclamando.', "She's always complaining.", 'She keeps complaining.'],
    ['Tudo o que ela diz é verdade.', 'Everything she says is true.', 'All she says is true.'],
    ['Cadê as chaves?', 'Where are my keys?', 'Where are the keys?'],
    ['Ela disse que estava cansada.', 'She said she was tired.', 'She told me she was tired.'],
    ['A sopa está bem quente.', 'The soup is very hot.', 'The soup is pretty hot.'],
    ['O meu gato sumiu.', 'My cat is gone.', 'My cat disappeared.'],
    ['O meu gato sumiu.', 'My cat has disappeared.', 'My cat is gone.'],
    ['O urso pegou o sanduíche e foi embora.', 'The bear took the sandwich and it left.', 'The bear took the sandwich and left.'],
    ['Se eu fosse você, eu iria.', 'If I were you, I would go.', 'If I was you, I would go.'],
    ['Ela saiu sem casaco.', 'She left without a coat.', 'She left with no coat.'],
    ['Deve ser um engano.', 'It must be a mistake.', 'It has to be a mistake.'],
    ['Você deve ligar para ela.', 'You should call her.', 'You must call her.'],
    ['Você se importa se eu abrir a janela?', 'Would you mind if I opened the window?', 'Do you mind if I open the window?'],
    ['Eu ficaria grato se você respondesse.', "I'd be grateful if you replied.", "I'd appreciate it if you replied."],
    ['O final do filme é triste.', 'The ending of the movie is sad.', 'The end of the movie is sad.'],
  ]);
  wrong([
    ['Eu não tenho que ir.', "I don't have to go.", 'I have no to go.'],
    ['Eu não tenho o seu número.', "I don't have your number.", 'I have no your number.'],
    ['Quanto custa este chapéu?', 'How much is this hat?', 'How much costs this hat?'],
    ['Quanto custa este chapéu?', 'How much is this hat?', 'How much does this hat is?'],
    ['Eu moro aqui há dez anos.', "I've lived here for ten years.", "I've lived here in ten years."],
    ['Eu não o vejo há dez anos.', "I haven't seen him for ten years.", "I haven't seen him ten years."],
    ['Escove os dentes antes de dormir.', 'Brush your teeth before you go to bed.', 'Brush your teeth before to go to bed.'],
    ['Depois de comer, ela saiu.', 'After eating, she left.', 'After she eat, she left.'],
    ['Que horas são?', 'What time is it?', 'Which time is it?'],
    ['Com quem você falou?', 'Who did you talk to?', 'Who did you talk?'],
    ['Ele quebrou o braço.', 'He broke his arm.', 'He broke the arm.'],
    ['Eu perdi a minha chave.', 'I lost my key.', 'I lost the key.'],
    ['Ela disse que estava cansada.', 'She said she was tired.', 'She said me she was tired.'],
    ['Ela disse que estava cansada.', 'She said she was tired.', 'She told she was tired.'],
    ['A sopa não está quente.', "The soup isn't very hot.", "The soup isn't pretty hot."],
    ['Ela saiu sem dizer nada.', 'She left without saying anything.', 'She left with no saying anything.'],
    ['Você se importa se eu abrir a janela?', 'Do you mind if I open the window?', 'Do you mind if I opening the window?'],
  ]);
});

test('what people say and do not write in full', () => {
  const said = ([pt, target, answer]) => { const { verdict: v, typos = [] } = checkAnswer(answer, [target], { from: pt }); return [v, typos.some(t => t.spoken)]; };
  assert.deepEqual(said(['É melhor você ir.', "You'd better go.", 'You better go.']), ['typo', true]);
  assert.deepEqual(said(['Quer uma sopa?', 'Do you want some soup?', 'Want some soup?']), ['typo', true]);
  assert.deepEqual(said(['Você quer dançar?', 'Do you want to dance?', 'Want to dance?']), ['typo', true]);
  assert.equal(verdict(['O que você quer?', 'What do you want?', 'What you want?']), 'wrong');
});

test('a rule stops where the sentence would change', () => {
  wrong([
    ['Alguém comeu a minha metade da pizza.', 'Somebody ate my half of the pizza.', 'Somebody ate my half the pizza.'],
    ['Eram algumas das piores na segunda-feira.', 'They were some of the worst on Monday.', 'They were some of the worst Monday.'],
    ['Eu a conheço muito bem.', 'I know her very well.', 'I know her pretty well.'],
    ['Saia do carro e entre de novo.', 'Get out of the car and get in again.', 'Get out of the car and come in again.'],
    ['Você deve ser o famoso tio.', 'You must be the famous uncle.', 'You should be the famous uncle.'],
    ['Você deve estar cansada.', 'You must be tired.', 'You should be tired.'],
    ['Agora investimos a longo prazo.', 'We now invest for the long term.', 'We now invest in the long run.'],
    ['Não tenho a menor ideia.', "I don't have a clue.", "I don't have clue."],
    ['Este quarto não tem janela.', "This room doesn't have a window.", "This room doesn't have window."],
    ['Pessoas sem senso de humor.', 'People without a sense of humor.', 'People without sense of humor.'],
    ['Os preços sobem depressa.', 'Prices rise fast.', 'The prices rise fast.'],
    ['Era como se a sala lhe devesse dinheiro.', 'It was as if the room owed her money.', 'It was as if the room owed the money.'],
    ['Ele comeu o próprio chapéu.', 'He ate his own hat.', 'He ate the own hat.'],
    ['Ele comeu o próprio chapéu.', 'He ate his hat.', 'He ate the hat.'],
    ['Dizem que ele comeu nove ovos.', "He's said to have eaten nine eggs.", 'He said to have eaten nine eggs.'],
    ['Dizem que ele comeu nove ovos.', "It's said that he ate nine eggs.", 'It said that he ate nine eggs.'],
    ['Ela se foi.', "She's gone.", 'She went.'],
    ['Ninguém poderia ter previsto isso, mas ela previu.', 'Nobody could have predicted it, but she did.', 'Nobody could predicted it, but she did.'],
    ['Foi assim que começou.', "That's how it started.", "That's how it begun."],
    ['A verdade é que ele falou grego.', 'The truth is he spoke Greek.', 'The truth is he spoken Greek.'],
    ['Fale mais alto.', 'Speak more loudly.', 'Speak more loud.'],
    ['Ele disse isso de casaco.', 'He said it with his coat on.', 'He said it with the coat on.'],
    ['Parece que ele está atrasado.', 'It seems that he is late.', 'It looks that he is late.'],
    ['Eles parecem saber.', 'They seem to know.', 'They look to know.'],
    ['Parece que você está cansado.', 'It looks like you are tired.', 'It looks you are tired.'],
    ['Ele parece um médico.', 'He looks like a doctor.', 'He seems a like doctor.'],
  ]);
  right([
    ['Metade da pizza sumiu.', 'Half of the pizza is gone.', 'Half the pizza is gone.'],
    ['A sopa está bem quente.', 'The soup is very hot.', 'The soup is quite hot.'],
    ['A luva deve ser devolvida.', 'The glove must be returned.', 'The glove should be returned.'],
    ['A resposta deve estar na última página.', 'The answer should be on the last page.', 'The answer must be on the last page.'],
    ['Não tenho amigos aqui.', 'I have no friends here.', "I don't have friends here."],
    ['Não temos tempo.', 'We have no time.', "We don't have time."],
    ['Ela saiu sem dinheiro.', 'She left with no money.', 'She left without money.'],
    ['Os mercados costumam se recuperar.', 'Markets usually recover.', 'The markets usually recover.'],
    ['Ela teve o coração partido.', 'She had her heart broken.', 'She had her heart broken.'],
    ['Quem já falou com ele?', 'Who has spoken to him?', 'Who has talked to him?'],
    ['Você já falou com ele?', 'Have you talked to him yet?', 'Have you spoken to him yet?'],
    ['A longo prazo, vale a pena.', "In the long term, it's worth it.", "In the long run, it's worth it."],
  ]);
});

test('"já" goes before the verb and at the end', () => {
  right([
    ['Já tomei quatro cafés.', "I've already had four coffees.", "I've had four coffees already."],
    ['Já esgotamos as luvas.', "We've sold out of gloves already.", "We've already sold out of gloves."],
    ['Já são nove horas.', "It's already nine o'clock.", "It's nine o'clock already."],
    ['Ela já saiu?', 'Has she already left?', 'Has she left already?'],
    ['Você já esteve no Canadá?', 'Have you ever been to Canada?', 'Have you been to Canada before?'],
    ['Vocês já se conhecem?', 'Have you met before?', 'Have you ever met?'],
    ['Eu já vi esse filme.', "I've seen this movie before.", "I've already seen this movie."],
    ['Eu já vi esse filme.', "I've seen this movie before.", "I've seen this movie already."],
    ['Já estive em Chicago três vezes.', "I've been to Chicago three times.", "I've been to Chicago three times before."],
    ['Já fiz isso uma vez.', "I've done this once.", "I've done this once before."],
    ['Já vendemos todas as luvas.', "We've already sold all the gloves.", "We've sold all the gloves."],
    ['Ela já saiu.', "She's already left.", "She's left."],
    ['Quando eu cheguei, ela já tinha saído.', 'When I got there, she had already left.', 'When I got there, she had left.'],
  ]);
  wrong([
    ['Já vendemos todas as luvas.', "We've already sold all the gloves.", 'We sold all the gloves.'],
    ['São sete da manhã, e a loja já está cheia.', "It's seven in the morning, and the shop is already full.", "It's seven in the morning, and the shop is full."],
    ['A loja já está cheia.', 'The shop is already full.', 'The shop is full.'],
    ['Você já sabe a resposta.', 'You already know the answer.', 'You know the answer.'],
    ['Eu não estava com fome porque já tinha almoçado.', "I wasn't hungry because I already had lunch.", "I wasn't hungry because I had lunch."],
    ['Eu não estava com fome porque já tinha almoçado.', "I wasn't hungry because I already had lunch.", "I wasn't hungry because I had already lunch."],
    ['Já tive que trocar de número duas vezes.', "I've had to switch numbers twice.", 'I had to switch numbers twice.'],
    ['Eu já terminei.', "I've already finished.", "I've finished before."],
    ['Eu já terminei.', "I've already finished.", "I've finished yet."],
    ['Você já comeu?', 'Have you eaten yet?', 'Have you eaten before?'],
    ['Já tomei quatro cafés.', "I've already had four coffees.", "I've had already four coffees."],
    ['Já faz dois anos que ela saiu.', "It's been two years since she left.", "It's been two years before she left."],
  ]);
});

test('how long from now', () => {
  right([
    ['Daqui a um ano, eu vou ter economizado o bastante.', "In a year, I'll have saved enough.", "A year from now, I'll have saved enough."],
    ['Daqui a um ano, eu vou ter economizado o bastante.', "In a year, I'll have saved enough.", "In a year's time, I'll have saved enough."],
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "I'll be back ten minutes from now."],
    ['Onde você vai estar daqui a dez anos?', 'Where will you be ten years from now?', 'Where will you be in ten years?'],
    ['Onde você vai estar daqui a dez anos?', 'Where will you be in ten years?', "Where will you be in ten years' time?"],
  ]);
  wrong([
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "I'll be back from here to ten minutes."],
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "I'll be back after ten minutes from now."],
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "I'll be back in ten minutes ago."],
    ['Daqui a pouco eu volto.', "I'll be back soon.", "I'll be back in soon."],
  ]);
});

test('"aí" and "assim"', () => {
  right([
    ['Aí o lustre caiu.', 'Then the chandelier fell.', 'And then the chandelier fell.'],
    ['Aí o lustre caiu.', 'And then the chandelier fell.', 'So the chandelier fell.'],
    ['Aí ele pediu a conta.', 'So he asked for the check.', 'Then he asked for the check.'],
    ['Não fale assim comigo.', "Don't talk to me like that.", "Don't talk to me like this."],
    ['Não fale assim comigo.', "Don't talk to me like that.", "Don't talk to me that way."],
    ['Assim é mais fácil.', "It's easier this way.", "It's easier like this."],
    ['Assim é mais fácil.', "It's easier this way.", 'This way is easier.'],
  ]);
  wrong([
    ['Aí o lustre caiu.', 'Then the chandelier fell.', 'There the chandelier fell.'],
    ['Não fale assim comigo.', "Don't talk to me like that.", "Don't talk to me so."],
    ['Não fale assim comigo.', "Don't talk to me like that.", "Don't talk to me that."],
    ['Assim que ela chegar, eu saio.', "As soon as she gets here, I'll leave.", "Like this she gets here, I'll leave."],
  ]);
});

test('one subject for two verbs', () => {
  right([
    ['As pessoas compram menos, mas reclamam mais.', 'People buy less, but they complain more.', 'People buy less, but complain more.'],
    ['Os clientes compram menos e reclamam mais.', 'Customers buy less and they complain more.', 'Customers buy less and complain more.'],
    ['Eu costumo levantar às seis, mas nunca me sinto pronto.', 'I usually get up at six, but I never feel ready.', 'I usually get up at six, but never feel ready.'],
    ['O meu irmão ligou, mas não deixou recado.', "My brother called, but he didn't leave a message.", "My brother called, but didn't leave a message."],
  ]);
  wrong([
    ['Choveu, e nós ficamos em casa.', 'It rained, and we stayed home.', 'It rained, and stayed home.'],
    ['As pessoas compram menos, mas eles reclamam mais.', 'People buy less, but they complain more.', 'People buy less, but complains more.'],
    ['A minha irmã ligou, mas eu não atendi.', "My sister called, but I didn't answer.", "My sister called, but didn't answer."],
  ]);
});

test('"foi roubado": was stolen, got stolen', () => {
  right([
    ['A minha bicicleta foi roubada.', 'My bike was stolen.', 'My bike got stolen.'],
    ['A minha bicicleta foi roubada.', 'My bike has been stolen.', 'My bike got stolen.'],
    ['Três janelas foram quebradas.', 'Three windows got broken.', 'Three windows were broken.'],
    ['Ele foi demitido ontem.', 'He was fired yesterday.', 'He got fired yesterday.'],
    ['Ninguém foi preso.', 'Nobody was arrested.', 'Nobody got arrested.'],
    ['Eu fui convidado para o casamento.', 'I was invited to the wedding.', 'I got invited to the wedding.'],
  ]);
  wrong([
    ['A minha bicicleta foi roubada.', 'My bike was stolen.', 'My bike got stole.'],
    ['A minha bicicleta foi roubada.', 'My bike was stolen.', 'My bike was got stolen.'],
    ['A casa foi construída em 1920.', 'The house was built in 1920.', 'The house got built in 1920.'],
    ['Três janelas foram quebradas.', 'Three windows got broken.', 'Three windows was broken.'],
  ]);
});

test('the whole week', () => {
  right([
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained the whole week.'],
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained all week long.'],
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained the entire week.'],
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained for the whole week.'],
    ['Eu trabalhei o dia todo.', 'I worked the whole day.', 'I worked all day long.'],
    ['Você passou a noite inteira acordado?', 'Were you up all night?', 'Were you up the whole night?'],
  ]);
  wrong([
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained all the week.'],
    ['Choveu a semana inteira.', 'It rained all week.', 'It rained the all week.'],
    ['Choveu toda semana.', 'It rained every week.', 'It rained all week.'],
  ]);
});

test('"talvez" with a negative', () => {
  right([
    ['Talvez ela não venha.', 'She might not come.', "Maybe she won't come."],
    ['Talvez ela não venha.', "Maybe she won't come.", 'She may not come.'],
    ['Talvez ele não saiba.', 'He might not know.', "Maybe he doesn't know."],
    ['Talvez ele não tenha dinheiro.', "Maybe he doesn't have any money.", 'He might not have any money.'],
    ['Talvez a loja não abra amanhã.', 'The store might not open tomorrow.', "Maybe the store won't open tomorrow."],
  ]);
  wrong([
    ['Talvez ela não venha.', 'She might not come.', "Maybe she don't come."],
    ['Talvez ela não venha.', 'She might not come.', "She mightn't to come."],
    ['Talvez ela não tenha vindo.', 'She might not have come.', "Maybe she won't have come."],
  ]);
});

test('"não deve", "o que eu devo": supposed to', () => {
  right([
    ['Você não deveria estar aqui.', "You shouldn't be here.", "You're not supposed to be here."],
    ['Você não deve tocar nisso.', "You're not supposed to touch that.", "You shouldn't touch that."],
    ['O que eu devo fazer?', 'What should I do?', 'What am I supposed to do?'],
    ['Devo esperar aqui?', 'Should I wait here?', 'Am I supposed to wait here?'],
  ]);
  wrong([
    ['Você deveria comer mais.', 'You should eat more.', "You're supposed to eat more."],
    ['Você não deveria ter vindo.', "You shouldn't have come.", "You're not supposed to have come."],
    ['O que eu devo fazer?', 'What should I do?', 'What I am supposed to do?'],
    ['O que eu devo fazer?', 'What should I do?', 'What am I suppose to do?'],
  ]);
});

test('"tem alguém": there is somebody, somebody is', () => {
  right([
    ['Tem alguém na porta.', "There's somebody at the door.", "Somebody's at the door."],
    ['Tem alguém na porta.', 'Someone is at the door.', "There's someone at the door."],
    ['Não tem ninguém em casa.', "Nobody's home.", "There's nobody home."],
    ['Tem alguém em casa?', 'Is anybody home?', 'Is there anybody home?'],
    ['Tem alguém aí?', 'Is there anybody there?', 'Is anybody there?'],
    ['Tem alguém te esperando.', "There's somebody waiting for you.", 'Somebody is waiting for you.'],
  ]);
  wrong([
    ['Tem alguém na porta.', "There's somebody at the door.", 'Have somebody at the door.'],
    ['Tem alguém na porta.', "There's somebody at the door.", 'Is somebody at the door.'],
    ['Tem alguém que fala grego.', "There's somebody who speaks Greek.", 'Somebody is who speaks Greek.'],
  ]);
});

test('neither do I, I do not either; so do I, I do too', () => {
  right([
    ['Eu não esquio, e ela também não.', "I don't ski, and neither does she.", "I don't ski, and she doesn't either."],
    ['Eu não esquio, e ela também não.', "I don't ski, and she doesn't either.", "I don't ski, and neither does she."],
    ['Eu não esquio, e ela também não.', "I don't ski, and she doesn't either.", "I don't ski, nor does she."],
    ['Ele esquia, e eu também.', 'He skis, and so do I.', 'He skis, and I do too.'],
    ['Ele esquia, e eu também.', 'He skis, and I do too.', 'He skis, and so do I.'],
    ['Ela está cansada, e o irmão dela também.', 'She is tired, and so is her brother.', 'She is tired, and her brother is too.'],
  ]);
  wrong([
    ['Eu não esquio, e ela também não.', "I don't ski, and neither does she.", "I don't ski, and she doesn't too."],
    ['Eu não esquio, e ela também não.', "I don't ski, and neither does she.", "I don't ski, and neither doesn't she."],
    ['Eu não esquio, e ela também não.', "I don't ski, and neither does she.", "I don't ski, and neither she does."],
    ['Ele esquia, e eu também.', 'He skis, and so do I.', 'He skis, and so I do.'],
  ]);
});

test('spoken English drops the subject that opens the sentence', () => {
  const said = ([pt, target, answer]) => { const { verdict: v, typos = [] } = checkAnswer(answer, [target], { from: pt }); return [v, typos.some(t => t.spoken)]; };
  for (const row of [
    ['Não consigo achar a outra luva.', "I can't find the other glove.", "Can't find the other glove."],
    ['Não consegui dormir ontem à noite.', "I couldn't sleep last night.", "Couldn't sleep last night."],
    ['Levei uma semana para ler.', 'It took me a week to read it.', 'Took me a week to read it.'],
    ['Não te vejo há anos.', "I haven't seen you in years.", "Haven't seen you in years."],
    ['Não deve levar mais de dez minutos.', "It shouldn't take more than ten minutes.", "Shouldn't take more than ten minutes."],
    ['Não pode ser verdade.', "It can't be true.", "Can't be true."],
    ['Espero que ela goste do presente.', 'I hope she likes the gift.', 'Hope she likes the gift.'],
  ]) assert.deepEqual(said(row), ['typo', true], row[2]);
  assert.equal(verdict(['Ela gosta de neve.', 'She likes snow.', 'Likes snow.']), 'wrong');
  assert.equal(verdict(['Está chovendo.', "It's raining.", 'Is raining.']), 'wrong');
  assert.equal(verdict(['É importante.', "It's important.", 'Is important.']), 'wrong');
  assert.equal(verdict(['Ela não consegue achar a luva.', "She can't find the glove.", "Can't find the glove."]), 'wrong');
});

test('more words that go in pairs', () => {
  right([
    ['O assassino usava um gorro.', 'The murderer wore a hat.', 'The killer wore a beanie.'],
    ['Não tenho um centavo.', "I don't have a cent.", "I don't have a penny."],
    ['Eles analisaram o contrato.', 'They analyzed the contract.', 'They reviewed the contract.'],
    ['Ela resolveu o problema.', 'She solved the problem.', 'She resolved the problem.'],
    ['Quebrei um copo.', 'I broke a glass.', 'I broke a cup.'],
    ['A minha avó esquia.', 'My grandmother skis.', 'My grandma skis.'],
    ['O meu avô esquia.', 'My grandfather skis.', 'My grandpa skis.'],
    ['Estou pensando em você.', "I'm thinking about you.", "I'm thinking of you."],
    ['Está frio lá fora.', "It's cold outside.", "It's cold outdoors."],
    ['O motor parou.', 'The engine stopped.', 'The motor stopped.'],
    ['Você pode me ajudar com isso?', 'Can you help me with this?', 'Can you help me out with this?'],
  ]);
  wrong([
    ['Você pode me ajudar com isso?', 'Can you help me with this?', 'Can you help out me with this?'],
    ['Pense nisso.', 'Think about it.', 'Think of it.'],
    ['Um copo de leite, por favor.', 'A glass of milk, please.', 'A milk glass, please.'],
  ]);
});

test('little words that English puts in more than one place', () => {
  right([
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "In ten minutes, I'll be back."],
    ['Daqui a dez anos, ninguém vai lembrar.', 'In ten years, nobody will remember.', 'Nobody will remember in ten years.'],
    ['Até sexta eu termino.', "By Friday, I'll be done.", "I'll be done by Friday."],
    ['Um dia você vai conseguir perdoá-lo.', "Someday you'll be able to forgive him.", "You'll be able to forgive him someday."],
    ['Eu só encontrei uma colher.', 'I only found one spoon.', 'I found only one spoon.'],
    ['No fim, o dragão só queria fogo.', 'In the end, the dragon wanted only fire.', 'In the end, the dragon only wanted fire.'],
    ['Todos nós já passamos por isso.', "We've all been through this.", 'We all have been through this.'],
    ['Eles são todos loucos.', "They're all crazy.", 'They all are crazy.'],
    ['Ele também fala grego.', 'He speaks Greek too.', 'He speaks Greek also.'],
    ['Eu ainda assim me atrasaria.', "I'd still be late.", 'I still would be late.'],
    ['Ele ainda não sabe.', "He doesn't know yet.", "He doesn't yet know."],
    ['Eu preciso de mais duas semanas.', 'I need two more weeks.', 'I need two weeks more.'],
    ['Eu não estava com fome porque já tinha almoçado.', "I wasn't hungry because I'd already had lunch.", "I wasn't hungry because I'd had lunch already."],
    ['A esta altura, até o bolo já sabe.', 'At this point, even the cake already knows.', 'At this point, even the cake knows already.'],
    ['Ela fingiu que não me conhecia.', 'She pretended not to know me.', 'She pretended to not know me.'],
    ['Meu pai dizia que dinheiro não sabe nadar.', "My father said that money can't swim.", "My father said money can't swim."],
    ['Dizem que os gatos são orgulhosos.', 'They say cats are proud.', 'They say that cats are proud.'],
    ['Eu não tinha tempo.', "I didn't have time.", "I didn't have the time."],
  ]);
  wrong([
    ['Eu só encontrei uma colher.', 'I only found one spoon.', 'I found one only spoon.'],
    ['Continue, estou ouvindo. Só os meus olhos estão fechados.', "Go on, I'm listening. Only my eyes are closed.", "Go on, I'm listening. My only eyes are closed."],
    ['São só os sapatos dela.', "It's only her shoes.", "It's her only shoes."],
    ['A gente só se vê no Natal.', 'We only see each other at Christmas.', 'We see only each other at Christmas.'],
    ['Ele quer ser amado, não ser compreendido.', 'He wants to be loved, not to be understood.', 'He wants to be loved, to not be understood.'],
    ['Eu volto daqui a dez minutos.', "I'll be back in ten minutes.", "I'll be in ten minutes back."],
    ['Até sexta eu termino.', "By Friday, I'll be done.", "I'll be by Friday done."],
    ['Ele disse isso ontem.', 'He said that yesterday.', 'He said yesterday.'],
    ['Eu conheço aquele homem.', 'I know that man.', 'I know man.'],
    ['Eu ainda não consigo achar.', "I still can't find it.", "I can't still find it."],
    ['Você tem tempo?', 'Do you have time?', 'Do you have the time?'],
    ['Ela só trabalha aos domingos.', 'She only works on Sundays.', 'She works on only Sundays.'],
  ]);
  const said = checkAnswer('Depends on the weather.', ['It depends on the weather.'], { from: 'Depende do tempo.' });
  assert.deepEqual([said.verdict, said.typos[0]], ['typo', { got: 'Depends', want: 'It depends', spoken: true }]);
});

test('the piece of a verb goes before or after its object, wherever they stand', () => {
  right([
    ['Eles montaram um banco numa garagem.', 'They set up a bank in a garage.', 'They set a bank up in a garage.'],
    ['Apague a vela e experimente o escuro.', 'Put out the candle and try out the dark.', 'Put out the candle and try the dark out.'],
    ['Apague a vela e experimente o escuro.', 'Put out the candle and try out the dark.', 'Put the candle out and try the dark out.'],
    ['Apague a luz da cozinha.', 'Turn the light off in the kitchen.', 'Turn off the light in the kitchen.'],
    ['Tire o casaco no corredor.', 'Take off your coat in the hall.', 'Take your coat off in the hall.'],
    ['Eles deixaram as chaves num domingo.', 'They dropped off the keys on a Sunday.', 'They dropped the keys off on a Sunday.'],
    ['Ela devolveu o anel ontem.', 'She gave the ring back yesterday.', 'She gave back the ring yesterday.'],
  ]);
  wrong([
    ['Apague a luz da cozinha.', 'Turn off the light in the kitchen.', 'Turn the off light in the kitchen.'],
    ['Saí do ônibus na praça.', 'I got off the bus at the square.', 'I got the bus off at the square.'],
    ['Ela cuida das crianças à noite.', 'She looks after the kids at night.', 'She looks the kids after at night.'],
    ['Tirei um dia de folga em maio.', 'I took a day off in May.', 'I took off a day in May.'],
    ['Tire isso agora.', 'Take it off now.', 'Take off it now.'],
  ]);
});

test('"nós dois", "todos nós": both and all, before and after the first helper verb', () => {
  right([
    ['Nós dois somos professores.', 'We are both teachers.', 'We both are teachers.'],
    ['Conheci minha esposa na cadeia. Nós dois estávamos visitando.', 'I met my wife in jail. We were both visiting.', 'I met my wife in jail. We both were visiting.'],
    ['Os dois podem ir.', 'They both can go.', 'They can both go.'],
    ['Todos nós já vimos o filme.', "We've all seen the movie.", 'We all have seen the movie.'],
  ]);
  wrong([
    ['Nós dois temos carro.', 'We both have a car.', 'We have both a car.'],
    ['Todos nós temos medo.', 'We all have fears.', 'We have all fears.'],
    ['Todos eles tinham fome.', 'They all had the same problem.', 'They had all the same problem.'],
  ]);
});

test('ways to say the same that no other row goes through', () => {
  right([
    ['Talvez ele saiba.', 'He might know.', 'Maybe he knows.'],
    ['Talvez eles precisem de ajuda.', 'They might need help.', 'Maybe they need help.'],
    ['Você sabe nadar?', 'Can you swim?', 'Do you know how to swim?'],
    ['Ela sabe nadar?', 'Can she swim?', 'Does she know how to swim?'],
    ['Ela sabe nadar?', 'Does she know how to swim?', 'Can she swim?'],
    ['Ele tem que sair.', 'He must leave.', 'He has to leave.'],
    ['Eu tenho que sair.', 'I must leave.', 'I have to leave.'],
    ['Eu também não.', 'Me neither.', 'Neither do I.'],
    ['Eu também não.', 'Me neither.', "I don't either."],
    ['Eu também.', 'Me too.', 'So do I.'],
    ['Eu também.', 'Me too.', 'I do too.'],
    ['Ele não foi demitido.', "He didn't get fired.", "He wasn't fired."],
    ['Eles não foram demitidos.', "They didn't get fired.", "They weren't fired."],
    ['Ela foi demitida?', 'Did she get fired?', 'Was she fired?'],
    ['Eles foram demitidos?', 'Did they get fired?', 'Were they fired?'],
    ['Antes ele era tímido.', 'He used to be shy.', 'He was shy.'],
    ['Antes eles eram tímidos.', 'They used to be shy.', 'They were shy.'],
    ['Antes tinha um moinho aqui.', 'There used to be a mill here.', 'There was a mill here.'],
    ['Quanto custou?', 'How much did it cost?', 'How much was it?'],
    ['Quanto custou?', 'How much was it?', 'How much did it cost?'],
    ['Quanto custaram os ingressos?', 'How much did the tickets cost?', 'How much were the tickets?'],
    ['Quanto custam os ingressos?', 'How much are the tickets?', 'How much do the tickets cost?'],
    ['Ele não vai conseguir achar a chave.', "He won't find the key.", "He won't be able to find the key."],
    ['Com quem você conversou?', 'Who did you talk to?', 'With whom did you talk?'],
    ['Se ele estivesse aqui, eu saberia.', "If he were here, I'd know.", "If he was here, I'd know."],
    ['Ele está respondendo a carta.', "He's replying to the letter.", "He's answering the letter."],
    ['Ela responde todas as cartas.', 'She replies to every letter.', 'She answers every letter.'],
    ['Ele respondeu a carta.', 'He replied to the letter.', 'He answered the letter.'],
    ['Ele se divertiu.', 'He had fun.', 'He enjoyed himself.'],
    ['Ela se diverte lá.', 'She has fun there.', 'She enjoys herself there.'],
    ['Eles se divertiram.', 'They had fun.', 'They enjoyed themselves.'],
  ]);
  wrong([
    ['Talvez ele saiba.', 'He might know.', 'Maybe he know.'],
    ['Ela sabe nadar?', 'Can she swim?', 'Does she knows how to swim?'],
    ['Ele tem que sair.', 'He must leave.', 'He have to leave.'],
    ['Eu também não.', 'Me neither.', "I don't too."],
    ['Eu também não.', 'Me neither.', 'So do I.'],
    ['Eu também.', 'Me too.', 'Neither do I.'],
    ['Eles não foram demitidos.', "They didn't get fired.", "They wasn't fired."],
    ['Ela foi demitida?', 'Did she get fired?', 'Did she was fired?'],
    ['Antes eles eram tímidos.', 'They used to be shy.', 'They was shy.'],
    ['Quanto custaram os ingressos?', 'How much did the tickets cost?', 'How much was the tickets?'],
    ['Quanto custaram os ingressos?', 'How much did the tickets cost?', 'How much the tickets cost?'],
    ['Ele não vai conseguir achar a chave.', "He won't find the key.", "He won't can find the key."],
    ['Ela responde todas as cartas.', 'She replies to every letter.', 'She answer every letter.'],
    ['Ele está respondendo a carta.', "He's replying to the letter.", "He's answering to the letter."],
    ['Ele se divertiu.', 'He had fun.', 'He enjoyed.'],
    ['Eles se divertiram.', 'They had fun.', 'They enjoyed theirselves.'],
  ]);
});

test('"that" opens a clause: it goes before somebody or something that does something, and nowhere else', () => {
  wrong([
    ['Eu não contei para ninguém.', "I didn't tell anybody.", "I didn't tell that anybody."],
    ['Porque era tarde, eu corri.', 'Because it was late, I ran.', 'Because that it was late, I ran.'],
    ['Se alguém ligar, diga que eu saí.', 'If anybody calls, tell them I left.', 'If that anybody calls, tell them I left.'],
    ['Quando o guarda nos contou, era tarde.', 'When the guard told us, it was late.', 'When that the guard told us, it was late.'],
    ['Aonde quer que eu vá, chove.', 'Wherever I go, it rains.', 'Wherever that I go, it rains.'],
    ['Ele disse que a Terra é redonda.', 'He said that the Earth is round.', 'He said the that Earth is round.'],
    ['Eu sugiro que você experimente o peixe.', 'I suggest that you try the fish.', 'I suggest you try that the fish.'],
    ['É importante que ele saiba a verdade.', "It's important that he know the truth.", "It's important he know that the truth."],
    ['Ela contou para todo mundo que eu ronco.', 'She told everyone that I snore.', 'She told that everyone I snore.'],
    ['Quem te contou?', 'Who told you?', 'Who told that you?'],
    ['Lamento informar que o seu voo foi cancelado.', 'I regret to inform you that your flight was canceled.', 'I regret to inform that you your flight was canceled.'],
    ['Ele mandou o cachorro ficar.', 'He told the dog to stay.', 'He told that the dog to stay.'],
    ['Ele pediu a todos para ficarem.', 'He asked everybody to stay.', 'He asked that everybody to stay.'],
    ['Eu vendi o carro na semana passada.', 'I sold the car last week.', 'I sold that the car last week.'],
    ['Foi uma noite tão boa que ninguém quis ir embora.', 'It was such a good night that nobody wanted to leave.', 'It was such that a good night nobody wanted to leave.'],
    ['Só então eu vi a estátua respirando.', 'Only then did I see the statue breathing.', 'Only then did I see that the statue breathing.'],
    ['Não é que eu tenha medo.', "It's not that I'm afraid.", "It's not I'm afraid."],
    ['Parece que ele saiu.', 'It seems he left.', 'It looks he left.'],
    ['Parece que ele saiu.', 'It seems that he left.', 'It looks that he left.'],
    ['Você já saiu?', 'Have you left yet?', 'Have that you left yet?'],
    ['Você tem um minuto?', 'Do you have a minute?', 'Do which you have a minute?'],
    ['O que você estava fazendo quando eu liguei?', 'What were you doing when I called?', 'What were you doing when which I called?'],
    ['Não importa o que você diz.', "It doesn't matter what you say.", "It doesn't matter what which you say."],
    ['Não foi culpa minha. A porta já estava aberta.', "It wasn't my fault. The door was already open.", "It wasn't my fault. That the door was already open."],
    ['Não foi culpa minha. A porta já estava aberta.', "It wasn't my fault. The door was already open.", "It wasn't my fault which the door was already open."],
    ['Quando eu tinha dez anos, eu tinha medo de cachorro.', 'When I was ten, I was afraid of dogs.', 'When I was ten, that I was afraid of dogs.'],
    ['Não preciso de um casaco. Preciso de um vulcão.', "I don't need a jacket. I need a volcano.", "I don't need a jacket. That I need a volcano."],
    ['Ele é o tipo de homem que passa a calça jeans.', "He's the kind of man who irons his jeans.", "He's the kind of man whom irons his jeans."],
    ['A mulher que ligou é minha tia.', 'The woman who called is my aunt.', 'The woman whom called is my aunt.'],
    ['Os preços estavam subindo, as pessoas estavam perdendo o emprego.', 'Prices were rising, people were losing their jobs.', 'Prices were rising, that people were losing their jobs.'],
    ['Duas crianças estão chorando.', 'Two kids are crying.', 'Two that kids are crying.'],
    ['Acho que é uma má ideia.', "I think it's a bad idea.", "I think which it's a bad idea."],
    ['Os preços costumam cair, mas este ano estão subindo.', 'Prices usually fall, but this year they are rising.', 'Prices usually fall, but this year that they are rising.'],
    ['A empresa está perdendo dinheiro, então vai fechar dois escritórios.', 'The company is losing money, so they are closing two offices.', 'The company is losing money, so that they are closing two offices.'],
    ['Qual é o problema? As botas estão apertadas?', "What's the problem? Are the boots tight?", "What's that the problem? Are the boots tight?"],
    ['Ah, não. Esqueci a carteira.', "Oh no. I've left my wallet.", "Oh that no. I've left my wallet."],
    ['Tenho certeza de que ela vem.', "I'm sure she's coming.", "I'm sure which she's coming."],
    ['Aí o Tyler abriu a janela.', 'Then Tyler opened the window.', 'Then which Tyler opened the window.'],
  ]);
  right([
    ['Acho que as pessoas gostam.', 'I think people like it.', 'I think that people like it.'],
    ['Acho que o homem da loja é simpático.', 'I think the man in the shop is nice.', 'I think that the man in the shop is nice.'],
    ['Ela disse que todo mundo já foi embora.', 'She said everybody already left.', 'She said that everybody already left.'],
    ['Espero que as crianças cantem.', 'I hope the kids sing.', 'I hope that the kids sing.'],
    ['O livro que eu comprei é chato.', 'The book I bought is boring.', 'The book that I bought is boring.'],
    ['Estava tão frio que o rio congelou.', 'It was so cold the river froze.', 'It was so cold that the river froze.'],
    ['Fale devagar para que eu entenda.', 'Speak slowly so I can understand.', 'Speak slowly so that I can understand.'],
    ['Eu sei que a chave da porta sumiu.', 'I know the key to the door is gone.', 'I know that the key to the door is gone.'],
    ['Dizem que ninguém ganhou.', 'They say nobody won.', 'They say that nobody won.'],
    ['Que bom que você está aqui.', "I'm glad you're here.", "I'm glad that you're here."],
    ['Acho que isso é um erro.', 'I think this is a mistake.', 'I think that this is a mistake.'],
    ['Acho que os meninos provavelmente gostam.', 'I think the boys probably like it.', 'I think that the boys probably like it.'],
    ['Diga a ela que eu liguei.', 'Tell her I called.', 'Tell her that I called.'],
    ['Ela sabia que ele abriria.', "She knew he'd open it.", "She knew that he'd open it."],
    ['Não havia nada que nós pudéssemos fazer.', 'There was nothing we could do.', 'There was nothing that we could do.'],
    ['Parece que ele saiu.', 'It seems he left.', 'It seems that he left.'],
    ['Parece que ele saiu.', 'It seems that he left.', 'It looks like he left.'],
    ['Parece que vai chover.', "It looks like it's going to rain.", "It seems that it's going to rain."],
    ['Parece que vai chover.', "It looks like it's going to rain.", "It seems it's going to rain."],
    ['Foi a primeira vez que eu vi neve.', 'It was the first time I saw snow.', 'It was the first time that I saw snow.'],
    ['Toda vez que eu caio, ele ri.', 'Every time I fall, he laughs.', 'Every time that I fall, he laughs.'],
    ['É o melhor queijo que eu já comi.', "It's the best cheese I've ever eaten.", "It's the best cheese that I've ever eaten."],
    ['Tudo o que eu quero é café.', 'All I want is coffee.', 'All that I want is coffee.'],
    ['O chefe disse ao Dev que ele estava atrasado.', 'The boss told Dev he was late.', 'The boss told Dev that he was late.'],
    ['O chefe avisou os clientes que a loja ia fechar.', 'The boss warned the customers the store would close.', 'The boss warned the customers that the store would close.'],
    ['Ficou claro que eles não vinham.', "It was clear they weren't coming.", "It was clear that they weren't coming."],
    ['Tem certeza de que ela vem?', "Are you sure she's coming?", "Are you sure that she's coming?"],
    ['O dia em que nos conhecemos foi frio.', 'The day we met was cold.', 'The day that we met was cold.'],
    ['A casa que compramos é velha.', 'The house we bought is old.', 'The house which we bought is old.'],
    ['Acontece que ele estava certo.', 'It turns out he was right.', 'It turns out that he was right.'],
    ['Quem dera fosse verão.', 'I wish it were summer.', 'I wish that it were summer.'],
    ['Eu descobri que a loja fecha cedo.', 'I found out the store closes early.', 'I found out that the store closes early.'],
    ['Ele jura que a mala era dele.', 'He swears the suitcase was his.', 'He swears that the suitcase was his.'],
    ['Ela é a primeira pessoa que eu conheci aqui.', "She's the first person I met here.", "She's the first person that I met here."],
    ['Aquele é o que eu quero.', "That's the one I want.", "That's the one that I want."],
    ['Os que eu comprei são caros.', 'The ones I bought are expensive.', 'The ones that I bought are expensive.'],
    ['Ele come tão rápido que a mãe fica com medo.', 'He eats so fast his mother is afraid.', 'He eats so fast that his mother is afraid.'],
    ['Havia tanta gente que nós fomos embora.', 'There were so many people we left.', 'There were so many people that we left.'],
  ]);
});

test('a word in the wrong place, or a word that English needs and is not there', () => {
  wrong([
    ['O que você vai fazer?', 'What are you going to do?', 'What are going to you do?'],
    ['Você não vai gostar.', "You're not going to like it.", "You're not like going to it."],
    ['Eu não vou trabalhar amanhã.', "I'm not going to work tomorrow.", "I'm not work going to tomorrow."],
    ['A cidade vai ficar sem dinheiro.', 'The city is going to run out of money.', 'The city is run going to out of money.'],
    ['Não foi culpa minha. A porta já estava aberta.', "It wasn't my fault. The door was already open.", "It already wasn't my fault. The door was open."],
    ['Quando chegamos, a loja já tinha fechado.', 'When we got there, the store had already closed.', 'When we already got there, the store had closed.'],
    ['O risco que você não vê é o que você já correu.', "The risk you don't see is the one you've already taken.", "The risk already you don't see is the one you've taken."],
    ['Já são dez horas e eles ainda estão dormindo.', "It's already ten o'clock and they're still sleeping.", "It's ten o'clock and already they're still sleeping."],
    ['Eu não sei se ele vem.', "I don't know whether he's coming.", "Whether he's coming, I don't know."],
    ['Ele já pagou.', "He's already paid.", "He's has already paid."],
    ['Foi um dia longo.', "It's been a long day.", "It's been for a long day."],
    ['Você não vai comer isso, vai?', "You're not going to eat that, are you?", "You're not going to eat that, it are you?"],
    ['Tenho trabalho demais e café de menos.', 'I have too much work and not enough coffee.', 'I have too much work and I not enough coffee.'],
    ['Investidores odeiam perder dinheiro mais do que gostam de ganhar.', 'Investors hate losing money more than they enjoy making it.', 'Investors hate losing money more than to they enjoy making it.'],
    ['Ela nos ajudou, e nós a ajudamos.', 'She helped us, and we helped her.', 'She helped us to and we helped her.'],
    ['Não temos um dia de folga há duas semanas.', "We haven't had a day off in two weeks.", "We haven't had a day off of in two weeks."],
    ['Ele tem 22 anos e está com fome.', "He's 22 and he's hungry.", "He's 22 and he he's hungry."],
    ['A neve parou. Vamos lá fora.', "The snow has stopped. Let's go outside.", "The snow has stopped. Let's go outside of."],
    ['Por que as luzes estão apagadas? Está tudo bem?', 'Why are the lights off? Is everything okay?', 'Why are the lights off? Of is everything okay?'],
    ['Oito bilhões de pessoas não estão pensando no seu erro.', "There are eight billion people who aren't thinking about your mistake.", "There are eight billion the people who aren't thinking about your mistake."],
    ['Devolva isso!', 'Return it!', 'Give back it!'],
    ['Devolva isso!', 'Give that back!', 'Give back it!'],
    ['Ele cancelou tudo.', 'He canceled it.', 'He called off it.'],
    ['Duas vezes por mês.', 'Twice a month.', 'A month twice.'],
    ['Até 31 de março.', 'Until March 31.', '31 until March.'],
    ['Às sete e dez.', 'At seven ten.', 'Ten at seven.'],
    ['Hoje está pior que ontem.', 'Today is worse than yesterday.', 'Is worse than yesterday today.'],
    ['Amanhã é feriado.', 'Tomorrow is a holiday.', 'Is a holiday tomorrow.'],
    ['Não me agradeça ainda.', "Don't thank me yet.", "Don't yet thank me."],
    ['É velho e feio, mas funciona.', "It's old and ugly, but it works.", "It's old and it ugly, but works."],
    ['Eu me viro, e as pessoas me ajudam.', 'I get by, and people help me.', 'I get by, and I people help me.'],
    ['Ela teve o coração partido duas vezes e o carro roubado uma.', 'She had her heart broken twice and her car stolen once.', 'She had her heart broken twice and she her car stolen once.'],
    ['Ela está com frio e cansada.', "She's cold and tired.", "She's cold and she tired."],
    ['Eu não bebo nem fumo.', "I don't drink or smoke.", "I don't drink or I smoke."],
    ['Eu quero ir para casa e dormir.', 'I want to go home and sleep.', 'I want to go home and I sleep.'],
    ['Ela foi ficando gentil à medida que a conta aumentava.', 'She grew kinder as the bill grew.', 'She got kinder as the bill got.'],
    ['A loja fechou, os preços caíram, e a placa ficou.', 'The shop closed, the prices came down, and the sign stayed.', 'The shop closed down, the prices came, and the sign stayed.'],
    ['Agora que os filhos foram embora, a casa começou a falar.', 'Now that the children have left, the house began to talk.', 'Now that the children have left, the house begun to talk.'],
    ['Talvez eu faça uma pós, ou talvez abra um food truck.', 'I might go to grad school, or I might open a food truck.', 'I might go to grad school, or I open a food truck.'],
    ['No fim das contas, o dragão só queria fogo.', 'It turned out that the dragon only wanted a light.', 'It turned out that the only dragon wanted a light.'],
  ]);
  right([
    ['O que você vai fazer?', 'What are you going to do?', 'What will you do?'],
    ['As crianças provavelmente vão chorar.', 'The kids are probably going to cry.', 'The kids will probably cry.'],
    ['A cidade vai ficar sem dinheiro?', 'Is the city going to run out of money?', 'Will the city run out of money?'],
    ['Quando chegamos, a loja já tinha fechado.', 'When we got there, the store had already closed.', 'When we got there, the store had closed already.'],
    ['Eu já te contei.', "I've already told you.", 'I already told you.'],
    ['A porta já estava aberta.', 'The door was already open.', 'The door was open already.'],
    ['Devolva o livro!', 'Return the book!', 'Give back the book!'],
    ['Eu vou lá duas vezes por mês.', 'I go there twice a month.', 'Twice a month I go there.'],
    ['Eu trabalho até 31 de março.', "I'm working until March 31.", "Until March 31 I'm working."],
    ['O que você vai fazer hoje à noite?', 'What are you doing tonight?', 'Tonight, what are you doing?'],
    ['Você vai sair hoje à noite?', 'Tonight, are you going out?', 'Are you going out tonight?'],
    ['Ainda não terminei.', "I haven't finished yet.", "I haven't yet finished."],
    ['Ela sempre acorda cedo e nunca reclama.', 'She always gets up early and never complains.', 'She always gets up early and she never complains.'],
    ['É velho, mas funciona.', "It's old but it works.", "It's old but works."],
    ['Ela abriu a porta e viu a neve.', 'She opened the door and saw the snow.', 'She opened the door and she saw the snow.'],
    ['Estou cansado e quero ir para casa.', "I'm tired and want to go home.", "I'm tired and I want to go home."],
    ['Você pode estacionar aqui, mas não pode dormir aqui.', "You can park here, but can't sleep here.", "You can park here, but you can't sleep here."],
    ['Eu sei cantar e dançar.', 'I can sing and I can dance.', 'I can sing and dance.'],
    ['Eu já cometi muitos erros e me lembro de poucos.', "I've made many mistakes, and I remember few of them.", "I've made many mistakes, and remember few of them."],
    ['Eu não lembro o seu nome, mas lembro o do seu cachorro.', "I don't remember your name, but I remember your dog's.", "I don't remember your name, but remember your dog's."],
    ['A gente não mora no mesmo planeta, mas divide o banheiro.', "We don't live on the same planet, but we share a bathroom.", "We don't live on the same planet, but share a bathroom."],
    ['Eu costumo acordar cedo, mas antes dormia até o meio-dia.', 'I usually wake up early, but I used to sleep until noon.', 'I usually wake up early, but used to sleep until noon.'],
    ['Você não pode dar comida aos ursos e não precisa dar comida ao Tyler.', "You must not feed the bears, and you don't have to feed Tyler.", "You must not feed the bears, and don't have to feed Tyler."],
    ['Você prevê o caixa, traz tudo a valor de hoje e reza pelo resto.', 'You forecast the cash, discount it back to today, and pray for the rest.', 'You forecast the cash, discount it back to today, and you pray for the rest.'],
    ['Eles não podem aumentar os salários, e se arriscam a perder todo mundo.', "They can't raise wages, and they risk losing everybody.", "They can't raise wages, and risk losing everybody."],
    ['Eles não podem aumentar os salários, e se arriscam a perder todo mundo.', "They can't raise wages, and they risk losing everybody.", "They can't increase wages, and they risk losing everybody."],
    ['Eu vou a pé para o trabalho e ouço música.', 'I walk to work and listen to music.', 'I walk to work and I listen to music.'],
    ['Ele apontou o meu erro e depois se casou com ele.', 'He pointed out my mistake, and then he married it.', 'He pointed out my mistake, and he then married it.'],
    ['Você gostaria de investir agora ou de pensar?', 'Would you like to invest now, or would you like to think about it?', 'Now, would you like to invest, or would you like to think about it?'],
    ['A conta estava ficando grande.', 'The bill was getting big.', 'The bill was becoming big.'],
    ['Ela já tinha começado a falar.', 'She had already begun to talk.', 'She had already started to talk.'],
    ['O filme já começou?', 'Has the movie started?', 'Has the movie begun?'],
    ['O dragão só queria fogo.', 'The dragon only wanted a light.', 'The dragon wanted only a light.'],
    ['Já são dez horas e eles ainda estão dormindo.', "It's already ten o'clock and they're still sleeping.", "It's ten o'clock already and they're still sleeping."],
    ['Ela já tinha saído quando eu cheguei.', 'She had already left when I arrived.', 'She had left already when I arrived.'],
    ['Eu vou, quer você goste, quer não.', "I'm going whether you like it or not.", "Whether you like it or not, I'm going."],
    ['Quer chova, quer faça sol, a gente joga.', 'Whether it rains or shines, we play.', 'We play whether it rains or shines.'],
  ]);
});

test('a verb that comes with a piece, and the pronoun that goes between the two', () => {
  right([
    ['Fizeram uma oferta, e ela recusou.', 'They made an offer, and she refused it.', 'They made an offer, and she turned it down.'],
    ['Fizeram uma oferta, e ela recusou.', 'They made an offer, and she turned it down.', 'They made an offer, and she rejected it.'],
    ['Ninguém resolveu isso.', 'Nobody solved it.', 'Nobody sorted it out.'],
    ['Ninguém resolveu isso.', 'Nobody has worked it out.', 'Nobody has solved it.'],
    ['Ele inventou isso.', 'He invented it.', 'He made it up.'],
    ['Devolva isso.', 'Give it back.', 'Return it.'],
    ['Eles aumentaram os preços e depois aumentaram de novo.', 'They raised prices and then raised them again.', 'They raised prices and then put them up again.'],
  ]);
  wrong([
    ['Fizeram uma oferta, e ela recusou.', 'They made an offer, and she refused it.', 'They made an offer, and she turned down it.'],
    ['Ninguém resolveu isso.', 'Nobody solved it.', 'Nobody sorted out it.'],
    ['Ninguém resolveu isso.', 'Nobody solved it.', 'Nobody worked out it.'],
    ['Ele inventou isso.', 'He invented it.', 'He made up it.'],
    ['Devolva isso.', 'Return it.', 'Give back it.'],
  ]);
});

test('"chegar" is to arrive, to come, to get there and to reach', () => {
  right([
    ['Os capacetes ainda não chegaram.', "The helmets haven't arrived yet.", "The helmets haven't come yet."],
    ['Ela mandou o dinheiro, mas nunca chegou.', 'She sent the money, but it never came.', 'She sent the money, but it never arrived.'],
    ['Quando a polícia chegou, eles fugiram.', 'When the police came, they ran away.', 'When the police got there, they ran away.'],
    ['Me ligue quando chegar.', 'Call me when you arrive.', 'Call me when you get there.'],
    ['Me ligue quando você chegar em casa.', 'Call me when you get home.', 'Call me when you arrive home.'],
    ['Ela chegou em casa cansada.', 'She got home tired.', 'She came home tired.'],
    ['Como eu chego à estação?', 'How do I get to the station?', 'How do I reach the station?'],
    ['Ele chegou à festa de barco.', 'He arrived at the party by boat.', 'He got to the party by boat.'],
  ]);
  wrong([
    ['Como eu chego à estação?', 'How do I get to the station?', 'How do I arrive to the station?'],
    ['Como eu chego à estação?', 'How do I get to the station?', 'How do I arrive the station?'],
    ['A que horas você chega em casa?', 'What time do you get home?', 'What time do you arrive to home?'],
    ['A que horas você chega em casa?', 'What time do you get home?', 'What time do you get to home?'],
    ['O trem chega a Boston às dez.', 'The train arrives in Boston at ten.', 'The train comes in Boston at ten.'],
    ['Ele ainda não chegou.', "He hasn't arrived yet.", "He hasn't came yet."],
    ['Você chegou a dormir?', 'Did you get to sleep?', 'Did you reach sleep?'],
    ['Eles chegaram a um acordo.', 'They reached an agreement.', 'They got to an agreement.'],
  ]);
});

test('two words that say the same in one place and not in another', () => {
  right([
    ['Todo mundo veio, menos o Bob.', 'Everybody came except Bob.', 'Everybody came except for Bob.'],
    ['Não saímos porque estava chovendo.', "We didn't go out because it was raining.", "We didn't go out since it was raining."],
    ['Quando os juros subiram, a empresa aumentou os preços.', 'When interest rates rose, the company raised its prices.', 'When interest rates went up, the company increased its prices.'],
    ['Ele assobiava enquanto lavava a louça.', 'He whistled while he was washing the dishes.', 'He whistled as he was washing the dishes.'],
    ['Era uma cidade tão pequena que o rio tinha que esperar a vez.', 'It was such a small town that the river had to wait its turn.', 'It was such a small town the river had to wait its turn.'],
    ['Quem você viu?', 'Who did you see?', 'Whom did you see?'],
    ['Meu tio, que todos adoram, está perdido.', 'My uncle, who everybody loves, is lost.', 'My uncle, whom everybody loves, is lost.'],
    ['Isso eu posso explicar.', 'That I can explain.', 'This I can explain.'],
    ['Ele contava histórias todas as noites.', 'He used to tell stories every night.', 'He would tell stories every night.'],
  ]);
  wrong([
    ['Tirando o tempo e a comida, foi perfeito.', 'Except for the weather and the food, it was perfect.', 'Except the weather and the food, it was perfect.'],
    ['Eles riram porque era triste, não porque era engraçado.', 'They laughed because it was sad, not because it was funny.', 'They laughed as it was sad, not because it was funny.'],
    ['Eles riram porque era triste, não porque era engraçado.', 'They laughed because it was sad, not because it was funny.', 'They laughed because it was sad, not since it was funny.'],
    ['Quando os juros subiram, a empresa aumentou os preços.', 'When interest rates rose, the company raised its prices.', 'When interest rates rose, the company rose its prices.'],
    ['Ela se lembra da guerra, ao passo que ele se lembra dos sanduíches.', 'She remembers the war, while he remembers the sandwiches.', 'She remembers the war, as he remembers the sandwiches.'],
    ['Ele gosta de neve, enquanto ela prefere sol.', 'He likes snow, while she prefers sun.', 'He likes snow, as she prefers sun.'],
    ['Era uma cidade tão pequena que o rio tinha que esperar a vez.', 'It was such a small town that the river had to wait its turn.', 'It was such a small town which the river had to wait its turn.'],
    ['Meu tio, que nunca errou, está perdido.', 'My uncle, who has never been wrong, is lost.', 'My uncle, whom has never been wrong, is lost.'],
    ['Isso eu posso explicar.', 'That I can explain.', 'It I can explain.'],
    ['As pessoas confiavam mais nos bancos do que nos colchões.', 'People used to trust banks more than mattresses.', 'People would trust banks more than mattresses.'],
    ['Aquela casa pertencia ao meu tio.', 'That house used to belong to my uncle.', 'That house would belong to my uncle.'],
  ]);
});

test('"that", "which" and "who" open a clause only where the sentence keeps its own verb', () => {
  right([
    ['A comida que você fez está fria.', 'The food you made is cold.', 'The food that you made is cold.'],
    ['Toda vez que ele liga, eu me escondo.', 'Every time he calls, I hide.', 'Every time that he calls, I hide.'],
    ['Quanto mais velho eu fico, melhor eu durmo.', 'The older I get, the better I sleep.', 'The older that I get, the better I sleep.'],
    ['Qual foi o máximo que você já trabalhou?', "What's the longest you've ever worked?", "What's the longest that you've ever worked?"],
    ['Quem comprar as coisas que eles fazem vai se arrepender.', 'People who buy the things they make will be sorry.', 'People who buy the things which they make will be sorry.'],
    ['Ainda tenho o livro que ela me deu.', 'I still have the book she gave me.', 'I still have the book which she gave me.'],
    ['Quando ele pediu desculpa, ela já tinha ido.', 'By the time he apologized, she had left.', 'By the time that he apologized, she had left.'],
    ['Acho que as pessoas que não gostam de cachorro mentem.', "I think people who don't like dogs lie.", "I think that people who don't like dogs lie."],
    ['Descobri que ele mentiu.', 'I found out he lied.', 'I found out that he lied.'],
    ['Eu prefiro que você me diga a verdade.', "I'd rather you told me the truth.", "I'd rather that you told me the truth."],
    ['O tempo que passamos lá foi ótimo.', 'The time we spent there was great.', 'The time that we spent there was great.'],
  ]);
  wrong([
    ['Um dia você vai me agradecer.', "One day you'll thank me.", "One day that you'll thank me."],
    ['Um dia você vai me agradecer.', "One day you'll thank me.", "One day which you'll thank me."],
    ['Algum dia você vai conseguir perdoá-lo.', "Someday you'll be able to forgive him.", "Someday which you'll be able to forgive him."],
    ['Daqui a um ano terei guardado dinheiro suficiente.', "In a year I'll have saved enough money.", "In a year that I'll have saved enough money."],
    ['O Lago Michigan parece o mar, mas não tem gosto de mar.', "Lake Michigan looks like the sea, but it doesn't taste like it.", "Lake that Michigan looks like the sea, but it doesn't taste like it."],
    ['Eu moro perto do Lago Superior, nos Estados Unidos.', 'I live near Lake Superior, in the United States.', 'I live near Lake which Superior, in the United States.'],
    ['Eu moro perto do Lago Superior, nos Estados Unidos.', 'I live near Lake Superior, in the United States.', 'I live near that Lake Superior, in the United States.'],
    ['Antes da crise, todo mundo era especialista; depois dela, todo mundo era vítima.', 'Before the crash everyone was an expert; after it, everyone was a victim.', 'Before the crash that everyone was an expert; after it, everyone was a victim.'],
    ['Todo boom acaba, e toda vez todo mundo se surpreende.', 'Every boom ends, and every time everybody is surprised.', 'Every boom ends, and every time that everybody is surprised.'],
    ['As pessoas mais legais da cidade moram na casa mais feia.', 'The nicest people in town live in the ugliest house.', 'The nicest that people in town live in the ugliest house.'],
    ['Por trás de todo número grande há um pequeno que o explica.', "Behind every big number there's a small one that explains it.", "Behind every big number that there's a small one that explains it."],
    ['Por trás de todo número grande há um pequeno que o explica.', "Behind every big number there's a small one that explains it.", "Behind that every big number there's a small one that explains it."],
    ['Desde que me mudei para cá, aprendi a amar sopa.', "Since I moved here, I've learned to love soup.", "Since which I moved here, I've learned to love soup."],
    ['Você vai adorar ela. Ela é igualzinha a você.', "You'll love her. She's just like you.", "You'll love that her. She's just like you."],
    ['"Nunca contei para ninguém." "Nem eu."', '"I\'ve never told anyone." "Neither have I."', '"I\'ve never told that anyone." "Neither have I."'],
    ['Vamos assinar quando tivermos lido todas as páginas, inclusive as que eles não querem que a gente leia.', "We'll sign when we've read every page, including the ones they don't want us to read.", "We'll sign when we've read that every page, including the ones they don't want us to read."],
    ['Vamos assinar quando tivermos lido todas as páginas, inclusive as que eles não querem que a gente leia.', "We'll sign when we've read every page, including the ones they don't want us to read.", "We'll sign when we've read every page, including that the ones they don't want us to read."],
    ['Quem diz isso provavelmente vai cobrar.', 'The people who say so will probably charge you.', 'The people who say that so will probably charge you.'],
    ['Não confio em gente que não gosta de cachorro.', "I don't trust people who don't like dogs.", "I don't trust that people who don't like dogs."],
    ['Dizem que ele comeu nove ovos numa aposta.', "He's said to have eaten nine eggs on a bet.", "He's said that to have eaten nine eggs on a bet."],
    ['Ninguém se lembra de quem estava com a chave.', 'Nobody remembers who had the key.', 'Nobody remembers that who had the key.'],
    ['Você sabe a que horas começa?', 'Do you know what time it starts?', 'Do you know what time that it starts?'],
    ['Queria que alguém tivesse nos contado como era curto.', 'I wish somebody had told us how short it was.', 'I wish somebody had told us how short that it was.'],
    ['Cometi alguns erros, e me lembro de poucos.', "I've made quite a few mistakes, and I remember few of them.", "I've made quite that a few mistakes, and I remember few of them."],
    ['Estão pintando o meu retrato. Não ria.', "I'm having my portrait painted. Don't laugh.", "I'm having that my portrait painted. Don't laugh."],
    ['Eles pagaram o empréstimo antes e recusaram a próxima oferta do banco.', "They paid the loan back early and turned the bank's next offer down.", "They paid the loan back early and turned that the bank's next offer down."],
    ['Ela disse que levaria cinco minutos. Isso foi em 2019.', "She said she'd be five minutes. That was in 2019.", "She said she'd be five minutes. That this was in 2019."],
    ['É a primeira vez que você vê o mar?', "Is this the first time you've seen the ocean?", "Is this the first time which you've seen the ocean?"],
    ['Parou no minuto em que você abriu o guarda-chuva.', 'It stopped the minute you opened the umbrella.', 'It stopped the minute which you opened the umbrella.'],
    ['Quando ele pediu desculpa, ela já tinha ido.', 'By the time he apologized, she had left.', 'By the time which he apologized, she had left.'],
    ['Já era hora de você cortar o cabelo.', "It's about time you got a haircut.", "It's about time which you got a haircut."],
    ['Quanto mais velho eu fico, melhor eu durmo.', 'The older I get, the better I sleep.', 'The older which I get, the better I sleep.'],
    ['Qual foi o máximo que você já trabalhou?', "What's the longest you've ever worked?", "What's the longest which you've ever worked?"],
    ['Eu prefiro que você me diga a verdade.', "I'd rather you told me the truth.", "I'd rather which you told me the truth."],
    ['Não conte a ninguém que eu disse isso.', "Don't tell anyone I said so.", "Don't tell anyone who I said so."],
    ['Não vou contar para ninguém, prometo.', "I won't tell anyone, I promise.", "I won't tell anyone, who I promise."],
  ]);
});

test('a little word too many is wrong when nothing asks for it', () => {
  right([
    ['Tire o pé da minha mão.', 'Take your foot off my hand.', 'Take your foot off of my hand.'],
    ['Descemos do ônibus no ponto errado.', 'We got off the bus at the wrong stop.', 'We got off of the bus at the wrong stop.'],
    ['Vejo você na segunda.', "I'll see you on Monday.", "I'll see you Monday."],
    ['É mais fácil perguntar do que adivinhar.', "It's easier to ask than to guess.", "It's easier to ask than guess."],
    ['Tudo o que ele diz é mentira.', 'Everything he says is a lie.', 'All he says is a lie.'],
    ['Eu te contei tudo o que sei.', 'I told you everything I know.', 'I told you all I know.'],
    ['Tudo o que eu fiz foi espirrar.', 'All I did was sneeze.', 'The only thing I did was sneeze.'],
    ['Estou resfriado.', 'I have a cold.', "I've got a cold."],
    ['Você tem um minuto?', 'Do you have a minute?', 'Have you got a minute?'],
    ['Já moro aqui há dez anos.', "I've lived here for ten years.", "I've already lived here for ten years."],
    ['É o economista quem te conta isso.', "It's the economist who tells you that.", "It's the economist that tells you this."],
    ['Espera, o telefone está tocando.', 'Wait, the phone is ringing.', "Hold on, the phone's ringing."],
    ['Entre, a porta está aberta.', "Come in, the door's open.", 'Come in, the door is open.'],
    ['Acho isso uma má ideia.', "I think that's a bad idea.", 'I think this is a bad idea.'],
    ['Não é possível que esse seja o seu cabelo de verdade.', "There's no way that's your real hair.", "There's no way this is your real hair.", "There's no way that this is your real hair."],
    ['Metade da sopa sumiu.', 'Half of the soup is gone.', "Half of the soup's gone.", "Half the soup's gone."],
    ['O resto da sopa está quente.', 'The rest of the soup is hot.', "The rest of the soup's hot."],
    ['Você fala muito e não diz muita coisa.', "You talk a lot, and you don't say much.", "You talk a lot and don't say much."],
    ['Você só pode estar brincando.', 'You must be kidding.', 'You must be joking.'],
    ['Parece que vai chover.', "It looks like it's going to rain.", "It seems that it's going to rain.", "It seems it's going to rain."],
    ['Eu te ajudo depois.', "I'll help you later.", "I'll help you later on.", "I'll help you out later."],
    ['Você pode me ajudar com isso?', 'Can you help me with this?', 'Can you help me out with this?'],
    ['Durou um minuto.', 'It lasted a minute.', 'It lasted for a minute.'],
    ['Se eu soubesse que você estava doente, teria te visitado.', 'If I had known you were sick, I would have visited you.', 'If I had known that you were sick, I would have visited you.'],
    ['É dinheiro que falta.', "It's money that's missing.", 'It is money that is missing.'],
    ['Eram pessoas que eu conhecia.', 'They were people I knew.', 'They were people that I knew.'],
    ['Me disseram que ia ter bolo.', 'I was told there would be cake.', 'I was told that there would be cake.'],
    ['Ouvi dizer que você trabalha aqui.', 'I heard you work here.', 'I heard that you work here.'],
    ['Vi que você chorou.', 'I saw you cried.', 'I saw that you cried.'],
    ['Contei para a Maya que o Dev chegou atrasado.', 'I told Maya Dev was late.', 'I told Maya that Dev was late.'],
    ['Acho que a Wall Street não dorme.', "I think Wall Street doesn't sleep.", "I think that Wall Street doesn't sleep."],
    ['As pessoas viram que os números estavam caindo e venderam tudo.', 'People saw the numbers were falling and sold everything.', 'People saw that the numbers were falling and sold everything.'],
    ['Parece que esse é o problema.', 'It seems that is the problem.', 'It looks like that is the problem.'],
    ['Quanta bagagem você tem para uma noite só?', 'How much luggage do you have for just one night?', 'How much luggage do you have for only one night?', 'How much luggage do you have just for one night?'],
    ['Em março ele disse que os preços iam cair.', 'In March he said prices would fall.', 'In March he said that prices would fall.'],
    ['Esse é o chapéu em que você nasceu?', 'Is that the hat you were born in?', 'Is this the hat that you were born in?'],
    ['O que é meu é seu, menos o chocolate.', "What's mine is yours, except the chocolate.", "What's mine is yours, except for the chocolate."],
    ['Nós dois sabemos que isso não é verdade.', "We both know that isn't true.", "We both know that it isn't true."],
    ['Acho que nem o comprador nem o vendedor está feliz.', 'I think neither the buyer nor the seller is happy.', 'I think that neither the buyer nor the seller is happy.'],
    ['Acho que os dois estão certos.', 'I think both are right.', 'I think that both are right.'],
    ['Acho que a maioria das pessoas mente.', 'I think most people lie.', 'I think that most people lie.'],
    ['Acho que só ela sabe.', 'I think only she knows.', 'I think that only she knows.'],
    ['Sei que dez pessoas vieram.', 'I know ten people came.', 'I know that ten people came.'],
    ['Acho que a comida que você fez está fria.', 'I think the food you made is cold.', 'I think that the food that you made is cold.', 'I think that the food you made is cold.', 'I think the food that you made is cold.'],
    ['Sei que o homem que ela ama mora aqui.', 'I know the man she loves lives here.', 'I know that the man who she loves lives here.'],
    ['Acho que gente que sabe o que quer é feliz.', 'I think people who know what they want are happy.', 'I think that people who know what they want are happy.'],
    ['Acho que um fundo cujo gestor come o que cozinha é confiável.', 'I think a fund whose manager eats what he cooks is safe.', 'I think that a fund whose manager eats what he cooks is safe.'],
    ['Eu sabia que um homem que coleciona listas é perigoso.', 'I knew a man who collects lists is dangerous.', 'I knew that a man who collects lists is dangerous.'],
    ['Eu estava doente no dia em que a gente se conheceu.', 'I was sick the day we met.', 'I was sick on the day we met.', 'I was sick on the day that we met.'],
    ['Parece uma boa ideia.', 'It looks like a good idea.', 'It seems like a good idea.', 'It seems a good idea.'],
    ['Parece que o gato fugiu.', 'It looks like the cat ran away.', 'It seems that the cat ran away.', 'It seems the cat ran away.'],
    ['Eu não tenho outros amigos.', "I don't have any other friends.", 'I have no other friends.'],
    ['Toda vez que eu ligo, ela dorme.', 'Every time I call, she sleeps.', 'Every time that I call, she sleeps.'],
    ['Lembro da última vez que você sorriu.', 'I remember the last time you smiled.', 'I remember the last time that you smiled.'],
    ['Me liga mais tarde.', 'Call me later.', 'Call me later on.'],
    ['Eu adoro o seu irmão e gosto da sua irmã.', 'I love your brother and like your sister.', 'I love your brother and I like your sister.'],
    ['Os meus dois irmãos moram lá.', 'Both my brothers live there.', 'Both of my brothers live there.'],
    ['Fiquei com o cavalo e vendi o chapéu.', 'I kept the horse and sold the hat.', 'I kept the horse and I sold the hat.'],
    ['Somos famosos pela nossa sopa e responsáveis por dois divórcios.', "We're famous for our soup and responsible for two divorces.", "We're famous for our soup, and we're responsible for two divorces."],
    ['Passamos a noite inteira conversando.', 'We spent the whole night talking.', 'We spent all night talking.', 'We spent the entire night talking.'],
    ['Esperei o dia inteiro.', 'I waited all day.', 'I waited the whole day.', 'I waited for the whole day.'],
    ['Ela sabe cantar e dançar.', 'She can sing and dance.', 'She can sing and she can dance.'],
    ['Vou esperar e ligar para você.', "I'll wait and call you.", "I'll wait and I'll call you."],
    ['Ele vendeu o carro e comprou uma bicicleta.', "He's sold the car and bought a bike.", "He's sold the car and he's bought a bike."],
    ['Estou com frio e com fome.', "I'm cold and hungry.", "I'm cold and I'm hungry."],
    ['Ele ficou aqui dez minutos.', 'He was here ten minutes.', 'He was here for ten minutes.'],
    ['O meu pai está em casa.', 'My father is home.', 'My father is at home.'],
    ['Vou trabalhar em casa.', "I'm working at home.", "I'm going to work at home."],
    ['Você sabe que ninguém contou.', 'You know nobody told.', 'You know that nobody told.'],
    ['A reunião foi só na segunda.', 'The meeting was only on Monday.', 'The meeting was just on Monday.'],
    ['Uma previsão vale tanto quanto a semana em que foi feita.', 'A forecast is as good as the week it was made in.', 'A forecast is as good as the week that it was made in.', 'A forecast is as good as the week which it was made in.'],
  ]);
  wrong([
    ['O avião decolou com uma hora de atraso.', 'The plane took off an hour late.', 'The plane took off of an hour late.'],
    ['Ela pegou o casaco, apagou a luz e saiu.', 'She took her coat, turned off the light and left.', 'She took her coat, turned off of the light and left.'],
    ['Ele estava na cama ao meio-dia de uma terça, feliz.', 'He was in bed at noon on a Tuesday, happy.', 'He was in bed at noon on a on Tuesday, happy.'],
    ['Ela está tentando te ligar desde terça.', "She's been trying to call you since Tuesday.", "She's been trying to call you since on Tuesday."],
    ['Podia ser pior. Podia ser segunda-feira.', 'It could be worse. It could be Monday.', 'It could be worse. It could be on Monday.'],
    ['A educação é mais importante do que o dinheiro.', 'Education is more important than money.', 'Education is more important than to money.'],
    ['O tempo de amanhã vai ser pior do que o de hoje.', "Tomorrow's weather will be worse than today's.", "Tomorrow's weather will be worse than to today's."],
    ['Mais da metade dos alunos trabalha.', 'More than half of the students work.', 'More than to half of the students work.'],
    ['Prefiro estar aqui a estar em qualquer outro lugar.', "I'd rather be here than anywhere else.", "I'd rather be here than to anywhere else."],
    ['Ela prefere consertar a comprar um novo.', "She'd rather fix it than buy a new one.", "She'd rather fix it than to buy a new one."],
    ['Choveu a noite toda.', 'It rained all night.', 'It rained for all night.'],
    ['Fiquei no telefone a manhã toda.', 'I was on the phone all morning.', 'I was on the phone for all morning.'],
    ['Tudo o que eu fiz foi espirrar.', 'All I did was sneeze.', 'Everything I did was sneeze.'],
    ['Tudo o que eu quero é dormir.', 'All I want is to sleep.', 'Everything I want is to sleep.'],
    ['Você tem um minuto?', 'Do you have a minute?', 'Do you have got a minute?'],
    ['Você tem um minuto?', 'Do you have a minute?', "Do you've a minute?"],
    ['Posso falar com você um instante?', 'Can I have a word with you?', "Can I've a word with you?"],
    ['Vou ao dentista às três, então vou sair mais cedo.', "I'm seeing the dentist at three, so I'm leaving early.", "I'm seeing the dentist is at three, so I'm leaving early."],
    ['Uma empresa pode ter lucros enormes e mesmo assim não ter dinheiro nenhum.', 'A company can have huge profits and still have no cash.', 'A company can have huge profits and still do not have any cash.'],
    ['Vou ao dentista às três, então vou sair cedo.', "I'm seeing the dentist's at three, so I'm leaving early.", "I'm seeing the dentist is at three, so I'm leaving early."],
    ['Não existe almoço grátis, e é o economista quem te conta isso.', "There's no such thing as a free lunch, and it's the economist who tells you.", "There's no such thing as a free lunch, and it's the economist who this tells you."],
    ['Temos cadeiras de sobra e muito pouca paciência.', 'We have plenty of chairs and very little patience.', 'We have plenty of chairs and we very little patience.'],
    ['Esse é o chapéu em que você nasceu?', 'Is that the hat you were born in?', 'Is that that the hat you were born in?'],
    ['Esse é o chapéu em que você nasceu?', 'Is that the hat you were born in?', 'Is this that the hat you were born in?'],
    ['Achamos o fundo do mar no desenho de uma criança.', "We found the bottom of the sea in a child's drawing.", "We found that the bottom of the sea in a child's drawing."],
    ['Você só pode estar brincando comigo.', 'You must be kidding me.', 'You must be joking me.'],
    ['Pode ser que você tenha razão, mas não conte a ninguém.', "You might be right, but don't tell anyone.", "You might be right, but you don't tell anyone."],
    ['Ainda tenho o primeiro dólar que ganhei.', 'I still have the first dollar that I earned.', 'I still have the first dollar which I earned.'],
    ['Parece que vai chover.', "It looks like it's going to rain.", "It looks like that it's going to rain."],
    ['Nunca te vi chorar.', "I've never seen you cry.", "I've never seen that you cry."],
    ['Ouvi as crianças brincarem.', 'I heard the children play.', 'I heard that the children play.'],
    ['As pessoas viram os números caindo, ouviram os especialistas e venderam tudo.', 'People saw the numbers falling, heard the experts and sold everything.', 'People saw that the numbers falling, heard the experts and sold everything.'],
    ['Quando o Canal de Suez ficou bloqueado, a loja ficou sem cadeiras.', 'When the Suez Canal was blocked, the store ran out of chairs.', 'When the Suez that Canal was blocked, the store ran out of chairs.', 'When the Suez which Canal was blocked, the store ran out of chairs.'],
    ['Mais cedo ou mais tarde vamos ter que contar a ela.', "We'll have to tell her sooner or later.", "We'll have to tell her sooner or later on."],
    ['Me ajude a achar os meus óculos.', 'Help me find my glasses.', 'Help me out find my glasses.'],
    ['Eu posso ter os extratos dos últimos doze meses?', 'Could I have the last twelve months of statements?', 'Could I have the last for twelve months of statements?'],
    ['Se eu soubesse que você estava doente, teria te visitado.', 'If I had known you were ill, I would have visited you.', 'If I had known you were sick, that I would have visited you.', 'If I had known you were sick, which I would have visited you.'],
    ['"Eu nunca contei isso a ninguém." "Não?"', `"I've never told anyone that." "Haven't you?"`, `"I've never told anyone that this." "Haven't you?"`, `"I've never told that anyone this." "Haven't you?"`],
    ['Se eu soubesse que você estava doente, teria te visitado.', 'I would have visited you if I had known you were sick.', 'If I had known you were sick, that I would have visited you.', 'If I had known you were sick, which I would have visited you.'],
    ['"Eu nunca contei isso a ninguém." "Não?"', `"I've never told anyone this." "Haven't you?"`, `"I've never told anyone that this." "Haven't you?"`, `"I've never told that anyone this." "Haven't you?"`],
    ['Sou mais velho do que pareço e mais novo do que os meus joelhos.', "I'm older than I look and younger than my knees.", "I'm older than I look and I younger than my knees."],
    ['Escrevi meu nome nos meus sapatos para o caso de eu esquecer.', "I've written my name in my shoes in case I forget it.", "I've written my name in my shoes in case which I forget it."],
    ['Foi uma noite tão boa que ninguém queria ir embora.', 'It was such a good night that nobody wanted to leave.', 'It was such which a good night that nobody wanted to leave.'],
    ['Quanto mais eu durmo, mais cansado fico.', 'The more I sleep, the more tired I get.', 'The more I sleep, the more tired which I get.'],
    ['Em março ele disse que os preços iam cair.', 'In March he said prices would fall.', 'In March that he said prices would fall.', 'In March which he said prices would fall.'],
    ['Quanta bagagem você tem para uma noite só?', 'How much luggage do you have for one night only?', 'How much luggage do you have for one night just?'],
    ['Nem o comprador nem o vendedor está feliz, e é assim que se sabe que o preço é justo.', 'Neither the buyer nor the seller is happy, which is how you know the price is fair.', 'Neither the buyer nor that the seller is happy, which is how you know the price is fair.'],
    ['Eu sei o que ele quer.', 'I know what he wants.', 'I know that what he wants.'],
    ['Eu conheço o homem que ela ama.', 'I know the man she loves.', 'I know that the man she loves.', 'I know that the man that she loves.'],
    ['Lembro da comida que você fez.', 'I remember the food you made.', 'I remember that the food you made.', 'I remember that the food that you made.'],
    ['Confie num fundo cujo gestor come o que cozinha.', 'Trust a fund whose manager eats what he cooks.', 'Trust that a fund whose manager eats what he cooks.'],
    ['Uma vez conheci um homem que colecionava listas de compras alheias.', "I once knew a man who collected other people's shopping lists.", "I once knew that a man who collected other people's shopping lists."],
    ['Você lembra o dia em que a gente se conheceu?', 'Do you remember the day we met?', 'Do you remember on the day we met?'],
    ['Quanto mais eu olho, menos parece um gato.', 'The longer I look at it, the less it looks like a cat.', 'The longer I look at it, the less it looks like that a cat.'],
    ['Parece uma boa ideia.', 'It looks like a good idea.', 'It seems that a good idea.', 'It looks as if a good idea.'],
    ['Eu não tenho tantos amigos quanto você.', "I don't have as many friends as you.", "I don't have any as many friends as you.", 'I have no as many friends as you.'],
    ['As palavras mais caras das finanças são "desta vez é diferente".', 'The most expensive words in finance are "this time it\'s different."', 'The most expensive words in finance are "this time that it\'s different."'],
    ['Era tarde, e aí ficou mais tarde ainda.', 'It was late, and then it got even later.', 'It was late, and then it got even later on.'],
    ['Falo como seu amigo, e igualzinho à sua mãe.', "I'm speaking as your friend and like your mother.", "I'm speaking as your friend and I like your mother."],
    ['Deixe o menino falar. Ele está parado ali desde a Páscoa.', "Let the boy speak. He's been standing there since Easter.", "Let the boy speak. That he's been standing there since Easter.", "Let the boy speak. Which he's been standing there since Easter."],
    ['Ela era ao mesmo tempo a advogada e a ré.', 'She was both the lawyer and the accused.', 'She was both of the lawyer and the accused.'],
    ['Somos famosos pela nossa sopa e responsáveis por dois divórcios.', "We're famous for our soup and responsible for two divorces.", "We're famous for our soup and we responsible for two divorces."],
    ['Passamos a noite inteira tentando ensinar um cavalo a sussurrar.', 'We spent the whole night trying to teach a horse to whisper.', 'We spent for the whole night trying to teach a horse to whisper.', 'We spent for all night trying to teach a horse to whisper.'],
    ['Isso vai levar o dia inteiro.', "It's going to take all day.", "It's going to take for the whole day."],
    ['Perdi a manhã inteira.', 'I wasted the whole morning.', 'I wasted for the whole morning.'],
    ['Estou cansado e quero dormir.', "I'm tired and want to sleep.", "I'm tired and I'm want to sleep."],
    ['Ela não sabe cantar nem dançar.', "She can't sing or dance.", "She can't sing or she can dance."],
    ['Ela é gentil com os cachorros e cruel com o irmão.', "She's kind to dogs and cruel to her brother.", "She's kind to dogs and she cruel to her brother."],
    ['Estou procurando um marido. Ele estava aqui há um minuto.', "I'm looking for a husband. He was here a minute ago.", "I'm looking for a husband. He was here for a minute ago."],
    ['Uma redução de pessoal significa que a mãe de alguém está indo para casa com uma caixa.', "A reduction in staff means that somebody's mother is going home with a box.", "A reduction in staff means that somebody's mother is going at home with a box."],
    ['Eu queria saber se você ainda está com o casaco do meu pai.', 'I was wondering whether you still have my father\'s coat.', 'I was wondering whether which you still have my father\'s coat.', 'I was wondering whether that you still have my father\'s coat.'],
    ['Daqui a pouco você vai ouvir o trabalho de uma vida.', "In a moment's time you'll hear a lifetime's work.", "In a moment's time that you'll hear a lifetime's work.", "In a moment's time you'll hear that a lifetime's work."],
    ['Eu devia ter ficado com o cavalo e vendido o chapéu.', 'I should have kept the horse and sold the hat.', 'I should have kept the horse and I sold the hat.'],
    ['Você não contou isso a ninguém, contou?', "You didn't tell anybody, did you?", "You didn't tell that anybody, did you?"],
    ['Foi uma semana longa, e era só segunda-feira.', 'It was a long week, and that was only Monday.', 'It was a long week, and that was only on Monday.', 'It was a long week, and it was only on Monday.'],
  ]);
});

test('"whether" is the "if" of a question, and never the "if" of a condition', () => {
  right([
    ['Não sei se ele vem.', "I don't know if he's coming.", "I don't know whether he's coming."],
    ['Me pergunto se ela gostou.', 'I wonder whether she liked it.', 'I wonder if she liked it.'],
    ['Ela me perguntou se eu estava com frio.', 'She asked me if I was cold.', 'She asked me whether I was cold.'],
    ['Pergunte ao guarda se a loja está aberta.', 'Ask the guard if the store is open.', 'Ask the guard whether the store is open.'],
    ['Não tenho certeza se devo te contar.', "I'm not sure if I should tell you.", "I'm not sure whether I should tell you."],
    ['Tanto faz se está chovendo.', "It doesn't matter if it's raining.", "It doesn't matter whether it's raining."],
    ['Você sabe a que horas o café acaba e se a piscina é aquecida?', 'Do you know what time breakfast ends and if the pool is warm?', 'Do you know what time breakfast ends and whether the pool is warm?'],
    ['Vá ver se eles estão prontos.', 'Go see if they are ready.', "Go see whether they're ready."],
    ['Preciso descobrir se é verdade.', "I need to find out if it's true.", "I need to find out whether it's true."],
    ['Me avise se você vem.', "Let me know if you're coming.", "Let me know whether you're coming."],
    ['Não sei se é azul ou verde.', "I don't know if it's blue or green.", "I don't know whether it's blue or green."],
    ['Não sei se ele vem ou não.', "I don't know whether he's coming or not.", "I don't know if he's coming or not."],
  ]);
  wrong([
    ['Você pode ficar se ficar quieto.', "You can stay if you're quiet.", "You can stay whether you're quiet."],
    ['Vou ficar se chover.', "I'll stay if it rains.", "I'll stay whether it rains."],
    ['Me ligue se precisar de ajuda.', 'Call me if you need help.', 'Call me whether you need help.'],
    ['Eu iria se pudesse.', "I'd go if I could.", "I'd go whether I could."],
    ['Você se importa se eu me sentar aqui?', 'Do you mind if I sit here?', 'Do you mind whether I sit here?'],
    ['Vou ficar feliz se você vier.', "I'll be happy if you come.", "I'll be happy whether you come."],
    ['O que você diria se eu fosse embora?', 'What would you say if I left?', 'What would you say whether I left?'],
    ['A gente sai se parar de chover.', "We'll go out if it stops raining.", "We'll go out whether it stops raining."],
  ]);
});
