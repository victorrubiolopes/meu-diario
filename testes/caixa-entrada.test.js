// Caixa de entrada: refeição depositada por um agente externo entra no diário sozinha.
//
// É o único caminho do app que grava comida SEM a pessoa tocar em nada, então as garantias
// que o tornam aceitável precisam estar travadas:
//  1. o agente deposita e NÃO LÊ — a conta dele não pode ter 'read' em lugar nenhum;
//  2. aplicar duas vezes o mesmo depósito não duplica a refeição;
//  3. todo lançamento é desfazível PELOS IDS, nunca por data (senão o "desfazer" levaria
//     junto o que a pessoa lançou na mão no mesmo almoço).
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const rules = fs.readFileSync(path.join(raiz, 'firestore.rules'), 'utf8');
const cloudSrc = fs.readFileSync(path.join(raiz, 'js/cloud.js'), 'utf8');
const maisSrc = fs.readFileSync(path.join(raiz, 'js/views/mais.js'), 'utf8');

let falhas = 0;
function ok(cond, nome) {
  console.log((cond ? '  OK    ' : '  FALHOU ') + nome);
  if (!cond) falhas++;
}
function eq(a, b, nome) {
  ok(a === b, nome + (a === b ? '' : ` (esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)})`));
}

console.log('\n--- regras: o agente deposita e não lê ---');
const blocoCaixa = rules.slice(rules.indexOf('match /caixaEntrada/{doc}'), rules.indexOf('match /sharedFoods/'));
ok(blocoCaixa.length > 0, 'achou o bloco da caixaEntrada');
ok(/allow create: if ehAgente\(\)/.test(blocoCaixa), 'só o agente cria');
ok(!/allow read[^:]*:[^;]*ehAgente/.test(blocoCaixa), 'o agente NÃO tem leitura');
ok(/allow read, delete: if request\.auth != null && request\.auth\.uid == resource\.data\.uid/.test(blocoCaixa),
  'só o dono lê e apaga a própria caixa');
ok(/allow update: if false/.test(blocoCaixa), 'depósito não pode ser editado');
ok(/hasOnly\(\['uid', 'date', 'mealType', 'itens', 'criadoEm', 'origem', 'tipo'\]\)/.test(rules),
  'refeição: campos fixos');
ok(/itens\.size\(\) <= 40/.test(blocoCaixa), 'limite de itens por depósito');
ok(/itens\.size\(\) > 0/.test(blocoCaixa), 'depósito vazio é recusado');

// A regra que NÃO pode ter mudado: o diário continua gravável só pelo dono.
const blocoUsers = rules.slice(rules.indexOf('match /users/{userId}'), rules.indexOf('match /profiles/'));
ok(/allow write: if request\.auth != null && request\.auth\.uid == userId/.test(blocoUsers),
  'users/{uid} continua gravável SÓ pelo dono (o agente não alcança o diário)');
// A partir de 17/12/2026 o agente LÊ o diário, a pedido do Victor, pra tirar relatório
// sem backup exportado à mão. O que não pode afrouxar é a escrita: ele continua
// entrando só pela caixa de entrada, que tem campos fixos e limite de tamanho.
ok(/allow read:[^;]*ehAgente\(\)/.test(blocoUsers), 'o agente lê o diário (decisão de 17/12)');
ok(/allow write: if request\.auth != null && request\.auth\.uid == userId/.test(blocoUsers),
  'mas a ESCRITA continua só do dono — o agente nunca grava direto no diário');
ok(!/allow write:[^;]*ehAgente/.test(blocoUsers), 'ehAgente não aparece em nenhuma escrita');

console.log('\n--- o UID do agente vem em branco de propósito ---');
ok(/COLE_AQUI_O_UID_DA_CONTA_DO_AGENTE/.test(rules), 'placeholder do UID presente');

// O deploy automático de regras (workflow 'firestore-rules.yml') troca esse placeholder
// pelo UID guardado num secret. O risco dessa troca é ESPECÍFICO e silencioso: secret
// ausente vira string vazia, a regra sobe com ehAgente() comparando contra '' — que não
// casa com ninguém — e o agente para de depositar sem erro nenhum à vista. Por isso o
// workflow tem que abortar ANTES de publicar, e é isso que se confere aqui.
const wf = fs.readFileSync(path.join(raiz, '.github/workflows/firestore-rules.yml'), 'utf8');
ok(/if \[ -z "\$\{UID_AGENTE\}" \]/.test(wf), 'o workflow aborta se o secret do UID estiver vazio');
ok(wf.indexOf('UID_AGENTE') < wf.indexOf('firebase deploy'),
  'e a conferência vem ANTES do deploy, não depois');
