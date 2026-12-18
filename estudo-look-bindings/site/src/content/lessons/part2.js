// Chapters 4-8: Dual norm, retail, race, system & rental bindings, touring (manual pp.19-57)
const p = (en, pt) => ({ type: 'p', en, pt });
const tip = (en, pt) => ({ type: 'tip', en, pt });
const warn = (en, pt) => ({ type: 'warn', en, pt });
const fig = (name, en, pt) => ({ type: 'figure', fig: name, caption: { en, pt } });
const table = (en, pt, head, rows) => ({ type: 'table', caption: { en, pt }, head, rows });
const o = (en, pt = en) => ({ en, pt });
const check = (qEn, qPt, options, answer, whyEn, whyPt) => ({ q: o(qEn, qPt), options, answer, why: o(whyEn, whyPt) });

// The same five install steps repeat for every system binding (pp.34, 36, 38, 45, 46).
const installSteps = (page) => table(
  `Installing the plates (p.${page})`, `Instalando as placas (p.${page})`, ['#', 'Step'], [
    ['1', 'Back the plate screws out until each tip is at least flush with the plate base (prevents stripped screws)'],
    ['2', 'Small amount of ski binding glue in each hole (never wood glue)'],
    ['3', 'Toe plate over the toe holes: screws in a cross pattern, 4 Nm max, until firmly seated'],
    ['4', 'Check the toe plate is flush on ALL SIDES'],
    ['5', 'Same for the heel plate; check flush on ALL SIDES'],
  ]);

