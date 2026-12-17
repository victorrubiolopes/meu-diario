#!/usr/bin/env node
// Deposita uma atividade do Strava na caixa de entrada do app (coleção 'caixaEntrada').
// Cobre os três tipos que o diário guarda em listas separadas: musculação ('treino'),
// corrida ('corridas') e cardio ('cardio', que é onde a bike entra).
// Irmã da depositar-refeicao.js, mesma régua de segurança, e o mesmo desenho: quem aplica no
// diário é o app no navegador do dono — ver 'aplicarCaixaEntrada' em js/cloud.js.
//
// POR QUE ELA NÃO PRECISA SABER O QUE JÁ ESTÁ LANÇADO: a conta do agente não lê o diário,
// e é isso que torna a caixa de entrada aceitável. Então esta ferramenta deposita o treino
// como CANDIDATO, e quem descarta duplicata é o app, comparando por data. Depositar um
// treino que já existe não cria nada: é um no-op do outro lado.
//
// O QUE ELA NÃO CONSEGUE FAZER, por desenho das regras do Firestore:
//   - ler qualquer coisa do diário;
//   - editar ou apagar um depósito;
//   - escrever em 'users/{uid}'.
// Credencial vazada insere treino ou refeição indevida — visível no sino e desfazível — e
// nada além.
//
// USO:
//   musculação:
//     node ferramentas/depositar-atividade.js --tipo treino --data 2026-12-12 --duracao 56 \
//          --fc-media 97 --json '<saída de StravaTreino.montar, campo exercicios>'
//   corrida:
//     node ferramentas/depositar-atividade.js --tipo corrida --data 2026-12-10 \
//          --duracao 38 --km 5.07 --fc-media 135 --fc-max 161
//   cardio (bike, elíptico, remo...):
//     node ferramentas/depositar-atividade.js --tipo cardio --modalidade 'Bicicleta (rua)' \
//          --data 2026-12-13 --duracao 88 --km 33.55
//
//   --notas "..."   texto curto que vai nas observações (teto de 500 na regra)
//   --dry-run       monta e mostra sem enviar
//
// VARIÁVEIS DE AMBIENTE: as mesmas da depositar-refeicao.js.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const CONFIG = vm.runInNewContext(
  fs.readFileSync(path.join(RAIZ, 'js/firebase-config.js'), 'utf8') + '; FIREBASE_CONFIG', {}
);

// Só os campos que o registro de treino do app usa. Chave extra faz o Firestore recusar o
// depósito inteiro, então a limpeza é obrigatória e não cosmética.
const CAMPOS_EX = ['name', 'sets', 'reps', 'weight', 'weights', 'repsFeitas', 'done', 'obs'];
const MAX_EX = 30;
const MAX_NOTAS = 500;
const TIPOS = ['treino', 'corrida', 'cardio'];
// As sete do seletor de Cardio em js/views/treino.js. Modalidade fora desta lista é recusada
// pela regra do Firestore, e criaria um registro que a tela não sabe mostrar de volta.
const MODALIDADES = ['Bicicleta ergométrica', 'Bicicleta (rua)', 'Elíptico',
  'Esteira (caminhada)', 'Escada / simulador', 'Remo', 'Outro'];

function args() {
  const a = process.argv.slice(2);
  const o = { dryRun: a.includes('--dry-run') };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--uid') o.uid = a[++i];
    else if (a[i] === '--data') o.data = a[++i];
    else if (a[i] === '--json') o.json = a[++i];
    else if (a[i] === '--notas') o.notas = a[++i];
    else if (a[i] === '--duracao') o.duracao = Number(a[++i]);
    else if (a[i] === '--fc-media') o.fcMedia = Number(a[++i]);
    else if (a[i] === '--fc-max') o.fcMax = Number(a[++i]);
    else if (a[i] === '--tipo') o.tipo = a[++i];
    else if (a[i] === '--modalidade') o.modalidade = a[++i];
    else if (a[i] === '--km') o.km = Number(a[++i]);
    else if (a[i] === '--strava-id') o.stravaId = a[++i];
  }
  return o;
}

function paraFirestore(v) {
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') return { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(paraFirestore) } };
  if (v && typeof v === 'object') {
    const fields = {};
    Object.keys(v).forEach(k => { fields[k] = paraFirestore(v[k]); });
    return { mapValue: { fields } };
  }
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
    // 403 aqui quase sempre é a regra ainda não publicada no Console, ou o UID do agente
    // ainda no valor de exemplo dentro do firestore.rules.
    throw new Error(`Depósito recusado: ${(d.error && d.error.message) || r.status}`);
  }
  return d.name.split('/').pop();
}

