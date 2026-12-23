# Meu Diário — memória do projeto

App pessoal de saúde/fitness (diário de treino, alimentação, medidas, tarefas) do **Victor**.
Tudo em **português (pt-BR)**: interface, comentários, mensagens de commit e changelog.

## Stack e arquitetura
- **Vanilla JS puro, sem build/framework.** `<script>` normais no `index.html`.
- Estado em **localStorage** (módulo `Storage`) + **IndexedDB** (`PhotoDB`, só fotos).
- **Firebase opcional** (Auth + Firestore, SDK compat via CDN) para login e sincronização na nuvem.
  Se o Firebase não carregar/não estiver configurado, o app roda 100% local (degrada sem quebrar).
- **Deploy**: automático via GitHub Actions ao dar push na `main`. Sai em dois lugares:
  - **Firebase Hosting — `https://diariorubiofitness.web.app` (principal, é onde os usuários entram)**
  - GitHub Pages → `victorrubiolopes.github.io` (espelho)
  Depois do push, acompanhar o run em `/actions` e conferir a versão no ar com
  `curl -s "https://diariorubiofitness.web.app/index.html?cachebust=$(date +%s)" | grep -o '?v=[0-9]*' | sort -u`.

## Mapa de arquivos
- `index.html` — shell + inclusão dos scripts com cache-bust `?v=N`.
- `css/style.css` — todos os estilos; tokens de tema claro/escuro; cores de macro.
- `js/util.js` — helpers. Datas em **fuso LOCAL** via `toLocalISO` (nunca `toISOString`, que é UTC).
- `js/storage.js` — CRUD localStorage: `getAll/getByDate/add/update/remove/saveAll`, `getPerfil/savePerfil`, `mergeSeeds`, `KEYS`.
- `js/db.js` — `PhotoDB` (fotos no IndexedDB).
- `js/parse-plano.js` — `ParsePlano`: lê treino/plano alimentar colados em texto no painel do
  profissional. Funções puras (sem DOM), testáveis com `node`. Regra: erra alto — linha não
  entendida ou alimento fora da biblioteca vira aviso, **nunca some**. Importar só preenche a
  lista de montagem; quem prescreve continua sendo o botão "Enviar".
- `js/cloud.js` — módulo `Cloud`: login, sync, coleções compartilhadas, operações de nutri/admin.
- `js/firebase-config.js` — `FIREBASE_CONFIG` (chaves públicas, ok versionar).
- `js/data/*.js` — catálogos semente: `alimentos`, `exercicios`, `dietas`, `combos`, `treinosPredefinidos`, `planoVictor`, `changelog`.
- `js/views/*.js` — telas: `inicio` (aba "Hoje"), `treino`, `alimentacao`, `medidas`, `fotos`, `exames`, `tarefas`, `historico`, `mais`.
- `js/app.js` — bootstrap, roteamento, FAB e `aplicarSeeds()` (mergeSeeds + migrações de dados).
- `firestore.rules` — regras de segurança do Firestore (NÃO há deploy automático — colar manualmente no Console).

## Como responder ao Victor (pedido dele, 12/12/2026)

**Resposta curta, uma mensagem só.** Ler tudo, analisar, tirar as conclusões e entregar o
resultado — não a investigação. Sem tabela de hipótese descartada, sem passo a passo do
raciocínio, sem repetir o que ele já sabe. O caminho longo vai pro comentário no código ou
pro arquivo de análise, que ficam lá pra quem precisar; a mensagem leva só o que muda alguma
coisa pra ele. Quando a conclusão for "não muda nada", dizer isso em uma linha e parar.

## Convenções (IMPORTANTE seguir sempre)
1. **Cache-bust**: qualquer mudança em JS/CSS exige **subir o `?v=N`** em TODOS os `?v=` do `index.html`
   (compartilham o mesmo número). Sem isso, o navegador serve o arquivo velho.
   `CUR=$(grep -o '?v=[0-9]*' index.html | head -1 | grep -o '[0-9]*'); sed -i "s/?v=$CUR\"/?v=$((CUR+1))\"/g" index.html`
2. **Changelog**: mudança visível ao usuário → adicionar entrada no topo de `js/data/changelog.js`
   (`{ date: 'YYYY-MM-DD', texto: '...' }`, mais recente primeiro). O card "Últimas atualizações" só aparece pra admin.
