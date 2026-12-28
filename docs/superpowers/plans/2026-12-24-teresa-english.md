# Teresa English: plano de implementação

> **Para agentes:** execução nativa, tarefa por tarefa, com `superpowers:executing-plans`. Marque `- [x]` ao concluir e registre desvios na última seção.

**Objetivo:** app de estudo de inglês do A1 ao C2 que abre no navegador, conduz as 13 etapas de cada unidade e guarda o ponto exato.

**Arquitetura:** conteúdo autoral em texto (`content/`) → build que valida e gera JSON (`tools/`) → app em ES modules sem bundler (`app/`). A lógica pura mora em `app/js/core/` e é testada em Node; a interface e a plataforma ficam fora dela.

**Tecnologia:** JavaScript ES2022, `node --test`, CMUdict no build, PDF.js 3.11.174 pelo cdnjs, Playwright para o navegador.

**Spec:** `docs/superpowers/specs/2026-12-24-teresa-english-design.md`

## Restrições globais

- As nove "regras que o app nunca quebra" da spec valem para toda tarefa.
- Nenhum texto, enunciado, página ou gabarito dos livros em `content/`, `app/` ou commits; nenhum dado pessoal.
- Texto de IA, do aluno ou importado entra na tela só por `textContent`.
- Tudo funciona sem `window.claude`, sem microfone e sem `localStorage`; o que faltar some da tela ou explica a alternativa.
- Interface em português; inglês estudado em Gentium Plus; contraste 4.5:1; alvo de 44 px; 360 a 1440 px; claro e escuro.

## Foco de revisão

1. **Fechar a aba no meio de uma atividade e voltar:** abre na mesma atividade, com o que já foi respondido contado.
2. **IA recusada, lenta ou com limite atingido:** a atividade continua respondível e o texto digitado não se perde.
3. **PDF errado, grande ou ilegível:** mensagem diz o que foi reconhecido; a etapa do livro pode virar pendência.
4. **Dois aparelhos com progresso diferente:** a sincronização junta, nunca apaga.
5. **Resposta certa que o cadastro não previu:** "Minha resposta também vale" registra sem punir.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `tools/{parse,validate,pron,build}.mjs` | Ler, validar e compilar `content/` |
| `app/js/core/{check,marks,attempt,memory,progress,session,plan,steps,books,phonetics,markup}.js` | Lógica pura das aulas |
| `app/js/core/prompts.js` | Pedidos à IA e validação das respostas |
| `app/js/core/store.js` | Estado: salvar, juntar aparelhos, exportar |
| `app/js/{platform,data,ai,voice,book}.js` | Recursos do claude.ai, dados, IA, voz, PDF: única porta para cada um |
| `app/js/ui/*.js` | Telas: mapa, aula, atividades, Teresa, progresso, caderno, ajustes |
| `app/css/app.css` | Tokens e estilos |
| `tests/*.test.mjs`, `tests/e2e.cjs` | Unidade e navegador |

## Tarefas

- [x] **1. Mapas dos livros.** `content/books/{ess,bas,int,azar}.json`: página, faixa vertical e recorte do gabarito de cada exercício.
- [x] **2. Motor.** `checkAnswer`, `startAttempt/submit/askHint/reveal/evidence`, `touch/queue`, `record/mastery/registerText/parseRegister/mergeStates`, `buildStep/fromItem/extraPractice`, `annotate/chunk`.
- [x] **3. Build.** `node tools/build.mjs` falha com arquivo e linha na primeira regra quebrada.
- [x] **4. Estado.** `createStore({storage, now, wait, retry, bring})` → `{get, update(fn), subscribe, connect(remote), sync, flush, exportText, importText}`. Testes: sobrevive a `localStorage` ausente; `connect` junta e não apaga; gravação remota uma por vez, com intervalo; a que falha é repetida sozinha, com pausas cada vez maiores.
- [x] **5. IA.** `prompts.js`: `correctionPrompt`, `judgePrompt`, `rolePrompt`, `bookPrompt`, `chatPrompt` e `readCorrection`, `readJudge`, `readBook`. Testes: resposta fora do formato vira erro tratável; texto do aluno entra como dado delimitado.
- [x] **6. Voz e livro.** `voice.js`: `speak(lines, {rate, onLine, onWait})`, `stop`, `listen({onText, onEnd})`, `record`. `book.js`: `open(file)`, `renderCrop(book, page, y0, y1)`.
- [x] **7. Interface.** Mapa, aula com os tipos `question, open, info, transcript, role, say, pair, shadow, readaloud, book`, barra de comandos, conversa lateral, progresso, caderno, ajustes.
- [x] **8. Navegador.** `tests/e2e.cjs` cobre os cinco itens do foco de revisão, 360 a 1440 px, claro e escuro.
- [x] **9. Conteúdo.** Verde g001–g116, azul b001–b142, preto k001–k040, duplo d001–d032. Cada lote passa no build antes do próximo.
- [x] **10. Entrega.** Artifact privado, perfil no banco do artifact, `PROMPT.md`, `README.md`, `content/FORMAT.md`, commit, push e PR rascunho.

## Desvios e descobertas

- O corretor aceitava "Yes, it's." como "Yes, it is."; o validador de conteúdo pegou, e hoje há teste.
- O Azar também ganhou mapa por exercício: 528 exercícios, 150 deles sem gabarito no livro.
- Apêndices e exercícios adicionais dos três livros de Murphy entraram dentro das aulas, em vez de ficar numa área separada.
- O gabarito do Basic começa na página 281 do PDF, e a quantidade de itens de cada exercício foi recontada.
- Sem Claude, a etapa Speaking usa falas escritas na unidade, para a conversa acontecer do mesmo jeito.
- Erros e pendências saíram do documento principal e foram para o documento de cada unidade. Um curso inteiro num documento só passaria do limite do banco.
- A revisão de código achou problemas de ordem de chegada: resposta do Claude depois da troca de atividade, clique duplo em Continuar, aparelho novo que abria antes do banco e unidade que não carregava. Cada um tem um caso em `tests/e2e.cjs`.
- Nove unidades do Basic (16 a 23 e 41) ficaram sem aula até a conferência final. O build passou a recusar parte de livro esquecida.
- Aplicado ao próprio app, o critério da fase 7 do prompt mostrou cinco falhas: gravação repetida só na ação seguinte do aluno, microfone negado que deixava a atividade sem explicação, outro livro da lista aberto sem aviso, Escape que fechava duas coisas de uma vez e aviso espremido em meia tela no celular. Cada uma ganhou um teste.
- A comparação com as definições de tipos do claude.ai mostrou mais cinco falhas: o motivo de um ditado recusado se perdia, as últimas palavras ditadas podiam cair na atividade seguinte, a voz do navegador falava enquanto o microfone fechava ou logo depois de o aluno parar a do Claude, o "não" do aluno ao salvar um arquivo virava erro, e um aparelho sem microfone recebia instrução para liberar permissão. Os substitutos em `tests/voice-claude.test.mjs` seguem essas definições.
