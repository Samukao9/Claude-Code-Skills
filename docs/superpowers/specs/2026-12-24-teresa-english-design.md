# Teresa: app de inglês do A1 ao C2

## Para que serve

Um brasileiro perto do B1, morando e trabalhando nos EUA por temporada, quer chegar à fluência avançada em inglês americano.
Ele já tem quatro gramáticas em PDF e um roteiro de aula escrito por ele: a professora Teresa, com 13 etapas por unidade.
Falta um lugar onde esse roteiro aconteça sozinho: que mostre uma atividade por vez, espere a resposta, corrija do jeito certo, lembre o que ele erra e volte ao ponto exato.

O app funciona se ele abrir, apertar **Continuar** e estudar, sem precisar montar aula, prompt ou cronograma.

## Regras que o app nunca quebra

1. **Uma atividade por vez.** A próxima só aparece depois da resposta. A solução só aparece depois da tentativa: pista, nova tentativa, segunda pista, então a resposta com explicação.
2. **Sem tempo.** Nenhum horário, prazo, meta diária, duração, cronômetro, sequência de dias ou "vence hoje". Quem decide quando começar e parar é o aluno.
3. **Inglês primeiro.** Explicação curta em inglês; português para o que costuma travar brasileiros.
4. **Correção em quatro partes.** Minha frase, correção, alternativa natural em inglês americano, explicação breve. Depois, nova tentativa. Sugestão de estilo é marcada como sugestão.
5. **Origem clara.** Exercício do livro é "do livro"; atividade criada é "da Teresa". Página ausente ou ilegível vira pendência visível.
6. **Pronúncia sem invenção.** O app diz o que o reconhecimento de voz entendeu e deixa o aluno comparar a própria gravação. Nota de sotaque não existe.
7. **Próxima unidade só com autorização.** Um botão explícito, no fim da avaliação.
8. **Os livros são do aluno.** O PDF abre no aparelho dele e não sai de lá. O repositório e a página publicada não contêm página, enunciado nem gabarito dos livros: só números de página, posição dos exercícios e conteúdo original.
9. **Dados pessoais fora do repositório.** Nome, trabalho e interesses ficam no banco privado do artifact.

## Fora do escopo

Conta e login próprios, app nativo, comparação entre alunos, pontos e medalhas, cópia de texto dos livros, nota de pronúncia automática.

## Caminhos considerados

| Caminho | Ganha | Perde |
|---|---|---|
| **Artifact no claude.ai, ES modules sem bundler** (escolhido) | Abre no navegador, sem VPN, privado; IA, voz e banco sem chave de API nem servidor | IA e voz dependem da conta do Claude; precisa de alternativa quando faltam |
| Site próprio (Next.js + API) | Controle total | Exige servidor, chave de API paga e login |
| Um único HTML offline | Zero dependência | Sem IA e sem sincronizar entre aparelhos |

O código roda também como site estático: sem `window.claude`, caem só a IA, a voz do Claude e a sincronização.

## Conteúdo

São 330 unidades em quatro pistas, com a sinalização das estações de esqui americanas:

| Pista | Nível | Unidades | Livro de apoio |
|---|---|---|---|
| Círculo verde | A1–A2 | 116 | *Essential Grammar in Use* (britânico) em ordem, com a unidade equivalente do *Basic Grammar in Use* (americano). As duas últimas não têm par no Essential |
| Quadrado azul | B1–B2 | 142 | *Grammar in Use Intermediate* |
| Diamante preto | C1 | 40 | *Understanding and Using English Grammar* (Azar): os 20 capítulos e o apêndice |
| Diamante duplo | C2 | 32 | Sem livro: criadas pela Teresa e marcadas assim |

Cada unidade é escrita à mão, em texto original, num formato curto (`content/**/*.txt`), e o build valida e compila para JSON.
Do que está escrito saem as 13 etapas: ditado, ordem de palavras, lacunas, shadowing, tradução nos dois sentidos e revisão são derivados das frases-núcleo.

IPA e sílaba tônica vêm do CMUdict no build. Palavra sem pronúncia conhecida quebra o build em vez de sair errada.

Apêndices e exercícios adicionais entram na etapa do livro da unidade que prepara para eles. No Azar, cada unidade aponta um intervalo de páginas e de exercícios do capítulo. O build recusa exercício repetido e parte de livro que ficou sem unidade.

## Como o app decide

- **Resposta fechada:** normaliza maiúsculas, pontuação, aspas e contrações; aceita as alternativas cadastradas; separa erro de digitação de erro de gramática; mostra a diferença palavra por palavra. "Minha resposta também vale" chama a IA ou registra a decisão do aluno.
- **Resposta aberta:** a IA corrige no formato de quatro partes. Sem IA, o aluno confere por uma lista de critérios e pode copiar o texto pronto para levar a uma conversa.
- **Revisão por necessidade.** Cada item guarda força e a contagem de atividades desde a última vez. Erro recente e item esquecido sobem na fila. Nenhuma data participa da conta.
- **Domínio.** "Domino", "preciso reforçar" ou "sem avaliação", por etapa, a partir de tentativas registradas. Resposta com pista vale menos; resposta revelada conta contra; sem evidência suficiente fica "sem avaliação".

## Livro ao lado

O aluno abre o PDF uma vez. O app identifica o livro pelo número de páginas, abre a página certa e recorta o exercício da vez. O recorte do gabarito só fica disponível depois da tentativa. Com IA, o recorte do exercício e o do gabarito vão junto com as respostas e voltam pistas por item; sem IA, o aluno confere no recorte.

## Registro

Unidade, página, etapa, exercício, itens concluídos, vocabulário, erros recorrentes, revisões, pendências e próxima atividade. Salvo no aparelho a cada resposta e sincronizado no banco privado. **Finalizar** gera um texto curto para colar em outra conversa; **Colar um registro** lê esse texto de volta.

Cada unidade tem o seu documento no banco, com respostas, erros e pendências dela, porque o banco aceita até 256 KiB por documento. Um aparelho novo espera o banco por até três segundos antes de abrir a primeira aula, e dois aparelhos se juntam sem apagar nada.

## Interface

- **Mapa de trilhas** como tela inicial: a montanha com as quatro pistas, "você está aqui" e um botão Continuar.
- **Aula** calma: trilho com as 13 etapas, uma atividade no centro, livro ao lado quando há espaço, conversa com a Teresa sem perder o ponto.
- **Tipografia com função:** Overpass, descendente da sinalização de estrada, para a interface em português; Gentium Plus, com fonética completa, para todo inglês estudado.
- Contraste 4.5:1, alvo de toque de 44 px, teclado completo, movimento reduzido, 360 a 1440 px, claro e escuro.

## O que o app não consegue

- Avaliar som por som da pronúncia.
- Garantir voz do Claude em Safari, Firefox e celular: usa a voz do navegador.
- Corrigir texto livre sem IA.
- Provar nível C2: ele registra evidência de uso, não certifica.