export const PART2 = [
  {
    id: 'dual-norm', chapter: 4, tag: 'both', pages: [19],
    title: o('Toe height and the Dual sole selector', 'Altura do bico e o seletor de sola Dual'),
    summary: o(
      'LOOK alpine toe pieces adjust their height and width to the boot by themselves. Only Dual bindings need one adjustment: turn the selector to "Alpine" (ISO 5355 or GripWalk) or "WTR".',
      'Os bicos alpinos LOOK ajustam altura e largura sozinhos. Só a fixação Dual precisa de um ajuste: girar o seletor para "Alpine" (ISO 5355 ou GripWalk) ou "WTR".'),
    terms: ['toe height', 'Dual', 'GripWalk', 'WTR', 'ISO 5355', 'AFD'],
    blocks: [
      p('On all LOOK toe pieces (except LOOK touring models), the toe height and width adjust automatically to boots that meet ISO 5355 and ISO 23223. You do not set the toe height by hand.',
        'Em todos os bicos LOOK (menos os de touring), a altura e a largura do bico se ajustam sozinhas às botas ISO 5355 e ISO 23223. Você não regula a altura do bico na mão.'),
      table('Which soles each toe piece takes (p.19)', 'Quais solas cada bico aceita (p.19)', ['Toe piece', 'Soles'], [
        ['Kid 4 GW / Team 4 GW', 'ISO 5355 C and A, GripWalk C and A'],
        ['GW / AW', 'ISO 5355 Adult and GripWalk Adult'],
        ['Dual', 'ISO 5355 Adult, GripWalk Adult and WTR (selector must be set)'],
      ]),
      table('Setting a Dual toe piece (p.19)', 'Ajustando um bico Dual (p.19)', ['#', 'Step'], [
        ['1', 'Find the boot sole type: ISO 5355, GripWalk (ISO 23223) or WTR'],
        ['2', 'Flat head screwdriver: half turn of the selector, arrow pointing to the norm printed in front of the AFD'],
        ['3', 'Alpine / GripWalk: a yellow indicator shows under the AFD (side view)'],
        ['4', 'WTR: no yellow indicator shows'],
        ['5', 'Done: no other toe height adjustment. The heel piece needs no adjustment'],
      ]),
      tip('Memory trick: yellow showing = Alpine/GripWalk. No yellow = WTR.', 'Dica: amarelo aparecendo = Alpine/GripWalk. Sem amarelo = WTR.'),
    ],
    checks: [
      check('A Dual binding is set for WTR. What do you see under the AFD?', 'A fixação Dual está em WTR. O que você vê embaixo do AFD?',
        [o('A yellow indicator', 'Um indicador amarelo'), o('No yellow indicator', 'Nenhum indicador amarelo'), o('A red flag', 'Uma bandeira vermelha')], 1,
        'p.19: in WTR norm, no yellow indicator shows.', 'p.19: na norma WTR, não aparece indicador amarelo.'),
      check('Do you set the toe height by hand on an NX 12 GW?', 'Você regula a altura do bico na mão num NX 12 GW?',
        [o('Yes, always', 'Sim, sempre'), o('No, it adjusts automatically', 'Não, ajusta sozinho')], 1,
        'p.19: LOOK toe pieces adjust height and width automatically (except touring).', 'p.19: bicos LOOK ajustam altura e largura sozinhos (menos touring).'),
    ],
  },
  {
    id: 'retail-bindings', chapter: 5, tag: 'retail', pages: [20, 21, 22, 23, 24, 25],
    title: o('À la carte (retail) bindings: Pivot, SPX, NX, Team 4', 'Fixações de loja (à la carte): Pivot, SPX, NX, Team 4'),
    summary: o(
      'Retail bindings are mounted with the Adult template (Team 4 with the Junior template). Each family has its own forward pressure check. Learn the three signs: Pivot white tab on the arrows, SPX yellow covers half the window, NX mark in the middle of the window.',
      'Fixações de loja usam o gabarito adulto (Team 4 usa o júnior). Cada família tem sua checagem de pressão frontal. Aprenda os três sinais: Pivot aba branca nas setas, SPX amarelo cobrindo metade da janela, NX marca no meio da janela.'),
    terms: ['forward pressure', 'template', 'GripWalk', 'Dual', 'AFD'],
    blocks: [
      p('This chapter is mostly for retail work, but the same checks appear on rental bindings that share the design (SPX Konect, NX RTL).',
        'Este capítulo é mais para loja, mas as mesmas checagens aparecem nas fixações de aluguel com o mesmo desenho (SPX Konect, NX RTL).'),
      fig('forwardPressure', 'Forward pressure: the heel piece must push the boot with the right force', 'Pressão frontal: o calcanhar tem que empurrar a bota com a força certa'),
      table('Forward pressure OK signs (retail)', 'Sinais de pressão frontal OK (loja)', ['Binding', 'OK when', 'Page'], [
        ['Pivot 2.0', 'White indicator tab lines up with the raised black arrows on the heel base plate', 'p.20'],
        ['SPX', 'Yellow indicator covers half of the window at the back of the heel', 'p.22'],
        ['NX', 'Scribed mark is in the middle of the window on the side of the heel', 'p.23'],
      ]),
      tip('Pivot 2.0 extra check (p.20): grab the heel piece and twist it. If it rotates easily, tighten forward pressure. You should feel a strong snap when the boot goes in.',
        'Checagem extra do Pivot 2.0 (p.20): segure o calcanhar e gire. Se girar fácil, aumente a pressão frontal. A bota tem que entrar com um estalo forte.'),
      warn('The Pivot 2.0 heel assembly does not work with the old Pivot heel and brake parts (p.20).', 'O conjunto do calcanhar do Pivot 2.0 não funciona com peças de calcanhar e freio do Pivot antigo (p.20).'),
      p('NX 7 GW junior use (p.24): for children\'s boot soles, change the adult AFD gliding surface to the junior one with the Junior Boot Adapter Kit (FCJF001). Team 4 (p.25) is mounted with the Junior template and takes children and adult soles.',
        'NX 7 GW para criança (p.24): para sola infantil, troque a superfície do AFD adulto pela júnior com o kit adaptador (FCJF001). O Team 4 (p.25) usa o gabarito júnior e aceita sola infantil e adulta.'),
    ],
    checks: [
      check('SPX heel: when is forward pressure OK?', 'Calcanhar SPX: quando a pressão frontal está OK?',
        [o('Yellow indicator covers half of the window', 'O amarelo cobre metade da janela'), o('No yellow at all', 'Nenhum amarelo'), o('Window completely yellow', 'Janela toda amarela')], 0,
        'p.22: the yellow indicator covers half of the window.', 'p.22: o indicador amarelo cobre metade da janela.'),
      check('NX heel: when is forward pressure OK?', 'Calcanhar NX: quando a pressão frontal está OK?',
        [o('Scribed mark in the middle of the window', 'Marca riscada no meio da janela'), o('Tab touching the arrows', 'Aba encostando nas setas'), o('Stud outside the housing', 'Pino fora da carcaça')], 0,
        'p.23: OK = the scribed mark is in the middle of the window.', 'p.23: OK = a marca riscada fica no meio da janela.'),
    ],
  },
  {
    id: 'race', chapter: 6, tag: 'retail', pages: [26, 27, 28, 29, 30, 31, 32, 33],
    title: o('Race bindings and race plates', 'Fixações de corrida e placas'),
    summary: o(
      'Race bindings (Rockerflex, RockerRace, MaxRace) need no template: they mount on a plate, in the holes that match the boot sole length in mm. MaxRace heel pieces only fit R22 plates.',
      'Fixações de corrida (Rockerflex, RockerRace, MaxRace) não usam gabarito: vão numa placa, nos furos da medida da sola em mm. O calcanhar MaxRace só serve na placa R22.'),
    terms: ['race plate', 'boot sole length', 'ISO 5355'],
    blocks: [
      p('Race models take ISO 5355 A (adult) boot soles only. There is no template and no drilling for the binding: you choose plate holes from the boot sole length charts (pp.32-33).',
        'Modelos de corrida aceitam só sola ISO 5355 A (adulto). Não tem gabarito nem furação para a fixação: você escolhe os furos da placa pelas tabelas de comprimento de sola (pp.32-33).'),
      table('Race plate steps (p.32)', 'Passos da placa de corrida (p.32)', ['#', 'Step'], [
        ['1', 'Identify the plate (R20 Pro, R21 Pro, R22) and confirm it fits the binding model'],
        ['2', 'Front toe screws in the toe holes for the boot sole length (mm)'],
        ['3', 'Front heel screws in the heel holes for the boot sole length (mm)'],
        ['4', '#3 Pozidrive: screws in a cross pattern until firmly seated on the plate'],
        ['5', 'Screwshooter at the recommended torque'],
      ]),
      tip('Rockerflex / RockerRace: tighten the heel and toe screws a few turns at a time until the piece sits flat and flush on the plate (pp.26, 28).',
        'Rockerflex / RockerRace: aperte os parafusos do calcanhar e do bico poucas voltas por vez até a peça ficar plana e encostada na placa (pp.26, 28).'),
      warn('MaxRace heel pieces are only compatible with R22 race plates (p.30).', 'Calcanhar MaxRace só é compatível com placa R22 (p.30).'),
    ],
    checks: [
      check('Do race bindings use a drilling template?', 'Fixação de corrida usa gabarito de furação?',
        [o('Yes, the Adult template', 'Sim, o gabarito adulto'), o('No, they mount on plate holes chosen by boot sole length', 'Não, vão nos furos da placa escolhidos pelo comprimento da sola')], 1,
        'pp.26-32: "No Template"; holes chosen by boot sole length.', 'pp.26-32: "No Template"; furos escolhidos pelo comprimento da sola.'),
      check('MaxRace heel pieces fit which plate?', 'O calcanhar MaxRace serve em qual placa?',
        [o('R20 Pro', 'R20 Pro'), o('R21 Pro', 'R21 Pro'), o('R22 only', 'Só R22')], 2,
        'p.30: MaxRace heel pieces are only compatible with R22 race plates.', 'p.30: calcanhar MaxRace só é compatível com placa R22.'),
    ],
  },
  {
    id: 'konect', chapter: 7, tag: 'rental', pages: [34, 35],
    title: o('Konect System and Rent Sys (SPX 12 / NX 12 Konect)', 'Konect System e Rent Sys (SPX 12 / NX 12 Konect)'),
    summary: o(
      'Konect bindings slide on an integrated track over plates. Mount with the RTL SYS template at the "KONECT" position. To set length, use the closest marks less than or equal to the boot sole length. Forward pressure is OK when the metal stud stays inside the horseshoe housing.',
      'A Konect corre num trilho sobre placas. Monte com o gabarito RTL SYS na posição "KONECT". Para o comprimento, use as marcas mais próximas menores ou iguais à sola. A pressão frontal está OK quando o pino de metal fica dentro da carcaça em ferradura.'),
    terms: ['Konect', 'rent system', 'system ski', 'template', 'boot sole length', 'forward pressure', 'Dual', 'heel track'],
    blocks: [
      p('Template: RTL SYS (FCGF101). Align the ski mount position with the "KONECT" position on the template. Drill the toe plate and heel plate holes marked for KONECT and tap if needed (p.34).',
        'Gabarito: RTL SYS (FCGF101). Alinhe a posição de montagem do esqui com a posição "KONECT" do gabarito. Fure os furos das placas do bico e do calcanhar marcados para KONECT e passe o macho se precisar (p.34).'),
      table('Konect compatibility (p.34)', 'Compatibilidade Konect (p.34)', ['Model', 'Soles'], [
        ['SPX 12 Konect GW, SPX 14 Konect GW, NX 12 Konect GW', 'ISO 5355 A + GripWalk A'],
        ['SPX 12 Konect DUAL, NX 12 Konect DUAL', 'ISO 5355 A + GripWalk A ("Alpine") or WTR ("WTR")'],
      ]),
      installSteps(34),
      p('Then slide the heel piece onto the track (hold up the lever at the rear, put it in the middle of the track, slide it all the way back) and the toe piece (hold up its lever, put it in the middle, slide it all the way forward).',
        'Depois encaixe o calcanhar no trilho (segure a alavanca de trás, coloque no meio do trilho e deslize todo para trás) e o bico (segure a alavanca, coloque no meio e deslize todo para a frente).'),
      table('Adjusting Konect length (p.34)', 'Ajustando o comprimento Konect (p.34)', ['#', 'Step'], [
        ['1', 'Use the Konect adjustment chart (p.35)'],
        ['2', 'Rear of the toe piece on its boot sole length mark'],
        ['3', 'Front of the heel piece on its boot sole length mark'],
        ['4', 'Lock the levers down; tap toe and heel to confirm they are locked'],
        ['5', 'Dual models only: set the sole selector (Alpine or WTR)'],
        ['6', 'Open the heel piece fully; step the boot in with authority'],
        ['7', 'Check forward pressure; adjust position if needed'],
        ['8', 'Go to Indicator Settings and Dispatch (p.59)'],
      ]),
      tip('Rule of the closest smaller value: boot sole length 310 mm → toe 308, heel 304 (p.34). Never pick a mark bigger than the boot.',
        'Regra do valor menor mais próximo: sola 310 mm → bico 308, calcanhar 304 (p.34). Nunca escolha uma marca maior que a bota.'),
      fig('forwardPressure', 'Konect: the end of the metal stud must stay inside the horseshoe housing', 'Konect: a ponta do pino de metal tem que ficar dentro da carcaça em ferradura'),
      warn('SPX Konect and NX Konect: forward pressure is OK when the end of the metal stud does NOT extend outside the horseshoe-shaped housing at the rear of the binding (p.34).',
        'SPX Konect e NX Konect: a pressão frontal está OK quando a ponta do pino de metal NÃO sai da carcaça em forma de ferradura atrás da fixação (p.34).'),
    ],
    checks: [
      check('Boot sole length is 310 mm. Which Konect marks do you use?', 'A sola mede 310 mm. Quais marcas Konect você usa?',
        [o('Toe 312, heel 312', 'Bico 312, calcanhar 312'), o('Toe 308, heel 304', 'Bico 308, calcanhar 304'), o('Toe 310, heel 310', 'Bico 310, calcanhar 310')], 1,
        'p.34: closest values less than or equal to the boot sole length → 308 toe, 304 heel.', 'p.34: valores mais próximos menores ou iguais à sola → 308 bico, 304 calcanhar.'),
      check('Konect forward pressure is OK when…', 'A pressão frontal Konect está OK quando…',
        [o('the metal stud end stays inside the horseshoe housing', 'a ponta do pino fica dentro da carcaça em ferradura'), o('the stud sticks out 5 mm', 'o pino sai 5 mm'), o('a yellow tab fills the window', 'uma aba amarela enche a janela')], 0,
        'p.34: the stud end should not extend outside the horseshoe-shaped housing.', 'p.34: a ponta do pino não pode sair da carcaça em ferradura.'),
      check('Which template mounts Konect plates?', 'Qual gabarito monta as placas Konect?',
        [o('Adult FCFF001', 'Adulto FCFF001'), o('RTL SYS FCGF101', 'RTL SYS FCGF101'), o('Junior FCFF002', 'Júnior FCFF002')], 1,
        'p.34: RTL SYS template, item FCGF101.', 'p.34: gabarito RTL SYS, item FCGF101.'),
    ],
  },
  {
    id: 'xpress', chapter: 7, tag: 'rental', pages: [36, 37],
    title: o('Xpress System and Rent Sys', 'Xpress System e Rent Sys'),
    summary: o(
      'Xpress also slides on an integrated track. Mount with the RTL SYS template at the "XPRESS" position. Line up the rear of the toe piece and the front of the brake retaining clip with the boot sole length marks. Forward pressure is OK when the yellow tab is in the front half of the window.',
      'A Xpress também corre num trilho. Monte com o gabarito RTL SYS na posição "XPRESS". Alinhe a traseira do bico e a frente da trava do freio com as marcas da sola. A pressão frontal está OK quando a aba amarela fica na metade da frente da janela.'),
    terms: ['rent system', 'template', 'boot sole length', 'forward pressure', 'brake', 'heel track'],
    blocks: [
      table('Xpress compatibility (p.36)', 'Compatibilidade Xpress (p.36)', ['Model', 'Soles'], [
        ['Xpress 7 GW, Xpress 10 GW, Xpress 11 GW', 'ISO 5355 A + GripWalk A'],
        ['Older: Xpress Team, Xpress 7, Xpress 10, Xpress 11', 'ISO 5355 A only'],
      ]),
      p('Template: RTL SYS (FCGF101), "XPRESS" mount position. Older models may need the older template (FC0F001): with the template set and seated, check the binding screw pattern against the template holes before drilling (p.36).',
        'Gabarito: RTL SYS (FCGF101), posição "XPRESS". Modelos antigos podem precisar do gabarito antigo (FC0F001): com o gabarito ajustado e apoiado, confira o padrão dos parafusos com os furos antes de furar (p.36).'),
      installSteps(36),
      p('Make sure the plastic brake retaining clip is flush with the heel housing. Then slide the heel piece onto the track (lever on the side, middle of the track, all the way back) and the toe piece (lever on the side, middle of the track, all the way forward).',
        'Confira que a trava plástica do freio está rente à carcaça do calcanhar. Depois encaixe o calcanhar no trilho (alavanca do lado, meio do trilho, todo para trás) e o bico (alavanca do lado, meio do trilho, todo para a frente).'),
      table('Adjusting Xpress (p.36)', 'Ajustando a Xpress (p.36)', ['#', 'Step'], [
        ['1', 'Use the Xpress adjustment chart (p.37)'],
        ['2', 'Rear of the toe piece on its boot sole length mark'],
        ['3', 'Front of the brake retaining clip on its boot sole length mark'],
        ['4', 'Tap toe and heel to confirm they are locked'],
        ['5', 'Open the heel fully; step the boot in with authority'],
        ['6', 'Forward pressure OK = yellow indicator tab in the FRONT half of the window (side of the heel)'],
        ['7', 'Go to Indicator Settings and Dispatch (p.59)'],
      ]),
      tip('The heel indicator window of each Xpress model shows its own range: Xpress 7 = 2-7, Xpress 10 = 2.5-10, Xpress 11 = 3.5-11 (p.66). A scratched window must be replaced with one showing the SAME range.',
        'A janela do calcanhar de cada Xpress mostra sua faixa: Xpress 7 = 2-7, Xpress 10 = 2,5-10, Xpress 11 = 3,5-11 (p.66). Janela riscada tem que ser trocada por outra com a MESMA faixa.'),
    ],
    checks: [
      check('Xpress forward pressure is OK when the yellow tab is…', 'A pressão frontal Xpress está OK quando a aba amarela está…',
        [o('in the front half of the window', 'na metade da frente da janela'), o('in the rear half of the window', 'na metade de trás da janela'), o('not visible', 'invisível')], 0,
        'p.36: OK = yellow indicator tab is in the front half of the window.', 'p.36: OK = aba amarela na metade da frente da janela.'),
      check('On Xpress, what lines up with the boot sole length mark at the heel?', 'Na Xpress, o que alinha com a marca da sola no calcanhar?',
        [o('The front of the brake retaining clip', 'A frente da trava do freio'), o('The heel lever', 'A alavanca do calcanhar'), o('The indicator window', 'A janela do indicador')], 0,
        'p.36: align the front of the brake retaining clip with the boot sole length mark.', 'p.36: alinhe a frente da trava do freio com a marca da sola.'),
    ],
  },
  {
    id: 'kid4', chapter: 7, tag: 'rental', pages: [38, 39, 40, 41, 45],
    title: o('Kid 4 / Kid X and Team 4 GW Rent Sys (kids)', 'Kid 4 / Kid X e Team 4 GW Rent Sys (crianças)'),
    summary: o(
      'Kids rental bindings take children (C) and adult (A) soles, GripWalk too. Kid 4 GW adjusts to both by itself. Forward pressure is OK when the scribed line on the metal tab is within the marks on the rear of the heel piece.',
      'As fixações infantis de aluguel aceitam sola infantil (C) e adulta (A), GripWalk também. O Kid 4 GW se ajusta às duas sozinho. A pressão frontal está OK quando a linha riscada na aba de metal fica entre as marcas atrás do calcanhar.'),
    terms: ['rent system', 'GripWalk', 'ISO 5355', 'forward pressure', 'brake', 'Pozidrive', 'screw'],
    blocks: [
      table('Kid 4 compatibility (p.38)', 'Compatibilidade Kid 4 (p.38)', ['Model', 'Soles'], [
        ['Kid 4 GW, Kid X GW ("CA" GripWalk logo)', 'ISO 5355 C + A, GripWalk C + A'],
        ['Older: Kid X, Kid X 4, Xpress Kid', 'ISO 5355 C + A'],
      ]),
      tip('Rossignol and Lange junior boots from Mondopoint 22.5 up have ADULT (A) soles (p.38).', 'Botas júnior Rossignol e Lange a partir do Mondopoint 22,5 têm sola ADULTA (A) (p.38).'),
      p('Kid 4 / Kid X: RTL SYS template (FCGF101), "KID X" position. After the plates: slide the toe piece on (all the way forward), the heel piece (lever at the bottom rear, all the way back), then install the brake in the track and tighten its retention screw with a #3 Pozidrive (p.38).',
        'Kid 4 / Kid X: gabarito RTL SYS (FCGF101), posição "KID X". Depois das placas: encaixe o bico (todo para a frente), o calcanhar (alavanca embaixo atrás, todo para trás), e instale o freio no trilho apertando o parafuso de retenção com Pozidrive #3 (p.38).'),
      table('Adjusting Kid 4 (p.38)', 'Ajustando o Kid 4 (p.38)', ['#', 'Step'], [
        ['1', 'Use the charts on pp.40-41'],
        ['2', 'Rear of the toe piece on its boot sole length mark'],
        ['3', 'Boot sole length mark on the heel housing lined up with the notched cut-out on the heel track'],
        ['4', 'Tap toe and heel to confirm they are locked'],
        ['5', 'Open the heel; step in with authority'],
        ['6', 'Forward pressure OK = scribed line on the metal tab within the marks on the rear of the heel piece'],
      ]),
      p('Team 4 GW Rent Sys (p.45): old Junior template (FC6F018) at the rental position: "RTL A" for boot soles 203-255 mm, "RTL B" for 245-307 mm. Drill toe holes with the RED bushings and heel holes with the ORANGE bushings.',
        'Team 4 GW Rent Sys (p.45): gabarito júnior antigo (FC6F018) na posição de aluguel: "RTL A" para solas de 203-255 mm, "RTL B" para 245-307 mm. Fure os furos do bico com as buchas VERMELHAS e os do calcanhar com as LARANJA.'),
      warn('Team 4 GW Rent Sys comes with 6 mm (junior) screws. On adult skis, replace them with the 8 mm (adult) screws in the box (p.45).',
        'O Team 4 GW Rent Sys vem com parafusos de 6 mm (júnior). Em esqui adulto, troque pelos de 8 mm (adulto) que vêm na caixa (p.45).'),
      p('Team 4 GW length (p.45): put the boot toe in, lift the lever at the bottom rear of the heel housing, move the heel until it almost touches the boot heel, bump it forward to lock, then step in and check the same scribed-line forward pressure sign.',
        'Comprimento do Team 4 GW (p.45): coloque a ponta da bota, levante a alavanca embaixo atrás do calcanhar, leve o calcanhar até quase encostar no salto, dê um toque para travar, depois calce e confira o mesmo sinal da linha riscada.'),
    ],
    checks: [
      check('Kid 4 GW forward pressure is OK when…', 'A pressão frontal do Kid 4 GW está OK quando…',
        [o('the scribed line on the metal tab is within the marks on the rear of the heel', 'a linha riscada na aba de metal fica entre as marcas atrás do calcanhar'), o('the yellow tab fills the window', 'a aba amarela enche a janela'), o('the stud is outside the housing', 'o pino está fora da carcaça')], 0,
        'p.38: OK = scribed line on the metal tab within the marks on the rear of the heel piece.', 'p.38: OK = linha riscada na aba de metal entre as marcas atrás do calcanhar.'),
      check('Team 4 GW Rent Sys on an adult ski: which screws?', 'Team 4 GW Rent Sys em esqui adulto: quais parafusos?',
        [o('Keep the 6 mm junior screws', 'Mantém os de 6 mm júnior'), o('Replace with the 8 mm adult screws from the box', 'Troca pelos de 8 mm adulto da caixa')], 1,
        'p.45: replace the 6 mm (junior) screws with the 8 mm (adult) screws provided.', 'p.45: troque os de 6 mm (júnior) pelos de 8 mm (adulto) que vêm na caixa.'),
      check('A Lange junior boot is Mondopoint 23.5. Which sole norm?', 'Uma bota júnior Lange é Mondopoint 23,5. Qual norma de sola?',
        [o('Children (C)', 'Infantil (C)'), o('Adult (A)', 'Adulta (A)')], 1,
        'p.38: Rossignol and Lange junior boots size 22.5 and up have adult (A) soles.', 'p.38: botas júnior Rossignol e Lange do 22,5 para cima têm sola adulta (A).'),
    ],
  },
  {
    id: 'metrix', chapter: 7, tag: 'rental', pages: [42, 43, 44],
    title: o('SPX 12 Metrix (rental)', 'SPX 12 Metrix (aluguel)'),
    summary: o(
      'Metrix is drilled with the Adult template. Use the Metrix Drilling Sole, or set the template to 300 mm and mount 5 mm behind the retail midsole mark. Check the heel risers before installing. Forward pressure is OK when the yellow indicator covers half of the window.',
      'A Metrix é furada com o gabarito adulto. Use a Metrix Drilling Sole, ou ajuste o gabarito em 300 mm e monte 5 mm atrás da marca do meio de loja. Confira os calços do calcanhar antes de instalar. A pressão frontal está OK quando o amarelo cobre metade da janela.'),
    terms: ['template', 'boot sole length', 'forward pressure', 'Pozidrive', 'screw'],
    blocks: [
      p('Compatibility: SPX Metrix GW ("A" GripWalk logo) takes ISO 5355 A and GripWalk A soles. Template: Adult (FCFF001) (p.42).',
        'Compatibilidade: SPX Metrix GW (logo GripWalk "A") aceita sola ISO 5355 A e GripWalk A. Gabarito: adulto (FCFF001) (p.42).'),
      table('Before drilling Metrix (p.42)', 'Antes de furar a Metrix (p.42)', ['With the Metrix Drilling Sole (FOLF001)', 'Without it'], [
        ['Set the template so the Drilling Sole sits between the boot stops; lock', 'Set the template to a 300 mm boot sole length; lock'],
        ['Template flush on the ski; ski midsole mark = Drilling Sole midsole mark', 'Mark a new line 5 mm BEHIND the retail midsole mark (tape + pen)'],
        ['Secure the template, then remove the Drilling Sole and drill', 'Ski midsole mark = the new -5 mm line; secure and drill'],
      ]),
      warn('Heel risers (p.42): each heel piece must have its plastic riser attached to the heel track. Without the riser the screws are too long and damage the ski.',
        'Calços do calcanhar (p.42): cada calcanhar tem que ter o calço plástico preso no trilho. Sem o calço os parafusos ficam compridos demais e estragam o esqui.'),
      table('Installing and adjusting Metrix (p.42)', 'Instalando e ajustando a Metrix (p.42)', ['#', 'Step'], [
        ['1', 'Glue in each hole; toe plates over the front holes; screws in a cross pattern at 4 Nm until seated; flush on all sides'],
        ['2', 'Heel piece over the heel holes, 4 Nm, cross pattern; flush on all sides'],
        ['3', 'Insert the toe piece into the toe plate track from the front; slide back until the worm drive engages'],
        ['4', 'Toe length: #3 Pozidrive on the worm drive screw (front of the toe, below the indicator screw). Front of the crescent cut-out on the boot sole length mark of the toe plate'],
        ['5', 'Heel length: flathead screwdriver lifts the metal tab at the rear; slide until the arrow on the side lines up with the boot sole length mark; bump to lock'],
        ['6', 'Step in; forward pressure OK = yellow indicator covers half of the window at the back of the heel'],
      ]),
    ],
    checks: [
      check('Mounting Metrix without the Drilling Sole: where is the midsole line?', 'Montando a Metrix sem a Drilling Sole: onde fica a linha do meio?',
        [o('5 mm behind the retail midsole mark, template at 300 mm', '5 mm atrás da marca de loja, gabarito em 300 mm'), o('On the retail midsole mark', 'Na marca de loja'), o('1 cm forward of the mark', '1 cm à frente da marca')], 0,
        'p.42: set 300 mm and mark a new midsole line 5 mm behind the retail mark.', 'p.42: ajuste 300 mm e marque uma nova linha 5 mm atrás da marca de loja.'),
      check('What happens if a Metrix heel riser is missing?', 'O que acontece se faltar o calço do calcanhar da Metrix?',
        [o('Nothing', 'Nada'), o('The screws are too long and damage the ski', 'Os parafusos ficam compridos e estragam o esqui'), o('The DIN goes up', 'O DIN sobe')], 1,
        'p.42: if the riser is missing the screws will be too long and damage the ski.', 'p.42: sem o calço os parafusos ficam compridos e estragam o esqui.'),
    ],
  },
  {
    id: 'nx-rtl', chapter: 7, tag: 'rental', pages: [46, 47],
    title: o('NX RTL, IRS and Flash', 'NX RTL, IRS e Flash'),
    summary: o(
      'NX RTL is drilled with the Adult template set to RTL A (254-340 mm) or RTL D (298-384 mm). IRS skis are pre-drilled. Length is set with the heel arrow on the boot sole length code. Forward pressure is OK when the scribed mark is in the middle of the window.',
      'A NX RTL é furada com o gabarito adulto em RTL A (254-340 mm) ou RTL D (298-384 mm). Esquis IRS já vêm furados. O comprimento é a seta do calcanhar no código da sola. A pressão frontal está OK quando a marca riscada fica no meio da janela.'),
    terms: ['IRS', 'Flash', 'template', 'boot sole length', 'forward pressure', 'screw'],
    blocks: [
      p('Compatibility: NX RTL / IRS / Flash GW ("A" GripWalk logo) take ISO 5355 A and GripWalk A. Older NX RTL and IRS take ISO 5355 A only. NX 7 GW RTL comes with an adult AFD; for children\'s soles fit the Children\'s Adapter Kit FCJF001 (p.24) (p.46).',
        'Compatibilidade: NX RTL / IRS / Flash GW (logo GripWalk "A") aceitam ISO 5355 A e GripWalk A. NX RTL e IRS antigas só ISO 5355 A. A NX 7 GW RTL vem com AFD adulto; para sola infantil use o kit FCJF001 (p.24) (p.46).'),
      table('Template plates for NX RTL (p.46)', 'Placas do gabarito para NX RTL (p.46)', ['Setting', 'Boot sole range'], [
        ['RTL A', '254-340 mm'],
        ['RTL D', '298-384 mm'],
      ]),
      p('Align the rear of the front template plate with RTL A or RTL D, lock, then align the ski midsole mark with the "RTL" midsole mark of the template. IRS skis are pre-drilled: no template, go straight to installation (p.46).',
        'Alinhe a traseira da placa da frente do gabarito com RTL A ou RTL D, trave, e alinhe a marca do meio do esqui com a marca "RTL" do gabarito. Esquis IRS já vêm furados: sem gabarito, direto para a instalação (p.46).'),
      tip('Older template (FC0F001): set it to 300 mm and line up its midsole mark 1 cm FORWARD of the ski mount position; black front bushings, orange rear bushings (p.46).',
        'Gabarito antigo (FC0F001): ajuste em 300 mm e alinhe a marca do meio 1 cm À FRENTE da posição de montagem; buchas pretas na frente, laranja atrás (p.46).'),
      warn('NX 7 GW RTL comes with 6 mm (junior) screws. On adult skis use the 8 mm (adult) screws in the box (p.46).', 'A NX 7 GW RTL vem com parafusos de 6 mm (júnior). Em esqui adulto use os de 8 mm (adulto) da caixa (p.46).'),
      table('Adjusting NX RTL (p.46)', 'Ajustando a NX RTL (p.46)', ['#', 'Step'], [
        ['1', 'Open the heel fully'],
        ['2', 'Boot toe in the toe piece, heel not engaged'],
        ['3', 'Charts: p.46 for RTL, p.47 for IRS. Arrow on the heel piece on the boot sole length code on the heel track'],
        ['4', 'Tap the heel to confirm it is locked'],
        ['5', 'Step in with authority; forward pressure OK = scribed mark in the middle of the window on the side of the heel'],
      ]),
      table('NX RTL chart, first rows (p.46)', 'Tabela NX RTL, primeiras linhas (p.46)', ['Position', 'Mounting A (mm)', 'Mountain D (mm)'], [
        ['1', '254-258', '296-300'],
        ['2', '259-261', '301-303'],
        ['3', '262-264', '304-306'],
        ['...', '...', '...'],
        ['28', '337-340', '379-384'],
      ]),
    ],
    checks: [
      check('A boot sole is 360 mm. Which NX RTL template setting?', 'A sola mede 360 mm. Qual posição do gabarito NX RTL?',
        [o('RTL A', 'RTL A'), o('RTL D', 'RTL D')], 1,
        'p.46: RTL A = 254-340 mm; RTL D = 298-384 mm. 360 mm only fits RTL D.', 'p.46: RTL A = 254-340 mm; RTL D = 298-384 mm. 360 mm só cabe no RTL D.'),
      check('Do IRS skis need a template?', 'Esqui IRS precisa de gabarito?',
        [o('Yes', 'Sim'), o('No, they are pre-drilled', 'Não, já vêm furados')], 1,
        'p.46: IRS skis are pre-drilled; no template is needed.', 'p.46: esquis IRS vêm furados; não precisa de gabarito.'),
    ],
  },
  {
    id: 'touring', chapter: 8, tag: 'retail', pages: [9, 48, 50, 52, 54, 56],
    title: o('Touring (pin) bindings: Superlite, HM, HT, Darklite', 'Fixações de touring (pino): Superlite, HM, HT, Darklite'),
    summary: o(
      'Touring pin bindings (Superlite 13, HM, HT, Darklite) are only for touring boots with metal tech inserts. They are NOT in the indemnification program. They are set with their own gauges and Torx tools, not like alpine bindings.',
      'Fixações de touring de pino (Superlite 13, HM, HT, Darklite) são só para botas de touring com insertos metálicos. Elas NÃO estão no programa de indenização. Elas são reguladas com calibradores próprios e chaves Torx, diferente das alpinas.'),
    terms: ['touring', 'pin binding', 'ISO 9523', 'Torx', 'indemnification'],
    blocks: [
      warn('HM, Superlite, HT and Darklite touring bindings are not indemnified (p.4, p.9). Never put an alpine boot in them, and never put a touring (ISO 9523) boot in an alpine binding.',
        'As de touring HM, Superlite, HT e Darklite não têm indenização (p.4, p.9). Nunca coloque bota alpina nelas, e nunca coloque bota de touring (ISO 9523) em fixação alpina.'),
      table('Touring models (pp.48-57)', 'Modelos de touring (pp.48-57)', ['Model', 'Key points'], [
        ['Superlite 13', 'Lite template (FCHF114); 5.5 mm gauge; only twist is adjustable'],
        ['HM / HM Demo', 'HM template (FCEF110); own installation, adjustment and release value steps'],
        ['HT', 'ST/HT template (FCGF110); 5.5 mm gauge; release values chart'],
        ['Darklite', 'Lite template (FCHF114); tech-insert boots only; ±5 mm adjustment; 4 Nm; Torx 20; only lateral release adjusts'],
      ]),
      p('For a Rental Attendant this chapter is background: know that pin bindings exist, that they need touring boots with tech inserts, and that they follow their own rules.',
        'Para quem trabalha no aluguel, este capítulo é só contexto: saiba que existem fixações de pino, que precisam de bota de touring com insertos, e que seguem regras próprias.'),
    ],
    checks: [
      check('Are HM and Darklite bindings indemnified?', 'HM e Darklite têm indenização?',
        [o('Yes', 'Sim'), o('No', 'Não')], 1,
        'p.4: HM, Superlite, HT and Darklite are not covered.', 'p.4: HM, Superlite, HT e Darklite não são cobertas.'),
    ],
  },
];
