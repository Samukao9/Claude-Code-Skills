# Aspen: inglês do A1 ao C2

App de navegador em que a professora Aspen leva um brasileiro do A1 ao C2 em inglês americano. O curso é um mapa de pistas de esqui com 330 unidades, e cada unidade tem 13 etapas, da gramática à avaliação final. Toda unidade começa pela raiz, que explica por que a língua funciona daquele jeito e quando usar cada forma. O app mostra uma atividade por vez, dá pista antes da solução, corrige e retoma do ponto exato. Quem decide o ritmo é o aluno: não há horário, meta diária nem cronômetro.

## Usar

O app foi feito para rodar como artifact privado no claude.ai, sem instalação. Ali o Claude corrige os textos, faz o outro personagem nas conversas e responde perguntas, e o progresso acompanha a conta em qualquer aparelho. Para criar o seu, rode o build e peça ao Claude Code um artifact com a pasta `aspen-english/app`.

Na primeira vez, abra Ajustes, escreva o seu perfil e abra os seus PDFs. O app reconhece cada livro pelo número de páginas e guarda o arquivo só naquele aparelho. Se o navegador não guardar arquivos, o app avisa e o livro vale para aquela visita. Depois disso, basta apertar Continuar.

As outras telas servem para consultar e praticar sem sair do ponto da aula:

| Tela | O que tem |
|---|---|
| Mapa | as pistas, as unidades e o ponto em que você está |
| Guia | as 330 raízes por assunto, os verbos auxiliares e o *to* com uma bancada para montar frases, tempos verbais, verbos irregulares, 21 listas, sons, preposições desenhadas, conversas, palavras e livros. Ali também ficam a prática livre, para conversar sobre qualquer assunto e corrigir um texto seu, e a sondagem, que mostra o que você já usa e por onde começar |
| Caderno | erros recorrentes, vocabulário encontrado, palavras guardadas e os textos que você escreveu |
| Progresso | o que está dominado em cada etapa, as pendências e o registro para levar a outra conversa |

A correção aceita as respostas equivalentes e a grafia britânica. Uma contração sem apóstrofo ou uma palavra escrita junta demais conta como descuido de escrita: a resposta vale e a forma certa aparece ao lado. Uma maiúscula que faltou também não tira o acerto: o app só diz qual palavra a leva.

A lupa procura no curso inteiro, em português ou inglês: regras, palavras, listas e sons, pelos nomes que os livros e as aulas dão a eles ("verbo to be", "gerúndio", "passado do go"). Uma dúvida escrita inteira traz as páginas mais próximas e pode ir direto à Aspen. O botão ao lado dela troca o modo claro pelo escuro, e o tamanho da letra fica em Ajustes.

## Rodar no computador

Com Node.js 22, dentro de `aspen-english/`:

```bash
npm install
```

```bash
npm run build
```

```bash
npm run serve
```

O endereço é http://localhost:4173. Fora do claude.ai, as respostas fechadas continuam corrigidas, a voz é a do navegador e o progresso fica naquele navegador. A correção de textos dá lugar a uma lista de conferência e a um texto pronto para levar a uma conversa.

## Testar

```bash
npm test
```

```bash
npm run e2e
```

O segundo comando usa o app como um aluno usaria e precisa do Playwright com o Chromium. Quatro variáveis de ambiente são opcionais:

| Variável | Para quê |
|---|---|
| `AXE_DIR` | pasta com o `axe.min.js`; verifica a acessibilidade de cada tela |
| `ASPEN_BOOKS` | pasta com `essential.pdf` e `azar.pdf`; testa a etapa do livro com os arquivos reais |
| `PDFJS_DIR` | cópia do PDF.js 3.11.174; dispensa a internet |
| `DELAY` | atraso, em milissegundos, de cada arquivo de dados; mostra a tela que não avisa que está abrindo |

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| `content/` | unidades, listas de consulta, verbos, sons, pronúncias e mapas dos livros. O formato está em [`content/FORMAT.md`](content/FORMAT.md) |
| `tools/` | valida `content/` e gera `app/data/` |
| `app/js/core/` | as regras das aulas, sem tela, testadas no Node |
| `app/js/ui/` | as telas |
| `app/js/{ai,voice,book,data,platform}.js` | a porta única para Claude, voz, PDF, dados e recursos do claude.ai |
| `tests/` | testes do Node e do navegador |

[`PROMPT.md`](PROMPT.md) é o prompt para o Claude Code recriar ou evoluir o app. Ele traz o contrato pedagógico, o endereço de cada parte dos livros e as falhas das digitalizações. O porquê das decisões está em três specs: a [da primeira versão](../docs/superpowers/specs/2026-12-24-teresa-english-design.md), quando a professora ainda se chamava Teresa, a [da segunda](../docs/superpowers/specs/2026-12-24-aspen-v2-design.md) e a [da terceira](../docs/superpowers/specs/2026-12-25-aspen-v3-design.md).

## Livros

Os PDFs são do aluno. O repositório e o artifact guardam só números de página e a posição dos exercícios, nunca texto, imagem ou gabarito. O texto das unidades é original.

## Limites

- O app mostra o que o reconhecimento de voz entendeu e toca a gravação ao lado do modelo. Ele não dá nota de sotaque.
- O registro diz o que o aluno já usa sem ajuda. Ele não certifica nível.
- As respostas do Claude, a voz, o ditado, o microfone e o uso em dois aparelhos foram testados com substitutos, ainda não no claude.ai. As telas foram vistas no motor do Safari, no tamanho do iPhone, e não num iPhone. Também falta testar com um leitor de tela de verdade.