3. **Validar** todo JS editado com `node -c <arquivo>` antes de commitar.
4. **Alimentos** (`js/data/alimentos.js`): objeto com `categoria` (`'proteina'|'carboidrato'|'fruta'|'legume'|'outro'`)
   + `name, portionLabel, portionGrams, kcal, carbs, sugars, protein, fat, satFat, transFat, fiber, sodium`.
   Valores escalam por `portionGrams`. **O Victor pesa em gramas** — porções são referência; líquidos: `portionGrams` = ml (1ml≈1g).
5. **Fluxo git**: sempre `git fetch origin main` + `git checkout -B claude/add-food-pacoquita-yvhvnl origin/main`
   antes de começar (o Victor commita direto na `main` com frequência entre sessões).
   Depois: commit → push → PR → merge na `main`.

## Strava (conectado em 11/12/2026, leitura via MCP)

Dá acesso às atividades reais do Victor: corrida, musculação, bike, com calorias estimadas
pelo Strava. Serve pra duas coisas que o app sozinho não faz — conferir se o gasto com
exercício mudou entre períodos, e recuperar um treino que não foi lançado à mão.

**O detalhe de musculação vem em `get_strength_workout_details`**, série a série com peso e
reps. Mas o relógio nomeia errado e agrupa de um jeito que engana. Os padrões já observados,
pra não precisar perguntar de novo:

- **"Pull Up" é SEMPRE Abdominal Supra com Carga, qualquer carga.** Barra fixa com peso
  adicional não existe na rotina dele. Já apareceu com 20kg (04/12) e com 10kg (22/11) — a
  regra é o nome, não o peso. A barra fixa de verdade dele é a Gráviton, que o relógio grava
  como "Unknown" com carga alta (40 a 50kg, que é o contrapeso).
- **Exercícios "Unknown" são a maioria.** Identificar pela ORDEM DO PLANO (`treino_planos`)
  mais o peso, não pelo nome.
- **Leg press e panturrilha vêm INTERCALADOS**, porque ele faz panturrilha no descanso do
  leg. No mesmo bloco de peso: **15 reps = Leg Press 45, 10 reps = Panturrilha no Leg Press**.
  Sem isso parece um exercício só com 6 séries.
- **Última série de um exercício pode vir com as 3 somadas** (ex: 55kg × 60 reps = 3×20).
  Ele faz isso de propósito, pra registrar mais rápido.
- **Agachamento Hack aparece como "Squat"**, e a 3ª série costuma cair em "Unknown".
- **"Barbell Deadlift" com halteres leves é Remada Curvada; "Bench Press" com halteres é
  Desenvolvimento Arnold.** O relógio classifica pelo padrão de movimento, não pelo aparelho.
- **TESTE CEGO de 12/12/2026** (identificar pelo Strava e conferir contra o app depois):
  22/11 saiu 6 de 6 exercícios na ordem certa. Mas 24/11 e 01/12 só saíram em parte, e o
  motivo é estrutural: **quando dois exercícios do plano usam o MESMO peso, não dá pra
  separar.** Em 01/12, Crucifixo Inverso e Remada Curvada estão os dois com 10kg e caem num
  bloco só. Reps ajudam às vezes, nome do relógio às vezes — nenhum dos dois sempre.
### Divisão de fonte (regra do Victor, 12/12/2026)

**O que FOI FEITO vem do app. O ESFORÇO vem do Strava.** São domínios separados e não se
discute qual está certo — cada um é autoridade no seu.

- **App manda em**: exercício, carga, reps, séries, comida, peso, medidas. O Victor marca
  certo lá. Os nomes errados do relógio não corrigem nada disso, e não há por que tentar
  consertar o Strava (não dá, de todo jeito — a conexão é só leitura).
- **Strava manda em**: frequência cardíaca, zonas, calorias da sessão, relative effort,
  duração real, ritmo, distância, elevação. **Nada disso o relógio passa pro app**, então
  é o Strava ou é estimativa minha — e medida ganha de estimativa sempre.

Na prática: toda pergunta sobre gasto, intensidade, esforço ou comparação entre períodos
começa puxando o Strava, não calculando por MET. O MET continua no app porque ele precisa
funcionar sem nuvem, mas quando houver sessão no Strava, o número dela é o que vale.

Identificar exercício pelo Strava só vale quando o treino NÃO está no app — aí é o único
jeito de recuperar.

