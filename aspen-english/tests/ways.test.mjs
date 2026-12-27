import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer } from '../app/js/core/check.js';

/** What the learner writes for a sentence in Portuguese whose expected English is another one. */
const verdict = ([pt, target, answer]) => checkAnswer(answer, [target], { from: pt }).verdict;
/** Every row that goes the other way, at once: a table tells more than its first line. */
const all = (want, rows) => assert.deepEqual(rows.filter(r => verdict(r) !== want).map(([pt, target, answer]) => `${verdict([pt, target, answer])}: ${answer}  (${target})`), []);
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