ok(/if grep -q 'COLE_AQUI_O_UID_DA_CONTA_DO_AGENTE' firestore\.rules/.test(wf),
  'confere que o placeholder sumiu mesmo depois do sed');
ok(!/trt2wUsZ|[A-Za-z0-9]{28}/.test(wf.replace(/DIARIO_AGENTE_UID|FIREBASE_SERVICE_ACCOUNT_DIARIORUBIOFITNESS|COLE_AQUI_O_UID_DA_CONTA_DO_AGENTE/g, '')),
  'nenhum UID real escrito no workflow');
ok(/name: Publicar regras do Firestore/.test(wf) && !/action-hosting-deploy/.test(wf),
  'fica separado do deploy do Hosting (falha de regra não derruba o site)');
ok(!/uid == '[A-Za-z0-9]{20,}'/.test(rules), 'nenhum UID real versionado no repositório');

console.log('\n--- cloud.js: não duplica e não derruba o login ---');
const fn = cloudSrc.slice(cloudSrc.indexOf('async function aplicarCaixaEntrada()'), cloudSrc.indexOf('async function aplicarPrescricao()'));
ok(fn.length > 0, 'achou aplicarCaixaEntrada');
ok(/where\('uid', '==', user\.uid\)/.test(fn), 'busca só os depósitos do próprio usuário');
ok(/vistos\.has\(doc\.id\)/.test(fn), 'guarda o que já aplicou (não duplica se o delete falhar)');
ok(/doc\.ref\.delete\(\)/.test(fn), 'apaga o depósito depois de aplicar');
ok(/catch/.test(fn) && /return false/.test(fn), 'falha na caixa não derruba o login');
ok(/desfazer: ids/.test(fn), 'a notificação carrega os ids pro desfazer');
ok(/Storage\.add\('notificacoes'/.test(fn), 'todo lançamento vira aviso no sino');
ok(cloudSrc.indexOf('await aplicarCaixaEntrada();') > 0, 'roda no login');

console.log('\n--- treino: mesma régua da refeição ---');
ok(/depositoTreino\(\)/.test(rules), 'existe uma forma própria pra treino');
// Quatro formatos agora: refeição, treino, atividade e remoção. O que importa travar é que
// nenhum deles escape do ehAgente() — um 'allow create' solto ao lado abriria a coleção
// pra qualquer logado.
ok(/allow create: if ehAgente\(\) && \(depositoRefeicao\(\) \|\| depositoTreino\(\) \|\| depositoAtividade\(\) \|\| depositoRemocao\(\)\)/.test(rules),
  'os quatro formatos passam pelo mesmo ehAgente()');
ok(rules.match(/allow create/g).filter(() => true).length >= 1
   && !/allow create: if request\.auth != null;/.test(blocoCaixa),
  'e não há create solto na caixa de entrada');
ok(/hasOnly\(\['uid', 'tipo', 'date', 'exercicios', 'duracaoMin', 'fcMedia', 'fcMax', 'notas', 'criadoEm', 'origem'\]\)/.test(rules),
  'treino: campos fixos, sem campo livre');
ok(/exercicios\.size\(\) <= 30/.test(rules), 'limite de exercícios por depósito');
ok(/notas\.size\(\) <= 500/.test(rules), 'o único texto livre do agente tem teto de tamanho');
ok(!/allow read[^:]*:[^;]*ehAgente/.test(blocoCaixa), 'nem com treino o agente ganhou leitura');

console.log('\n--- a deduplicação é do lado do app, e tem que ser ---');
ok(/Storage\.getByDate\('treino', d\.date\)/.test(fn),
  'o app descarta treino em data que já tem registro');
ok(/o agente não lê o[\s\S]{0,20}diário/.test(fn),
  'e o código explica por quê: o agente não enxerga o que já está lançado');
ok(/tipo === 'treino'/.test(fn), 'o depósito de treino é tratado à parte do de refeição');
ok(/desfazerKey: 'treino'/.test(fn),
  'a notificação diz de qual lista desfazer (senão apagaria o aviso e deixaria o treino)');
ok(/n\.desfazerKey \|\| 'alimentacao'/.test(maisSrc),
  'o desfazer usa essa chave, com alimentacao como padrão pros avisos antigos');
ok(/CONFIRA as cargas/.test(fn), 'o aviso do sino diz pra conferir as cargas');

console.log('\n--- corrida e cardio também entram, cada um na sua lista ---');
ok(/depositoAtividade\(\)/.test(rules), 'as regras têm forma própria pra corrida e cardio');
ok(/tipo == 'corrida' \|\| request\.resource\.data\.tipo == 'cardio'/.test(rules),
  'e aceitam só esses dois tipos nessa forma');
ok(/modalidade in \[/.test(rules),
  'modalidade é validada contra a lista fechada (string livre criaria registro que a tela não exibe)');
ok(/'corridas' : 'cardio'/.test(fn), 'o app escolhe a lista pelo tipo do depósito');
// Deduplicar atividade por data e modalidade não servia: ir e voltar de bike no mesmo dia
// dá duas pedaladas de duração e distância quase idênticas, e a segunda era engolida.
ok(/c\.stravaId && String\(c\.stravaId\) === String\(d\.stravaId\)/.test(fn),
  'atividade deduplica pelo id do Strava, que é o único campo que separa ida de volta');
ok(/d\.stravaId\s*\?/.test(fn),
  'e cai na comparação por data e modalidade quando o depósito não tem id');
ok(/duplicata aparece no sino/.test(fn),
  'o código registra de que lado escolheu errar: duplicar é melhor que engolir');
ok(/desfazerKey: lista/.test(fn), 'e o desfazer aponta pra lista certa');

const st = require('../js/strava-treino.js');
ok(st.destinoDe('Run').lista === 'corridas', 'Run vai pra corridas');
ok(st.destinoDe('Ride').lista === 'cardio' && st.destinoDe('Ride').modalidade === 'Bicicleta (rua)',
  'Ride vira cardio de bicicleta de rua');
ok(st.destinoDe('VirtualRide').modalidade === 'Bicicleta ergométrica', 'VirtualRide é ergométrica');
ok(st.destinoDe('WeightTraining').lista === 'treino', 'WeightTraining continua em treino');
ok(st.destinoDe('Swim').lista === 'cardio' && st.destinoDe('Swim').modalidade === 'Outro',
  'esporte sem destino vira cardio Outro em vez de sumir');
const MOD = ['Bicicleta ergométrica', 'Bicicleta (rua)', 'Elíptico', 'Esteira (caminhada)',
  'Escada / simulador', 'Remo', 'Outro'];
ok(Object.values(st.DESTINOS).every(d => !d.modalidade || MOD.includes(d.modalidade)),
  'toda modalidade do mapa existe no seletor do app');


console.log('\n--- checagem ao voltar do segundo plano ---');
const volta = cloudSrc.slice(cloudSrc.indexOf('function checarCaixaAoVoltar()'), cloudSrc.indexOf('async function aplicarCaixaEntrada()'));
ok(volta.length > 0, 'achou checarCaixaAoVoltar');
ok(/visibilitychange/.test(volta), 'escuta o evento de voltar pra tela');
ok(/visibilityState !== 'visible'/.test(volta), 'ignora quando o app VAI pro segundo plano');
ok(/if \(!user\) return/.test(volta), 'não consulta nada sem login');
ok(/CAIXA_INTERVALO_MS/.test(volta), 'tem intervalo mínimo entre checagens');
ok(!/onLogin|pushDiario|mesclarSnapshot/.test(volta), 'não dispara a sincronização inteira, só a caixa');
ok(/typeof document === 'undefined'/.test(volta), 'não quebra fora do navegador');
ok(cloudSrc.indexOf('checarCaixaAoVoltar();') > 0, 'é registrado no init');
ok(/ultimaChecagemCaixa = Date\.now\(\);/.test(cloudSrc.slice(cloudSrc.indexOf('async function aplicarCaixaEntrada()'))),
  'a checagem do login também conta pro intervalo (não checa duas vezes seguidas)');

console.log('\n--- remoção pela caixa: formato na regra, alcance no app ---');
const blocoRem = rules.slice(rules.indexOf('function depositoRemocao'),
  rules.indexOf('}', rules.indexOf('notas.size() <= 500', rules.indexOf('function depositoRemocao'))));
ok(/tipo == 'remover'/.test(blocoRem), 'a regra exige tipo remover');
ok(/lista in \['treino', 'corridas', 'cardio'\]/.test(blocoRem),
  'e só aceita as três listas de exercício — comida não sai por aqui');
ok(/ids\.size\(\) <= 20/.test(blocoRem), 'com teto de ids, pra não esvaziar o diário de uma vez');
ok(/hasOnly\(\['uid', 'tipo', 'lista', 'ids', 'notas', 'criadoEm', 'origem'\]\)/.test(blocoRem),
  'e campos fixos, como os outros depósitos');

// O ALCANCE não dá pra travar na regra: ela não enxerga o diário, que mora no
// localStorage. Então o limite real está no app, e é aqui que se confere que ele existe.
const ramoRem = fn.slice(fn.indexOf("d.tipo === 'remover'"));
ok(/alvo\.origem !== 'strava' && !alvo\.stravaId/.test(ramoRem),
  'o app só apaga o que tem marca de origem do agente');
ok(/recusados\.push/.test(ramoRem), 'e o que recusa vira aviso, não silêncio');
ok(/desfazer: \[\]/.test(ramoRem), 'sem botão de desfazer, que prometeria mais do que faz');
ok(/atualizarGastoAuto/.test(ramoRem), 'o gasto do dia cai junto com a duplicata');

console.log('\n--- desfazer apaga por id, nunca por data ---');
const undo = maisSrc.slice(maisSrc.indexOf("querySelectorAll('[data-desfazer]')"), maisSrc.indexOf("querySelectorAll('[data-ir]')"));
ok(undo.length > 0, 'achou o handler do desfazer');
ok(/n\.desfazer\.forEach\(id => Storage\.remove\(alvo, id\)\)/.test(undo), 'apaga exatamente os ids guardados');
ok(/const alvo = n\.desfazerKey \|\| 'alimentacao'/.test(undo), 'na lista que a notificação indica');
ok(!/getByDate|mealType/.test(undo), 'não apaga por data nem por refeição');
ok(/window\.confirm/.test(undo), 'pede confirmação antes de apagar');
ok(/refeicaoRecebida: '📥'/.test(maisSrc), 'tem ícone próprio no sino');

console.log('\n--- forma do depósito (o que eu preciso escrever lá) ---');
// Reproduz a validação da regra, pra eu não montar um depósito que o Firestore vai recusar.
const CAMPOS = ['uid', 'date', 'mealType', 'itens', 'criadoEm', 'origem'];
function aceita(doc) {
  const ks = Object.keys(doc);
  if (!ks.every(k => CAMPOS.includes(k))) return false;
  if (typeof doc.uid !== 'string' || typeof doc.date !== 'string' || typeof doc.mealType !== 'string') return false;
  if (!Array.isArray(doc.itens) || doc.itens.length === 0 || doc.itens.length > 40) return false;
  return true;
}
const base = { uid: 'u1', date: '2026-09-25', mealType: 'Almoço', itens: [{ foodName: 'Ceviche', kcal: 100 }], criadoEm: 1, origem: 'claude' };
eq(aceita(base), true, 'depósito bem formado passa');
eq(aceita({ ...base, itens: [] }), false, 'sem itens é recusado');
eq(aceita({ ...base, itens: new Array(41).fill({}) }), false, '41 itens é recusado');
eq(aceita({ ...base, itens: new Array(40).fill({}) }), true, '40 itens passa');
eq(aceita({ ...base, extra: 'x' }), false, 'campo a mais é recusado');
eq(aceita({ ...base, date: 20260925 }), false, 'data não-string é recusada');


console.log('\n--- ferramenta de depósito ---');
const ferr = fs.readFileSync(path.join(raiz, 'ferramentas/depositar-refeicao.js'), 'utf8');
ok(/avisos\.length/.test(ferr) && /NÃO depositei/.test(ferr), 'recusa depositar se o parser não entendeu alguma linha');
ok(/itens\.length > 40/.test(ferr), 'recusa acima do limite de 40 itens da regra');
ok(/CAMPOS_ITEM\.forEach/.test(ferr), 'manda só os campos que a regra aceita');
ok(/process\.env\.DIARIO_AGENTE_SENHA/.test(ferr), 'lê a senha do ambiente');
ok(!/AIza[0-9A-Za-z_-]{30,}/.test(ferr), 'não tem chave embutida (lê de firebase-config.js)');
ok(!/senha\s*=\s*['"][^'"]+['"]/.test(ferr), 'nenhuma senha escrita no arquivo');
ok(/origem: 'claude'/.test(ferr), 'marca a origem do depósito');
ok(/dry-run|dryRun/.test(ferr), 'tem modo de conferência sem enviar');
ok(/process\.env\.DIARIO_VICTOR_UID/.test(ferr), 'pega o UID de destino do ambiente quando --uid não vem');
ok(!/4aYt3|trt2wU/.test(ferr), 'nenhum UID real na ferramenta');


console.log(falhas === 0 ? '\nTODOS OS TESTES PASSARAM\n' : `\n${falhas} TESTE(S) FALHARAM\n`);
process.exit(falhas === 0 ? 0 : 1);
