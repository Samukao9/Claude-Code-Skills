# Formato das unidades

Cada arquivo `content/<pista>/NN-nome.txt` é um trecho do mapa, com as unidades na ordem em que o aluno as encontra. `npm run build` lê tudo, mostra arquivo e linha do que estiver errado e só grava `app/data/` quando não sobra nenhum erro.

## Escrever uma unidade

1. Copie uma unidade de `content/green/01-present.txt` e troque o cabeçalho. O id tem a letra da pista (`g` verde, `b` azul, `k` diamante preto, `d` diamante duplo) e três algarismos.
2. Escreva as seções com texto original e grafia americana. Toda a unidade usa a mesma cena, e as frases de `~say` alimentam ditado, shadowing, tradução e revisão.
3. Para cada resposta, cadastre as variações que um falante aceitaria. O corretor já resolve contrações, negativas curtas, números, pontuação, maiúsculas, a troca entre someone e somebody, um please a mais e a frase que muda de lugar a expressão de tempo ou a oração com when, if ou because.
4. Feche com `~covers`, que diz qual atividade ensina cada seção do livro, e com `~why`, o porquê das formas.
5. Rode `npm run build` e corrija até sair `N units in M segments`.
6. Abra a unidade com `npm run serve` e responda como aluno: uma vez certo, uma vez com o erro mais provável.

## Cabeçalho

```
@ The present: be and now | O presente: ser, estar e o agora
// O build ignora esta linha.

# g001 | A1 | am, is, are
refs: ess 1; bas 1
pt: ser e estar no presente
goal: Say who you are and describe people, places and problems right now.
scene: Your first morning at the rental shop. Everything is new, and the line is long.
```

A linha com `@` abre o arquivo e dá nome ao trecho. `refs` liga a unidade aos livros:

| Livro | Exemplo | O que aponta |
|---|---|---|
| Essential, Basic, Intermediate | `ess 1`, `bas 1`, `int 3` | a unidade inteira, com seus exercícios, apêndices e exercícios adicionais |
| Azar | `azar c2 p13-19 e1-9` | capítulo, páginas impressas e exercícios; no apêndice, a página leva A: `azar c21 pA18-A20 e18-20` |

Uma unidade sem livro fica sem `refs`. O build acusa exercício repetido, exercício fora da página e parte de livro que ficou sem unidade.

## Seções

| Seção | O que vai em cada linha | Mínimo |
|---|---|---|
| `~teach` | `ideia em inglês \|\| esclarecimento em português`, seguida das perguntas sobre ela | 3 ideias, cada uma com pergunta |
| `~form` | células separadas por ` \| `; a primeira linha é o título das colunas e `{...}` vira lacuna | opcional |
| `~watch` | `errado => certo \| outro certo :: por quê` | 2 |
| `~usuk` | texto livre sobre americano e britânico; só aqui a grafia britânica passa | opcional |
| `~say` | `frase com {alvo} \| tradução == outra forma válida` | 6 |
| `~words` | `palavra \| classe \| definição \| português \| exemplo com {palavra} \| extras` | 5 |
| `~talk Título` | `Nome: fala` e depois as perguntas | 5 falas e 2 perguntas |
| `~read Título` | o texto e depois as perguntas; linha em branco separa parágrafos | texto e 2 perguntas |
| `~sound` | `use:` ids de `sounds.txt`, `words:` palavras, `line:` frase. Cada som de `use` precisa aparecer nas palavras ou na frase | `use` e `line` |
| `~role` | `you:`, `they:`, `goal:`, `twist:` e, com `> `, as falas usadas quando não há Claude | os quatro campos e 3 falas |
| `~write` | a tarefa e, com `- `, os critérios | tarefa e 2 critérios |
| `~think` | um pedido por linha | 2 |
| `~test` | perguntas e `open:` com a tarefa final | 3 perguntas e `open` |
| `~covers` | `seção do livro \| o que ela ensina \| onde a unidade ensina isso` | uma linha por seção das `refs` |
| `~why` | a ideia central, os usos, as dúvidas e a pergunta de bolso | ver abaixo |

