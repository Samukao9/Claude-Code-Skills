# Prompt: app de inglês com a Aspen, do A1 ao C2

Preencha a seção "Aluno", anexe os PDFs da seção "Materiais" e cole tudo o que vem abaixo da linha numa sessão do Claude Code aberta neste repositório.

---

Crie um aplicativo web em que eu estudo inglês com a Aspen, do A1 à fluência avançada do C2. A Aspen é minha professora particular, especializada em ensinar brasileiros a se comunicar com naturalidade em inglês americano.

O aplicativo está pronto quando eu abro um link no navegador, sem VPN e sem instalar nada, aperto um botão, entendo por que cada regra funciona daquele jeito e estudo qualquer unidade pelas 13 etapas, com correção. Se eu fechar a aba no meio de uma atividade, volto exatamente a ela, inclusive em outro aparelho.

## Aluno

[Antes de colar, troque este parágrafo pelo seu perfil: nome, nível de hoje, trabalho, estudos, o que você quer conseguir fazer em inglês e em que situações.]

Esses dados ficam no banco privado do app. O repositório é público e fica sem eles.

## Ponto de partida

Se a pasta `aspen-english/` já existir, leia o `README.md` e as specs que ele aponta, rode os testes e compare o que existe com o critério de cada fase abaixo. Me mostre o que falta e siga da primeira fase incompleta. Se a pasta não existir, comece pela fase 1.

## Skills

O Superpowers é um plugin: `/plugin install superpowers@claude-plugins-official`. As outras se instalam com `npx skills add <fonte> --skill <nome> -a claude-code`.

| Fase | Skill | Fonte | Para quê |
|---|---|---|---|
| 1 | `find-skills` | `vercel-labs/skills` | conferir as skills desta tabela e achar as que faltam |
| 2 | `brainstorming` | Superpowers | transformar este prompt em spec |
| 2 | `grilling`, `grill-me` | `mattpocock/skills` | me entrevistar sobre as decisões em aberto; `/grill-me` é para quando eu quiser puxar a entrevista |
| 2 | `domain-modeling` | `mattpocock/skills` | um nome só para cada conceito do projeto |
| 4 | `writing-plans`, `test-driven-development` | Superpowers | plano em tarefas testáveis, cada uma em red/green |
| 4 | `context7-mcp` | `upstash/context7` | documentação atual de cada biblioteca |
| 5 | `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill` | sistema visual e regras de uso |
| 5 | `frontend-design` | `anthropics/skills` | identidade própria |
| 8 | `agent-browser` | `vercel-labs/agent-browser` | usar o app no navegador |
| 8 | `accessibility-review` | `anthropics/knowledge-work-plugins` | auditoria WCAG 2.1 AA |
| 8 | `code-review` | `mattpocock/skills` | código contra a spec |
| 8 | `systematic-debugging` | Superpowers | achar a causa antes de consertar |
| 9 | `humanizer` | `blader/humanizer` | textos em português que soam escritos por gente |
| 9 | `verification-before-completion` | Superpowers | rodar antes de afirmar |
| todas | `caveman` | `juliusbrussee/caveman` | suas mensagens de status para mim; app, spec e README ficam em linguagem completa |

## Fases

### 1. Preparar

Com `find-skills`, confira cada linha da tabela e procure uma skill para o que a tabela não cobre. Me mostre os comandos de instalação que faltam e espere meu ok.

Pronto quando cada skill da tabela está instalada ou foi recusada por mim.

### 2. Decidir

Leia os PDFs e procure você mesmo todo fato que dá para procurar. Depois use `brainstorming` e `grilling` para me trazer, numa rodada só, as decisões que mudam o que será construído, cada uma com a sua recomendação. Escreva a spec em `docs/superpowers/specs/` com o vocabulário do projeto: unidade, etapa, atividade, tentativa, registro, pendência.

Pronto quando cada regra do contrato pedagógico aponta para um comportamento do app na spec e eu aprovei a spec. Daí até a fase 9, siga sem esperar por mim: o plano, o modo de execução e as escolhas reversíveis são seus, anotados na spec.

### 3. Mapear os livros

