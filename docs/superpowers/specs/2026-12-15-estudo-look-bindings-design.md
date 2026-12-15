# Site de estudo — Rental Attendant (LOOK Alpine Ski Bindings, manual 2026/27)

## Por que existe

O usuário trabalha como **Rental Attendant** numa loja de aluguel de esqui. Ele precisa entender cada parte do manual técnico de fixações LOOK 2026/27: o que é cada peça, como funciona, como regular e como testar. Também precisa passar na **LOOK Technical Review**: a de Rental (p.81) é a principal e a de Retail (p.80) é um extra.

Ele ainda tem dificuldade com inglês. Por isso o site fica **em inglês**, com as palavras que ele vai ver no trabalho e na prova, e tem **ajuda em português sempre à mão**.

Material: 85 fotos do manual em `estudo-look-bindings/fotos/` (págs. 2–81 e 84–87; faltam a capa e as págs. 82–83). O índice está em `estudo-look-bindings/00-indice.md`.

## Objetivos

1. Explicar o manual inteiro, na ordem dele, em inglês simples, com desenhos e tabelas com os números importantes.
2. Português sob demanda:
   - tocar numa palavra técnica sublinhada mostra o significado em português;
   - cada parágrafo tem um botão **PT** que mostra a tradução logo abaixo;
   - um glossário inglês → português que dá para pesquisar.
3. **Calculadora de regulagem** (págs. 70–71): peso, altura, idade, preferência e comprimento da sola. Mostra cada passo na tabela até chegar ao indicador, ao torque de referência e às faixas de inspeção e de uso.
4. **Treino:**
   - esquiadores sorteados para calcular, com correção passo a passo;
   - simulado da prova Rental (20 questões; passa com 17; as questões 8 a 18 não podem errar);
   - simulado da prova Retail (23 questões; passa com 20; as questões 12 a 17 não podem errar);
   - cartões de revisão que voltam mais cedo quando você erra.
5. Desenhos ilustrativos próprios (SVG): bico, calcanhar, freio, AFD, medida da sola, janela do indicador, caminho na tabela.
6. Painel de progresso que lembra onde parou. Funciona bem no celular.

## Não é

- Não é material oficial da LOOK/Rossignol: sem logotipos. Não substitui o manual nem o treinamento da loja; cada lição diz a página do manual.
- Não serve para avaliar fixação depois de acidente; o próprio manual diz que a tabela não é para isso.

## Seria um fracasso se

- Algum número estiver errado (tabela, torque, faixa, resposta da prova). Todo número vem das fotos, conferido com zoom. Se não der para ler, o site diz "confira no manual, p.X" em vez de chutar.
- O texto em inglês ficar sem ajuda, ou parecer só um muro de texto.

## Restrições

- Página privada de artifact do Claude ("artifact nosso").
- Tudo num arquivo só, para abrir rápido no celular.

## Caminhos considerados

| Caminho | Prós | Contras |
|---|---|---|
| **A. Uma página privada de artifact (escolhido)** | Foi o que o usuário pediu. Privada, abre no celular, nada para instalar. Calculadora, simulado e cartões funcionam dentro dela. | Tudo precisa caber num documento. |
| B. Site estático no repositório (Netlify) | O repositório já gera previews. | Fica público por padrão e o usuário pediu artifact. |
| C. Páginas de texto (Notion/Docs) | Fácil de editar. | Sem calculadora e sem simulado interativo. |

O usuário aprovou a proposta ("bora lá criar o site") e acrescentou: site em inglês com tradutor, desenhos e foco no trabalho de Rental.

## Como o usuário encontra o site

Abas (embaixo, no celular): **Home · Learn · Calculator · Practice · Glossary**.

- **Home:** como usar o site, progresso por capítulo, botão "continuar de onde parei" e o resultado do último simulado.
- **Learn:** capítulos na ordem do manual. Cada lição tem:
  - resumo "In short";
  - explicação com botão PT em cada parágrafo;
  - desenho ou foto;
  - tabela de números;
  - "Words in this lesson" (inglês → português);
  - 3 perguntas rápidas;
  - "Manual p.X".
- **Calculator:** os 5 passos da p.70, um embaixo do outro. A linha e a coluna escolhidas acendem na tabela.
- **Practice:** treino de cálculo, simulado Rental, simulado Retail e cartões. Cada resposta errada explica o porquê e diz a página.
- **Glossary:** todos os termos com busca, em inglês e em português.

## O que fica com quem constrói

- As cores, as fontes e o tamanho das lições seguem as skills de design.
- As perguntas rápidas de cada lição são escritas pelo construtor, com base no texto do manual.
- O progresso fica no armazenamento do próprio artifact, se existir; senão, no navegador.

## Decisões minhas (o usuário pode corrigir)

- O foco é Rental. O conteúdo de Retail entra inteiro, marcado como "Retail" para dar para pular.
- Uso desenhos próprios, não cópia das fotos do manual: a página fica leve e o desenho mostra só o que interessa.
