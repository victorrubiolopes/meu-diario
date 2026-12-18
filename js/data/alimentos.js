// Valores nutricionais de referência (aproximados, baseados em tabelas nutricionais
// padrão como a TACO). Editáveis e ampliáveis pelo usuário na biblioteca.
// categoria: usada só pra sugestão de refeições (método do prato) quando não há
// dieta específica cadastrada — 'proteina' | 'carboidrato' | 'fruta' | 'legume' | 'outro'.
const ALIMENTOS_PADRAO = [
  { name: 'Arroz branco cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 128, carbs: 28, sugars: 0, protein: 2.5, fat: 0.2, satFat: 0, transFat: 0, fiber: 0.4, sodium: 1 },
  // Arroz de sushi/poke: arroz branco cozido temperado com vinagre, açúcar e sal. Referência
  // por 100g: 95g de 'Arroz branco cozido' mais ~3g de açúcar do tempero.
  // Só 2 kcal a mais que o arroz branco puro, mas o sódio vai de 1 pra 250 por causa do sal
  // do tempero — num poke grande, a base de arroz sozinha já põe ~670mg de sódio no prato.
  { name: 'Gohan (arroz japonês temperado)', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 130, carbs: 29.6, sugars: 3, protein: 2.4, fat: 0.2, satFat: 0, transFat: 0, fiber: 0.4, sodium: 250 },
  // Arroz refogado com charque/carne seca, cebola e tomate. Composição de referência por
  // 100g: 70g de arroz branco cozido, 18g de carne seca, 4g de óleo do refogado e 8g de
  // cebola/tomate.
  // Não é "arroz com uma carninha": tem 40% mais caloria que o arroz branco puro (180 contra
  // 128) porque leva óleo E charque, que é a carne mais gorda da biblioteca (21,9g/100g).
  // O sódio também salta — 450 contra 1 do arroz branco — e vem todo da carne seca.
  { name: 'Arroz carreteiro', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 180, carbs: 20, sugars: 0.8, protein: 6.6, fat: 7.9, satFat: 2.5, transFat: 0.1, fiber: 0.8, sodium: 450 },
  { name: 'Feijão carioca cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 76, carbs: 13.6, sugars: 0.3, protein: 4.8, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 8.5, sodium: 2 },
  { name: 'Peito de frango grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 159, carbs: 0, sugars: 0, protein: 32, fat: 2.5, satFat: 0.8, transFat: 0, fiber: 0, sodium: 50 },
  { name: 'Ovo cozido', categoria: 'proteina', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 73, carbs: 0.3, sugars: 0.3, protein: 6.7, fat: 4.8, satFat: 1.4, transFat: 0, fiber: 0, sodium: 73 },
  { name: 'Pão francês', categoria: 'carboidrato', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 150, carbs: 28, sugars: 1, protein: 4, fat: 1.5, satFat: 0.3, transFat: 0, fiber: 1.3, sodium: 290 },
  { name: 'Banana prata', categoria: 'fruta', portionLabel: '1 unidade (90g)', portionGrams: 90, kcal: 80, carbs: 20, sugars: 12, protein: 1, fat: 0.2, satFat: 0, transFat: 0, fiber: 2, sodium: 1 },
  { name: 'Banana nanica', categoria: 'fruta', portionLabel: '1 unidade (120g)', portionGrams: 120, kcal: 110, carbs: 28.6, sugars: 20, protein: 1.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.3, sodium: 1 },
  { name: 'Batata doce cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 77, carbs: 18.4, sugars: 3.5, protein: 0.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.2, sodium: 3 },
  { name: 'Leite integral', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 122, carbs: 9.6, sugars: 9.6, protein: 6.4, fat: 6.6, satFat: 4, transFat: 0.2, fiber: 0, sodium: 76 },
  // Leite em PÓ integral (TACO). É leite com a água tirada, então os valores por 100g são
  // ~8x os do líquido: uma colher de sopa rasa (10g) tem a proteína de 80ml de leite.
  // Atenção à saturada: 17,3g por 100g faz de 10g de pó 1,7g de saturada — pouco sozinho,
  // mas é o tipo de item que passa despercebido porque 'é só uma colher'.
  { name: 'Leite em pó integral', categoria: 'outro', portionLabel: '1 colher sopa rasa (10g)', portionGrams: 10, kcal: 49.7, carbs: 3.8, sugars: 3.8, protein: 2.5, fat: 2.7, satFat: 1.7, transFat: 0.1, fiber: 0, sodium: 37 },
  { name: 'Iogurte natural integral', categoria: 'outro', portionLabel: '1 pote (170g)', portionGrams: 170, kcal: 105, carbs: 7.7, sugars: 7.7, protein: 6, fat: 5.9, satFat: 3.8, transFat: 0, fiber: 0, sodium: 76 },
  { name: 'Aveia em flocos', categoria: 'carboidrato', portionLabel: '1 colher sopa (30g)', portionGrams: 30, kcal: 117, carbs: 20, sugars: 0.5, protein: 4.2, fat: 2.3, satFat: 0.4, transFat: 0, fiber: 3, sodium: 2 },
  // Farelo de aveia: a casca moída, não o flocos. Mais fibra e mais proteína que o flocos
  // (10 contra 10 de fibra por 100g — mas 15 contra 14 de proteína), e beta-glucana
  // concentrada, que é a fração ligada à redução de LDL.
  // Valores de rótulo típico de marca brasileira (Quaker/Yoki), NÃO de um pacote específico:
  // se o seu trouxer rótulo, mande que eu alinho. Atwater fecha em +1,2%.
  { name: 'Farelo de aveia', categoria: 'carboidrato', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 55, carbs: 8.6, sugars: 0.2, protein: 2.3, fat: 1.2, satFat: 0.2, transFat: 0, fiber: 1.5, sodium: 0.5 },
  { name: 'Whey protein (pó)', categoria: 'proteina', portionLabel: '1 scoop (30g)', portionGrams: 30, kcal: 120, carbs: 3, sugars: 2, protein: 24, fat: 1.5, satFat: 0.5, transFat: 0, fiber: 0, sodium: 50 },
  { name: 'Whey Protein Growth Chocolate', categoria: 'proteina', portionLabel: '30g (2 dosadores)', portionGrams: 30, kcal: 122, carbs: 2.7, sugars: 1.7, protein: 23, fat: 2.1, satFat: 0.9, transFat: 0, fiber: 0, sodium: 45 },
  // Do ROTULO do pacote (foto de 14/12/2026), nao de tabela: 105 kcal e 21g de proteina por
  // dosador de 30g. A tabela do pacote tem os aminoacidos desalinhados na coluna, o que deixa
  // ambiguo se a gordura e 0,3g ou 1,167g. Atwater decide: com 0,3g da 105,9 kcal contra 105
  // declarado (+0,9%); com 1,167g daria 113,7 (+8,3%). O 1167 e a Valina - 5,6% da proteina,
  // que e o valor tipico de whey. Por isso 0,3g.
  //
  // 350 kcal/100g e 70% de proteina: e CONCENTRADO, nao isolado (isolado passa de 85%). Isso
  // confirma POR ROTULO o que a Gabi recebeu como observacao - o plano dela contava com teor
  // maior. O generico que eu usava antes (400 kcal, 80% de proteina) superestimava em 14%.
  { name: 'Whey Dark Lab (Cookies n Cream)', categoria: 'proteina', portionLabel: '1 dosador (30g)', portionGrams: 30, kcal: 105, carbs: 4.8, sugars: 3.2, protein: 21, fat: 0.3, satFat: 0, transFat: 0, fiber: 0, sodium: 54 },
  { name: 'Pão de forma integral', categoria: 'carboidrato', portionLabel: '1 fatia (25g)', portionGrams: 25, kcal: 63, carbs: 12.5, sugars: 1.5, protein: 2.4, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 1.7, sodium: 127 },
  // Lido do rótulo (foto da embalagem de 500g). Valores declarados por 100g: 261 kcal,
  // 52 C, 5,4 açúcares (4,8 adicionados), 8,1 P, 2,4 G, 0,5 sat, 0 trans, 3,1 fibra,
  // 356 sódio. Atwater fecha em -0,4%.
  //
  // A FATIA SÃO 36g, e isso não está escrito em lugar nenhum do rótulo — sai da porção:
  // "50 g (1 + 7/18 da fatia)" → 50 ÷ (25/18) = 36,0g. Confere com a embalagem: 10 porções
  // de 50g = 500g, que dá ~14 fatias.
  // Como a porção aqui é a FATIA, lançar por grama ou por fatia dá no mesmo — "2 fatias" e
  // "72g" caem no mesmo valor, porque tudo escala por portionGrams.
  //
  // É a versão de fatia grossa do Artesano: a fatia pesa 36g contra os 25g de um pão de
  // forma comum, então UMA fatia desta já é quase uma e meia daquelas.
  { name: 'Pão Artesano Pão na Chapa Pullman', categoria: 'carboidrato', portionLabel: '1 fatia (36g)', portionGrams: 36, kcal: 94, carbs: 18.7, sugars: 1.9, protein: 2.9, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 1.1, sodium: 128 },
  // Lido do rótulo (Casa de Pães Integral, pacote de 450g). Por 100g: 310 kcal, 40 C,
  // 1,8 açúcares (0,9 adicionados), 8,3 P, 13 G, 2 sat, 0 trans, 7,4 fibra, 273 sódio.
  // Atwater fecha em -0,1%. A fatia são 35g, da porção "50 g (1 + 3/7 fatias)".
  //
  // NÃO é pão de forma integral de supermercado — é outra categoria de alimento:
  //   Pão de forma integral ... 252 kcal/100g, 3,6 G, fibra ~4
  //   Artesano Pão na Chapa .... 261 kcal/100g, 2,4 G, fibra 3,1
  //   ESTE .................... 310 kcal/100g, 13 G, fibra 7,4
  // Os 13g de gordura vêm de semente/castanha na massa, e são eles que puxam a caloria.
  // Em troca, a fibra é o dobro. Duas fatias já dão 5,2g de fibra — 21% do dia.
  { name: 'Pão 100% integral (Casa de Pães Integral)', categoria: 'carboidrato', portionLabel: '1 fatia (35g)', portionGrams: 35, kcal: 109, carbs: 14, sugars: 0.6, protein: 2.9, fat: 4.6, satFat: 0.7, transFat: 0, fiber: 2.6, sodium: 96 },
  // Pão de hambúrguer GENÉRICO, valor de referência. NÃO é de rótulo.
  // CUIDADO: existe um "Pão para hambúrguer" nesta mesma biblioteca, e aquele É de rótulo.
  // Os nomes são quase iguais e os valores não: 145 vs 137 kcal, e a proteína vai de 4,5 para
  // 6,5g (44% a mais). Em 04/12/2026 eu peguei este aqui achando que o outro não existia,
  // justamente porque procurei pela marca e não comparei os candidatos. Tendo o rótulo em
  // mãos, use SEMPRE o "Pão para hambúrguer"; este fica para pão de padaria, sem embalagem.
  { name: 'Pão de hambúrguer', categoria: 'carboidrato', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 145, carbs: 26, sugars: 3, protein: 4.5, fat: 2.5, satFat: 0.6, transFat: 0, fiber: 1, sodium: 260 },
  { name: 'Carne bovina moída magra cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 172, carbs: 0, sugars: 0, protein: 26, fat: 7, satFat: 2.8, transFat: 0.3, fiber: 0, sodium: 65 },
  { name: 'Tilápia grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 128, carbs: 0, sugars: 0, protein: 26.2, fat: 2.7, satFat: 0.9, transFat: 0, fiber: 0, sodium: 56 },
  { name: 'Salmão grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 208, carbs: 0, sugars: 0, protein: 22, fat: 13, satFat: 3.1, transFat: 0, fiber: 0, sodium: 59 },
  // Salmão cru de sashimi/poke (atlântico de cativeiro, que é o que se usa aqui).
  // Quase a mesma caloria do grelhado: cru tem mais água, mas o grelhado perde água e
  // concentra — os dois acabam perto de 200 kcal/100g. A diferença real é o sódio, que no
  // cru é só o do próprio peixe.
  { name: 'Salmão cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 200, carbs: 0, sugars: 0, protein: 20, fat: 13, satFat: 3, transFat: 0, fiber: 0, sodium: 50 },
  { name: 'Brócolis cozido', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 25, carbs: 4.4, sugars: 0, protein: 2.1, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 3.4, sodium: 10 },
  { name: 'Brócolis cru', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 25, carbs: 4, sugars: 0, protein: 3.6, fat: 0.3, satFat: 0.1, transFat: 0, fiber: 2.9, sodium: 2 },
  { name: 'Alface', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 15, carbs: 2.9, sugars: 0.8, protein: 1.4, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.3, sodium: 28 },
  { name: 'Tomate', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 18, carbs: 3.9, sugars: 2.6, protein: 0.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.2, sodium: 5 },
  { name: 'Cenoura crua', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 41, carbs: 9.6, sugars: 4.7, protein: 0.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.8, sodium: 69 },
  { name: 'Alho cru', categoria: 'legume', portionLabel: '1 dente (3g)', portionGrams: 3, kcal: 3, carbs: 0.7, sugars: 0, protein: 0.2, fat: 0, satFat: 0, transFat: 0, fiber: 0.1, sodium: 0 },
  { name: 'Beterraba crua', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 49, carbs: 11.1, sugars: 0, protein: 1.9, fat: 0.1, satFat: 0, transFat: 0, fiber: 3.4, sodium: 23 },
  { name: 'Couve manteiga crua', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 27, carbs: 4.3, sugars: 0, protein: 2.9, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 3.1, sodium: 18 },
  { name: 'Couve manteiga refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 90, carbs: 8.7, sugars: 0, protein: 1.7, fat: 6.6, satFat: 1, transFat: 0, fiber: 5.7, sodium: 6 },
  { name: 'Couve-flor crua', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 23, carbs: 4.5, sugars: 0, protein: 1.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.4, sodium: 11 },
  { name: 'Espinafre cru', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 16, carbs: 2.6, sugars: 0, protein: 2, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.1, sodium: 2 },
  { name: 'Espinafre Nova Zelândia refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 67, carbs: 4.2, sugars: 0, protein: 2.7, fat: 5.4, satFat: 0.8, transFat: 0, fiber: 2.5, sodium: 17 },
  { name: 'Farinha de mandioca crua', categoria: 'carboidrato', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 54, carbs: 13.2, sugars: 0, protein: 0.2, fat: 0, satFat: 0, transFat: 0, fiber: 1, sodium: 7 },
  { name: 'Farinha de mandioca torrada', categoria: 'carboidrato', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 55, carbs: 13.4, sugars: 0, protein: 0.2, fat: 0, satFat: 0, transFat: 0, fiber: 1, sodium: 0 },
  { name: 'Abacate', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 96, carbs: 6, sugars: 0.7, protein: 1.2, fat: 8.4, satFat: 1.6, transFat: 0, fiber: 6.3, sodium: 8 },
  // CORRIGIDO em 18/12/2026: estava com 13,5g de gordura numa porção de 13g, o que é
  // fisicamente impossível — azeite é ~100% gordura, então 13g de azeite têm 13g de
  // gordura. Os valores antigos eram de uma colher de 13,5g com o peso da porção
  // escrito como 13. Superestimava a gordura em 4%. Base: 884 kcal e 13,8g de
  // saturada por 100g.
  { name: 'Azeite de oliva', categoria: 'outro', portionLabel: '1 colher sopa (13g)', portionGrams: 13, kcal: 115, carbs: 0, sugars: 0, protein: 0, fat: 13, satFat: 1.8, transFat: 0, fiber: 0, sodium: 0 },
  // Óleo de soja, o de cozinha mais comum no Brasil. Mesma caloria do azeite por grama
  // (884/100g, ambos gordura pura); o que muda é o perfil — mais saturada e muito mais
  // poli-insaturada, menos monoinsaturada. Pra contagem de caloria dá no mesmo.
  { name: 'Óleo de soja', categoria: 'outro', portionLabel: '1 colher sopa (13g)', portionGrams: 13, kcal: 115, carbs: 0, sugars: 0, protein: 0, fat: 13, satFat: 2, transFat: 0, fiber: 0, sodium: 0 },
  { name: 'Amendoim torrado', categoria: 'outro', portionLabel: '1 punhado (30g)', portionGrams: 30, kcal: 170, carbs: 6, sugars: 1.3, protein: 7.7, fat: 14.5, satFat: 2, transFat: 0, fiber: 2.4, sodium: 5 },
  { name: 'Queijo minas frescal', categoria: 'outro', portionLabel: '1 fatia (30g)', portionGrams: 30, kcal: 87, carbs: 1, sugars: 1, protein: 5.4, fat: 6.6, satFat: 4.2, transFat: 0, fiber: 0, sodium: 130 },
  { name: 'Requeijão', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 55, carbs: 0.7, sugars: 0.7, protein: 1.8, fat: 5, satFat: 3.2, transFat: 0, fiber: 0, sodium: 90 },
  { name: 'Macarrão cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 158, carbs: 31, sugars: 1.1, protein: 5.8, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 1.8, sodium: 1 },
  { name: 'Molho de tomate', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 40, carbs: 8, sugars: 5, protein: 1.5, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 1.5, sodium: 380 },
  { name: 'Mandioca cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 125, carbs: 30, sugars: 1.7, protein: 0.6, fat: 0.3, satFat: 0.1, transFat: 0, fiber: 1.6, sodium: 4 },
  { name: 'Laranja', categoria: 'fruta', portionLabel: '1 unidade (150g)', portionGrams: 150, kcal: 70, carbs: 17, sugars: 14, protein: 1.4, fat: 0.2, satFat: 0, transFat: 0, fiber: 3.4, sodium: 0 },
  { name: 'Maçã', categoria: 'fruta', portionLabel: '1 unidade (130g)', portionGrams: 130, kcal: 68, carbs: 18, sugars: 14, protein: 0.3, fat: 0.2, satFat: 0, transFat: 0, fiber: 3, sodium: 1 },
  { name: 'Chocolate amargo 70%', categoria: 'outro', portionLabel: '25g', portionGrams: 25, kcal: 140, carbs: 12, sugars: 8, protein: 2, fat: 10, satFat: 6, transFat: 0, fiber: 3, sodium: 3 },
  { name: 'Açúcar refinado', categoria: 'outro', portionLabel: '1 colher sopa (12g)', portionGrams: 12, kcal: 46, carbs: 12, sugars: 12, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 0 },
  { name: 'Água de coco', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 38, carbs: 9, sugars: 8, protein: 0.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 0, sodium: 45 },
  { name: 'Mel de abelha', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 51, carbs: 14.7, sugars: 14.7, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0.1, sodium: 3 },
  { name: 'Chocolate meio amargo', categoria: 'outro', portionLabel: '25g', portionGrams: 25, kcal: 139, carbs: 14.9, sugars: 10, protein: 1.7, fat: 8.5, satFat: 5.1, transFat: 0, fiber: 0.6, sodium: 21 },
  // APROXIMADO: cupcake é de padaria/caseiro, não tem rótulo. Montado por composição,
  // assumindo a unidade padrão de 60g = 45g de massa de chocolate + 15g de ganache meio
  // amarga. Dá 403 kcal/100g, dentro da faixa de bolo com cobertura (380-420).
  // A cobertura é metade da gordura: se o seu vier SEM ganache, use ~167 kcal na unidade
  // em vez de 242. O tamanho não é problema — o app escala pelo peso, então pesar resolve;
  // o que muda de verdade o valor por grama é ter ou não cobertura.
  { name: 'Cupcake de chocolate meio amargo (aprox.)', categoria: 'outro', portionLabel: '1 unidade (60g)', portionGrams: 60, kcal: 242, carbs: 28, sugars: 20, protein: 2.9, fat: 13, satFat: 7, transFat: 0, fiber: 2, sodium: 200 },
  { name: 'Shoyu (molho de soja)', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 9, carbs: 1.7, sugars: 0.3, protein: 0.5, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 754 },
  // Valores de rótulo (pote artesanal de 500g, porção de 20g = 1 colher de sopa).
  // Substituem os anteriores, que estavam impossíveis pra um doce à base de leite:
  // 0g de gordura, 0,2g de proteína e 1g de fibra (doce de leite não tem fibra nenhuma),
  // dando 200kcal/100g contra os ~300 reais.
  // O rótulo é do formato antigo (declara Colesterol e Cálcio, que a RDC 429 tirou) e por
  // isso não traz linha de açúcares totais. Como doce de leite é literalmente leite +
  // açúcar, todo o carboidrato é açúcar — daí sugars = carbs.
  // Colesterol (6mg) e cálcio (50mg) do rótulo não têm campo no schema e ficaram de fora.
  { name: 'Doce de leite', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 60, carbs: 11, sugars: 11, protein: 1.4, fat: 1.5, satFat: 1, transFat: 0, fiber: 0, sodium: 20 },
  // Mesmos valores do genérico acima, porque foi o rótulo DESTE pote (500g) que corrigiu
  // aquela entrada. Existe separado só pra dar o nome da marca a quem quer registrar
  // exatamente o que comprou — mesma ideia do 'Requeijão light 61% menos gordura'.
  { name: 'Doce de leite argentino Toco', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 60, carbs: 11, sugars: 11, protein: 1.4, fat: 1.5, satFat: 1, transFat: 0, fiber: 0, sodium: 20 },
  { name: 'Azeitona em conserva', categoria: 'outro', portionLabel: '5 unidades (15g)', portionGrams: 15, kcal: 29, carbs: 0.8, sugars: 0, protein: 0.2, fat: 3, satFat: 0.4, transFat: 0, fiber: 0.7, sodium: 202 },
  // Maionese tradicional. CORRIGIDA em 29/11: a entrada anterior era impossível em três
  // pontos — declarava 0,6g de FIBRA numa emulsão de óleo, ovo e vinagre (fibra ali é zero),
  // 7mg de sódio por colher (47mg/100g, quando maionese salgada fica perto de 670mg/100g), e
  // 167 kcal/100g, que é abaixo até de maionese light. O curioso é que ela fechava no Atwater
  // (18,7g de gordura x 9 = 168), então o teste de consistência interna NÃO pegaria: era um
  // perfil de light coerente consigo mesmo, com rótulo de tradicional. Serve de lição — bater
  // o Atwater prova que os macros conversam entre si, não que são do alimento certo.
  // Valores agora são de REFERÊNCIA para maionese tradicional brasileira (~300 kcal/100g,
  // 30g de gordura). Um rótulo fotografado substitui isto na hora.
  { name: 'Maionese tradicional', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 45, carbs: 0.8, sugars: 0.3, protein: 0.2, fat: 4.5, satFat: 0.5, transFat: 0, fiber: 0, sodium: 100 },
  { name: 'Vaca atolada', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 145, carbs: 10.1, sugars: 1, protein: 5.1, fat: 9.3, satFat: 3.5, transFat: 0, fiber: 0.2, sodium: 5 },
  { name: 'Vatapá', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 255, carbs: 9.7, sugars: 1, protein: 6, fat: 23.2, satFat: 5, transFat: 0, fiber: 0.7, sodium: 26 },
  { name: 'Virado à paulista', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 307, carbs: 14.1, sugars: 1, protein: 10.2, fat: 25.6, satFat: 9, transFat: 0, fiber: 2.2, sodium: 880 },
  { name: 'Yakisoba', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 113, carbs: 18.3, sugars: 2, protein: 7.5, fat: 2.6, satFat: 0.5, transFat: 0, fiber: 1.1, sodium: 346 },
  { name: 'Barra de cereal', categoria: 'outro', portionLabel: '1 unidade (25g)', portionGrams: 25, kcal: 95, carbs: 18, sugars: 8, protein: 1.5, fat: 2, satFat: 1, transFat: 0, fiber: 1, sodium: 40 },
  { name: 'Sardinha em lata', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 208, carbs: 0, sugars: 0, protein: 24.6, fat: 11.5, satFat: 1.5, transFat: 0, fiber: 0, sodium: 400 },
  { name: 'Grão de bico cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 164, carbs: 27, sugars: 4.8, protein: 8.9, fat: 2.6, satFat: 0.3, transFat: 0, fiber: 7.6, sodium: 7 },

  // Leguminosas (fonte: TACO 4ª ed.)
  { name: 'Feijão preto cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 77, carbs: 14, sugars: 0, protein: 4.5, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 8.4, sodium: 2 },
  { name: 'Feijão fradinho cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 78, carbs: 13.5, sugars: 0, protein: 5.1, fat: 0.6, satFat: 0.1, transFat: 0, fiber: 7.5, sodium: 1 },
  { name: 'Feijão jalo cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 93, carbs: 16.5, sugars: 0, protein: 6.1, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 13.9, sodium: 1 },
  { name: 'Feijão rajado cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 85, carbs: 15.3, sugars: 0, protein: 5.5, fat: 0.4, satFat: 0.1, transFat: 0, fiber: 9.3, sodium: 1 },
  { name: 'Feijão rosinha cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 68, carbs: 11.8, sugars: 0, protein: 4.5, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 4.8, sodium: 2 },
  { name: 'Feijão roxo cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 77, carbs: 12.9, sugars: 0, protein: 5.7, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 11.5, sodium: 1 },
  { name: 'Ervilha fresca (em vagem)', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 88, carbs: 14.2, sugars: 4, protein: 7.5, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 9.7, sodium: 1 },
  { name: 'Ervilha enlatada drenada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 74, carbs: 13.4, sugars: 3.5, protein: 4.6, fat: 0.4, satFat: 0.1, transFat: 0, fiber: 5.1, sodium: 372 },
  { name: 'Amendoim cru', categoria: 'outro', portionLabel: '1 punhado (30g)', portionGrams: 30, kcal: 163, carbs: 6.1, sugars: 1, protein: 8.2, fat: 13.2, satFat: 1.8, transFat: 0, fiber: 2.4, sodium: 0 },
  { name: 'Grão-de-bico cru', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 355, carbs: 57.9, sugars: 0, protein: 21.2, fat: 5.4, satFat: 0.8, transFat: 0, fiber: 12.4, sodium: 5 },

  // Ovos
  { name: 'Ovo cru', categoria: 'proteina', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 72, carbs: 0.8, sugars: 0.8, protein: 6.5, fat: 4.5, satFat: 1.4, transFat: 0, fiber: 0, sodium: 84 },
  { name: 'Clara de ovo', categoria: 'proteina', portionLabel: '1 unidade (33g)', portionGrams: 33, kcal: 17, carbs: 0.3, sugars: 0.3, protein: 3.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 0, sodium: 55 },
  { name: 'Gema de ovo', categoria: 'proteina', portionLabel: '1 unidade (17g)', portionGrams: 17, kcal: 55, carbs: 0.3, sugars: 0.3, protein: 2.7, fat: 4.5, satFat: 1.6, transFat: 0, fiber: 0, sodium: 8 },
  { name: 'Ovo frito', categoria: 'proteina', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 120, carbs: 0.6, sugars: 0.6, protein: 7.8, fat: 9.3, satFat: 2.8, transFat: 0, fiber: 0, sodium: 83 },

  // Sal refinado: NaCl e 39,34% sodio em massa, entao 1g de sal = 393mg de sodio.
  // Zero caloria e zero macro - existe aqui so pra o sodio das marmitas aparecer na conta.
  // Sem ele o dia fecha em 711mg, metade da ingestao adequada de 1500mg, o que fez parecer
  // que a dieta era pobre em sodio quando na verdade a planilha e que nao contava o tempero.
  { name: 'Sal de cozinha', categoria: 'outro', portionLabel: '1g (1/5 de colher de cha)', portionGrams: 1, kcal: 0, carbs: 0, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 393 },

  // Carnes
  // Frango (fonte: TACO 4ª ed., NEPA/UNICAMP — valores por 100g de parte comestível, sem pele)
  { name: 'Peito de frango cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 119, carbs: 0, sugars: 0, protein: 21.5, fat: 3, satFat: 0.9, transFat: 0, fiber: 0, sodium: 56 },
  { name: 'Peito de frango cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 163, carbs: 0, sugars: 0, protein: 31.5, fat: 3.2, satFat: 1, transFat: 0, fiber: 0, sodium: 36 },
  { name: 'Coxa de frango crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 120, carbs: 0, sugars: 0, protein: 17.8, fat: 4.9, satFat: 1.5, transFat: 0, fiber: 0, sodium: 98 },
  { name: 'Coxa de frango cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 167, carbs: 0, sugars: 0, protein: 26.9, fat: 5.8, satFat: 1.7, transFat: 0, fiber: 0, sodium: 64 },
  { name: 'Sobrecoxa de frango crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 162, carbs: 0, sugars: 0, protein: 17.6, fat: 9.6, satFat: 2.9, transFat: 0, fiber: 0, sodium: 80 },
  { name: 'Sobrecoxa de frango assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 233, carbs: 0, sugars: 0, protein: 29.2, fat: 12, satFat: 3.6, transFat: 0, fiber: 0, sodium: 106 },
  // ATENÇÃO: a linha acima é SEM PELE (é o que diz o cabeçalho deste bloco, mas o nome não
  // avisa — e isso já causou um lançamento subestimado em 28/09/2026). Sobrecoxa de buffet
  // quase sempre vem com a pele dourada por cima; nesse caso use a linha de baixo.
  //
  // Montada a partir da de cima pela razão carne+pele/carne do frango assado (USDA:
  // 247/209 kcal e 15,5/10,9 g de gordura na coxa assada) — a pele acrescenta ~18% de
  // caloria e ~42% de gordura, e dilui um pouco a proteína por grama.
  // Em 150g (uma sobrecoxa desossada de self-service) a diferença é de ~63 kcal e 7,5g
  // de gordura: é a escolha que mais muda o prato, não o acompanhamento.
  { name: 'Sobrecoxa de frango com pele assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 275, carbs: 0, sugars: 0, protein: 28.1, fat: 17, satFat: 5, transFat: 0, fiber: 0, sodium: 100 },
  { name: 'Carne bovina crua (patinho)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 133, carbs: 0, sugars: 0, protein: 21.7, fat: 4.5, satFat: 1.4, transFat: 0, fiber: 0, sodium: 49 },
  { name: 'Patinho grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 219, carbs: 0, sugars: 0, protein: 35.9, fat: 7.3, satFat: 2.2, transFat: 0, fiber: 0, sodium: 60 },
  { name: 'Patinho assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 199, carbs: 0, sugars: 0, protein: 36.1, fat: 5, satFat: 1.5, transFat: 0, fiber: 0, sodium: 60 },
  // Hambúrguer caseiro de patinho moído puro, sem gordura adicionada.
  // A base é o peso CRU (150g = 'Carne bovina crua (patinho)' x1,5), não o grelhado. Duas
  // versões anteriores usaram base grelhada de 90g, assumindo que a carne perde ~40% do
  // peso na chapa — número de bife bem passado, não de hambúrguer. Na prática o disco
  // frito em frigideira só untada sai perto do peso original: perde água mas reabsorve a
  // gordura que rendeu. Com base grelhada, pesar 150g e digitar 150 dava 328 kcal em vez
  // de 200 (64% a mais).
  // Peso cru é a única medida que mapeia direto pra caloria: água que evapora não leva
  // energia junto, então não importa quanto secou. Por isso o rótulo diz "crus" — é uma
  // instrução, não só uma referência.
  // O sódio é o único valor que não vem da carne: assume ~0,7g de sal no tempero (a carne
  // sozinha daria 74mg). Hambúrguer de hamburgueria NÃO serve aqui — blend artesanal leva
  // acém/costela e chega a 15-20% de gordura, quase o dobro de calorias.
  { name: 'Hambúrguer de patinho grelhado', categoria: 'proteina', portionLabel: '1 unidade (150g crus)', portionGrams: 150, kcal: 200, carbs: 0, sugars: 0, protein: 32.6, fat: 6.8, satFat: 2.1, transFat: 0, fiber: 0, sodium: 350 },
  { name: 'Coxão mole cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 169, carbs: 0, sugars: 0, protein: 21.2, fat: 8.7, satFat: 2.6, transFat: 0, fiber: 0, sodium: 61 },
  { name: 'Coxão mole assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 232, carbs: 0, sugars: 0, protein: 32.7, fat: 9.9, satFat: 3, transFat: 0, fiber: 0, sodium: 61 },
  { name: 'Coxão mole cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 219, carbs: 0, sugars: 0, protein: 32.4, fat: 8.9, satFat: 2.7, transFat: 0, fiber: 0, sodium: 44 },
  { name: 'Fraldinha crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 221, carbs: 0, sugars: 0, protein: 17.6, fat: 16.1, satFat: 4.8, transFat: 0, fiber: 0, sodium: 51 },
  { name: 'Fraldinha grelhada (churrasco/assada)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 237, carbs: 0, sugars: 0, protein: 21.6, fat: 16.8, satFat: 5, transFat: 0, fiber: 0, sodium: 226 },
  { name: 'Fraldinha cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 338, carbs: 0, sugars: 0, protein: 24.2, fat: 26, satFat: 7.8, transFat: 0, fiber: 0, sodium: 39 },
  { name: 'Acém sem gordura cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 215, carbs: 0, sugars: 0, protein: 27.3, fat: 10.9, satFat: 3.3, transFat: 0, fiber: 0, sodium: 56 },
  { name: 'Charque cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 263, carbs: 0, sugars: 0, protein: 36.4, fat: 11.9, satFat: 3.6, transFat: 0, fiber: 0, sodium: 1443 },
  { name: 'Picanha grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 289, carbs: 0, sugars: 0, protein: 26.4, fat: 19.5, satFat: 5.9, transFat: 0, fiber: 0, sodium: 60 },
  // "Baby beef" não é um corte, é a idade do boi: carne de animal jovem (até ~24 meses),
  // servida normalmente do contra-filé ou da alcatra. Mais macia e um pouco mais magra que
  // a mesma peça de boi adulto. Valores entre o 'Contra-filé sem gordura grelhado' (194) e
  // o 'Miolo de alcatra grelhado' (241), que é onde ela cai na prática.
  { name: 'Baby beef grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 220, carbs: 0, sugars: 0, protein: 32, fat: 9.5, satFat: 3.8, transFat: 0, fiber: 0, sodium: 60 },
  // A versão do self-service: 'Baby beef grelhado' com alho frito por cima, na manteiga ou
  // no óleo. Os ~3g de gordura e os 3g de alho do preparo somam 7 kcal a mais que a carne
  // pura e quase dobram a gordura saturada (5 contra 3,8) — o alho não é o que pesa, a
  // manteiga é. O sódio sobe de 60 pra 230 por causa do sal do preparo.
  { name: 'Baby beef no alho', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 227, carbs: 0.7, sugars: 0.2, protein: 30.5, fat: 11.4, satFat: 5, transFat: 0, fiber: 0.1, sodium: 230 },
  { name: 'Lombo suíno grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 210, carbs: 0, sugars: 0, protein: 27, fat: 11, satFat: 4, transFat: 0, fiber: 0, sodium: 55 },
  { name: 'Bacon frito', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 541, carbs: 1.4, sugars: 0, protein: 37, fat: 42, satFat: 14, transFat: 0, fiber: 0, sodium: 1500 },
  // Barriga de porco assada. Categoria 'outro' (não 'proteina') pelo mesmo motivo do bacon:
  // é majoritariamente gordura, então sugerir como fonte de proteína no método do prato
  // seria enganoso. Menos sódio que o bacon por não ser curada — só temperada.
  { name: 'Panceta assada', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 490, carbs: 0, sugars: 0, protein: 20, fat: 45, satFat: 16, transFat: 0, fiber: 0, sodium: 380 },

  // Peixes e frutos do mar
  { name: 'Cação frito', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 140, carbs: 0, sugars: 0, protein: 24, fat: 3.6, satFat: 1.1, transFat: 0, fiber: 0, sodium: 1256 },
  { name: 'Cação cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 208, carbs: 0, sugars: 0, protein: 25, fat: 10, satFat: 3, transFat: 0, fiber: 0, sodium: 160 },
  { name: 'Cação cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 116, carbs: 0, sugars: 0, protein: 25.6, fat: 0.7, satFat: 0.2, transFat: 0, fiber: 0, sodium: 115 },
  // Filé assado seco, do jeito que sai no self-service: só tempero (sal, alho, limão, ervas)
  // e um fio de óleo na assadeira, SEM molho por cima.
  // Montado a partir de 'Cação cru': assar perde ~25% de água e não cria caloria, então 100g
  // de assado ≈ 133g de cru (154 kcal, 34g de proteína). Somei 1,5g de óleo do preparo
  // (+14 kcal) e o sal do tempero (sódio 250 em vez de 115).
  // NÃO usar 'Cação cozido' (208 kcal) pra filé assado: aquele valor da TACO é o cação
  // ENSOPADO, com 10g de gordura vinda do óleo do molho — superestima em ~40 kcal/100g.
  { name: 'Lombo de cação assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 168, carbs: 0, sugars: 0, protein: 34, fat: 2.4, satFat: 0.5, transFat: 0, fiber: 0, sodium: 250 },
  { name: 'Merluza assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 344, carbs: 0, sugars: 0, protein: 30.1, fat: 24.5, satFat: 7.4, transFat: 0, fiber: 0, sodium: 41 },
  { name: 'Merluza frita', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 122, carbs: 0, sugars: 0, protein: 16.6, fat: 2, satFat: 0.6, transFat: 0, fiber: 0, sodium: 80 },
  { name: 'Pescada filé crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 223, carbs: 0, sugars: 0, protein: 21.4, fat: 19.1, satFat: 5.7, transFat: 0, fiber: 0, sodium: 91 },

  // Miúdos e itens de nicho (fonte: TACO 4ª ed.)
  { name: 'Bucho bovino cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 133, carbs: 0, sugars: 0, protein: 21.6, fat: 4.5, satFat: 1.4, transFat: 0, fiber: 0, sodium: 38 },
  { name: 'Bucho bovino cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 137, carbs: 0, sugars: 0, protein: 20.5, fat: 5.5, satFat: 1.7, transFat: 0, fiber: 0, sodium: 45 },
  { name: 'Almôndegas bovinas cruas', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 189, carbs: 0, sugars: 0, protein: 12.3, fat: 11.2, satFat: 3.4, transFat: 0, fiber: 0, sodium: 621 },
  { name: 'Almôndegas bovinas fritas', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 272, carbs: 0, sugars: 0, protein: 18.2, fat: 15.8, satFat: 4.7, transFat: 0, fiber: 0, sodium: 1030 },
  // Hambúrguer grande de carne moída com farinha de rosca e ovo na massa, assado, com
  // queijo e crosta de alho e ervas por cima — o do self-service, não o empanado e frito
  // de cantina italiana (esse passa fácil de 300 kcal/100g).
  // Composição de referência por 100g: 65g de carne moída cozida, 12g de farinha de rosca,
  // 8g de ovo, 10g de mussarela e 5g de óleo/molho do preparo.
  // Repare que NÃO é carne pura: a farinha de rosca põe ~10g de carboidrato onde um bife
  // teria zero, e a proteína cai pra 21,5g/100g contra os 30,7 de um miolo de alcatra
  // assado. Por grama de proteína custa 10,1 kcal, contra 6,6 do alcatra.
  { name: 'Polpetone assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 218, carbs: 10, sugars: 1, protein: 21.5, fat: 9.6, satFat: 4, transFat: 0.2, fiber: 0.6, sodium: 400 },
  { name: 'Carne seca cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 313, carbs: 0, sugars: 0, protein: 26.9, fat: 21.9, satFat: 6.6, transFat: 0, fiber: 0, sodium: 1943 },
  { name: 'Carne seca crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 313, carbs: 0, sugars: 0, protein: 19.7, fat: 25.4, satFat: 7.6, transFat: 0, fiber: 0, sodium: 4440 },
  { name: 'Coxinha de frango frita', categoria: 'outro', portionLabel: '1 unidade (80g)', portionGrams: 80, kcal: 226, carbs: 27.6, sugars: 1, protein: 7.7, fat: 9.4, satFat: 2.8, transFat: 0, fiber: 0.8, sodium: 426 },
  { name: 'Croquete de carne cru', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 246, carbs: 13.9, sugars: 0.5, protein: 12, fat: 15.6, satFat: 4.7, transFat: 0, fiber: 0.8, sodium: 711 },
  { name: 'Croquete de carne frito', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 347, carbs: 18.1, sugars: 0.5, protein: 16.9, fat: 22.7, satFat: 6.8, transFat: 0, fiber: 1, sodium: 916 },
  { name: 'Empada de frango assada', categoria: 'outro', portionLabel: '1 unidade (80g)', portionGrams: 80, kcal: 286, carbs: 38, sugars: 1, protein: 5.5, fat: 12.5, satFat: 3.8, transFat: 0, fiber: 1.4, sodium: 420 },
  { name: 'Atum em lata (óleo, escorrido)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 189, carbs: 0, sugars: 0, protein: 25, fat: 9, satFat: 1.6, transFat: 0, fiber: 0, sodium: 377 },
  { name: 'Camarão cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 99, carbs: 0.2, sugars: 0, protein: 20.9, fat: 1.5, satFat: 0.3, transFat: 0, fiber: 0, sodium: 220 },
  { name: 'Camarão cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 83, carbs: 0, sugars: 0, protein: 19, fat: 1, satFat: 0.3, transFat: 0, fiber: 0.5, sodium: 367 },
  { name: 'Bacalhau dessalgado cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 105, carbs: 0, sugars: 0, protein: 23, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 0, sodium: 200 },

  // Grãos e cereais
  { name: 'Arroz integral cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 124, carbs: 25.8, sugars: 0.4, protein: 2.6, fat: 1, satFat: 0.2, transFat: 0, fiber: 2.7, sodium: 1 },
  { name: 'Quinoa cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 120, carbs: 21.3, sugars: 0.9, protein: 4.4, fat: 1.9, satFat: 0.2, transFat: 0, fiber: 2.8, sodium: 7 },
  { name: 'Cuscuz de milho cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 112, carbs: 25, sugars: 0.3, protein: 2.1, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.2, sodium: 4 },
  { name: 'Granola', categoria: 'outro', portionLabel: '1 porção (30g)', portionGrams: 30, kcal: 130, carbs: 19, sugars: 7, protein: 3, fat: 4.5, satFat: 1, transFat: 0, fiber: 2.5, sodium: 15 },
  { name: 'Macarrão integral cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 124, carbs: 25, sugars: 0.6, protein: 5.3, fat: 0.6, satFat: 0.1, transFat: 0, fiber: 3.9, sodium: 4 },
  { name: 'Tapioca (goma hidratada)', categoria: 'carboidrato', portionLabel: '1 porção (50g)', portionGrams: 50, kcal: 89, carbs: 22, sugars: 0.2, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0.3, sodium: 1 },
  { name: 'Paçoca', categoria: 'outro', portionLabel: '1 unidade (20g)', portionGrams: 20, kcal: 96, carbs: 10.4, sugars: 8.6, protein: 2.5, fat: 5, satFat: 0.9, transFat: 0, fiber: 1, sodium: 45 },
  { name: 'Albumina (pó)', categoria: 'proteina', portionLabel: '30g', portionGrams: 30, kcal: 110, carbs: 1.5, sugars: 0.5, protein: 24, fat: 0.2, satFat: 0, transFat: 0, fiber: 0, sodium: 180 },
  { name: 'Farinha de trigo', categoria: 'carboidrato', portionLabel: '1 xícara (120g)', portionGrams: 120, kcal: 432, carbs: 90.1, sugars: 0, protein: 11.8, fat: 1.7, satFat: 0.3, transFat: 0, fiber: 2.8, sodium: 1 },
  { name: 'Farinha de milho (fubá)', categoria: 'carboidrato', portionLabel: '1 xícara (150g)', portionGrams: 150, kcal: 527, carbs: 118.7, sugars: 0, protein: 10.8, fat: 2.3, satFat: 0.4, transFat: 0, fiber: 8.3, sodium: 68 },
  { name: 'Farinha de rosca', categoria: 'carboidrato', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 56, carbs: 11.4, sugars: 0.5, protein: 1.7, fat: 0.2, satFat: 0, transFat: 0, fiber: 0.7, sodium: 50 },
  { name: 'Macarrão cru (massa seca)', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 371, carbs: 77.9, sugars: 0, protein: 10, fat: 1.3, satFat: 0.2, transFat: 0, fiber: 2.9, sodium: 7 },
  // Pesto puro (manjericão, azeite, parmesão, pinoli/castanha, alho). Quase tudo gordura:
  // 1 colher de sopa já são 68 kcal. Use pra ajustar quando souber quanto molho veio.
  { name: 'Molho pesto', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 68, carbs: 0.8, sugars: 0.2, protein: 1, fat: 6.6, satFat: 1.2, transFat: 0, fiber: 0.2, sodium: 165 },
  // Prato pronto do self-service: 88g de 'Macarrão cozido' + 12g de 'Molho pesto' — ou seja,
  // a massa bem coberta, não nadando no molho. Se vier encharcada, lance a massa e o molho
  // separados. Os 12g de pesto sozinhos já respondem por 54 das 193 kcal, e por 5,3 dos
  // 6,1g de gordura: num prato de massa ao pesto, o molho é o que pesa, não a massa.
  { name: 'Massa ao pesto', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 193, carbs: 28, sugars: 1.1, protein: 5.9, fat: 6.1, satFat: 1.1, transFat: 0, fiber: 1.7, sodium: 133 },
  // Risoto de palmito do self-service. NÃO existe tabela pra ele, então é derivado dos itens
  // desta própria biblioteca, na proporção de um risoto de buffet por 100g:
  //   68g 'Arroz branco cozido' + 18g 'Palmito em conserva' + 4g 'Manteiga'
  //   + 5g 'Queijo prato' (substituto do parmesão, que não temos) + 5g 'Creme de leite'
  // Atwater fecha em -0,5%. O parmesão real tem ~50 kcal/100g a mais que o prato e bem mais
  // sódio, então este número erra um pouco PRA BAIXO — está dito aqui pra ninguém tratar
  // como medida.
  //
  // O que importa na hora de lançar: risoto NÃO é arroz. São 148 kcal/100g contra 128 do
  // arroz branco, e sobretudo 6g de gordura contra 0,2 — manteiga, queijo e creme. Em 110g
  // de risoto isso vira 6,7g de gordura que o arroz não teria. O palmito engana: ele é o
  // ingrediente mais magro do prato e o que dá o nome.
  { name: 'Risoto de palmito', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 148, carbs: 20.1, sugars: 0.5, protein: 3.2, fat: 6, satFat: 3.6, transFat: 0, fiber: 0.8, sodium: 98 },
  { name: 'Pão caseiro sovado', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 311, carbs: 61.5, sugars: 2, protein: 8.4, fat: 2.8, satFat: 0.6, transFat: 0, fiber: 2.4, sodium: 431 },
  { name: 'Torrada (pão francês)', categoria: 'carboidrato', portionLabel: '1 unidade (10g)', portionGrams: 10, kcal: 38, carbs: 7.5, sugars: 0.2, protein: 1.1, fat: 0.3, satFat: 0.1, transFat: 0, fiber: 0.3, sodium: 83 },
  { name: 'Pipoca (com óleo, sem sal)', categoria: 'outro', portionLabel: '1 xícara (15g)', portionGrams: 15, kcal: 67, carbs: 10.5, sugars: 0.2, protein: 1.5, fat: 2.4, satFat: 0.4, transFat: 0, fiber: 2.1, sodium: 1 },
  { name: 'Pastel de queijo frito', categoria: 'outro', portionLabel: '1 unidade (60g)', portionGrams: 60, kcal: 253, carbs: 28.9, sugars: 0.5, protein: 5.2, fat: 13.6, satFat: 4.1, transFat: 0, fiber: 0.6, sodium: 493 },

  // Tubérculos
  { name: 'Batata inglesa cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 52, carbs: 11.9, sugars: 0.8, protein: 1.2, fat: 0, satFat: 0, transFat: 0, fiber: 1.3, sodium: 2 },
  // Batata cozida na água e finalizada na manteiga ("salteada"). Composição de 100g do
  // prato pronto: 97,5g de 'Batata inglesa cozida' + 2,5g de 'Manteiga' — ou seja, 5g de
  // manteiga numa porção de 200g, que é a proporção de uma colher de chá rasa por prato.
  // Quem usar mais manteiga que isso é melhor lançar os dois alimentos separados, porque a
  // manteiga é 720 kcal/100g e domina o resultado: cada grama a mais são +7 kcal.
  { name: 'Batata inglesa cozida com manteiga', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 69, carbs: 11.6, sugars: 0.8, protein: 1.2, fat: 2.1, satFat: 1.3, transFat: 0, fiber: 1.3, sodium: 17 },
  { name: 'Batata inglesa assada', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 93, carbs: 21, sugars: 1.2, protein: 2.5, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.2, sodium: 5 },
  { name: 'Batata frita', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 267, carbs: 35, sugars: 0.3, protein: 3.4, fat: 13, satFat: 2, transFat: 0.5, fiber: 2.9, sodium: 210 },
  { name: 'Inhame cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 116, carbs: 27.6, sugars: 0.5, protein: 2.1, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.5, sodium: 9 },

  // Leguminosas
  { name: 'Lentilha cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 93, carbs: 16.3, sugars: 1.5, protein: 6.3, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 7.9, sodium: 2 },
  { name: 'Ervilha cozida', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 65, carbs: 11.4, sugars: 4.2, protein: 4.3, fat: 0.3, satFat: 0, transFat: 0, fiber: 4.5, sodium: 3 },

  // Laticínios
  { name: 'Queijo mussarela', categoria: 'outro', portionLabel: '1 fatia (30g)', portionGrams: 30, kcal: 90, carbs: 0.6, sugars: 0.6, protein: 6.6, fat: 6.9, satFat: 4.1, transFat: 0, fiber: 0, sodium: 176 },
  // Queijo fresco de leite de búfala, vendido em salmoura (bolinhas ou a bola inteira).
  // PESE ESCORRIDO: a salmoura não entra na conta.
  // Valores de tabela de referência, não de um rótulo específico — se o seu pote trouxer
  // rótulo, mande que eu alinho. Porção de 100g em vez de "1 fatia" porque búfala não se
  // fatia como a mussarela de tábua.
  // Comparada à 'Queijo mussarela' (300 kcal/100g), a búfala tem MENOS caloria e gordura,
  // porque é fresca e cheia de água — e menos da metade do sódio (250 contra 587). Mas tem
  // menos proteína também (17 contra 22), então por grama de proteína sai mais cara:
  // 15,6 kcal/g contra 13,6 da mussarela. É um queijo gordo: 100g são 21,5g de gordura.
  { name: 'Mussarela de búfala', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 265, carbs: 0.8, sugars: 0.8, protein: 17, fat: 21.5, satFat: 14, transFat: 0, fiber: 0, sodium: 250 },
  { name: 'Queijo prato', categoria: 'outro', portionLabel: '1 fatia (30g)', portionGrams: 30, kcal: 105, carbs: 0.5, sugars: 0.5, protein: 6.6, fat: 8.5, satFat: 5.4, transFat: 0, fiber: 0, sodium: 210 },
  { name: 'Leite desnatado', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 70, carbs: 9.8, sugars: 9.8, protein: 6.8, fat: 0.4, satFat: 0.2, transFat: 0, fiber: 0, sodium: 80 },
  { name: 'Leite Molico + Proteína', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 66, carbs: 10, sugars: 10, protein: 10, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 130 },
  { name: 'Iogurte grego natural', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 97, carbs: 4, sugars: 4, protein: 9, fat: 5, satFat: 3.2, transFat: 0, fiber: 0, sodium: 36 },
  { name: 'Iogurte desnatado', categoria: 'outro', portionLabel: '1 pote (170g)', portionGrams: 170, kcal: 90, carbs: 12, sugars: 12, protein: 8.5, fat: 0.3, satFat: 0.2, transFat: 0, fiber: 0, sodium: 95 },
  { name: 'Queijo cottage', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 98, carbs: 3.4, sugars: 2.7, protein: 11.1, fat: 4.3, satFat: 2.7, transFat: 0, fiber: 0, sodium: 364 },
  { name: 'Manteiga', categoria: 'outro', portionLabel: '1 colher chá (5g)', portionGrams: 5, kcal: 36, carbs: 0, sugars: 0, protein: 0, fat: 4.1, satFat: 2.5, transFat: 0.1, fiber: 0, sodium: 30 },

  // Frutas
  { name: 'Morango', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 30, carbs: 6.8, sugars: 4.7, protein: 0.9, fat: 0.3, satFat: 0, transFat: 0, fiber: 1.7, sodium: 1 },
  { name: 'Manga', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 51, carbs: 12.8, sugars: 11.5, protein: 0.4, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.6, sodium: 1 },
  { name: 'Mamão', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 40, carbs: 10, sugars: 7.8, protein: 0.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.7, sodium: 3 },
  { name: 'Melancia', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 33, carbs: 8.1, sugars: 6.2, protein: 0.9, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.1, sodium: 1 },
  { name: 'Uva', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 53, carbs: 13.9, sugars: 13, protein: 0.7, fat: 0.2, satFat: 0, transFat: 0, fiber: 0.9, sodium: 2 },
  { name: 'Abacaxi', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 48, carbs: 12.3, sugars: 9.9, protein: 0.9, fat: 0.1, satFat: 0, transFat: 0, fiber: 1, sodium: 1 },
  { name: 'Pera', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 53, carbs: 13.8, sugars: 9.8, protein: 0.3, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.8, sodium: 1 },
  { name: 'Kiwi', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 51, carbs: 11.7, sugars: 8.9, protein: 1.1, fat: 0.4, satFat: 0, transFat: 0, fiber: 2.1, sodium: 3 },
  { name: 'Melão', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 29, carbs: 7.5, sugars: 6.7, protein: 0.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.5, sodium: 12 },
  { name: 'Pêssego', categoria: 'fruta', portionLabel: '1 unidade (100g)', portionGrams: 100, kcal: 36, carbs: 9.3, sugars: 8.4, protein: 0.8, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.4, sodium: 1 },
  { name: 'Limão', categoria: 'fruta', portionLabel: '1 unidade (70g)', portionGrams: 70, kcal: 22, carbs: 7.8, sugars: 2.5, protein: 0.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.8, sodium: 1 },

  // Vegetais
  { name: 'Pepino', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 10, carbs: 2.1, sugars: 1.2, protein: 0.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.8, sodium: 2 },
  { name: 'Couve refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 30, carbs: 3.8, sugars: 0.6, protein: 1.9, fat: 1.1, satFat: 0.2, transFat: 0, fiber: 2, sodium: 5 },
  // Couve fatiada fina e FRITA, a do poke e do yakisoba. Não confundir com a refogada acima:
  // fritar tira quase toda a água e deixa o óleo no lugar dela, então 100g de crispy vêm de
  // ~240g de couve fresca mais o óleo absorvido.
  // Resultado: 350 contra 30 kcal/100g — é quase doze vezes mais densa que a refogada.
  // Na prática vem pouca (20-30g num poke), então pesa menos do que o número assusta; mas é
  // o item mais calórico por grama de um poke, acima até do cream cheese.
  // Estimativa por ingredientes, não rótulo: fritura absorve óleo de forma variável.
  { name: 'Couve crispy (frita)', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 350, carbs: 20, sugars: 2, protein: 7, fat: 27, satFat: 4, transFat: 0.1, fiber: 8, sodium: 300 },
  { name: 'Espinafre refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 21, carbs: 2.5, sugars: 0.4, protein: 2.6, fat: 0.3, satFat: 0, transFat: 0, fiber: 1.7, sodium: 66 },
  { name: 'Abobrinha refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 19, carbs: 3.9, sugars: 2.5, protein: 1.1, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.3, sodium: 2 },
  { name: 'Berinjela refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 22, carbs: 4.7, sugars: 2.3, protein: 0.6, fat: 0.3, satFat: 0, transFat: 0, fiber: 2.4, sodium: 2 },
  { name: 'Pimentão', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 25, carbs: 5.6, sugars: 3, protein: 1, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.1, sodium: 2 },
  { name: 'Cebola crua', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 39, carbs: 8.9, sugars: 0, protein: 1.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 4.5, sodium: 25 },
  { name: 'Repolho cru', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 24, carbs: 5.7, sugars: 3.2, protein: 1.2, fat: 0.1, satFat: 0, transFat: 0, fiber: 2, sodium: 4 },
  { name: 'Vagem refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 32, carbs: 6.8, sugars: 3, protein: 1.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.9, sodium: 3 },
  { name: 'Beterraba cozida', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 32, carbs: 7.2, sugars: 0, protein: 1.3, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.9, sodium: 1 },
  // O "legumes refogados" genérico do self-service, pra não ter que decompor a travessa em
  // quatro itens toda vez. Mistura de referência: 40% abobrinha, 30% cenoura, 20% abóbora,
  // 10% tomate (26 kcal/100g), mais 2g de óleo do refogado (+18 kcal) e o sal do preparo.
  // Se a sua travessa tiver batata, milho ou ervilha, ela é mais calórica que isto — nesse
  // caso lance os itens separados.
  { name: 'Legumes refogados (mix)', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 45, carbs: 5.8, sugars: 3.3, protein: 1, fat: 2.2, satFat: 0.3, transFat: 0, fiber: 1.8, sodium: 150 },

  // Oleaginosas e sementes
  { name: 'Castanha de caju', categoria: 'outro', portionLabel: '1 punhado (30g)', portionGrams: 30, kcal: 170, carbs: 9, sugars: 1.5, protein: 5, fat: 13.5, satFat: 2.4, transFat: 0, fiber: 1, sodium: 3 },
  { name: 'Nozes', categoria: 'outro', portionLabel: '1 punhado (30g)', portionGrams: 30, kcal: 196, carbs: 4, sugars: 0.8, protein: 4.6, fat: 19.5, satFat: 1.8, transFat: 0, fiber: 2, sodium: 1 },
  { name: 'Amêndoas', categoria: 'outro', portionLabel: '1 punhado (30g)', portionGrams: 30, kcal: 174, carbs: 6.5, sugars: 1.3, protein: 6.3, fat: 15, satFat: 1.1, transFat: 0, fiber: 3.6, sodium: 0 },
  { name: 'Semente de chia', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 73, carbs: 6.3, sugars: 0, protein: 2.5, fat: 4.6, satFat: 0.5, transFat: 0, fiber: 5.5, sodium: 2 },
  { name: 'Linhaça', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 80, carbs: 4.3, sugars: 0.2, protein: 2.7, fat: 6.3, satFat: 0.5, transFat: 0, fiber: 4.1, sodium: 4 },

  // Bebidas
  { name: 'Café sem açúcar', categoria: 'outro', portionLabel: '100ml', portionGrams: 100, kcal: 2, carbs: 0.3, sugars: 0, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 2 },
  { name: 'Suco de laranja natural', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 90, carbs: 21, sugars: 17, protein: 1.4, fat: 0.4, satFat: 0, transFat: 0, fiber: 0.4, sodium: 2 },
  { name: 'Refrigerante comum', categoria: 'outro', portionLabel: '1 lata (350ml)', portionGrams: 350, kcal: 140, carbs: 37, sugars: 37, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 15 },

  // Doces e snacks
  { name: 'Mel', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 61, carbs: 16.5, sugars: 16.4, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 1 },
  { name: 'Geleia de fruta', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 56, carbs: 14, sugars: 12, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0.2, sodium: 4 },
  { name: 'Biscoito recheado', categoria: 'outro', portionLabel: '3 unidades (30g)', portionGrams: 30, kcal: 145, carbs: 20, sugars: 10, protein: 1.5, fat: 6.5, satFat: 3, transFat: 0.5, fiber: 0.7, sodium: 90 },
  { name: 'Pipoca sem manteiga', categoria: 'outro', portionLabel: '1 porção (30g)', portionGrams: 30, kcal: 110, carbs: 22, sugars: 0.2, protein: 3.6, fat: 1.3, satFat: 0.2, transFat: 0, fiber: 4.5, sodium: 2 },
  { name: 'Paçoquita', categoria: 'outro', portionLabel: '1 unidade (15g)', portionGrams: 15, kcal: 80, carbs: 7.5, sugars: 7.2, protein: 2.7, fat: 4.2, satFat: 0.6, transFat: 0, fiber: 0.6, sodium: 28 },

  // Proteínas vegetais e outros
  { name: 'Tofu', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 76, carbs: 1.9, sugars: 0.6, protein: 8, fat: 4.8, satFat: 0.7, transFat: 0, fiber: 0.3, sodium: 7 },
  { name: 'Proteína texturizada de soja (hidratada)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 105, carbs: 6, sugars: 2, protein: 15, fat: 2.5, satFat: 0.4, transFat: 0, fiber: 5, sodium: 5 },
  { name: 'Farofa pronta', categoria: 'outro', portionLabel: '1 colher sopa (30g)', portionGrams: 30, kcal: 130, carbs: 18, sugars: 0.5, protein: 1.5, fat: 5.5, satFat: 1, transFat: 0, fiber: 1.5, sodium: 200 },

  // Legumes e verduras cozidos (complemento)
  { name: 'Cenoura cozida', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 30, carbs: 6.3, sugars: 4, protein: 0.8, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.9, sodium: 35 },
  { name: 'Chuchu cozido', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 19, carbs: 4.8, sugars: 0, protein: 0.4, fat: 0, satFat: 0, transFat: 0, fiber: 1, sodium: 14 },
  { name: 'Chuchu cru', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 17, carbs: 4.1, sugars: 0, protein: 0.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.3, sodium: 2 },
  { name: 'Couve-flor cozida', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 19, carbs: 3.9, sugars: 0, protein: 1.2, fat: 0.3, satFat: 0, transFat: 0, fiber: 2.1, sodium: 3 },
  { name: 'Milho verde cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 98, carbs: 19, sugars: 3, protein: 3.4, fat: 1.2, satFat: 0.2, transFat: 0, fiber: 2.4, sodium: 15 },
  { name: 'Quiabo cozido', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 26, carbs: 5.8, sugars: 1.5, protein: 1.8, fat: 0.2, satFat: 0, transFat: 0, fiber: 3.6, sodium: 6 },
  { name: 'Abóbora cozida', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 22, carbs: 5.3, sugars: 2.5, protein: 0.8, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.5, sodium: 1 },
  { name: 'Palmito em conserva', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 23, carbs: 3.9, sugars: 1, protein: 2, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 2.8, sodium: 200 },
  { name: 'Rabanete', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 16, carbs: 3.4, sugars: 1.9, protein: 0.7, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.6, sodium: 20 },
  { name: 'Aspargo cozido', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 22, carbs: 3.9, sugars: 1.9, protein: 2.4, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.1, sodium: 2 },
  { name: 'Nabo cozido', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 22, carbs: 4.7, sugars: 3, protein: 0.8, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.8, sodium: 25 },

  // Mais frutas
  { name: 'Acerola', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 33, carbs: 8, sugars: 6, protein: 0.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.6, sodium: 5 },
  { name: 'Goiaba', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 54, carbs: 12.4, sugars: 8.9, protein: 1.1, fat: 0.5, satFat: 0, transFat: 0, fiber: 6.2, sodium: 3 },
  { name: 'Tangerina/mexerica', categoria: 'fruta', portionLabel: '1 unidade (100g)', portionGrams: 100, kcal: 45, carbs: 11.5, sugars: 9, protein: 0.8, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.7, sodium: 1 },
  { name: 'Ameixa fresca', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 46, carbs: 11.4, sugars: 9.9, protein: 0.7, fat: 0.3, satFat: 0, transFat: 0, fiber: 1.4, sodium: 1 },
  { name: 'Damasco seco', categoria: 'outro', portionLabel: '1 porção (30g)', portionGrams: 30, kcal: 74, carbs: 19, sugars: 15, protein: 1, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.2, sodium: 3 },
  { name: 'Uva passas', categoria: 'outro', portionLabel: '1 porção (30g)', portionGrams: 30, kcal: 90, carbs: 24, sugars: 20, protein: 0.9, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.1, sodium: 4 },
  { name: 'Coco fresco', categoria: 'outro', portionLabel: '1 porção (30g)', portionGrams: 30, kcal: 106, carbs: 4.5, sugars: 2, protein: 1, fat: 10, satFat: 8.9, transFat: 0, fiber: 2.7, sodium: 6 },

  // Mais grãos e carboidratos
  { name: 'Arroz parboilizado cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 123, carbs: 26.2, sugars: 0, protein: 2.6, fat: 0.7, satFat: 0.1, transFat: 0, fiber: 1.8, sodium: 1 },
  { name: 'Pão sírio', categoria: 'carboidrato', portionLabel: '1 unidade (60g)', portionGrams: 60, kcal: 165, carbs: 33, sugars: 1, protein: 5.5, fat: 1, satFat: 0.2, transFat: 0, fiber: 1.5, sodium: 320 },
  { name: 'Pão caseiro do sogro', categoria: 'carboidrato', portionLabel: '1 fatia média (50g)', portionGrams: 50, kcal: 144, carbs: 29.5, sugars: 0, protein: 4, fat: 0.6, satFat: 0.2, transFat: 0, fiber: 0.9, sodium: 183 },

  // Mais proteínas
  { name: 'Peito de peru fatiado', categoria: 'proteina', portionLabel: '1 fatia (30g)', portionGrams: 30, kcal: 30, carbs: 0.5, sugars: 0.3, protein: 6, fat: 0.4, satFat: 0.1, transFat: 0, fiber: 0, sodium: 280 },
  { name: 'Atum fresco grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 130, carbs: 0, sugars: 0, protein: 28, fat: 1, satFat: 0.3, transFat: 0, fiber: 0, sodium: 45 },
  // Peixe branco cru "cozido" no limão, com cebola e coentro. O carboidrato/açúcar vem da
  // cebola e do suco de limão; o sódio, do sal do preparo.
  { name: 'Ceviche', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 95, carbs: 4.5, sugars: 1.5, protein: 15, fat: 1.8, satFat: 0.4, transFat: 0, fiber: 0.6, sodium: 350 },
  { name: 'Lombo defumado (bacon canadense)', categoria: 'proteina', portionLabel: '1 fatia (30g)', portionGrams: 30, kcal: 55, carbs: 0.5, sugars: 0.2, protein: 8, fat: 2.2, satFat: 0.7, transFat: 0, fiber: 0, sodium: 380 },

  // Laticínios vegetais e bebidas
  { name: 'Leite de amêndoas', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 30, carbs: 1, sugars: 0.6, protein: 1, fat: 2.4, satFat: 0.2, transFat: 0, fiber: 0.4, sodium: 72 },
  { name: 'Leite de aveia', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 90, carbs: 14, sugars: 6, protein: 2, fat: 3, satFat: 0.4, transFat: 0, fiber: 1.6, sodium: 90 },
  { name: 'Chá sem açúcar', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 2, carbs: 0.4, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 2 },

  // Mais doces e temperos
  { name: 'Sorvete de creme', categoria: 'outro', portionLabel: '1 bola (60g)', portionGrams: 60, kcal: 110, carbs: 13, sugars: 12, protein: 2, fat: 6, satFat: 3.8, transFat: 0.1, fiber: 0, sodium: 40 },
  { name: 'Chocolate ao leite', categoria: 'outro', portionLabel: '25g', portionGrams: 25, kcal: 135, carbs: 15, sugars: 14, protein: 2, fat: 7.5, satFat: 4.5, transFat: 0.1, fiber: 0.6, sodium: 20 },
  { name: 'Pudim de leite', categoria: 'outro', portionLabel: '1 fatia (100g)', portionGrams: 100, kcal: 150, carbs: 25, sugars: 24, protein: 4, fat: 4, satFat: 2, transFat: 0, fiber: 0, sodium: 60 },
  { name: 'Molho shoyu', categoria: 'outro', portionLabel: '1 colher sopa (15ml)', portionGrams: 15, kcal: 8, carbs: 1, sugars: 0.4, protein: 1, fat: 0, satFat: 0, transFat: 0, fiber: 0.1, sodium: 1000 },
  { name: 'Vinagrete', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 35, carbs: 5, sugars: 3, protein: 0.8, fat: 1.5, satFat: 0.2, transFat: 0, fiber: 1, sodium: 250 },

  // Preparo dietético / cardápio de nutricionista
  { name: 'Ovo frito (chapa untada, sem óleo)', categoria: 'proteina', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 82, carbs: 0.6, sugars: 0.6, protein: 6.5, fat: 5.8, satFat: 1.8, transFat: 0, fiber: 0, sodium: 70 },
  { name: 'Suco Zero (em pó, sem açúcar)', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 5, carbs: 1, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 10 },
  { name: 'Refrigerante zero', categoria: 'outro', portionLabel: '1 lata (350ml)', portionGrams: 350, kcal: 1, carbs: 0.3, sugars: 0, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 30 },
  { name: 'Batata inglesa crua', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 64, carbs: 14.7, sugars: 0.9, protein: 1.8, fat: 0, satFat: 0, transFat: 0, fiber: 1.2, sodium: 1 },
  { name: 'Batata doce crua', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 118, carbs: 28.2, sugars: 5, protein: 1.3, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.6, sodium: 9 },
  { name: 'Batata baroa cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 80, carbs: 18.9, sugars: 2, protein: 0.9, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.8, sodium: 2 },
  { name: 'Batata baroa crua', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 101, carbs: 24, sugars: 2.5, protein: 1, fat: 0.2, satFat: 0, transFat: 0, fiber: 2.1, sodium: 0 },
  { name: 'Requeijão light', categoria: 'outro', portionLabel: '1 colher sopa (25g)', portionGrams: 25, kcal: 32, carbs: 1.9, sugars: 1.9, protein: 3.1, fat: 2, satFat: 1.2, transFat: 0, fiber: 0, sodium: 110 },
  { name: 'Salada crua (mix de folhas e legumes)', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 20, carbs: 3.5, sugars: 1.5, protein: 1.5, fat: 0.2, satFat: 0, transFat: 0, fiber: 2, sodium: 15 },

  // Mais proteínas (embutidos, peixes, miúdos)
  { name: 'Linguiça toscana grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 289, carbs: 1.5, sugars: 0, protein: 15, fat: 25, satFat: 9, transFat: 0, fiber: 0, sodium: 900 },
  { name: 'Salsicha cozida (hot dog)', categoria: 'proteina', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 145, carbs: 1.5, sugars: 0.5, protein: 5.5, fat: 13, satFat: 5, transFat: 0.2, fiber: 0, sodium: 470 },
  { name: 'Presunto cozido fatiado', categoria: 'proteina', portionLabel: '1 fatia (20g)', portionGrams: 20, kcal: 30, carbs: 0.5, sugars: 0.3, protein: 4, fat: 1.2, satFat: 0.4, transFat: 0, fiber: 0, sodium: 260 },
  { name: 'Mortadela fatiada', categoria: 'proteina', portionLabel: '1 fatia (25g)', portionGrams: 25, kcal: 75, carbs: 1, sugars: 0.5, protein: 3.5, fat: 6.5, satFat: 2.5, transFat: 0.1, fiber: 0, sodium: 320 },
  { name: 'Linguado grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 90, carbs: 0, sugars: 0, protein: 19, fat: 1.2, satFat: 0.3, transFat: 0, fiber: 0, sodium: 65 },
  { name: 'Robalo grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 97, carbs: 0, sugars: 0, protein: 20, fat: 1.5, satFat: 0.4, transFat: 0, fiber: 0, sodium: 68 },
  { name: 'Merluza cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 86, carbs: 0, sugars: 0, protein: 18.5, fat: 1, satFat: 0.2, transFat: 0, fiber: 0, sodium: 70 },
  { name: 'Carne de sol grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 210, carbs: 0, sugars: 0, protein: 30, fat: 9.5, satFat: 3.5, transFat: 0, fiber: 0, sodium: 850 },
  { name: 'Costela bovina assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 373, carbs: 0, sugars: 0, protein: 28.8, fat: 27.7, satFat: 8.3, transFat: 0, fiber: 0, sodium: 92 },
  { name: 'Costela bovina crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 358, carbs: 0, sugars: 0, protein: 16.7, fat: 31.8, satFat: 9.5, transFat: 0, fiber: 0, sodium: 70 },
  { name: 'Contra-filé sem gordura cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 157, carbs: 0, sugars: 0, protein: 24, fat: 6, satFat: 1.8, transFat: 0, fiber: 0, sodium: 53 },
  { name: 'Contra-filé sem gordura grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 194, carbs: 0, sugars: 0, protein: 35.9, fat: 4.5, satFat: 1.4, transFat: 0, fiber: 0, sodium: 58 },
  { name: 'Coxão duro cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 148, carbs: 0, sugars: 0, protein: 21.5, fat: 6.2, satFat: 1.9, transFat: 0, fiber: 0, sodium: 49 },
  { name: 'Coxão duro cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 217, carbs: 0, sugars: 0, protein: 31.9, fat: 8.9, satFat: 2.7, transFat: 0, fiber: 0, sodium: 41 },
  { name: 'Filé mignon cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 143, carbs: 0, sugars: 0, protein: 21.6, fat: 5.6, satFat: 1.7, transFat: 0, fiber: 0, sodium: 49 },
  { name: 'Filé mignon grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 220, carbs: 0, sugars: 0, protein: 32.8, fat: 8.8, satFat: 2.6, transFat: 0, fiber: 0, sodium: 58 },
  { name: 'Picanha crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 213, carbs: 0, sugars: 0, protein: 18.8, fat: 14.7, satFat: 4.4, transFat: 0, fiber: 0, sodium: 38 },
  { name: 'Fígado bovino cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 141, carbs: 1.1, sugars: 0, protein: 20.7, fat: 5.4, satFat: 1.6, transFat: 0, fiber: 0, sodium: 76 },
  { name: 'Fígado bovino grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 225, carbs: 4.2, sugars: 0, protein: 29.9, fat: 9, satFat: 2.7, transFat: 0, fiber: 0, sodium: 82 },
  { name: 'Coelho assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 173, carbs: 0, sugars: 0, protein: 29, fat: 6, satFat: 2, transFat: 0, fiber: 0, sodium: 45 },
  { name: 'Omelete simples (2 ovos)', categoria: 'proteina', portionLabel: '1 porção (110g)', portionGrams: 110, kcal: 154, carbs: 1.2, sugars: 1.2, protein: 12.6, fat: 10.6, satFat: 3.2, transFat: 0, fiber: 0, sodium: 140 },
  { name: 'Ovo mexido (2 ovos)', categoria: 'proteina', portionLabel: '1 porção (100g)', portionGrams: 100, kcal: 192, carbs: 1.2, sugars: 1.2, protein: 13, fat: 14.8, satFat: 4.4, transFat: 0, fiber: 0, sodium: 150 },
  { name: 'Frango desfiado cozido (peito)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 165, carbs: 0, sugars: 0, protein: 30, fat: 4, satFat: 1.1, transFat: 0, fiber: 0, sodium: 65 },

  // Mais cortes de boi (fonte: TACO 4ª ed. — cru + cozido/grelhado/assado)
  { name: 'Contra-filé de costela cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 202, carbs: 0, sugars: 0, protein: 19.8, fat: 13.1, satFat: 3.9, transFat: 0, fiber: 0, sodium: 39 },
  { name: 'Contra-filé de costela grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 275, carbs: 0, sugars: 0, protein: 29.9, fat: 16.3, satFat: 4.9, transFat: 0, fiber: 0, sodium: 51 },
  { name: 'Cupim assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 330, carbs: 0, sugars: 0, protein: 28.6, fat: 23, satFat: 6.9, transFat: 0, fiber: 0, sodium: 72 },
  { name: 'Cupim cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 221, carbs: 0, sugars: 0, protein: 19.5, fat: 15.3, satFat: 4.6, transFat: 0, fiber: 0, sodium: 47 },
  { name: 'Flanco bovino cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 196, carbs: 0, sugars: 0, protein: 29.4, fat: 7.8, satFat: 2.3, transFat: 0, fiber: 0, sodium: 42 },
  { name: 'Flanco bovino cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 141, carbs: 0, sugars: 0, protein: 20, fat: 6.2, satFat: 1.9, transFat: 0, fiber: 0, sodium: 54 },
  { name: 'Lagarto cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 222, carbs: 0, sugars: 0, protein: 32.9, fat: 9.1, satFat: 2.7, transFat: 0, fiber: 0, sodium: 48 },
  { name: 'Lagarto cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 135, carbs: 0, sugars: 0, protein: 20.5, fat: 5.2, satFat: 1.6, transFat: 0, fiber: 0, sodium: 54 },
  { name: 'Lagarto assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 186, carbs: 0, sugars: 0, protein: 31.6, fat: 5.9, satFat: 1.8, transFat: 0, fiber: 0, sodium: 54 },
  { name: 'Língua bovina cozida', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 315, carbs: 0, sugars: 0, protein: 21.4, fat: 24.8, satFat: 7.4, transFat: 0, fiber: 0, sodium: 59 },
  { name: 'Língua bovina crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 215, carbs: 0, sugars: 0, protein: 17.1, fat: 15.8, satFat: 4.7, transFat: 0, fiber: 0, sodium: 73 },
  { name: 'Maminha crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 153, carbs: 0, sugars: 0, protein: 20.9, fat: 7, satFat: 2.1, transFat: 0, fiber: 0, sodium: 37 },
  { name: 'Maminha grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 153, carbs: 0, sugars: 0, protein: 30.7, fat: 2.4, satFat: 0.7, transFat: 0, fiber: 0, sodium: 58 },
  { name: 'Maminha assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 144, carbs: 0, sugars: 0, protein: 30.6, fat: 2.4, satFat: 0.7, transFat: 0, fiber: 0, sodium: 237 },
  { name: 'Miolo de alcatra cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 163, carbs: 0, sugars: 0, protein: 21.6, fat: 7.8, satFat: 2.3, transFat: 0, fiber: 0, sodium: 43 },
  { name: 'Miolo de alcatra grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 241, carbs: 0, sugars: 0, protein: 31.9, fat: 11.6, satFat: 3.5, transFat: 0, fiber: 0, sodium: 52 },
  { name: 'Miolo de alcatra assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 204, carbs: 0, sugars: 0, protein: 30.7, fat: 9, satFat: 2.7, transFat: 0, fiber: 0, sodium: 52 },
  { name: 'Músculo bovino cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 194, carbs: 0, sugars: 0, protein: 31.2, fat: 6.7, satFat: 2, transFat: 0, fiber: 0, sodium: 62 },
  { name: 'Músculo bovino cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 142, carbs: 0, sugars: 0, protein: 21.6, fat: 5.5, satFat: 1.7, transFat: 0, fiber: 0, sodium: 66 },

  // Porco (fonte: TACO 4ª ed.)
  { name: 'Bisteca suína crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 164, carbs: 0, sugars: 0, protein: 21.5, fat: 8, satFat: 2.4, transFat: 0, fiber: 0, sodium: 54 },
  { name: 'Bisteca suína frita', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 311, carbs: 0, sugars: 0, protein: 33.7, fat: 18.5, satFat: 5.6, transFat: 0, fiber: 0, sodium: 63 },
  { name: 'Bisteca suína grelhada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 280, carbs: 0, sugars: 0, protein: 28.9, fat: 17.4, satFat: 5.2, transFat: 0, fiber: 0, sodium: 51 },
  { name: 'Costela suína assada', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 402, carbs: 0, sugars: 0, protein: 30.2, fat: 30.3, satFat: 9.1, transFat: 0, fiber: 0, sodium: 63 },
  { name: 'Costela suína crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 256, carbs: 0, sugars: 0, protein: 18, fat: 19.8, satFat: 5.9, transFat: 0, fiber: 0, sodium: 88 },
  { name: 'Lombo suíno assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 210, carbs: 0, sugars: 0, protein: 35.7, fat: 6.4, satFat: 1.9, transFat: 0, fiber: 0, sodium: 39 },
  { name: 'Lombo suíno cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 176, carbs: 0, sugars: 0, protein: 22.6, fat: 8.8, satFat: 2.6, transFat: 0, fiber: 0, sodium: 53 },
  { name: 'Pernil suíno assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 262, carbs: 0, sugars: 0, protein: 32.1, fat: 13.9, satFat: 4.2, transFat: 0, fiber: 0, sodium: 62 },
  { name: 'Pernil suíno cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 186, carbs: 0, sugars: 0, protein: 20.1, fat: 11.1, satFat: 3.3, transFat: 0, fiber: 0, sodium: 102 },

  // Frango extra (fonte: TACO 4ª ed.)
  { name: 'Peito de frango com pele assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 212, carbs: 0, sugars: 0, protein: 33.4, fat: 7.6, satFat: 2.3, transFat: 0, fiber: 0, sodium: 56 },
  { name: 'Peito de frango com pele cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 149, carbs: 0, sugars: 0, protein: 20.8, fat: 6.7, satFat: 2, transFat: 0, fiber: 0, sodium: 62 },
  { name: 'Frango asa crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 213, carbs: 0, sugars: 0, protein: 18.1, fat: 15.1, satFat: 4.5, transFat: 0, fiber: 0, sodium: 96 },
  { name: 'Frango caipira inteiro com pele cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 243, carbs: 0, sugars: 0, protein: 23.9, fat: 15.6, satFat: 4.7, transFat: 0, fiber: 0, sodium: 56 },
  { name: 'Frango caipira inteiro sem pele cozido', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 196, carbs: 0, sugars: 0, protein: 29.6, fat: 7.7, satFat: 2.3, transFat: 0, fiber: 0, sodium: 53 },
  { name: 'Coração de frango cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 222, carbs: 0, sugars: 0, protein: 12.6, fat: 18.6, satFat: 5.6, transFat: 0, fiber: 0, sodium: 95 },
  { name: 'Coração de frango grelhado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 207, carbs: 0, sugars: 0, protein: 22.4, fat: 12.1, satFat: 3.6, transFat: 0, fiber: 0, sodium: 128 },
  { name: 'Fígado de frango cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 106, carbs: 0, sugars: 0, protein: 17.6, fat: 3.5, satFat: 1.1, transFat: 0, fiber: 0, sodium: 82 },
  { name: 'Frango filé à milanesa', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 221, carbs: 7.5, sugars: 0.5, protein: 28.5, fat: 7.8, satFat: 2.3, transFat: 0, fiber: 0.3, sodium: 122 },
  { name: 'Frango inteiro com pele cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 226, carbs: 0, sugars: 0, protein: 16.4, fat: 17.3, satFat: 5.2, transFat: 0, fiber: 0, sodium: 63 },

  // Embutidos e processados (fonte: TACO 4ª ed.)
  { name: 'Hambúrguer bovino cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 215, carbs: 0, sugars: 0, protein: 13.2, fat: 16.2, satFat: 4.9, transFat: 0, fiber: 0, sodium: 869 },
  { name: 'Hambúrguer bovino frito', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 258, carbs: 0, sugars: 0, protein: 20, fat: 17, satFat: 5.1, transFat: 0, fiber: 0, sodium: 1252 },
  { name: 'Linguiça de frango crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 218, carbs: 0, sugars: 0, protein: 14.2, fat: 17.4, satFat: 5.2, transFat: 0, fiber: 0, sodium: 1126 },
  { name: 'Linguiça de frango frita', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 245, carbs: 0, sugars: 0, protein: 18.3, fat: 18.5, satFat: 5.6, transFat: 0, fiber: 0, sodium: 1374 },
  { name: 'Linguiça de porco crua', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 227, carbs: 0, sugars: 0, protein: 16.1, fat: 17.6, satFat: 5.3, transFat: 0, fiber: 0, sodium: 1176 },
  { name: 'Linguiça de porco frita', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 280, carbs: 0, sugars: 0, protein: 20.5, fat: 21.3, satFat: 6.4, transFat: 0, fiber: 0, sodium: 1432 },
  { name: 'Peru assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 163, carbs: 0, sugars: 0, protein: 26.2, fat: 5.7, satFat: 1.7, transFat: 0, fiber: 0, sodium: 628 },
  { name: 'Peru cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 94, carbs: 0, sugars: 0, protein: 18.1, fat: 1.8, satFat: 0.5, transFat: 0, fiber: 0, sodium: 711 },

  // Mais carboidratos
  { name: 'Cuscuz paulista (com legumes)', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 140, carbs: 22, sugars: 2, protein: 4, fat: 4, satFat: 0.8, transFat: 0, fiber: 2, sodium: 250 },
  { name: 'Polenta cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 85, carbs: 18, sugars: 0.2, protein: 1.8, fat: 0.5, satFat: 0.1, transFat: 0, fiber: 1, sodium: 200 },
  { name: 'Purê de batata', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 105, carbs: 15, sugars: 1.5, protein: 2, fat: 4, satFat: 2.5, transFat: 0, fiber: 1.3, sodium: 210 },
  { name: 'Nhoque de batata cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 140, carbs: 28, sugars: 1, protein: 3.5, fat: 1.5, satFat: 0.3, transFat: 0, fiber: 1.2, sodium: 260 },
  { name: 'Pão de forma branco', categoria: 'carboidrato', portionLabel: '1 fatia (25g)', portionGrams: 25, kcal: 67, carbs: 12.5, sugars: 1.5, protein: 2, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 0.6, sodium: 130 },
  { name: 'Batata bolinha cozida', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 87, carbs: 20, sugars: 1, protein: 2, fat: 0.1, satFat: 0, transFat: 0, fiber: 1.8, sodium: 6 },
  { name: 'Aipim frito', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 270, carbs: 40, sugars: 1.5, protein: 1.5, fat: 11, satFat: 2, transFat: 0.3, fiber: 2, sodium: 180 },
  { name: 'Panqueca (massa simples)', categoria: 'carboidrato', portionLabel: '1 unidade (60g)', portionGrams: 60, kcal: 100, carbs: 14, sugars: 1, protein: 3.5, fat: 3.5, satFat: 1, transFat: 0, fiber: 0.5, sodium: 120 },
  { name: 'Farinha de mandioca', categoria: 'carboidrato', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 55, carbs: 13, sugars: 0, protein: 0.2, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.9, sodium: 1 },
  { name: 'Macarrão parafuso cozido', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 157, carbs: 30.9, sugars: 1, protein: 5.7, fat: 0.9, satFat: 0.2, transFat: 0, fiber: 1.8, sodium: 1 },

  // Mais frutas
  { name: 'Caju', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 43, carbs: 10.7, sugars: 8, protein: 1, fat: 0.3, satFat: 0, transFat: 0, fiber: 1.4, sodium: 3 },
  { name: 'Jabuticaba', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 58, carbs: 15.3, sugars: 12, protein: 0.6, fat: 0.1, satFat: 0, transFat: 0, fiber: 2.3, sodium: 3 },
  { name: 'Maracujá (polpa)', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 68, carbs: 13.9, sugars: 11.2, protein: 2, fat: 1.7, satFat: 0.1, transFat: 0, fiber: 10.4, sodium: 5 },
  { name: 'Caqui', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 65, carbs: 17, sugars: 12.5, protein: 0.6, fat: 0.2, satFat: 0, transFat: 0, fiber: 3.5, sodium: 1 },
  { name: 'Framboesa', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 33, carbs: 7.8, sugars: 4.4, protein: 1.2, fat: 0.4, satFat: 0, transFat: 0, fiber: 4.7, sodium: 1 },
  { name: 'Amora', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 43, carbs: 9.6, sugars: 5, protein: 1.4, fat: 0.5, satFat: 0, transFat: 0, fiber: 5.3, sodium: 1 },
  { name: 'Jaca', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 95, carbs: 23.2, sugars: 19, protein: 1.7, fat: 0.6, satFat: 0.2, transFat: 0, fiber: 1.5, sodium: 3 },
  { name: 'Carambola', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 31, carbs: 6.7, sugars: 4, protein: 1, fat: 0.3, satFat: 0, transFat: 0, fiber: 2.8, sodium: 2 },
  { name: 'Fruta-do-conde (ata)', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 94, carbs: 23.6, sugars: 19, protein: 2.1, fat: 0.3, satFat: 0, transFat: 0, fiber: 2.4, sodium: 4 },
  { name: 'Nectarina', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 44, carbs: 10.6, sugars: 8, protein: 1.1, fat: 0.3, satFat: 0, transFat: 0, fiber: 1.7, sodium: 0 },
  { name: 'Figo', categoria: 'fruta', portionLabel: '100g', portionGrams: 100, kcal: 74, carbs: 19.2, sugars: 16, protein: 0.8, fat: 0.3, satFat: 0, transFat: 0, fiber: 2.9, sodium: 1 },

  // Mais legumes e verduras
  { name: 'Agrião', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 11, carbs: 1.3, sugars: 0.2, protein: 2.3, fat: 0.1, satFat: 0, transFat: 0, fiber: 0.5, sodium: 41 },
  { name: 'Rúcula', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 25, carbs: 3.6, sugars: 2, protein: 2.6, fat: 0.7, satFat: 0, transFat: 0, fiber: 1.6, sodium: 27 },
  { name: 'Escarola refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 20, carbs: 3.4, sugars: 0.5, protein: 1.3, fat: 0.4, satFat: 0, transFat: 0, fiber: 2.5, sodium: 15 },
  { name: 'Alho-poró refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 42, carbs: 9, sugars: 3, protein: 1.2, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.9, sodium: 12 },
  { name: 'Jiló refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 28, carbs: 5.9, sugars: 3, protein: 1.4, fat: 0.3, satFat: 0, transFat: 0, fiber: 3.4, sodium: 3 },
  { name: 'Maxixe refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 14, carbs: 3, sugars: 1, protein: 0.8, fat: 0.1, satFat: 0, transFat: 0, fiber: 1, sodium: 2 },
  { name: 'Almeirão refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 18, carbs: 3.2, sugars: 0.4, protein: 1.5, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.8, sodium: 20 },
  { name: 'Acelga refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 20, carbs: 3.7, sugars: 1.1, protein: 1.8, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.6, sodium: 210 },
  { name: 'Broto de feijão', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 30, carbs: 5.9, sugars: 4, protein: 3, fat: 0.2, satFat: 0, transFat: 0, fiber: 1.8, sodium: 6 },
  { name: 'Champignon refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 22, carbs: 2.3, sugars: 1, protein: 2.5, fat: 0.4, satFat: 0.1, transFat: 0, fiber: 1, sodium: 5 },
  { name: 'Shimeji refogado', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 34, carbs: 4.5, sugars: 1.5, protein: 2.7, fat: 0.6, satFat: 0.1, transFat: 0, fiber: 2.5, sodium: 3 },

  // Laticínios extra, doces, salgados e pratos prontos
  { name: 'Leite condensado', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 63, carbs: 11.4, sugars: 11.4, protein: 1.5, fat: 1.3, satFat: 0.9, transFat: 0, fiber: 0, sodium: 19 },
  { name: 'Creme de leite', categoria: 'outro', portionLabel: '1 colher sopa (20g)', portionGrams: 20, kcal: 44, carbs: 0.9, sugars: 0.9, protein: 0.3, fat: 4.5, satFat: 2.8, transFat: 0, fiber: 0, sodium: 10 },
  { name: 'Leite fermentado', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 70, carbs: 15.7, sugars: 15.7, protein: 1.9, fat: 0.1, satFat: 0, transFat: 0, fiber: 0, sodium: 33 },
  { name: 'Iogurte sabor morango', categoria: 'outro', portionLabel: '1 pote (170g)', portionGrams: 170, kcal: 119, carbs: 16.5, sugars: 16.5, protein: 4.6, fat: 3.9, satFat: 2.5, transFat: 0, fiber: 0.3, sodium: 65 },
  { name: 'Cream cheese', categoria: 'outro', portionLabel: '1 colher sopa (15g)', portionGrams: 15, kcal: 51, carbs: 0.6, sugars: 0.6, protein: 1.1, fat: 5, satFat: 3.2, transFat: 0, fiber: 0, sodium: 65 },
  { name: 'Pão de queijo', categoria: 'outro', portionLabel: '1 unidade (30g)', portionGrams: 30, kcal: 100, carbs: 11, sugars: 0.5, protein: 2, fat: 5, satFat: 2, transFat: 0, fiber: 0.3, sodium: 140 },
  { name: 'Coxinha de frango (frita)', categoria: 'outro', portionLabel: '1 unidade (90g)', portionGrams: 90, kcal: 245, carbs: 22, sugars: 1, protein: 9, fat: 13, satFat: 3.5, transFat: 0.5, fiber: 1, sodium: 380 },
  { name: 'Pastel de carne (frito)', categoria: 'outro', portionLabel: '1 unidade (100g)', portionGrams: 100, kcal: 290, carbs: 30, sugars: 1, protein: 9, fat: 15, satFat: 4, transFat: 0.6, fiber: 1.2, sodium: 420 },
  { name: 'Esfirra de carne aberta', categoria: 'outro', portionLabel: '1 unidade (60g)', portionGrams: 60, kcal: 165, carbs: 18, sugars: 1, protein: 6.5, fat: 7, satFat: 2.5, transFat: 0.2, fiber: 1, sodium: 260 },
  { name: 'Empada de frango', categoria: 'outro', portionLabel: '1 unidade (80g)', portionGrams: 80, kcal: 230, carbs: 20, sugars: 1, protein: 6, fat: 14, satFat: 5, transFat: 0.4, fiber: 1, sodium: 340 },
  { name: 'Quibe frito', categoria: 'outro', portionLabel: '1 unidade (70g)', portionGrams: 70, kcal: 190, carbs: 14, sugars: 0.5, protein: 9, fat: 11, satFat: 3.5, transFat: 0.3, fiber: 1.3, sodium: 220 },
  { name: 'Lasanha à bolonhesa', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 165, carbs: 14, sugars: 3, protein: 9, fat: 8, satFat: 4, transFat: 0.2, fiber: 1, sodium: 380 },
  { name: 'Feijoada (porção, sem arroz)', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 180, carbs: 12, sugars: 1, protein: 12, fat: 9, satFat: 3.5, transFat: 0.1, fiber: 5, sodium: 420 },
  { name: 'Strogonoff de frango', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 155, carbs: 6, sugars: 2, protein: 13, fat: 9, satFat: 3, transFat: 0, fiber: 0.5, sodium: 340 },
  { name: 'Pizza de mussarela (fatia)', categoria: 'outro', portionLabel: '1 fatia (100g)', portionGrams: 100, kcal: 266, carbs: 33, sugars: 3, protein: 11, fat: 10, satFat: 4.5, transFat: 0.2, fiber: 2, sodium: 550 },
  { name: 'Pizza de calabresa (fatia)', categoria: 'outro', portionLabel: '1 fatia (100g)', portionGrams: 100, kcal: 280, carbs: 30, sugars: 2.5, protein: 13, fat: 12, satFat: 5, transFat: 0.3, fiber: 1.8, sodium: 620 },
  // Sem rótulo (pizza de pizzaria): estimativa por ingredientes — massa + mussarela + catupiry
  // + frango desfiado. O catupiry puxa a gordura pra cima em relação à de mussarela.
  { name: 'Pizza de frango com catupiry (fatia)', categoria: 'outro', portionLabel: '1 fatia (100g)', portionGrams: 100, kcal: 285, carbs: 28, sugars: 2.5, protein: 14, fat: 13, satFat: 6, transFat: 0.2, fiber: 1.6, sodium: 600 },
  // Sabor "Tutti" da rede Tutti Pizza (SP). A rede NÃO publica tabela nutricional (nenhuma
  // pizzaria de rodízio/balcão publica — só as industrializadas e algumas redes tipo Super
  // Pizza Pan/Patroni). Estimado por ingredientes e calibrado por referências de fatia de
  // pizzaria brasileira (~260kcal/fatia). Sem catupiry, fica menos gordurosa que a de frango;
  // cebola e champignon quase não somam caloria, mas o lombo puxa sódio e proteína pra cima.
  { name: 'Pizza Tutti (lombo, mussarela, cebola e champignon)', categoria: 'outro', portionLabel: '1 fatia (100g)', portionGrams: 100, kcal: 270, carbs: 29, sugars: 2.5, protein: 15, fat: 10.5, satFat: 4.8, transFat: 0.2, fiber: 1.8, sodium: 640 },
  // Esfiha ABERTA de pizzaria (paulistana), do tamanho que vem num prato raso — ~20cm de
  // diâmetro, massa fina com borda. NÃO confundir com a esfirra fechada de padaria, que é
  // a linha 'Esfirra de carne aberta' acima, de 60g.
  //
  // O peso é a maior incerteza aqui, e por isso está no nome: 180g é uma estimativa por
  // volume (massa fina de 20cm + cobertura), não uma pesagem. Se a sua for visivelmente
  // maior ou menor, o ajuste é proporcional — 20g a mais ou a menos mudam ~50 kcal.
  //
  // Montadas por ingrediente, como as outras pizzas daqui (nenhuma pizzaria de balcão
  // publica tabela). Margherita: 100g de massa assada, 45g de mussarela, 30g de tomate/molho,
  // 4g de azeite e manjericão. Conferem com a 'Pizza de mussarela (fatia)' quando levadas
  // pra base de 100g (258 contra 266 kcal), que é a calibragem que eu tinha.
  { name: 'Esfiha aberta de margherita', categoria: 'outro', portionLabel: '1 unidade (180g)', portionGrams: 180, kcal: 464, carbs: 58, sugars: 4, protein: 19.4, fat: 17.5, satFat: 7.6, transFat: 0.2, fiber: 2.8, sodium: 830 },
  // Mesma massa, trocando parte da mussarela por frango desfiado: quase a mesma caloria da
  // margherita (461 contra 464) com 7,4g a mais de proteína e 2g a menos de gordura. Entre
  // as duas, esta é a escolha melhor — e a diferença é do frango, não do queijo.
  { name: 'Esfiha aberta de frango com mussarela', categoria: 'outro', portionLabel: '1 unidade (180g)', portionGrams: 180, kcal: 461, carbs: 53, sugars: 3, protein: 26.8, fat: 15.5, satFat: 6.4, transFat: 0.2, fiber: 2.6, sodium: 720 },
  { name: 'Massa Leve Pizza de Frigideira', categoria: 'carboidrato', portionLabel: '1 unidade (25g)', portionGrams: 25, kcal: 63, carbs: 11.8, sugars: 0, protein: 1.6, fat: 1, satFat: 0.3, transFat: 0, fiber: 0.5, sodium: 77 },
  { name: 'Hambúrguer completo (fast food)', categoria: 'outro', portionLabel: '1 unidade (150g)', portionGrams: 150, kcal: 420, carbs: 35, sugars: 6, protein: 20, fat: 22, satFat: 8, transFat: 0.5, fiber: 2, sodium: 780 },
  { name: 'Cerveja pilsen', categoria: 'outro', portionLabel: '1 lata (350ml)', portionGrams: 350, kcal: 150, carbs: 12, sugars: 0, protein: 1.5, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 15 },
  { name: 'Vinho tinto seco', categoria: 'outro', portionLabel: '1 taça (150ml)', portionGrams: 150, kcal: 125, carbs: 4, sugars: 1, protein: 0.1, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 6 },
  { name: 'Energético (lata)', categoria: 'outro', portionLabel: '1 lata (250ml)', portionGrams: 250, kcal: 115, carbs: 28, sugars: 27, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 105 },
  { name: 'Isotônico', categoria: 'outro', portionLabel: '1 garrafa (500ml)', portionGrams: 500, kcal: 130, carbs: 32, sugars: 30, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 230 },
  // Fonte: foto da embalagem real (Peccin). O rótulo declara a porção como "29g (2 unidades)"
  // — os valores abaixo são a METADE disso, pra representar 1 bastão só.
  { name: 'Chocolate Trento Dark', categoria: 'outro', portionLabel: '1 bastão (14,5g)', portionGrams: 14.5, kcal: 68.5, carbs: 9, sugars: 6, protein: 0.9, fat: 3.2, satFat: 2.2, transFat: 0, fiber: 0.65, sodium: 23 },
  // Fonte: foto da embalagem real (Doces Confirma, pote de 1,3kg / 50 unidades).
  // O rótulo traz porção de 26g = 1 unidade. Tem 183mg de potássio por 100g (48mg na
  // unidade), mas o app não guarda potássio — só os campos abaixo.
  { name: 'Bala de banana (bananinha)', categoria: 'outro', portionLabel: '1 unidade (26g)', portionGrams: 26, kcal: 54, carbs: 13, sugars: 11, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0, sodium: 0 },

  // Donuts Krispy Kreme Brasil — valores da tabela nutricional oficial (agosto/2026),
  // coluna "por porção" de cada sabor (a porção é 1 unidade, e o peso muda por sabor).
  // 'Açucares totais' do rótulo vira `sugars`; o rótulo também traz açúcares adicionados,
  // que o app não guarda (na prática são quase iguais nesses produtos).
  { name: 'Donut Krispy Kreme Original Glazed', categoria: 'outro', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 160, carbs: 29, sugars: 12, protein: 3.7, fat: 3, satFat: 1.3, transFat: 0, fiber: 1.3, sodium: 111 },
  { name: 'Donut Krispy Kreme Chocolate', categoria: 'outro', portionLabel: '1 unidade (68g)', portionGrams: 68, kcal: 227, carbs: 44, sugars: 24, protein: 4.1, fat: 3.4, satFat: 1.7, transFat: 0, fiber: 1.5, sodium: 119 },
  { name: 'Donut Krispy Kreme Cinnamon Sugar', categoria: 'outro', portionLabel: '1 unidade (44g)', portionGrams: 44, kcal: 143, carbs: 26, sugars: 8.8, protein: 3.5, fat: 2.7, satFat: 1.1, transFat: 0, fiber: 1.3, sodium: 105 },
  { name: 'Donut Krispy Kreme Doce de Leite', categoria: 'outro', portionLabel: '1 unidade (66g)', portionGrams: 66, kcal: 237, carbs: 44, sugars: 20, protein: 4.7, fat: 4.4, satFat: 2.4, transFat: 0, fiber: 1.3, sodium: 129 },
  { name: 'Donut Krispy Kreme Strawberry Jam Sweetie', categoria: 'outro', portionLabel: '1 unidade (82g)', portionGrams: 82, kcal: 231, carbs: 41, sugars: 13, protein: 5.7, fat: 4.4, satFat: 1.9, transFat: 0, fiber: 2.1, sodium: 174 },
  { name: 'Donut Krispy Kreme Chocolate Hazelnut', categoria: 'outro', portionLabel: '1 unidade (79g)', portionGrams: 79, kcal: 310, carbs: 44, sugars: 24, protein: 5.4, fat: 12, satFat: 4.3, transFat: 0.1, fiber: 2.3, sodium: 127 },
  { name: 'Donut Krispy Kreme Salted Caramel Cheesecake', categoria: 'outro', portionLabel: '1 unidade (98g)', portionGrams: 98, kcal: 309, carbs: 52, sugars: 23, protein: 6.2, fat: 8, satFat: 4.1, transFat: 0.1, fiber: 2.1, sodium: 234 },
  { name: 'Donut Krispy Kreme Chocolate with Sprinkles', categoria: 'outro', portionLabel: '1 unidade (71g)', portionGrams: 71, kcal: 239, carbs: 46, sugars: 27, protein: 4.1, fat: 3.8, satFat: 1.8, transFat: 0, fiber: 1.5, sodium: 120 },
  { name: 'Donut Krispy Kreme Strawberry with Sprinkles', categoria: 'outro', portionLabel: '1 unidade (71g)', portionGrams: 71, kcal: 238, carbs: 46, sugars: 26, protein: 4, fat: 3.8, satFat: 1.8, transFat: 0, fiber: 1.3, sodium: 120 },
  { name: 'Donut Krispy Kreme Chocolate Vanilla Cream', categoria: 'outro', portionLabel: '1 unidade (92g)', portionGrams: 92, kcal: 279, carbs: 52, sugars: 24, protein: 5.9, fat: 5, satFat: 2.1, transFat: 0, fiber: 2.1, sodium: 180 },
  { name: 'Donut Krispy Kreme Chocolate Dreamcake', categoria: 'outro', portionLabel: '1 unidade (98g)', portionGrams: 98, kcal: 355, carbs: 57, sugars: 29, protein: 6.3, fat: 11, satFat: 4.8, transFat: 0, fiber: 2.6, sodium: 188 },
  { name: 'Donut Krispy Kreme Cookies\'n Cream', categoria: 'outro', portionLabel: '1 unidade (100g)', portionGrams: 100, kcal: 376, carbs: 61, sugars: 30, protein: 6.3, fat: 11, satFat: 5.1, transFat: 0, fiber: 2.2, sodium: 207 },

  // Mania de Churrasco — valores oficiais da tabela nutricional da rede.
  // A porção declarada é a do prato servido (não 100g), então o app escala a partir dela.
  { name: 'Short-rib Angus (Mania de Churrasco)', categoria: 'proteina', portionLabel: '1 porção (400g)', portionGrams: 400, kcal: 779, carbs: 0, sugars: 0, protein: 72, fat: 56, satFat: 28, transFat: 2.8, fiber: 0, sodium: 474 },
  // Fritura: 71g de gordura na porção, mais calorias vindas de gordura do que de carboidrato.
  // Fica em 'carboidrato' mesmo assim porque é o acompanhamento amiláceo do prato.
  { name: 'Batata rústica (Mania de Churrasco)', categoria: 'carboidrato', portionLabel: '1 porção (300g)', portionGrams: 300, kcal: 935, carbs: 70, sugars: 0, protein: 7.6, fat: 71, satFat: 15, transFat: 0.3, fiber: 7.6, sodium: 1810 },

  // Pipoca de cinema — APROXIMADA. Cinépolis não publica tabela nutricional (rede de
  // cinema é dispensada pela Anvisa de declarar alimento preparado na hora). Estimativa
  // montada a partir da pipoca estourada + óleo/caramelo do preparo. Use como referência,
  // não como valor de rótulo.
  { name: 'Pipoca de cinema salgada (aprox.)', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 540, carbs: 55, sugars: 0.5, protein: 8, fat: 33, satFat: 12, transFat: 0.2, fiber: 10, sodium: 700 },
  { name: 'Pipoca de cinema caramelo (aprox.)', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 430, carbs: 76, sugars: 40, protein: 4, fat: 13, satFat: 6, transFat: 0.1, fiber: 6, sodium: 200 },

  // Panco Vida — pão 35% integral. Valores do rótulo, na porção declarada de 50g (2 fatias),
  // ou seja 1 fatia = 25g. Bom de fibra (2,6g na porção) e proteína (4,9g) pra um pão de forma.
  { name: 'Pão Panco Vida maçã, canela e castanha', categoria: 'carboidrato', portionLabel: '2 fatias (50g)', portionGrams: 50, kcal: 118, carbs: 20, sugars: 6, protein: 4.9, fat: 2.3, satFat: 0.4, transFat: 0, fiber: 2.6, sodium: 144 },

  // Pães e condimentos com valores de rótulo (fotos das embalagens).
  { name: 'Pão de ovos (pão egg)', categoria: 'carboidrato', portionLabel: '1 unidade (30g)', portionGrams: 30, kcal: 54, carbs: 6.8, sugars: 1.2, protein: 1.5, fat: 2.3, satFat: 0.8, transFat: 0, fiber: 0.2, sodium: 40 },
  // Pão para hambúrguer, DE RÓTULO. Conferido de novo em 04/12/2026 contra a embalagem
  // fotografada (4 porções de 50g): os nove campos bateram exatos, inclusive açúcares,
  // fibra e sódio. É o pão que o Victor usa em casa.
  // Prefira este ao "Pão de hambúrguer" genérico sempre que o pão vier de pacote.
  { name: 'Pão para hambúrguer', categoria: 'carboidrato', portionLabel: '1 unidade (50g)', portionGrams: 50, kcal: 137, carbs: 22, sugars: 6, protein: 6.5, fat: 2.5, satFat: 1.1, transFat: 0, fiber: 1.4, sodium: 214 },
  // Versão adoçada com sucralose: os 4,9g de açúcar são do próprio tomate (açúcares
  // adicionados = 0). Cadastrado em 100g porque a coluna de 12g do rótulo vem tão
  // arredondada que distorce (1 colher de sopa = 12g).
  { name: 'Ketchup Heinz sem açúcar adicionado', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 39, carbs: 6.3, sugars: 4.9, protein: 1.4, fat: 0, satFat: 0, transFat: 0, fiber: 2, sodium: 360 },
  // Já existe um "Requeijão light" genérico na biblioteca, com valores diferentes
  // (128kcal/100g contra 143 deste). Nome diferente pra conviverem sem colidir no
  // mergeSeeds — o "61% menos gordura" é a alegação impressa no pote.
  { name: 'Requeijão light 61% menos gordura', categoria: 'outro', portionLabel: '1 colher de sopa (30g)', portionGrams: 30, kcal: 43, carbs: 1.2, sugars: 1.2, protein: 3.3, fat: 2.8, satFat: 1.8, transFat: 0.1, fiber: 0, sodium: 162 },
  // Prato pronto congelado: o rótulo declara por 100g, mas a unidade real de consumo é a
  // embalagem inteira (300g = 3 porções), então os valores aqui são o rótulo x3. Confere com
  // os "18g de proteína por embalagem" da frente do pacote (6g x 3).
  // Nome traz a marca porque já existe um "Strogonoff de frango" caseiro na biblioteca, com
  // outros valores (155 kcal/100g contra 108 deste, que vem com o arroz junto).
  { name: 'Strogonoff de frango com arroz Swift Prato Feito', categoria: 'outro', portionLabel: '1 embalagem (300g)', portionGrams: 300, kcal: 324, carbs: 24, sugars: 6.3, protein: 18, fat: 18.9, satFat: 9, transFat: 1.2, fiber: 0, sodium: 1200 },
  // Rótulo do pote (30 unidades de 20g). Dos 12g de açúcar da unidade, 9,4g são AÇÚCAR
  // ADICIONADO — o campo `sugars` guarda o total, que é o que o app soma, mas a distinção
  // importa aqui: é quase o dobro da paçoquita por unidade.
  //
  // Não é o mesmo produto que a "Bala de banana (bananinha)" já cadastrada: aquela dá
  // 208 kcal/100g, esta dá 375. Ver a nota no changelog.
  { name: 'Doce de banana Lanche', categoria: 'outro', portionLabel: '1 unidade (20g)', portionGrams: 20, kcal: 75, carbs: 18, sugars: 12, protein: 0.3, fat: 0, satFat: 0, transFat: 0, fiber: 0.5, sodium: 0.9 },
  // Leite de vaca desnatado em pó. TACO (NEPA/UNICAMP), por 100g: 362 kcal, 34,7g de
  // proteína, 53,0g de carboidrato, 0,9g de lipídeo, 431,7mg de sódio. Aqui a porção é
  // os 20g (2 colheres de sopa cheias) que o plano da nutri prescreve, pra qty ficar 1.
  // Açúcares = carboidratos porque é tudo lactose. Saturada: ~62% da gordura do leite.
  { name: 'Leite de vaca desnatado em pó', categoria: 'proteina', portionLabel: '2 col. sopa cheias (20g)', portionGrams: 20, kcal: 72.4, carbs: 10.6, sugars: 10.6, protein: 6.9, fat: 0.2, satFat: 0.1, transFat: 0, fiber: 0, sodium: 86 },
  // Suco de uva integral envasado. Valores do rótulo do fabricante (Aliança), por 200ml:
  // 120 kcal, 30g de carboidrato, 28g de açúcares, sem proteína nem gordura. As marcas
  // variam de 114 a 127 kcal por copo — CONFERIR O RÓTULO e corrigir na biblioteca se não
  // bater, porque é um item que entra todo dia.
  { name: 'Suco de uva integral (envasado)', categoria: 'outro', portionLabel: '1 copo (200ml)', portionGrams: 200, kcal: 120, carbs: 30, sugars: 28, protein: 0, fat: 0, satFat: 0, transFat: 0, fiber: 0.2, sodium: 2 },
  // Chocottone Bauducco. Valores do rótulo da embalagem, coluna de 80g (a porção que o
  // próprio fabricante declara = 1 fatia). Por 100g: 391 kcal, 48g de carboidrato, 21g de
  // açúcares (19 adicionados), 7g de proteína, 19g de gordura, 7,6g saturada, 2,2g de
  // fibra, 137mg de sódio. O rótulo fecha certo: 7x4 + 48x4 + 19x9 = 391.
  // categoria "outro" e não "carboidrato" de propósito: a categoria só serve pra sugerir
  // refeição pelo método do prato, e sugerir chocottone como a base de carboidrato de um
  // almoço seria absurdo.
  { name: 'Chocottone Bauducco', categoria: 'outro', portionLabel: '1 fatia (80g)', portionGrams: 80, kcal: 309, carbs: 38, sugars: 17, protein: 5.6, fat: 15, satFat: 6.1, transFat: 0, fiber: 1.8, sodium: 110 },
  // Dark Lab 100% Whey, sabor Gelato di Latte. Valores do rótulo, porção de 30g (1 dosador).
  // O rótulo fecha: 21x4 + 3,4x4 + 2,3x9 = 118,3 contra 117 declarado (1% de arredondamento).
  // É CONCENTRADO, não isolado — o primeiro ingrediente é "proteína de soro do leite
  // concentrada". Por isso 21g de proteína em 30g (70%) e não os ~27g (90%) de um isolado,
  // e por isso tem 2,9g de açúcares (lactose) onde um isolado teria quase zero.
  { name: 'Dark Lab 100% Whey (Gelato di Latte)', categoria: 'proteina', portionLabel: '1 dosador (30g)', portionGrams: 30, kcal: 117, carbs: 3.4, sugars: 2.9, protein: 21, fat: 2.3, satFat: 1.5, transFat: 0.1, fiber: 0.1, sodium: 64 },
  // Panco Wrap Integral. Valores do rótulo. O rótulo fecha exato: 8,4x4 + 47x4 + 3,6x9 = 254.
  // Por 100g: 254 kcal, 47g de carboidrato, 0 de açúcares, 8,4g de proteína, 3,6g de gordura,
  // 1,2g saturada, 7,1g de fibra, 380mg de sódio.
  //
  // PORÇÃO DE 1 UNIDADE = 32g, PESADA NA BALANÇA. Fica em unidade porque ninguém come
  // "1 e 2/3 de wrap" — come wrap inteiro.
  //
  // Os 32g não vieram do rótulo: ele declara a porção como "50g (1 + 2/3 unidade)", o que
  // daria 30g por unidade. Perto, mas 6% abaixo do real — arredondamento do fabricante.
  // A balança é que decide, e o pacote fecha com ela: ~5 porções de 50g = ~250g = ~8
  // unidades de 32g, que é como o pacote vem.
  //
  // A coluna de 100g do rótulo é a fonte dos números e está correta: fecha sozinha
  // (8,4x4 + 47x4 + 3,6x9 = 254). O que o rótulo erra é só a conversão pra unidade.
  //
  // PESAR ANTES DE ESQUENTAR. O wrap perde peso na chapa, mas o que evapora é ÁGUA, que não
  // tem caloria: as 81 kcal continuam lá num wrap de 28g esquentado. Pesar depois e lançar
  // o peso menor subnotifica ~10%, porque aplica os valores por 100g do produto cru a uma
  // massa que já perdeu só água.
  //
  // A regra geral: o peso lançado tem que estar no MESMO estado que o rótulo descreve. Este
  // rótulo descreve o produto como vem no pacote (pré-assado, frio), então é assim que se
  // pesa. Por isso a biblioteca tem 'Arroz branco cozido' e 'Peito de frango grelhado' com
  // esses nomes — ali o valor já é o do alimento pronto, e aí se pesa pronto.
  //
  // categoria "carboidrato" (diferente do chocottone): é pão de tortilha, serve mesmo como
  // base de carboidrato de uma refeição. 7,1g de fibra por 100g é bastante.
  { name: 'Panco Wrap Integral', categoria: 'carboidrato', portionLabel: '1 unidade (32g)', portionGrams: 32, kcal: 81.3, carbs: 15, sugars: 0, protein: 2.7, fat: 1.2, satFat: 0.4, transFat: 0, fiber: 2.3, sodium: 122 },
  // Moranguete Jelly (Bel). Valores do rótulo, porção de 30g (1 unidade), que é como a
  // barra é vendida. Por 100g: 416 kcal, 76g de carboidrato, 53g de açúcares, 1,1g de
  // proteína, 12g de gordura, 9,4g saturada, 74mg de sódio. O rótulo fecha:
  // 1,1x4 + 76x4 + 12x9 = 416,4 contra 416 declarado.
  //
  // Metade dos 30g são 9,4g de gordura saturada por 100g — a embalagem traz os selos de
  // "ALTO EM açúcar adicionado" e "ALTO EM gordura saturada", e os números confirmam:
  // uma unidade tem 2,8g de saturada, 20% do total do dia inteiro do plano da nutri.
  { name: 'Moranguete Jelly (Bel)', categoria: 'outro', portionLabel: '1 unidade (30g)', portionGrams: 30, kcal: 127, carbs: 23, sugars: 16, protein: 0.3, fat: 3.7, satFat: 2.8, transFat: 0, fiber: 0.1, sodium: 22 },
  // Arroz yakimeshi / chaufa — o arroz frito com ovo, presunto e legumes. Não tem rótulo:
  // é prato montado, então os valores vêm da COMPOSIÇÃO, somando itens desta mesma
  // biblioteca, do jeito que já se fez com o "Gohan" e o arroz com charque.
  //
  // Referência por 100g: 72g de arroz branco cozido, 10g de ovo, 8g de presunto, 4g de
  // cenoura, 4g de ervilha, 5ml de shoyu e 5g de óleo (108g somados, normalizados pra 100).
  //
  // O que separa isto do arroz branco puro: 128 -> 157 kcal por 100g. A diferença é quase
  // toda o óleo da frigideira (44 kcal por 100g de prato) mais o ovo. Lançar arroz frito
  // como arroz branco subnotifica ~23%.
  //
  // Sódio em 345mg por 100g, quase todo do shoyu e do presunto — contra 1mg do arroz puro.
  { name: 'Arroz yakimeshi (frito com ovo e legumes)', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 157, carbs: 20.1, sugars: 0.6, protein: 4.7, fat: 6.1, satFat: 1.1, transFat: 0, fiber: 0.5, sodium: 345 },
  // Pão brioche de hambúrguer. Valor de referência padrão (~330 kcal/100g): leva ovo e
  // manteiga na massa, por isso é mais denso e mais calórico que o pão de hambúrguer comum
  // já cadastrado aqui (290 kcal/100g). A porção de 85g é a de um pão de hamburgueria
  // artesanal; o pão industrial de 50g tem item próprio.
  // NÃO vem de rótulo — pão de padaria não tem. Se algum dia vier um rótulo, ele ganha.
  { name: 'Pão brioche de hambúrguer', categoria: 'carboidrato', portionLabel: '1 unidade (85g)', portionGrams: 85, kcal: 281, carbs: 41, sugars: 6, protein: 7.7, fat: 9.4, satFat: 5.1, transFat: 0, fiber: 1.5, sodium: 390 },
  // Queijo cheddar. Valor de referência padrão (~400 kcal/100g, 33g de gordura). É bem mais
  // gordo que mussarela (300) e prato (350), que é o que o faz pesar em lanche.
  { name: 'Queijo cheddar', categoria: 'proteina', portionLabel: '1 fatia (20g)', portionGrams: 20, kcal: 80, carbs: 0.3, sugars: 0.1, protein: 5, fat: 6.6, satFat: 4.2, transFat: 0, fiber: 0, sodium: 124 },
  // Bolo de rolo Arte do Sabor Gravatá, sabor doce de leite ("charutinho"). Valores do
  // rótulo; a embalagem de 60g é UMA porção, então a unidade é o pacote inteiro.
  // Por 100g: 322 kcal, 51g de carboidrato, 36g de açúcares (18 adicionados), 6,6g de
  // proteína, 9,8g de gordura. Fecha: 6,6x4 + 51x4 + 9,8x9 = 319 contra 322 declarado.
  { name: 'Bolo de rolo doce de leite (Arte do Sabor)', categoria: 'outro', portionLabel: '1 pacote (60g)', portionGrams: 60, kcal: 193, carbs: 31, sugars: 22, protein: 3.9, fat: 5.9, satFat: 2.2, transFat: 0.1, fiber: 0.3, sodium: 41 },
  // Queijo parmesão ralado. Valor de referência padrão (~453 kcal/100g). É o queijo mais
  // concentrado da biblioteca: 35,6g de proteína E 33,9g de gordura por 100g, porque quase
  // não tem água. Porção de 10g porque parmesão entra ralado, por colher, não por fatia.
  // Sódio alto (1.700mg/100g) — é queijo de cura longa.
  { name: 'Queijo parmesão ralado', categoria: 'proteina', portionLabel: '1 col. sopa (10g)', portionGrams: 10, kcal: 45.3, carbs: 0.2, sugars: 0.1, protein: 3.6, fat: 3.4, satFat: 2.2, transFat: 0, fiber: 0, sodium: 170 },
  // Carpaccio bovino preparado. Prato montado, sem rótulo — valores pela COMPOSIÇÃO, somando
  // itens desta biblioteca. Referência por 100g: 70g de miolo de alcatra cru, 8g de azeite,
  // 10g de parmesão e 5g de temperos/alcaparras (93g somados, normalizados pra 100).
  // O azeite e o parmesão respondem por quase metade das calorias — carne crua magra
  // sozinha daria ~163 kcal/100g, o prato montado dá 252.
  { name: 'Carpaccio bovino (com azeite e parmesão)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 252, carbs: 0.7, sugars: 0.1, protein: 20.2, fat: 18.5, satFat: 5.3, transFat: 0, fiber: 0.2, sodium: 217 },
  // Risoto de parmesão. Mesma lógica: por 100g, 72g de arroz branco cozido, 6g de manteiga,
  // 10g de parmesão e 8g de cebola/caldo. Dá 191 kcal/100g contra 148 do risoto de palmito
  // já cadastrado — a manteiga e o queijo são a diferença, e é o que faz risoto não ser
  // "arroz". Arroz branco puro é 128.
  { name: 'Risoto de parmesão', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 191, carbs: 21.9, sugars: 0.1, protein: 5.8, fat: 8.8, satFat: 5.4, transFat: 0.2, fiber: 0.7, sodium: 181 },
  // Pizza doce de chocolate com morango. Prato montado, sem rótulo — valores pela
  // COMPOSIÇÃO: por 100g, 55g de massa assada, 30g de chocolate ao leite e 15g de morango.
  //
  // A MASSA usa valor de referência padrão (270 kcal/100g), e NÃO a subtração a partir da
  // "Pizza de mussarela" já cadastrada. Tentei esse atalho primeiro e ele produziu gordura
  // saturada NEGATIVA: a pizza de mussarela declara 4,5g de saturada por 100g, mas os ~35g
  // de mussarela que ela carrega já têm 4,8g sozinhos. Ou a pizza subdeclara, ou a porção de
  // queijo que supus é alta — de qualquer forma, número negativo é sinal de entrada errada e
  // não entra na biblioteca. Fica anotado porque a mesma tentação vai voltar.
  //
  // Dá 315 kcal/100g contra 266 da pizza de mussarela: o chocolate é mais denso que o queijo.
  { name: 'Pizza doce de chocolate com morango (fatia)', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 315, carbs: 47.6, sugars: 18.6, protein: 6.9, fat: 11, satFat: 5.8, transFat: 0.1, fiber: 2.2, sodium: 288 },
  // Pizza de mussarela, bacon e frango (sabor "La Grazia"). Prato montado, pela COMPOSIÇÃO:
  // por 100g, 50g de massa assada, 25g de mussarela, 15g de frango desfiado, 8g de bacon
  // frito e 2g de molho de tomate.
  //
  // O QUE ESTE ITEM ENSINA, e por isso vale a nota: ele dá 279 kcal/100g, e os outros sabores
  // já cadastrados dão 266 (mussarela), 280 (calabresa) e 285 (frango com catupiry). Ou seja,
  // o SABOR da pizza vale ~20 kcal por 100g. O peso da fatia varia de 60g a 130g entre
  // brotinho e grande — vale ~200 kcal. Na dúvida, gaste o esforço pesando a fatia, não
  // escolhendo o sabor exato.
  //
  // Destaque de proteína: 17g por 100g, acima dos 11 a 14 dos outros sabores, por causa do
  // frango desfiado.
  { name: 'Pizza de mussarela com bacon e frango (fatia)', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 279, carbs: 26.8, sugars: 1.6, protein: 17, fat: 11.5, satFat: 5.1, transFat: 0, fiber: 1.1, sodium: 524 },
  // Batata palha. Sem rótulo em mãos — valor de REFERÊNCIA, mas conferido por composição,
  // que é o que dá confiança nele. A conta: 100g de batata palha são ~65g de matéria seca
  // (o que sobra de ~310g de batata crua depois que a água evapora na fritura) mais ~33g de
  // óleo absorvido. Isso dá 490 kcal/100g. A referência de "potato sticks" dá ~520 e os
  // rótulos brasileiros ~545 — as três batem dentro de 10%, e fico com 520, no meio.
  //
  // POR QUE IMPORTA TER ISTO: é o alimento mais denso que passa pela biblioteca, 520 kcal
  // por 100g, acima de açúcar puro e quase o dobro de batata frita comum (267). E engana,
  // porque é leve: um punhado que parece um quarto da tigela pesa 30g e carrega 156 kcal.
  { name: 'Batata palha', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 520, carbs: 53, sugars: 1.5, protein: 6.4, fat: 34.5, satFat: 9, transFat: 0.1, fiber: 4.7, sodium: 430 },
  // Shimeji na manteiga, do jeito que sai em restaurante. Valores pela COMPOSIÇÃO: por 100g,
  // 85g de shimeji refogado, 11g de manteiga e 4g de shoyu (a receita clássica é ~2 colheres
  // de manteiga para 300g de cogumelo, e o cogumelo ainda encolhe ~40% na panela).
  //
  // POR QUE NÃO BASTA O "Shimeji refogado" QUE JÁ EXISTE: aquele tem 34 kcal/100g e 0,6g de
  // gordura — é cogumelo na frigideira seca, não o prato. Este dá 110 kcal/100g. Lançar o
  // de restaurante como o refogado puro subnotifica 3x, e a diferença é manteiga quase pura.
  { name: 'Shimeji na manteiga (restaurante)', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 110.5, carbs: 4.3, sugars: 1.4, protein: 2.4, fat: 9.5, satFat: 5.6, transFat: 0.2, fiber: 2.1, sodium: 270 },
  // Batata assada em gomos, do jeito que buffet por quilo faz: COM óleo. Composição por
  // 100g: 94g de batata assada mais 6g de óleo. Dá 140 kcal/100g.
  //
  // POR QUE NÃO USAR A "Batata inglesa assada" QUE JÁ EXISTE: aquela tem 93 kcal/100g e
  // 0,1g de gordura — é batata no forno SEM nada, que praticamente não existe fora de dieta
  // hospitalar. É o mesmo buraco do "Shimeji refogado" com 0,6g de gordura: o nome do
  // preparo está certo e o valor é de outro prato. A faixa inteira vai de 93 (assada seca)
  // a 267 (frita), e é a maior incerteza de um prato de buffet — 115g custam de 107 a 307
  // kcal conforme o cozinheiro.
  //
  // RESOLVIDO em 02/12: o Victor confirmou que a do buffet dele é ASSADA, não frita. Isso
  // elimina a ponta de cima da faixa (267), que era a que doía, e confirma este item como a
  // escolha certa para os almoços de 30/11 e 01/12 — nenhum deles precisou ser refeito.
  // Fica como lembrete de que a pergunta já foi feita e respondida: não reabrir.
  { name: 'Batata assada em gomos (com óleo)', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 140.5, carbs: 19.7, sugars: 1.1, protein: 2.3, fat: 6.1, satFat: 0.9, transFat: 0, fiber: 2.1, sodium: 5 },
  // Pepino sunomono. Composição por 100g: 84g de pepino, 8g de shoyu, 5g de açúcar, 1,5g de
  // gergelim e 1,5g de vinagrete. Pepino puro tem 10 kcal/100g; o sunomono tem 41 — quatro
  // vezes mais, e quase tudo é o açúcar do tempero. O que realmente salta é o SÓDIO: de 2mg
  // para 408mg por 100g, por causa do shoyu. Lançar sunomono como "pepino" esconde isso.
  { name: 'Pepino sunomono', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 41.5, carbs: 8.1, sugars: 6.2, protein: 1.1, fat: 0.9, satFat: 0.1, transFat: 0, fiber: 0.9, sodium: 408 },
  // Peixe prego assado. PROXY, e está dito: os valores são de peixe branco assado com um fio
  // de óleo (97g de tilápia grelhada + 3g de óleo), não de peixe-prego medido.
  //
  // A ressalva importa porque "peixe-prego" no Brasil costuma ser o escolar, que é um peixe
  // branco GORDUROSO — bem mais que tilápia. Se for escolar mesmo, este valor subestima.
  // Não subi por conta própria porque não tenho fonte do peixe certo, e chutar para cima
  // seria inventar. Buffet também chama de "prego" vários peixes brancos magros.
  { name: 'Peixe prego assado', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 150, carbs: 0, sugars: 0, protein: 25.4, fat: 5.6, satFat: 1.3, transFat: 0, fiber: 0, sodium: 54 },
  // Chocolate branco. Valor de referência padrão (539 kcal/100g). Faltava na biblioteca.
  // Note que ele NÃO tem cacau sólido: é manteiga de cacau, açúcar e leite. Daí os 59g de
  // açúcar por 100g, mais que o chocolate ao leite, e 19,4g de gordura saturada.
  { name: 'Chocolate branco', categoria: 'outro', portionLabel: '25g', portionGrams: 25, kcal: 134.8, carbs: 14.8, sugars: 14.8, protein: 1.5, fat: 8, satFat: 4.9, transFat: 0, fiber: 0.1, sodium: 23 },
  // Morango cravejado, a sobremesa viral de 2026. Prato montado, sem rótulo — valores pela
  // COMPOSIÇÃO de uma unidade média de 70g: 22g de morango, 28g de brigadeiro branco,
  // 15g de chocolate branco e 5g de caramelo triturado.
  //
  // O BRIGADEIRO BRANCO É A PEGADINHA, e é por isso que este item existe. Quem come vê um
  // morango coberto de chocolate e lança como tal. Mas entre a fruta e o chocolate há uma
  // camada de brigadeiro (leite condensado, creme de leite e leite em pó, cozidos), que é a
  // maior parte do doce em massa. Morango com chocolate branco e só isso daria 114 kcal;
  // o cravejado dá 217, ou seja 1,9x. A diferença inteira é invisível por fora.
  //
  // Proporções tiradas das receitas que circulam (leite condensado 395g + creme 250g +
  // 40g de leite em pó para 8 morangos, com o brigadeiro perdendo ~25% de água no fogo).
  // As receitas variam muito, e o peso da unidade manda: 50g dão 155 kcal, 90g dão 279.
  // Pesar o doce antes de comer resolveria — como sempre, o peso é o que domina o erro.
  { name: 'Morango cravejado', categoria: 'outro', portionLabel: '1 unidade média (70g)', portionGrams: 70, kcal: 217, carbs: 28.8, sugars: 28.5, protein: 3.5, fat: 10.1, satFat: 6.2, transFat: 0.1, fiber: 0.6, sodium: 42 },
  // Arroz com legumes de buffet. Composição por 100g: 82g de arroz branco cozido, 8g de
  // cenoura, 6g de repolho e 4g de óleo. Dá 144 kcal/100g contra 128 do arroz branco puro.
  // Os legumes sozinhos BAIXARIAM a caloria (são menos densos que arroz); quem sobe é o
  // óleo do refogado. Vale lembrar disso antes de achar que "arroz com legumes" é mais leve.
  { name: 'Arroz com legumes', categoria: 'carboidrato', portionLabel: '100g', portionGrams: 100, kcal: 144, carbs: 23.8, sugars: 0.5, protein: 2.2, fat: 4.2, satFat: 0.6, transFat: 0, fiber: 0.7, sodium: 4 },
  // Cebola refogada/acebolada, a que vem por cima da carne. Composição: 93g de cebola mais
  // 7g de gordura (óleo da chapa ou a própria gordura da carne). Cebola crua tem 39 kcal/100g
  // e a refogada tem 98 — dobro e meio. Ninguém lança a cebola do acebolado, e em 20-30g ela
  // não muda o dia; o item existe para não precisar decidir isso no olho toda vez.
  { name: 'Cebola refogada', categoria: 'legume', portionLabel: '100g', portionGrams: 100, kcal: 98, carbs: 8.3, sugars: 0, protein: 1.6, fat: 7.1, satFat: 1.1, transFat: 0, fiber: 4.2, sodium: 23 },
  // Omelete de forno com queijo e legumes, formato de buffet (assada em travessa e cortada).
  // Composição por 100g: 72g de omelete simples, 12g de mussarela, 12g de legumes e 4g de
  // óleo. Dá 175 kcal/100g contra 140 da omelete simples — o queijo e o óleo respondem pelo
  // acréscimo, e os legumes puxam um pouco para baixo.
  { name: 'Omelete com queijo e legumes', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 175.5, carbs: 1.8, sugars: 1.5, protein: 11, fat: 13.7, satFat: 4.3, transFat: 0, fiber: 0.3, sodium: 165 },
  // Sopa caseira de frango com batata e cenoura, uma tigela de prato fundo. Composição da
  // tigela de 400g: 60g de peito de frango cozido, 80g de batata cozida, 40g de cenoura
  // cozida, 5g de óleo do refogado e ~215g de caldo. O caldo é a maior parte da massa e não
  // tem caloria — é por isso que a tigela inteira sai por 197 kcal, menos que um pão e meio.
  //
  // SEM O SAL, de propósito. Sopa é bem salgada e o tempero varia demais entre quem cozinha;
  // lançar o sal como item separado (como nas marmitas) mostra o sódio sem travar um chute
  // dentro do alimento. Atwater fecha em +1,5%.
  { name: 'Sopa de frango com batata e cenoura', categoria: 'proteina', portionLabel: '1 tigela (400ml)', portionGrams: 400, kcal: 197, carbs: 12, sugars: 2.2, protein: 20.2, fat: 7.2, satFat: 1.3, transFat: 0, fiber: 2.2, sodium: 37 },
  // Chocolate Trento ao leite, o clássico. Valor de REFERÊNCIA para wafer coberto de
  // chocolate ao leite (~530 kcal/100g), não de rótulo em mãos — um rótulo fotografado
  // substitui. A biblioteca já tinha o Trento Dark (472 kcal/100g, esse de rótulo); o ao
  // leite é mais calórico porque troca cacau por açúcar e leite.
  // O bastão é de 32g, que é a embalagem individual.
  { name: 'Chocolate Trento ao leite', categoria: 'outro', portionLabel: '1 bastão (32g)', portionGrams: 32, kcal: 170, carbs: 19.2, sugars: 14.4, protein: 2, fat: 9.4, satFat: 6, transFat: 0.1, fiber: 0.5, sodium: 26 },
  // Contrafilé grelhado COM a capa de gordura, que é como sai em churrascaria e buffet.
  // Composição por 100g: 85g de contra-filé sem gordura grelhado mais 15g de capa.
  //
  // POR QUE NÃO USAR O "Contra-filé sem gordura grelhado": aquele tem 194 kcal/100g e 4,5g
  // de gordura — é o músculo limpo, com a capa já cortada fora. Ninguém come contrafilé de
  // buffet assim; a capa vem junto e é ela que dá sabor. Este dá 270 kcal/100g, 39% a mais.
  //
  // Confirmação por outro caminho: o "Contra-filé de costela grelhado" que já existe aqui
  // (corte diferente, mas também com gordura entremeada) dá 275 kcal/100g. Os dois chegam
  // ao mesmo lugar por composições independentes, o que dá confiança no número.
  { name: 'Contrafilé grelhado (com capa de gordura)', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 270, carbs: 0, sugars: 0, protein: 31.6, fat: 15.2, satFat: 6, transFat: 0.2, fiber: 0, sodium: 54 },
  // Batata chips (a fatia fina e crocante, de pacote ou feita na hora). Valor de referência,
  // ~536 kcal/100g. É um tico mais densa que a batata palha já cadastrada (520) por um
  // motivo de geometria: fatia tem mais superfície por grama que palito, e mais superfície
  // significa mais óleo absorvido na fritura.
  //
  // Junto com a batata palha, é o alimento mais denso da biblioteca por grama — acima de
  // açúcar puro. MAS A PORÇÃO REAL COSTUMA SER MINÚSCULA, e aqui mora um erro meu que vale
  // ficar escrito.
  //
  // Em 03/12/2026 estimei em 15g as chips do prato do Victor e escrevi que "bem pouco" de
  // frito sempre engana pra baixo — o padrão que batata palha e farofa tinham mostrado. Ele
  // respondeu que não tinha nem 5g. Ele estava certo, e eu tinha aplicado o padrão sem
  // checar se cabia.
  //
  // O QUE CHIPS ENSINA É O CONTRÁRIO: num alimento tão aerado, o olho SUPERESTIMA a massa,
  // porque o volume é enorme e a massa é quase nada. Uma fatia grande pesa ~1,5g. O punhado
  // que cobre meio prato não chega a 10g. Com 4g são 21 kcal — menos que o brócolis do mesmo
  // prato, não mais.
  //
  // A regra honesta não é "frito engana pra baixo", é: EM FRITURA O VOLUME NÃO DIZ NADA
  // SOBRE A MASSA, nos dois sentidos. Farofa e batata palha enganam pra baixo porque assentam
  // no prato; chips engana pra cima porque é oco. Só a balança resolve, e na falta dela vale
  // mais perguntar a quem comeu do que inferir da foto.
  { name: 'Batata chips', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 536, carbs: 52.9, sugars: 0.3, protein: 6.6, fat: 34.6, satFat: 9.5, transFat: 0.1, fiber: 4.8, sodium: 525 },
  // Miolo de acém cru. Valor de referência (200 kcal/100g, 14g de gordura). Faltava: a
  // biblioteca só tinha "Acém sem gordura cozido", que é outra coisa — desfazendo a perda
  // de água daquele chega-se a ~150 kcal/100g cru, mas ele é limpo de gordura. O miolo de
  // acém leva a gordura entremeada, e é exatamente por isso que é o corte clássico de
  // hambúrguer: sozinho já dá ~15% de gordura, a faixa que deixa a carne suculenta.
  { name: 'Miolo de acém cru', categoria: 'proteina', portionLabel: '100g', portionGrams: 100, kcal: 200, carbs: 0, sugars: 0, protein: 18.6, fat: 14, satFat: 6, transFat: 0.5, fiber: 0, sodium: 62 },
  // Bacon cru. Valor de referência (417 kcal/100g). A biblioteca só tinha "Bacon frito"
  // (541 kcal/100g) — a diferença é água que evapora na frigideira, não gordura que surge.
  // Usar o frito no lugar do cru numa receita superestima em 30%.
  { name: 'Bacon cru', categoria: 'outro', portionLabel: '100g', portionGrams: 100, kcal: 417, carbs: 1.3, sugars: 0, protein: 12.6, fat: 39.7, satFat: 13.3, transFat: 0, fiber: 0, sodium: 1200 },
  // Blend caseiro de hambúrguer do Victor, moído junto no açougue em 04/12/2026.
  // Composição REAL, com os pesos lidos das etiquetas (que conferem no preço x kg):
  //   658g de patinho + 582g de miolo de acém + 360g de bacon + 2 ovos crus (100g)
  //   = 1.700g de blend, que a 155g por porção rende 11 hambúrgueres.
  //
  // O QUE O BACON FAZ AQUI, e é o número que vale guardar: ele é 21% da massa do blend,
  // mas responde por 54% da gordura. Mais da metade da gordura do hambúrguer vem de um
  // quinto do peso. Trocar parte do bacon por mais patinho é a alavanca mais eficiente se
  // um dia a ideia for enxugar — mexer no resto quase não muda nada.
  //
  // O blend fecha em 15,5% de gordura. Açougue costuma vender 80/20 (20%), então este está
  // mais magro que o padrão, apesar do bacon, porque o patinho é o maior componente.
  // Sódio de 304mg/100g vem quase todo do bacon, e também é o que dispensa salgar demais.
  //
  // Valor por 100g do blend CRU — grelhar perde água e pinga gordura, então 155g crus viram
  // ~110g no prato. Pesar cru é o jeito certo de lançar: é assim que o blend foi medido.
  { name: 'Hambúrguer caseiro (blend acém, patinho e bacon)', categoria: 'proteina', portionLabel: '1 porção crua (155g)', portionGrams: 155, kcal: 336, carbs: 0.6, sugars: 0.2, protein: 28.2, fat: 24, satFat: 8.7, transFat: 0.3, fiber: 0, sodium: 471 },
];

// Categoria de cada alimento é uma propriedade de código (não persistida em Storage),
// então funciona pra qualquer usuário mesmo que seu alimentos_biblioteca já sincronizado
// tenha sido salvo antes desse campo existir (mergeSeeds nunca atualiza itens já existentes).
const _categoriaPorNome = new Map(
  ALIMENTOS_PADRAO.map(f => [f.name.trim().toLowerCase(), f.categoria || null])
);
function getCategoriaAlimento(name) {
  return _categoriaPorNome.get((name || '').trim().toLowerCase()) || null;
}