### Frequência cardíaca: teto observado 182, e a configuração do Strava está CERTA

Varri as 16 provas do histórico e os esforços de maior relative effort. **FC máxima observada:
182**, duas vezes — 19/03/2023 (prova de 13k) e **22/03/2026** (trail, no último km de subida a
6,2%). É deste ano, não número velho.

Isso corrigiu duas coisas que eu afirmei em conversa: que o teto era 168 (era só o pico da
sessão mais dura de dezembro) e que a máxima devia ser ~175 (abaixo do que o relógio gravou).

**Mas a terceira afirmação minha, de que o Strava estava configurado errado em ~206, era a
pior das três — e foi invenção.** Eu nunca li a configuração: peguei o piso da Zona 5 e dividi
por 88,9%, que é o padrão de OUTRO esquema de zonas. O Strava aqui põe a Z5 em ~97% da máxima.

    185 / 0,889 = 208   <- o número que eu inventei
    185 / 0,973 = 190   <- a conta certa

**Nunca deduzir um ajuste que dá pra ler.** `get_athlete_zones` devolve as zonas salvas, e o
Victor manda print da tela em dois toques. Eu gastei três rodadas dele num número derivado.

**As zonas salvas batem com os dados dele.** Com a máxima que estava salva (185):

| | FC | zona |
|---|---|---|
| prova de 15k 2023, média de 90 min | 166 | **Z4, bem no piso** |
| máxima observada (2023 e 2026) | 182 | Z5 |
| 10×500m de dezembro, média do tiro | 158 | Z3 |
| ida de bike, média | 146 | Z2 |
| volta de bike, média | 134 | Z2 |

Um esforço máximo de 90 minutos cair exatamente no piso da Z4 é a validação independente que
eu deveria ter procurado antes de acusar a configuração. **Não repetir a tese de que as zonas
do Strava estão deslocadas** — e `js/data/dietas.js`, onde 4 sessões de musculação aparecem na
Zona 1, está correto: com Z1 até 120, musculação é Z1 mesmo.

**Máxima: 185.** Em 23/12/2026 o Victor chegou a pôr 190 e voltou pra 185 na mesma noite.
185 é observada + 3, que é o mais bem calibrado. Não mexer.

**FTP: 180 W**, posto pelo Victor em 23/12/2026 no lugar dos 227 que estavam lá (os dois à
mão — `ftp_is_estimated` é false). Eu tinha dito que os 227 não se sustentavam porque a 24 km/h
o modelo dá ~104 W, e isso era erro de categoria: 104 W é média de trajeto com descida e
semáforo, FTP é o que se sustenta por uma hora. O argumento estava errado mesmo que a conclusão
servisse.

**Melhor evidência de limiar**: a prova de 15k de 25/06/2023, **média 166 por 90 minutos**
(máx 181). Num esforço máximo dessa duração a média ≈ FC de limiar, então o limiar de corrida
dele era ~166, que é 91% de 182 — coerente. **Na bike o limiar fica 5 a 10 batimentos abaixo
do de corrida**, o que põe o dele por volta de 158 a 162.

Por isso o plano de bike é escrito em LIMIAR, não em máxima: limiar se verifica com um teste de
20 min, máxima só aparece em prova. Teste pendente. **A aba "Pedalada"** nas configurações de FC
do Strava aceita zonas próprias de bike — é lá que elas entram quando o teste sair, em vez de
herdar as de corrida, que ficam altas demais.

**Potência: decorativa pra ele.** `has_device_watts` é false em toda pedalada — o Strava estima
pela velocidade, peso e inclinação (107 W de média em 17/12, a 22,8 km/h). E como toda pedalada
tem FC, o relative effort e a carga de treino saem da FC, não da potência. Então o FTP não
alimenta nada que ele olhe — por isso trocar 227 por 180 muda pouco na prática.

Mas os 180 passam num teste que os 227 não passavam: **com eles, a leitura por potência concorda
com a leitura por FC.** As zonas de potência do Strava são percentuais de Coggan sobre o FTP:

| | FTP 227 | FTP 180 | o que a FC diz |
|---|---|---|---|
| pedalada de 17/12 (107 W, FC 134) | Z1 | **Z2** | Z2 |
| trecho plano a 25,9 km/h (145 W, FC 142) | Z2 | **Z3** | Z2/Z3 |

