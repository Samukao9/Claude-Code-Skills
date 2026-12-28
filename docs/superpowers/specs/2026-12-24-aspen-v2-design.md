# Aspen, versão 2: desenho

Pedido do dono do app, depois de usar a primeira versão: conferir se todo o conteúdo dos PDFs está mesmo no app, corrigir erros, explicar o porquê de cada regra ("por que eu uso am, por que is, por que are, por que em cada situação"), deixar o visual muito mais bonito e com mais funções, trocar o nome Teresa e ter modo claro e escuro. Ele pediu para não parar em perguntas: as escolhas abaixo são minhas e ele pode vetar qualquer uma.

## O que não muda

As regras pedagógicas da primeira versão continuam: nada de horário, prazo, meta, cronômetro, sequência de dias ou pergunta sobre tempo; uma atividade por vez, com pista antes da solução; 13 etapas por unidade; livro e autoria própria identificados; a unidade seguinte só abre com autorização; nenhum trecho de livro no repositório. O progresso salvo na primeira versão abre na segunda sem perda.

## Nome

Aspen, para o app e para a professora. É cidade de esqui, é nome de gente nos Estados Unidos e é a árvore dourada das montanhas do Oeste. Um bosque de aspens é um organismo só: todas as árvores brotam da mesma raiz. Daí vem a ideia da versão: cada regra tem uma raiz, e quem entende a raiz deduz os galhos. A seção que explica o porquê se chama "A raiz".

- As etiquetas de origem passam a ser "da Aspen" e "do livro".
- A pasta passa de `teresa-english/` para `aspen-english/`.
- As chaves de armazenamento continuam `teresa:*`, e a importação aceita registros e cópias da primeira versão (`REGISTRO DA TERESA`, `{"teresa":1}`), para ninguém perder progresso.

## A raiz: o porquê de cada unidade

Cada uma das 330 unidades ganha uma seção `~why`, em português, com exemplos em inglês:

| Parte | O que responde |
|---|---|
| ideia central | qual é a lógica que gera todas as formas da unidade |
| usos (3 a 6) | qual forma, em que situação, por quê, com exemplo e tradução; e um segundo exemplo guardado para o treino |
| perguntas (3 a 5) | "Por que...?", com a resposta: origem da forma, comparação com o português, o que o ouvido ou o sentido exigem |
| pergunta de bolso | o que perguntar a si mesmo na hora de falar |
| desenho (quando ajuda) | linha do tempo dos verbos ou esquema de lugar |

Onde aparece:

1. Abre a etapa Grammar, antes das ideias.
2. Vira treino: "Qual é a razão?" mostra uma frase nova e pede o motivo da forma; "Explique com suas palavras" pede uma das perguntas antes de mostrar a resposta. As duas entram na memória e voltam na revisão.
3. O botão "A raiz" fica no alto da aula e abre o painel ao lado sem tirar a atividade do lugar. Depois de um erro, a correção oferece o mesmo botão.
4. O Guia reúne as 330 raízes para consulta, com busca por assunto e pelas perguntas "Por que...?".
5. Os pedidos ao Claude levam a ideia central da unidade, para as explicações dele seguirem a mesma lógica.

## Auditoria dos livros

A unidade de contagem é a seção de teoria: cada letra (A, B, C...) das unidades do Essential, do Basic e do Intermediate, e cada quadro numerado do Azar. As posições das letras saem da leitura das margens das páginas e ficam em `content/books/*.json`.

Cada unidade do app declara em `~covers` quais seções ensina, com um rótulo meu e o ponto em que elas aparecem. O build recusa seção sem dono e ponto que não existe. Exercícios, apêndices e exercícios adicionais já tinham essa trava, e um teste confere que cada um deles aparece na etapa do livro de alguma unidade.

Os guias de estudo do Basic e do Intermediate são um diagnóstico impresso. A tela da sondagem abre a página certa de cada um e faz o mesmo papel com perguntas próprias.

As listas de referência dos livros (preposições com verbo, substantivo e adjetivo, phrasal verbs, verbos seguidos de -ing ou to, plurais, incontáveis, grafia, britânico e americano) têm item demais para caber em lições. Elas ficam em "Listas", descritas abaixo.

Na aula, cada ideia da etapa Grammar mostra de qual seção do livro ela vem e abre a página ali. A tela Livros lista tudo: livro, unidade, seção, rótulo e a unidade do app que a ensina.

## Telas e funções novas

