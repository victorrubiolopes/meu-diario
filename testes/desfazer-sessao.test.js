// Desfazer a exclusão de uma SESSÃO de treino inteira.
//
// POR QUE EXISTE: em 03/12/2026 o Victor apagou a sessão de treino errada. Os três botões de
// excluir avisavam "esta ação não pode ser desfeita" e cumpriam à risca — o registro sumia, a
// lápide entrava, e não havia de onde voltar. As cópias de segurança não cobrem esse caso
// porque só nascem quando a nuvem sobrescreve o diário ou quando se importa um backup;
// apagar um treino não cria nenhuma. Ele perdeu o treino e relançou na mão.
//
// O que este teste trava:
//   - restaurarRegistro devolve o registro COM O ID ORIGINAL (não um id novo);
//   - e revoga a lápide, pra exclusão não voltar na próxima sincronização;
//   - chamar duas vezes não duplica;
//   - os TRÊS pontos de exclusão em treino.js guardam o registro antes de apagar;
//   - nenhum confirm promete mais "não pode ser desfeita", porque agora pode.
//
// O id importa mais do que parece. Um desfazer que gera id novo parece funcionar na tela, mas
// se outro aparelho ainda não sincronizou a exclusão, o registro original volta pela nuvem e
// vira DUPLICATA do que o desfazer criou. Mantendo o id, os dois lados são a mesma coisa.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const raiz = path.join(__dirname, '..');
let falhas = 0;
function ok(cond, nome) {
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
  if (!cond) falhas++;
}

function criarStorage() {
  const mem = {};
  const localStorage = {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; },
  };
  const ctx = { console, localStorage, window: {}, crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'js/storage.js'), 'utf8'), ctx);
  return vm.runInContext('Storage', ctx);
}

// Mesma regra de cloud.js: id com lápide é descartado, venha de onde vier.
const sobrevive = (S, key, id) => {
  const mortos = new Set(S.apagados().map(t => t.id));
  return S.getAll(key).some(r => r.id === id && !mortos.has(r.id));
};

console.log('\n--- desfazer devolve o treino com o MESMO id ---');
{
  const S = criarStorage();
  const salvo = S.add('treino', { date: '2026-12-03', name: 'Perna', exercises: [{ name: 'Leg Press 45' }] });
  const idOriginal = salvo.id;

  const guardado = S.getAll('treino').find(t => t.id === idOriginal);
  S.remove('treino', idOriginal);
  ok(S.getAll('treino').length === 0, 'o treino saiu');
  ok(S.apagados().some(t => t.id === idOriginal), 'e deixou lápide');

  ok(S.restaurarRegistro('treino', guardado) === true, 'restaurarRegistro devolveu true');
  const volta = S.getAll('treino');
  ok(volta.length === 1, 'voltou exatamente um registro');
  ok(volta[0].id === idOriginal, 'com o ID ORIGINAL, não um id novo');
  ok(volta[0].name === 'Perna', 'e com o conteúdo intacto');
  ok(Array.isArray(volta[0].exercises) && volta[0].exercises.length === 1, 'inclusive os exercícios');
  ok(!S.apagados().some(t => t.id === idOriginal), 'a lápide foi revogada');
  ok(sobrevive(S, 'treino', idOriginal), 'e o treino SOBREVIVE a uma sincronização');
}

console.log('\n--- desfazer duas vezes não duplica ---');
{
  const S = criarStorage();
  const salvo = S.add('treino', { date: '2026-12-03', name: 'Perna' });
  const guardado = { ...salvo };
  S.remove('treino', salvo.id);
  S.restaurarRegistro('treino', guardado);
  const segunda = S.restaurarRegistro('treino', guardado);
  ok(segunda === false, 'a segunda chamada devolve false');
  ok(S.getAll('treino').length === 1, 'e o diário continua com UM registro');
}

console.log('\n--- entrada inválida não quebra nem inventa registro ---');
{
  const S = criarStorage();
  [null, undefined, {}, { date: '2026-12-03' }].forEach(v => {
    ok(S.restaurarRegistro('treino', v) === false, 'recusa ' + JSON.stringify(v));
  });
  ok(S.getAll('treino').length === 0, 'e nada foi criado');
}

console.log('\n--- TODA exclusão na aba Treino guarda antes de apagar ---');
{
  const src = fs.readFileSync(path.join(raiz, 'js/views/treino.js'), 'utf8');

  // Não basta cobrir os três botões de musculação: cardio e corrida apagavam SEM NEM
  // PERGUNTAR, um toque no ✕ e sumia. A regra vale pra todo Storage.remove desta tela.
  // (O remove de exercício solto não entra: ele mexe em 'rows', não no Storage.)
  const CHAVES = ['treino', 'cardio', 'corridas', 'tipo'];
  const removes = [...src.matchAll(/Storage\.remove\(/g)].map(m => m.index);
  ok(removes.length === 5, `achou as 5 exclusões da tela (achou ${removes.length})`);
  removes.forEach((pos, i) => {
    // Olha pra trás até o início do handler: guardarParaDesfazer tem que estar ali.
    const antes = src.slice(Math.max(0, pos - 600), pos);
    const inicio = antes.lastIndexOf("addEventListener('click'");
    const trecho = inicio > -1 ? antes.slice(inicio) : antes;
    ok(/guardarParaDesfazer\(/.test(trecho), `exclusão ${i + 1}: guarda o registro antes do remove`);
  });

  // A frase só pode ter sumido dos CONFIRMS — o comentário que explica a história pode
  // (e deve) continuar citando ela.
  const confirms = [...src.matchAll(/confirm\(\s*'([^']*)'/g)].map(m => m[1]);
  ok(confirms.length === 3, `achou os 3 confirms (achou ${confirms.length})`);
  ok(!confirms.some(c => /não pode ser desfeita/.test(c)),
    'nenhum confirm promete mais "não pode ser desfeita" — agora pode');
  ok(/desfazerExclusaoHtml\(\)/.test(src), 'a faixa de desfazer entra no render');
  ok(/Storage\.restaurarRegistro\(/.test(src), 'o botão chama restaurarRegistro');

  // O desfazer é de uso imediato: tem que viver em memória, não no localStorage. Um desfazer
  // que sobrevive a um F5 vira promessa de recuperação que ele não cumpre.
  const bloco = src.slice(src.indexOf('let sessaoApagada'), src.indexOf('function desfazerExclusaoHtml'));
  ok(!/localStorage/.test(bloco), 'sessaoApagada NÃO vai pro localStorage');
}

console.log('\n--- restaurarRegistro está exportada ---');
{
  const src = fs.readFileSync(path.join(raiz, 'js/storage.js'), 'utf8');
  ok(/restaurarRegistro,/.test(src), 'consta no return do Storage');
}

console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
process.exit(falhas === 0 ? 0 : 1);