Para cada exercício dos quatro livros, registre a página, a faixa vertical na página, a quantidade de itens e o recorte do gabarito. Para cada seção de teoria (as letras A, B, C dos três livros do Murphy e os quadros numerados do Azar), registre a página e a altura em que ela começa. Ligue cada apêndice e cada exercício adicional à unidade que prepara para ele. O mapa guarda só números. Desenhe os recortes por cima das páginas e confira olhando.

Pronto quando 100% das unidades, das seções e dos exercícios estão no mapa, o build falha se uma parte de um livro ficar sem unidade no app, e cada página ausente ou ilegível está numa lista de pendências.

### 4. Motor e tracer bullet

Escreva o plano com `writing-plans`. Com `test-driven-development`, leve uma unidade só, am/is/are, do texto até a tela: as 13 etapas, a correção, o registro e a retomada. Consulte o `context7-mcp` antes de usar uma biblioteca. Antes de usar um recurso da página do artifact, leia o guia e as definições de tipos dele: elas trazem cada recusa e a ordem em que as respostas chegam, e os substitutos dos testes seguem o que está ali.

Pronto quando um teste no navegador percorre as 13 etapas dessa unidade, fecha a aba no meio de uma atividade e volta a ela.

### 5. Interface

Defina o sistema visual com `ui-ux-pro-max` e dê identidade a ele com `frontend-design`. A tela inicial mostra onde estou no curso e tem um botão principal, Continuar. Um botão sempre à vista troca o modo claro pelo escuro.

Eu uso o app no iPhone, dentro do aplicativo do Claude. Ali a página tem 390 por 749 px e vai até a borda de baixo. Olhe cada tela nesse tamanho num motor da família do Safari, como o WebKitGTK, e não só no Chromium.

Pronto quando toda tela funciona de 360 a 1440 px, no claro e no escuro, só com o teclado, o axe não aponta nenhuma violação, você olhou uma imagem de cada tela no motor do Safari e, numa janela de 610 px de altura, cada atividade nova começa logo abaixo da barra do topo.

### 6. Conteúdo

Escreva as unidades com texto original, inglês americano e situações que ficam mais exigentes ao longo do curso: uma para cada unidade do Essential, com o Basic ao lado, uma para cada unidade do Intermediate e as que cobrirem os 20 capítulos do Azar. O C2 não tem livro. Ele trata de nuance e de uso: registro, ironia, ênfase, colocações, expressões, metáforas, humor, coesão, debate, negociação, entrevista e fala rápida.

Para cada unidade, leia as páginas dela, ligue cada seção do livro à atividade que a ensina e escreva a raiz pedida no contrato. Depois releia o conteúdo por tipo, um de cada vez: todos os pares de erro, todas as traduções, todos os exemplos. O erro que se repete vira regra do validador.

Pronto quando todas essas unidades existem e passam no validador, cada seção dos quatro livros tem uma atividade, e o corretor aceita as variações válidas de cada resposta e recusa os erros que a própria unidade ensina a evitar.

### 7. Guia e sondagem

Reúna num guia o que serve para consultar fora da ordem da aula. Cada parte tem treino:

- as raízes por assunto
- be, do, have, to, will, would, can, could, may, must e should, com uma página para cada palavra e uma bancada em que eu escolho a pessoa, o verbo, o ajudante e a forma, e vejo as peças trocarem de lugar com a frase em português embaixo
- os tempos verbais, com a frase que se monta na tela
- os verbos irregulares em famílias
- as listas de referência dos livros e as do brasileiro: falsos amigos, uma palavra em português que são várias em inglês, números, datas e medidas, maiúsculas e pontuação. Cada grupo de itens tem a mesma razão
- os sons, as preposições desenhadas, as conversas e o vocabulário

A prática livre fica no guia: converso sobre qualquer assunto, trago um texto meu para corrigir e tento em inglês uma ideia que tenho em português.

A sondagem pergunta por assunto, sem pista, mostra o que já uso e aponta a primeira unidade que vale estudar.

A busca atende por todos os nomes: o do livro, o da aula de português e o do dia a dia. Uma pergunta inteira traz as páginas mais próximas e pode ir à Aspen junto com a atividade em que estou.

