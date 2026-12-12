// Protocolo de medição do gasto energético (GET).
//
// POR QUE EXISTE: a nutri estimou o GET em 2.750 kcal (TMB 1.833 x fator de atividade 1,5).
// O histórico de peso do Victor contra o que ele registrou aponta algo perto de 2.360 — a
// diferença é o deslocamento diário de bicicleta que deixou de existir (4.518 km em 2024,
// 39 hoje). Ninguém tem como saber qual está certo discutindo. Ela montou o experimento:
// comer um valor fixo por N dias, registrar tudo, pesar todo dia nas mesmas condições, não
// mudar o exercício, e comparar a média da primeira semana com a da última.
//
// Esta tela faz essa conta sozinha, todo dia, com o que o app já guarda.
//
// A CONTA:  GET = média de ingestão − (variação de peso em kg/dia × 7.700)
//
// Peso que cai significa déficit, e déficit significa que o gasto era MAIOR que a ingestão:
// daí o sinal de menos (inclinação negativa soma).
//
// POR QUE REGRESSÃO E NÃO SÓ "SEMANA 1 vs SEMANA 2": comparar duas médias usa os 14 pesos,
// mas joga fora a informação de ORDEM dentro de cada semana. A reta de mínimos quadrados usa
// todos os pontos e ainda devolve o ERRO da inclinação — que é o que diz se o resultado já
// significa alguma coisa. As duas contas aparecem na tela: a regressão porque é melhor, e a
// das duas médias porque foi o que a nutri pediu e é o que ela vai conferir.
//
// A MARGEM NÃO É ENFEITE. Comendo 2.400, as duas hipóteses (2.750 e 2.360) preveem médias
// semanais separadas por ~0,36 kg, e o ruído de peso diário coloca a incerteza dessa
// diferença na mesma casa, ~0,37 kg. Ou seja: em 14 dias o resultado provavelmente sai
// ambíguo, e um número cravado sem intervalo seria falsa precisão — exatamente o erro que
// criou o impasse (um fator de tabela virou 2.750 kcal sem nenhuma barra de erro junto).
// Por isso a tela mostra o intervalo, diz quando ele ainda é largo demais pra decidir, e
// estima quantos dias faltam pra fechar.
//
// SUBNOTIFICAÇÃO (o campo de ajuste): quem registra comida registra MENOS do que comeu —
// o erro é de mão única, porque ninguém lança o que não comeu. Isso entra na conta 1:1:
// se a ingestão registrada está X kcal/dia baixa, o GET calculado sai X kcal/dia baixo,
// porque a variação de peso vem da balança e não se mexe. O intervalo não alarga, ele
// DESLOCA inteiro.
//
// E aí vem a parte que não é óbvia: isso NÃO estraga a meta. A meta também vai ser
// registrada com o mesmo viés, e o erro se cancela —
//   meta   = GET_medido − déficit
//   real   = (GET_medido + X) − (meta + X) = déficit
// qualquer que seja X, desde que o viés continue o mesmo. Então a meta se tira do GET
// MEDIDO, não do corrigido. O corrigido serve pra outras duas coisas: comparar com a
// estimativa por fórmula (TMB × fator), que é em unidades reais, e ler os macros em gramas.
// É por isso que a tela mostra os dois números e diz pra que cada um serve, em vez de só
// trocar um pelo outro — trocar faria contar o mesmo erro duas vezes.
const ViewProtocolo = (() => {
  // Energia de 1 kg de tecido perdido/ganho. 7.700 kcal é a convenção clínica (gordura pura
  // daria ~9.400; o tecido adiposo tem água e proteína junto).
  const KCAL_POR_KG = 7700;
  // Largura de intervalo (95%) a partir da qual o GET já serve pra prescrever.
  const PRECISAO_ALVO = 400;
  const PADRAO = { vet: 2400, dias: 14, subnotificacao: 0, observacoes: '' };
  // Limites do campo de subnotificação. Positivo = registrei menos do que comi (o caso comum).
  // Negativo é possível (pesar cru e comer cozido, estimar porção pra cima), mas é raro, daí
  // a faixa assimétrica. Zero é o padrão: o app não inventa correção que ninguém pediu.
  const SUB_MIN = -30;
  const SUB_MAX = 50;

  // Taxa metabólica basal por Mifflin-St Jeor. Serve de PISO FÍSICO: o gasto total não pode
  // ser menor que o gasto deitado sem fazer nada. Quando a conta devolve um GET abaixo
  // disso, não é um número impreciso — é sinal de que a entrada está errada.
  //
  // Em 11/12/2026 o protocolo do Victor devolveu 1.592 kcal/dia com TMB de ~1.800, e a tela
  // mostrou o número sem reclamar. Duas semanas de registro foram pro lixo porque nada avisou.
  function tmbDe(perfil) {
    const p = perfil || {};
    const peso = Number(p.peso), altura = Number(p.altura), idade = Number(p.idade);
    if (!(peso > 0) || !(altura > 0) || !(idade > 0)) return null;
    const base = 10 * peso + 6.25 * altura - 5 * idade;
    return Math.round(base + (String(p.sexo || '').toLowerCase().startsWith('f') ? -161 : 5));
  }

  // Um dia registrado MUITO abaixo dos outros quase nunca é um dia de jejum: é registro que
  // ficou pela metade. Ele entra na média e a puxa pra baixo, e como o GET é média de
  // ingestão menos variação de peso, a média baixa vira GET baixo.
  // Critério: menos de 55% da MEDIANA dos dias registrados. Mediana, e não média, porque a
  // média já está contaminada justamente pelos dias que se quer achar.
  function diasSuspeitos(comidas) {
    if (!comidas || comidas.length < 4) return [];
    const ord = comidas.map(c => c.kcal).sort((a, b) => a - b);
    const meio = Math.floor(ord.length / 2);
    const mediana = ord.length % 2 ? ord[meio] : (ord[meio - 1] + ord[meio]) / 2;
    if (!(mediana > 0)) return [];
    return comidas.filter(c => c.kcal < mediana * 0.55)
      .map(c => ({ date: c.date, kcal: Math.round(c.kcal), mediana: Math.round(mediana) }));
  }

  // ---- Cálculo puro (sem DOM, testável com node) ----

  // Mínimos quadrados em y = a + b*x, mais o erro padrão de b.
  // Devolve null com menos de 3 pontos: com 2 a reta passa exata nos dois e o erro seria 0,
  // o que faria a tela anunciar precisão infinita no segundo dia de protocolo.
  function regressao(pontos) {
    const n = pontos.length;
    if (n < 3) return null;
    const mx = pontos.reduce((s, p) => s + p.x, 0) / n;
    const my = pontos.reduce((s, p) => s + p.y, 0) / n;
    const sxx = pontos.reduce((s, p) => s + (p.x - mx) ** 2, 0);
    if (sxx === 0) return null; // todos os pesos no mesmo dia
    const sxy = pontos.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
    const b = sxy / sxx;
    const a = my - b * mx;
    const sqr = pontos.reduce((s, p) => s + (p.y - (a + b * p.x)) ** 2, 0);
    const s = Math.sqrt(sqr / (n - 2));
    return { a, b, seB: s / Math.sqrt(sxx), residuo: s, n };
  }

  // Quantos dias de pesagem faltam pra margem chegar em PRECISAO_ALVO, mantendo o mesmo
  // ruído diário. Pra n pontos igualmente espaçados, Σ(x-x̄)² = n(n²-1)/12 — cresce com o
  // CUBO de n, então cada dia a mais estreita o intervalo rápido. Null se já chegou ou se
  // nem com 90 dias chegaria (ruído alto demais: aí o problema é a balança, não o prazo).
  function diasParaPrecisao(residuo, nAtual) {
    if (!residuo) return null;
    for (let n = Math.max(nAtual, 3) + 1; n <= 90; n++) {
      const se = residuo / Math.sqrt((n * (n * n - 1)) / 12);
      if (4 * se * KCAL_POR_KG <= PRECISAO_ALVO) return n - nAtual;
    }
    return null;
  }

  function media(valores) {
    return valores.length ? valores.reduce((s, v) => s + v, 0) / valores.length : null;
  }

  // pesos:     [{ date: 'YYYY-MM-DD', peso }]
  // ingestoes: [{ date: 'YYYY-MM-DD', kcal }]  — só dias COM registro
  function calcular({ pesos, ingestoes, vet, inicio, dias, hoje, subnotificacao, observacoes, perfil }) {
    const sub = Math.max(SUB_MIN, Math.min(SUB_MAX, Number(subnotificacao) || 0));
    const fim = Util.addDaysISO(inicio, dias - 1);
    const dentro = d => d >= inicio && d <= fim;
    const pesosNoPeriodo = (pesos || []).filter(p => dentro(p.date) && p.peso > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
    const comidasNoPeriodo = (ingestoes || []).filter(i => dentro(i.date) && i.kcal > 0)
      .sort((a, b) => a.date.localeCompare(b.date));

    // Dias decorridos = o que o calendário diz, mas NUNCA menos que o último dia com dado
    // lançado. Sem esse piso, lançar peso com a data de amanhã (ou abrir o app com o relógio
    // do aparelho atrasado) fazia a tela dizer "9 de 1", porque o numerador vinha dos dados
    // e o denominador do calendário.
    const ultimoDado = [...pesosNoPeriodo, ...comidasNoPeriodo]
      .reduce((max, x) => Math.max(max, Util.daysBetween(inicio, x.date)), -1);
    const decorridos = Math.min(dias, Math.max(Util.daysBetween(inicio, hoje) + 1, ultimoDado + 1));
    const r = {
      inicio, fim, dias, vet,
      decorridos: Math.max(0, decorridos),
      terminou: hoje >= fim,
      diasComPeso: pesosNoPeriodo.length,
      diasComComida: comidasNoPeriodo.length,
      mediaIngestao: media(comidasNoPeriodo.map(i => i.kcal)),
      // Aderência: o quanto a ingestão média ficou do alvo. Protocolo com ingestão longe do
      // alvo não invalida a conta (a conta usa o que foi comido, não o que foi planejado),
      // mas invalida a conclusão sobre O PLANO.
      desvioDoAlvo: null,
      semana1: null, semanaFinal: null, variacaoSemanal: null,
      get: null, getMin: null, getMax: null, margem: null,
      conclusivo: false, faltamDias: null, inclinacaoDia: null,
      // Avaliação que o próprio usuário faz do registro dele. Fica nula quando o ajuste é
      // zero: sem palpite declarado não há número corrigido pra mostrar.
      subnotificacao: sub,
      observacoes: (observacoes || '').trim(),
      viesKcal: null, ingestaoReal: null,
      getAjustado: null, getAjustadoMin: null, getAjustadoMax: null,
      // ---- Diagnósticos: o que pode estar estragando a medição ----
      // Existem porque a tela já entregou um resultado sem conteúdo com cara de resultado.
      tmb: tmbDe(perfil),
      abaixoDaTmb: false,
      spanPesagens: null, diasSemPesarNoFim: null, pesagensConcentradas: false,
      diasSuspeitos: diasSuspeitos(comidasNoPeriodo),
      mediaSemSuspeitos: null,
    };
    if (r.mediaIngestao != null) r.desvioDoAlvo = r.mediaIngestao - vet;

    // As duas médias, do jeito que a nutri pediu: 7 primeiros dias contra 7 últimos DECORRIDOS.
    const s1 = pesosNoPeriodo.filter(p => Util.daysBetween(inicio, p.date) < 7);
    const inicioFinal = Math.max(7, r.decorridos - 7);
    const sF = pesosNoPeriodo.filter(p => Util.daysBetween(inicio, p.date) >= inicioFinal);
    r.semana1 = media(s1.map(p => p.peso));
    r.semanaFinal = media(sF.map(p => p.peso));
    if (r.semana1 != null && r.semanaFinal != null) r.variacaoSemanal = r.semanaFinal - r.semana1;

    // A regressão, que é a conta boa.
    const reg = regressao(pesosNoPeriodo.map(p => ({ x: Util.daysBetween(inicio, p.date), y: p.peso })));
    if (reg && r.mediaIngestao != null) {
      r.inclinacaoDia = reg.b;
      r.get = Math.round(r.mediaIngestao - reg.b * KCAL_POR_KG);
      // Intervalo de ~95% (b ± 2 erros padrão). O sinal de menos inverte as pontas.
      const d = 2 * reg.seB * KCAL_POR_KG;
      r.getMin = Math.round(r.get - d);
      r.getMax = Math.round(r.get + d);
      r.margem = Math.round(2 * d);
      r.conclusivo = r.margem <= PRECISAO_ALVO;
      if (!r.conclusivo) r.faltamDias = diasParaPrecisao(reg.residuo, reg.n);
    }

    // Pesagens concentradas num pedaço do período. É o defeito mais caro e o menos visível:
    // a contagem ("5 pesagens") parece boa, mas se as 5 estão nos 6 primeiros dias de 14 a
    // reta é traçada num pedaço e ESTICADA pro resto. Σ(x-x̄)² cresce com o CUBO do span,
    // então o span manda muito mais que a quantidade — 6 pesagens espalhadas em 19 dias
    // valem mais que 14 amontoadas numa semana.
    if (pesosNoPeriodo.length >= 2) {
      const xs = pesosNoPeriodo.map(p => Util.daysBetween(inicio, p.date));
      r.spanPesagens = Math.max(...xs) - Math.min(...xs) + 1;
      r.diasSemPesarNoFim = Math.max(0, r.decorridos - 1 - Math.max(...xs));
      // Dispara quando as pesagens cobrem menos de 60% do período decorrido, ou quando o
      // último terço do período não tem nenhuma.
      r.pesagensConcentradas = r.decorridos >= 7 &&
        (r.spanPesagens < r.decorridos * 0.6 || r.diasSemPesarNoFim >= r.decorridos / 3);
    }

    // Média sem os dias de registro pela metade, pra mostrar o tamanho do estrago.
    if (r.diasSuspeitos.length && comidasNoPeriodo.length > r.diasSuspeitos.length) {
      const fora = new Set(r.diasSuspeitos.map(d => d.date));
      r.mediaSemSuspeitos = media(comidasNoPeriodo.filter(c => !fora.has(c.date)).map(c => c.kcal));
    }

    // O piso físico. Checa contra o GET cru, não o ajustado: o ajustado carrega um palpite.
    if (r.get != null && r.tmb) r.abaixoDaTmb = r.get < r.tmb;

    // O deslocamento pela subnotificação. É SOMA, não escala: o termo da balança
    // (inclinação × 7.700) não tem erro de registro dentro dele, então as duas pontas do
    // intervalo andam o mesmo tanto e a largura fica idêntica. Escalar o GET inteiro por
    // (1 + sub) mexeria também no que a balança mediu, e isso seria errado.
    if (sub !== 0 && r.mediaIngestao != null) {
      r.viesKcal = Math.round((r.mediaIngestao * sub) / 100);
      r.ingestaoReal = r.mediaIngestao + r.viesKcal;
      if (r.get != null) {
        r.getAjustado = r.get + r.viesKcal;
        r.getAjustadoMin = r.getMin + r.viesKcal;
        r.getAjustadoMax = r.getMax + r.viesKcal;
      }
    }
    return r;
  }

  // Texto pronto pra mandar pra nutri. Fica aqui junto da conta, não no HTML, pra não haver
  // duas versões do mesmo número.
  function resumoTexto(r) {
    const n = (v, d = 0) => (v == null ? '—' : v.toFixed(d).replace('.', ','));
    const linhas = [
      `Protocolo ${Util.fmtDate(r.inicio)} a ${Util.fmtDate(r.fim)} (${r.dias} dias)`,
      `Alvo combinado: ${r.vet} kcal/dia`,
      '',
      `Dias decorridos: ${r.decorridos} de ${r.dias}`,
      `Dias com registro alimentar: ${r.diasComComida}`,
      `Dias com pesagem: ${r.diasComPeso}`,
      '',
      `Média de ingestão: ${n(r.mediaIngestao)} kcal/dia`,
    ];
    if (r.desvioDoAlvo != null) {
      linhas.push(`Desvio do alvo: ${r.desvioDoAlvo > 0 ? '+' : ''}${n(r.desvioDoAlvo)} kcal/dia`);
    }
    linhas.push('');
    linhas.push(`Média de peso, 7 primeiros dias: ${n(r.semana1, 2)} kg`);
    linhas.push(`Média de peso, 7 últimos dias: ${n(r.semanaFinal, 2)} kg`);
    if (r.variacaoSemanal != null) {
      linhas.push(`Variação entre as médias: ${r.variacaoSemanal > 0 ? '+' : ''}${n(r.variacaoSemanal, 2)} kg`);
    }
    linhas.push('');
    // Os problemas vão ANTES do número. Quem lê um relatório lê o número primeiro e o
    // rodapé por último (quando lê) — então o que invalida tem que vir na frente.
    const problemas = [];
    if (r.abaixoDaTmb) {
      problemas.push(`!! RESULTADO IMPOSSÍVEL: o GET calculado (${r.get}) ficou ABAIXO da taxa`);
      problemas.push(`   metabólica basal estimada (~${r.tmb} kcal/dia). Gasto total não pode ser`);
      problemas.push('   menor que gasto em repouso. NÃO usar este número.');
    }
    if (r.pesagensConcentradas) {
      problemas.push(`!! Pesagens concentradas: as ${r.diasComPeso} pesagens cobrem ${r.spanPesagens} dia(s)`);
      problemas.push(`   de um período de ${r.decorridos}${r.diasSemPesarNoFim ? `, e os últimos ${r.diasSemPesarNoFim} dias não têm nenhuma` : ''}.`);
      problemas.push('   A reta foi traçada num pedaço do período e estendida ao resto.');
    }
    if (r.diasSuspeitos.length) {
      problemas.push(`!! Registro incompleto em ${r.diasSuspeitos.length} dia(s): ` +
        r.diasSuspeitos.map(d => `${Util.fmtDate(d.date)} (${d.kcal} kcal)`).join(', '));
      if (r.mediaSemSuspeitos != null) {
        problemas.push(`   Sem esse(s) dia(s) a média seria ${Math.round(r.mediaSemSuspeitos)} em vez de ${Math.round(r.mediaIngestao)} kcal/dia.`);
      }
    }
    if (problemas.length) {
      linhas.push('--- RESSALVAS QUE AFETAM O RESULTADO ---');
      problemas.forEach(l => linhas.push(l));
      linhas.push('');
    }
    if (r.get != null) {
      linhas.push(`GET estimado: ${r.get} kcal/dia (intervalo ${r.getMin} a ${r.getMax})`
        + (r.abaixoDaTmb || r.pesagensConcentradas ? '   <-- ver ressalvas acima' : ''));
      linhas.push(r.conclusivo
        ? 'O intervalo já está estreito o suficiente para servir de base.'
        : `Intervalo ainda largo (${r.margem} kcal) — o número do meio ainda não é confiável.${r.faltamDias ? ` Estimativa: mais ${r.faltamDias} dias de pesagem para fechar.` : ''}`);
      linhas.push('');
      linhas.push('Conta: GET = média de ingestão − (variação de peso em kg/dia × 7.700),');
      linhas.push('com a variação tirada da reta de tendência de todas as pesagens.');
    } else {
      linhas.push('Ainda não há dados suficientes para estimar o GET (faltam pesagens ou registros).');
    }

    if (r.subnotificacao) {
      const falta = r.subnotificacao > 0;
      linhas.push('');
      linhas.push('--- RESSALVA SOBRE O REGISTRO ---');
      linhas.push(falta
        ? `Considero que FALTA ${n(r.subnotificacao)}% no registro: o que comi de verdade é ~${n(r.subnotificacao)}% maior`
        : `Considero que SOBRA ${n(-r.subnotificacao)}% no registro: o que comi de verdade é ~${n(-r.subnotificacao)}% menor`);
      linhas.push(`do que foi lançado. Em kcal isso dá ${r.viesKcal > 0 ? '+' : ''}${r.viesKcal} kcal/dia`);
      if (r.ingestaoReal != null) {
        linhas.push(`(ingestão real estimada: ${n(r.ingestaoReal)} kcal/dia, contra ${n(r.mediaIngestao)} registrados).`);
      }
      if (r.getAjustado != null) {
        linhas.push('');
        linhas.push(`GET corrigido por essa estimativa: ${r.getAjustado} kcal/dia (intervalo ${r.getAjustadoMin} a ${r.getAjustadoMax}).`);
        linhas.push('');
        linhas.push('POR QUE SÃO DOIS NÚMEROS, E PARA QUE SERVE CADA UM:');
        linhas.push('');
        linhas.push('1) Erro de registro entra na conta 1:1. GET = média de ingestão − variação de');
        linhas.push('   peso × 7.700, e a variação de peso vem da balança, sem erro de registro');
        linhas.push('   dentro. Então o GET se DESLOCA pelo tamanho exato do erro — o intervalo');
        linhas.push('   anda inteiro e não alarga.');
        linhas.push('');
        linhas.push(`2) Para definir a META, usar o GET MEDIDO (${r.get}), não o corrigido. A meta`);
        linhas.push('   também vai ser registrada com o mesmo viés, e o erro se cancela:');
        linhas.push('   meta = GET medido − déficit; déficit real = (GET medido + erro) −');
        linhas.push('   (meta + erro) = déficit. Vale para qualquer tamanho de erro, desde que');
        linhas.push('   ele continue o mesmo. Usar o corrigido aqui contaria o erro duas vezes e');
        linhas.push('   prescreveria mais comida do que o planejado.');
        linhas.push('');
        linhas.push(`3) O GET CORRIGIDO (${r.getAjustado}) serve para comparar com a estimativa por`);
        linhas.push('   fórmula (TMB × fator de atividade), que é em unidades reais — é esse o');
        linhas.push('   número que deve ser confrontado com os 2.750 kcal estimados, e não o');
        linhas.push('   medido. Parte da diferença entre os dois é erro de registro, não');
        linhas.push('   discordância sobre o metabolismo.');
        linhas.push('');
        linhas.push('4) Serve também para ler os macros em GRAMAS, que são em unidades reais:');
        linhas.push(`   se o registro está ${n(Math.abs(r.subnotificacao))}% ${falta ? 'baixo' : 'alto'}, a proteína e as demais quantidades`);
        linhas.push(`   realmente ingeridas estão ~${n(Math.abs(r.subnotificacao))}% ${falta ? 'acima' : 'abaixo'} das da planilha. Isso pesa na`);
        linhas.push('   checagem da meta proteica diante do histórico renal.');
        linhas.push('');
        linhas.push('5) Se o cuidado com o registro mudar no meio do protocolo, o cancelamento do');
        linhas.push('   item 2 deixa de valer e os dois números perdem comparabilidade.');
      }
    }

    if (r.observacoes) {
      linhas.push('');
      linhas.push('--- OBSERVAÇÕES ---');
      linhas.push(r.observacoes);
    }
    return linhas.join('\n');
  }

  // ---- Tela ----

  function config() {
    const p = Storage.getPerfil();
    const c = p.protocolo || {};
    return {
      inicio: c.inicio || null,
      vet: c.vet || PADRAO.vet,
      dias: c.dias || PADRAO.dias,
      subnotificacao: c.subnotificacao || PADRAO.subnotificacao,
      observacoes: c.observacoes || PADRAO.observacoes,
    };
  }

  function salvarConfig(novo) {
    const p = Storage.getPerfil();
    Storage.savePerfil({ ...p, protocolo: { ...(p.protocolo || {}), ...novo } });
  }

  function dadosDoPeriodo() {
    const pesos = Storage.getAll('medidas')
      .filter(m => m.weight != null && m.weight > 0)
      .map(m => ({ date: m.date, peso: m.weight }));
    // Um dia conta como registrado quando tem comida lançada. Dia SEM registro fica de fora
    // da média em vez de entrar como zero — zero afundaria a média e inventaria um déficit
    // que não houve. Quantos dias ficaram de fora é justamente o que a tela mostra.
    const porDia = {};
    Storage.getAll('alimentacao').forEach(e => {
      if (!e.kcal) return;
      porDia[e.date] = (porDia[e.date] || 0) + e.kcal;
    });
    const ingestoes = Object.keys(porDia).map(date => ({ date, kcal: porDia[date] }));
    return { pesos, ingestoes };
  }

  // Os avisos. Ficam ACIMA do número de propósito: quem abre a tela vê primeiro se o
  // resultado presta, e só depois o resultado. Invertido, a pessoa lê o número, acredita, e
  // o aviso vira nota de rodapé que ninguém leu — que foi exatamente o que aconteceu.
  function avisosHtml(r) {
    const av = [];
    if (r.abaixoDaTmb) {
      av.push({
        peso: 'grave',
        titulo: 'Este resultado é impossível',
        texto: `O GET calculado (<strong>${r.get} kcal/dia</strong>) está ABAIXO da sua taxa
          metabólica basal (~${r.tmb} kcal/dia), que é o que o corpo gasta deitado sem fazer
          nada. Gasto total menor que gasto em repouso não existe. Não use este número: tem
          erro na entrada, e os avisos abaixo provavelmente dizem onde.`,
      });
    }
    if (r.pesagensConcentradas) {
      av.push({
        peso: 'grave',
        titulo: 'As pesagens estão amontoadas',
        texto: `Suas ${r.diasComPeso} pesagens cobrem ${r.spanPesagens} dia(s) de um período de
          ${r.decorridos}${r.diasSemPesarNoFim ? `, e os últimos <strong>${r.diasSemPesarNoFim} dias não têm nenhuma</strong>` : ''}.
          A reta de tendência é traçada nesse pedaço e esticada pro resto — o que ela mostra é
          mais ruído de balança que mudança de gordura.
          <br><br>O que conserta não é pesar MAIS vezes, é pesar ao longo de MAIS dias: a
          precisão cresce com o cubo do intervalo coberto. Uma pesagem hoje vale mais que três
          na mesma semana que as outras.`,
      });
    }
    if (r.diasSuspeitos.length) {
      const lista = r.diasSuspeitos.map(d => `${Util.fmtDate(d.date)} (${d.kcal} kcal)`).join(', ');
      av.push({
        peso: 'medio',
        titulo: r.diasSuspeitos.length === 1 ? 'Um dia parece registrado pela metade' : 'Dias registrados pela metade',
        texto: `${lista} — bem abaixo da sua mediana de ${r.diasSuspeitos[0].mediana} kcal.
          Dia assim quase nunca é jejum, é registro que ficou faltando. Ele entra na média e a
          puxa pra baixo, e média baixa vira GET baixo.
          ${r.mediaSemSuspeitos != null ? `<br><br>Sem ele(s) a média iria de <strong>${Math.round(r.mediaIngestao)}</strong> para <strong>${Math.round(r.mediaSemSuspeitos)} kcal/dia</strong> — e o GET subiria o mesmo tanto.` : ''}
          Complete o dia ou apague o registro: meio dia registrado é pior que dia nenhum,
          porque dia nenhum fica de fora da média e meio dia entra.`,
      });
    }
    if (!av.length) return '';
    return av.map(a => `
      <div class="card prot-aviso ${a.peso}">
        <h2 style="margin-top:0">${a.peso === 'grave' ? '⛔' : '⚠'} ${a.titulo}</h2>
        <p class="meta">${a.texto}</p>
      </div>
    `).join('');
  }

  function render($app, state, api) {
    const c = config();
    if (!c.inicio) return renderConfig($app, state, api, c);

    const { pesos, ingestoes } = dadosDoPeriodo();
    const r = calcular({ ...c, pesos, ingestoes, hoje: Util.todayISO(), perfil: Storage.getPerfil() });
    const n = (v, d = 0) => (v == null ? '—' : v.toFixed(d).replace('.', ','));
    const pct = r.dias ? Math.round((r.decorridos / r.dias) * 100) : 0;

    // Cobertura do registro. É a variável que decide se o resultado presta: registro faltando
    // em dia de exagero puxa a média pra baixo e o GET calculado sai menor que o real.
    const cobertura = r.decorridos ? Math.round((r.diasComComida / r.decorridos) * 100) : 0;

    $app.innerHTML = `
      <div class="card">
        <h2>${r.terminou ? 'Protocolo concluído' : `Dia ${r.decorridos} de ${r.dias}`}</h2>
        <p class="meta">${Util.fmtDate(r.inicio)} a ${Util.fmtDate(r.fim)} · alvo ${r.vet} kcal/dia</p>
        <div class="prot-barra"><div class="prot-barra-fill" style="width:${pct}%"></div></div>
      </div>

      ${avisosHtml(r)}

      ${r.get != null ? `
        <div class="card prot-destaque">
          <div class="meta">Gasto energético estimado</div>
          <div class="prot-get">${r.get} <span>kcal/dia</span></div>
          <div class="meta">intervalo de confiança: <strong>${r.getMin} a ${r.getMax}</strong></div>
          <p class="meta prot-veredito ${r.conclusivo ? 'ok' : 'espera'}" style="margin-top:10px">
            ${r.conclusivo
              ? '✓ O intervalo está estreito o suficiente. Esse número já serve de base para o ajuste.'
              : `⏳ Intervalo de ${r.margem} kcal — ainda largo demais para decidir. O número do meio é o palpite central, não uma medida.${r.faltamDias ? ` Estimativa: mais <strong>${r.faltamDias} dia(s)</strong> de pesagem para fechar.` : ' Com a oscilação atual, nem prolongando muito o intervalo fecha — confira se a pesagem está sendo sempre nas mesmas condições.'}`}
          </p>
        </div>
      ` : `
        <div class="card">
          <p class="empty">Ainda sem dados suficientes. São necessárias ao menos 3 pesagens e 1 dia de registro alimentar dentro do período.</p>
        </div>
      `}

      <div class="card">
        <h2>Registro</h2>
        <div class="prot-linha"><span>Dias com registro alimentar</span><strong>${r.diasComComida} de ${r.decorridos}</strong></div>
        <div class="prot-linha"><span>Dias com pesagem</span><strong>${r.diasComPeso} de ${r.decorridos}</strong></div>
        <div class="prot-linha"><span>Média de ingestão</span><strong>${n(r.mediaIngestao)} kcal/dia</strong></div>
        ${r.desvioDoAlvo != null ? `<div class="prot-linha"><span>Desvio do alvo</span><strong>${r.desvioDoAlvo > 0 ? '+' : ''}${n(r.desvioDoAlvo)} kcal/dia</strong></div>` : ''}
        ${cobertura < 100 && r.decorridos > 0 ? `
          <p class="meta prot-alerta">⚠ Faltam ${r.decorridos - r.diasComComida} dia(s) de registro. Isso não é detalhe: se os dias que ficaram de fora foram os de maior ingestão, a média sai baixa e o gasto calculado sai menor que o real — e o ajuste iria para o lado errado.</p>
        ` : ''}
      </div>

      ${r.subnotificacao ? `
        <div class="card">
          <h2>Ressalva sobre o registro</h2>
          <p class="meta">Sua avaliação: ${r.subnotificacao > 0 ? 'falta' : 'sobra'} <strong>${n(Math.abs(r.subnotificacao))}%</strong> no registro — o que foi comido de verdade é ~${n(Math.abs(r.subnotificacao))}% ${r.subnotificacao > 0 ? 'maior' : 'menor'} que o lançado${r.viesKcal != null ? `, ou seja ${r.viesKcal > 0 ? '+' : ''}${r.viesKcal} kcal/dia` : ''}.</p>
          ${r.getAjustado != null ? `
            <div class="prot-linha"><span>GET medido (use para a meta)</span><strong>${r.get} kcal/dia</strong></div>
            <div class="prot-linha"><span>GET corrigido (compare com a fórmula)</span><strong>${r.getAjustado} kcal/dia</strong></div>
            <p class="meta" style="margin-top:8px">Erro de registro entra na conta <strong>1:1</strong>: a variação de peso vem da balança e não tem erro de registro dentro, então o GET desloca inteiro — o intervalo anda, não alarga.</p>
            <p class="meta">A <strong>meta</strong> sai do número medido, não do corrigido: a meta também vai ser registrada com o mesmo viés e o erro se cancela. Usar o corrigido aqui contaria o mesmo erro duas vezes e liberaria comida a mais.</p>
            <p class="meta">O <strong>corrigido</strong> é o que deve ser comparado com a estimativa por fórmula (2.750 kcal) e com os macros em gramas, que são em unidades reais.</p>
          ` : `<p class="meta">Sem GET calculado ainda, não há número corrigido pra mostrar.</p>`}
        </div>
      ` : ''}

      <div class="card">
        <h2>Médias semanais</h2>
        <p class="meta">Do jeito que foi combinado: 7 primeiros dias contra 7 últimos.</p>
        <div class="prot-linha"><span>Primeiros 7 dias</span><strong>${n(r.semana1, 2)} kg</strong></div>
        <div class="prot-linha"><span>Últimos 7 dias</span><strong>${n(r.semanaFinal, 2)} kg</strong></div>
        <div class="prot-linha"><span>Variação</span><strong>${r.variacaoSemanal == null ? '—' : `${r.variacaoSemanal > 0 ? '+' : ''}${n(r.variacaoSemanal, 2)} kg`}</strong></div>
        ${r.inclinacaoDia != null ? `<p class="meta" style="margin-top:8px">Pela reta de tendência de todas as pesagens: ${r.inclinacaoDia > 0 ? '+' : ''}${n(r.inclinacaoDia * 1000, 0)} g/dia. É essa inclinação que entra na conta do gasto, e não a diferença entre as duas médias — ela aproveita todas as pesagens em vez de só a posição dos dois blocos.</p>` : ''}
        <canvas id="prot-chart" style="height:180px;margin-top:10px"></canvas>
      </div>

      <div class="card">
        <h2>Resumo para a consulta</h2>
        <textarea id="prot-resumo" readonly style="min-height:260px;font-family:monospace;font-size:0.78rem">${Util.escapeHtml(resumoTexto(r))}</textarea>
        <button class="secondary" id="prot-copiar" style="margin-top:8px">Copiar resumo</button>
      </div>

      <div class="menu-list">
        <div class="menu-item" id="prot-editar">
          <div><div>Ajustar protocolo</div><div class="meta">Início, alvo de calorias e duração</div></div>
          <span class="chev">›</span>
        </div>
      </div>
    `;

    const canvas = document.getElementById('prot-chart');
    const pontos = pesos
      .filter(p => p.date >= r.inicio && p.date <= r.fim)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(p => ({ label: Util.fmtDate(p.date).slice(0, 5), value: p.peso }));
    if (canvas) drawLineChart(canvas, pontos, { trend: pontos.length >= 3 ? Util.movingAverage(pontos, 5) : null });

    document.getElementById('prot-copiar').addEventListener('click', () => {
      const ta = document.getElementById('prot-resumo');
      ta.select();
      navigator.clipboard.writeText(ta.value).then(
        () => alert('✅ Resumo copiado.'),
        () => alert('Não consegui copiar sozinho — o texto já está selecionado, use copiar.')
      );
    });
    document.getElementById('prot-editar').addEventListener('click', () => api.goToSub('protocolo-config'));
  }

  function renderConfig($app, state, api, c) {
    const atual = c || config();
    $app.innerHTML = `
      <div class="card">
        <h2>Protocolo de medição do gasto</h2>
        <p class="meta">Come um valor fixo por alguns dias, registra tudo, pesa todo dia nas mesmas condições e não muda o exercício. No fim, o quanto o peso andou revela o gasto real — sem depender de fórmula nem de fator de atividade de tabela.</p>
        <label>Primeiro dia</label>
        <input type="date" id="prot-inicio" value="${atual.inicio || Util.todayISO()}">
        <label>Alvo de calorias por dia</label>
        <input type="number" id="prot-vet" value="${atual.vet}">
        <label>Duração (dias)</label>
        <input type="number" id="prot-dias" value="${atual.dias}">
        <p class="meta">A tela avisa se a duração escolhida não foi suficiente para fechar um intervalo confiável, e estima quantos dias ainda faltam.</p>
      </div>

      <div class="card">
        <h2>Ressalva sobre o registro</h2>
        <p class="meta">Se você acha que lançou menos do que comeu, diga o quanto. Registro alimentar erra para baixo (ninguém lança o que não comeu), e esse erro entra na conta do gasto <strong>1:1</strong>. Declarar o palpite põe um número no lugar de uma desconfiança solta — e o resumo explica para que serve cada um dos dois valores. Zero deixa a ressalva de fora.</p>
        <label>Quanto falta no registro (%)</label>
        <input type="number" id="prot-sub" value="${atual.subnotificacao}" min="${SUB_MIN}" max="${SUB_MAX}" step="1">
        <p class="meta">É a porcentagem <strong>sobre o que foi lançado</strong>: 10% quer dizer que o que você comeu de verdade é 10% maior que o registrado. Valor negativo significa o contrário — lancei mais do que comi.</p>
        <label>Observações para a consulta</label>
        <textarea id="prot-obs" style="min-height:90px" placeholder="O que mais a nutri precisa saber e não cabe nos números.">${Util.escapeHtml(atual.observacoes || '')}</textarea>
        <button class="primary" id="prot-salvar" style="margin-top:12px">Salvar</button>
      </div>
    `;
    document.getElementById('prot-salvar').addEventListener('click', () => {
      const inicio = document.getElementById('prot-inicio').value;
      if (!inicio) { alert('Escolha o primeiro dia.'); return; }
      salvarConfig({
        inicio,
        vet: Number(document.getElementById('prot-vet').value) || PADRAO.vet,
        dias: Number(document.getElementById('prot-dias').value) || PADRAO.dias,
        // Clampa aqui também, e não só no cálculo: o que fica salvo é o que volta no campo
        // depois, e campo mostrando 300% com a conta usando 50 seria mentira na cara.
        subnotificacao: Math.max(SUB_MIN, Math.min(SUB_MAX, Number(document.getElementById('prot-sub').value) || 0)),
        observacoes: document.getElementById('prot-obs').value.trim(),
      });
      // Volta pra raiz do protocolo. Quando ainda não havia protocolo nenhum, a config FOI a
      // tela raiz, então não há o que desempilhar — aí re-renderiza no lugar.
      if (state.subView === 'protocolo-config') api.back(); else api.render();
    });
  }

  return { render, renderConfig, calcular, regressao, diasParaPrecisao, resumoTexto, KCAL_POR_KG, PRECISAO_ALVO };
})();