Com 227 o trajeto dele aparecia como pedalada de recuperação, o que a FC desmentia. Ainda assim
é estimativa em cima da estimativa do Strava: só um medidor de potência resolve, e é compra bem
maior que o sensor de cadência que ele já dispensou.

**O trecho plano do teste é um segmento que ele já tem**: "Da Aricanduva até engenheiro Goulart",
5,56 km e 6,2 m de desnível — praticamente plano, e com histórico pra comparar (17/12: 12:52 a
25,9 km/h, FC média 141,6). **Dura ~13 min no ritmo dele, não 20**, então o esforço de 20 min
precisa começar antes do segmento ou seguir depois dele.

- **Os HORÁRIOS das séries não valem nada.** Ele às vezes esquece de marcar e marca no
  descanso, fazendo o exercício enquanto o relógio contava descanso. Peso e reps são
  confiáveis; quando cada série aconteceu, não. Qualquer conta de tempo sob carga,
  densidade ou intervalo tirada daí é lixo — já testei e não serve.

Rodízio dos planos: Costas/bíceps/ombro → Peito/tríceps/abdome → Inferiores, alternando
conforme ele descansa ou não. O dia se identifica pelo exercício âncora: Deadlift+Squat =
Inferiores; Supino = Peito; Barra Fixa = Costas.

**Não dá pra escrever treino no diário por nenhum caminho automático** — a `caixaEntrada` só
aceita `alimentacao`, fixo no código. Treino recuperado do Strava é entregue como texto pro
Victor lançar.

## Modelo de nuvem (Firestore)
- `users/{uid}` — snapshot privado do diário (SYNC_KEYS + perfil). Lê: o dono ou o admin/nutri do paciente.
- `profiles/{uid}` — perfil público (email, displayName, `nutriId`). `nutriId` é gravado **só na criação**, via link de convite.
- `prescricoes/{uid}` — dieta (macros) + plano alimentar (refeições) + plano de treino enviados pela nutri.
- `admins/{uid}` — papel de admin/nutri. `super: true` = dono do app (vê TODOS os pacientes).
- `inviteCodes/{code}` — link de convite (`?convite=CODE`) vincula paciente→nutri no cadastro.
- `sharedFoods` / `sharedExercises` — bibliotecas globais (qualquer logado adiciona; merge em tempo real).
  O `videoUrl` de exercício NÃO é compartilhado direto — passa por aprovação (`pendingVideos`).
- `pendingVideos/{id}` — vídeos de exercício sugeridos aguardando aprovação do admin.
- **Multi-nutri**: cada nutri vê só pacientes com seu `nutriId`; super-admin vê todos e pode reatribuir.
- Regras ficam em `firestore.rules` e **precisam ser coladas no Console** após mudar.

## Notas de implementação
- `Cloud.SYNC_KEYS` NÃO inclui as bibliotecas de alimentos/exercícios (sincronizam item-a-item pelas
  coleções compartilhadas, senão mandaria a lista inteira a cada push — deixava lento).
- Local-first: login é opcional, mas há uma tela de login (gate) quando a nuvem está ativa.
- Onboarding: conta nova vê tela de boas-vindas pedindo peso/altura/idade/sexo/atividade/objetivo.
- **Parâmetros de URL** (lidos no `init()` do `app.js`): `?convite=CODE` vincula paciente→nutri no
  cadastro; `?lancar=<lista>&ref=<refeição>&data=<ISO>` abre a tela de Comida com a refeição montada
  pra conferência. O `lancar` **nunca grava sozinho** — só o toque no botão grava, senão bastaria
  mandar uma URL pra injetar registro no diário de alguém. Fica em memória (não em localStorage):
  é de uso único e não pode sobreviver a um F5. `testes/lancar-link.test.js` trava isso.
- **Caixa de entrada** (`caixaEntrada`): único caminho que lança comida **sem toque do usuário**.
  Um agente externo (conta de login dedicada) deposita a refeição pronta; `aplicarCaixaEntrada()`
  em `cloud.js` lança no diário no login, avisa no sino e apaga o depósito. O que torna isso
  aceitável: o agente **não tem `allow read` em lugar nenhum** (deposita e não enxerga),
  `users/{uid}` segue gravável só pelo dono, e todo lançamento é desfazível **pelos ids**
  guardados na notificação (nunca por data — apagaria o que a pessoa lançou na mão).
  Ferramenta do lado de fora: `ferramentas/depositar-refeicao.js` (lê `DIARIO_AGENTE_EMAIL`/
  `DIARIO_AGENTE_SENHA` do ambiente; recusa depositar se o parser gerou aviso).
  O UID do agente vai na regra, **não** no repositório. `testes/caixa-entrada.test.js` trava tudo isso.
