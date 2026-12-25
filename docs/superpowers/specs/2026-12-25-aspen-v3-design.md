# Aspen, versão 3: desenho

Pedido do dono do app, com uma foto da tela do iPhone dele: colocar o be, o to e "esses verbos auxiliares", ver se falta alguma coisa, melhorar o visual ainda mais e corrigir erros de funcionamento, se houver. Ele continua preferindo que eu decida e siga: as escolhas abaixo são minhas e ele pode vetar qualquer uma.

As regras das versões anteriores continuam (sem relógio, uma atividade por vez, pista antes da solução, 13 etapas, livro e autoria própria identificados, progresso preservado).

## O aparelho dele

iPhone com 390 por 844 pontos, o app dentro do aplicativo do Claude. A barra do Claude ocupa 95 pontos em cima, então a página tem 390 por 749 e vai até a borda de baixo, onde fica a barra do sistema. As telas são vistas também num navegador da família do Safari (WebKitGTK), nesse tamanho e em 360 por 640. A suíte automática roda no Chromium. Nenhum dos dois é o iOS: voz, reconhecimento de fala e a barra do sistema só se conferem no aparelho.

`viewport-fit=cover` fica de fora, porque no aplicativo do Claude ele põe a página por baixo da barra de cima. A folga para a barra do sistema é um valor fixo, aplicado só no iOS.

## Verbos auxiliares

Um lugar no Guia para as palavras que fazem a frase funcionar. São onze páginas: be, do, have, to, will, would, can, could, may (com might), must (com have to) e should. O to não é verbo. Ele entra porque trabalha ao lado deles e dá as mesmas dúvidas.

A página de entrada explica por que o inglês precisa de ajudantes. O português põe o tempo e a pessoa na terminação (trabalharíamos). O inglês perdeu as terminações e ficou com quatro formas (work, works, worked, working), então outra palavra vai na frente: we would work.

**A bancada** é a peça principal. Os ajudantes passam em cadeiras de teleférico, dezessete ao todo, e a pessoa escolhe quem fala, o verbo, a cadeira e a forma da frase. As peças se movem: o ajudante passa para a frente do sujeito, e o -s sai de works e pousa em does. Embaixo fica a frase em português, com a terminação que faz o mesmo trabalho em destaque, e uma linha que diz o que aconteceu e por quê. Três verbos bastam: work (regular), eat (irregular) e be, que não chama ajudante nenhum no presente e no passado simples.

**Cada palavra tem uma página**: a ideia, os trabalhos com o motivo, as dúvidas, as formas, como soa na fala rápida, os tropeços comuns, o que muda no britânico, as unidades que a ensinam e perguntas para treinar.

**Ligações**: a busca mostra essas páginas antes das unidades quando se digita be, to, do ou "auxiliar"; a raiz de cada unidade aponta para os ajudantes que ela usa; o cartão de uma palavra tocada na aula leva à página dela.

O conteúdo fica em `content/helpers.txt`, com as mesmas travas das unidades: exemplo errado que o corretor aceitaria, grafia britânica, unidade que não existe e palavra sem pronúncia param o build.

## O que faltava no conteúdo

- Sete listas novas, 967 itens: falsos amigos nos dois sentidos, um verbo em português que são vários em inglês, uma palavra que são várias, palavras de pergunta, números com datas, horas e medidas americanas, frases prontas, e maiúsculas e pontuação. São 21 listas agora, em seis prateleiras. Cada lista abre por grupos, porque inteira ela fica comprida demais para um celular.
- Prática livre: 14 conversas prontas, um assunto escolhido pela pessoa com um amigo, alguém do contra ou um entrevistador, um texto próprio corrigido para amigos, trabalho ou situação formal, e uma ideia em português que a pessoa tenta em inglês antes de ver como um americano diria. Sem o Claude, a conversa segue falas fixas e a correção vira lista de conferência.

O corretor ignora maiúscula e pontuação de propósito, então nada no curso ensinava onde elas entram. A lista nova treina isso pela escolha da frase bem escrita, e uma resposta digitada sem a maiúscula continua certa, com um aviso de quais palavras a levam.

A pista de um item de lista é em português, fica separada da frase em inglês e nunca é lida em voz alta.

## Visual

Uma ideia organiza a rodada: cada etapa da aula tem um lugar na montanha.

| Etapa | Lugar |
|---|---|
| Grammar | as raízes do bosque |
| Vocabulary | o galho carregado de folhas |
| PDF Exercises | a cabana com a estante |
| Listening | o sino |
| Speaking | duas pessoas no teleférico |
| Pronunciation | o ar que sai da boca no frio |
| Shadowing | dois esquiadores no mesmo rastro |
| Reading | a leitura ao lado da fogueira |
| Writing | a trilha escrita na neve |
| Translation | a ponte entre dois morros |
| Thinking in English | o pico acima das nuvens |
| Review | a raposa que volta pelas pegadas |
| Final Assessment | a bandeira no cume |