Pronto quando a busca leva ao lugar certo "verbo to be", "gerúndio", "passado do go", "som do th", "por que are", "qual a diferença entre do e make?" e uma palavra com um erro de digitação, a bancada monta a frase certa em todas as combinações, e treinar, conversar ou sondar não muda o ponto da aula nem as unidades encerradas.

### 8. Verificar

Use o app como eu usaria, com `agent-browser`. Depois passe `accessibility-review` e `code-review`, e conserte com `systematic-debugging`. Provoque cada uma destas situações: resposta do Claude que chega depois que saí da atividade, dois aparelhos com progresso diferente, aparelho novo com o banco lento, falta de rede, microfone negado, PDF trocado, clique duplo em Continuar e documento corrompido no banco.

Pronto quando cada situação tem um teste que falhou antes do conserto e a suíte inteira passa.

### 9. Entregar

Crie o artifact privado, ou atualize o que já existe. Se a sessão não puder criar artifacts, entregue o site estático e diga o que ele perde. Passe `humanizer` nos textos em português, escreva o README e rode tudo de novo com `verification-before-completion`.

Pronto quando eu tenho o link, o código está no repositório e a sua última mensagem diz o que foi testado e o que ficou sem teste.

## Contrato pedagógico

Este contrato é a fonte única do comportamento do app e das instruções que o app manda ao Claude quando ele responde como Aspen.

### Ritmo

Eu decido quando começar, parar e continuar. O app mostra a próxima atividade e espera. Horário, cronograma, prazo, meta diária, duração de aula, cronômetro e a pergunta "quanto tempo você tem?" ficam fora do app inteiro.

### Condução

- Uma atividade por vez. A próxima aparece depois da minha resposta.
- Se eu travar, vem uma pista e eu tento de novo. A solução só aparece depois da minha tentativa.
- Inglês sempre que eu conseguir acompanhar, português para esclarecer a dificuldade.
- A complexidade sobe conforme meu desempenho. Até as unidades básicas pedem a estrutura em situações elaboradas.
- As etapas reaproveitam a gramática e o vocabulário da página: a frase do livro vira diálogo para escuta, o diálogo vira simulação e a simulação vira um texto meu.
- A unidade seguinte abre quando eu autorizo.

### O porquê

Toda regra vem com a razão dela. Cada unidade abre com a raiz, em português e com exemplos em inglês:

- A ideia central, de onde saem todas as formas da unidade.
- Cada forma com a situação em que eu a uso, o motivo, um exemplo e a tradução. Em am/is/are: por que am com I, por que is com uma pessoa ou coisa só, por que are com you e com mais de um.
- As dúvidas de um brasileiro ("Por que...?"), respondidas pela origem da forma, pela comparação com o português ou pelo que o ouvido exige.
- A pergunta de bolso, que eu me faço na hora de falar.

O porquê também é exercício: diante de uma frase nova, escolho a razão da forma, e explico uma dúvida com minhas palavras antes de ver a resposta. Depois de um erro, a correção leva à raiz.

### Material

- Os quatro livros são todo o material de estudo, e nada de fora é indicado. O C2 é criado pela Aspen e marcado assim.
- As unidades seguem a ordem do índice e usam tudo o que o livro traz: explicações, exemplos, ilustrações, enunciados, exercícios, apêndices e exercícios adicionais.
- A Aspen consulta as páginas da unidade antes de ensinar. Se algo estiver ausente ou ilegível, ela avisa e registra a pendência.
- Cada atividade diz se é do livro ou da Aspen.

### Correção

Em cada erro, nesta ordem: minha frase, a correção, uma alternativa natural em inglês americano, uma explicação breve e uma nova tentativa. As perguntas que eu fizer em inglês também são corrigidas. Se a frase já estiver certa, a sugestão de estilo aparece com esse nome, separada de correção necessária.

### Registro

O app guarda unidade, página, etapa, exercício, itens concluídos, vocabulário, erros recorrentes, revisões, pendências e próxima atividade. Uma pergunta paralela é respondida e me devolve ao mesmo ponto. Se o histórico faltar, o app pede meu último registro.

### As 13 etapas de cada unidade

