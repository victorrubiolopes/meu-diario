// EXECUTA de verdade a aplicarCaixaEntrada, com Storage e Firestore falsos.
//
// Por que isto existe separado do caixa-entrada.test.js: aquele é estático — lê o código e
// confere que as linhas certas estão lá. Isso pega regra de segurança ausente, mas não pega
// a função gravando na lista errada, nem o campo que some no caminho. Esta aqui roda a
// função e olha o que entrou no diário.
//
// Escrito depois de a caixa de entrada passar a aceitar treino, corrida e cardio: três
// caminhos novos que até então nunca tinham sido executados fora do navegador.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let falhas = 0;
function ok(cond, nome) {
  if (!cond) falhas++;
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
}

// --- diário falso, com a mesma API que a função usa -----------------------------------
function criarStorage(inicial) {
  const dados = JSON.parse(JSON.stringify(inicial || {}));
  let seq = 0;
  return {
    _dados: dados,
    getAll: k => dados[k] || [],
    getByDate: (k, d) => (dados[k] || []).filter(x => x.date === d),
    add: (k, obj) => {
      const salvo = { ...obj, id: 'id' + (++seq) };
      (dados[k] = dados[k] || []).push(salvo);
      return salvo;
    },
    remove: (k, id) => { dados[k] = (dados[k] || []).filter(x => x.id !== id); },
  };
}

// --- extrai a função do cloud.js e roda num contexto controlado ------------------------
const src = fs.readFileSync(path.join(__dirname, '../js/cloud.js'), 'utf8');
const i = src.indexOf('async function aplicarCaixaEntrada()');
const fim = src.indexOf('\n  }', src.indexOf('return entraram > 0;', i)) + 4;
// perto() vive fora da função, então o recorte acima não a pega. Extraída junto de
// propósito, e não reescrita aqui: o teste tem que exercitar a tolerância que está no
// app, não uma cópia que pode divergir dela sem ninguém notar.
const iPerto = src.indexOf('function perto(');
const corpoPerto = src.slice(iPerto, src.indexOf('\n  }', iPerto) + 4);
if (iPerto < 0) { console.log('  FALHOU perto() sumiu do cloud.js'); process.exit(1); }
const corpo = corpoPerto + '\n' + src.slice(i, fim);

