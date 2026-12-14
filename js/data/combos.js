// Combos pré-definidos. Editáveis e ampliáveis pelo usuário em Mais > Combos de refeição.
const COMBOS_PADRAO = [

  // Dieta provisoria de 14/12/2026, montada ate a nutri fechar a definitiva. Mesma coisa todos
  // os dias, por pedido do Victor: 1.984 kcal, 143g de proteina, 260g de carboidrato.
  //
  // O SAL ESTA LISTADO DE PROPOSITO. Sem ele o dia fecha em 710mg de sodio, metade da ingestao
  // adequada de 1.500mg - e isso nao era a dieta ser pobre em sodio, era a planilha nao contar
  // o tempero das marmitas. Com 1g em cada uma, fecha em 1.496mg.
  //
  // Almoco e jantar sao intercambiaveis: 120g de frango ou 110g de carne de panela dao 516 e
  // 533 kcal. Diferenca de 17 kcal, entao tanto faz qual pote vai em qual refeicao.
  {
    nome: 'Dieta 14/12 · Pré-treino',
    horario: '05:30',
    itens: [
      { foodName: 'Paçoca', qty: 0.75, kcal: 72, carbs: 7.8, sugars: 6.45, protein: 1.88, fat: 3.75, satFat: 0.68, transFat: 0, fiber: 0.75, sodium: 33.75 },
    ],
  },
  {
    nome: 'Dieta 14/12 · Café da manhã (crepioca)',
    horario: '06:30',
    itens: [
      { foodName: 'Ovo cru', qty: 2, kcal: 144, carbs: 1.6, sugars: 1.6, protein: 13, fat: 9, satFat: 2.8, transFat: 0, fiber: 0, sodium: 168 },
      { foodName: 'Tapioca (goma hidratada)', qty: 1.2, kcal: 106.8, carbs: 26.4, sugars: 0.24, protein: 0.12, fat: 0, satFat: 0, transFat: 0, fiber: 0.36, sodium: 1.2 },
      { foodName: 'Leite desnatado', qty: 0.25, kcal: 17.5, carbs: 2.45, sugars: 2.45, protein: 1.7, fat: 0.1, satFat: 0.05, transFat: 0, fiber: 0, sodium: 20 },
      { foodName: 'Queijo minas frescal', qty: 1.33, kcal: 116, carbs: 1.33, sugars: 1.33, protein: 7.2, fat: 8.8, satFat: 5.6, transFat: 0, fiber: 0, sodium: 173.33 },
      { foodName: 'Mel', qty: 0.5, kcal: 30.5, carbs: 8.25, sugars: 8.2, protein: 0.05, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 0.5 },
      { foodName: 'Banana prata', qty: 1.11, kcal: 88.89, carbs: 22.22, sugars: 13.33, protein: 1.11, fat: 0.22, satFat: 0, transFat: 0, fiber: 2.22, sodium: 1.11 },
    ],
  },
  {
    nome: 'Dieta 14/12 · Almoço (marmita)',
    horario: '12:00',
    itens: [
      { foodName: 'Peito de frango cozido', qty: 1.2, kcal: 195.6, carbs: 0, sugars: 0, protein: 37.8, fat: 3.84, satFat: 1.2, transFat: 0, fiber: 0, sodium: 43.2 },
      { foodName: 'Arroz branco cozido', qty: 2.5, kcal: 320, carbs: 70, sugars: 0, protein: 6.25, fat: 0.5, satFat: 0, transFat: 0, fiber: 1, sodium: 2.5 },
      { foodName: 'Sal de cozinha', qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
    ],
  },
  {
    nome: 'Dieta 14/12 · Lanche da tarde',
    horario: '16:00',
    itens: [
      { foodName: 'Whey Dark Lab (Cookies n Cream)', qty: 1, kcal: 105, carbs: 4.8, sugars: 3.2, protein: 21, fat: 0.3, satFat: 0, transFat: 0, fiber: 0, sodium: 54 },
      { foodName: 'Banana nanica', qty: 0.83, kcal: 91.67, carbs: 23.83, sugars: 16.67, protein: 1.42, fat: 0.08, satFat: 0, transFat: 0, fiber: 1.92, sodium: 0.83 },
      { foodName: 'Paçoca', qty: 0.75, kcal: 72, carbs: 7.8, sugars: 6.45, protein: 1.88, fat: 3.75, satFat: 0.68, transFat: 0, fiber: 0.75, sodium: 33.75 },
      { foodName: 'Leite de vaca desnatado em pó', qty: 1.25, kcal: 90.5, carbs: 13.25, sugars: 13.25, protein: 8.63, fat: 0.25, satFat: 0.13, transFat: 0, fiber: 0, sodium: 107.5 },
    ],
  },
  {
    nome: 'Dieta 14/12 · Jantar (marmita)',
    horario: '19:30',
    itens: [
      { foodName: 'Músculo bovino cozido', qty: 1.1, kcal: 213.4, carbs: 0, sugars: 0, protein: 34.32, fat: 7.37, satFat: 2.2, transFat: 0, fiber: 0, sodium: 68.2 },
      { foodName: 'Arroz branco cozido', qty: 2.5, kcal: 320, carbs: 70, sugars: 0, protein: 6.25, fat: 0.5, satFat: 0, transFat: 0, fiber: 1, sodium: 2.5 },
      { foodName: 'Sal de cozinha', qty: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },
    ],
  },
  {
    nome: 'Nutricionista - Refeição 1 (Pré-treino)',
    horario: '05:30',
    itens: [
      { foodName: 'Paçoquita', qty: 1, kcal: 80, carbs: 7.5, sugars: 7.2, protein: 2.7, fat: 4.2, satFat: 0.6, transFat: 0, fiber: 0.6, sodium: 28 },
    ],
  },
  {
    nome: 'Nutricionista - Refeição 2',
    horario: '08:00',
    itens: [
      { foodName: 'Pão de forma integral', qty: 2, kcal: 120, carbs: 22, sugars: 3, protein: 6, fat: 1.6, satFat: 0.4, transFat: 0, fiber: 3.6, sodium: 220 },
      { foodName: 'Ovo frito (chapa untada, sem óleo)', qty: 2, kcal: 164, carbs: 1.2, sugars: 1.2, protein: 13, fat: 11.6, satFat: 3.6, transFat: 0, fiber: 0, sodium: 140 },
      { foodName: 'Queijo mussarela', qty: 0.5, kcal: 45, carbs: 0.3, sugars: 0.3, protein: 3.3, fat: 3.45, satFat: 2.05, transFat: 0, fiber: 0, sodium: 88 },
    ],
  },
  {
    nome: 'Nutricionista - Refeição 3 (Almoço)',
    horario: '12:30',
    itens: [
      { foodName: 'Arroz branco cozido', qty: 1.1, kcal: 140.8, carbs: 30.8, sugars: 0, protein: 2.75, fat: 0.22, satFat: 0, transFat: 0, fiber: 0.44, sodium: 1.1 },
      { foodName: 'Peito de frango grelhado', qty: 1.5, kcal: 238.5, carbs: 0, sugars: 0, protein: 48, fat: 4.5, satFat: 1.35, transFat: 0, fiber: 0, sodium: 111 },
      { foodName: 'Salada crua (mix de folhas e legumes)', qty: 1.5, kcal: 30, carbs: 5.25, sugars: 2.25, protein: 2.25, fat: 0.3, satFat: 0, transFat: 0, fiber: 3, sodium: 22.5 },
      { foodName: 'Suco Zero (em pó, sem açúcar)', qty: 1.25, kcal: 6.25, carbs: 1.25, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 12.5 },
    ],
  },
  {
    nome: 'Nutricionista - Refeição 4',
    horario: '16:00',
    itens: [
      { foodName: 'Whey protein (pó)', qty: 1, kcal: 120, carbs: 3, sugars: 2, protein: 24, fat: 1.5, satFat: 0.5, transFat: 0, fiber: 0, sodium: 50 },
      { foodName: 'Leite desnatado', qty: 1, kcal: 70, carbs: 9.8, sugars: 9.8, protein: 6.8, fat: 0.4, satFat: 0.2, transFat: 0, fiber: 0, sodium: 80 },
    ],
  },
  {
    nome: 'Nutricionista - Refeição 5 (Jantar Airfryer)',
    horario: '20:00',
    itens: [
      { foodName: 'Batata inglesa crua', qty: 2.7, kcal: 207.9, carbs: 47.25, sugars: 2.16, protein: 5.4, fat: 0.27, satFat: 0, transFat: 0, fiber: 3.51, sodium: 16.2 },
      { foodName: 'Peito de frango grelhado', qty: 1.5, kcal: 238.5, carbs: 0, sugars: 0, protein: 48, fat: 4.5, satFat: 1.35, transFat: 0, fiber: 0, sodium: 111 },
      { foodName: 'Salada crua (mix de folhas e legumes)', qty: 1.5, kcal: 30, carbs: 5.25, sugars: 2.25, protein: 2.25, fat: 0.3, satFat: 0, transFat: 0, fiber: 3, sodium: 22.5 },
      { foodName: 'Suco Zero (em pó, sem açúcar)', qty: 1.25, kcal: 6.25, carbs: 1.25, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 12.5 },
    ],
  },
];