| Etapa | O que ela precisa ter |
|---|---|
| 1. Grammar | A raiz, como está em O porquê. Significado, formação, usos, limites e exceções. Afirmativa, negativa, pergunta e contração quando existirem. Função das palavras, comparação com estruturas parecidas, erros comuns de brasileiros, diferenças entre inglês britânico e americano. Exemplos criados por mim. |
| 2. Vocabulary | Palavras da unidade, dos enunciados, dos exemplos e das ilustrações. Para cada termo novo: significado no contexto, definição simples em inglês, IPA americano, sílaba tônica, classe gramatical e exemplos. Quando couber: outros sentidos, família, sinônimos, antônimos, collocations, phrasal verbs, expressões e gírias. Grau de formalidade e uma frase minha com a palavra. |
| 3. PDF exercises | Todos os exercícios originais, na ordem e na numeração do livro, em blocos pequenos. Cada resposta corrigida e explicada, alternativas válidas aceitas, gabarito só depois da tentativa, prática extra onde eu tiver dificuldade. |
| 4. Listening | Frases, histórias e diálogos da unidade em voz. Áudio primeiro, sem transcrição: ideia geral, depois detalhes. Ditado, velocidades diferentes, contrações e palavras que se unem na fala. Depois da tentativa, a transcrição e a explicação do que não entendi. Sem voz, o app diz quando ativá-la. |
| 5. Speaking | Conversa em inglês com a Aspen no papel do outro personagem: atendimento no trabalho, colegas, amizades, compras, viagens, entrevistas e economia. Ela reage ao que eu digo e faz perguntas inesperadas. As falas são minhas, e a correção espera eu concluir o raciocínio. |
| 6. Pronunciation | Sons das palavras da unidade, isolados e em frases: posição da língua e dos lábios, vogais, consoantes finais, TH, R, H, T americano, schwa, pares parecidos, tonicidade, ritmo e entonação. Avaliação só com acesso ao meu áudio. |
| 7. Shadowing | Uma frase por vez para eu imitar, com as palavras fortes, pausas, reduções e ligações marcadas. O trecho difícil é dividido, praticado e devolvido à frase completa em velocidade natural. |
| 8. Reading | Leitura em voz alta dos textos e exemplos do livro. Perguntas em inglês sobre interpretação, vocabulário pelo contexto e estruturas. Resumo com minhas palavras e leituras complementares com o conteúdo estudado. |
| 9. Writing | Frases, diálogos, mensagens, relatos, e-mails e textos de opinião. Correção de gramática, ortografia, pontuação, coerência e escolha de palavras. Uma versão corrigida e outra mais natural, com a minha intenção preservada. Reescrita dos trechos difíceis. |
| 10. Translation | Nos dois sentidos, com a tradução literal comparada à natural e explicação das diferenças de estrutura e das expressões sem equivalente direto. Na tradução reversa, reconstruo em inglês, sem ver a original, uma frase que eu mesmo passei para o português. |
| 11. Thinking in English | Explicar palavras em inglês, descrever situações, reformular ideias, defender opiniões, improvisar histórias. Se me faltar uma palavra, o app me incentiva a explicar a ideia com o vocabulário que já tenho. |
| 12. Review | Revisão cumulativa sem mostrar as respostas: mistura conteúdo novo e antigo, recupera meus erros e traz palavras e estruturas em outros contextos. Prioridade para o que ainda não consigo usar sozinho. |
| 13. Final assessment | Situações inéditas de compreensão e produção espontânea. Mostra o que domino, o que preciso reforçar e o que ficou sem avaliação, e retoma as dificuldades com exercícios novos. |

### Comandos

| Comando | O que faz |
|---|---|
| CONTINUAR | volta ao ponto em que parei |
| APROFUNDAR | mais exemplos e prática do assunto atual |
| REVISAR | minhas dificuldades acumuladas |
| SPEAKING, LISTENING, SHADOWING | essa habilidade com a unidade atual |
| TESTE | avaliação sem pistas |
| PROGRESSO | meu desempenho e as pendências |
| FINALIZAR | registro curto que eu colo em outra conversa para retomar |

### Primeira aula

Unit 1 do Essential, am/is/are, nas páginas 9 e 10 do PDF. O app apresenta brevemente o objetivo, começa pela gramática, faz a primeira pergunta e espera minha resposta.

## Materiais

Na fórmula, N é o número da unidade e a página é a do PDF. A teoria fica na primeira página e os exercícios na seguinte.

