# Aspen, versão 3: desenho

Pedido do dono do app, com uma foto da tela do iPhone dele: colocar o be, o to e "esses verbos auxiliares", ver se falta alguma coisa, melhorar o visual ainda mais e corrigir erros de funcionamento, se houver. Ele continua preferindo que eu decida e siga: as escolhas abaixo são minhas e ele pode vetar qualquer uma.

As regras das versões anteriores continuam (sem relógio, uma atividade por vez, pista antes da solução, 13 etapas, livro e autoria própria identificados, progresso preservado).

## O aparelho dele

iPhone com 390 por 844 pontos, o app dentro do aplicativo do Claude. A barra do Claude ocupa 95 pontos em cima, então a página tem 390 por 749 e vai até a borda de baixo, onde fica a barra do sistema. Os testes passam a rodar também num navegador da família do Safari (WebKitGTK), nesse tamanho. Ele não é o iOS: voz, reconhecimento de fala e a barra do sistema só se conferem no aparelho.

`viewport-fit=cover` fica de fora, porque no aplicativo do Claude ele põe a página por baixo da barra de cima. A folga para a barra do sistema é um valor fixo, aplicado só no iOS.

## Funcionamento

| Defeito | Decisão |
|---|---|
| O PDF não ficava guardado no Safari em janela privada | guardar os bytes em partes de 4 MB quando o navegador recusa arquivos; dizer quando nada pode ser guardado |
| A barra da etapa ficava escondida atrás do topo | reposicionar quando algo acima muda de altura, enquanto a pessoa não rolar |
| Aviso por cima da resposta, e invisível com uma janela aberta | no celular ele fica sob o topo; com uma janela aberta, dentro dela |
| Mensagens de voz que não serviam para celular | dizer o que o celular pode fazer; falar direto do toque |
| Endereços como `#guia/constructor` quebravam a página | só vale o nome que existe na tabela |
| Sem saída visível da aula no celular | "Mapa" no lugar da marca |

## Verbos auxiliares

Um lugar no Guia para as palavras que fazem a frase funcionar: be, do, have, will, would, can, could, may e might, must, should e o to. O to não é verbo. Ele entra porque trabalha ao lado deles e dá as mesmas dúvidas.

A página de entrada explica por que o inglês precisa de ajudantes. O português põe o tempo e a pessoa na terminação (trabalharíamos). O inglês perdeu as terminações e ficou com quatro formas (work, works, worked, working), então outra palavra vai na frente: we would work.

**A bancada** é a peça principal. A pessoa escolhe quem, o verbo, o ajudante e o que quer fazer (afirmar, negar, perguntar, responder, insistir). As peças se movem: o ajudante passa para a frente do sujeito, e o -s sai de works e pousa em does. Embaixo fica a frase em português, com a terminação que faz o mesmo trabalho em destaque, e uma linha que diz o que aconteceu e por quê. Três verbos bastam: work (regular), eat (irregular) e be, que não chama ajudante nenhum.

**Cada palavra tem uma página**: a ideia, os trabalhos com o motivo, as dúvidas, as formas, como soa na fala rápida, os tropeços comuns, o que muda no britânico, as unidades que a ensinam e perguntas para treinar.

**Ligações**: a busca mostra essas páginas antes das unidades quando se digita be, to, do ou "auxiliar"; a raiz de cada unidade aponta para os ajudantes que ela usa; o cartão de uma palavra tocada na aula leva à página dela.

**Conteúdo** em `content/helpers.txt`, com as mesmas travas das unidades: exemplo errado que o corretor aceitaria, grafia britânica, unidade que não existe e palavra sem pronúncia param o build.

## Visual

Uma ideia organiza a rodada: cada etapa da aula tem um lugar na montanha. Grammar são as raízes do bosque; Vocabulary, as folhas; PDF Exercises, a estante da cabana; Listening, o eco no vale; Speaking, duas pessoas no teleférico; Pronunciation, o ar que sai da boca no frio; Shadowing, dois rastros paralelos; Reading, a janela acesa; Writing, a trilha escrita na neve; Translation, a ponte entre dois picos; Thinking in English, a nuvem no cume; Review, as pegadas que voltam; Final Assessment, a bandeira no alto.

- A chegada em cada etapa mostra a cena inteira. Durante a etapa ela encolhe para a barra de cima, junto com o progresso, que é uma trilha com a pessoa descendo.
- As páginas do Guia, o Caderno, o Progresso e os Ajustes trocam o mesmo horizonte por cenas próprias.
- No celular, a navegação fica acima da barra do sistema, e os espaços entre blocos diminuem.
- Os livros têm capa, situação e botão próprios.
- Só o teleférico se move sozinho. O resto responde a um toque, e quem pede menos movimento não vê nenhum.

## O que faltava no conteúdo

- Listas: falsos amigos; uma palavra em português que são duas em inglês; palavras de pergunta; números, datas, horas e medidas americanas.
- Prática livre: conversar sobre qualquer assunto e receber a correção de um texto próprio, nas quatro partes de sempre.

## Verificação

Testes de unidade para o formato novo, para as frases da bancada e para o treino; casos de navegador para cada defeito e para a seção nova, com axe em claro e escuro; todas as telas vistas a 390 por 749 no motor do Safari.
