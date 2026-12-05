// Limpeza de versions do Firebase Hosting.
//
// POR QUE EXISTE: em 05/12/2026 o deploy travou com 429 RESOURCE_EXHAUSTED — 147 deploys
// acumulados estouraram a cota de storage do Hosting. A ferramenta apaga versions antigas
// pela API, e o risco dela é óbvio: apagar a version errada derruba o site do Victor.
//
// Este teste cobre só a LÓGICA DE ESCOLHA, que é pura. A parte de rede não é testável aqui
// (e o host da API nem é alcançável desta sessão), mas é também a parte burra: o perigo mora
// em qual version entra na lista de apagar, e isso está todo aqui.
//
// As três proteções que não podem cair:
//   1. a version NO AR nunca entra na lista, nem se for antiga (rollback deixa no ar uma
//      version que não é a mais nova — por isso ela vem da release, não da data);
//   2. sem saber qual é a ativa, aborta e não apaga NADA;
//   3. só FINALIZED são candidatas.
const path = require('path');
const { escolherParaApagar } = require(path.join(__dirname, '..', 'ferramentas', 'limpar-versoes-hosting.js'));

let falhas = 0;
function ok(cond, nome) {
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
  if (!cond) falhas++;
}

const v = (n, dia, status = 'FINALIZED') => ({
  name: `sites/x/versions/${n}`, createTime: `2026-12-${String(dia).padStart(2, '0')}T10:00:00Z`, status,
});
const ids = lista => lista.map(x => x.name.split('/').pop()).sort().join(',');

console.log('\n--- mantém as N mais recentes e apaga o resto ---');
{
  const versions = [v('a', 1), v('b', 2), v('c', 3), v('d', 4), v('e', 5)];
  const r = escolherParaApagar(versions, 'sites/x/versions/e', 2);
  ok(r.motivoAborto === null, 'não abortou');
  ok(ids(r.manter) === 'd,e', `mantém as 2 mais recentes (manteve ${ids(r.manter)})`);
  ok(ids(r.apagar) === 'a,b,c', `apaga as 3 antigas (apagou ${ids(r.apagar)})`);
}

console.log('\n--- a version NO AR nunca é apagada, mesmo sendo antiga ---');
{
  // Cenário de rollback: o site está servindo a version mais VELHA.
  const versions = [v('antiga', 1), v('b', 2), v('c', 3), v('d', 4), v('nova', 5)];
  const r = escolherParaApagar(versions, 'sites/x/versions/antiga', 2);
  ok(!r.apagar.some(x => x.name.endsWith('/antiga')), 'a ativa ficou FORA da lista de apagar');
  ok(r.manter.some(x => x.name.endsWith('/antiga')), 'e entrou na lista de manter');
  ok(ids(r.manter) === 'antiga,d,nova', `manteve a ativa MAIS as 2 recentes (${ids(r.manter)})`);
  ok(ids(r.apagar) === 'b,c', `apagou só o miolo (${ids(r.apagar)})`);
}

console.log('\n--- sem saber qual é a ativa, ABORTA e não apaga nada ---');
{
  [null, undefined, ''].forEach(ativa => {
    const r = escolherParaApagar([v('a', 1), v('b', 2), v('c', 3)], ativa, 1);
    ok(r.apagar.length === 0, `com ativa=${JSON.stringify(ativa)}: lista de apagar vazia`);
    ok(!!r.motivoAborto, '  e devolve motivo de aborto');
  });
}

console.log('\n--- só FINALIZED são candidatas ---');
{
  const versions = [v('a', 1), v('criada', 2, 'CREATED'), v('morta', 3, 'DELETED'), v('b', 4), v('ativa', 5)];
  const r = escolherParaApagar(versions, 'sites/x/versions/ativa', 1);
  ok(!r.apagar.some(x => /criada|morta/.test(x.name)), 'CREATED e DELETED ficam de fora');
  // manter=1 e a ativa é a mais recente, então a proteção cobre só ela: as duas FINALIZED
  // antigas vão. As não-FINALIZED não entram nem como candidatas nem como "mantidas".
  ok(ids(r.apagar) === 'a,b', `as duas FINALIZED antigas vão (${ids(r.apagar)})`);
  ok(ids(r.manter) === 'ativa', `e só a ativa é mantida (${ids(r.manter)})`);
}

console.log('\n--- casos degenerados ---');
{
  const r1 = escolherParaApagar([], 'sites/x/versions/a', 10);
  ok(r1.apagar.length === 0 && r1.motivoAborto === null, 'lista vazia: nada a apagar, sem aborto');

  const r2 = escolherParaApagar([v('a', 1), v('b', 2)], 'sites/x/versions/b', 10);
  ok(r2.apagar.length === 0, 'menos versions que o limite: não apaga nada');

  const r3 = escolherParaApagar([v('a', 1), v('b', 2), v('c', 3)], 'sites/x/versions/c', 0);
  ok(!r3.apagar.some(x => x.name.endsWith('/c')), 'com manter=0 a ativa AINDA é protegida');
  ok(ids(r3.apagar) === 'a,b', 'e o resto vai');

  const r4 = escolherParaApagar([null, undefined, { status: 'FINALIZED' }, v('a', 1)], 'sites/x/versions/z', 0);
  ok(r4.apagar.length === 1, 'entradas sem name/nulas são ignoradas sem quebrar');
}

console.log('\n--- o script não imprime segredo ---');
{
  const fs = require('fs');
  const src = fs.readFileSync(path.join(__dirname, '..', 'ferramentas', 'limpar-versoes-hosting.js'), 'utf8');
  const logs = [...src.matchAll(/console\.(log|error)\(([^\n]*)/g)].map(m => m[2]);
  ok(!logs.some(l => /private_key|access_token|\btoken\b|FIREBASE_SERVICE_ACCOUNT|\bsa\b/.test(l)),
    'nenhum console.log/error toca em token, chave ou service account');
}

console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
process.exit(falhas === 0 ? 0 : 1);