Classes de palavra: `noun`, `verb`, `adjective`, `adverb`, `preposition`, `phrase`, `phrasal verb`, `idiom`, `conjunction`, `pronoun`.

## O porquê

`~why` alimenta a raiz da unidade: a primeira ideia da etapa Grammar, o botão "Por que é assim?" de cada correção, o guia, a busca e o treino de porquês.

```
~why
A ideia por trás de todas as formas. Uma linha em branco abre outro parágrafo.
draw: legenda do desenho :: now ; box -5 -3 last week ; bar -2 0 this week
places: in, on, at
= am | o sujeito é I | Am existe só para I. | {I'm} ready. | Estou pronto. | {I'm} from Recife.
? Por que I'm hungry, e não I have hunger? || O inglês descreve o estado da pessoa.
! Quem é o sujeito: I, um só, ou you e mais de um?
```

| Linha | O que é |
|---|---|
| texto solto | a ideia central, com pelo menos um parágrafo |
| `draw:` | linha do tempo, opcional. Marcas: `now`, `dot 2`, `dots -4,-3,-2`, `aim 3`, `bar -2 0`, `wave -1 1`, `link -3 0`, `box -5 -3`, cada uma com um nome opcional. As posições vão de -6 a 6 |
| `places:` | preposições que têm desenho em `app/js/ui/places.js`, opcional |
| `=` | `forma \| quando \| por quê \| exemplo com {forma} \| tradução \| outro exemplo`. O "quando" completa a frase "Uso quando" e não se repete na unidade. O último exemplo é opcional e entra só no treino |
| `?` | uma dúvida que termina em ponto de interrogação, `\|\|` e a resposta |
| `!` | a pergunta que o aluno faz a si mesmo na hora de falar. Uma por unidade |

Em `~covers`, a primeira parte é a seção: `ess 1A`, `bas 1B`, `int 13A` ou `azar 1-2`. A última aponta para uma ou mais atividades: `t1` (ideia 1 de `~teach`), `x1` (erro de `~watch`), `w1` (uso de `~why`), `q1` (dúvida de `~why`), `form`, `usuk`, `words`, `talk`, `read`, `say`, e `pdf` quando a seção só tem exercícios. O build recusa seção sem dono.

## O inglês dentro do português

Numa explicação em português, escreva o inglês solto e o exemplo em português entre aspas retas: `O do some, e "você trabalha" continua igual.` O build acha as palavras inglesas e grava em `app/data/` a frase com asteriscos em volta delas: `O *do* some`. A página desenha esses trechos na letra do inglês e avisa o leitor de tela que a língua mudou.

Letras e sons também são marcados: `troque o T por um toque`. Entre aspas ficam como estão: `o "th" de think`.

Depois do build, leia em `app/data/` o que você escreveu. Se uma marca saiu errada, use a medida mais estreita que resolva:

| O que aconteceu | O que fazer |
|---|---|
| Só esta frase saiu errada: `perde o d: use to` | Asteriscos na própria frase: `perde o d: *use to*`. A marca escrita à mão vence, e o resto da frase continua automático. |
| Um trecho português usa palavras que em outro lugar são inglesas: `fazer home office` | Linha `trecho:` em `tongues.txt`, com os trechos separados por `\|`. Uma palavra sozinha só conta quando é o texto inteiro. |
| Uma palavra portuguesa sai em inglês em qualquer frase | Linha `pt:`. |
| Uma palavra inglesa que nenhum dicionário tem | Linha `en:`. |
| A palavra existe nas duas línguas | `encostada:` se basta uma palavra inglesa ao lado; `cercada:` se precisa de uma de cada lado; `listada:` se vale também na ponta de uma lista de verbos. |

`do`, `a`, `no`, `as`, `me`, `for`, `some`, `use` e `come` têm regras próprias em `tools/tongue.mjs`, e cada regra tem a sua frase em `tests/tongue.test.mjs`. Ao mudar uma lista ou uma regra, compare `app/data/` antes e depois: uma palavra a mais em `pt:` pode apagar marcas certas em outra unidade.

