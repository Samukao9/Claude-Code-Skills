// Site chapters in manual order (map of the manual contents, p.2).
const c = (n, en, pt) => ({ n, title: { en, pt } });

export const CHAPTERS = [
  c(1, 'Start here', 'Comece aqui'),
  c(2, 'Boots and inspection', 'Botas e inspeção'),
  c(3, 'Tools and mounting', 'Ferramentas e montagem'),
  c(4, 'Boot and binding adjustment', 'Ajuste de bota e fixação'),
  c(5, 'À la carte bindings', 'Fixações à la carte (loja)'),
  c(6, 'Race', 'Corrida'),
  c(7, 'System and rental bindings', 'Fixações de sistema e aluguel'),
  c(8, 'Touring', 'Touring'),
  c(9, 'Rental and demo rules', 'Regras de aluguel e demo'),
  c(10, 'Indicator settings and dispatch', 'Indicador e entrega ao cliente'),
  c(11, 'Inspection and testing', 'Inspeção e testes'),
  c(12, 'Maintenance', 'Manutenção'),
  c(13, 'Release setting', 'Regulagem de soltura'),
  c(14, 'Customer and paperwork', 'Cliente e papelada'),
  c(15, 'Technical Reviews', 'Provas técnicas'),
  c(16, 'Quick reference', 'Referência rápida'),
];
