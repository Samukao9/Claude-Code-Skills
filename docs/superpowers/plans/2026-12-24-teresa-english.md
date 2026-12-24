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
- Interface em português; inglês estudado em Gentium Plus; contraste 4.5:1; alvo de 44 px; 375 a 1440 px; claro e escuro.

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
| `app/js/core/{check,attempt,memory,progress,plan,steps,phonetics,markup}.js` | Lógica pura das aulas |
| `app/js/core/prompts.js` | Pedidos à IA e validação das respostas |
| `app/js/core/store.js` | Estado: salvar, juntar aparelhos, exportar |
| `app/js/{data,ai,voice,book}.js` | Dados, IA, voz, PDF: única porta para cada recurso |
| `app/js/ui/*.js` | Telas: mapa, aula, atividades, Teresa, progresso, caderno, ajustes |
| `app/css/*.css` | Tokens e estilos |
| `tests/*.test.mjs`, `tests/e2e.mjs` | Unidade e navegador |

## Tarefas

- [x] **1. Mapas dos livros.** `content/books/{ess,int,bas}.json`: página, faixa vertical e recorte do gabarito de cada exercício.
- [x] **2. Motor.** `checkAnswer`, `startAttempt/submit/askHint/reveal/evidence`, `touch/queue`, `record/mastery/registerText/parseRegister/mergeStates`, `buildStep/fromItem/extraPractice`, `annotate/chunk`.
- [x] **3. Build.** `node tools/build.mjs` falha com arquivo e linha na primeira regra quebrada.
- [x] **4. Estado.** `createStore({storage, clock})` → `{get, update(fn), subscribe, connect(db, id), exportText, importText}`. Testes: sobrevive a `localStorage` ausente; `connect` junta e não apaga; gravação remota uma por vez, com intervalo.
- [x] **5. IA.** `prompts.js`: `correctionPrompt`, `judgePrompt`, `rolePrompt`, `bookPrompt`, `chatPrompt` e `readCorrection`, `readJudge`, `readBook`. Testes: resposta fora do formato vira erro tratável; texto do aluno entra como dado delimitado.
- [ ] **6. Voz e livro.** `voice.js`: `speak(lines, {rate})`, `stop`, `listen({onPartial})`, `record`. `book.js`: `open(file)`, `renderCrop(book, page, y0, y1)`.
- [ ] **7. Interface.** Mapa, aula com os tipos `question, open, info, transcript, role, say, pair, shadow, readaloud, book`, barra de comandos, conversa lateral, progresso, caderno, ajustes.
- [ ] **8. Navegador.** `tests/e2e.mjs` cobre os cinco itens do foco de revisão, 375 e 1440 px, claro e escuro.
- [ ] **9. Conteúdo.** Verde g001–g116, azul b001–b142, preto k001–k040, duplo d001–d032. Cada lote passa no build antes do próximo.
- [ ] **10. Entrega.** Artifact privado, perfil no banco do artifact, `PROMPT.md`, `README.md`, commit, push e PR rascunho.

## Desvios e descobertas

- O corretor aceitava "Yes, it's." como "Yes, it is."; o validador de conteúdo pegou, e hoje há teste.
