#!/usr/bin/env node
// Pede ao app pra TIRAR do diário registros que o próprio agente criou. Irmã da
// depositar-atividade.js, pelo mesmo caminho (coleção 'caixaEntrada') e com quem aplica
// sendo o app no navegador do dono — ver o ramo 'remover' em 'aplicarCaixaEntrada'
// (js/cloud.js).
//
// POR QUE EXISTE: a deduplicação de atividade do Strava é pelo id da atividade, e registro
// lançado à mão não tem id — então o robô semanal duplica contra o que o Victor já lançou.
// O aviso no sino diz qual é qual, mas limpar na mão toda semana anula o ganho de
// automatizar o lançamento.
//
// O LIMITE, e é ele que torna isto aceitável: o app só apaga registro marcado como vindo do
// agente ('origem: strava' ou com 'stravaId'). Registro digitado pelo Victor é recusado e o
// id recusado aparece no aviso — não some calado. Repare no que o limite garante: tudo que
// esta ferramenta consegue apagar, o agente sabe recriar a partir do Strava, que é leitura e
// não muda. Nenhum dado único morre por aqui, e é por isso que não há desfazer.
//
// O QUE ELA CONTINUA NÃO CONSEGUINDO FAZER:
//   - apagar o que o dono lançou à mão;
//   - escrever em 'users/{uid}';
//   - editar ou apagar um depósito já feito.
//
// USO:
//   node ferramentas/remover-duplicata.js --lista corridas --ids mxyfn8q41cuxq,mxyfn92v7exq0 \
//        --notas 'duplicata do robô contra a corrida lançada à mão'
//   --dry-run   monta e mostra sem enviar
//
// Os ids saem da ferramentas/ler-diario.js. VARIÁVEIS DE AMBIENTE: as mesmas das irmãs.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const CONFIG = vm.runInNewContext(
  fs.readFileSync(path.join(RAIZ, 'js/firebase-config.js'), 'utf8') + '; FIREBASE_CONFIG', {}
);

const LISTAS = ['treino', 'corridas', 'cardio'];
const MAX_IDS = 20;
const MAX_NOTAS = 500;

function args() {
  const a = process.argv.slice(2);
  const o = { dryRun: a.includes('--dry-run') };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--uid') o.uid = a[++i];
    else if (a[i] === '--lista') o.lista = a[++i];
    else if (a[i] === '--ids') o.ids = a[++i];
    else if (a[i] === '--notas') o.notas = a[++i];
  }
  return o;
}

function paraFirestore(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(paraFirestore) } };
  return { nullValue: null };
}

async function entrar(email, senha) {
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${CONFIG.apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: senha, returnSecureToken: true }) }
  );
  const d = await r.json();
  if (!r.ok) throw new Error(`Login do agente falhou: ${(d.error && d.error.message) || r.status}`);
  return d.idToken;
}

async function depositar(idToken, doc) {
  const url = `https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/caixaEntrada`;
  const fields = {};
  Object.keys(doc).forEach(k => { fields[k] = paraFirestore(doc[k]); });
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields }),
  });
  const d = await r.json();
  if (!r.ok) {
    // 403 aqui quase sempre é a regra 'depositoRemocao' ainda não publicada no Console.
    throw new Error(`Depósito recusado: ${(d.error && d.error.message) || r.status}`);
  }
  return d.name.split('/').pop();
}

(async () => {
  const o = args();
  if (!o.uid) o.uid = process.env.DIARIO_VICTOR_UID;
  if (!o.uid) {
    console.error('Faltou --uid, e não há DIARIO_VICTOR_UID no ambiente.');
    process.exit(2);
  }
  if (!LISTAS.includes(o.lista)) {
    console.error(`--lista precisa ser uma de: ${LISTAS.join(', ')}`);
    process.exit(2);
  }
  const ids = String(o.ids || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!ids.length) { console.error('Faltou --ids (separados por vírgula).'); process.exit(2); }
  if (ids.length > MAX_IDS) {
    console.error(`No máximo ${MAX_IDS} ids por depósito (a regra do Firestore recusa mais).`);
    process.exit(2);
  }

  const doc = {
    uid: o.uid,
    tipo: 'remover',
    lista: o.lista,
    ids,
    notas: String(o.notas || '').slice(0, MAX_NOTAS),
    criadoEm: Date.now(),
    origem: 'agente-strava',
  };

  console.log(`Remover de ${o.lista}: ${ids.length} ${ids.length === 1 ? 'id' : 'ids'}`);
  ids.forEach(x => console.log('  ' + x));
  if (doc.notas) console.log('  notas: ' + doc.notas);
  console.log('\nO app só apaga o que tiver marca de origem do agente. Id lançado à mão');
  console.log('é recusado e aparece no aviso do sino.');

  if (o.dryRun) { console.log('\n--dry-run: nada foi enviado.'); return; }

  const email = process.env.DIARIO_AGENTE_EMAIL;
  const senha = process.env.DIARIO_AGENTE_SENHA;
  if (!email || !senha) {
    console.error('\nFaltou DIARIO_AGENTE_EMAIL / DIARIO_AGENTE_SENHA no ambiente.');
    process.exit(2);
  }
  const token = await entrar(email, senha);
  const id = await depositar(token, doc);
  console.log(`\n✅ Pedido depositado (${id}). Aplica quando o app abrir.`);
})().catch(e => { console.error('\n' + e.message); process.exit(1); });
