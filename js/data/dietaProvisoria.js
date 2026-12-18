// Dieta provisoria montada em 14/12/2026, pra valer ate a nutri fechar a definitiva.
//
// Mesmo padrao dos outros pacotes pessoais (dietaGabi, dietaVictor, examesVictor): e dado do
// dono do app, nao semente pra todo mundo. Por isso NAO vai em COMBOS_PADRAO - combos pessoais
// semeados vazavam pra todo usuario multi-conta, e foi por isso que pararam de ser semeados.
// Aqui o Victor toca um botao em Mais > Dietas e os combos sao criados na conta dele.
//
// O QUE O VICTOR PEDIU, e que mandou no desenho:
//   - mesma coisa TODOS os dias, sem variacao por dia da semana nem bloco extra de bike
//   - 5 refeicoes: pre-treino, cafe, almoco, lanche, jantar
//   - almoco e jantar em marmita ja cozinhada e porcionada
//   - so arroz, frango e carne de panela como base; sem feijao
//   - usar a bike como deficit, sem repor o gasto dela
//
// O SAL ESTA LISTADO DE PROPOSITO, 1g em cada marmita. Sem ele o dia fecha em 710mg de sodio,
// metade da ingestao adequada de 1.500 - e o problema nunca foi a dieta ser pobre em sodio,
// era a planilha nao contar o tempero. Com o sal, 1.496mg.
//
// REVISAO DE 18/12/2026 - GORDURA DE 38g PARA 87g, a pedido do Victor.
// Duas fontes independentes apontaram o mesmo ponto: o curso do Gorgonoid usa ~1g de
// gordura por kg de peso, e o analista externo (que nao viu o curso) marcou os
// 0,44 g/kg como a fraqueza do plano. Agora sao 1,01 g/kg.
//
// A CONTA NAO TEM SAIDA: 1.981 kcal com 143g de proteina (573 kcal) e 87g de gordura
// (786 kcal) deixam 622 kcal pra carboidrato, ou seja 151g. Eram 260g. O arroz da
// marmita caiu de 250g pra 92g e o mel saiu do cafe. Nao e escolha de desenho, e
// aritmetica: gordura so cabe no lugar de carboidrato quando a caloria esta travada.
//
// O AZEITE VAI NAS DUAS MARMITAS E NAO NO CAFE, de proposito. O cafe e 35 minutos
// antes da bike, e gordura atrasa a digestao justamente no pior momento - as marmitas
// sao as refeicoes mais longe do pedal da manha.
//
// A FIBRA CONTADA CAIU de 8g pra 5,8g, e isso e artefato da planilha, nao da dieta:
// o legume "a vontade" nunca entrou na conta. 150g de brocolis por marmita sao
// 75 kcal e +10g de fibra, o que poe a fibra real perto de 16g. Vale pesar o legume
// se o numero importar.
//
// Almoco e jantar sao intercambiaveis: 120g de frango dao 516 kcal e 110g de carne de panela
// dao 533. Diferenca de 17 kcal, entao tanto faz qual pote vai em qual refeicao.
const DIETA_PROVISORIA = {
  fonte: "dieta-provisoria-2026-12-14",
  profissional: "Provis\u00f3ria, at\u00e9 a nutri fechar",
  dieta: {
    nome: "Dieta provis\u00f3ria \u00b7 14/12/2026",
    kcal: 1981, protein: 143.3, carb: 151.1, fat: 87.3, fiber: 5.8,
  },
  sodioDia: 1507,
  combos: [
    {
      nome: "Dieta 14/12 · Pré-treino",
      horario: "05:30",
      itens: [
        { foodName: "Paçoca", qty: 0.75, kcal: 72, carbs: 7.8, sugars: 6.45, protein: 1.88, fat: 3.75, satFat: 0.68, transFat: 0, fiber: 0.75, sodium: 33.75 },
      ],
    },
    {
      nome: "Dieta 14/12 · Café da manhã (crepioca)",
      horario: "06:30",
      itens: [
        { foodName: "Ovo cru", qty: 2, kcal: 144, carbs: 1.6, sugars: 1.6, protein: 13, fat: 9, satFat: 2.8, transFat: 0, fiber: 0, sodium: 168 },
        { foodName: "Tapioca (goma hidratada)", qty: 1.2, kcal: 106.8, carbs: 26.4, sugars: 0.24, protein: 0.12, fat: 0, satFat: 0, transFat: 0, fiber: 0.36, sodium: 1.2 },
        { foodName: "Leite desnatado", qty: 0.25, kcal: 17.5, carbs: 2.45, sugars: 2.45, protein: 1.7, fat: 0.1, satFat: 0.05, transFat: 0, fiber: 0, sodium: 20 },
        { foodName: "Queijo minas frescal", qty: 1.3333, kcal: 116, carbs: 1.33, sugars: 1.33, protein: 7.2, fat: 8.8, satFat: 5.6, transFat: 0, fiber: 0, sodium: 173.33 },
        { foodName: "Banana prata", qty: 1.1111, kcal: 88.89, carbs: 22.22, sugars: 13.33, protein: 1.11, fat: 0.22, satFat: 0, transFat: 0, fiber: 2.22, sodium: 1.11 },
      ],
    },
    {
      nome: "Dieta 14/12 · Almoço (marmita)",
      horario: "12:00",
      itens: [
        { foodName: "Peito de frango cozido", qty: 1.35, kcal: 220.05, carbs: 0, sugars: 0, protein: 42.53, fat: 4.32, satFat: 1.35, transFat: 0, fiber: 0, sodium: 48.6 },
        { foodName: "Arroz branco cozido", qty: 0.92, kcal: 117.76, carbs: 25.76, sugars: 0, protein: 2.3, fat: 0.18, satFat: 0, transFat: 0, fiber: 0.37, sodium: 0.92 },
        { foodName: "Azeite de oliva", qty: 1.8462, kcal: 212.31, carbs: 0, sugars: 0, protein: 0, fat: 24, satFat: 3.32, transFat: 0, fiber: 0, sodium: 0 },
        { foodName: "Sal de cozinha", qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
      ],
    },
    {
      nome: "Dieta 14/12 · Lanche da tarde",
      horario: "16:00",
      itens: [
        { foodName: "Whey Dark Lab (Cookies n Cream)", qty: 1, kcal: 105, carbs: 4.8, sugars: 3.2, protein: 21, fat: 0.3, satFat: 0, transFat: 0, fiber: 0, sodium: 54 },
        { foodName: "Banana nanica", qty: 0.4167, kcal: 45.83, carbs: 11.92, sugars: 8.33, protein: 0.71, fat: 0.04, satFat: 0, transFat: 0, fiber: 0.96, sodium: 0.42 },
        { foodName: "Paçoca", qty: 0.75, kcal: 72, carbs: 7.8, sugars: 6.45, protein: 1.88, fat: 3.75, satFat: 0.68, transFat: 0, fiber: 0.75, sodium: 33.75 },
        { foodName: "Leite de vaca desnatado em pó", qty: 1.25, kcal: 90.5, carbs: 13.25, sugars: 13.25, protein: 8.63, fat: 0.25, satFat: 0.13, transFat: 0, fiber: 0, sodium: 107.5 },
      ],
    },
    {
      nome: "Dieta 14/12 · Jantar (marmita)",
      horario: "19:30",
      itens: [
        { foodName: "Músculo bovino cozido", qty: 1.25, kcal: 242.5, carbs: 0, sugars: 0, protein: 39, fat: 8.38, satFat: 2.5, transFat: 0, fiber: 0, sodium: 77.5 },
        { foodName: "Arroz branco cozido", qty: 0.92, kcal: 117.76, carbs: 25.76, sugars: 0, protein: 2.3, fat: 0.18, satFat: 0, transFat: 0, fiber: 0.37, sodium: 0.92 },
        { foodName: "Azeite de oliva", qty: 1.8462, kcal: 212.31, carbs: 0, sugars: 0, protein: 0, fat: 24, satFat: 3.32, transFat: 0, fiber: 0, sodium: 0 },
        { foodName: "Sal de cozinha", qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
      ],
    },
  ],
  observacoes: [
    "Mesma dieta todos os dias, inclusive nos de bicicleta \u2014 foi pedido do Victor, e com 28 km/dia os n\u00fameros fecham sem bloco extra.",
    "Legume \u00e0 vontade nas marmitas, sem pesar: 100g de br\u00f3colis s\u00e3o 25 kcal e de salada 10, cabe no erro da balan\u00e7a. \u00c9 de l\u00e1 que vem a fibra que a planilha n\u00e3o conta.",
    "Almo\u00e7o e jantar s\u00e3o intercambi\u00e1veis \u2014 135g de frango ou 125g de carne de panela, 23 kcal de diferen\u00e7a.",
    "Comendo fora: 0,45 kg de comanda no lugar de uma marmita.",
    "O sal entra como item (1g por marmita). Sem ele o dia dava 710mg de s\u00f3dio, metade do adequado \u2014 era a planilha que n\u00e3o contava o tempero.",
    "Com a bike 3x/semana (28 km/dia, ~800 kcal), o d\u00e9ficit fica em ~760 kcal/dia, ou 0,8% do peso por semana.",
    "Gordura subiu pra 87g (1,01 g/kg) em 18/12. O azeite vai nas duas marmitas, 24g em cada \u2014 longe da bike da manh\u00e3, que \u00e9 quando gordura atrapalha.",
    "O pre\u00e7o disso foi o carboidrato: 151g contra 260g. O arroz caiu de 250g pra 92g por marmita e o mel saiu do caf\u00e9. Se o rendimento na bike cair, \u00e9 o primeiro lugar pra olhar.",
  ],
};
