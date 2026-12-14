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
// Almoco e jantar sao intercambiaveis: 120g de frango dao 516 kcal e 110g de carne de panela
// dao 533. Diferenca de 17 kcal, entao tanto faz qual pote vai em qual refeicao.
const DIETA_PROVISORIA = {
  fonte: "dieta-provisoria-2026-12-14",
  profissional: "Provis\u00f3ria, at\u00e9 a nutri fechar",
  dieta: {
    nome: "Dieta provis\u00f3ria \u00b7 14/12/2026",
    kcal: 1984, protein: 142.6, carb: 259.7, fat: 38.5, fiber: 8,
  },
  sodioDia: 1496,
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
        { foodName: "Queijo minas frescal", qty: 1.33, kcal: 116, carbs: 1.33, sugars: 1.33, protein: 7.2, fat: 8.8, satFat: 5.6, transFat: 0, fiber: 0, sodium: 173.33 },
        { foodName: "Mel", qty: 0.5, kcal: 30.5, carbs: 8.25, sugars: 8.2, protein: 0.05, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 0.5 },
        { foodName: "Banana prata", qty: 1.11, kcal: 88.89, carbs: 22.22, sugars: 13.33, protein: 1.11, fat: 0.22, satFat: 0, transFat: 0, fiber: 2.22, sodium: 1.11 },
      ],
    },
    {
      nome: "Dieta 14/12 · Almoço (marmita)",
      horario: "12:00",
      itens: [
        { foodName: "Peito de frango cozido", qty: 1.2, kcal: 195.6, carbs: 0, sugars: 0, protein: 37.8, fat: 3.84, satFat: 1.2, transFat: 0, fiber: 0, sodium: 43.2 },
        { foodName: "Arroz branco cozido", qty: 2.5, kcal: 320, carbs: 70, sugars: 0, protein: 6.25, fat: 0.5, satFat: 0, transFat: 0, fiber: 1, sodium: 2.5 },
        { foodName: "Sal de cozinha", qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
      ],
    },
    {
      nome: "Dieta 14/12 · Lanche da tarde",
      horario: "16:00",
      itens: [
        { foodName: "Whey Dark Lab (Cookies n Cream)", qty: 1, kcal: 105, carbs: 4.8, sugars: 3.2, protein: 21, fat: 0.3, satFat: 0, transFat: 0, fiber: 0, sodium: 54 },
        { foodName: "Banana nanica", qty: 0.83, kcal: 91.67, carbs: 23.83, sugars: 16.67, protein: 1.42, fat: 0.08, satFat: 0, transFat: 0, fiber: 1.92, sodium: 0.83 },
        { foodName: "Paçoca", qty: 0.75, kcal: 72, carbs: 7.8, sugars: 6.45, protein: 1.88, fat: 3.75, satFat: 0.68, transFat: 0, fiber: 0.75, sodium: 33.75 },
        { foodName: "Leite de vaca desnatado em pó", qty: 1.25, kcal: 90.5, carbs: 13.25, sugars: 13.25, protein: 8.63, fat: 0.25, satFat: 0.13, transFat: 0, fiber: 0, sodium: 107.5 },
      ],
    },
    {
      nome: "Dieta 14/12 · Jantar (marmita)",
      horario: "19:30",
      itens: [
        { foodName: "Músculo bovino cozido", qty: 1.1, kcal: 213.4, carbs: 0, sugars: 0, protein: 34.32, fat: 7.37, satFat: 2.2, transFat: 0, fiber: 0, sodium: 68.2 },
        { foodName: "Arroz branco cozido", qty: 2.5, kcal: 320, carbs: 70, sugars: 0, protein: 6.25, fat: 0.5, satFat: 0, transFat: 0, fiber: 1, sodium: 2.5 },
        { foodName: "Sal de cozinha", qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
      ],
    },
  ],
  observacoes: [
    "Mesma dieta todos os dias, inclusive nos de bicicleta \u2014 foi pedido do Victor, e com 28 km/dia os n\u00fameros fecham sem bloco extra.",
    "Legume \u00e0 vontade nas marmitas, sem pesar: 100g de br\u00f3colis s\u00e3o 25 kcal e de salada 10, cabe no erro da balan\u00e7a.",
    "Almo\u00e7o e jantar s\u00e3o intercambi\u00e1veis \u2014 120g de frango ou 110g de carne de panela, 17 kcal de diferen\u00e7a.",
    "Comendo fora: 0,45 kg de comanda no lugar de uma marmita.",
    "O sal entra como item (1g por marmita). Sem ele o dia dava 710mg de s\u00f3dio, metade do adequado \u2014 era a planilha que n\u00e3o contava o tempero.",
    "Com a bike 3x/semana (28 km/dia, ~800 kcal), o d\u00e9ficit fica em ~760 kcal/dia, ou 0,8% do peso por semana.",
  ],
};