(async () => {
  const o = args();
  if (!o.uid) o.uid = process.env.DIARIO_VICTOR_UID;
  const tipo = o.tipo || 'treino';
  if (!TIPOS.includes(tipo)) {
    console.error(`--tipo precisa ser um de: ${TIPOS.join(', ')}`);
    process.exit(2);
  }
  if (!o.uid) {
    console.error('Faltou --uid, e não há DIARIO_VICTOR_UID no ambiente. Veja o cabeçalho.');
    process.exit(2);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.data || '')) {
    console.error('--data precisa ser AAAA-MM-DD.');
    process.exit(2);
  }

  let notas = String(o.notas || '').slice(0, MAX_NOTAS);
  let doc;
  let resumo;

  if (tipo === 'treino') {
    if (!o.json) { console.error('--tipo treino precisa de --json com os exercícios.'); process.exit(2); }
    let ex;
    try { ex = JSON.parse(o.json); } catch (e) {
      console.error('--json não é JSON válido: ' + e.message);
      process.exit(2);
    }
    if (!Array.isArray(ex)) { console.error('--json precisa ser uma lista de exercícios.'); process.exit(2); }
    if (ex.length > MAX_EX) { console.error(`NÃO depositei: ${ex.length} exercícios, o limite da regra é ${MAX_EX}.`); process.exit(1); }

    const limpos = ex.map(e => {
      const x = {};
      CAMPOS_EX.forEach(c => { if (e[c] !== undefined) x[c] = e[c]; });
      // Marca de origem em todo exercício: quem abrir o treino no app precisa saber que a
      // carga veio do relógio e pode estar no exercício errado.
      x.obs = x.obs || 'importado do Strava — conferir';
      return x;
    });
    if (!notas) notas = 'Importado do Strava. Confira as cargas: o relógio troca o nome dos exercícios.';
    doc = {
      uid: o.uid, tipo: 'treino', date: o.data,
      exercicios: limpos,
      duracaoMin: o.duracao || null,
      fcMedia: o.fcMedia || null,
      fcMax: o.fcMax || null,
      notas, criadoEm: Date.now(), origem: 'strava',
    };
    resumo = () => {
      console.log(`Treino de ${o.data} — ${limpos.length} exercícios${o.duracao ? ` · ${o.duracao} min` : ''}`);
      limpos.forEach(e => console.log(`  ${String(e.weight || '--').padStart(4)}kg  ${e.sets}x ${(e.repsFeitas || []).join('/')}  ${e.name}`));
    };
  } else {
    if (tipo === 'cardio') {
      if (!MODALIDADES.includes(o.modalidade)) {
        console.error(`--modalidade precisa ser uma de: ${MODALIDADES.join(' | ')}`);
        process.exit(2);
      }
    }
    if (!o.duracao) { console.error('--duracao (minutos) é obrigatório em corrida e cardio.'); process.exit(2); }
    if (!notas) notas = 'Importado do Strava.';
    doc = {
      uid: o.uid, tipo, date: o.data,
      modalidade: tipo === 'cardio' ? o.modalidade : '',
      distanceKm: o.km || null,
      timeMin: o.duracao || null,
      fcMedia: o.fcMedia || null,
      fcMax: o.fcMax || null,
      notas, criadoEm: Date.now(), origem: 'strava',
      // Sem isto, ida e volta de bike no mesmo dia viram uma atividade só: é o id que
      // separa duas pedaladas de duração e distância quase idênticas.
      ...(o.stravaId ? { stravaId: String(o.stravaId) } : {}),
    };
    resumo = () => {
      const oque = tipo === 'corrida' ? 'Corrida' : o.modalidade;
      console.log(`${oque} de ${o.data} — ${o.duracao} min${o.km ? ` · ${o.km} km` : ''}`
        + (o.fcMedia ? ` · FC média ${o.fcMedia}` : ''));
    };
  }

  resumo();
  console.log(`  notas: ${notas}`);

  if (o.dryRun) { console.log('\n--dry-run: nada foi enviado.'); return; }

  const email = process.env.DIARIO_AGENTE_EMAIL;
  const senha = process.env.DIARIO_AGENTE_SENHA;
  if (!email || !senha) {
    console.error('\nFaltam DIARIO_AGENTE_EMAIL e DIARIO_AGENTE_SENHA no ambiente.');
    process.exit(3);
  }

  const idToken = await entrar(email, senha);
  const id = await depositar(idToken, doc);
  console.log(`\n✅ Depositado (${id}). Entra no diário quando o app abrir — se já houver registro igual nessa data, o app descarta.`);
})().catch(e => { console.error('\n' + e.message); process.exit(1); });
