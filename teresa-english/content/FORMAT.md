# Formato das unidades

Cada arquivo `content/<pista>/NN-nome.txt` é um trecho do mapa, com as unidades na ordem em que o aluno as encontra. `npm run build` lê tudo, mostra arquivo e linha do que estiver errado e só grava `app/data/` quando não sobra nenhum erro.

## Escrever uma unidade

1. Copie uma unidade de `content/green/01-present.txt` e troque o cabeçalho. O id tem a letra da pista (`g` verde, `b` azul, `k` diamante preto, `d` diamante duplo) e três algarismos.
2. Escreva as seções com texto original e grafia americana. Toda a unidade usa a mesma cena, e as frases de `~say` alimentam ditado, shadowing, tradução e revisão.
3. Para cada resposta, cadastre as variações que um falante aceitaria. Contrações, negativas curtas, números, pontuação e maiúsculas o corretor já resolve.
4. Rode `npm run build` e corrija até sair `N units in M segments`.
5. Abra a unidade com `npm run serve` e responda como aluno: uma vez certo, uma vez com o erro mais provável.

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
| `~sound` | `use:` ids de `sounds.txt`, `words:` palavras, `line:` frase | `use` e `line` |
| `~role` | `you:`, `they:`, `goal:`, `twist:` e, com `> `, as falas usadas quando não há Claude | os quatro campos e 3 falas |
| `~write` | a tarefa e, com `- `, os critérios | tarefa e 2 critérios |
| `~think` | um pedido por linha | 2 |
| `~test` | perguntas e `open:` com a tarefa final | 3 perguntas e `open` |

Classes de palavra: `noun`, `verb`, `adjective`, `adverb`, `preposition`, `phrase`, `phrasal verb`, `idiom`, `conjunction`, `pronoun`.

## Perguntas

Toda pergunta começa com `? ` e pode terminar com ` || pista || por quê`.

| Tipo | Como escrever |
|---|---|
| Lacuna | `? {It's\|It is} really cold this morning.` Aceita várias lacunas. |
| Escolha | `? These boots __ wet. :: are \| is \| am` A primeira opção é a certa; o app embaralha. |
| Frase inteira | `? [Corrija] She have 30 years. => She's 30. \| She's 30 years old.` |
| Tradução | `? [Diga em inglês] Ele tem 22 anos. => He's 22.` Só esta instrução aceita português antes de `=>`. |
| Ordem | `? [Ponha em ordem] are / the boots / wet => The boots are wet.` As partes precisam formar a primeira resposta. |
| Ortografia | `? [Escreva a forma com -ing] put => putting` Qualquer instrução que comece com `Escreva a forma` exige a grafia exata. |

Outras instruções entre colchetes funcionam como frase inteira: `[Passe para a negativa]`, `[Faça a pergunta]`, `[Reescreva com anything]`.

## O que costuma quebrar o build

- Um `errado` de `~watch` ou de `[Corrija]` que só difere do certo por contração, número, pontuação ou grafia britânica. O corretor aceita os dois, então não há erro para ensinar.
- `{lacuna}` e `__` na mesma pergunta, `{}` vazio ou célula vazia em `~form`.
- Aspas curvas e travessões no inglês.
- Palavra sem pronúncia ou com duas sílabas tônicas principais. Decida em `pronunciation.txt`: `palavra | ARPABET`, ou `palavra | -` para o que não é inglês.
