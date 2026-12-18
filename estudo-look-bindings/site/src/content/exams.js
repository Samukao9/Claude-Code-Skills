// LOOK Technical Reviews 2026/27 (manual pp.80-81), transcribed from the photos.
import { computeSetting } from '../lib/release.js';

const o = (en, pt = en) => ({ en, pt });
const ftIn = (ft, inch) => ft * 12 + inch;
const fmtH = inches => `${Math.floor(inches / 12)}'${inches % 12}"`;
const m = inches => (inches * 2.54 / 100).toFixed(2).replace('.', ',');
const kg = lb => Math.round(lb * 0.4536);

function why(calc) {
  const r = computeSetting(calc);
  return {
    en: r.steps.slice(0, 4).map(s => `${s.n}) ${s.en}`).join(' '),
    pt: r.steps.slice(0, 4).map(s => `${s.n}) ${s.pt}`).join(' '),
    es: r.steps.slice(0, 4).map(s => `${s.n}) ${s.es}`).join(' '),
  };
}

// Rental wording: "Skier weight 146 lbs., height 5' 11", Release Preference II, age 22, boot sole length 352 mm."
function rentalCalc(n, [lb, ft, inch, pref, age, bsl], options, answer, note) {
  const calc = { lb, inches: ftIn(ft, inch), pref, age, bsl };
  const h = fmtH(calc.inches);
  return {
    n, page: 81, calc, answer, options: options.map(x => o(x)),
    q: {
      en: `Skier weight ${lb} lbs., height ${h}, Release Preference ${pref}, age ${age}, boot sole length ${bsl} mm. The indicator value is:${note ? ` (${note})` : ''}`,
      pt: `Esquiador de ${lb} lb (${kg(lb)} kg), altura ${h} (${m(calc.inches)} m), preferência ${pref}, ${age} anos, sola de ${bsl} mm. Qual é o valor do indicador?${note ? ' (Nota: até 48 lb, desce no máximo 1 linha.)' : ''}`,
      es: `Esquiador de ${lb} lb (${kg(lb)} kg), altura ${h} (${m(calc.inches)} m), preferencia ${pref}, ${age} años, suela de ${bsl} mm. ¿Cuál es el valor del indicador?${note ? ' (Nota: hasta 48 lb, baja como máximo 1 fila.)' : ''}`,
    },
    why: why(calc),
  };
}

// Retail wording: "Skier weight is 180 lbs, height is 5'10", age of 40, release preference III with a sole length of 313mm."
function retailCalc(n, [lb, ft, inch, pref, age, bsl], options, answer, note) {
  const calc = { lb, inches: ftIn(ft, inch), pref, age, bsl };
  const h = fmtH(calc.inches);
  return {
    n, page: 80, calc, answer, options: options.map(x => o(x)),
    q: {
      en: `Skier weight is ${lb} lbs, height is ${h}, age of ${age}, release preference ${pref} with a sole length of ${bsl}mm. The correct indicator value is:${note ? ` (${note})` : ''}`,
      pt: `Esquiador de ${lb} lb (${kg(lb)} kg), altura ${h} (${m(calc.inches)} m), ${age} anos, preferência ${pref}, sola de ${bsl} mm. Qual é o valor correto do indicador?${note ? ' (Nota: abaixo de 48 lb, desce no máximo 1 linha.)' : ''}`,
      es: `Esquiador de ${lb} lb (${kg(lb)} kg), altura ${h} (${m(calc.inches)} m), ${age} años, preferencia ${pref}, suela de ${bsl} mm. ¿Cuál es el valor correcto del indicador?${note ? ' (Nota: con menos de 48 lb, baja como máximo 1 fila.)' : ''}`,
    },
    why: why(calc),
  };
}