- **Backup**: `Storage.exportAll()` é síncrona e **sem fotos** de propósito — ela alimenta
  `salvarCopiaSeguranca`, que grava o retorno dentro do localStorage, e dataURLs de fotos
  estourariam a cota. O backup com fotos é outro caminho (`exportAll()` + `PhotoDB.allPhotos()`),
  montado em `mais.js`, num arquivo separado. `testes/backup-fotos.test.js` trava isso.
- `aplicarSeeds()` em `app.js` roda migrações one-shot (ex: renomes de grupo muscular, níveis de emagrecimento).

### Navegação (`app.js`)
- 5 abas fixas na barra de baixo (`state.tab`). **Qualquer aba** pode ter subtelas próprias, com
  botão voltar e título no topbar (`SUB_TITLES`). Nasceu dentro de Mais (e por isso já se chamou
  `maisView`), mas o mecanismo nunca teve nada de específico daquela aba; Medidas usa o mesmo.
- Subtelas são **encadeáveis**: `state.subView` é a tela atual, `state.subParam` o argumento dela
  (ex: id do plano em edição) e `state.subStack` as anteriores.
  `api.goToSub(view, param)` empilha, `api.back()` desempilha, `goTo(tab)` zera a pilha.
  Chamada a partir do menu raiz não empilha nada — abrir uma tela e voltar cai no menu.
- **`goToSub` resolve a aba sozinho** por `SUB_TAB` (padrão `'mais'`; só as exceções entram lá).
  NÃO ajustar `state.tab` na mão antes de chamar: era assim que um chamador esquecia e a subtela
  abria com o roteador ainda renderizando a aba anterior. Trocar de aba zera a pilha, porque
  voltar de uma subtela de Medidas pra uma de Mais não é caminho que o usuário percorreu.
- **Botão voltar do celular**: o app mantém UMA entrada sentinela no `history` enquanto houver tela
  aberta; o `popstate` vira `back()` e o `render()` repõe a sentinela se ainda sobrou tela. Sair das
  telas sem usar o voltar (trocar de aba) consome a sentinela na mão, senão o próximo voltar do
  aparelho seria engolido. Tudo isso fica em `sincronizarHistorico()`, chamado no fim do `render()`.
- Padrão de UI pra lista-que-abre-tela: `.menu-list` + `.menu-item` + `.chev`, montado pelos helpers
  `Util.escolhaHtml()` / `Util.menuCardHtml()`. Não inventar CSS novo nem remontar o markup na mão.
- Onde vale tela própria: escolher algo de uma lista, montar/editar (planos de treino, biblioteca,
  dietas, painel do profissional, avaliação corporal). Onde NÃO vale: o registro diário (comida,
  treino, **peso**) — é o que o usuário faz toda hora e sai em 2 toques; navegação ali só adiciona
  atrito. Medidas é o caso que mostra os dois lados: pesar é 2x/semana e fica inline na raiz, a
  avaliação completa é mensal e virou tela.
- **Já aplicado em**: Planos de Treino, Biblioteca de Alimentos, Biblioteca de Exercícios, Combos,
  Minhas Dietas e Medidas. A regra em todas: a **tela raiz é o que a pessoa vem consultar** (a lista;
  em Medidas, a composição corporal), com os caminhos de criação como `.menu-item` abaixo dela; cada
  formulário é uma tela-filha que fecha em `api.back()`, nunca em `api.render()` — voltar pra raiz é
  o que mostra que a ação deu certo.
- Formulário que acumula estado local antes de salvar (itens de um combo, exercícios de um plano)
  repinta só a sub-lista, nunca a tela toda: `api.render()` no meio do preenchimento apaga o que a
  pessoa já montou.
- Toda `subView` precisa de entrada em `SUB_TITLES` (`app.js`), senão o topbar cai no título da aba.
- `node testes/navegacao.test.js` checa isso estaticamente, mais o dono declarado em `SUB_TAB`, mais
  a ausência de ajuste manual de aba. Rodar depois de mexer em roteamento.
