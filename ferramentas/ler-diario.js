#!/usr/bin/env node
// Lê o snapshot do diário do Victor na nuvem (documento 'users/{uid}' do Firestore).
//
// Existe desde 17/12/2026, quando ele pediu que o agente pudesse tirar relatório sozinho.
// Antes disso a única forma de eu ver o diário era ele exportar o backup e mandar no chat,
// o que funcionava mas dependia dele lembrar.
//
// O QUE MUDOU NA SEGURANÇA, pra ficar registrado junto do código que usa isso: a conta do
// agente passou a ter 'allow read' em users/{uid}. O pior caso de uma credencial vazada
// deixou de ser "refeição falsa no diário" e passou a incluir leitura de diário, medidas e
// exames. O Victor foi avisado e decidiu assim, por ser app de uso pessoal.
//
// O QUE NÃO MUDOU: a ESCRITA continua só do dono. O agente deposita pela caixa de entrada,
// que tem campos fixos e limite de tamanho, e nunca grava direto no diário.
//
// USO:
//   node ferramentas/ler-diario.js                      resumo do que tem lá
//   node ferramentas/ler-diario.js --chave alimentacao  uma lista inteira, em JSON
//   node ferramentas/ler-diario.js --desde 2026-12-01   só do período em diante
//   node ferramentas/ler-diario.js --salvar <arquivo>   grava o snapshot inteiro
//
// VARIÁVEIS DE AMBIENTE: as mesmas da depositar-atividade.js.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RAIZ = path.join(__dirname, '..');
const CONFIG = vm.runInNewContext(
  fs.readFileSync(path.join(RAIZ, 'js/firebase-config.js'), 'utf8') + '; FIREBASE_CONFIG', {}
);

function args() {
  const a = process.argv.slice(2);
  const o = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--uid') o.uid = a[++i];
    else if (a[i] === '--chave') o.chave = a[++i];
    else if (a[i] === '--desde') o.desde = a[++i];
    else if (a[i] === '--salvar') o.salvar = a[++i];
  }
  return o;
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

// O Firestore REST devolve tudo tipado ({stringValue}, {arrayValue}...). Desembrulha pra
// JSON comum, que é como o resto das ferramentas trabalha.
function doFirestore(v) {
  if (v == null) return null;
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(doFirestore);
  if ('mapValue' in v) {
    const o = {};
    Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = doFirestore(x); });
    return o;
  }
  return null;
}

async function ler(idToken, uid) {
  const url = `https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/users/${uid}`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
  const d = await r.json();
  if (!r.ok) {
    // 403 aqui é a regra de leitura ainda não publicada no Console, ou o UID do agente
    // ainda no valor de exemplo dentro do firestore.rules.
    throw new Error(`Leitura recusada: ${(d.error && d.error.message) || r.status}`);
  }
  const out = {};
  Object.entries(d.fields || {}).forEach(([k, v]) => { out[k] = doFirestore(v); });
  return out;
}

(async () => {
  const o = args();
  if (!o.uid) o.uid = process.env.DIARIO_VICTOR_UID;
  if (!o.uid) {
    console.error('Faltou --uid, e não há DIARIO_VICTOR_UID no ambiente.');
    process.exit(2);
  }
  const email = process.env.DIARIO_AGENTE_EMAIL;
  const senha = process.env.DIARIO_AGENTE_SENHA;
  if (!email || !senha) {
    console.error('Faltam DIARIO_AGENTE_EMAIL e DIARIO_AGENTE_SENHA no ambiente.');
    process.exit(3);
  }

  const idToken = await entrar(email, senha);
  const snap = await ler(idToken, o.uid);

  const filtrar = lista => (!o.desde || !Array.isArray(lista))
    ? lista
    : lista.filter(x => x && typeof x.date === 'string' && x.date >= o.desde);

  if (o.salvar) {
    const saida = {};
    Object.entries(snap).forEach(([k, v]) => { saida[k] = filtrar(v); });
    fs.writeFileSync(o.salvar, JSON.stringify(saida, null, 1));
    console.log(`Snapshot salvo em ${o.salvar}`);
    return;
  }

  if (o.chave) {
    if (!(o.chave in snap)) {
      console.error(`"${o.chave}" não existe no snapshot. Chaves: ${Object.keys(snap).join(', ')}`);
      process.exit(1);
    }
    console.log(JSON.stringify(filtrar(snap[o.chave]), null, 1));
    return;
  }

  console.log(`Diário de ${o.uid}${o.desde ? `, de ${o.desde} em diante` : ''}:\n`);
  Object.keys(snap).sort().forEach(k => {
    const v = snap[k];
    if (Array.isArray(v)) {
      const f = filtrar(v);
      const datas = f.map(x => x && x.date).filter(Boolean).sort();
      console.log(`  ${k.padEnd(20)} ${String(f.length).padStart(4)} registros`
        + (datas.length ? `   ${datas[0]} a ${datas[datas.length - 1]}` : ''));
    } else if (v && typeof v === 'object') {
      console.log(`  ${k.padEnd(20)} (objeto: ${Object.keys(v).join(', ')})`);
    }
  });
  console.log('\n  --chave <nome> pra ver uma lista inteira, --salvar <arquivo> pro snapshot todo.');
})().catch(e => { console.error('\n' + e.message); process.exit(1); });