- Navegação: Mapa, Aula, Guia, Caderno e Progresso. No alto, busca, tema e ajustes.
- Tema: Automático, Claro e Escuro, no alto e em Ajustes. A escolha vence a do sistema e a do visualizador, é aplicada antes da primeira pintura e viaja com o progresso.
- Tamanho do texto em Ajustes: normal, grande e maior.
- Guia: gramática (as raízes), tempos verbais, verbos irregulares, listas, sons, preposições desenhadas, conversas, palavras, sondagem e livros.
- Tempos verbais: uma grade de tempo por aspecto. Escolhe-se pessoa, verbo e forma (afirmativa, negativa, pergunta) e a frase se monta com as peças coloridas, a linha do tempo e o porquê daquela construção.
- Verbos irregulares: agrupados pelo som, com a razão de cada grupo, e treino.
- Sons: vogais no mapa da boca comparadas com as do português, consoantes por ponto de articulação, palavras, pares para o ouvido.
- Listas: 14 listas com cerca de 1.270 itens, cada uma dividida em grupos que têm a mesma razão. "Depend on" e "rely on" ficam juntos porque os dois se apoiam em algo. Cada grupo tem o porquê, exemplos e treino, e a busca acha qualquer item.
- Sondagem: escolhe-se um dos 27 assuntos e respondem-se até três perguntas por unidade, sem pista. Um erro passa para a unidade seguinte, e dá para parar em qualquer ponto. O resultado mostra o que já está em uso e por onde começar. A sondagem não encerra nem pula unidade, não entra nas estatísticas da aula e não manda erro para o caderno.
- Conversas: as 330 simulações por tema, para praticar qualquer uma sem mexer no ponto de retomada.
- Treinos que não mudam o ponto de retomada: palavras, verbos, sons, porquês.
- Busca geral (tecla `/`): unidades, perguntas "Por que...?", palavras ensinadas, verbos, sons, telas e comandos.
- Passe: cada trecho de pista terminado vira um carimbo.
- Atalhos: 1 a 4 escolhem a opção, `/` abre a busca, `?` mostra a lista.
- Letra miúda do livro: onde a página ou o exercício sai pequeno, um botão ou um toque amplia, e a imagem se move sem levar a página junto.
- Janela baixa: a unidade abre com a paisagem e o nome, e daí em diante cada atividade começa logo abaixo da barra, para a pergunta e as opções caberem na tela.

## Correção e conteúdo

Recusar uma resposta certa é um erro tão grave quanto aceitar uma errada.

- O que vale sempre fica no corretor: contrações, algarismos e números por extenso, `someone` e `somebody`, um `please` a mais, a expressão de tempo e a oração com when, if ou because que mudam de lugar.
- O que depende da frase fica no conteúdo, como resposta alternativa. Quando a unidade precisa de uma estrutura específica, o enunciado diz qual.
- Uma opção errada, ou o lado errado de um par, precisa ser algo que nenhum falante diria naquele contexto. Se alguém diria, o texto traz o registro: formal, informal ou britânico.
- O build recusa unidade sem raiz, seção de livro sem dono, par com dois erros misturados, exemplo errado que o corretor aceitaria, lacuna cuja resposta repete a palavra ao lado e som anunciado que não aparece nas palavras nem na frase da unidade.

## Visual

O lugar é uma estação de esqui americana no começo da neve, quando os aspens ainda estão dourados. O elemento que a pessoa lembra é a montanha: um mapa de pistas ilustrado em que cada unidade é um aspen, sem folhas enquanto está por fazer e dourado quando é encerrada. O bosque inteiro vai ficando dourado com o estudo.

- Letra: National Park, a dos letreiros entalhados em madeira dos parques americanos, para títulos e interface. Gentium Plus para tudo que é inglês de estudo, porque desenha bem o alfabeto fonético.
- Cor: neve `#f5f8fb`, tinta `#14283a`, ouro `#f2b233`, madeira `#5a3520`, vermelho de patrulha `#c0321f`, e as cores oficiais das pistas (verde, azul, preta). No escuro, noite `#0c1722` com janelas acesas e pistas iluminadas.
- Cada pista tem sua hora do dia no cabeçalho da aula: manhã, meio-dia, pôr do sol e noite.
- Placa de madeira só para o ponto atual no mapa e para o nome das pistas. O resto é quieto.
- Movimento: só o teleférico anda sozinho. O resto responde a quem usa. Com movimento reduzido tudo para, inclusive a rolagem que o app faz.
- 360 a 1440 px, os dois temas, teclado, contraste AA e alvos de 44 px.
