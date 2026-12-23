// Camada opcional de nuvem: login (Google / e-mail) e sincronização dos dados no Firestore.
// Design "local-first": o app continua usando localStorage normalmente; quando há login,
// os dados são baixados na entrada e enviados (debounce) a cada alteração.
// Se o Firebase não estiver configurado ou o SDK não carregar, tudo vira no-op e o app roda local.
const Cloud = (() => {
  // Chaves do Storage que sincronizam no doc pessoal. Fotos (IndexedDB) ficam de fora nesta fase.
  // alimentos_biblioteca e exercicios_biblioteca NÃO entram aqui: itens padrão vêm do
  // mergeSeeds (código, não precisa de rede) e itens custom já sincronizam item-a-item via
  // criarCompartilhado (compAlimentos/compExercicios) mais abaixo. Incluir essas duas listas
  // aqui mandava a biblioteca inteira (centenas de itens) de novo a cada push — é o que
  // deixava a sincronização lenta, principalmente depois que a biblioteca de alimentos cresceu.
  const SYNC_KEYS = [
    'treino', 'corridas', 'cardio', 'alimentacao', 'medidas', 'tarefas', 'tarefas_conclusoes',
    'dietas_custom', 'treino_planos', 'corrida_planos', 'combos', 'agua', 'gastos', 'refeicao_fotos', 'refeicoes_livres',
    'exames_resultados',
    'notificacoes',
  ];

  let enabled = false;
  let auth = null;
  let db = null;
  let user = null;
  let dirtyTimer = null;
  let status = 'local'; // 'local' | 'syncing' | 'synced' | 'error'
  let isAdminFlag = false;
  let isSuperFlag = false; // dono do app: vê pacientes de todas as nutris
  const listeners = [];

  // Coleções compartilhadas entre TODOS os usuários (alimentos e exercícios).
  // O estado de cada uma vive dentro do gerenciador criado por criarCompartilhado().

  function isEnabled() { return enabled; }
  function currentUser() { return user; }
  function getStatus() { return status; }
  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  // Envolve o Storage para disparar sincronização a cada escrita local.
  function wrapStorage() {
    if (typeof Storage === 'undefined') return;
    const _saveAll = Storage.saveAll;
    Storage.saveAll = function (k, items) { _saveAll(k, items); markDirty(); };
    const _savePerfil = Storage.savePerfil;
    Storage.savePerfil = function (d) { _savePerfil(d); markDirty(); };
    // Ao adicionar um item custom na biblioteca, compartilha com todos os usuários.
    const _add = Storage.add;
    Storage.add = function (k, entry) {
      const r = _add(k, entry);
      if (r && r.custom) {
        if (k === 'alimentos_biblioteca') compAlimentos.push(r);
        else if (k === 'exercicios_biblioteca') compExercicios.push(r);
      }
      return r;
    };
  }

  // ---- Coleções compartilhadas (globais) ----
  function nomeChave(f) { return (f && f.name ? f.name : '').trim().toLowerCase(); }

  // Gerencia uma coleção compartilhada: envia itens custom locais e mescla os de outros
  // usuários na biblioteca local (em tempo real), sem duplicar por nome.
  // stripFields: campos NÃO compartilhados ao enviar (ex: 'videoUrl' — vídeo passa por aprovação).
  // applyFields: campos que, quando presentes no doc compartilhado, atualizam o item local já
  //   existente (ex: 'videoUrl' aprovado passa a valer para todos).
  function criarCompartilhado(colName, storageKey, stripFields, defaults, applyFields) {
    const vistos = new Set();
    let unsub = null;

    function push(item) {
      if (!enabled || !user || !db || !item) return;
      const nome = nomeChave(item);
      if (!nome || vistos.has(nome)) return;
      vistos.add(nome);
      const dados = { ...item };
      ['id', 'custom'].concat(stripFields || []).forEach(f => delete dados[f]);
      db.collection(colName).add({ ...dados, addedBy: user.uid })
        .catch(e => { console.error('Compartilhar falhou', colName, e); vistos.delete(nome); });
    }

    function start() {
      if (!enabled || !user || !db || unsub) return;
      unsub = db.collection(colName).onSnapshot(snap => {
        const locais = Storage.getAll(storageKey);
        const porNome = new Map(locais.map(l => [nomeChave(l), l]));
        let mudou = false;
        snap.forEach(doc => {
          const it = doc.data();
          const nome = nomeChave(it);
          if (!nome) return;
          vistos.add(nome);
          const local = porNome.get(nome);
          if (!local) {
            const novo = { ...(defaults || {}), ...it, id: Storage.uid(), custom: true };
            locais.push(novo); porNome.set(nome, novo); mudou = true;
          } else if (applyFields && applyFields.length) {
            applyFields.forEach(f => {
              if (it[f] && local[f] !== it[f]) { local[f] = it[f]; mudou = true; }
            });
          }
        });
        if (mudou) {
          localStorage.setItem(Storage.KEYS[storageKey], JSON.stringify(locais));
          emit();
        }
        Storage.getAll(storageKey)
          .filter(f => f.custom === true && !vistos.has(nomeChave(f)))
          .forEach(push);
      }, err => console.error('Listener compartilhado falhou', colName, err));
    }

    function stop() { if (unsub) { unsub(); unsub = null; } vistos.clear(); }

    return { push, start, stop };
  }

  const compAlimentos = criarCompartilhado('sharedFoods', 'alimentos_biblioteca', [], {}, []);
  const compExercicios = criarCompartilhado('sharedExercises', 'exercicios_biblioteca', ['videoUrl'], { videoUrl: '' }, ['videoUrl']);

  function init() {
    if (typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG) return;
    if (typeof firebase === 'undefined' || !firebase.initializeApp) return;
    try {
      firebase.initializeApp(FIREBASE_CONFIG);
      auth = firebase.auth();
      db = firebase.firestore();
      try { auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) { /* ignore */ }
      enabled = true;
      checarCaixaAoVoltar();
      auth.onAuthStateChanged(async u => {
        user = u || null;
        if (u) {
          status = 'syncing'; emit();
          try { await onLogin(); status = 'synced'; }
          catch (e) { console.error('Sincronização falhou', e); status = 'error'; }
          await escreverPerfilPublico();
          await verificarAdmin();
          await aplicarPrescricao();
          await aplicarCaixaEntrada();
          compAlimentos.start();
          compExercicios.start();
        } else {
          compAlimentos.stop();
          compExercicios.stop();
          isAdminFlag = false;
          isSuperFlag = false;
          status = 'local';
        }
        emit();
      });
    } catch (e) {
      console.error('Cloud init falhou — seguindo local', e);
      enabled = false;
    }
  }

  function localSnapshot() {
    const data = {};
    SYNC_KEYS.forEach(k => { data[k] = Storage.getAll(k); });
    data.perfil = Storage.getPerfil();
    data._apagados = Storage.apagados();
    data._updatedAt = Date.now();
    return data;
  }

  // ---- Mesclagem registro a registro ----
  // Antes, sincronizar era "um lado sobrescreve o outro por inteiro", decidido por um
  // único timestamp do documento. Bastava um aparelho abrir com cópia velha pra apagar o
  // que o outro tinha acabado de registrar — foi o que aconteceu em 31/08/2026 com um
  // café da manhã lançado no celular e perdido ao abrir o app no computador.
  //
  // Agora as duas listas se juntam por `id`, e quem ganha o desempate de cada registro é o
  // `_upd` mais recente. Registro que existe só de um lado sempre entra. O único jeito de
  // algo sair é uma lápide de exclusão (Storage.remove) — exclusão explícita, nunca perda.
  function mesclarListas(locais, remotos, apagadosIds) {
    const porId = new Map();
    const absorver = lista => (Array.isArray(lista) ? lista : []).forEach(r => {
      if (!r || !r.id || apagadosIds.has(r.id)) return;
      const atual = porId.get(r.id);
      // `>=` e não `>`: no empate quem passar por último ganha, e o último a passar é o
      // lado local (ver ordem abaixo). Com `>` o empate ficava com o remoto, e empate é
      // comum — dois `Date.now()` no mesmo milissegundo bastam, e todo registro anterior
      // ao carimbo `_upd` empata em 0 com qualquer outro.
      if (!atual || (r._upd || 0) >= (atual._upd || 0)) porId.set(r.id, r);
    });
    // Remotos primeiro, locais depois: em empate de `_upd` (inclusive registro antigo, de
    // antes deste carimbo existir, onde os dois valem 0) fica a versão deste aparelho.
    absorver(remotos);
    absorver(locais);
    // Registro sem id não dá pra casar entre aparelhos; mantém só os locais, senão cada
    // sincronização criaria uma cópia nova dele.
    const semId = (Array.isArray(locais) ? locais : []).filter(r => r && !r.id);
    return [...porId.values(), ...semId];
  }

  function mesclarSnapshot(cloudData) {
    const locaisApagados = Storage.apagados();
    const remotosApagados = Array.isArray(cloudData._apagados) ? cloudData._apagados : [];
    // Junta as lápides dos dois lados e devolve pro Storage, pra este aparelho também
    // aprender o que o outro apagou.
    const todas = [...remotosApagados, ...locaisApagados].filter(t => t && t.id);
    const vistas = new Set();
    const unicas = todas.filter(t => (vistas.has(t.id) ? false : (vistas.add(t.id), true)));
    Storage.salvarApagados(unicas);
    const apagadosIds = new Set(unicas.map(t => t.id));

    const data = {};
    SYNC_KEYS.forEach(k => { data[k] = mesclarListas(Storage.getAll(k), cloudData[k], apagadosIds); });

    const perfilLocal = Storage.getPerfil() || {};
    const perfilNuvem = cloudData.perfil || {};
    data.perfil = (perfilNuvem._upd || 0) > (perfilLocal._upd || 0) ? perfilNuvem : perfilLocal;
    return data;
  }

  function localHasData() {
    const anyStore = SYNC_KEYS.some(k => (Storage.getAll(k) || []).length > 0);
    const perfil = Storage.getPerfil() || {};
    return anyStore || Object.keys(perfil).length > 0;
  }

  // Escreve direto no localStorage (sem passar pelo Storage.saveAll envolvido,
  // pra não disparar um push logo após o download).
  function writeLocalRaw(data) {
    SYNC_KEYS.forEach(k => {
      if (Array.isArray(data[k])) localStorage.setItem(Storage.KEYS[k], JSON.stringify(data[k]));
    });
    if (data.perfil) localStorage.setItem('perfil', JSON.stringify(data.perfil));
  }

  // Toda escrita que substitui o diário inteiro passa por aqui, pra existir de onde voltar.
  function writeLocalComRede(data, motivo) {
    Storage.salvarCopiaSeguranca(motivo);
    writeLocalRaw(data);
  }

  // Guarda quando (timestamp da nuvem) este aparelho ficou sincronizado pela última vez,
  // pra saber se um dado da nuvem é realmente mais novo antes de sobrescrever o local.
  function chaveUltimoSync(u) { return 'cloud_last_synced_' + u; }
  function marcarSincronizado(ts) {
    if (user) localStorage.setItem(chaveUltimoSync(user.uid), String(ts || Date.now()));
  }

  async function onLogin() {
    const ref = db.collection('users').doc(user.uid);
    const snap = await ref.get();
    const cloudData = snap.exists ? snap.data() : null;
    const cloudHas = !!cloudData && SYNC_KEYS.some(k => Array.isArray(cloudData[k]) && cloudData[k].length > 0);
    const localHas = localHasData();
    // Continua marcado por conta (uid) só pra registrar que este aparelho já entrou na
    // conta. Não decide mais nada: a mesclagem abaixo é a mesma na primeira vez e nas
    // seguintes, então não há por que perguntar nem por que tratar o primeiro login
    // diferente.
    const chaveReconciliado = 'cloud_reconciliado_' + user.uid;

    if (cloudHas && !localHas) {
      writeLocalRaw(cloudData);
      // Aparelho novo também precisa herdar as lápides: sem elas, ao mesclar depois com
      // outro aparelho que ainda tenha o registro apagado, ele voltaria à vida aqui.
      if (Array.isArray(cloudData._apagados)) Storage.salvarApagados(cloudData._apagados);
      marcarSincronizado(cloudData._updatedAt);
    } else if (!cloudHas && localHas) {
      await push();
    } else if (cloudHas && localHas) {
      // Os dois lados têm dados. Antes isso era uma escolha de qual lado sacrificar —
      // por timestamp do documento (quando o aparelho já tinha reconciliado) ou por um
      // window.confirm (na primeira vez). Nos dois caminhos alguém perdia registro.
      //
      // Agora mescla: nada precisa ser sacrificado, porque a união por id é sempre
      // superconjunto dos dois lados. Some com isso tanto o diálogo quanto a comparação
      // de timestamps — que era exatamente o ponto onde um aparelho com cópia velha
      // conseguia apagar o registro recente do outro.
      writeLocalComRede(mesclarSnapshot(cloudData), 'antes de mesclar com a nuvem');
      await push();
    }
    localStorage.setItem(chaveReconciliado, '1');
    // se nenhum lado tem dados, nada a fazer
  }

  function markDirty() {
    if (!enabled || !user) return;
    status = 'syncing'; emit();
    clearTimeout(dirtyTimer);
    dirtyTimer = setTimeout(push, 1500);
  }

  async function push() {
    if (!enabled || !user) return;
    try {
      const ref = db.collection('users').doc(user.uid);
      // Lê a nuvem antes de escrever e mescla. O `merge: true` do Firestore mescla CAMPOS,
      // não o conteúdo de arrays — `set` troca a lista inteira. Sem esta leitura, dois
      // aparelhos usados no mesmo intervalo perdem o registro de quem escreveu primeiro.
      // Se a leitura falhar (offline, permissão), segue com o envio simples: é o
      // comportamento antigo, e deixar de enviar seria pior que o risco que ele carrega.
      let snapshot;
      try {
        const snap = await ref.get();
        snapshot = snap.exists ? { ...mesclarSnapshot(snap.data()), _apagados: Storage.apagados(), _updatedAt: Date.now() } : localSnapshot();
      } catch (e) {
        console.warn('Não deu pra ler a nuvem antes de enviar — enviando o local', e);
        snapshot = localSnapshot();
      }
      await ref.set(snapshot, { merge: true });
      // Aplica o resultado no local também — mas mesclando de novo, não escrevendo o
      // snapshot cru: o `set` acima é uma ida à rede, e um registro criado durante essa
      // ida sumiria se a gente simplesmente sobrescrevesse com o que foi montado antes.
      writeLocalRaw(mesclarSnapshot(snapshot));
      marcarSincronizado(snapshot._updatedAt);
      status = 'synced';
    } catch (e) {
      console.error('Envio pra nuvem falhou', e);
      status = 'error';
    }
    emit();
  }

  function loginGoogle() {
    const provider = new firebase.auth.GoogleAuthProvider();
    return auth.signInWithPopup(provider);
  }
  function loginEmail(email, senha) { return auth.signInWithEmailAndPassword(email, senha); }
  function signupEmail(email, senha) { return auth.createUserWithEmailAndPassword(email, senha); }
  function logout() { return auth.signOut(); }

  // ---- Perfil público (para o admin listar usuários) ----
  // Escreve email/nome em todo login. Na CRIAÇÃO do doc (primeiro login de verdade),
  // resolve um eventual código de convite (?convite=CODE na URL, guardado pelo app.js
  // antes do login) e grava nutriId — depois disso o campo fica imutável pro paciente
  // (travado nas regras do Firestore).
  async function escreverPerfilPublico() {
    try {
      const ref = db.collection('profiles').doc(user.uid);
      const payload = { email: user.email || '', displayName: user.displayName || '', updatedAt: Date.now() };
      const snap = await ref.get();
      if (!snap.exists) {
        // Código guardado em localStorage (sobrevive ao redirect do login Google no celular).
        const code = localStorage.getItem('pendingInviteCode') || sessionStorage.getItem('pendingInviteCode');
        if (code) {
          try {
            const inv = await db.collection('inviteCodes').doc(code).get();
            if (inv.exists && inv.data().ativo) payload.nutriId = inv.data().nutriUid;
          } catch (e) { /* código inválido ou sem permissão — segue sem nutriId */ }
        }
        localStorage.removeItem('pendingInviteCode');
        sessionStorage.removeItem('pendingInviteCode');
      }
      await ref.set(payload, { merge: true });
    } catch (e) { console.error('Perfil público falhou', e); }
  }

  // ---- Papel de admin (nutricionista/mestre) ----
  // super = true é o dono do app (vê todos os pacientes de todas as nutris);
  // nutri comum só vê quem convidou (via nutriId em profiles/{uid}).
  async function verificarAdmin() {
    try {
      const s = await db.collection('admins').doc(user.uid).get();
      isAdminFlag = !!(s && s.exists);
      isSuperFlag = isAdminFlag && !!(s.data() || {}).super;
    } catch (e) { isAdminFlag = false; isSuperFlag = false; }
  }
  function isAdmin() { return isAdminFlag; }
  function isSuperAdmin() { return isSuperFlag; }
  function uid() { return user ? user.uid : null; }

  // ---- Convite de nutri: gera (ou reaproveita) um link que vincula o paciente a ela ----
  async function gerarConviteLink() {
    const existente = await db.collection('inviteCodes')
      .where('nutriUid', '==', user.uid).where('ativo', '==', true).limit(1).get();
    let code;
    if (!existente.empty) {
      code = existente.docs[0].id;
    } else {
      code = Storage.uid();
      await db.collection('inviteCodes').doc(code).set({ nutriUid: user.uid, criadoEm: Date.now(), ativo: true });
    }
    return `${location.origin}${location.pathname}?convite=${code}`;
  }

  // ---- Prescrição de dieta (lado do paciente) ----
  // Cada bloco (dieta/refeições/treino/lista de compras) é aplicado de forma independente —
  // a nutri pode mandar só uma lista de compras, por exemplo, sem nunca ter enviado dieta.
  const TITULOS_SOLICITACAO = {
    medidas: 'Seu profissional pediu novas medidas',
    peso: 'Seu profissional pediu uma pesagem',
    fotos: 'Seu profissional pediu fotos de progresso',
    exames: 'Seu profissional pediu seus exames',
    outro: 'Recado do seu profissional',
  };
  function tituloSolicitacao(tipo) {
    return TITULOS_SOLICITACAO[tipo] || TITULOS_SOLICITACAO.outro;
  }

  // Fonte única dos campos de medida é a própria tela de Medidas (ViewMedidas.FIELDS), pra
  // que um campo novo lá passe a sincronizar sozinho. O fallback existe só pra cloud.js não
  // depender da ordem de carregamento dos scripts.
  const MEDIDA_CAMPOS_FALLBACK = ['weight', 'waist', 'neck', 'abdomen', 'chest', 'hip', 'arm', 'thigh', 'bodyFat', 'leanMass'];
  function camposDeMedida() {
    return (typeof ViewMedidas !== 'undefined' && Array.isArray(ViewMedidas.FIELDS))
      ? ViewMedidas.FIELDS.map(f => f.key)
      : MEDIDA_CAMPOS_FALLBACK;
  }

  // ---- Caixa de entrada: refeição depositada por um agente externo ----
  // Quem calculou o prato fora do app (uma conversa com IA, por exemplo) deposita a refeição
  // pronta em 'caixaEntrada'; aqui ela entra no diário sozinha e o sino avisa o que entrou,
  // com opção de desfazer. É a diferença pro link ?lancar=, que exige o toque: ali quem abre
  // é a pessoa, aqui ela nem precisa estar com o app na mão.
  //
  // Por que dá pra confiar nisso sem um toque de confirmação:
  //  - as regras deixam SÓ a conta do agente criar, e ela não consegue LER nada — é caixa de
  //    depósito, não chave do diário. Credencial vazada insere refeição chata, não lê exame.
  //  - todo lançamento vira notificação com "Desfazer", que apaga exatamente os registros
  //    daquele depósito (guarda os ids, não apaga por data).
  const CAIXA_APLICADOS = 'caixa_entrada_aplicados';

  // Volta do segundo plano. Em celular o app quase nunca é fechado de verdade — fica
  // suspenso por dias —, então checar só no login faria uma refeição depositada ao meio-dia
  // aparecer só na próxima vez que o login rodasse, que pode ser semana que vem.
  //
  // Checa SÓ a caixa de entrada, não a sincronização inteira: puxar o diário todo a cada
  // troca de aba seria caro e mexeria num caminho que hoje está estável.
  const CAIXA_INTERVALO_MS = 30 * 1000;
  let ultimaChecagemCaixa = 0;

  function checarCaixaAoVoltar() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (!user) return;
      // Alternar entre abas dispara o evento a cada ida e volta; sem o intervalo mínimo
      // isso vira uma consulta ao Firestore por toque.
      if (Date.now() - ultimaChecagemCaixa < CAIXA_INTERVALO_MS) return;
      aplicarCaixaEntrada();
    });
  }

  // Dois números são "parecidos" quando a diferença cabe na tolerância OU em 20% do
  // valor depositado. Os 20% são o que separa medir de arredondar: o Victor lança à mão
  // olhando o relógio e põe 36 min numa atividade que o Strava gravou como 37,5. Zero e
  // ausente nunca são parecidos com nada — senão toda atividade sem distância (musculacão,
  // ergométrica) casaria com qualquer outra.
  function perto(a, b, tolerancia) {
    if (!a || !b) return false;
    return Math.abs(a - b) <= Math.max(tolerancia, 0.2 * b);
  }

  async function aplicarCaixaEntrada() {
    ultimaChecagemCaixa = Date.now();
    try {
      const snap = await db.collection('caixaEntrada').where('uid', '==', user.uid).get();
      if (!snap || snap.empty) return false;

      // Guarda o que já foi aplicado: se o delete falhar (rede caindo no meio), o documento
      // volta na próxima abertura e sem isso a refeição entraria duas vezes.
      let aplicados;
      try { aplicados = JSON.parse(localStorage.getItem(CAIXA_APLICADOS) || '[]'); } catch { aplicados = []; }
      const vistos = new Set(Array.isArray(aplicados) ? aplicados : []);
      let entraram = 0;

      for (const doc of snap.docs) {
        const d = doc.data() || {};
        const itens = Array.isArray(d.itens) ? d.itens : [];
        if (!vistos.has(doc.id) && d.tipo === 'treino' && d.date) {
          // TREINO (vem do Strava). A DEDUPLICAÇÃO É AQUI, E TEM QUE SER: o agente não lê o
          // diário — é o que torna a caixa de entrada aceitável — então ele não tem como
          // saber o que já está lançado. Deposita candidatos e quem descarta é o app.
          // Por data, porque treino do Strava não carrega o id do registro local.
          const jaTem = Storage.getByDate('treino', d.date).length > 0;
          if (!jaTem) {
            const ex = Array.isArray(d.exercicios) ? d.exercicios : [];
            const salvo = Storage.add('treino', {
              date: d.date,
              exercises: ex,
              notes: d.notas || '',
              duracaoMin: d.duracaoMin || null,
              fcMedia: d.fcMedia || null,
              fcMax: d.fcMax || null,
              // Marca de origem. É ela que delimita o que um depósito de remoção pode
              // apagar: só o que o próprio agente criou, nunca o que o Victor digitou.
              origem: 'strava',
            });
            Storage.add('notificacoes', {
              tipo: 'treinoRecebido',
              titulo: 'Treino do Strava lançado pra você',
              texto: `${d.date} · ${ex.length} ${ex.length === 1 ? 'exercício' : 'exercícios'}`
                + (d.duracaoMin ? ` · ${d.duracaoMin} min` : '')
                + ' · CONFIRA as cargas, o relógio troca nome de exercício',
              criadoEm: Date.now(),
              lida: false,
              desfazer: salvo && salvo.id ? [salvo.id] : [],
              // Sem isto o desfazer tentaria remover de 'alimentacao', apagaria o aviso e
              // deixaria o treino no diário — ou seja, falharia em silêncio.
              desfazerKey: 'treino',
            });
            // O gasto do dia mora numa lista SEPARADA ('gastos'), recalculada por
            // atualizarGastoAuto. Até aqui so a tela de Treino chamava isso, então toda
            // atividade que entrava pela caixa de entrada aparecia na lista e NÃO somava
            // no gasto do dia: o balanço do dia ficava errado, em silêncio.
            if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(d.date);
            entraram++;
          }
          vistos.add(doc.id);
        } else if (!vistos.has(doc.id) && (d.tipo === 'corrida' || d.tipo === 'cardio') && d.date) {
          // CORRIDA E CARDIO (também do Strava). Mesma deduplicação do treino, pelo mesmo
          // motivo: o agente não enxerga o diário. Aqui ela é por data E modalidade, porque
          // pedalar de manhã e correr à tarde no mesmo dia é rotina, não exceção.
          const lista = d.tipo === 'corrida' ? 'corridas' : 'cardio';
          const doDia = Storage.getByDate(lista, d.date);
          // DEDUPLICAÇÃO PELO ID DA ATIVIDADE NO STRAVA, e não por data e modalidade.
          // Tentei por data+modalidade e por duração, e nenhum dos dois serve: o Victor vai
          // e volta de bike no mesmo dia, duas pedaladas de ~37 e ~38 minutos e ~14,8 km
          // cada. Data, modalidade, duração e distância são todas quase iguais — o que
          // separa as duas é serem atividades diferentes, e só o id diz isso.
          //
          // Consequência assumida: se ele lançou a atividade À MÃO, o depósito entra do
          // mesmo jeito e fica duplicado, porque o registro manual não tem id do Strava pra
          // comparar. É o lado certo pra errar — duplicata aparece no sino com botão de
          // desfazer, atividade engolida não aparece em lugar nenhum.
          //
          // Mas duplicata CALADA custa caro: entre 17 e 20/12/2026 três registros entraram
          // duas vezes e inflaram o gasto da semana em ~1.300 kcal sem nenhum sinal. Por isso
          // o depósito agora olha se já há algo PARECIDO lançado à mão no mesmo dia e, se
          // houver, avisa no sino. Continua entrando — engolir segue sendo pior — mas o
          // aviso diz contra o que comparar, pra apagar em dois toques em vez de descobrir
          // pelo balanço no fim do mês.
          const jaTem = d.stravaId
            ? Storage.getAll(lista).some(c => c.stravaId && String(c.stravaId) === String(d.stravaId))
            : doDia.some(c => (lista === 'corridas' || (c.modalidade || '') === (d.modalidade || '')));
          if (!jaTem) {
            const salvo = Storage.add(lista, {
              date: d.date,
              timeMin: d.timeMin || null,
              distanceKm: d.distanceKm || null,
              notes: d.notas || '',
              fcMedia: d.fcMedia || null,
              fcMax: d.fcMax || null,
              order: Date.now(),
              origem: 'strava',
              ...(d.stravaId ? { stravaId: String(d.stravaId) } : {}),
              ...(lista === 'cardio' ? { modalidade: d.modalidade || 'Outro' } : {}),
            });
            const oque = lista === 'corridas' ? 'Corrida' : (d.modalidade || 'Cardio');
            // Só registro SEM id do Strava entra na comparação: só depósito carrega id, e
            // dois depósitos diferentes já foram separados pelo id lá em cima. Logo, ida e
            // volta depositadas no mesmo dia não se acusam.
            const parecidos = doDia.filter(c => !c.stravaId
              && (lista === 'corridas' || (c.modalidade || '') === (d.modalidade || ''))
              && (perto(c.timeMin, d.timeMin, 3) || perto(c.distanceKm, d.distanceKm, 1)));
            Storage.add('notificacoes', {
              tipo: 'treinoRecebido',
              titulo: parecidos.length
                ? 'Atividade do Strava lançada — confira se repetiu'
                : 'Atividade do Strava lançada pra você',
              texto: `${oque} de ${d.date}`
                + (d.distanceKm ? ` · ${d.distanceKm} km` : '')
                + (d.timeMin ? ` · ${Math.round(d.timeMin)} min` : '')
                + (parecidos.length ? ' · PODE SER REPETIDO: já havia '
                    + parecidos.map(c => (c.distanceKm ? `${c.distanceKm} km` : `${Math.round(c.timeMin || 0)} min`)).join(' e ')
                    + ' lançado à mão nesse dia. Se for o mesmo, apague um dos dois.' : ''),
              criadoEm: Date.now(),
              lida: false,
              desfazer: salvo && salvo.id ? [salvo.id] : [],
              desfazerKey: lista,
            });
            // O gasto do dia mora numa lista SEPARADA ('gastos'), recalculada por
            // atualizarGastoAuto. Até aqui so a tela de Treino chamava isso, então toda
            // atividade que entrava pela caixa de entrada aparecia na lista e NÃO somava
            // no gasto do dia: o balanço do dia ficava errado, em silêncio.
            if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(d.date);
            entraram++;
          }
          vistos.add(doc.id);
        } else if (!vistos.has(doc.id) && d.tipo === 'remover' && Array.isArray(d.ids)) {
          // REMOÇÃO. Único caminho em que a caixa de entrada TIRA coisa do diário, e ele
          // existe por um motivo estreito: o robô do Strava duplica contra o que o Victor
          // lançou à mão (a dedup é por id da atividade, e registro manual não tem id), e
          // limpar isso toda semana na mão anula o ganho de automatizar o lançamento.
          //
          // O LIMITE QUE TORNA ISSO ACEITÁVEL: só sai registro que o próprio agente criou,
          // reconhecido por 'origem: strava' ou por ter 'stravaId'. O que o Victor digitou
          // é intocado, e um id que não passa nesse teste é recusado e aparece no aviso —
          // não some calado. Vale reparar no que esse limite garante: tudo que o agente
          // pode apagar, o agente também sabe recriar a partir do Strava, que é leitura e
          // não muda. Nenhum dado único morre aqui, por isso não há desfazer.
          const lista = ['treino', 'corridas', 'cardio'].includes(d.lista) ? d.lista : null;
          if (lista) {
            const saiu = [];
            const recusados = [];
            const datas = new Set();
            d.ids.slice(0, 20).forEach(id => {
              const alvo = Storage.getAll(lista).find(x => x.id === id);
              if (!alvo) { recusados.push(id + ' (não existe)'); return; }
              if (alvo.origem !== 'strava' && !alvo.stravaId) {
                recusados.push(id + ' (lançado à mão, intocado)');
                return;
              }
              if (alvo.date) datas.add(alvo.date);
              Storage.remove(lista, id);
              saiu.push(alvo);
            });
            if (saiu.length || recusados.length) {
              Storage.add('notificacoes', {
                tipo: 'treinoRecebido',
                titulo: saiu.length ? 'Duplicata removida do diário' : 'Remoção recusada',
                texto: (saiu.length
                  ? `${saiu.length} ${saiu.length === 1 ? 'registro saiu' : 'registros saíram'} de ${lista}: `
                    + saiu.map(x => `${x.date}${x.distanceKm ? ' · ' + x.distanceKm + ' km' : ''}`).join(', ')
                  : '')
                  + (recusados.length ? ` · RECUSADO: ${recusados.join('; ')}` : '')
                  + (d.notas ? ` · ${d.notas}` : ''),
                criadoEm: Date.now(),
                lida: false,
                // Sem desfazer de propósito: só sai o que veio do Strava, e o Strava
                // continua lá pra redepositar. Um botão aqui prometeria mais do que faz.
                desfazer: [],
              });
            }
            // O gasto do dia precisa cair junto, senão apagar a duplicata deixaria a
            // caloria dela contando pra sempre — que era exatamente o problema.
            if (typeof atualizarGastoAuto === 'function') datas.forEach(x => atualizarGastoAuto(x));
            if (saiu.length) entraram++;
          }
          vistos.add(doc.id);
        } else if (!vistos.has(doc.id) && itens.length && d.date && d.mealType) {
          const ids = [];
          itens.forEach(it => {
            const salvo = Storage.add('alimentacao', {
              date: d.date, mealType: d.mealType, order: Date.now(), ...it,
            });
            if (salvo && salvo.id) ids.push(salvo.id);
          });
          const kcal = Math.round(itens.reduce((s, i) => s + (Number(i.kcal) || 0), 0));
          Storage.add('notificacoes', {
            tipo: 'refeicaoRecebida',
            titulo: 'Refeição lançada pra você',
            texto: `${d.mealType} de ${d.date} · ${itens.length} ${itens.length === 1 ? 'item' : 'itens'} · ${kcal} kcal`,
            criadoEm: Date.now(),
            lida: false,
            desfazer: ids,
          });
          vistos.add(doc.id);
          entraram++;
        }
        // Apaga mesmo se já estava aplicado: é o que impede o documento de ficar preso
        // na coleção pra sempre depois de uma falha anterior.
        try { await doc.ref.delete(); } catch (e) { console.warn('Não consegui apagar da caixa de entrada', e); }
      }

      // Mantém a lista curta: 200 ids bastam pra cobrir qualquer atraso de exclusão.
      try { localStorage.setItem(CAIXA_APLICADOS, JSON.stringify([...vistos].slice(-200))); } catch {}
      if (entraram > 0) emit();
      return entraram > 0;
    } catch (e) {
      // Regra ainda não publicada, offline, coleção inexistente: nada disso pode derrubar
      // o login. O app segue igual, só sem a caixa de entrada.
      console.warn('Caixa de entrada indisponível', e);
      return false;
    }
  }

  async function aplicarPrescricao() {
    try {
      const s = await db.collection('prescricoes').doc(user.uid).get();
      if (!s || !s.exists) return;
      const d = s.data();
      if (!d) return;
      let mudou = false;

      // Notificações: aplicarPrescricao roda a cada login, e o upsert por nome é idempotente —
      // então "aplicou" não significa "é novo". Pra não renotificar a mesma dieta toda vez que
      // o app abre, cada bloco tem seu próprio carimbo no documento e a gente guarda o último
      // já visto. Só vira notificação quando o carimbo do servidor é mais recente que o local.
      const vistos = JSON.parse(localStorage.getItem('prescricao_vistos') || '{}');
      const novosVistos = { ...vistos };
      const primeiraSync = Object.keys(vistos).length === 0;
      // Aparelho novo (ou navegador limpo) não tem histórico do que já foi visto. Silenciar
      // tudo nesse caso é fácil e errado: um login novo perderia uma dieta enviada minutos
      // atrás. O critério é a idade do conteúdo — avisa do que é recente, e do que é antigo
      // só marca como visto, porque o paciente já conhece.
      const JANELA_AVISO_MS = 3 * 24 * 60 * 60 * 1000;
      function avisar(chave, carimbo, tipo, titulo, texto, extra) {
        if (!carimbo || carimbo <= (vistos[chave] || 0)) return false;
        novosVistos[chave] = carimbo;
        if (primeiraSync && (Date.now() - carimbo) > JANELA_AVISO_MS) return false;
        Storage.add('notificacoes', { tipo, titulo, texto: texto || '', criadoEm: carimbo, lida: false, ...(extra || {}) });
        return true;
      }

      if (d.nome) {
        const dietas = Storage.getAll('dietas_custom');
        const dieta = {
          nome: d.nome, kcal: d.kcal || null, protein: d.protein || null,
          carb: d.carb || null, fat: d.fat || null, fiber: d.fiber || null, fonte: 'nutri',
        };
        const idx = dietas.findIndex(x => (x.nome || '').trim().toLowerCase() === d.nome.trim().toLowerCase());
        if (idx >= 0) { dieta.id = dietas[idx].id; dietas[idx] = dieta; }
        else { dieta.id = Storage.uid(); dietas.push(dieta); }
        localStorage.setItem(Storage.KEYS.dietas_custom, JSON.stringify(dietas));
        // Ativa a dieta prescrita como objetivo atual (o paciente ainda pode trocar depois).
        const perfil = Storage.getPerfil();
        localStorage.setItem('perfil', JSON.stringify({ ...perfil, dietaTemplate: null, metaCustom: null, dietaCustomId: dieta.id }));
        mudou = true;
      }

      // Plano alimentar (refeições) prescrito → vira combos prontos do paciente.
      if (Array.isArray(d.refeicoes) && d.refeicoes.length) {
        const combos = Storage.getAll('combos');
        d.refeicoes.forEach(ref => {
          if (!ref || !ref.nome) return;
          const combo = { nome: ref.nome, horario: ref.horario || null, itens: ref.itens || [], fonte: 'nutri' };
          const j = combos.findIndex(c => (c.nome || '').trim().toLowerCase() === ref.nome.trim().toLowerCase());
          if (j >= 0) { combo.id = combos[j].id; combos[j] = combo; }
          else { combo.id = Storage.uid(); combos.push(combo); }
        });
        localStorage.setItem(Storage.KEYS.combos, JSON.stringify(combos));
        mudou = true;
      }

      // Planos de treino prescritos (A/B/C) → viram planos locais do paciente, mesmo
      // padrão de upsert-por-nome usado acima pras refeições/combos.
      if (Array.isArray(d.planosTreino) && d.planosTreino.length) {
        const planosLocais = Storage.getAll('treino_planos');
        const maxOrdem = planosLocais.reduce((m, p) => Math.max(m, p.ordem || 0), 0);
        d.planosTreino.forEach((tp, i) => {
          if (!tp || !tp.nome) return;
          const plano = { nome: tp.nome, exercises: (tp.exercises || []).map(e => ({ ...e })), fonte: 'nutri' };
          const j = planosLocais.findIndex(x => (x.nome || '').trim().toLowerCase() === tp.nome.trim().toLowerCase());
          if (j >= 0) { plano.id = planosLocais[j].id; plano.ordem = planosLocais[j].ordem; planosLocais[j] = plano; }
          else { plano.id = Storage.uid(); plano.ordem = maxOrdem + i + 1; planosLocais.push(plano); }
          // Sem isso, os exercícios do plano prescrito ficam sem grupo/ilustração pro paciente,
          // já que só existiam dentro do plano enviado, nunca na biblioteca dele.
          if (typeof garantirExercicioNaBiblioteca === 'function') {
            plano.exercises.forEach(e => garantirExercicioNaBiblioteca(e.name));
          }
        });
        localStorage.setItem(Storage.KEYS.treino_planos, JSON.stringify(planosLocais));
        mudou = true;
      }

      // Planos de corrida prescritos — mesmo upsert-por-nome dos planos de musculação, mas
      // em chave própria: corrida não tem série/carga, e sim distância/tempo/protocolo.
      if (Array.isArray(d.planosCorrida) && d.planosCorrida.length) {
        const corridaLocais = Storage.getAll('corrida_planos');
        const maxOrdem = corridaLocais.reduce((m, p) => Math.max(m, p.ordem || 0), 0);
        d.planosCorrida.forEach((cp, i) => {
          if (!cp || !cp.nome) return;
          const plano = {
            nome: cp.nome,
            tipo: cp.tipo || '',
            distanceKm: cp.distanceKm != null ? cp.distanceKm : null,
            timeMin: cp.timeMin != null ? cp.timeMin : null,
            descricao: cp.descricao || '',
            fonte: 'nutri',
          };
          const j = corridaLocais.findIndex(x => (x.nome || '').trim().toLowerCase() === cp.nome.trim().toLowerCase());
          if (j >= 0) { plano.id = corridaLocais[j].id; plano.ordem = corridaLocais[j].ordem; corridaLocais[j] = plano; }
          else { plano.id = Storage.uid(); plano.ordem = maxOrdem + i + 1; corridaLocais.push(plano); }
        });
        localStorage.setItem(Storage.KEYS.corrida_planos, JSON.stringify(corridaLocais));
        mudou = true;
      }

      // Lista de compras (texto livre escrito pela nutri) → fica salva pro paciente ver.
      if (d.listaCompras) {
        localStorage.setItem('lista_compras', JSON.stringify({ texto: d.listaCompras, updatedAt: d.listaComprasUpdatedAt || d.updatedAt || Date.now() }));
        mudou = true;
      }

      // Regras de refeição livre prescritas pela nutri → substituem a config local do
      // paciente (ele ainda pode ajustar depois em Mais → Refeição Livre).
      if (d.refeicaoLivreConfig) {
        localStorage.setItem('refeicaoLivre_config', JSON.stringify(d.refeicaoLivreConfig));
        mudou = true;
      }

      // Medidas aferidas pela nutri na consulta. Este bloco é diferente dos outros: escreve
      // no diário do paciente, não em catálogo. Como aplicarPrescricao roda a cada login,
      // precisa ser idempotente de verdade, senão a mesma aferição vira um ponto novo no
      // gráfico toda vez que o app abre.
      // Casa primeiro por origemId (a mesma aferição, já aplicada antes) e, se não achar,
      // pela data — o app trabalha com uma medida por dia (getByDate('medidas', data)[0]),
      // então uma segunda entrada no mesmo dia bagunçaria histórico e gráficos.
      // Só sobrescreve os campos que a nutri preencheu: o que ela deixou em branco continua
      // sendo o que o paciente já tinha medido.
      if (Array.isArray(d.medidas) && d.medidas.length) {
        const campos = camposDeMedida();
        const locais = Storage.getAll('medidas');
        let mexeu = false;
        let perfilPatch = null;
        // Ordena por data pra que o patch de perfil termine com a aferição mais recente,
        // e não com a última que por acaso estiver no fim do array.
        d.medidas
          .filter(m => m && m.id && m.date)
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .forEach(m => {
            const valores = {};
            campos.forEach(k => { if (m[k] != null) valores[k] = m[k]; });
            if (m.notes) valores.notes = m.notes;
            let i = locais.findIndex(x => x.origemId === m.id);
            if (i < 0) i = locais.findIndex(x => x.date === m.date);
            if (i >= 0) {
              const antes = JSON.stringify(locais[i]);
              locais[i] = { ...locais[i], ...valores, origemId: m.id, fonte: 'nutri' };
              if (JSON.stringify(locais[i]) !== antes) mexeu = true;
            } else {
              locais.push({ id: Storage.uid(), date: m.date, ...valores, origemId: m.id, fonte: 'nutri' });
              mexeu = true;
            }
            // "Já muda o perfil": peso e altura aferidos na consulta valem como dado de
            // cadastro, não só como ponto no gráfico. Altura não é campo de medida (não
            // muda), por isso vem separada no envio.
            if (m.weight != null || m.altura != null) {
              perfilPatch = { ...(perfilPatch || {}) };
              if (m.weight != null) perfilPatch.peso = m.weight;
              if (m.altura != null) perfilPatch.altura = m.altura;
            }
          });
        if (mexeu) {
          localStorage.setItem(Storage.KEYS.medidas, JSON.stringify(locais));
          mudou = true;
        }
        if (perfilPatch) {
          const perfilAtual = Storage.getPerfil();
          const depois = { ...perfilAtual, ...perfilPatch };
          if (JSON.stringify(depois) !== JSON.stringify(perfilAtual)) {
            localStorage.setItem('perfil', JSON.stringify(depois));
            mudou = true;
          }
        }
      }

      // Um aviso por tipo de conteúdo, só quando o carimbo daquele bloco avançou.
      const avisos = [
        ['dieta', d.dietaUpdatedAt, 'dieta', 'Nova dieta recebida', d.nome ? `Meta: ${d.nome}` : ''],
        ['refeicoes', d.refeicoesUpdatedAt, 'plano', 'Novo plano alimentar recebido',
          Array.isArray(d.refeicoes) ? `${d.refeicoes.length} refeição(ões) — veja em Comida → Combos salvos` : ''],
        ['planosTreino', d.planosTreinoUpdatedAt, 'treino', 'Novo plano de treino recebido',
          Array.isArray(d.planosTreino) ? `${d.planosTreino.length} treino(s) — veja em Treino` : ''],
        ['planosCorrida', d.planosCorridaUpdatedAt, 'corrida', 'Novos treinos de corrida recebidos',
          Array.isArray(d.planosCorrida) ? `${d.planosCorrida.length} treino(s) — veja em Treino → Corrida` : ''],
        ['listaCompras', d.listaComprasUpdatedAt, 'lista', 'Nova lista de compras', 'Veja na aba Comida'],
        ['refeicaoLivre', d.refeicaoLivreUpdatedAt, 'refeicaoLivre', 'Regras da refeição livre atualizadas', 'Veja em Mais → Refeição Livre'],
      ];
      avisos.forEach(([chave, carimbo, tipo, titulo, texto]) => {
        if (avisar(chave, carimbo, tipo, titulo, texto)) mudou = true;
      });
      // Medidas ganham atalho pra tela de Medidas (via tipoSolicitacao), porque o aviso
      // "suas medidas foram atualizadas" só serve se der pra conferir de imediato.
      if (Array.isArray(d.medidas) && d.medidas.length) {
        const ultima = d.medidas[d.medidas.length - 1] || {};
        if (avisar('medidas', d.medidasUpdatedAt, 'medidas', 'Suas medidas foram atualizadas',
          ultima.date ? `Aferição de ${ultima.date.split('-').reverse().join('/')}` : '',
          { tipoSolicitacao: 'medidasAferidas' })) mudou = true;
      }

      // Pedidos do profissional (atualizar medidas, mandar foto...). Cada um vira uma
      // notificação própria, identificada pelo id — assim vários pedidos convivem e um
      // pedido antigo não reaparece quando chega um novo.
      if (Array.isArray(d.solicitacoes)) {
        d.solicitacoes.forEach(sol => {
          if (!sol || !sol.id) return;
          if (avisar(`solicitacao:${sol.id}`, sol.criadoEm, 'solicitacao', tituloSolicitacao(sol.tipo), sol.texto, { tipoSolicitacao: sol.tipo })) mudou = true;
        });
      }
      localStorage.setItem('prescricao_vistos', JSON.stringify(novosVistos));

      if (mudou) emit();
    } catch (e) { console.error('Aplicar prescrição falhou', e); }
  }

  // ---- Operações do admin ----
  // Super-admin (dono do app) vê todo mundo; nutri comum só vê quem ela convidou.
  async function listarUsuarios() {
    const query = isSuperFlag ? db.collection('profiles') : db.collection('profiles').where('nutriId', '==', user.uid);
    const snap = await query.get();
    const arr = [];
    snap.forEach(doc => arr.push({ uid: doc.id, ...doc.data() }));
    return arr;
  }
  async function dadosUsuario(uidAlvo) {
    const s = await db.collection('users').doc(uidAlvo).get();
    return s && s.exists ? s.data() : null;
  }
  async function prescricaoDe(uidAlvo) {
    const s = await db.collection('prescricoes').doc(uidAlvo).get();
    return s && s.exists ? s.data() : null;
  }
  async function enviarDieta(uidAlvo, dieta) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { ...dieta, dietaUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  async function enviarPlano(uidAlvo, refeicoes) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { refeicoes, refeicoesUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  async function enviarListaCompras(uidAlvo, texto) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { listaCompras: texto, listaComprasUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  async function enviarTreino(uidAlvo, planosTreino) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { planosTreino, planosTreinoUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  async function enviarCorrida(uidAlvo, planosCorrida) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { planosCorrida, planosCorridaUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  async function enviarRegrasRefeicaoLivre(uidAlvo, config) {
    await db.collection('prescricoes').doc(uidAlvo).set(
      { refeicaoLivreConfig: config, refeicaoLivreUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid }, { merge: true }
    );
  }

  // ---- Pedido do profissional ao paciente ----
  // Até aqui o painel só empurrava conteúdo (dieta, treino, lista). Isto é o inverso: pedir
  // algo de volta — atualizar medidas, mandar fotos, marcar o peso. Vai como lista pra o
  // paciente poder ter mais de um pedido em aberto; o app dele vira cada um em notificação.
  async function enviarSolicitacao(uidAlvo, tipo, texto) {
    const doc = db.collection('prescricoes').doc(uidAlvo);
    const s = await doc.get();
    const atuais = (s.exists && Array.isArray(s.data().solicitacoes)) ? s.data().solicitacoes : [];
    const nova = { id: Storage.uid(), tipo, texto: texto || '', criadoEm: Date.now(), byUid: user.uid };
    await doc.set(
      { solicitacoes: atuais.concat([nova]), solicitacoesUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid },
      { merge: true }
    );
    return nova;
  }

  // ---- Medidas aferidas pela nutri na consulta ----
  // A nutri NÃO escreve em users/{uid}: as regras dão essa escrita só ao dono, e é bom que
  // seja assim — o diário é do paciente. Então a aferição viaja como prescrição e o app DELE
  // aplica no próprio armazenamento, mesmo caminho de dieta/treino/lista.
  // Lista e não campo único (igual solicitacoes): consultas se acumulam, e o id por aferição
  // é o que permite aplicar cada uma exatamente uma vez.
  async function enviarMedidas(uidAlvo, medida) {
    const doc = db.collection('prescricoes').doc(uidAlvo);
    const s = await doc.get();
    const atuais = (s.exists && Array.isArray(s.data().medidas)) ? s.data().medidas : [];
    const nova = { id: Storage.uid(), ...medida, criadoEm: Date.now(), byUid: user.uid };
    await doc.set(
      { medidas: atuais.concat([nova]), medidasUpdatedAt: Date.now(), updatedAt: Date.now(), byUid: user.uid },
      { merge: true }
    );
    return nova;
  }

  // ---- Reatribuição de paciente a uma nutri (só super-admin, permitido nas regras) ----
  async function listarNutris() {
    const snap = await db.collection('admins').get();
    const nutris = [];
    snap.forEach(d => nutris.push({ uid: d.id, ...d.data() }));
    // Enriquece com email/nome do perfil, quando existir.
    for (const n of nutris) {
      try {
        const p = await db.collection('profiles').doc(n.uid).get();
        if (p && p.exists) { n.email = p.data().email || n.email; n.displayName = p.data().displayName || n.nome || n.displayName; }
      } catch (e) { /* segue sem enriquecer */ }
    }
    return nutris;
  }
  async function reatribuirPaciente(uidAlvo, nutriUid) {
    await db.collection('profiles').doc(uidAlvo).set(
      { nutriId: nutriUid, updatedAt: Date.now() }, { merge: true }
    );
  }

  // ---- Promover / remover profissional (só super-admin) ----
  // O papel de nutri é a EXISTÊNCIA do documento admins/{uid}: não há campo de papel,
  // quem tem documento é profissional. Até aqui esse documento só nascia pelo Console do
  // Firebase, então cadastrar uma nutri exigia sair do app. As regras (firestore.rules)
  // é que barram de verdade — o super não mexe no próprio documento, não cria outro
  // super e não altera quem já é super. A UI esconde os mesmos casos, mas por educação:
  // quem manda é a regra.
  async function papelDe(uidAlvo) {
    const s = await db.collection('admins').doc(uidAlvo).get();
    if (!s || !s.exists) return { nutri: false, super: false };
    return { nutri: true, super: !!(s.data() || {}).super };
  }
  // Sem 'super' no payload de propósito: a regra recusa a escrita se o campo vier true,
  // e omitir deixa explícito que este caminho nunca cria dono de app.
  async function promoverNutri(uidAlvo, perfil) {
    const p = perfil || {};
    await db.collection('admins').doc(uidAlvo).set({
      nome: p.displayName || '',
      email: p.email || '',
      criadoEm: Date.now(),
      criadoPor: user.uid,
    });
  }
  async function removerNutri(uidAlvo) {
    await db.collection('admins').doc(uidAlvo).delete();
  }

  // ---- Vídeos de exercício: sugestão (usuário) e aprovação (admin) ----
  // Aplica o vídeo no exercício compartilhado (cria/atualiza), tornando-o global.
  async function aplicarVideoCompartilhado(nome, videoUrl) {
    const q = await db.collection('sharedExercises').where('name', '==', nome).limit(1).get();
    if (!q.empty) await q.docs[0].ref.set({ videoUrl }, { merge: true });
    else await db.collection('sharedExercises').add({ name: nome, videoUrl, addedBy: user.uid });
  }

  // Chamado quando um usuário define/edita o vídeo de um exercício.
  // Admin: aplica direto (vale pra todos). Usuário comum: cria uma sugestão para aprovação.
  async function sugerirVideo(nome, videoUrl) {
    if (!enabled || !user || !db || !nome || !videoUrl) return;
    try {
      if (isAdminFlag) await aplicarVideoCompartilhado(nome, videoUrl);
      else await db.collection('pendingVideos').add({
        exercicio: nome, videoUrl, byUid: user.uid, byEmail: user.email || '', createdAt: Date.now(),
      });
    } catch (e) { console.error('Sugerir vídeo falhou', e); }
  }

  async function listarVideosPendentes() {
    const snap = await db.collection('pendingVideos').get();
    const arr = [];
    snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
    return arr;
  }
  async function aprovarVideoPendente(pendingId, nome, videoUrl) {
    await aplicarVideoCompartilhado(nome, videoUrl);
    await db.collection('pendingVideos').doc(pendingId).delete();
  }
  async function rejeitarVideoPendente(pendingId) {
    await db.collection('pendingVideos').doc(pendingId).delete();
  }

  // ---- Receitas: o paciente só escreve nome + ingredientes em texto livre (não calcula
  // nada). Vai sempre pra uma fila de revisão — quem monta a conta de verdade (ingrediente
  // por ingrediente + peso final) e decide o que entra na biblioteca é o admin/nutri.
  async function aplicarAlimentoCompartilhado(entry) {
    const q = await db.collection('sharedFoods').where('name', '==', entry.name).limit(1).get();
    if (!q.empty) await q.docs[0].ref.set(entry, { merge: true });
    else await db.collection('sharedFoods').add({ ...entry, addedBy: user.uid });
  }

  async function sugerirReceita(nomeReceita, ingredientesTexto) {
    if (!enabled || !user || !db || !nomeReceita) return;
    try {
      await db.collection('pendingRecipes').add({
        nomeReceita, ingredientesTexto: ingredientesTexto || '', byUid: user.uid, byEmail: user.email || '', createdAt: Date.now(),
      });
    } catch (e) { console.error('Sugerir receita falhou', e); }
  }

  async function listarReceitasPendentes() {
    const snap = await db.collection('pendingRecipes').get();
    const arr = [];
    snap.forEach(doc => arr.push({ id: doc.id, ...doc.data() }));
    return arr;
  }
  async function aprovarReceitaPendente(pendingId, entry) {
    await aplicarAlimentoCompartilhado(entry);
    await db.collection('pendingRecipes').doc(pendingId).delete();
  }
  async function rejeitarReceitaPendente(pendingId) {
    await db.collection('pendingRecipes').doc(pendingId).delete();
  }

  return {
    init, wrapStorage, isEnabled, currentUser, getStatus, onChange,
    loginGoogle, loginEmail, signupEmail, logout, push,
    isAdmin, isSuperAdmin, uid, listarUsuarios, dadosUsuario, prescricaoDe, enviarDieta, enviarPlano, enviarTreino, enviarCorrida, enviarListaCompras, enviarSolicitacao, enviarRegrasRefeicaoLivre, enviarMedidas,
    gerarConviteLink, listarNutris, reatribuirPaciente, papelDe, promoverNutri, removerNutri,
    sugerirVideo, listarVideosPendentes, aprovarVideoPendente, rejeitarVideoPendente,
    sugerirReceita, listarReceitasPendentes, aprovarReceitaPendente, rejeitarReceitaPendente,
  };
})();