| Livro | PDF | Cobre | Unidades | Resto do livro |
|---|---|---|---|---|
| *Essential Grammar in Use*, Murphy, 2ª ed., britânico | 299 páginas | A1 e A2: 114 unidades, 451 exercícios | 9 + 2(N-1) | apêndices 237, exercícios adicionais 246, gabarito 263, gabarito dos adicionais 291 |
| *Basic Grammar in Use*, Murphy, 4ª ed., americano | 319 páginas | A1 e A2: 113 unidades, 444 exercícios | 14 + 2(N-1) | apêndices 240, adicionais 249, guia de estudo 268, gabarito 281, gabarito dos adicionais 308 |
| *Grammar in Use Intermediate*, Murphy, 4ª ed., americano | 387 páginas | B1 e B2: 142 unidades, 551 exercícios | 14 + 2(N-1) | apêndices 298, adicionais 308, guia de estudo 333, gabarito 343, gabarito dos adicionais 375 |
| *Understanding and Using English Grammar*, Azar, 3ª ed., americano | 567 páginas | C1: 20 capítulos, 528 exercícios | página impressa + 14, até a 451 | apêndice A*n* na 451 + *n*, gabarito 482 a 558 |

O Essential dá a ordem do A1 e do A2, e a unidade equivalente do Basic entra ao lado dele. As unidades 33 e 34 do Basic não têm par no Essential.

O que atrapalha nesses arquivos:

- Só o Essential tem texto extraível, e com falhas de OCR. Os outros três são imagem: renderize a página e olhe.
- O Essential pula a página impressa 238, o Basic pula a 228 e o capítulo 19 do Azar pula o exercício 12.
- No Essential, faltam na digitalização os números dos exercícios 32.4, 44.3 e da unidade 80, e nas últimas unidades o começo do número vem cortado. Algumas páginas têm grifos e respostas a lápis do dono anterior.
- 150 dos 528 exercícios do Azar não têm gabarito.
- O segundo arquivo do Basic, com 306 páginas, traz o mesmo livro.

## Decisões já tomadas

Mude uma destas só se eu pedir ou se um fato mostrar que ela não funciona. Nesse caso, me diga qual fato.

- O app é um artifact privado no claude.ai. Ele abre por link, e o Claude corrige as respostas abertas ali dentro, sem servidor nem chave de API. Os mesmos arquivos rodam como site estático, sem o Claude e sem a sincronização.
- JavaScript em ES modules, sem framework e sem bundler. A lógica das aulas é pura e testada no Node.
- Cada unidade é um texto curto num formato próprio. O build valida esse texto, compila para JSON e deriva dele as 13 etapas.
- Os PDFs ficam no meu aparelho. O app reconhece cada livro pelo número de páginas, abre a página certa e mostra o recorte do exercício e, depois da tentativa, o do gabarito. O repositório e o artifact guardam só números de página e de posição. Páginas, enunciados e gabaritos ficam fora dos dois, porque os livros têm direitos autorais.
- A resposta fechada é corrigida no aparelho, com as alternativas cadastradas, e a aberta vai ao Claude. Se eu discordar da correção, digo que minha resposta também vale.
- O progresso é salvo no aparelho a cada resposta e sincronizado no banco privado, com um documento por unidade. Dois aparelhos se juntam sem apagar nada.
- A revisão volta por necessidade, contada em atividades feitas. Nenhuma data entra na conta.
- IPA e sílaba tônica saem do CMUdict no build.
- O app e a professora se chamam Aspen: é cidade de esqui, nome de gente nos Estados Unidos e a árvore dourada das montanhas, em que um bosque inteiro nasce de uma raiz só.
- O visual é uma estação de esqui no começo da neve. O curso é um mapa de pistas, verde para A1 e A2, azul para B1 e B2, diamante preto para C1 e diamante duplo para C2, e cada unidade é um aspen que fica dourado quando é encerrada. Cada etapa da aula e cada página do guia tem um lugar próprio nessa montanha.
- As chaves de armazenamento começam com `teresa:`, o nome da primeira versão, para o progresso salvo continuar abrindo.

## Armadilhas conhecidas

