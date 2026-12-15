// Trava a tradução do Strava para os exercícios do plano (js/strava-treino.js).
//
// Os quatro casos são sessões REAIS, com gabarito: o que o Victor lançou no app naquele dia.
// Dois deles falharam no teste cego de 12/12/2026 e estão aqui justamente por isso — é onde
// a tradução tem limite, e o teste trava que ela AVISA em vez de chutar.
const S = require('../js/strava-treino.js');

let falhas = 0;
function ok(cond, nome) {
  if (!cond) falhas++;
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
}
const g = (n, p, r) => ({ exercise_name: n, weight: { value: p + '.0 kg' }, reps: { value: String(r) } });

console.log('\n--- 22/11: peito, o caso que o teste cego acertou 6 de 6 ---');
const peito = [
  g('Unknown', 40, 15), g('Bench Press', 40, 15), g('Bench Press', 50, 10),
  g('Dumbbell Fly', 18, 10), g('Dumbbell Fly', 18, 15), g('Unknown', 18, 15),
  g('Unknown', 8, 10), g('Unknown', 8, 15), g('Unknown', 8, 20),
  g('Unknown', 15, 15), g('Unknown', 20, 15), g('Unknown', 20, 17),
  g('Pull Up', 10, 15), g('Pull Up', 10, 15), g('Pull Up', 10, 15), g('Unknown', 10, 10),
  g('Sit Up', 10, 10), g('Sit Up', 10, 10),
];
const planoPeito = ['Banco Supino Inclinado', 'Crucifixo Inclinado com Halteres', 'Pullover com Halteres',
  'Tríceps Testa Barra Reta', 'Abdominal Supra com Carga', 'Abdominal Remador'];
const rPeito = S.montar(peito, planoPeito);
ok(S.identificarPlano(peito) === 'Peito', 'identifica o dia pelo supino');
ok(rPeito.exercicios.length === 6, `6 exercícios (veio ${rPeito.exercicios.length})`);
ok(rPeito.exercicios[0].name === 'Banco Supino Inclinado', 'o supino não vira dois exercícios por subir de 40 pra 50kg');
ok(rPeito.exercicios[0].sets === '3', 'e fica com as 3 séries juntas');
ok(rPeito.exercicios[4].name === 'Abdominal Supra com Carga', '"Pull Up" é abdominal com carga, não barra fixa');
ok(rPeito.exercicios[5].name === 'Abdominal Remador', 'e "Sit Up" se separa dele apesar do mesmo peso de 10kg');

console.log('\n--- a regra do leg press só vale no dia de perna ---');
ok(!rPeito.exercicios.some(e => /Leg Press|Panturrilha/.test(e.name)),
  'nenhum leg press aparece no treino de peito');
const legBloco = { peso: 100, series: [{ reps: 15 }, { reps: 10 }, { reps: 15 }, { reps: 10 }], nomes: [] };
ok(S.separarLegPanturrilha(legBloco, 'Inferiores').length === 2, 'no dia de perna, separa leg de panturrilha');
ok(S.separarLegPanturrilha(legBloco, 'Peito').length === 1, 'fora dele, não separa');
const sep = S.separarLegPanturrilha(legBloco, 'Inferiores');
ok(sep[0].sugestao === 'Leg Press 45' && sep[0].series.length === 2, '15 reps = leg press');
ok(sep[1].sugestao === 'Panturrilha no Leg Press' && sep[1].series.length === 2, '10 reps = panturrilha');

console.log('\n--- série com as 3 somadas (ele registra assim pra ser rápido) ---');
const somada = S.expandirSerieSomada({ reps: 60 }, 20);
ok(somada.length === 3, '55kg x 60 reps vira 3 séries de 20');
ok(somada[0].reps === 20 && somada[0].somada === true, 'e fica marcada como somada');
ok(S.expandirSerieSomada({ reps: 20 }, 20).length === 1, 'série normal não é dividida');
ok(S.expandirSerieSomada({ reps: 15 }, 15).length === 1, 'nem quando reps == típico');

console.log('\n--- 01/12: costas, onde dois exercícios dividem o mesmo peso ---');
const costas = [
  g('Unknown', 50, 10), g('Unknown', 40, 8),
  g('Unknown', 10, 10), g('Unknown', 10, 10), g('Unknown', 10, 10), g('Barbell Deadlift', 10, 15),
  g('Unknown', 16, 10), g('Bench Press', 16, 15), g('Bench Press', 16, 12), g('Bench Press', 16, 10),
  g('Curl', 18, 15), g('Curl', 18, 10), g('Curl', 18, 10),
];
const planoCostas = ['Barra Fixa Gráviton (Pegada Neutra)', 'Crucifixo Inverso com Halteres',
  'Remada Curvada com Halteres (Pegada Neutra)', 'Desenvolvimento Arnold Sentado', 'Rosca Direta Barra W'];
const rCostas = S.montar(costas, planoCostas);
ok(rCostas.exercicios.length < planoCostas.length,
  `o relógio gravou menos blocos (${rCostas.exercicios.length}) que os ${planoCostas.length} do plano`);
ok(rCostas.avisos.some(a => /mesma carga/.test(a)),
  'AVISA que dois exercícios provavelmente dividiram a carga, em vez de chutar');

console.log('\n--- nada aqui usa horário de série ---');
const src = require('fs').readFileSync(require('path').join(__dirname, '../js/strava-treino.js'), 'utf8');
ok(!/start_date|timestamp|\.time\b|duration/.test(src.replace(/\/\/.*$/gm, '')),
  'o código não lê horário nem duração de série (o Victor marca fora de hora)');
ok(/conferir/.test(src), 'todo exercício importado sai marcado pra conferência');

console.log('\n--- alongamento não vira exercício ---');
const comAlongamento = [{ exercise_name: 'Unknown', reps: { value: '1' } }].concat(peito);
ok(S.montar(comAlongamento, planoPeito).exercicios.length === 6, 'bloco sem peso e com uma série é descartado');

console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
process.exit(falhas === 0 ? 0 : 1);
