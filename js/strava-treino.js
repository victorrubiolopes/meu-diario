// Traduz o que o relógio gravou no Strava para os exercícios do plano do Victor.
//
// Por que isso precisa existir: o relógio nomeia errado e agrupa de um jeito que engana. Ele
// grava "Pull Up" para abdominal com carga, "Squat" para agachamento hack, e a maioria das
// séries vem como "Unknown". O que ele acerta sempre é PESO e REPS — e é só com esses dois
// que dá para reconstruir o treino, cruzando com a ordem do plano.
//
// O QUE ELE NÃO ACERTA, e está medido: os HORÁRIOS das séries. O Victor às vezes esquece de
// marcar e marca durante o descanso, então o relógio grava carga quando ele descansava. Por
// isso nada aqui usa timestamp — só a ordem em que as séries aparecem.
//
// Funções puras, sem DOM e sem rede, testáveis com node. Mesma regra do ParsePlano: erra
// alto. Bloco que não dá para atribuir com segurança vira aviso e entra marcado como
// ambíguo, nunca é chutado para cima de um exercício.
(function (raiz) {
  'use strict';

  // Nome do relógio -> exercício real. O peso não entra na regra: "Pull Up" já apareceu com
  // 20kg (04/12) e com 10kg (22/11), e é abdominal nos dois casos. A barra fixa de verdade
  // do Victor é a Gráviton, que o relógio grava como "Unknown" com 40 a 50kg de contrapeso.
  const APELIDOS = {
    'pull up': 'Abdominal Supra com Carga',
    'sit up': 'Abdominal Remador',
    'crunch': 'Abdominal Supra com Carga',
    'squat': 'Agachamento Hack',
    // O relógio às vezes ACERTA o exercício e dá o nome em inglês — no treino de 13/12 ele
    // nomeou os cinco corretamente. Quando isso acontece o nome vale mais que a ordem do
    // plano, porque sobrevive a ele pular ou trocar um exercício.
    'incline barbell bench press': 'Banco Supino Inclinado',
    'barbell bench press': 'Banco Supino Inclinado',
    'bench press': 'Banco Supino Inclinado',
    'dumbbell fly': 'Crucifixo Inclinado com Halteres',
    'dumbbell pullover': 'Pullover com Halteres',
    'skull crusher': 'Tríceps Testa Barra Reta',
    'curl': 'Rosca Direta Barra W',
    'row': 'Remada Curvada com Halteres (Pegada Neutra)',
    'leg press': 'Leg Press 45',
    'leg curl': 'Mesa Flexora',
    'leg extension': 'Cadeira Extensora',
    'calf raise': 'Panturrilha no Leg Press',
    'lateral raise': 'Elevação Lateral',
    'barbell deadlift': 'Levantamento Terra',
    'deadlift': 'Levantamento Terra',
  };

  // Exercício âncora -> plano. O dia se identifica pelo que só ele tem.
  const ANCORAS = [
    { re: /deadlift|terra/i, comReps: /squat|agachamento/i, plano: 'Inferiores' },
    { re: /bench press|supino/i, plano: 'Peito' },
    { re: /pull up|barra fixa|lat/i, plano: 'Costas' },
  ];

  function norm(s) { return String(s || '').trim().toLowerCase(); }
  function numero(v) {
    if (v == null) return null;
    const m = String(v).match(/-?\d+(?:[.,]\d+)?/);
    return m ? Number(m[0].replace(',', '.')) : null;
  }

  // 0 kg é AUSÊNCIA de carga, não carga de zero quilo: é o que o relógio grava em exercício
  // de peso corporal e em alongamento. Tratar como número quebrava tudo — a variação
  // relativa não existe com referência zero, então cada série virava um exercício, e elas
  // consumiam os primeiros nomes do plano, embaralhando o treino inteiro a partir dali.
  function carga(v) {
    const n = numero(v);
    return n === 0 ? null : n;
  }

  // Agrupa séries num bloco = um exercício. Agrupar por peso IGUAL não serve: dentro de um
  // mesmo exercício ele sobe a carga (supino de 40, 40, 50). O que marca a troca de exercício
  // é um SALTO GRANDE de peso — no treino de peito de 22/11 as transições reais foram
  // 50→18, 18→8, 8→15 e 20→10, todas acima de 40%, enquanto as variações dentro do mesmo
  // exercício ficaram em 0% e 25%. Daí o limiar.
  // Nenhum limiar de peso sozinho resolve, e os dois casos reais mostram por quê:
  //   22/11, tríceps:  15 → 20kg (+33%) é o MESMO exercício
  //   17/12, costas:   16 → 22kg (+37,5%) é TROCA de exercício
  // Quatro pontos percentuais separando casos opostos — ajustar o limiar só troca qual dos
  // dois quebra. O sinal que faltava é outro: o plano dele é SEMPRE 3 séries por exercício.
  // Então o limiar fica folgado (40%, que o maior salto interno conhecido, 40→50kg, não
  // alcança) e a contagem de séries resolve o resto.
  const SALTO = 0.40;
  const SERIES_POR_EXERCICIO = 3;
  function blocos(sets) {
    const out = [];
    (sets || []).forEach(s => {
      const peso = carga(s.weight && s.weight.value !== undefined ? s.weight.value : s.weight);
      const reps = numero(s.reps && s.reps.value !== undefined ? s.reps.value : s.reps);
      const nome = String(s.exercise_name || s.name || '').trim();
      const conhecido = nome && nome.toLowerCase() !== 'unknown' ? nome : null;
      const ultimo = out[out.length - 1];
      let mesmo = false;
      if (ultimo) {
        const ref = ultimo.peso;
        // Sem carga nos dois lados: só junta se as repetições forem parecidas. Senão o
        // alongamento de 40 reps grudaria na barra fixa de 8.
        if (ref == null && peso == null) {
          const refReps = ultimo.series[ultimo.series.length - 1].reps;
          mesmo = !refReps || !reps || Math.abs(reps - refReps) / Math.max(reps, refReps) < 0.5;
        }
        else if (ref != null && peso != null && ref > 0) mesmo = Math.abs(peso - ref) / ref < SALTO;
        // Nome conhecido e diferente do anterior quebra o bloco mesmo sem salto de peso:
        // o relógio errar o nome é comum, inventar um nome novo no meio de um exercício não.
        if (mesmo && conhecido && ultimo.nomes.length && !ultimo.nomes.includes(conhecido)) mesmo = false;
        // Bloco já completo e alguma coisa mudou (carga ou nome) = exercício novo. É isto
        // que separa 16→22kg de 15→20kg: no primeiro o bloco já tinha as 3 séries, no
        // segundo ainda estava na primeira.
        if (mesmo && ultimo.series.length >= SERIES_POR_EXERCICIO) {
          const mudouPeso = ref != null && peso != null && ref !== peso;
          const mudouNome = conhecido && ultimo.nomes.length && !ultimo.nomes.includes(conhecido);
          const nomeNovo = conhecido && !ultimo.nomes.length;
          if (mudouPeso || mudouNome || nomeNovo) mesmo = false;
        }
      }
      if (mesmo) {
        ultimo.series.push({ reps, nome });
        if (peso != null) ultimo.peso = peso;
        if (conhecido && !ultimo.nomes.includes(conhecido)) ultimo.nomes.push(conhecido);
      } else {
        out.push({ peso, series: [{ reps, nome }], nomes: conhecido ? [conhecido] : [] });
      }
    });
    return out;
  }

  // Leg press e panturrilha vêm INTERCALADOS no mesmo peso, porque ele faz panturrilha no
  // descanso do leg. Sem separar, parece um exercício só com 6 séries.
  // No mesmo bloco: 15 reps = Leg Press 45, 10 reps = Panturrilha no Leg Press.
  function separarLegPanturrilha(bloco, plano) {
    // SÓ no dia de perna. Fora dele, reps variadas dentro de um bloco são só reps variadas.
    if (plano !== 'Inferiores') return [bloco];
    const leg = bloco.series.filter(s => s.reps >= 13);
    const pant = bloco.series.filter(s => s.reps != null && s.reps < 13);
    if (leg.length && pant.length) {
      return [
        { peso: bloco.peso, series: leg, nomes: bloco.nomes, sugestao: 'Leg Press 45' },
        { peso: bloco.peso, series: pant, nomes: [], sugestao: 'Panturrilha no Leg Press' },
      ];
    }
    return [bloco];
  }

  // Uma série com reps muito acima do normal são as 3 somadas: ele registra assim de
  // propósito, pra ser mais rápido. 55kg x 60 reps é 3x20, não uma série de 60.
  function expandirSerieSomada(serie, repsTipico) {
    if (!serie.reps || !repsTipico) return [serie];
    if (serie.reps >= repsTipico * 2.5) {
      const n = Math.round(serie.reps / repsTipico);
      if (n >= 2 && n <= 4) {
        return Array.from({ length: n }, () => ({ reps: Math.round(serie.reps / n), nome: serie.nome, somada: true }));
      }
    }
    return [serie];
  }

  function identificarPlano(sets) {
    const nomes = (sets || []).map(s => String(s.exercise_name || '')).join(' ');
    const temSquat = /squat/i.test(nomes);
    for (const a of ANCORAS) {
      if (!a.re.test(nomes)) continue;
      if (a.comReps && !a.comReps.test(nomes) && !temSquat) continue;
      return a.plano;
    }
    return null;
  }

  // Monta os exercícios a partir dos blocos e do plano (lista de nomes na ordem).
  // Quando dois exercícios do plano dividem o mesmo peso não há como separá-los: o bloco
  // sai marcado como ambíguo e a decisão fica com quem for conferir.
  function montar(sets, planoExercicios, planoNome) {
    const avisos = [];
    const tipoPlano = planoNome || identificarPlano(sets);
    let bs = blocos(sets);
    // alongamento/aquecimento: bloco sem peso e com uma série só
    bs = bs.filter(b => !(b.peso == null && b.series.length === 1));
    bs = bs.reduce((acc, b) => acc.concat(separarLegPanturrilha(b, tipoPlano)), []);

    const plano = Array.isArray(planoExercicios) ? planoExercicios.slice() : [];
    const exercicios = bs.map((b, i) => {
      let nome = b.sugestao || null;
      let ambiguo = false;
      if (!nome && b.nomes.length) {
        const apelido = APELIDOS[norm(b.nomes[0])];
        // O NOME DO RELÓGIO SÓ VALE SE FOR PLAUSÍVEL PARA O DIA. Ele classifica pelo padrão
        // de movimento e não pelo aparelho, então chama de "Barbell Deadlift" a remada
        // curvada com halteres e de "Bench Press" o desenvolvimento Arnold. Traduzido ao pé
        // da letra, isso punha levantamento terra e supino num treino de costas.
        // Quando o nome traduzido não está no plano daquele dia, o plano manda — e fica o
        // aviso, porque a discordância é informação, não ruído.
        if (apelido && (!plano.length || plano.includes(apelido))) {
          nome = apelido;
        } else if (apelido && plano[i]) {
          avisos.push(`O relógio chamou o bloco de ${b.peso == null ? 'peso corporal' : b.peso + 'kg'} de "${apelido}", que não está no plano do dia — usei "${plano[i]}", da ordem do plano.`);
        }
      }
      if (!nome) {
        if (plano[i]) { nome = plano[i]; }
        else { nome = b.nomes[0] || 'Exercício não identificado'; ambiguo = true; }
      }
      const repsTipico = b.series.length > 1
        ? Math.round(b.series.filter(s => s.reps).reduce((a, s) => a + s.reps, 0) / b.series.filter(s => s.reps).length)
        : null;
      const series = b.series.reduce((acc, s) => acc.concat(expandirSerieSomada(s, repsTipico)), []);
      if (series.some(s => s.somada)) {
        avisos.push(`${nome}: a última série vinha com as repetições somadas e foi dividida.`);
      }
      if (ambiguo) avisos.push(`Bloco de ${b.peso}kg não bateu com nenhum exercício do plano.`);
      return {
        name: nome,
        sets: String(series.length),
        reps: String(series[0] && series[0].reps != null ? series[0].reps : ''),
        weight: b.peso == null ? '' : String(b.peso),
        weights: series.map(() => (b.peso == null ? '' : String(b.peso))),
        repsFeitas: series.map(s => (s.reps == null ? '' : String(s.reps))),
        done: series.map(() => true),
        obs: 'importado do Strava — conferir',
        ambiguo: ambiguo || undefined,
      };
    });

    // Dois exercícios com o mesmo peso caem num bloco só: não dá pra separar, e dizer isso
    // é mais útil do que escolher um dos dois.
    const porPeso = {};
    exercicios.forEach(e => { porPeso[e.weight] = (porPeso[e.weight] || 0) + 1; });
    if (plano.length > exercicios.length) {
      avisos.push(`O plano tem ${plano.length} exercícios e o relógio gravou ${exercicios.length} blocos de peso — provavelmente dois exercícios usaram a mesma carga e ficaram juntos.`);
    }
    return { exercicios, avisos, plano: tipoPlano };
  }

  // ---------------------------------------------------------------------------------------
  // Para onde cada esporte do Strava vai no diário. O app tem TRÊS listas separadas, e o
  // destino muda o que precisa ser gravado: corrida quer distância e tempo, cardio quer
  // modalidade, musculação quer a lista de exercícios.
  //
  // As modalidades de cardio são exatamente as sete do seletor em js/views/treino.js. Usar
  // uma string fora dessa lista criaria um registro que a tela não sabe mostrar de volta.
  const DESTINOS = {
    WeightTraining:    { lista: 'treino' },
    Run:               { lista: 'corridas' },
    TrailRun:          { lista: 'corridas' },
    VirtualRun:        { lista: 'corridas' },
    Ride:              { lista: 'cardio', modalidade: 'Bicicleta (rua)' },
    MountainBikeRide:  { lista: 'cardio', modalidade: 'Bicicleta (rua)' },
    GravelRide:        { lista: 'cardio', modalidade: 'Bicicleta (rua)' },
    VirtualRide:       { lista: 'cardio', modalidade: 'Bicicleta ergométrica' },
    Elliptical:        { lista: 'cardio', modalidade: 'Elíptico' },
    StairStepper:      { lista: 'cardio', modalidade: 'Escada / simulador' },
    Rowing:            { lista: 'cardio', modalidade: 'Remo' },
    VirtualRow:        { lista: 'cardio', modalidade: 'Remo' },
    // Caminhada e trilha entram como esteira porque é a modalidade de caminhada que o app
    // tem — o MET é o mesmo, e o nome no seletor é o que menos importa aqui.
    Walk:              { lista: 'cardio', modalidade: 'Esteira (caminhada)' },
    Hike:              { lista: 'cardio', modalidade: 'Esteira (caminhada)' },
    Workout:           { lista: 'cardio', modalidade: 'Outro' },
  };

  // Esporte desconhecido vira cardio 'Outro' em vez de sumir: o diário perder um treino é
  // pior do que ele entrar com a modalidade genérica, que a pessoa corrige em dois toques.
  function destinoDe(sportType) {
    return DESTINOS[sportType] || { lista: 'cardio', modalidade: 'Outro' };
  }

  const api = { blocos, montar, identificarPlano, separarLegPanturrilha, expandirSerieSomada, APELIDOS, DESTINOS, destinoDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.StravaTreino = api;
}(typeof globalThis !== 'undefined' ? globalThis : this));