function rodar(docs, diarioInicial) {
  const Storage = criarStorage(diarioInicial);
  const apagados = [];
  const recalculados = [];
  const store = {};
  const ctx = {
    Storage,
    // Espião do recálculo do gasto do dia. O gasto mora numa lista separada ('gastos') e
    // só era atualizado pela tela de Treino: atividade vinda da caixa de entrada aparecia
    // no diário e não somava no gasto, sem erro nenhum na tela.
    atualizarGastoAuto: d => { recalculados.push(d); },
    console: { warn() {}, error() {} },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    CAIXA_APLICADOS: 'caixa_aplicados',
    user: { uid: 'u1' },
    emit() {},
    ultimaChecagemCaixa: 0,
    Date,
    JSON,
    Array,
    Math,
    Number,
    db: {
      collection: () => ({
        where: () => ({
          get: async () => ({
            empty: docs.length === 0,
            docs: docs.map((d, n) => ({
              id: 'doc' + n,
              data: () => d,
              ref: { delete: async () => { apagados.push('doc' + n); } },
            })),
          }),
        }),
      }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(corpo + '; this.__fn = aplicarCaixaEntrada;', ctx);
  return ctx.__fn().then(r => ({ entraram: r, Storage, apagados, recalculados }));
}

(async () => {
  console.log('\n--- TREINO entra na lista treino, com os campos certos ---');
  let r = await rodar([{
    uid: 'u1', tipo: 'treino', date: '2026-12-17',
    exercicios: [{ name: 'Levantamento Terra', sets: '3', weight: '40' }],
    duracaoMin: 40, fcMedia: 97, fcMax: 150, notas: 'do Strava',
  }]);
  const t = r.Storage.getAll('treino');
  ok(t.length === 1, 'gravou 1 treino');
  ok(t[0] && t[0].date === '2026-12-17', 'na data certa');
  ok(t[0] && Array.isArray(t[0].exercises) && t[0].exercises.length === 1,
    'os exercícios foram pro campo "exercises" (nome do app), não "exercicios"');
  ok(t[0] && t[0].duracaoMin === 40 && t[0].fcMedia === 97, 'duração e FC chegaram');
  ok(t[0] && t[0].notes === 'do Strava', 'as notas foram pro campo "notes"');
  ok(r.Storage.getAll('alimentacao').length === 0, 'NÃO escreveu na lista de comida');
  ok(r.recalculados.includes('2026-12-17'),
    'e o gasto do dia foi recalculado (senão o treino aparece mas não soma caloria)');

  console.log('\n--- e o aviso do sino desfaz na lista certa ---');
  let n = r.Storage.getAll('notificacoes')[0];
  ok(n && n.desfazerKey === 'treino', 'a notificação diz "treino"');
  ok(n && n.desfazer.length === 1 && n.desfazer[0] === t[0].id, 'e carrega o id do que entrou');
  r.Storage.remove(n.desfazerKey, n.desfazer[0]);
  ok(r.Storage.getAll('treino').length === 0, 'desfazer realmente apaga o treino');

  console.log('\n--- CORRIDA vai pra corridas, cardio vai pra cardio ---');
  r = await rodar([
    { uid: 'u1', tipo: 'corrida', date: '2026-12-10', distanceKm: 5.07, timeMin: 38, fcMedia: 135, notas: '' },
    { uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', distanceKm: 14.75, timeMin: 37, notas: '' },
  ]);
  ok(r.Storage.getAll('corridas').length === 1, 'a corrida entrou em corridas');
  ok(r.Storage.getAll('cardio').length === 1, 'a bike entrou em cardio');
  ok(r.Storage.getAll('corridas')[0].distanceKm === 5.07, 'com a distância');
  ok(r.recalculados.includes('2026-12-10') && r.recalculados.includes('2026-12-15'),
    'o gasto foi recalculado nos DOIS dias, não só no último');
  ok(r.Storage.getAll('cardio')[0].modalidade === 'Bicicleta (rua)', 'e com a modalidade');
  ok(r.Storage.getAll('corridas')[0].modalidade === undefined,
    'corrida NÃO ganha campo modalidade (a lista dela não tem esse campo)');

  console.log('\n--- a deduplicação de verdade ---');
  r = await rodar(
    [{ uid: 'u1', tipo: 'treino', date: '2026-12-17', exercicios: [], notas: '' }],
    { treino: [{ id: 'meu', date: '2026-12-17', exercises: [{ name: 'lancei na mão' }] }] }
  );
  ok(r.Storage.getAll('treino').length === 1, 'treino em data que já tem registro é descartado');
  ok(r.Storage.getAll('treino')[0].id === 'meu', 'e o que estava lá continua intacto');
  ok(r.Storage.getAll('notificacoes').length === 0, 'descarte silencioso: não enche o sino');
  ok(r.apagados.length === 1, 'mas o depósito é apagado da caixa (não fica preso)');

  console.log('\n--- cardio: mesma data, modalidade diferente, PRECISA entrar ---');
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-15', modalidade: 'Elíptico', timeMin: 20 }] }
  );
  ok(r.Storage.getAll('cardio').length === 2,
    'pedalar e fazer elíptico no mesmo dia são duas atividades, não uma duplicata');

  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37 }] }
  );
  ok(r.Storage.getAll('cardio').length === 1, 'mas a MESMA modalidade com a MESMA duração é descartada');

  console.log('\n--- ida e volta de bike no mesmo dia: duas atividades, não duplicata ---');
  // Caso real de 15/12/2026: 14,75km em 37min de manhã e 14,93km em 38min à tarde. Data,
  // modalidade, duração e distância são todas quase iguais — só o id do Strava separa.
  r = await rodar([
    { uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, distanceKm: 14.75, stravaId: '21352125799', notas: '' },
    { uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 38, distanceKm: 14.93, stravaId: '21359199218', notas: '' },
  ]);
  ok(r.Storage.getAll('cardio').length === 2, 'as duas pedaladas entram');
  ok(r.Storage.getAll('cardio').every(c => c.stravaId), 'e cada uma guarda seu id do Strava');

  console.log('\n--- a mesma atividade depositada de novo é descartada ---');
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, stravaId: '21352125799', notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, stravaId: '21352125799' }] }
  );
  ok(r.Storage.getAll('cardio').length === 1, 'mesmo id = mesma atividade, descartada');

  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-20', modalidade: 'Bicicleta (rua)', timeMin: 37, stravaId: '999', notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, stravaId: '21352125799' }] }
  );
  ok(r.Storage.getAll('cardio').length === 2, 'id diferente entra, mesmo com modalidade igual');

  console.log('\n--- sem id do Strava, volta a deduplicar por data e modalidade ---');
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37, notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-15', modalidade: 'Bicicleta (rua)', timeMin: 37 }] }
  );
  ok(r.Storage.getAll('cardio').length === 1, 'depósito sem id não duplica o que já existe na data');

  console.log('\n--- aviso de possível repetição contra registro lançado à mão ---');
  // Caso real de 18 e 20/12/2026: ele lançou a corrida à mão (sem id do Strava) e o robô
  // depositou a mesma, com id. Dedup por id não enxerga registro manual, então entra
  // duplicado. Aqui só se trava o AVISO — entrar duplicado segue sendo o comportamento.
  r = await rodar(
    [{ uid: 'u1', tipo: 'corrida', date: '2026-12-18', timeMin: 37, distanceKm: 5, stravaId: '21389610987', notas: '' }],
    { corridas: [{ id: 'c1', date: '2026-12-18', timeMin: 36.38, distanceKm: 5 }] }
  );
  ok(r.Storage.getAll('corridas').length === 2, 'o depósito entra mesmo assim (engolir seria pior)');
  let av = r.Storage.getAll('notificacoes')[0];
  ok(av && /PODE SER REPETIDO/.test(av.texto), 'e o sino avisa que pode ser repetido');
  ok(av && /confira se repetiu/.test(av.titulo), 'o título também muda');
  ok(av && /à mão/.test(av.texto), 'dizendo contra o que comparar');

  // Duração sozinha basta: ele lança 40 min onde o Strava gravou 37,5.
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-22', modalidade: 'Bicicleta (rua)', timeMin: 37.5, stravaId: '21430924614', notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-22', modalidade: 'Bicicleta (rua)', timeMin: 40 }] }
  );
  ok(/PODE SER REPETIDO/.test(r.Storage.getAll('notificacoes')[0].texto),
     'duração 7% diferente ainda conta como parecida');

  console.log('\n--- e o aviso NÃO aparece quando não é repetição ---');
  // Ida e volta DEPOSITADAS no mesmo dia: as duas têm id, então nenhuma acusa a outra.
  r = await rodar([
    { uid: 'u1', tipo: 'cardio', date: '2026-12-23', modalidade: 'Bicicleta (rua)', timeMin: 36.2, distanceKm: 14.82, stravaId: '21442384749', notas: '' },
    { uid: 'u1', tipo: 'cardio', date: '2026-12-23', modalidade: 'Bicicleta (rua)', timeMin: 36.6, distanceKm: 14.63, stravaId: '21447685438', notas: '' },
  ]);
  ok(r.Storage.getAll('cardio').length === 2, 'ida e volta entram');
  ok(r.Storage.getAll('notificacoes').every(n => !/PODE SER REPETIDO/.test(n.texto)),
     'e NENHUMA das duas é acusada de repetir a outra');

  // Modalidade diferente no mesmo dia também não acusa.
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-23', modalidade: 'Bicicleta (rua)', timeMin: 36, distanceKm: 14.8, stravaId: '1', notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-23', modalidade: 'Elíptico', timeMin: 36 }] }
  );
  ok(!/PODE SER REPETIDO/.test(r.Storage.getAll('notificacoes')[0].texto),
     'mesma duração em modalidade diferente não é repetição');

  // Duas atividades sem distância (ergométrica, musculação) não casam só por serem vazias.
  r = await rodar(
    [{ uid: 'u1', tipo: 'cardio', date: '2026-12-23', modalidade: 'Bicicleta ergométrica', timeMin: 9.1, stravaId: '21441286308', notas: '' }],
    { cardio: [{ id: 'c1', date: '2026-12-23', modalidade: 'Bicicleta ergométrica', timeMin: 30 }] }
  );
  ok(!/PODE SER REPETIDO/.test(r.Storage.getAll('notificacoes')[0].texto),
     '9 min e 30 min não são a mesma atividade, mesmo sem distância nas duas');

  console.log('\n--- remoção: só sai o que o agente criou ---');
  // O ponto inteiro deste ramo é o LIMITE. Se ele falhar, uma credencial vazada apaga o
  // diário inteiro, então o que precisa estar travado é a recusa, não a remoção.
  r = await rodar(
    [{ uid: 'u1', tipo: 'remover', lista: 'corridas', ids: ['doAgente', 'daMao'], notas: 'duplicata', criadoEm: 1 }],
    { corridas: [
      { id: 'doAgente', date: '2026-12-18', timeMin: 37, distanceKm: 5, stravaId: '21389610987' },
      { id: 'daMao', date: '2026-12-18', timeMin: 36.38, distanceKm: 5 },
    ] }
  );
  let sobrou = r.Storage.getAll('corridas');
  ok(sobrou.length === 1, 'um dos dois saiu');
  ok(sobrou[0].id === 'daMao', 'o que ficou é o que ele lançou À MÃO');
  let rem = r.Storage.getAll('notificacoes')[0];
  ok(rem && /RECUSADO/.test(rem.texto), 'o aviso diz que um id foi recusado');
  ok(rem && /lançado à mão/.test(rem.texto), 'e diz por quê — não some calado');
  ok(rem && rem.desfazer.length === 0, 'sem desfazer: o Strava redeposita se precisar');
  ok(r.recalculados.includes('2026-12-18'),
     'e o gasto do dia foi recalculado — senão a caloria da duplicata contaria pra sempre');

  // A marca nova ('origem') vale tanto quanto o stravaId, porque treino depositado não
  // carrega id de atividade nenhum.
  r = await rodar(
    [{ uid: 'u1', tipo: 'remover', lista: 'treino', ids: ['t1'], notas: '', criadoEm: 1 }],
    { treino: [{ id: 't1', date: '2026-12-23', duracaoMin: 41, origem: 'strava' }] }
  );
  ok(r.Storage.getAll('treino').length === 0, "origem 'strava' também autoriza a remoção");

  r = await rodar(
    [{ uid: 'u1', tipo: 'remover', lista: 'treino', ids: ['t1'], notas: '', criadoEm: 1 }],
    { treino: [{ id: 't1', date: '2026-12-23', duracaoMin: 41, exercises: [{ name: 'Supino' }] }] }
  );
  ok(r.Storage.getAll('treino').length === 1, 'treino sem marca de origem é intocado');
  ok(/RECUSADO/.test(r.Storage.getAll('notificacoes')[0].texto), 'e a recusa aparece no sino');

  // Lista fora das três conhecidas não apaga nada, mesmo com id válido.
  r = await rodar(
    [{ uid: 'u1', tipo: 'remover', lista: 'alimentacao', ids: ['a1'], notas: '', criadoEm: 1 }],
    { alimentacao: [{ id: 'a1', date: '2026-12-18', kcal: 500, origem: 'strava' }] }
  );
  ok(r.Storage.getAll('alimentacao').length === 1, 'comida não sai por este caminho');
  ok(r.Storage.getAll('notificacoes').length === 0, 'e nem gera aviso');

  console.log('\n--- o que o depósito cria agora vem marcado ---');
  r = await rodar([
    { uid: 'u1', tipo: 'cardio', date: '2026-12-23', modalidade: 'Bicicleta (rua)', timeMin: 36, distanceKm: 14.8, stravaId: '1', notas: '' },
    { uid: 'u1', tipo: 'treino', date: '2026-12-23', exercicios: [], duracaoMin: 41, notas: '' },
  ]);
  ok(r.Storage.getAll('cardio')[0].origem === 'strava', 'cardio depositado sai com origem');
  ok(r.Storage.getAll('treino')[0].origem === 'strava', 'treino depositado também');

  console.log('\n--- refeição continua funcionando como antes ---');
  r = await rodar([{
    uid: 'u1', date: '2026-12-17', mealType: 'Almoço',
    itens: [{ foodName: 'Arroz', kcal: 128 }, { foodName: 'Frango', kcal: 163 }],
  }]);
  ok(r.Storage.getAll('alimentacao').length === 2, 'os dois itens entraram');
  ok(r.Storage.getAll('treino').length === 0, 'e nada vazou pra treino');
  n = r.Storage.getAll('notificacoes')[0];
  ok(n && n.desfazerKey === undefined, 'aviso de refeição não tem desfazerKey (cai no padrão)');
  ok(r.recalculados.length === 0,
    'refeição NÃO mexe no gasto do dia — comida é entrada, não saída');

  console.log('\n--- um depósito ruim não derruba os outros ---');
  r = await rodar([
    { uid: 'u1', tipo: 'treino', date: '2026-12-17', exercicios: [{ name: 'Terra' }], notas: '' },
    { uid: 'u1', tipo: 'treino', notas: '' },
    { uid: 'u1', tipo: 'cardio', date: '2026-12-16', modalidade: 'Remo', timeMin: 20, notas: '' },
  ]);
  ok(r.Storage.getAll('treino').length === 1 && r.Storage.getAll('cardio').length === 1,
    'depósito sem data é ignorado e os válidos entram assim mesmo');

  console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
  process.exit(falhas === 0 ? 0 : 1);
})();