- A primeira atividade de uma etapa mostra a cena inteira. As seguintes guardam só uma faixa, para a atividade caber na tela. A pessoa desce esquiando pela borda do cartão conforme avança.
- As páginas de fora da aula também têm lugar próprio, e as placas do Guia mostram uma janela pequena de cada um. A base das colinas se dissolve na neve da página, sem borda.
- O mapa mostra uma pista por vez, escolhida numa trave de madeira. No celular, os trechos são paradas da descida.
- No celular, a barra de cima da aula leva de volta ao mapa e abre a raiz, o livro e a busca. Embaixo, a aula é o botão dourado do meio.
- A correção é uma folha para ler, e só o título dela tem cor.
- Uma tabela de formas que não cabe na tela vira blocos, com o nome da coluna ao lado de cada forma. A pista e a resposta de cada lacuna ficam debaixo dela.
- Só o teleférico se move sozinho. O resto responde a um toque, e quem pede menos movimento não vê nenhum.

## O inglês dentro do português

As explicações são em português e citam inglês o tempo todo: "por que am com I". Sem marca, o "a" e o "do" das duas línguas se confundem, e o leitor de tela lê tudo com sotaque de português. O build marca cada palavra, frase ou terminação em inglês, e a página a desenha com a letra do inglês e o idioma declarado. Um exemplo em português vai entre aspas. As palavras das listas são inglês em qualquer lugar; as poucas que existem nas duas línguas têm uma regra cada, com frases de teste. As frases fixas da tela levam a marca à mão, e a suíte acusa um asterisco que apareça na página.

## Busca

A busca achava itens, e não os lugares: "pontuação", "gerúndio" e "tempos verbais" não davam em nada, e uma dúvida escrita inteira também não.

- As páginas, os 27 assuntos, as 21 listas, os grupos de cada lista e os sons respondem pelo nome e pelos nomes que os livros e as aulas dão a eles. "Verbo to be" abre a página de be, e "som do th", a do TH.
- As palavrinhas de uma pergunta não contam. "Do" é verbo em "do e make" e palavrinha em "passado do go".
- Quem pergunta "por que" recebe primeiro as dúvidas respondidas.
- Sem nenhum resultado com todas as palavras, vêm os que têm as mais raras. Uma palavra de seis letras ou mais com uma letra trocada ainda é encontrada.
- A última linha manda a pergunta à Aspen, com a página ou a atividade em que a pessoa está. Numa atividade aberta, ela responde com pista.

## Funcionamento

| Defeito | Decisão |
|---|---|
| "Conferir" com a lacuna vazia fazia a pista sumir | conferir sem resposta não é tentativa e não muda nada |
| Lacunas preenchidas pela metade eram pintadas de certo ou errado, até no TESTE | cor só depois de uma tentativa inteira; no TESTE, só no fim |
| Uma contração sem apóstrofo ou uma palavra junta contava como erro de gramática | vale como certa, com a forma escrita ao lado; its e it's, were e we're continuam erro |
| 32 tabelas mais largas que o celular | blocos, como em Visual |
| Asteriscos crus nas respostas do Claude | as marcas são desenhadas |
| "Responder" ficava atrás da barra; a resposta longa abria no fim | cada fala entra em vista pelo começo |
| Uma cena aberta pelo Guia dizia ao Claude a unidade errada | o pedido leva a unidade da atividade |
| Voltar levava ao topo da página | volta ao mesmo ponto, inclusive nas listas abertas |
| O PDF não ficava guardado no Safari em janela privada | guardar os bytes em partes de 4 MB quando o navegador recusa arquivos; dizer quando nada pode ser guardado |
| O livro guardado era pedido de novo enquanto abria | "Abrindo", e "Tentar de novo" quando o leitor não carrega |
| Onde o navegador recusa o leitor em segundo plano, o livro nunca abria | o leitor roda na própria página |
| Com a conexão lenta, a busca ficava em branco enquanto carregava; sem rede, tocar numa palavra dos resultados não fazia nada | "Abrindo a busca", e o arquivo começa a vir quando o campo recebe o foco; a palavra abre sua janela na hora, com "Tentar de novo" se não carregar |
| A barra da etapa ficava escondida atrás do topo | reposicionar quando algo acima muda de altura, enquanto a pessoa não rolar |
| Aviso por cima da resposta, e invisível com uma janela aberta | no celular ele fica sob o topo; com uma janela aberta, dentro dela |
| Mensagens de voz que não serviam para celular | dizer o que o celular pode fazer; falar direto do toque |
| Endereços como `#guia/constructor` quebravam a página | só vale o nome que existe na tabela |
| Um ponto salvo com etapa desconhecida abria a aula vazia | a unidade abre do começo |

O progresso do Guia, das listas, da bancada e da prática livre fica em documentos próprios, para o documento principal não chegar ao limite do banco.

## Verificação

Testes de unidade para o formato novo, as frases da bancada, as listas, a prática livre e a marca do inglês. Cada defeito da tabela tem um teste: os da correção, da voz e do ponto salvo são de unidade, os outros rodam no navegador. O axe passa em cada tipo de tela, no claro e no escuro, no celular e no computador. Uma passada à parte abriu 508 páginas uma por uma, com todas as dobras abertas: as 330 unidades do Guia, as 21 listas, as páginas dos auxiliares e as demais. Sobraram três avisos de alvo coberto, todos de botões rolados para baixo do topo. As telas foram olhadas no motor do Safari, no tamanho do aparelho dele.