As frases que o código monta, como as da bancada em `app/js/core/helpers.js`, e os avisos fixos das telas levam os asteriscos à mão. A página desenha com `mixed`, e `unmarked` tira as marcas de tudo que vira dado, rótulo para leitor de tela, cópia ou pedido ao Claude.

## Perguntas

Toda pergunta começa com `? ` e pode terminar com ` || pista || por quê`.

| Tipo | Como escrever |
|---|---|
| Lacuna | `? {It's\|It is} really cold this morning.` Aceita várias lacunas. |
| Escolha | `? These boots __ wet. :: are \| is \| am` A primeira opção é a certa; o app embaralha. Com duas lacunas, cada opção traz as duas palavras separadas por vírgula e espaço: `? __ sun warms __ snow. :: the, the \| a, the \| -, a`. O hífen é a lacuna que não leva palavra nenhuma, e a página o mostra como "(nada)". |
| Frase inteira | `? [Corrija] She have 30 years. => She's 30. \| She's 30 years old.` |
| Tradução | `? [Diga em inglês] Ele tem 22 anos. => He's 22.` Só esta instrução aceita português antes de `=>`. |
| Ordem | `? [Ponha em ordem] are / the boots / wet => The boots are wet.` As partes precisam formar a primeira resposta. |
| Ortografia | `? [Escreva a forma com -ing] put => putting` Qualquer instrução que comece com `Escreva a forma` exige a grafia exata. |

Outras instruções entre colchetes funcionam como frase inteira: `[Passe para a negativa]`, `[Faça a pergunta]`, `[Reescreva com anything]`.

Uma tradução que aceita vários caminhos e quer um só leva a pista entre parênteses no fim: `Ela mora aqui há dez anos. (for)`. Sem a pista, cadastre todos os caminhos.

### Mais de uma resposta certa

Recusar uma resposta certa é defeito. Antes de escrever a única resposta, procure sinônimos, outra ordem das palavras e a forma que o americano também usa.

| Onde | Como escrever |
|---|---|
| Lacuna | `The snow {starts\|begins} at five.` A primeira opção é a que o app mostra. |
| Frase inteira, `~watch` e depois de `==` | As chaves valem nas respostas: `=> He {came\|got} {back\|home} late. \| He returned late.` são cinco respostas. |
| Tradução das frases de `~say` | Tudo que a lacuna aceita já vale na frase inteira. Depois de `==` vão as outras maneiras de dizer. Elas também contam em "Complete a frase": uma palavra que deixa a frase inteira certa volta como inglês certo, sem contar a tentativa. |
| Cartões de `~words` | O exercício "Que palavra é esta?" mostra o exemplo com a lacuna. Escreva com til todo sinônimo que cabe ali: `The crowd {disappeared\|~vanished}.` Fica de fora o que pediria outro artigo (*a lawyer*, mas *an attorney*). |

O til abre uma opção que é inglês certo e não é a forma em treino: `They {have sold\|~sold} the house.` numa unidade de present perfect. Na lacuna, o app responde "Também é inglês certo", não conta a tentativa e pede a outra forma. Na frase inteira, ela é aceita. O til fica dentro das chaves e nunca na primeira opção. Há dois outros usos: no exemplo de `~words`, os sinônimos que servem ali, porque o exercício pede a palavra da unidade (`I'm {afraid\|~scared} of heights.`), e em "Ponha em ordem", no começo da frase, uma ordem certa que não é a que a unidade treina (`=> They sold it at the market on Friday. \| ~They sold it on Friday at the market.`).

O app já resolve sozinho, e a resposta não se repete por causa disso:

- em qualquer resposta: contrações, pontuação, maiúsculas, números, grafia britânica, *someone* e *somebody*, e a grafia da fala (*gonna*, *wanna*, *gotta*), que é aceita com a forma escrita ao lado. Uma expressão de tempo (*yesterday*, *in five minutes*) ou uma oração com *if* e *when* abre ou fecha cada frase, e também cada oração depois de vírgula e *and*, *but*, *or* ou *so*;
- numa tradução e na resposta a uma pergunta sobre o texto: *that* a mais ou a menos antes de um sujeito, *that* no lugar de *who* ou *which*, *kids* e *children*, *movie* e *film*, *I have* e *I've got*, *all my* e *all of my*, *don't need to* e *don't have to*, a partícula de um phrasal verb antes ou depois do objeto (*turn off the light*, *turn the light off*), *both* e *all* antes ou depois do primeiro auxiliar (*we both are*, *we are both*) e os outros pares de `app/js/core/alike.js`. Com "esse" ou "isso" no português valem *this* e *that*; com "vou fazer", valem *will* e *be going to*; com "só" ou "apenas", valem *only* e *just*.

## O guia

| Arquivo | O que vai em cada linha |
|---|---|
| `verbs.txt` | `= família \| por quê` e, abaixo dela, `go went gone \| ir`. Uma barra separa duas formas do mesmo tempo, a americana primeiro |
| `places.txt` | `in \| dentro de \| The boots are {in} the box. \| As botas estão na caixa.` |
| `tenses.txt` | `# past-simple \| passado simples \| g011 b005` e as linhas `when:`, `why:`, `draw:` e `ex:` |
| `topics.txt` | `formas \| Verbo + -ing ou to \| a forma do segundo verbo \| g050-g053 \| gerúndio, infinitivo`. Toda unidade entra em um assunto, e só em um. O último campo, opcional, traz os outros nomes do assunto, para a busca |
| `sounds.txt` | os sons, com os pares que os brasileiros confundem. A linha `also:` traz os outros nomes do som: `r caipira, r retroflexo` |
| `lists/*.txt` | as listas de consulta |
| `shelves.txt` | `Verbos \| estado subjuntivo formas-curtas`. Cada linha é uma prateleira do catálogo, na ordem em que aparece. Toda lista fica em uma prateleira, e só em uma |
| `helpers.txt` | as páginas de be, do, have, to e dos modais |
| `free.txt` | as conversas da prática livre |
| `books/*.json` | o que existe em cada livro e em que página, sem o texto dele. `study` lista as partes do guia de estudo impresso (nome, página, altura na página) e os assuntos de `topics.txt` a que cada uma leva. As outras chaves estão em [Livros](#livros) |

### Livros

O PDF fica no aparelho do aluno. O mapa diz onde cada coisa está nele, em frações da largura e da altura da página medida.

| Chave | O que diz |
|---|---|
| `pages`, `page` | quantas páginas o PDF tem e o tamanho delas em pontos. É por essas duas medidas que o app reconhece o livro |
| `copies` | outros PDFs do mesmo livro: quantas páginas, o tamanho do papel e onde a página medida cai nele. `at` diz em que página e altura começa cada uma, quando não é uma por folha |
| `units` | por unidade: `p` são as páginas da explicação e dos exercícios, `s` as alturas das seções e `ex` os exercícios, com o número de itens (`items`), a faixa da página (`y0`, `y1`) e os pedaços do gabarito (`key`, cada um `[página, x0, y0, x1, y1]`) |
| `ex`, `extra` | os exercícios de um livro sem unidades e os adicionais. `crop` traz as faixas de página e `at`, quando existe, o lugar de cada item, para mostrar só o bloco da vez. Um exercício de ligar duas colunas fica sem `at`, porque precisa aparecer inteiro. Um exercício cuja segunda parte volta a contar do 1 entra duas vezes, com `part`. `after` é a unidade em que o adicional aparece |
| `appendix` | os apêndices, com as páginas e as unidades que os citam |

`items: 0` é um exercício de resposta aberta: o aluno recebe um campo só. Os pedaços do gabarito seguem a ordem do livro, e dois exercícios vizinhos dividem a mesma borda, que passa entre duas linhas. Os testes de `books.test.mjs` recusam o contrário.

### Listas

Uma lista junta itens que obedecem ao mesmo porquê:

```
# plurais | Plurais que fogem da regra | Uma ou duas frases sobre a lista. | g065 b067 k007

= A vogal de dentro muda | O porquê deste grupo.
foot, {feet} | pé | My {feet} hurt. | Meus pés doem.
louse, {lice} | piolho
oxygen | oxigênio
```

A parte entre chaves vira a lacuna do treino. Sem frase, a lacuna sai do próprio item, e sem chaves o item fica só para leitura. Dentro das chaves, `|` sem espaços separa respostas válidas: `{to snow|snowing}`. O treino mostra a tradução desde o começo, e com ela à vista cada palavra que também estaria certa na lacuna precisa estar entre as chaves. A primeira é a que o app ensina, em inglês americano; as outras podem ser britânicas.

Quando a frase sozinha deixa dúvida sobre a palavra, a pista vai entre parênteses logo depois da lacuna. O app a mostra separada da frase, e a voz não a lê. Se as pistas estão em português, o cabeçalho da lista termina em `| pt`:

```
# numeros | Números, datas, horas e medidas | Uma ou duas frases sobre a lista. | g038 b094 | pt

= Treze ou trinta | O porquê deste grupo.
thirteen | treze | We need {thirteen} (13) helmets. | Precisamos de treze capacetes.
```

Um algarismo na pista pede a resposta por extenso. Quem escreve "13" recebe um aviso e tenta de novo sem perder a tentativa.

A linha `~also`, logo abaixo do cabeçalho, dá os outros nomes da lista, separados por vírgula: `~also falsos cognatos, false friends, *false cognates*`. A busca responde por eles.

A linha `~exact`, no mesmo lugar, diz que o assunto da lista é a grafia, como nos plurais. O treino dela recusa o deslize que os outros treinos aceitam com aviso, como *stoped* no lugar de *stopped*.

O corretor ignora maiúscula e pontuação, para não recusar uma resposta certa por causa delas. Por isso um item que ensina a escrever leva, num quinto campo, os jeitos errados separados por ` / `, e o treino vira uma escolha entre as frases:

```
Monday | segunda-feira | We open on {Monday}. | Abrimos na segunda. | We open on monday.
```

As frases erradas têm as mesmas letras da certa. O build recusa a que muda uma palavra.

### Verbos auxiliares

`helpers.txt` começa pela porta, a página que explica o que é um ajudante, e segue com uma página por palavra. `~why`, `~form`, `~watch` e `~usuk` têm o mesmo formato das unidades, e `//` abre um comentário.

```
@ Verbos auxiliares | Uma frase sobre o assunto.
~why
...
~pairs
will | would | I {will} help you. | I {would} help you. | O que muda da primeira para a segunda.
~bridge
trabalh{aria} | {would} work | would

# be | be | am, is, are, was, were | I'm, she's, isn't | ser, estar | g001 g002
job: O que a palavra faz na frase.
~why
...
~weak
was | wəz | She {was} at work. | a vogal encolhe, e a força vai para work
~quiz
? [Corrija] Is very late. => It's very late. || Quem está na cadeira do sujeito? || Para a hora, o sujeito é it.
```

| Linha | O que é |
|---|---|
| `#` | `chave \| nome \| formas \| contrações, ou - \| sentido em português \| unidades que a ensinam`. A chave é o endereço da página |
| `job:` | o trabalho da palavra, em uma frase |
| `~weak` | `palavra \| som em IPA \| frase com {palavra} \| quando ela soa assim` |
| `~quiz` | perguntas do mesmo formato das unidades. Aqui a pista é obrigatória |
| `~pairs` | `perto \| longe \| frase com {uma} \| a mesma frase com {a outra} \| o que muda`. Só na porta |
| `~bridge` | `português {marcado} \| English {marked} \| ajudante da bancada` (as chaves de `app/js/core/helpers.js`). Só na porta |

Cada palavra precisa de `~why`, `~form`, `~weak`, `~watch` e `~quiz`.

### Prática livre

`free.txt` tem as conversas que não pertencem a nenhuma unidade. `#` abre uma cena pronta. `@` abre um parceiro para o assunto que o aluno escrever, e o objetivo dele leva `{subject}` no lugar desse assunto.

```
# rental | No balcão da loja | Atender quem chega, medir, explicar e resolver
they: Casey, a customer who has never skied and is a little nervous
you: the person at the rental counter
goal: Find out what Casey needs, explain how it works and calm them down.
twist: One of the boots hurts, and Casey wants to give up before even trying.
- Hi! I have a reservation, I think. It's my first time on skis, so where do I start?
```

Os quatro campos são obrigatórios. As linhas com `- `, cinco no mínimo, são o que a pessoa diz quando não há Claude, então cada uma precisa fazer sentido depois de qualquer resposta.

### Sondagem

A Sondagem não tem arquivo próprio: ela sorteia uma frase de `~say`, uma pergunta de `~teach` e um par de `~watch` de cada unidade do assunto.

## O que costuma quebrar o build

- Um `errado` de `~watch` ou de `[Corrija]` que só difere do certo por contração, número, pontuação ou grafia britânica. O corretor aceita os dois, então não há erro para ensinar.
- Dois erros na mesma linha de `~watch`, separados por `|`. Cada linha ensina um erro.
- Lacuna cuja resposta repete a palavra ao lado: `We {have to be} be there` ensina a escrever o verbo duas vezes.
- `{lacuna}` e `__` na mesma pergunta, `{}` vazio ou célula vazia em `~form`.
- Aspas curvas e travessões no inglês.
- Ponto ou vírgula depois de fechar aspas em inglês, `He said "no".`, e dois pontos-finais seguidos, `at {9 p.m.}.`. O americano escreve `He said "no."`. A alternativa errada de uma escolha e o lado errado de `~watch` podem errar isso de propósito.
- Som anunciado em `use:` que não está nas palavras nem na frase de `~sound`.
- Um pedido com o relógio correndo, como `Give a two-minute speech` ou `You have ten minutes to...`. Nada no curso tem tempo marcado.
- Asterisco sem par ou num campo que a página não desenha, como uma frase em inglês. Em `tongues.txt`, palavra repetida, lista que não existe, ou a falta de uma palavra que o curso diz nas duas línguas: `usa` virou inglês no dia em que uma resposta passou a aceitar `in the USA`.
- Palavra sem pronúncia ou com duas sílabas tônicas principais. Decida em `pronunciation.txt`: `palavra | ARPABET`, ou `palavra | -` para o que não é inglês. Uma linha resolve a palavra e as formas regulares dela (`record, records | R EH1 K ER0 D | R IH0 K AO1 R D | verbo: gravar | substantivo: registro, recorde`): as formas tiram o final da primeira. Quem tem duas leituras diz quando se usa cada uma, e a nota começa pela classe (`verbo`, `substantivo`, `adjetivo`) quando é ela que decide: o cartão de vocabulário mostra a leitura da classe dele. `+ week|end` marca onde uma palavra composta se divide, para o sinal da sílaba forte cair no começo da segunda parte.
- Par de `sounds.txt` que não ensina nada: as duas palavras soam iguais ou, em um som de tonicidade, têm a força na mesma sílaba.

## O que só a leitura pega

O build confere a forma. Antes de fechar a unidade, leia o texto em voz alta com estas perguntas:

- Um americano diria a opção errada da escolha, ou o lado errado de `~watch`? Se diria, a questão pune quem sabe inglês. Troque por um erro de verdade ou ponha o registro entre parênteses no fim: `The reason is because I was tired. (in careful writing)`.
- O vocabulário é americano? `pants`, `faucet`, `mailman`, `close to the station`. O britânico mora em `~usuk` e em `lists/10-british.txt`.
- O particípio de get é `gotten`. `Have got` fica para posse e obrigação.
- Time, empresa, banco e governo levam verbo no singular: `The team is tired.`
- O exemplo obedece à regra que a própria unidade ensina?
