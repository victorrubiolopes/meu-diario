// Recuperar um registro apagado tem que DURAR.
//
// O BUG QUE ESTE TESTE TRAVA, descoberto em 03/12/2026 quando o Victor apagou a sessão de
// treino errada e foi recuperá-la:
//
// Apagar um registro grava uma LÁPIDE (id + data, sem o conteúdo) que vale 90 dias e serve
// pra propagar a exclusão entre aparelhos. 'mesclarListas' em cloud.js descarta qualquer id
// com lápide, venha do local ou da nuvem — é assim que apagar no celular apaga no
// computador também, e isso está certo.
//
// O que estava errado: nem 'restaurarCopiaSeguranca' nem 'importAll' limpavam a lápide. O
// registro voltava pro diário local, aparecia na tela, e a PRÓXIMA SINCRONIZAÇÃO apagava de
// novo — em silêncio. A pessoa restaurava, via o treino de volta, fechava o app aliviada, e
// perdia outra vez sem entender por quê, agora com uma cópia de segurança a menos (porque
// restaurar gasta uma das três).
//
// Ou seja: a recuperação PARECIA funcionar e não funcionava. É o pior tipo de falha numa
// rede de segurança, porque só se manifesta depois que a pessoa já parou de prestar atenção.
//
// A regra agora: quem devolve um registro ao diário revoga a lápide dele. Apagar é uma
// intenção do usuário; restaurar é a intenção contrária, e tem que cancelar a primeira.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const raiz = path.join(__dirname, '..');
let falhas = 0;
function ok(cond, nome) {
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
  if (!cond) falhas++;
}

// localStorage de mentira, só o suficiente pro Storage rodar fora do navegador.
function criarContexto() {
  const mem = {};
  const localStorage = {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, v) => { mem[k] = String(v); },
    removeItem: k => { delete mem[k]; },
  };
  const ctx = { console, localStorage, window: {}, crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'js/storage.js'), 'utf8'), ctx);
  return { ctx, S: vm.runInContext('Storage', ctx), mem };
}

// Cópia do merge de cloud.js: descarta todo id com lápide. O teste reproduz essa regra em
// vez de importar cloud.js (que precisa do SDK do Firebase) — se ela mudar lá, o comentário
// em storage.js aponta pra cá.
function mesclarComLapides(locais, apagadosIds) {
  return locais.filter(r => r && r.id && !apagadosIds.has(r.id));
}

console.log('\n--- restaurar uma cópia revoga a lápide do que voltou ---');
{
  const { S } = criarContexto();
  const treino = { id: 'treino-abc', date: '2026-12-03', name: 'Peito e tríceps' };
  S.saveAll('treino', [treino]);

  // Faz a cópia de segurança COM o treino dentro, depois apaga.
  const copia = S.salvarCopiaSeguranca('teste');
  ok(!!copia, 'a cópia de segurança foi criada');
  S.remove('treino', 'treino-abc');
  ok(S.getAll('treino').length === 0, 'o treino saiu do diário');
  ok(S.apagados().some(t => t.id === 'treino-abc'), 'e ganhou uma lápide');

  S.restaurarCopiaSeguranca(copia.id);
  ok(S.getAll('treino').some(t => t.id === 'treino-abc'), 'restaurar trouxe o treino de volta');

  // O CERNE: a lápide tem que ter sumido, senão o sync apaga outra vez.
  ok(!S.apagados().some(t => t.id === 'treino-abc'), 'e a lápide foi revogada');

  const idsApagados = new Set(S.apagados().map(t => t.id));
  const depoisDoSync = mesclarComLapides(S.getAll('treino'), idsApagados);
  ok(depoisDoSync.some(t => t.id === 'treino-abc'), 'o treino SOBREVIVE a uma sincronização');
}

console.log('\n--- importar um backup revoga as lápides do que ele traz ---');
{
  const { S } = criarContexto();
  S.saveAll('treino', [{ id: 't1', date: '2026-12-01', name: 'Costas' }]);
  const backup = S.exportAll();
  S.remove('treino', 't1');
  ok(S.apagados().some(t => t.id === 't1'), 'apagou e criou lápide');

  S.importAll(backup);
  ok(S.getAll('treino').some(t => t.id === 't1'), 'importar trouxe de volta');
  ok(!S.apagados().some(t => t.id === 't1'), 'e revogou a lápide');

  const idsApagados = new Set(S.apagados().map(t => t.id));
  ok(mesclarComLapides(S.getAll('treino'), idsApagados).length === 1, 'sobrevive à sincronização');
}

console.log('\n--- revogar é CIRÚRGICO: não ressuscita o que foi apagado de propósito ---');
{
  // Restaurar não pode virar "desfaz todas as exclusões que você já fez". Só caem as
  // lápides dos ids que de fato voltaram nesta operação.
  const { S } = criarContexto();
  const a = { id: 'quero-de-volta', date: '2026-12-03', name: 'Perna' };
  S.saveAll('treino', [a]);
  const copia = S.salvarCopiaSeguranca('teste');

  S.remove('treino', 'quero-de-volta');
  // Outro registro, criado DEPOIS da cópia e apagado de propósito: não está na cópia, então
  // não volta, e a lápide dele tem que continuar de pé.
  S.saveAll('treino', [{ id: 'apaguei-de-proposito', date: '2026-12-03', name: 'Duplicado' }]);
  S.remove('treino', 'apaguei-de-proposito');

  S.restaurarCopiaSeguranca(copia.id);
  ok(S.getAll('treino').some(t => t.id === 'quero-de-volta'), 'o que estava na cópia voltou');
  ok(!S.apagados().some(t => t.id === 'quero-de-volta'), 'e perdeu a lápide');
  ok(!S.getAll('treino').some(t => t.id === 'apaguei-de-proposito'), 'o outro NÃO voltou');
  ok(S.apagados().some(t => t.id === 'apaguei-de-proposito'), 'e MANTÉM a lápide dele');
}

console.log('\n--- esquecerApagados aguenta entrada boba ---');
{
  const { S } = criarContexto();
  S.saveAll('treino', [{ id: 'x', date: '2026-12-03' }]);
  S.remove('treino', 'x');
  const antes = S.apagados().length;
  [undefined, null, [], [null], ['nao-existe']].forEach(v => S.esquecerApagados(v));
  ok(S.apagados().length === antes, 'nada muda com lista vazia, nula ou de id inexistente');
}

console.log('\n--- as duas funções de recuperação chamam a revogação ---');
{
  const src = fs.readFileSync(path.join(raiz, 'js/storage.js'), 'utf8');
  const corpo = nome => {
    const i = src.indexOf('function ' + nome + '(');
    return i < 0 ? '' : src.slice(i, src.indexOf('\n  }', i));
  };
  ok(/esquecerApagados\(/.test(corpo('restaurarCopiaSeguranca')), 'restaurarCopiaSeguranca revoga lápides');
  ok(/esquecerApagados\(/.test(corpo('importAll')), 'importAll revoga lápides');
  ok(/esquecerApagados/.test(src.slice(src.indexOf('return {', src.lastIndexOf('function')))) || /esquecerApagados,/.test(src),
    'esquecerApagados está exportada');
}

console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
process.exit(falhas === 0 ? 0 : 1);
