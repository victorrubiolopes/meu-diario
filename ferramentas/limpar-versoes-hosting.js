#!/usr/bin/env node
// Apaga versões antigas do Firebase Hosting pra liberar cota de armazenamento.
//
// POR QUE EXISTE: em 05/12/2026 o deploy começou a falhar com 429 RESOURCE_EXHAUSTED —
// "You have exceeded the Hosting storage quota". Cada deploy cria uma VERSION, que guarda uma
// cópia do site inteiro, e 147 deploys acumulados estouraram a cota do plano gratuito. O
// Console do Firebase tem uma configuração de retenção automática, mas ela não é versionável
// e exige entrar lá. Isto faz a mesma coisa pela API, usando o secret que o deploy já usa.
//
// O QUE ELE NUNCA APAGA:
//   1. a version que está NO AR (lida da release mais recente, não deduzida por data);
//   2. as MANTER mais recentes;
//   3. qualquer version cujo status não seja FINALIZED.
// Se a version ativa não for identificada, o script ABORTA sem apagar nada. Preferir não
// fazer nada a arriscar derrubar o site é a regra aqui.
//
// SEGREDOS: a chave da service account entra por variável de ambiente e NUNCA é impressa. O
// access token também não. O log mostra só ids de version e contagens.
//
// USO:
//   FIREBASE_SERVICE_ACCOUNT='<json>' node ferramentas/limpar-versoes-hosting.js [--dry-run]
//   --dry-run  lista o que apagaria e não apaga nada.

const crypto = require('crypto');

const SITE = process.env.FIREBASE_SITE || 'diariorubiofitness';
const MANTER = Number(process.env.MANTER_VERSOES || 10);
const DRY = process.argv.includes('--dry-run');
const API = 'https://firebasehosting.googleapis.com/v1beta1';

// ---- Lógica pura, testável sem rede ----

// Decide o que apagar. Recebe as versions e o nome da version ativa.
// Devolve { apagar, manter, motivoAborto }.
function escolherParaApagar(versions, versionAtiva, manter) {
  if (!versionAtiva) {
    return { apagar: [], manter: [], motivoAborto: 'não identifiquei a version que está no ar' };
  }
  const finalizadas = (versions || []).filter(v => v && v.name && v.status === 'FINALIZED');
  // Mais recente primeiro. createTime é ISO, então comparar string basta.
  const ordenadas = finalizadas.slice().sort((a, b) => String(b.createTime).localeCompare(String(a.createTime)));
  const protegidas = new Set([versionAtiva]);
  ordenadas.slice(0, manter).forEach(v => protegidas.add(v.name));
  const apagar = ordenadas.filter(v => !protegidas.has(v.name));
  return { apagar, manter: ordenadas.filter(v => protegidas.has(v.name)), motivoAborto: null };
}

// ---- Rede ----

function base64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Troca a chave da service account por um access token (fluxo JWT do OAuth2).
// Feito à mão pra não depender de SDK nem de action de terceiro só pra isso.
async function pegarToken(sa) {
  const agora = Math.floor(Date.now() / 1000);
  const cabecalho = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const corpo = base64url(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    exp: agora + 3600,
    iat: agora,
  }));
  const assinatura = base64url(crypto.sign('RSA-SHA256', Buffer.from(`${cabecalho}.${corpo}`), sa.private_key));
  const jwt = `${cabecalho}.${corpo}.${assinatura}`;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!r.ok) throw new Error(`falha ao obter token: HTTP ${r.status}`);
  const j = await r.json();
  if (!j.access_token) throw new Error('resposta do token sem access_token');
  return j.access_token;
}

async function api(token, caminho, metodo = 'GET') {
  const r = await fetch(`${API}/${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`HTTP ${r.status} em ${metodo} ${caminho}`);
  return r.status === 204 ? null : r.json();
}

async function listarTudo(token, recurso, campo) {
  const itens = [];
  let pageToken = '';
  for (let i = 0; i < 50; i++) {
    const q = `pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const j = await api(token, `sites/${SITE}/${recurso}?${q}`);
    (j[campo] || []).forEach(x => itens.push(x));
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  return itens;
}

async function main() {
  const bruto = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!bruto) throw new Error('falta FIREBASE_SERVICE_ACCOUNT no ambiente');
  const sa = JSON.parse(bruto);
  const token = await pegarToken(sa);

  // A version no ar vem da release mais recente — nunca deduzida por data de criação, porque
  // um rollback deixa no ar uma version que NÃO é a mais nova.
  const releases = await listarTudo(token, 'releases', 'releases');
  const ativa = releases.length && releases[0].version ? releases[0].version.name : null;

  const versions = await listarTudo(token, 'versions', 'versions');
  const { apagar, manter, motivoAborto } = escolherParaApagar(versions, ativa, MANTER);

  console.log(`site: ${SITE}`);
  console.log(`versions encontradas: ${versions.length} (FINALIZED: ${versions.filter(v => v.status === 'FINALIZED').length})`);
  console.log(`version no ar: ${ativa ? ativa.split('/').pop() : '(não identificada)'}`);

  if (motivoAborto) {
    console.error(`ABORTADO: ${motivoAborto}. Nada foi apagado.`);
    process.exit(1);
  }
  console.log(`mantendo ${manter.length}, apagando ${apagar.length}`);
  if (!apagar.length) { console.log('nada a apagar.'); return; }

  let ok = 0;
  for (const v of apagar) {
    const id = v.name.split('/').pop();
    if (v.name === ativa) { console.error(`PULADO (é a version no ar): ${id}`); continue; }
    if (DRY) { console.log(`  [dry-run] apagaria ${id} (${v.createTime})`); ok++; continue; }
    try {
      await api(token, `sites/${SITE}/versions/${id}`, 'DELETE');
      ok++;
      if (ok % 10 === 0) console.log(`  ${ok}/${apagar.length}…`);
    } catch (e) {
      console.error(`  falhou ao apagar ${id}: ${e.message}`);
    }
  }
  console.log(DRY ? `[dry-run] ${ok} seriam apagadas.` : `${ok} versions apagadas.`);
}

if (require.main === module) {
  main().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
}

module.exports = { escolherParaApagar };
