const ViewTreino = (() => {
  // Sessão de edição aberta por data (permite mais de um treino no mesmo dia).
  // Valor: { editId: string|null, plano: object|null } — editId=null significa "treino novo".
  const treinoSessaoPorData = new Map();
  // Intervalos dos cronômetros (treino e descanso) — vivem fora do ciclo normal de render pra
  // não travar/reiniciar a cada edição de série; só são limpos quando a tela de treino remonta.
  let cronometroInterval = null;
  let restTimerInterval = null;
  // Qual exercício está descansando e quanto falta: { i, restante }. Fica FORA do DOM porque
  // renderCards() reconstrói os cards a cada série marcada — justo quando o descanso começa.
  // Assim o cronômetro sobrevive ao re-render, e cardHtml pinta o estado certo ao remontar.
  let restState = null;

  // "1m30s", "90s", "2m", "1:30" ou "60" → segundos. O campo de descanso é texto livre,
  // então aceita os formatos que dá pra alguém digitar sem pensar. 0 = não deu pra ler.
  function segundosDoDescanso(txt) {
    if (!txt) return 0;
    const s = String(txt).trim().toLowerCase();
    if (!s) return 0;
    const mmss = s.match(/^(\d+)\s*:\s*([0-5]?\d)$/);
    if (mmss) return Number(mmss[1]) * 60 + Number(mmss[2]);
    let total = 0;
    let achou = false;
    const min = s.match(/(\d+)\s*m/);
    if (min) { total += Number(min[1]) * 60; achou = true; }
    const seg = s.match(/(\d+)\s*s/);
    if (seg) { total += Number(seg[1]); achou = true; }
    if (achou) return total;
    return /^\d+$/.test(s) ? Number(s) : 0;
  }
  function fmtRestante(seg) {
    return `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
  }
  // O Map acima é só memória — se o app recarregar no meio de um treino (celular mata a
  // aba em segundo plano, comum em economia de bateria), ele some e a tela volta pra
  // "escolher treino" mesmo com os exercícios já marcados até ali intactos no Storage.
  // Espelha a sessão ativa no localStorage (só editId + id do plano, não o objeto todo) e
  // restaura no primeiro acesso do dia, pra continuar de onde parou em vez de "encerrar".
  const CHAVE_SESSAO_ATIVA = 'treino_sessao_ativa';
  function _setSessao(date, sessao) {
    // Preserva o inicioTs já existente quando a chamada é só pra re-linkar o editId (ex: primeiro
    // persist() criando a entrada) — sem isso o cronômetro do treino reiniciaria do zero.
    const atual = treinoSessaoPorData.get(date);
    const inicioTs = sessao.inicioTs !== undefined ? sessao.inicioTs : (atual ? atual.inicioTs : null);
    const nova = { ...sessao, inicioTs };
    treinoSessaoPorData.set(date, nova);
    const todas = JSON.parse(localStorage.getItem(CHAVE_SESSAO_ATIVA) || '{}');
    todas[date] = { editId: nova.editId, planoId: nova.plano ? nova.plano.id : null, inicioTs: nova.inicioTs };
    localStorage.setItem(CHAVE_SESSAO_ATIVA, JSON.stringify(todas));
  }
  function _clearSessao(date) {
    treinoSessaoPorData.delete(date);
    const todas = JSON.parse(localStorage.getItem(CHAVE_SESSAO_ATIVA) || '{}');
    delete todas[date];
    localStorage.setItem(CHAVE_SESSAO_ATIVA, JSON.stringify(todas));
  }
  // Restaura a sessão persistida (se houver e ainda não estiver no Map em memória).
  function _sessaoAtiva(date, planos) {
    if (treinoSessaoPorData.has(date)) return treinoSessaoPorData.get(date);
    const todas = JSON.parse(localStorage.getItem(CHAVE_SESSAO_ATIVA) || '{}');
    const salva = todas[date];
    if (!salva) return null;
    const sessao = { editId: salva.editId || null, plano: salva.planoId ? (planos.find(p => p.id === salva.planoId) || null) : null, inicioTs: salva.inicioTs || null };
    treinoSessaoPorData.set(date, sessao);
    return sessao;
  }
  // Histórico de treinos: recolhido por padrão, mostra só os mais recentes até expandir.
  let historicoAberto = false;
  const HISTORICO_RESUMO = 3;

  // Desfazer da exclusão de uma SESSÃO inteira (não de um exercício solto — esse tem a pilha
  // 'removidos' dentro de renderMusculacao).
  //
  // POR QUE EXISTE: em 03/12/2026 o Victor apagou a sessão de treino errada. Os três botões
  // de excluir avisavam "esta ação não pode ser desfeita" e cumpriam à risca: o registro
  // sumia, a lápide entrava, e não havia de onde voltar. As cópias de segurança não salvam
  // esse caso porque só nascem quando a nuvem sobrescreve o diário ou quando se importa um
  // backup — apagar um treino não cria nenhuma. Ele perdeu o treino e teve que relançar na mão.
  //
  // POR QUE NÃO É UMA CÓPIA DE SEGURANÇA: chamar salvarCopiaSeguranca a cada exclusão
  // gravaria o diário INTEIRO no localStorage por causa de um toque, e como só cabem 3 cópias,
  // três exclusões triviais jogariam fora as cópias boas — ficaria pior do que está.
  //
  // FICA EM MEMÓRIA, de propósito, igual à pilha de exercícios: é de uso imediato ("errei o
  // botão"), não um lixo com histórico. Sair da aba ou dar F5 descarta, e isso é intencional —
  // um desfazer que sobrevive a um refresh vira promessa de recuperação que ele não cumpre.
  // Quem precisa de recuperação depois do fato tem o backup .json, que é outro caminho.
  let sessaoApagada = null;

  function guardarParaDesfazer(key, entry, rotulo) {
    if (!entry || !entry.id) return;
    sessaoApagada = { key, entry, rotulo, em: Date.now() };
  }

  function desfazerExclusaoHtml() {
    if (!sessaoApagada) return '';
    return `
      <div class="card" id="undo-sessao" style="display:flex;align-items:center;justify-content:space-between;gap:12px">
        <div>
          <strong>Treino excluído</strong>
          <div class="meta">${Util.escapeHtml(sessaoApagada.rotulo || '')}</div>
        </div>
        <button type="button" class="secondary" id="undo-sessao-btn">↩ Desfazer</button>
      </div>
    `;
  }

  // Ícones inline reutilizados nos cards de exercício
  const ICON_DUMBBELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h12"/><rect x="2.5" y="9" width="3" height="6" rx="1"/><rect x="18.5" y="9" width="3" height="6" rx="1"/><rect x="5.5" y="7" width="2" height="10" rx="1"/><rect x="16.5" y="7" width="2" height="10" rx="1"/></svg>';
  const ICON_REPEAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
  const ICON_WEIGHT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h10l1.2 11a1 1 0 0 1-1 1.1H6.8a1 1 0 0 1-1-1.1L7 8z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>';

  function maxWeightHistorico(name, excludeId) {
    const all = Storage.getAll('treino');
    let max = 0;
    all.forEach(entry => {
      (entry.exercises || []).forEach(ex => {
        if (entry.id === excludeId) return;
        if (ex.name && ex.name.trim().toLowerCase() === name.trim().toLowerCase()) {
          max = Math.max(max, Util.maxPesoExercicio(ex));
        }
      });
    });
    return max;
  }

  // Última carga registrada por série pra um exercício (o treino mais recente até dateISO que
  // tem esse exercício). Usa Util.pesosExercicio, tolerante ao formato antigo (peso único) e
  // novo (por série). Retorna null se nunca foi feito antes.
  function ultimaCargaPorSerie(name, dateISO) {
    if (!name || !name.trim()) return null;
    const all = Storage.getAll('treino').filter(e => e.date <= dateISO).sort((a, b) => b.date.localeCompare(a.date));
    for (const e of all) {
      const ex = (e.exercises || []).find(x => x.name && x.name.trim().toLowerCase() === name.trim().toLowerCase());
      if (!ex) continue;
      const pesos = Util.pesosExercicio(ex);
      if (pesos.length) return pesos;
    }
    return null;
  }

  // Mesma busca da carga, pras repetições feitas. Anda junto com ultimaCargaPorSerie de
  // propósito: quem repete um exercício costuma repetir a série inteira (peso E reps), e ter
  // só metade pré-preenchida obrigava a digitar o resto na mão toda vez.
  function ultimaRepsPorSerie(name, dateISO) {
    if (!name || !name.trim()) return null;
    const all = Storage.getAll('treino').filter(e => e.date <= dateISO).sort((a, b) => b.date.localeCompare(a.date));
    for (const e of all) {
      const ex = (e.exercises || []).find(x => x.name && x.name.trim().toLowerCase() === name.trim().toLowerCase());
      if (!ex) continue;
      const reps = Util.repsFeitasExercicio(ex);
      if (reps.length) return reps;
    }
    return null;
  }

  function melhorPaceHistorico(excludeId) {
    const all = Storage.getAll('corridas').filter(c => c.id !== excludeId && c.distanceKm && c.timeMin);
    if (all.length === 0) return null;
    return Math.min(...all.map(c => c.timeMin / c.distanceKm));
  }

  function render($app, state, api) {
    const TIPO_POR_SUB = { musculacao: 'treino', corrida: 'corridas', cardio: 'cardio' };
    const TITULO_POR_SUB = {
      musculacao: 'Histórico de musculação',
      corrida: 'Histórico de corridas',
      cardio: 'Histórico de cardio',
    };
    const tipoHistorico = TIPO_POR_SUB[state.treinoSub] || 'treino';
    const historico = Util.historicoTreinos().filter(h => h.tipo === tipoHistorico).slice(0, 15);
    const tituloHistorico = TITULO_POR_SUB[state.treinoSub] || TITULO_POR_SUB.musculacao;
    $app.innerHTML = `
      <div class="tabs-sub">
        <button data-sub="musculacao" class="${state.treinoSub === 'musculacao' ? 'active' : ''}">Musculação</button>
        <button data-sub="corrida" class="${state.treinoSub === 'corrida' ? 'active' : ''}">Corrida</button>
        <button data-sub="cardio" class="${state.treinoSub === 'cardio' ? 'active' : ''}">Cardio</button>
      </div>
      ${desfazerExclusaoHtml()}
      <div id="treino-content"></div>
      <div class="card dashboard-section">
        <div class="row" style="align-items:center;justify-content:space-between">
          <h2 style="margin:0">${tituloHistorico}</h2>
          ${historico.length > HISTORICO_RESUMO ? `
            <button type="button" class="link" data-toggle-historico style="font-size:0.8rem">${historicoAberto ? '▲ Minimizar' : `▾ Ver todos (${historico.length})`}</button>
          ` : ''}
        </div>
        ${historico.length === 0 ? '<div class="empty">Nenhum treino registrado ainda</div>' : (historicoAberto ? historico : historico.slice(0, HISTORICO_RESUMO)).map(h => `
          <div class="list-item">
            <div>
              <strong>${Util.fmtDate(h.date)}</strong>
              <div class="meta">${Util.escapeHtml(h.resumo)}</div>
            </div>
            <button class="link" data-del-historico="${h.tipo}:${h.id}" aria-label="Excluir">✕</button>
          </div>
        `).join('')}
      </div>
    `;
    $app.querySelectorAll('[data-sub]').forEach(btn => {
      btn.addEventListener('click', () => { state.treinoSub = btn.dataset.sub; api.render(); });
    });
    const toggleHistoricoBtn = $app.querySelector('[data-toggle-historico]');
    if (toggleHistoricoBtn) {
      toggleHistoricoBtn.addEventListener('click', () => {
        historicoAberto = !historicoAberto;
        api.render();
      });
    }
    const btnUndoSessao = document.getElementById('undo-sessao-btn');
    if (btnUndoSessao) {
      btnUndoSessao.addEventListener('click', () => {
        const alvo = sessaoApagada;
        if (!alvo) return;
        // Limpa ANTES de restaurar: api.render() remonta a tela e leria a faixa de novo. Se o
        // restaurar falhar o registro já está lá (ou nunca saiu), e a faixa some do mesmo jeito.
        sessaoApagada = null;
        Storage.restaurarRegistro(alvo.key, alvo.entry);
        if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(alvo.entry.date);
        api.render();
      });
    }
    $app.querySelectorAll('[data-del-historico]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sep = btn.dataset.delHistorico.indexOf(':');
        const tipo = btn.dataset.delHistorico.slice(0, sep);
        const id = btn.dataset.delHistorico.slice(sep + 1);
        if (!confirm('Excluir este treino do histórico?')) return;
        const item = Storage.getAll(tipo).find(x => x.id === id);
        guardarParaDesfazer(tipo, item, item ? Util.fmtDate(item.date) : '');
        Storage.remove(tipo, id);
        if (item && typeof atualizarGastoAuto === 'function') atualizarGastoAuto(item.date);
        api.render();
      });
    });
    const content = document.getElementById('treino-content');
    if (state.treinoSub === 'musculacao') renderMusculacao(content, state, api);
    else if (state.treinoSub === 'cardio') renderCardio(content, state, api);
    else renderCorrida(content, state, api);
  }

  function renderMusculacao(content, state, api) {
    // A tela remonta inteira (api.render()) bem menos vezes do que os cards re-renderizam sozinhos
    // (renderCards()), então é seguro limpar aqui: não interrompe o cronômetro a cada série marcada.
    if (cronometroInterval) { clearInterval(cronometroInterval); cronometroInterval = null; }
    if (restTimerInterval) { clearInterval(restTimerInterval); restTimerInterval = null; }
    restState = null;
    const todosHoje = Storage.getByDate('treino', state.date);
    // 'let' porque definir o link de vídeo direto do card (data-setvideo) grava na biblioteca
    // e precisa reler — senão o card repintaria com o link antigo até trocar de tela.
    let biblioteca = Storage.getAll('exercicios_biblioteca');
    const planos = Storage.getAll('treino_planos').sort((a, b) => a.ordem - b.ordem);
    const sugerido = Util.planoSugerido();
    const ultimoFeito = Util.ultimoTreinoFeito();
    const sessao = _sessaoAtiva(state.date, planos);

    // Prévia do treino, antes de começar. Sem ela a tela pedia uma decisão ("qual treino você
    // vai fazer?") mostrando só o nome do plano — e nome de plano não diz o que tem dentro.
    //
    // A IMAGEM DO EXERCÍCIO TEM TRÊS NÍVEIS, nesta ordem:
    //
    //   1. miniatura do VÍDEO que o próprio usuário cadastrou — é a que casa com certeza,
    //      porque foi ele que escolheu o vídeo;
    //   2. ilustração do free-exercise-db (domínio público), pelo mapa escrito à mão em
    //      js/data/ilustracoes.js;
    //   3. ícone neutro.
    //
    // O vídeo vem primeiro de propósito: se a pessoa se deu ao trabalho de cadastrar um, é
    // porque aquele é o movimento que ela quer ver. A ilustração cobre os outros 128.
    //
    // O que NÃO existe aqui é busca de imagem na web. Não é excesso de zelo: na montagem do
    // mapa, a sugestão automática para "Abdução de quadril em pé" foi "Cable Hip Adduction",
    // o movimento OPOSTO. Erro de imagem em app de treino é silencioso e a pessoa faz o
    // exercício errado achando que está certo. Por isso o mapa é manual e verificado, e o
    // fallback é não mostrar nada em vez de mostrar qualquer coisa.
    function thumbExercicio(nome) {
      const doLib = biblioteca.find(e => e.name.trim().toLowerCase() === (nome || '').trim().toLowerCase());
      const id = doLib && Util.youtubeEmbedId ? Util.youtubeEmbedId(doLib.videoUrl) : null;
      if (id) return `https://img.youtube.com/vi/${id}/mqdefault.jpg`;
      return typeof ilustracaoExercicio === 'function' ? ilustracaoExercicio(nome) : null;
    }

    function previaHtml(plano) {
      if (!plano) {
        return '<p class="meta" style="margin-top:10px">Treino livre — você monta os exercícios na próxima tela.</p>';
      }
      const exs = plano.exercises || [];
      if (exs.length === 0) {
        return '<p class="meta" style="margin-top:10px">Este plano está sem exercícios.</p>';
      }
      const comVideo = exs.filter(e => thumbExercicio(e.name)).length;
      return `
        <div style="margin-top:12px">
          <div class="meta" style="margin-bottom:6px">${exs.length} exercício${exs.length === 1 ? '' : 's'} neste treino${comVideo < exs.length ? ` · ${exs.length - comVideo} sem imagem` : ''}</div>
          ${exs.map(e => {
            const thumb = thumbExercicio(e.name);
            const serie = [e.sets && e.reps ? `${e.sets}x${e.reps}` : (e.sets || e.reps || ''), e.descanso].filter(Boolean).join(' · ');
            return `
              <div class="row" style="align-items:center;gap:10px;margin-bottom:8px">
                ${thumb
                  ? `<img src="${thumb}" alt="" loading="lazy" style="width:68px;height:38px;object-fit:cover;border-radius:6px;flex:0 0 auto;background:var(--bg-alt)">`
                  : `<div style="width:68px;height:38px;border-radius:6px;flex:0 0 auto;background:var(--bg-alt);display:flex;align-items:center;justify-content:center;font-size:0.9rem;opacity:0.5">🏋️</div>`}
                <div style="flex:1;min-width:0">
                  <div style="font-size:0.88rem">${Util.escapeHtml(e.name || 'Exercício sem nome')}</div>
                  ${serie ? `<div class="meta" style="font-size:0.76rem">${Util.escapeHtml(serie)}</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (!sessao) {
      const planoPromptHtml = `
        <div class="card">
          <h2>${todosHoje.length > 0 ? 'Adicionar outro treino' : 'Treino de hoje'}</h2>
          ${ultimoFeito ? `<p class="meta">Último feito: <strong>${Util.escapeHtml(ultimoFeito.nome)}</strong> em ${Util.fmtDate(ultimoFeito.date)}</p>` : ''}
          ${planos.length > 0 ? `
            <label>Qual treino você vai fazer?</label>
            <select id="prompt-plano-select">
              ${planos.map(p => `<option value="${p.id}" ${sugerido && p.id === sugerido.id ? 'selected' : ''}>${Util.escapeHtml(p.nome)}</option>`).join('')}
              <option value="">Treino livre (sem plano)</option>
            </select>
            ${sugerido ? `<p class="meta" style="margin-top:4px">Sugestão baseada no último treino registrado — troque acima se não for o certo.</p>` : ''}
            <div id="previa-plano">${previaHtml(sugerido)}</div>
          ` : '<p><strong>Treino livre</strong></p>'}
          <button class="primary" id="iniciar-treino" style="width:100%;margin-top:10px">▶ Iniciar treino</button>
          <button class="secondary" id="marcar-rapido" style="width:100%;margin-top:8px">✓ Só marcar que treinei hoje</button>
        </div>
      `;
      content.innerHTML = `
        ${todosHoje.map(t => {
          const planoNome = t.planoId ? (planos.find(p => p.id === t.planoId) || {}).nome : null;
          const nExercicios = (t.exercises || []).length;
          const resumoExercicios = nExercicios === 0 ? 'treino rápido' : `${nExercicios} exercício${nExercicios === 1 ? '' : 's'}`;
          return `
            <div class="card">
              <h2>✅ Treino concluído</h2>
              <p><strong>${planoNome ? Util.escapeHtml(planoNome) : 'Treino livre'}</strong> — ${resumoExercicios}${t.duracaoMin ? ` · ${t.duracaoMin} min` : ''}${resumoFC(t) ? ` · ${resumoFC(t)}` : ''}</p>
              <button class="secondary" data-editar-treino="${t.id}">Editar treino</button>
              <button class="danger-btn" data-delete-treino="${t.id}">Excluir este treino</button>
            </div>
          `;
        }).join('')}
        ${planoPromptHtml}
      `;
      content.querySelectorAll('[data-editar-treino]').forEach(btn => {
        btn.addEventListener('click', () => {
          _setSessao(state.date, { editId: btn.dataset.editarTreino, plano: null });
          api.render();
        });
      });
      content.querySelectorAll('[data-delete-treino]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!confirm('Excluir este treino registrado?')) return;
          const alvo = Storage.getAll('treino').find(x => x.id === btn.dataset.deleteTreino);
          guardarParaDesfazer('treino', alvo, alvo ? Util.fmtDate(alvo.date) : '');
          Storage.remove('treino', btn.dataset.deleteTreino);
          if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(state.date);
          api.render();
        });
      });
      // A prévia acompanha o seletor. Repinta SÓ o bloco dela — api.render() aqui devolveria
      // o seletor pro plano sugerido e desfaria a escolha que a pessoa acabou de fazer.
      const selPlano = document.getElementById('prompt-plano-select');
      if (selPlano) {
        selPlano.addEventListener('change', () => {
          const escolhido = planos.find(p => p.id === selPlano.value) || null;
          const alvo = document.getElementById('previa-plano');
          if (alvo) alvo.innerHTML = previaHtml(escolhido);
        });
      }
      document.getElementById('iniciar-treino').addEventListener('click', () => {
        const sel = document.getElementById('prompt-plano-select');
        const escolhido = sel ? (planos.find(p => p.id === sel.value) || null) : null;
        _setSessao(state.date, { editId: null, plano: escolhido, inicioTs: Date.now() });
        api.render();
      });
      // Registro rápido: pra quem só quer sinalizar "treinei hoje" sem detalhar exercício
      // por exercício (ex: já acompanha o treino em outro app). Sem plano, sem exercícios —
      // conta pra "dias em foco" e histórico igual, só aparece como "treino rápido".
      document.getElementById('marcar-rapido').addEventListener('click', () => {
        Storage.add('treino', { date: state.date, exercises: [] });
        if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(state.date);
        api.render();
      });
      return;
    }

    const existing = sessao.editId ? todosHoje.find(t => t.id === sessao.editId) : null;
    let planoIdAtual = existing ? existing.planoId || null : (sessao.plano ? sessao.plano.id : null);
    const planoParaPrefill = existing ? null : sessao.plano;
    let rows = (existing ? existing.exercises : (planoParaPrefill ? planoParaPrefill.exercises.map(e => ({ ...e })) : [{ name: '', sets: '', reps: '', weight: '', done: [] }])).map(e => ({ ...e }));
    if (rows.length === 0) rows = [{ name: '', sets: '', reps: '', weight: '', done: [] }];
    if (!existing) { seedCargasHistorico(rows); seedRepsHistorico(rows); }
    // Id da entrada sendo editada nesta sessão — começa null se for um treino novo, e passa a
    // apontar pro registro assim que o primeiro persist() o cria.
    let entryId = existing ? existing.id : null;
    // Estado transitório de edição por card (não é persistido)
    const ui = { scheme: {} };
    const expandedVideos = new Set();
    // Pilha de exercícios removidos nesta sessão, pra poder desfazer.
    //
    // O ✕ fica a um toque do campo do nome, no meio do treino, com a mão suada e o celular
    // apoiado em qualquer lugar: errar é fácil. E o erro era DEFINITIVO, porque o persist()
    // reescreve o registro do dia na hora — não havia de onde voltar.
    //
    // Guarda a linha INTEIRA (séries marcadas, pesos, reps feitas) e o índice, então desfazer
    // devolve o exercício no lugar onde estava, com o que já tinha sido feito dele. Pilha e não
    // uma só: quem apaga sem querer costuma apagar mais de um antes de perceber.
    //
    // NÃO vai pro localStorage de propósito: é de uso imediato. Sobreviver ao F5 significaria
    // uma barra de "desfazer" aparecendo em treino de outro dia, oferecendo devolver exercício
    // que a pessoa apagou de propósito semanas atrás.
    const removidos = [];

    content.innerHTML = `
      <datalist id="exercicios-datalist">
        ${biblioteca.map(e => `<option value="${Util.escapeHtml(e.name)}">`).join('')}
      </datalist>
      ${sessao.inicioTs ? `
        <div class="card treino-timer-card">
          <div class="treino-timer-elapsed" id="treino-cronometro">0:00</div>
          <p class="meta" style="margin:2px 0 0;text-align:center">⏱ treino em andamento</p>
        </div>
      ` : ''}
      ${planos.length > 0 ? `
        <div class="card">
          <h2>Treino sugerido hoje</h2>
          ${ultimoFeito ? `<p class="meta">Último feito: <strong>${Util.escapeHtml(ultimoFeito.nome)}</strong> em ${Util.fmtDate(ultimoFeito.date)}</p>` : ''}
          <p><strong>${sugerido ? Util.escapeHtml(sugerido.nome) : '—'}</strong> <span class="meta">(baseado no último treino registrado)</span></p>
          <button class="secondary" id="usar-sugerido" ${!sugerido ? 'disabled' : ''}>Usar este plano</button>
          <label style="margin-top:12px">Ou escolha outro plano</label>
          <select id="escolher-plano">
            <option value="">Nenhum (treino livre)</option>
            ${planos.map(p => `<option value="${p.id}" ${planoIdAtual === p.id ? 'selected' : ''}>${Util.escapeHtml(p.nome)}</option>`).join('')}
          </select>
          ${existing ? `
            <p class="meta" style="font-size:0.7rem;margin-top:4px">⚠️ Trocar o plano acima substitui os exercícios pelo modelo do plano escolhido.</p>
            <label style="margin-top:10px">Rótulo deste treino (não mexe nos exercícios já preenchidos)</label>
            <select id="corrigir-rotulo-plano">
              <option value="">Treino livre</option>
              ${planos.map(p => `<option value="${p.id}" ${planoIdAtual === p.id ? 'selected' : ''}>${Util.escapeHtml(p.nome)}</option>`).join('')}
            </select>
          ` : ''}
        </div>
      ` : ''}
      <div id="ex-cards"></div>
      <button class="secondary" id="add-exercise" style="width:100%;padding:12px;margin-bottom:14px">+ Adicionar exercício</button>
      <div class="card">
        <label>Duração (min) — vem do cronômetro ao finalizar; preencha só pra corrigir</label>
        <input type="number" id="treino-duracao" placeholder="${sessao.inicioTs ? 'automático (cronômetro)' : 'Ex: 50'}" value="${existing && existing.duracaoMin ? existing.duracaoMin : ''}">
        <label class="meta" style="margin-top:4px">Frequência cardíaca <span style="font-weight:400">— opcional, do relógio</span></label>
        <div class="row">
          <div><label class="meta">Média</label><input type="number" id="treino-fcmed" placeholder="—" value="${existing && existing.fcMedia ? existing.fcMedia : ''}"></div>
          <div><label class="meta">Máxima</label><input type="number" id="treino-fcmax" placeholder="—" value="${existing && existing.fcMax ? existing.fcMax : ''}"></div>
          <div><label class="meta">Mínima</label><input type="number" id="treino-fcmin" placeholder="—" value="${existing && existing.fcMin ? existing.fcMin : ''}"></div>
        </div>
        <label>Notas do treino</label>
        <textarea id="treino-notes" placeholder="Sensação, observações...">${Util.escapeHtml(existing ? existing.notes : '')}</textarea>
        <button class="primary" id="save-treino">✅ Finalizar treino</button>
        ${existing ? '<button class="danger-btn" id="delete-treino">Excluir este treino</button>' : ''}
      </div>
    `;

    function grupoDe(name) {
      const d = biblioteca.find(e => e.name.trim().toLowerCase() === (name || '').trim().toLowerCase());
      return d ? d.grupo : '';
    }
    function videoDe(name) {
      const d = biblioteca.find(e => e.name.trim().toLowerCase() === (name || '').trim().toLowerCase());
      return (d && d.videoUrl) || Util.youtubeSearchUrl(name);
    }
    function setsCount(r) { return Math.max(0, Math.min(12, Number(r.sets) || 0)); }
    function ensureDone(r) {
      const n = setsCount(r);
      if (!Array.isArray(r.done)) r.done = [];
      while (r.done.length < n) r.done.push(false);
      if (r.done.length > n) r.done = r.done.slice(0, n);
      return r.done;
    }
    // Peso por série. Na primeira vez que um exercício com peso único antigo (r.weight) é
    // aberto, semeia todas as séries com esse valor em vez de deixar em branco — senão parece
    // que o dado sumiu ao editar um treino já salvo antes dessa funcionalidade existir.
    function ensureWeights(r) {
      const n = setsCount(r);
      if (!Array.isArray(r.weights) || r.weights.length === 0) {
        const seed = r.weight != null && r.weight !== '' ? String(r.weight) : '';
        r.weights = Array.from({ length: n }, () => seed);
      } else {
        while (r.weights.length < n) r.weights.push('');
        if (r.weights.length > n) r.weights = r.weights.slice(0, n);
      }
      return r.weights;
    }

    // Repetições realmente feitas em cada série (o plano diz "8 a 10", mas você pode ter feito 8
    // na primeira e 6 na última). Começa vazia; quem preenche é o seedRepsHistorico logo abaixo,
    // com o que foi feito da última vez. Sem histórico, fica em branco e o placeholder mostra
    // o que foi planejado.
    function ensureRepsFeitas(r) {
      const n = setsCount(r);
      if (!Array.isArray(r.repsFeitas)) r.repsFeitas = [];
      while (r.repsFeitas.length < n) r.repsFeitas.push('');
      if (r.repsFeitas.length > n) r.repsFeitas = r.repsFeitas.slice(0, n);
      return r.repsFeitas;
    }

    // Pré-preenche a carga de cada série com o que foi usado da última vez nesse exercício —
    // só entra em linhas que ainda não têm peso nenhum (não pisa em cima do que o usuário já digitou).
    function seedCargasHistorico(alvoRows) {
      alvoRows.forEach(r => {
        if (!r.name || !r.name.trim()) return;
        const jaTemPeso = (Array.isArray(r.weights) && r.weights.some(w => w != null && w !== '')) || (r.weight != null && r.weight !== '');
        if (jaTemPeso) return;
        const cargas = ultimaCargaPorSerie(r.name, state.date);
        if (!cargas || !cargas.length) return;
        const n = setsCount(r) || cargas.length;
        r.weights = Array.from({ length: n }, (_, j) => String(cargas[j] != null ? cargas[j] : cargas[cargas.length - 1]));
        r.weight = String(Math.max(...cargas));
      });
    }

    // Mesma ideia da carga, pras repetições: cada série já vem com o que foi feito da última
    // vez nesse exercício. Só entra em linha que ainda não tem NENHUMA rep preenchida, pra
    // não pisar no que a pessoa acabou de digitar.
    // Série a mais do que tinha no histórico repete a última — é o palpite menos errado, e
    // é o mesmo critério da carga.
    function seedRepsHistorico(alvoRows) {
      alvoRows.forEach(r => {
        if (!r.name || !r.name.trim()) return;
        if (Array.isArray(r.repsFeitas) && r.repsFeitas.some(v => v != null && v !== '')) return;
        const reps = ultimaRepsPorSerie(r.name, state.date);
        if (!reps || !reps.length) return;
        const n = setsCount(r) || reps.length;
        r.repsFeitas = Array.from({ length: n }, (_, j) => String(reps[j] != null ? reps[j] : reps[reps.length - 1]));
      });
    }

    // Minutos já decorridos no cronômetro do treino (null se não há cronômetro rodando).
    function minutosCronometro() {
      if (!sessao || !sessao.inicioTs) return null;
      const mins = Math.round((Date.now() - sessao.inicioTs) / 60000);
      return mins > 0 ? mins : null;
    }

    function persist({ finalizando = false } = {}) {
      const cleaned = rows
        .filter(r => r.name && r.name.trim() !== '')
        .map(r => ({ name: r.name.trim(), sets: r.sets, reps: r.reps, weight: r.weight, weights: Array.isArray(r.weights) ? r.weights : [], repsFeitas: Array.isArray(r.repsFeitas) ? r.repsFeitas : [], descanso: r.descanso || '', obs: r.obs || '', done: Array.isArray(r.done) ? r.done : [] }));
      const notesEl = document.getElementById('treino-notes');
      const notes = notesEl ? notesEl.value.trim() : (existing ? existing.notes : '');
      const durEl = document.getElementById('treino-duracao');
      let duracaoMin = durEl ? (Number(durEl.value) || null) : (existing ? existing.duracaoMin : null);
      // Ao finalizar, o cronômetro já sabe quanto o treino durou — não faz sentido pedir pra
      // digitar de novo. Só entra quando o campo está vazio, pra respeitar correção manual.
      if (finalizando && !duracaoMin) duracaoMin = minutosCronometro();
      if (entryId) {
        Storage.update('treino', entryId, { exercises: cleaned, notes, planoId: planoIdAtual, duracaoMin, ...lerFC('treino') });
      } else if (cleaned.length) {
        const novo = Storage.add('treino', { date: state.date, exercises: cleaned, notes, planoId: planoIdAtual, duracaoMin, ...lerFC('treino') });
        entryId = novo.id;
        // Sem isso, um refresh antes daqui nunca sabe que essa entrada já existe: a sessão
        // restaurada volta pro template do plano (perdendo as cargas já digitadas) e o próximo
        // persist() cria OUTRA entrada nova — é assim que viravam 2-3 históricos duplicados.
        _setSessao(state.date, { editId: entryId, plano: null });
      }
      if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(state.date);
    }

    // Data desde a qual o peso atual do exercício se mantém (igual à referência "Desde ...")
    function weightSince(name, w) {
      if (!w || !name.trim()) return null;
      const all = Storage.getAll('treino').filter(e => e.date <= state.date).sort((a, b) => b.date.localeCompare(a.date));
      let since = state.date;
      for (const e of all) {
        const ex = (e.exercises || []).find(x => x.name && x.name.trim().toLowerCase() === name.trim().toLowerCase() && Util.maxPesoExercicio(x) > 0);
        if (!ex) continue;
        if (Util.maxPesoExercicio(ex) === Number(w)) since = e.date;
        else break;
      }
      return since;
    }

    const cardsEl = document.getElementById('ex-cards');

    function cardHtml(r, i) {
      ensureDone(r);
      ensureWeights(r);
      ensureRepsFeitas(r);
      const grupo = grupoDe(r.name);
      const n = setsCount(r);
      const nameFilled = r.name && r.name.trim() !== '';
      const maxHist = nameFilled ? maxWeightHistorico(r.name, entryId) : 0;
      const bestWeight = Util.maxPesoExercicio(r);
      const isPR = bestWeight > 0 && nameFilled && bestWeight > maxHist && maxHist > 0;
      const since = weightSince(r.name, bestWeight);

      const schemeBlock = ui.scheme[i]
        ? `<div class="ex-scheme-edit">
             <div class="ex-scheme-edit-top">
               <input type="number" class="ex-sets-input" placeholder="Séries" value="${Util.escapeHtml(r.sets)}">
               <span>x</span>
               <input type="text" class="ex-reps-input" placeholder="8 a 10" value="${Util.escapeHtml(r.reps)}">
             </div>
             <input type="text" class="ex-descanso-input" placeholder="Descanso (ex: 1m30s)" value="${Util.escapeHtml(r.descanso || '')}">
             <input type="text" class="ex-obs-input" placeholder="Observação (ex: 1ª série aquecimento)" value="${Util.escapeHtml(r.obs || '')}">
             <button class="ex-scheme-ok" data-scheme-ok="${i}">OK</button>
           </div>`
        : `<button class="ex-scheme-pill" data-scheme="${i}">
             ${ICON_REPEAT}
             <span>${(r.sets || r.reps) ? `${Util.escapeHtml(r.sets || '?')}x${Util.escapeHtml(r.reps || '?')}` : 'Definir séries e reps'}</span>
             ${r.descanso ? `<span class="ex-rest">⏱ ${Util.escapeHtml(r.descanso)}</span>` : ''}
           </button>`;

      const setsBlock = n > 0
        ? `<div class="ex-series">
             ${Array.from({ length: n }).map((_, j) => `
               <div class="ex-serie-row">
                 <button class="ex-serie ${r.done[j] ? 'done' : ''}" data-serie="${i}-${j}">${r.done[j] ? '✓ ' : ''}Série ${j + 1}</button>
                 <input type="number" step="0.5" class="ex-serie-weight" placeholder="kg" data-serie-weight="${i}-${j}" value="${Util.escapeHtml(r.weights[j] || '')}">
                 <input type="number" class="ex-serie-reps" placeholder="${r.reps ? Util.escapeHtml(r.reps) : 'reps'}" data-serie-reps="${i}-${j}" value="${Util.escapeHtml(r.repsFeitas[j] || '')}">
               </div>
             `).join('')}
           </div>`
        : '';

      const weightSummaryBlock = `
        <div class="ex-weight-row">
          <div class="ex-weight-box">
            <div class="ex-weight-val">${ICON_WEIGHT}<span>${bestWeight > 0 ? `${bestWeight} kg` : '— kg'} · melhor série</span>${isPR ? '<span class="badge pr">🏆 PR</span>' : ''}</div>
            ${since && bestWeight > 0 ? `<div class="ex-weight-since">Desde ${Util.fmtDate(since)}</div>` : ''}
          </div>
        </div>
      `;

      // Descanso do próprio exercício: usa o tempo já definido no card (r.descanso). Sem tempo
      // definido, cai nos presets — assim quem não configurou nada não fica sem cronômetro.
      // Os dois estados (parado/rodando) são sempre renderizados e alternados por display, então
      // um renderCards() disparado por outra coisa não perde o cronômetro em andamento.
      const restSegs = segundosDoDescanso(r.descanso);
      const restAtivo = !!(restState && restState.i === i);
      const restLabel = restAtivo
        ? fmtRestante(restState.restante)
        : (restSegs > 0 ? `⏱ ${Util.escapeHtml(r.descanso)}` : '⏱ descanso');
      const restBlock = `
        <div class="ex-rest-timer${restAtivo ? ' ativo' : ''}" data-rest-wrap="${i}">
          <span class="ex-rest-display" data-rest-display="${i}">${restLabel}</span>
          <span class="ex-rest-controls" data-rest-controls="${i}"${restAtivo ? ' style="display:none"' : ''}>
            ${restSegs > 0
              ? `<button type="button" class="ex-rest-start" data-rest-start="${i}" data-rest-segs="${restSegs}">Descansar</button>`
              : [30, 60, 90, 120].map(s => `<button type="button" class="ex-rest-preset" data-rest-start="${i}" data-rest-segs="${s}">${s}s</button>`).join('')}
          </span>
          <button type="button" class="ex-rest-stop" data-rest-stop="${i}"${restAtivo ? '' : ' style="display:none"'}>Parar</button>
        </div>
      `;

      const musculoImg = GRUPO_ICONE_PATH[grupo];
      const thumbConteudo = musculoImg
        ? `<img src="${musculoImg}" alt="${Util.escapeHtml(grupo)}" class="ex-thumb-img">`
        : ICON_DUMBBELL;

      return `
        <div class="ex-card" data-i="${i}">
          <div class="ex-card-head">
            <span class="ex-thumb">${thumbConteudo}${nameFilled ? '<span class="ex-thumb-play">▶</span>' : ''}</span>
            <div class="ex-head-main">
              <input class="ex-name-input" list="exercicios-datalist" placeholder="Nome do exercício" value="${Util.escapeHtml(r.name)}">
              <div class="ex-grupo">${grupo ? Util.escapeHtml(grupo) : (nameFilled ? '' : 'Toque para nomear')}</div>
            </div>
            <button class="ex-remove" data-remove="${i}" aria-label="Remover">✕</button>
          </div>
          ${schemeBlock}
          ${setsBlock}
          ${restBlock}
          ${weightSummaryBlock}
          ${r.obs ? `<div class="ex-obs">📝 ${Util.escapeHtml(r.obs)}</div>` : ''}
          ${nameFilled ? videoBlock(r, i) : ''}
        </div>
      `;
    }

    // Player embutido do YouTube quando há link específico; senão, link de busca externo.
    //
    // O botão de definir/trocar link fica AQUI, no card do exercício, e não só na biblioteca:
    // achar o vídeo certo acontece na hora de executar o movimento, e obrigar a sair do treino,
    // abrir Mais, achar o exercício na lista e voltar é atrito no meio da série. Grava na
    // biblioteca do mesmo jeito (é lá que mora videoUrl), só muda de onde se chega nele.
    function videoBlock(r, i) {
      const doLib = biblioteca.find(e => e.name.trim().toLowerCase() === r.name.trim().toLowerCase());
      const videoUrl = doLib && doLib.videoUrl;
      const embedId = Util.youtubeEmbedId ? Util.youtubeEmbedId(videoUrl) : null;
      const setBtn = `<button type="button" class="ex-video-link" data-setvideo="${i}" style="color:var(--text-muted);margin-left:14px">${videoUrl ? 'trocar link' : 'definir link'}</button>`;
      if (embedId) {
        const isOpen = expandedVideos.has(i);
        return `
          <button type="button" class="ex-video-link" data-togglevideo="${i}">${isOpen ? '▲ Ocultar vídeo' : '▶ Ver vídeo do exercício'}</button>${setBtn}
          ${isOpen ? `<div class="ex-video-embed"><iframe width="100%" height="100%" src="https://www.youtube.com/embed/${embedId}" title="Vídeo do exercício" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : ''}
        `;
      }
      const url = videoUrl || Util.youtubeSearchUrl(r.name);
      return `<a href="${url}" target="_blank" rel="noopener" class="ex-video-link">▶ Ver vídeo do exercício${videoUrl ? '' : ' (busca automática)'}</a>${setBtn}`;
    }

    function syncNames() {
      cardsEl.querySelectorAll('.ex-card').forEach(card => {
        const i = Number(card.dataset.i);
        const inp = card.querySelector('.ex-name-input');
        if (inp && rows[i]) rows[i].name = inp.value;
      });
    }

    // Barra de desfazer, acima dos cards. Só aparece depois de remover algo e some ao desfazer
    // tudo — no fluxo normal do treino ela não existe e não ocupa espaço.
    function desfazerHtml() {
      if (!removidos.length) return '';
      const n = removidos.length;
      const ultimo = removidos[n - 1].row.name;
      const texto = n === 1
        ? `Removido: <strong>${Util.escapeHtml(ultimo)}</strong>`
        : `${n} removidos · último: <strong>${Util.escapeHtml(ultimo)}</strong>`;
      return `
        <div class="ex-undo">
          <span>${texto}</span>
          <button type="button" id="ex-undo-btn">Desfazer</button>
        </div>
      `;
    }

    // "Do plano X, não estão na lista: [+ Mesa Flexora] [+ Cadeira Extensora]"
    //
    // O desfazer resolve o engano enquanto ele está fresco. Isto resolve a pergunta que vem
    // depois — "eu nem sei quais eram" — e resolve melhor, porque não depende de lembrar nada:
    // sai da comparação entre o plano de onde o treino veio e o que está na tela agora.
    // Sobrevive ao F5, ao fechar o app e ao dia seguinte, coisa que a pilha de desfazer não faz.
    //
    // Serve pra mais do que o acidente: mostra o que ainda falta fazer da ficha.
    // Texto neutro de propósito ("não estão na lista", não "você esqueceu"): pular exercício
    // de propósito é normal, e o app não tem como saber a diferença.
    function planoDaSessao() {
      return planoIdAtual ? planos.find(p => p.id === planoIdAtual) : null;
    }

    function exerciciosFaltando() {
      const plano = planoDaSessao();
      if (!plano || !Array.isArray(plano.exercises)) return [];
      const naLista = new Set(rows.map(r => (r.name || '').trim().toLowerCase()).filter(Boolean));
      return plano.exercises.filter(e => e.name && !naLista.has(e.name.trim().toLowerCase()));
    }

    function faltandoHtml() {
      const faltando = exerciciosFaltando();
      if (!faltando.length) return '';
      const plano = planoDaSessao();
      return `
        <div class="ex-faltando">
          <div class="meta">Do plano <strong>${Util.escapeHtml(plano.nome)}</strong>, ${faltando.length === 1 ? 'não está na lista' : 'não estão na lista'}:</div>
          <div class="ex-faltando-chips">
            ${faltando.map(e => `<button type="button" class="ex-faltando-chip" data-readd="${Util.escapeHtml(e.name)}">+ ${Util.escapeHtml(e.name)}</button>`).join('')}
          </div>
        </div>
      `;
    }

    function renderCards() {
      cardsEl.innerHTML = desfazerHtml() + rows.map((r, i) => cardHtml(r, i)).join('') + faltandoHtml();
      bindCards();
    }

    function bindCards() {
      cardsEl.querySelectorAll('.ex-name-input').forEach(inp => {
        // Ao digitar/trocar o nome, já traz a carga da última vez que esse exercício foi feito
        // (por nome, independente do plano) — antes isso só acontecia ao carregar um plano,
        // então exercício adicionado na mão vinha sempre sem peso.
        inp.addEventListener('change', () => { syncNames(); seedCargasHistorico(rows); seedRepsHistorico(rows); persist(); renderCards(); });
      });
      cardsEl.querySelectorAll('[data-remove]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          const i = Number(btn.dataset.remove);
          const removida = rows[i];
          rows.splice(i, 1);
          // A lista nunca fica sem nenhum card: sem isso a tela de treino ficaria vazia, sem
          // nem um campo pra começar de novo.
          let placeholder = false;
          if (rows.length === 0) {
            rows.push({ name: '', sets: '', reps: '', weight: '', done: [] });
            placeholder = true;
          }
          // Linha sem nome não entra na pilha: não há o que oferecer de volta, e a barra de
          // desfazer apareceria dizendo "Removido:" sem nada.
          if (removida && removida.name && removida.name.trim() !== '') {
            removidos.push({ i, row: removida, placeholder });
          }
          persist();
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-readd]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          const plano = planoDaSessao();
          if (!plano) return;
          const doPlano = plano.exercises.find(e => e.name === btn.dataset.readd);
          if (!doPlano) return;
          // Volta com séries/reps/descanso do plano, mas SEM o que foi marcado — o que já
          // tinha sido feito nele morreu com a remoção, e inventar série marcada seria pior
          // do que vir em branco.
          const nova = { ...doPlano, done: [], weights: [], repsFeitas: [] };
          // Entra na posição que tem no plano: a ordem da ficha é a ordem de executar.
          const ordem = plano.exercises.map(e => (e.name || '').trim().toLowerCase());
          const meu = ordem.indexOf((doPlano.name || '').trim().toLowerCase());
          let pos = rows.length;
          for (let k = 0; k < rows.length; k++) {
            // -1 é exercício que não está no plano (adicionado na mão): não manda na ordem.
            const idx = ordem.indexOf((rows[k].name || '').trim().toLowerCase());
            if (idx > meu) { pos = k; break; }
          }
          rows.splice(pos, 0, nova);
          // Card em branco sobrando depois de preencher a lista só estorva.
          const vazia = rows.findIndex((r, idx) => idx !== pos && !(r.name || '').trim());
          if (vazia >= 0 && rows.length > 1) rows.splice(vazia, 1);
          seedCargasHistorico(rows);
          seedRepsHistorico(rows);
          persist();
          renderCards();
        });
      });
      const undoBtn = document.getElementById('ex-undo-btn');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => {
          syncNames();
          const ult = removidos.pop();
          if (!ult) return;
          // Se a remoção tinha esvaziado a lista, a linha em branco que entrou no lugar é
          // descartada em vez de sobrar embaixo do exercício que está voltando.
          if (ult.placeholder && rows.length === 1 && !(rows[0].name || '').trim()) {
            rows = [ult.row];
          } else {
            // Volta pro índice de origem; se outras remoções encurtaram a lista, entra no fim.
            rows.splice(Math.min(ult.i, rows.length), 0, ult.row);
          }
          persist();
          renderCards();
        });
      }
      cardsEl.querySelectorAll('[data-scheme]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          ui.scheme[Number(btn.dataset.scheme)] = true;
          renderCards();
          const card = cardsEl.querySelector(`.ex-card[data-i="${btn.dataset.scheme}"]`);
          const f = card && card.querySelector('.ex-sets-input');
          if (f) f.focus();
        });
      });
      cardsEl.querySelectorAll('[data-scheme-ok]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          const i = Number(btn.dataset.schemeOk);
          const card = cardsEl.querySelector(`.ex-card[data-i="${i}"]`);
          rows[i].sets = card.querySelector('.ex-sets-input').value;
          rows[i].reps = card.querySelector('.ex-reps-input').value;
          rows[i].descanso = card.querySelector('.ex-descanso-input').value;
          rows[i].obs = card.querySelector('.ex-obs-input').value;
          ensureDone(rows[i]);
          ensureWeights(rows[i]);
          ui.scheme[i] = false;
          persist();
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-serie]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          const [i, j] = btn.dataset.serie.split('-').map(Number);
          ensureDone(rows[i]);
          rows[i].done[j] = !rows[i].done[j];
          persist();
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-rest-start]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          iniciarRest(Number(btn.dataset.restStart), Number(btn.dataset.restSegs));
        });
      });
      cardsEl.querySelectorAll('[data-rest-stop]').forEach(btn => {
        btn.addEventListener('click', () => { syncNames(); pararRest(); });
      });
      cardsEl.querySelectorAll('[data-serie-weight]').forEach(inp => {
        inp.addEventListener('change', () => {
          syncNames();
          const [i, j] = inp.dataset.serieWeight.split('-').map(Number);
          ensureWeights(rows[i]);
          rows[i].weights[j] = inp.value;
          rows[i].weight = String(Util.maxPesoExercicio(rows[i]) || '');
          persist();
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-serie-reps]').forEach(inp => {
        inp.addEventListener('change', () => {
          syncNames();
          const [i, j] = inp.dataset.serieReps.split('-').map(Number);
          ensureRepsFeitas(rows[i]);
          rows[i].repsFeitas[j] = inp.value;
          persist();
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-togglevideo]').forEach(btn => {
        btn.addEventListener('click', () => {
          syncNames();
          const i = Number(btn.dataset.togglevideo);
          if (expandedVideos.has(i)) expandedVideos.delete(i); else expandedVideos.add(i);
          renderCards();
        });
      });
      cardsEl.querySelectorAll('[data-setvideo]').forEach(btn => {
        btn.addEventListener('click', () => {
          // syncNames ANTES de qualquer coisa: o nome pode ter sido digitado e ainda não estar
          // em rows, e é por ele que se acha o exercício na biblioteca.
          syncNames();
          const i = Number(btn.dataset.setvideo);
          const nome = (rows[i] && rows[i].name || '').trim();
          if (!nome) { alert('Dê um nome ao exercício antes de definir o vídeo.'); return; }
          const doLib = biblioteca.find(e => e.name.trim().toLowerCase() === nome.toLowerCase());
          const novo = prompt(`Link do vídeo de "${nome}" (em branco volta para a busca automática do YouTube):`, (doLib && doLib.videoUrl) || '');
          if (novo === null) return;
          const link = novo.trim();
          if (doLib) {
            Storage.update('exercicios_biblioteca', doLib.id, { videoUrl: link });
          } else if (link) {
            // Exercício digitado na mão e ainda fora da biblioteca: cria a entrada, senão o link
            // não teria onde morar e se perderia ao sair da tela. Grupo e equipamento ficam em
            // branco pra preencher depois — o que importa agora é não perder o link.
            Storage.add('exercicios_biblioteca', { name: nome, grupo: '', equipamento: '', videoUrl: link, custom: true });
          } else {
            return;   // sem link e fora da biblioteca: não há o que gravar
          }
          if (link && typeof Cloud !== 'undefined' && Cloud.isEnabled() && Cloud.sugerirVideo) Cloud.sugerirVideo(nome, link);
          biblioteca = Storage.getAll('exercicios_biblioteca');
          renderCards();   // NUNCA api.render(): apagaria as séries já marcadas nesta tela
        });
      });
    }

    function aplicarPlano(plano) {
      if (!plano) return;
      planoIdAtual = plano.id;
      rows = (plano.exercises || []).map(e => ({ ...e, done: [], weights: [], repsFeitas: [] }));
      if (rows.length === 0) rows.push({ name: '', sets: '', reps: '', weight: '', done: [] });
      seedCargasHistorico(rows);
      seedRepsHistorico(rows);
      persist();
      renderCards();
    }

    if (planos.length > 0) {
      document.getElementById('usar-sugerido').addEventListener('click', () => aplicarPlano(sugerido));
      document.getElementById('escolher-plano').addEventListener('change', e => {
        const plano = planos.find(p => p.id === e.target.value);
        if (plano) aplicarPlano(plano);
        else { planoIdAtual = null; persist(); }
      });
      const corrigirRotulo = document.getElementById('corrigir-rotulo-plano');
      if (corrigirRotulo) {
        corrigirRotulo.addEventListener('change', e => {
          planoIdAtual = e.target.value || null;
          persist();
        });
      }
    }

    document.getElementById('add-exercise').addEventListener('click', () => {
      syncNames();
      rows.push({ name: '', sets: '', reps: '', weight: '', done: [] });
      renderCards();
    });

    document.getElementById('save-treino').addEventListener('click', () => {
      syncNames();
      const cleaned = rows.filter(r => r.name && r.name.trim() !== '');
      if (cleaned.length === 0) { alert('Adicione pelo menos um exercício antes de finalizar.'); return; }
      const durEl = document.getElementById('treino-duracao');
      const duracaoFinal = (durEl && Number(durEl.value)) || minutosCronometro();
      persist({ finalizando: true });
      atualizarGastoAuto(state.date);
      _clearSessao(state.date);
      alert(duracaoFinal ? `Treino concluído! 💪 ${duracaoFinal} min` : 'Treino concluído! 💪');
      api.render();
    });

    const btnDelete = document.getElementById('delete-treino');
    if (btnDelete) {
      btnDelete.addEventListener('click', () => {
        if (!entryId) { api.render(); return; }
        if (!confirm('Excluir o treino registrado neste dia?')) return;
        const alvo = Storage.getAll('treino').find(x => x.id === entryId);
        guardarParaDesfazer('treino', alvo, alvo ? Util.fmtDate(alvo.date) : '');
        Storage.remove('treino', entryId);
        if (typeof atualizarGastoAuto === 'function') atualizarGastoAuto(state.date);
        _clearSessao(state.date);
        api.render();
      });
    }

    // Cronômetro do treino: conta desde sessao.inicioTs, sobrevive a refresh (inicioTs vem do
    // localStorage) e não é reiniciado pelos re-renders de renderCards() porque vive fora do #ex-cards.
    if (sessao.inicioTs) {
      const elCronometro = document.getElementById('treino-cronometro');
      const elDuracao = document.getElementById('treino-duracao');
      function tickCronometro() {
        const segs = Math.max(0, Math.floor((Date.now() - sessao.inicioTs) / 1000));
        const h = Math.floor(segs / 3600);
        const m = Math.floor((segs % 3600) / 60);
        const s = segs % 60;
        const txt = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
        if (elCronometro) elCronometro.textContent = txt;
        // Mostra no campo de duração o valor que será gravado sozinho, pra ficar claro que
        // não precisa digitar nada (só sobrescreve o placeholder, nunca o que o usuário digitou).
        if (elDuracao && !elDuracao.value) {
          const mins = Math.round(segs / 60);
          elDuracao.placeholder = mins > 0 ? `${mins} min (do cronômetro)` : 'automático (cronômetro)';
        }
      }
      tickCronometro();
      cronometroInterval = setInterval(tickCronometro, 1000);
    }

    // Cronômetro de descanso por exercício. Um só roda de cada vez — descanso é físico, não dá
    // pra descansar de dois exercícios ao mesmo tempo; começar num card cancela o outro.
    // Só quem dispara por toque (iniciar/parar) chama renderCards(); quando o tempo zera sozinho
    // a troca é feita direto no DOM, pra não apagar um peso que esteja sendo digitado na hora.
    function limparRestInterval() {
      if (restTimerInterval) { clearInterval(restTimerInterval); restTimerInterval = null; }
    }
    function tickRest() {
      if (!restState) return;
      const disp = cardsEl.querySelector(`[data-rest-display="${restState.i}"]`);
      if (disp) disp.textContent = fmtRestante(restState.restante);
      if (restState.restante === 0) {
        const i = restState.i;
        limparRestInterval();
        restState = null;
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        const wrap = cardsEl.querySelector(`[data-rest-wrap="${i}"]`);
        if (wrap) {
          wrap.classList.remove('ativo');
          const d = wrap.querySelector('[data-rest-display]');
          const ctr = wrap.querySelector('[data-rest-controls]');
          const stop = wrap.querySelector('[data-rest-stop]');
          if (d) d.textContent = '🔔 acabou!';
          if (ctr) ctr.style.display = '';
          if (stop) stop.style.display = 'none';
        }
        return;
      }
      restState.restante--;
    }
    function iniciarRest(i, segundos) {
      limparRestInterval();
      restState = { i, restante: segundos };
      renderCards();
      tickRest();
      restTimerInterval = setInterval(tickRest, 1000);
    }
    function pararRest() {
      limparRestInterval();
      restState = null;
      renderCards();
    }

    renderCards();
  }

  // Cardio avulso — bike enquanto espera, esteira, elíptico, escada. Nasceu de um caso real:
  // pedalar depois da musculação não tinha onde ser lançado, e virava treino que aconteceu e
  // não existe no diário.
  //
  // Fica em sub-aba e não em tela própria porque é registro diário: a regra do projeto é que
  // comida, treino e peso saem em 2 toques e navegação ali só adiciona atrito. A distância é
  // opcional de propósito — na ergométrica muita gente não olha, e o gasto sai do tempo e da
  // modalidade de qualquer jeito.
  const CARDIO_MODALIDADES = [
    'Bicicleta ergométrica', 'Bicicleta (rua)', 'Elíptico',
    'Esteira (caminhada)', 'Escada / simulador', 'Remo', 'Outro',
  ];

  function renderCardio(content, state, api) {
    const itens = Storage.getByDate('cardio', state.date).sort((a, b) => (a.order || 0) - (b.order || 0));
    // Repete a última modalidade usada: quem pedala enquanto espera pedala sempre a mesma coisa.
    const todos = Storage.getAll('cardio').sort((a, b) => (b.order || 0) - (a.order || 0));
    const ultima = todos.length > 0 ? todos[0].modalidade : CARDIO_MODALIDADES[0];

    content.innerHTML = `
      <div class="card">
        <h2>Registrar cardio</h2>
        <label>Modalidade</label>
        <select id="cardio-mod">
          ${CARDIO_MODALIDADES.map(m => `<option value="${Util.escapeHtml(m)}" ${m === ultima ? 'selected' : ''}>${Util.escapeHtml(m)}</option>`).join('')}
        </select>
        <div class="row">
          <div>
            <label>Tempo (minutos)</label>
            <input type="number" step="1" id="cardio-time" placeholder="20">
          </div>
          <div>
            <label>Distância (km) <span class="meta">opcional</span></label>
            <input type="number" step="0.01" id="cardio-dist" placeholder="—">
          </div>
        </div>
        <label class="meta" style="margin-top:4px">Frequência cardíaca <span style="font-weight:400">— opcional, do relógio</span></label>
        <div class="row">
          <div><label class="meta">Média</label><input type="number" id="cardio-fcmed" placeholder="—" value=""></div>
          <div><label class="meta">Máxima</label><input type="number" id="cardio-fcmax" placeholder="—" value=""></div>
          <div><label class="meta">Mínima</label><input type="number" id="cardio-fcmin" placeholder="—" value=""></div>
        </div>
        <label>Notas</label>
        <textarea id="cardio-notes" placeholder="Intensidade, enquanto esperava..."></textarea>
        <button class="primary" id="save-cardio">Registrar</button>
      </div>
      <div class="card">
        <h2>Cardio do dia</h2>
        <div id="cardio-list">
          ${itens.length === 0 ? '<div class="empty">Nenhum cardio registrado ainda</div>' : itens.map(c => `
            <div class="list-item" data-id="${c.id}">
              <div>
                <strong>${Util.escapeHtml(c.modalidade || 'Cardio')} — ${c.timeMin}min</strong>
                ${c.distanceKm ? `<div class="meta">${c.distanceKm} km</div>` : ''}
                ${resumoFC(c) ? `<div class="meta">${resumoFC(c)}</div>` : ''}
                ${c.notes ? `<div class="meta">${Util.escapeHtml(c.notes)}</div>` : ''}
              </div>
              <button class="link" data-remove-cardio="${c.id}" aria-label="Excluir">✕</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('save-cardio').addEventListener('click', () => {
      const timeMin = Number(document.getElementById('cardio-time').value);
      if (!timeMin) return;   // o tempo é o único campo de que a estimativa precisa
      const modalidade = document.getElementById('cardio-mod').value;
      const distanceKm = Number(document.getElementById('cardio-dist').value) || null;
      const notes = document.getElementById('cardio-notes').value.trim();
      Storage.add('cardio', { date: state.date, modalidade, timeMin, distanceKm, notes, ...lerFC('cardio'), order: Date.now() });
      atualizarGastoAuto(state.date);
      api.render();
    });
    content.querySelectorAll('[data-remove-cardio]').forEach(btn => {
      btn.addEventListener('click', () => {
        // Sem confirm aqui, de propósito: é um ✕ numa lista curta, e perguntar a cada toque
        // irrita mais do que protege. O que faltava era a saída — agora tem desfazer.
        const alvo = Storage.getAll('cardio').find(x => x.id === btn.dataset.removeCardio);
        guardarParaDesfazer('cardio', alvo, alvo ? `Cardio · ${Util.fmtDate(alvo.date)}` : '');
        Storage.remove('cardio', btn.dataset.removeCardio);
        atualizarGastoAuto(state.date);
        api.render();
      });
    });
  }

  // "FC 140 · máx 169" — só o que foi preenchido, pra não poluir com travessões vazios.
  function resumoFC(r) {
    const partes = [];
    if (r.fcMedia) partes.push(`FC ${r.fcMedia}`);
    if (r.fcMax) partes.push(`máx ${r.fcMax}`);
    if (r.fcMin) partes.push(`mín ${r.fcMin}`);
    return partes.join(' · ');
  }

  // Lê os três campos opcionais de frequência cardíaca de um formulário.
  //
  // Os valores são GRAVADOS mas NÃO entram na estimativa de caloria, e isso é deliberado:
  // medido contra as 8 sessões de força e as 4 corridas do relógio, estimar gasto por %FC da
  // reserva erra de +58% a +114% na musculação (a FC sobe no treino de força fora de
  // proporção com o consumo de oxigênio) e de +7% a +23% na corrida, onde o ACSM por
  // distância e tempo é melhor e usa dados que o app já tem. Servem pra acompanhar esforço e
  // recuperação ao longo do tempo, não pra converter em caloria.
  function lerFC(prefixo) {
    const num = id => {
      const el = document.getElementById(id);
      const v = el ? Number(el.value) : 0;
      return v > 0 ? v : null;   // vazio vira null; 0 bpm seria dado falso
    };
    return { fcMedia: num(prefixo + '-fcmed'), fcMax: num(prefixo + '-fcmax'), fcMin: num(prefixo + '-fcmin') };
  }

  function renderCorrida(content, state, api) {
    const runs = Storage.getByDate('corridas', state.date).sort((a, b) => (a.order || 0) - (b.order || 0));
    const planosCorrida = Storage.getAll('corrida_planos').sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    const todasCorridas = Storage.getAll('corridas');

    function resumoPlano(p) {
      const partes = [];
      if (p.tipo) partes.push(p.tipo);
      if (p.distanceKm) partes.push(`${p.distanceKm} km`);
      if (p.timeMin) partes.push(`${p.timeMin} min`);
      return partes.join(' · ');
    }

    // Quando cada treino foi feito pela última vez. Num pacote de 8 intervalados, a pergunta
    // que a pessoa faz ao abrir a tela é "qual eu ainda não fiz" — sem isso ela precisa
    // lembrar de cabeça ou vasculhar o histórico.
    // Casa por planoId; cai na nota só para corridas antigas, gravadas antes de existir o campo.
    function ultimaVez(p) {
      const feitas = todasCorridas.filter(c => c.planoId === p.id || (!c.planoId && c.notes === p.nome));
      if (feitas.length === 0) return null;
      return feitas.map(c => c.date).sort().pop();
    }

    content.innerHTML = `
      ${planosCorrida.length > 0 ? `
        <div class="card">
          <h2>🏃 Seus treinos de corrida</h2>
          ${planosCorrida.map(p => {
            const feito = ultimaVez(p);
            return `
            <div class="list-item">
              <div>
                <strong>${Util.escapeHtml(p.nome)}</strong>
                ${resumoPlano(p) ? `<div class="meta">${Util.escapeHtml(resumoPlano(p))}</div>` : ''}
                ${p.descricao ? `<div class="meta">${Util.escapeHtml(p.descricao)}</div>` : ''}
                <div class="meta" style="color:${feito ? 'var(--text-muted)' : 'var(--accent)'}">${feito ? `✓ última vez em ${Util.fmtDate(feito)}` : 'ainda não feito'}</div>
              </div>
              <button class="secondary" data-usar-corrida="${p.id}" style="font-size:0.75rem;padding:6px 10px">Usar</button>
            </div>
          `; }).join('')}
          <p class="meta" style="font-size:0.72rem">"Usar" marca qual treino você fez e preenche distância e tempo quando o plano define — nos intervalados eles ficam em branco de propósito, porque o total depende do dia. Ajuste pro que o relógio marcou antes de registrar.</p>
        </div>
      ` : ''}
      <div class="card">
        <h2>Registrar corrida</h2>
        <div class="row">
          <div>
            <label>Distância (km)</label>
            <input type="number" step="0.01" id="run-distance" placeholder="5">
          </div>
          <div>
            <label>Tempo (minutos)</label>
            <input type="number" step="0.1" id="run-time" placeholder="20">
          </div>
        </div>
        <label class="meta" style="margin-top:4px">Frequência cardíaca <span style="font-weight:400">— opcional, do relógio</span></label>
        <div class="row">
          <div><label class="meta">Média</label><input type="number" id="run-fcmed" placeholder="—" value=""></div>
          <div><label class="meta">Máxima</label><input type="number" id="run-fcmax" placeholder="—" value=""></div>
          <div><label class="meta">Mínima</label><input type="number" id="run-fcmin" placeholder="—" value=""></div>
        </div>
        <label>Notas</label>
        <textarea id="run-notes" placeholder="Percurso, sensação..."></textarea>
        <button class="primary" id="save-run">Registrar</button>
      </div>
      <div class="card">
        <h2>Corridas do dia</h2>
        <div id="run-list">
          ${runs.length === 0 ? '<div class="empty">Nenhuma corrida registrada ainda</div>' : runs.map(r => runItemHtml(r)).join('')}
        </div>
      </div>
    `;
    // Qual plano o "Usar" marcou. Fica fora do formulário porque é a única informação da tela
    // que o usuário não digita — e é ela que faz o "última vez em" funcionar no próximo acesso.
    let planoSelecionado = null;

    document.getElementById('save-run').addEventListener('click', () => {
      const distanceKm = Number(document.getElementById('run-distance').value);
      const timeMin = Number(document.getElementById('run-time').value);
      const notes = document.getElementById('run-notes').value.trim();
      if (!distanceKm || !timeMin) return;
      Storage.add('corridas', { date: state.date, distanceKm, timeMin, notes, planoId: planoSelecionado, ...lerFC('run'), order: Date.now() });
      atualizarGastoAuto(state.date);
      api.render();
    });
    content.querySelectorAll('[data-usar-corrida]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = planosCorrida.find(x => x.id === btn.dataset.usarCorrida);
        if (!p) return;
        planoSelecionado = p.id;
        // Sempre atribui os dois campos (vazio quando o plano não define): senão sobra o
        // número do plano usado antes, e você registra a meta do treino errado sem perceber.
        document.getElementById('run-distance').value = p.distanceKm || '';
        document.getElementById('run-time').value = p.timeMin || '';
        const notas = document.getElementById('run-notes');
        if (notas && !notas.value.trim()) notas.value = p.nome;
        document.getElementById('run-distance').focus();
      });
    });
    content.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        // Mesma escolha do cardio: sem confirm, mas com desfazer. Apagar uma corrida dói
        // mais que apagar um cardio — o PR de pace se perde junto.
        const alvo = Storage.getAll('corridas').find(x => x.id === btn.dataset.remove);
        guardarParaDesfazer('corridas', alvo, alvo ? `Corrida · ${alvo.distanceKm}km em ${Util.fmtDate(alvo.date)}` : '');
        Storage.remove('corridas', btn.dataset.remove);
        atualizarGastoAuto(state.date);
        api.render();
      });
    });
  }

  function runItemHtml(r) {
    const pace = r.timeMin / r.distanceKm;
    const isPR = pace <= melhorPaceHistorico(r.id) + 0.0001 && melhorPaceHistorico(r.id) !== null;
    const min = Math.floor(pace);
    const sec = Math.round((pace - min) * 60);
    return `
      <div class="list-item" data-id="${r.id}">
        <div>
          <strong>${r.distanceKm}km em ${r.timeMin}min</strong> ${isPR ? '<span class="badge pr">🏆 PR</span>' : ''}
          <div class="meta">Pace: ${min}:${String(sec).padStart(2, '0')} min/km ${r.notes ? '· ' + Util.escapeHtml(r.notes) : ''}</div>
          ${resumoFC(r) ? `<div class="meta">${resumoFC(r)}</div>` : ''}
        </div>
        <button class="link" data-remove="${r.id}">✕</button>
      </div>
    `;
  }

  return { render };
})();