const RENTAL = {
  id: 'rental',
  title: o('Rental Technical Review', 'Prova técnica de Rental (aluguel)'),
  page: 81,
  passMin: 17,
  critical: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
  intro: o(
    'For rental technicians who set indicators or dispatch rental equipment. 20 questions: you need 17 right, and questions 8 to 18 must ALL be right. The real review is online at techtraining.rossignol.com (ask your manager for the Shop ID and password). If you passed the Retail review, you do not need this one.',
    'Para técnicos de aluguel que regulam indicadores ou entregam equipamento. 20 questões: precisa acertar 17, e as questões 8 a 18 têm que estar TODAS certas. A prova de verdade é online em techtraining.rossignol.com (peça ao gerente o Shop ID e a senha). Quem passou na de Retail não precisa fazer esta.'),
  questions: [
    { n: 1, page: 12, answer: 2,
      q: o('Which boot sole is compatible with the Kid 4 GW Rent System?', 'Qual sola de bota é compatível com o Kid 4 GW Rent System?'),
      options: [o('Adult ISO 5355 only', 'Só adulto ISO 5355'), o('Childrens ISO 5355 only', 'Só infantil ISO 5355'), o('Adult and childrens 5355 and GW soles', 'Adulto e infantil 5355 e solas GW')],
      why: o('In the compatibility table (p.12), Kid 4 GW & Rent Sys has an X in all four columns: children ISO 5355 "C", adult ISO 5355 "A", GripWalk junior and GripWalk adult.', 'Na tabela de compatibilidade (p.12), o Kid 4 GW & Rent Sys tem X nas quatro colunas: ISO 5355 infantil "C", ISO 5355 adulto "A", GripWalk júnior e GripWalk adulto.') },
    { n: 2, page: 12, answer: 0,
      q: o('Which boot soles are compatible with an NX 12 Konect GW Rent System?', 'Quais solas são compatíveis com o NX 12 Konect GW Rent System?'),
      options: [o('ISO 5355 A (Adult) and ISO 23223 A (Adult) soles', 'Solas ISO 5355 A (adulto) e ISO 23223 A (adulto)'), o("Children's ISO 5355 sole only", 'Só sola infantil ISO 5355'), o("Adult and Children's ISO 5355 sole", 'Sola ISO 5355 adulto e infantil')],
      why: o('p.12: NX 12 Konect GW / GW Rent Sys is marked for adult alpine (ISO 5355 "A") and GripWalk adult (ISO 23223 "A") only. No children soles.', 'p.12: o NX 12 Konect GW / GW Rent Sys aceita só alpino adulto (ISO 5355 "A") e GripWalk adulto (ISO 23223 "A"). Nada de sola infantil.') },
    { n: 3, page: 10, answer: 3,
      q: o('A low grade thermoplast (TP) boot can be identified by', 'Uma bota de termoplástico de baixa qualidade (TP) pode ser identificada por'),
      options: [o('A "milky" appearance', 'Aparência "leitosa"'), o('The ability to permanently indent the material with your fingernail', 'Dá para marcar o material para sempre com a unha'), o('Failure of a clean versus lubricated test', 'Reprova no teste limpo × lubrificado'), o('All of the above', 'Todas as anteriores')],
      why: o('p.10: boots with a milky look that can be permanently indented with a fingernail are unacceptable (low-grade thermoplast) and will not comply with a Clean vs. Lubricated Test.', 'p.10: bota com aspecto leitoso que fica marcada com a unha é inaceitável (termoplástico de baixa qualidade) e não passa no teste limpo × lubrificado.') },
    { n: 4, page: 10, answer: 1,
      q: o('If the boot fails the visual inspections, you should', 'Se a bota reprovar na inspeção visual, você deve'),
      options: [o('Lubricate and dispatch', 'Lubrificar e entregar'), o("Don't use the boot", 'Não usar a bota')],
      why: o('p.10: if the boots do not meet the inspections, they should be replaced. Never lubricate a bad boot to make it pass.', 'p.10: se a bota não passa na inspeção, tem que ser trocada. Nunca lubrifique uma bota ruim para ela passar.') },
    { n: 5, page: 34, answer: 1,
      q: o('When adjusting the forward pressure on a Look NX 12 GW Konect binding', 'Ao ajustar a pressão frontal numa fixação Look NX 12 GW Konect'),
      options: [o('The indicator is near the middle of the window', 'O indicador fica perto do meio da janela'), o('The indicator should not extend outside of the horseshoe shaped housing', 'O indicador não pode sair para fora da peça em forma de ferradura')],
      why: o('p.34: NX Konect is OK when the forward pressure indicator (the end of the metal stud) does not extend outside of the horseshoe shaped housing on the rear of the binding.', 'p.34: no NX Konect está certo quando o indicador de pressão frontal (a ponta do pino de metal) não passa para fora da peça em forma de ferradura atrás da fixação.') },
    { n: 6, page: 69, answer: 2,
      q: o('The Release Preference decision should be made by?', 'Quem deve decidir a preferência de soltura (Release Preference)?'),
      options: [o('The technician', 'O técnico'), o("The skier's agent", 'O representante do esquiador'), o('The skier', 'O esquiador')],
      why: o('p.69: the skier chooses the Release Preference. The technician explains the options; the skier decides.', 'p.69: quem escolhe é o esquiador. O técnico explica as opções; o esquiador decide.') },
    { n: 7, page: 70, answer: 0,
      q: o('Only use a Rossignol Group Binding Adjustment Chart dated September 2026.', 'Só use a tabela de regulagem do Grupo Rossignol com data de setembro de 2026.'),
      options: [o('True', 'Verdadeiro'), o('False', 'Falso')],
      why: o("p.70: do not use any other chart to adjust Rossignol Group bindings; this chart is effective September 2026. Only use the most current chart (the one in this year's manual).", 'p.70: não use outra tabela para regular fixações do Grupo Rossignol; esta vale a partir de setembro de 2026. Use sempre a mais atual (a do manual deste ano).') },
    rentalCalc(8, [146, 5, 11, 'II', 22, 352], ['3', '4', '5'], 1),
    rentalCalc(9, [136, 4, 9, 'I', 18, 295], ['2.5', '3', '3.5'], 1),
    rentalCalc(10, [150, 6, 0, 'II', 52, 320], ['5', '6', '7'], 0),
    rentalCalc(11, [110, 5, 2, 'II', 40, 268], ['5.5', '6', '6.5'], 0),
    rentalCalc(12, [32, 3, 6, 'I', 3, 230], ['1', '1.5', '.75'], 2),
    rentalCalc(13, [170, 6, 0, 'II', 50, 285], ['5', '6', '7'], 1),
    rentalCalc(14, [45, 4, 0, 'III', 9, 260], ['1.25', '1.5', '2'], 0, 'note: skiers ≤ 48 lbs, max increase 1 row'),
    rentalCalc(15, [175, 5, 9, 'II', 28, 285], ['6', '6.5', '7'], 2),
    rentalCalc(16, [180, 6, 5, 'III', 54, 320], ['7', '8', '8.5'], 0),
    rentalCalc(17, [58, 3, 8, 'III', 9, 265], ['2.5', '3', '3.5'], 0),
    rentalCalc(18, [150, 5, 4, 'II', 58, 300], ['5', '4.5', '4'], 1),
    { n: 19, page: 72, answer: 2,
      q: o('The discretionary settings section of the manual deals with', 'A seção de regulagem discricionária do manual trata de'),
      options: [o('Skiers with special concerns with normal settings', 'Esquiadores com preocupações especiais com a regulagem normal'), o('Skiers who request higher settings', 'Esquiadores que pedem regulagem mais alta'), o('A and B', 'A e B')],
      why: o('p.72: discretionary settings are for skiers with special concerns or who were not satisfied with the normal setting. They may choose lower (-I) or higher (III+) settings.', 'p.72: a regulagem discricionária é para quem tem preocupações especiais ou não ficou satisfeito com a regulagem normal. Pode escolher mais baixo (-I) ou mais alto (III+).') },
    { n: 20, page: 74, answer: 3,
      q: o('When the customer is given the ski equipment, be sure to', 'Ao entregar o equipamento ao cliente, não esqueça de'),
      options: [o('Show the indicator value on the form and binding', 'Mostrar o valor do indicador na ficha e na fixação'), o('Demonstrate how the binding works and discuss warnings', 'Mostrar como a fixação funciona e falar dos avisos'), o('Give a copy of the completed and signed rental ticket', 'Entregar a cópia da ficha de aluguel preenchida e assinada'), o('A, B, and C', 'A, B e C')],
      why: o('p.74: at pickup give the instructions, a copy of the signed ticket, and show how the binding works and the warnings (p.75). All three.', 'p.74: na retirada entregue as instruções e a cópia da ficha assinada, e mostre como a fixação funciona e os avisos (p.75). As três coisas.') },
  ],
};

