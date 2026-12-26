// The pages by name. The planks of the Guide show these names, and the search answers by them.
import { slug } from './find.js';

/** The parts of the Guide: [name, what it is for, what else a learner may call it]. */
export const GUIDE = {
  gramatica: ['Gramática com o porquê', 'Quando usar cada forma, e a razão', 'regras, assuntos, dúvidas'],
  auxiliares: ['Verbos auxiliares', '*Be, do, have, will, can* e o *to*: o trabalho de cada um'],
  tempos: ['Tempos verbais', 'Monte qualquer frase e veja no desenho', 'conjugação, presente, passado e futuro'],
  verbos: ['Verbos irregulares', 'Em famílias, com o motivo de cada uma', 'passado e particípio'],
  listas: ['Listas', 'Falsos amigos, frases prontas, preposições, números e outras'],
  sons: ['Sons', 'Onde fica a língua, e por que confundimos', 'pronúncia, vogais e consoantes'],
  lugares: ['Lugares e caminhos', '*In, on, at* e os outros, desenhados', 'preposições de lugar'],
  conversas: ['Conversas', 'Todas as simulações do curso', 'diálogos'],
  livre: ['Prática livre', 'Converse sobre o que quiser e corrija textos seus', 'conversação, redação'],
  palavras: ['Palavras', 'O vocabulário inteiro, para treinar'],
  sondagem: ['Sondagem', 'O que você já usa, e por onde começar', 'teste de nível'],
  livros: ['Os quatro livros', 'Onde cada seção entra na aula', 'os seus PDFs'],
};
const OTHERS = {
  mapa: ['Mapa', 'As quatro pistas, com todas as unidades'],
  caderno: ['Caderno', 'Seus erros, suas palavras e seus textos'],
  progresso: ['Progresso', 'O que você domina e o que ficou pendente', 'registro para retomar em outro lugar'],
  ajustes: ['Ajustes', 'Modo claro e escuro, letras, voz e seus livros', 'tema, cópia de segurança'],
};

/** Rows for the search. The door of the helpers comes with the rows of the helpers. */
export const pageRows = () => [...Object.entries(GUIDE).filter(([key]) => key !== 'auxiliares').map(([key, x]) => [`guia/${key}`, x]), ...Object.entries(OTHERS)].map(([at, [t, s, a]]) => ({ k: 'page', at, t, s, a }));
export const topicRows = topics => topics.map(x => ({ k: 'topic', at: x.key, t: x.pt, s: x.about, a: x.also }));
export const listRows = lists => lists.flatMap(l => [{ k: 'lists', at: l.key, t: l.name, s: l.lead, a: l.also }, ...l.groups.map(g => ({ k: 'group', at: `${l.key}/${slug(g.name)}`, t: g.name, s: l.name }))]);