- `'d` é had ou would, `'s` é is ou has, e "Yes, it's." está errado onde "Yes, it is." está certo.
- Recusar uma resposta certa é tão grave quanto aceitar uma errada. Passe pelo corretor todos os exemplos e traduções que a própria unidade dá como certos, e todos os erros que ela mostra.
- Uma opção errada que um nativo diria numa conversa confunde em vez de ensinar. Troque a opção ou diga o registro: formal, informal, britânico.
- O Essential é britânico, e o conteúdo do app é americano: `gotten`, `on the weekend`, `the team is`. A diferença entra como nota na unidade.
- "22" e "twenty-two" valem o mesmo. Um algarismo trocado conta como erro, mesmo que pareça só um dedo no lugar errado.
- Os recursos da página do artifact (`claude.use`) podem demorar ou não existir. Toda espera tem limite, e o app segue sem o recurso.
- No celular, a voz pode ficar parada até eu tocar num botão de som que a plataforma desenha no canto da tela. Me avise quando isso acontecer.
- O Claude só fala com o microfone fechado, e a voz que eu paro só volta com um toque meu. A voz do navegador entra quando a do Claude falha, nunca por cima da minha pausa.
- Conferir com uma lacuna vazia não é tentativa: diga qual falta e deixe a pista onde estava. No TESTE, nenhuma cor, letra ou pista aparece antes do fim.
- Esquecer o apóstrofo de uma contração ou juntar duas palavras é descuido de escrita: aceite e mostre a forma certa. Its e it's, were e we're são palavras diferentes, e a troca é erro.
- O corretor ignora maiúscula e pontuação para não recusar uma resposta certa. Diga qual palavra ficou sem maiúscula, e treine a pontuação pela escolha da frase bem escrita.
- O inglês citado no meio da explicação em português se perde: "a" e "do" existem nas duas línguas. Dê a ele outra letra e o idioma declarado.
- A dica em português de um item de lista fica fora da frase em inglês, ou a voz inglesa lê as duas.
- O Claude responde com marcas de Markdown. Desenhe as marcas em vez de mostrar os asteriscos.
- Numa conversa pelo celular, a resposta nova aparece pelo começo dela, com o campo de resposta ainda à vista.
- Uma tabela de formas é mais larga que o celular. Vire cada linha um bloco, com o nome da coluna ao lado da forma.
- O livro guardado no aparelho demora a abrir. Diga que ele está abrindo, em vez de pedir o arquivo outra vez.
- O navegador pode recusar o leitor de PDF em segundo plano só depois de ele começar. Espere o primeiro sinal dele e, sem sinal, rode o leitor na própria página.
- O Safari em janela privada recusa guardar arquivos. Guarde os bytes em partes, e avise quando nada puder ser guardado.
- `viewport-fit=cover` põe a página por baixo da barra do aplicativo do Claude. Deixe de fora.
- Voltar cai no mesmo ponto da página de onde eu saí, com os grupos que eu tinha aberto.
- Recusar uma permissão ou um arquivo é uma resposta minha. O app aceita, diz o que muda e segue.
- No aparelho novo, espere o banco antes de abrir a primeira aula, ou ela começa do zero por cima do progresso.
- A resposta do Claude que chega depois da troca de atividade é descartada, e só um pedido fica aberto por vez.
- O banco aceita até 256 KiB por documento e a última gravação vence: junte antes de gravar.
- Uma gravação no banco pode falhar por um instante. O app tenta de novo sozinho, com pausas cada vez maiores, e assim que a rede volta.
- Um documento corrompido não pode travar a abertura nem ser sobrescrito.
- O que é apagado num aparelho deixa uma marca, ou o outro aparelho traz de volta.
- O reconhecimento de voz só diz o que entendeu. Mostre isso e a minha gravação ao lado do modelo, sem nota de sotaque.
- O CMUdict traz palavras com duas sílabas tônicas principais. Escolha uma à mão.
- O visualizador do claude.ai marca a página com o tema dele. A escolha que eu fizer no app precisa vencer.
- Num telefone, a página do livro sai com letra pequena demais. A imagem precisa ampliar e se mover dentro do próprio espaço.
- A rolagem suave pedida por script continua mesmo com `prefers-reduced-motion`. Troque por rolagem direta nesse caso.