const RETAIL = {
  id: 'retail',
  title: o('Retail Technical Review', 'Prova técnica de Retail (loja)'),
  page: 80,
  passMin: 20,
  critical: [12, 13, 14, 15, 16, 17],
  intro: o(
    'The Retail review: 23 questions. You need 20 right, and questions 12 to 17 must ALL be right. If you complete the Retail review, you do not need the Rental review.',
    'A prova de Retail: 23 questões. Precisa acertar 20, e as questões 12 a 17 têm que estar TODAS certas. Quem faz a de Retail não precisa fazer a de Rental.'),
  questions: [
    { n: 1, page: 3, answer: 1,
      q: o('The acknowledgement received after a technician has successfully completed the Technical Review is valid for', 'O comprovante que o técnico recebe depois de passar na prova vale por'),
      options: [o('One year', 'Um ano'), o('Two seasons', 'Duas temporadas'), o('Three seasons', 'Três temporadas')],
      why: o('p.3: the technical review acknowledgement is valid for two seasons (until September 30).', 'p.3: o comprovante vale por duas temporadas (até 30 de setembro).') },
    { n: 2, page: 3, answer: 0,
      q: o('Completing the Technical Review is one of the requirements of the Indemnification Program.', 'Fazer a prova técnica é um dos requisitos do programa de indenização.'),
      options: [o('True', 'Verdadeiro'), o('False', 'Falso')],
      why: o('p.3: "Completing the Technical Review is one of the requirements of the Rossignol Group Alpine Ski Bindings Indemnification Program." Anyone who mounts, adjusts, inspects, tests or dispatches LOOK bindings must have passed it.', 'p.3: "Fazer a prova técnica é um dos requisitos do programa de indenização." Quem monta, regula, inspeciona, testa ou entrega fixações LOOK precisa ter passado nela.') },
    { n: 3, page: 10, answer: 2,
      q: o('If during the visual inspection, the boot is questionable, you should', 'Se na inspeção visual a bota parecer duvidosa, você deve'),
      options: [o('Adjust and dispatch the product', 'Regular e entregar'), o('Replace the boot', 'Trocar a bota'), o('Perform a clean versus lubricated test', 'Fazer o teste limpo × lubrificado')],
      why: o('p.10: if the boot is questionable in any of the inspections, perform a "Clean vs. Lubricated Test" (p.65). (If it clearly fails, replace it.)', 'p.10: se a bota está duvidosa em alguma inspeção, faça o teste "limpo × lubrificado" (p.65). (Se reprovar de vez, troque a bota.)') },
    { n: 4, page: 60, answer: 1,
      q: o('A complete test of a ski/boot/binding system is necessary', 'Um teste completo do conjunto esqui/bota/fixação é necessário'),
      options: [o('Only on used equipment', 'Só em equipamento usado'), o('Any time an adjustment is made to the system that may change the performance of the system', 'Sempre que for feito um ajuste que possa mudar o funcionamento do conjunto'), o('Only when requested by the customer', 'Só quando o cliente pede'), o('All of the above', 'Todas as anteriores')],
      why: o('p.60: test the system any time an adjustment is made to the ski/binding/boot system that may change how it performs.', 'p.60: teste o conjunto sempre que fizer um ajuste no esqui/fixação/bota que possa mudar o funcionamento.') },
    { n: 5, page: 12, answer: 2,
      q: o('A LOOK alpine binding marked with ISO 23223 A is compatible with which boot sole type(s)', 'Uma fixação LOOK marcada ISO 23223 A aceita quais solas'),
      options: [o('ISO 23223 Adult only', 'Só ISO 23223 adulto'), o('ISO 9523 Adult and Child', 'ISO 9523 adulto e infantil'), o('ISO 23223 Adult and ISO 5355 Adult', 'ISO 23223 adulto e ISO 5355 adulto')],
      why: o('p.12 markings table: a GripWalk "A" binding takes ISO 5355 A and GripWalk ISO 23223 A boots.', 'Tabela de marcações da p.12: fixação GripWalk "A" aceita botas ISO 5355 A e GripWalk ISO 23223 A.') },
    { n: 6, page: 12, answer: 2,
      q: o('A LOOK alpine binding marked with ISO 23223 CA is compatible with which boot sole type(s)', 'Uma fixação LOOK marcada ISO 23223 CA aceita quais solas'),
      options: [o('ISO 23223 Junior only', 'Só ISO 23223 júnior'), o('ISO 23223 Adult only', 'Só ISO 23223 adulto'), o('ISO 23223 and ISO 5355 Adult and Junior', 'ISO 23223 e ISO 5355, adulto e júnior')],
      why: o('p.12 markings table: a GripWalk "CA" binding takes all four: ISO 5355 A and C, GripWalk A and C.', 'Tabela de marcações da p.12: fixação GripWalk "CA" aceita as quatro: ISO 5355 A e C, GripWalk A e C.') },
    { n: 7, page: 65, answer: 3,
      q: o('A Clean vs Lubricated Test', 'O teste limpo × lubrificado'),
      options: [o('Determines the boot/binding compatibility', 'Mostra se bota e fixação são compatíveis'), o('Shows the effects of contamination of the boot sole', 'Mostra o efeito de sujeira na sola'), o('Is a diagnostic test', 'É um teste de diagnóstico'), o('All of the above', 'Todas as anteriores')],
      why: o('p.65: it is a diagnostic test that determines if a boot is compatible with the binding as a system, and it shows the effects of contamination and/or soft shell materials.', 'p.65: é um teste de diagnóstico que mostra se a bota é compatível com a fixação e mostra o efeito de sujeira e/ou de plástico mole.') },
    { n: 8, page: 15, answer: 0,
      q: o('After installing a binding on the ski, visually inspect that', 'Depois de montar a fixação no esqui, confira visualmente que'),
      options: [o('The binding is seated flush on the top of the ski on ALL SIDES.', 'A fixação está bem assentada no esqui, sem folga, em TODOS os lados.'), o('The correct drill bit dimension was used', 'Foi usada a broca certa'), o('The boot is compatible with the binding', 'A bota é compatível com a fixação')],
      why: o('p.15: visually inspect that the binding is seated flush to the top of the ski on ALL SIDES. There should be no gaps between the binding base and the ski.', 'p.15: confira que a fixação está encostada no esqui em TODOS os lados. Não pode haver folga entre a base da fixação e o esqui.') },
    { n: 9, page: 18, answer: 3,
      q: o('When inspecting a binding mounted on a ski, the brake should', 'Ao inspecionar uma fixação montada, o freio deve'),
      options: [o('Extend completely', 'Abrir por completo'), o('Extend at least 30mm below the base of the ski', 'Descer pelo menos 30 mm abaixo da base do esqui'), o('Work freely and easily', 'Funcionar solto e fácil'), o('All of the above', 'Todas as anteriores')],
      why: o('p.18: the brake fully extends, works freely, and easily lifts the ski off the table; the brake arms extend at least 30 mm below the base of the ski.', 'p.18: o freio abre por completo, funciona solto e levanta o esqui da mesa com facilidade; os braços descem pelo menos 30 mm abaixo da base.') },
    { n: 10, page: 74, answer: 1,
      q: o('It is required to record and save the information specified on pg 74', 'É obrigatório anotar e guardar as informações da p.74'),
      options: [o('Once per season, per customer', 'Uma vez por temporada, por cliente'), o('Every time a boot/binding system is serviced', 'Toda vez que um conjunto bota/fixação passa por serviço'), o('Only when new products are serviced', 'Só quando o produto é novo')],
      why: o('p.74: record the information every time you service a boot/binding system and keep it at least 5 years (or the statute of limitations, if longer).', 'p.74: anote toda vez que fizer serviço num conjunto bota/fixação e guarde por pelo menos 5 anos (ou o prazo legal, se for maior).') },
    retailCalc(11, [180, 5, 10, 'III', 40, 313], ['8', '6', '7'], 2),
    retailCalc(12, [127, 5, 4, 'III', 23, 276], ['6', '7', '8'], 1),
    retailCalc(13, [170, 5, 9, 'II', 57, 323], ['5', '6', '6.5'], 0),
    retailCalc(14, [45, 4, 0, 'III', 9, 260], ['2', '1.5', '1.25'], 2, 'Note: skiers <48 lbs, max increase 1 row'),
    retailCalc(15, [38, 3, 0, 'I', 3, 200], ['.75', '1'], 0),
    retailCalc(16, [185, 5, 9, 'III', 29, 295], ['9.5', '6.5', '8'], 2),
    retailCalc(17, [107, 5, 3, 'I', 18, 266], ['5.5', '4.5', '3.5'], 2),
    { n: 18, page: 71, answer: 2, torque: { bsl: 323, indicator: 6, ask: 'inspection', kind: 'twist' },
      q: o('For use when testing: with a sole length of 323mm and an indicator value of 6, what is the Inspection Range in twist?', 'Para o teste: sola de 323 mm e indicador 6. Qual é a faixa de inspeção na torção (twist)?'),
      options: [o('58-78 Nm'), o('43-78 Nm'), o('50-67 Nm')],
      why: o('323 mm is column 6. In column 6 the value 6 is on row L (reference twist 58 Nm). Inspection = one row above (K, 50) and one below (M, 67): 50-67 Nm.', '323 mm é a coluna 6. Na coluna 6 o valor 6 está na linha L (torção de referência 58 Nm). Inspeção = uma linha acima (K, 50) e uma abaixo (M, 67): 50-67 Nm.') },
    { n: 19, page: 71, answer: 1, torque: { bsl: 303, indicator: 8, ask: 'inUse', kind: 'fwd' },
      q: o('For use when testing: with a sole length of 303mm and an indicator value of 8, what is the In-Use Range in lean?', 'Para o teste: sola de 303 mm e indicador 8. Qual é a faixa em uso na flexão (lean)?'),
      options: [o('194-271 Nm'), o('194-380 Nm'), o('229-320 Nm')],
      why: o('303 mm is column 5. In column 5 the value 8 is on row M (reference lean 271 Nm). In-use = two rows above (K, 194) and two below (O, 380): 194-380 Nm.', '303 mm é a coluna 5. Na coluna 5 o valor 8 está na linha M (flexão de referência 271 Nm). Em uso = duas linhas acima (K, 194) e duas abaixo (O, 380): 194-380 Nm.') },
    { n: 20, page: 71, answer: 0, torque: { bsl: 273, indicator: 3, ask: 'reference', kind: 'twist' },
      q: o('For use when testing: with a sole length of 273mm and an indicator value of 3, what is the Reference torque in twist?', 'Para o teste: sola de 273 mm e indicador 3. Qual é o torque de referência na torção?'),
      options: [o('31 Nm'), o('27 Nm'), o('37 Nm')],
      why: o('273 mm is column 4. In column 4 the value 3 is on row H. The reference twist for H is 31 Nm.', '273 mm é a coluna 4. Na coluna 4 o valor 3 está na linha H. A torção de referência de H é 31 Nm.') },
    { n: 21, page: 20, answer: 3,
      q: o('Forward pressure adjustments on the Pivot 2.0 are correct when', 'A pressão frontal do Pivot 2.0 está certa quando'),
      options: [o('The white indicator tab aligns with the raised black arrows on the plastic heel base plate', 'A lingueta branca fica alinhada com as setas pretas em relevo na base plástica do calcanhar'), o('You cannot twist/rotate the heel piece on the boot easily', 'Não dá para girar o calcanhar na bota com facilidade'), o('There is a strong elastic "snap" when engaging the heel piece', 'Há um "estalo" elástico forte ao fechar o calcanhar'), o('All of the above', 'Todas as anteriores')],
      why: o('p.20: OK = white tab aligned with the raised black arrows; and the heel piece cannot be twisted easily on the boot, with a strong elastic "snap" when it engages.', 'p.20: OK = lingueta branca alinhada com as setas em relevo; e o calcanhar não gira fácil na bota, com um estalo forte ao fechar.') },
    { n: 22, page: 34, answer: 0,
      q: o('When positioning a Konect binding on the plate, select the closest values on the toe and heel plate that are LESS THAN OR EQUAL to the boot sole length value.', 'Ao posicionar uma fixação Konect na placa, escolha os valores mais próximos no bico e no calcanhar que sejam MENORES OU IGUAIS ao comprimento da sola.'),
      options: [o('True', 'Verdadeiro'), o('False', 'Falso')],
      why: o('p.34: select the closest values less than, or equal to, the boot sole length. Example: sole 310 mm → 308 for the toe piece and 304 for the heel piece.', 'p.34: escolha os valores mais próximos menores ou iguais à sola. Exemplo: sola 310 mm → 308 no bico e 304 no calcanhar.') },
    { n: 23, page: 74, answer: 3,
      q: o('When a customer or agent picks up ski equipment, be sure to', 'Quando o cliente ou representante retira o equipamento, não esqueça de'),
      options: [o('Give the in-box instructions', 'Entregar as instruções que vêm na caixa'), o('Give a copy of the completed and signed work ticket', 'Entregar a cópia da ficha preenchida e assinada'), o('Demonstrate how the binding works and discuss warnings', 'Mostrar como a fixação funciona e falar dos avisos'), o('All of the above', 'Todas as anteriores')],
      why: o('p.74: at pickup, (1) give the in-box instructions, (2) a copy of the signed ticket, (3) demonstrate the binding and explain the warnings on p.75.', 'p.74: na retirada, (1) entregue as instruções da caixa, (2) a cópia da ficha assinada, (3) mostre a fixação e explique os avisos da p.75.') },
  ],
};

export const EXAMS = [RENTAL, RETAIL];
