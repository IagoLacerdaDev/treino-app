# Treino App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** PWA mobile first que substitui a consulta diária à planilha de treinos, com código público e dados num repositório privado.

**Architecture:** SPA Vite/React sem backend. Um plugin do Vite lê os arquivos de `DATA_DIR`, normaliza a codificação e expõe o texto bruto em `virtual:dados`; a análise e a validação (zod) rodam no navegador, e um erro vira tela. Lógica pura em `src/dados` e `src/dominio` (testada com Vitest); estado do dia no localStorage via `src/armazenamento`.

**Tech Stack:** pnpm, Node 22, Vite, React 19, TypeScript strict, Tailwind CSS 4, zod, Chart.js + react-chartjs-2, vite-plugin-pwa, Vitest, Playwright, ESLint (flat) + Prettier.

**Spec:** `docs/superpowers/specs/2026-12-15-treino-app-design.md`

## Global Constraints

- Textos da interface em pt-BR.
- Largura mínima 360 px; modo escuro por `prefers-color-scheme`.
- Alvos de toque ≥ 44 px (`min-h-11 min-w-11`); todo campo com `<label>`.
- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`.
- Nenhum segredo no código; `data/` no `.gitignore`.
- `DATA_DIR` padrão `exemplo`; dados de exemplo fictícios.
- Datas internas em ISO `AAAA-MM-DD`, data local (nunca `toISOString()` para "hoje").
- Chaves do localStorage prefixadas `treino:v1:`.
- Um commit por task, mensagem `feat(tNN): …` em pt-BR.

## Review Focus

1. CSV salvo pelo Excel em Windows-1252 com acentos → nomes corretos, não `�` (teste no plugin, Task 4).
2. Abrir o app às 22h → "Hoje" é o dia local, não o seguinte (teste `hojeISO` com fuso fixo, Task 3).
3. Célula vazia de Álcool/Peso → `undefined`, nunca 0, e semana sem dado aparece como sem dado no gráfico (testes Tasks 2 e 8).
4. Renomear/reordenar exercício na ficha → progresso salvo por nome não quebra a tela (exercício sumido é ignorado; teste Task 5).
5. Cronômetro com a tela bloqueada → ao voltar mostra o tempo restante correto ou "fim" (teste com relógio falso, Task 6).

---

### Task 1: Estrutura do projeto, tooling e CI básico

**Files:**

- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `.gitignore`, `.nvmrc` (`22`), `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/App.test.tsx`, `.github/workflows/ci.yml`

**Interfaces:**

- Produces: scripts `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `format`.

- [ ] **Step 1:** `git init`, criar arquivos; `.gitignore` com `node_modules`, `dist`, `data/`, `playwright-report`, `test-results`, `*.local`.
- [ ] **Step 2:** Instalar dependências (react, react-dom, zod, chart.js, react-chartjs-2; dev: vite, @vitejs/plugin-react, typescript, tailwindcss, @tailwindcss/vite, vitest, jsdom, @testing-library/react, @testing-library/jest-dom, eslint, typescript-eslint, eslint-plugin-react-hooks, prettier, vite-plugin-pwa, @playwright/test).
- [ ] **Step 3:** Teste `App.test.tsx`: renderiza `<App/>` e encontra o texto "Treino".
- [ ] **Step 4:** Rodar `pnpm lint && pnpm typecheck && pnpm test` → PASS.
- [ ] **Step 5:** CI: job `qualidade` (checkout, pnpm/action-setup, setup-node 22 com cache pnpm, `pnpm install --frozen-lockfile`, lint, typecheck, test, build).
- [ ] **Step 6:** Commit com o spec e este plano: `feat(t01): estrutura do projeto, tooling e CI`.

### Task 2: CSV e utilitários de texto

**Files:**

- Create: `src/dados/csv.ts`, `src/dados/texto.ts`, `src/dados/csv.test.ts`, `src/dados/texto.test.ts`

**Interfaces:**

- Produces:
  - `lerCsv(texto: string): string[][]` — remove BOM, detecta separador pela primeira linha não vazia (`;` se contiver mais `;` que `,`), aceita aspas com `""` e quebra de linha dentro de aspas, `\r\n`/`\n`; linhas sem conteúdo viram `[]`; células com `trim()`.
  - `lerData(texto: string): string | null` → ISO. Aceita `dd/mm/aaaa`, `d/m/aaaa`, `dd/mm/aa` (→ 20aa), `aaaa-mm-dd`, `aaaa-mm-dd hh:mm(:ss)`, serial Excel (inteiro 20000–80000). Data inválida (31/02) → `null`.
  - `lerNumero(texto: string): number | undefined` — vazio → `undefined`; aceita `88,4`, `88.4`, `1.234,5`; não numérico → `NaN`.
  - `formatarDataBR(iso: string): string` → `dd/mm/aaaa`; `formatarNumeroBR(n: number): string` → vírgula decimal, sem zeros à direita.

- [ ] **Step 1:** Testes: `lerCsv` com `;`, com `,`, BOM, aspas com `;` dentro, aspas com quebra de linha, linhas em branco → `[]`; `lerData` nos 6 formatos + `"31/02/2026"` → `null` + `"abc"` → `null`; `lerNumero("")` → `undefined`, `"88,4"` → 88.4, `"0"` → 0, `"x"` → NaN.
- [ ] **Step 2:** `pnpm test src/dados` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm test src/dados` → PASS.
- [ ] **Step 5:** Commit `feat(t02): leitor de CSV e utilitários de data e número`.

### Task 3: Schemas, parsers de fichas e histórico, carregamento

**Files:**

- Create: `src/dados/schemas.ts`, `src/dados/erros.ts`, `src/dados/parse-fichas.ts`, `src/dados/parse-historico.ts`, `src/dados/carregar.ts`, `src/dados/datas.ts`, testes `*.test.ts` de cada um.

**Interfaces:**

- Produces:
  - `schemas.ts`: zod `exercicioSchema`, `fichaSchema`, `roteiroSchema`, `atividadeSchema`, `semanaSchema`, `registroSchema`; tipos `Exercicio`, `Ficha`, `Roteiro`, `Atividade`, `Semana`, `RegistroHistorico`, `DiaSemana = 'segunda'|'terca'|'quarta'|'quinta'|'sexta'|'sabado'|'domingo'`, `RefTreino = string | string[]`.
  - `erros.ts`: `type ErroDados = { arquivo: string; linha?: number; campo?: string; mensagem: string }`.
  - `parseFichas(texto: string): { fichas: Ficha[]; erros: ErroDados[] }` — título por regex `^Ficha\s+(\S+)\s*(?:\(([^)]+)\))?\s*:\s*(.+)$`; título sem cabeçalho na linha seguinte, exercício sem nome ou sem séries, ficha sem exercícios e id repetido viram erro com linha (1-based).
  - `parseHistorico(texto: string): { registros: RegistroHistorico[]; erros: ErroDados[] }` — cabeçalho = primeira linha com célula 0 igual a `Data`; colunas por nome do cabeçalho (normalizado sem acento/caixa); linha vazia ignorada; data inválida, atividade vazia ou número inválido → erro com linha e campo. Cada registro leva `linha: number`.
  - `datas.ts`: `hojeISO(agora?: Date): string` (data local), `diaSemanaDe(iso: string): DiaSemana`, `inicioSemana(iso: string): string` (segunda), `somarDias(iso: string, n: number): string`.
  - `carregar.ts`: `type Dados = { fichas: Ficha[]; roteiros: Roteiro[]; atividades: Atividade[]; semana: Semana; historico: RegistroHistorico[] }`; `carregarDados(brutos: Record<'fichas.csv'|'historico.csv'|'semana.json'|'roteiros.json'|'atividades.json', string>): { ok: true; dados: Dados } | { ok: false; erros: ErroDados[] }`. Valida também: JSON inválido, ids únicos entre fichas/roteiros/atividades, toda referência de `semana` existe ou é `descanso`, `atividade.roteiro` e `roteiro.atividade` existem, existe atividade `musculacao`, toda `RegistroHistorico.atividade` é um `nome` de atividade (erro com linha).

- [ ] **Step 1:** Testes de `parseFichas`: duas fichas separadas por linha em branco; título sem dia; várias linhas em branco seguidas; linha de título com células vazias à direita (`;;;`); exercício sem séries → erro com linha; id repetido → erro.
- [ ] **Step 2:** Testes de `parseHistorico`: resumo de 4 linhas + linha vazia + cabeçalho; datas em `dd/mm/aaaa` e `aaaa-mm-dd 00:00:00` no mesmo arquivo; dois registros na mesma data; Álcool vazio → `undefined` e `0` → 0; Peso `88,4`; linhas vazias no fim; sem cabeçalho → erro.
- [ ] **Step 3:** Testes de `datas.ts` com `TZ=America/Sao_Paulo` (definido em `vitest.config` via `process.env.TZ`): `hojeISO(new Date('2026-12-16T01:30:00Z'))` → `'2026-12-15'`; `diaSemanaDe('2026-12-16')` → `'quarta'`; `inicioSemana('2026-12-20')` → `'2026-12-14'`.
- [ ] **Step 4:** Testes de `carregarDados`: dados válidos → ok; semana apontando para id inexistente → erro com `arquivo: 'semana.json'`; JSON quebrado → erro com o arquivo.
- [ ] **Step 5:** `pnpm test` → FAIL; implementar; `pnpm test` → PASS.
- [ ] **Step 6:** Commit `feat(t03): parsers de fichas e histórico com validação`.

### Task 4: Plugin de dados, dados de exemplo e tela de erro

**Files:**

- Create: `vite-plugin-dados.ts`, `vite-plugin-dados.test.ts`, `src/virtual-dados.d.ts`, `exemplo/{fichas.csv,historico.csv,semana.json,roteiros.json,atividades.json}`, `src/componentes/ErroDados.tsx`, `src/dados/contexto.tsx`, `src/dados/exemplo.test.ts`
- Modify: `vite.config.ts`, `src/App.tsx`

**Interfaces:**

- Produces:
  - `pluginDados(opcoes?: { dir?: string }): Plugin` — dir = `opcoes.dir ?? process.env.DATA_DIR ?? 'exemplo'`; módulo `virtual:dados` exporta `default: Record<nome, string>`; arquivo ausente → erro de build dizendo o caminho; observa os arquivos no dev.
  - `decodificar(buf: Uint8Array): string` — tenta `new TextDecoder('utf-8', { fatal: true })`, senão `windows-1252`.
  - `useDados(): Dados` (contexto; App mostra `<ErroDados erros/>` quando `carregarDados` falha).

- [ ] **Step 1:** Teste `decodificar`: bytes Windows-1252 de `"Exercício"` → `"Exercício"`; UTF-8 com BOM → texto igual.
- [ ] **Step 2:** Teste `exemplo.test.ts`: lê os arquivos de `exemplo/` do disco e `carregarDados` → `ok: true`, 3 fichas, ≥ 20 registros cobrindo ≥ 8 semanas.
- [ ] **Step 3:** Criar os dados fictícios (fichas A/B/C genéricas; roteiros `futevolei`, `corrida-intervalada`; atividades da lista: musculacao, corrida, futebol (rotulo Baba), futevolei, caminhada, danca, corda; semana seg A · ter futevolei · qua B · qui corrida-intervalada · sex C · sáb futebol · dom descanso; histórico com peso decrescente, algumas células vazias, um dia com duas atividades). `historico.csv` com `;` e as 4 linhas de resumo.
- [ ] **Step 4:** Teste do componente `ErroDados`: lista arquivo, linha e mensagem.
- [ ] **Step 5:** `pnpm test && pnpm build` → PASS; `DATA_DIR=naoexiste pnpm build` → falha citando o caminho.
- [ ] **Step 6:** Commit `feat(t04): plugin de dados, exemplos e tela de erro`.

### Task 5: Navegação, PWA, plano do dia e tela Hoje

**Files:**

- Create: `src/dominio/plano.ts`, `src/dominio/plano.test.ts`, `src/armazenamento/local.ts`, `src/armazenamento/progresso.ts`, `src/armazenamento/progresso.test.ts`, `src/componentes/BarraInferior.tsx`, `src/componentes/BarraProgresso.tsx`, `src/componentes/CartaoExercicio.tsx`, `src/telas/hoje/TelaHoje.tsx`, `src/telas/hoje/TelaHoje.test.tsx`, `src/rotas.ts`, `public/icone.svg`, `public/icone-192.png`, `public/icone-512.png`, `public/apple-touch-icon.png`
- Modify: `vite.config.ts` (VitePWA: `registerType: 'autoUpdate'`, manifest pt-BR `display: 'standalone'`, `globPatterns: ['**/*.{js,css,html,svg,png}']`), `index.html` (`lang="pt-BR"`, `viewport-fit=cover`, `apple-mobile-web-app-capable`, `<link rel="manifest" crossorigin="use-credentials">` — usar `manifest: … , injectRegister` e `useCredentials: true` do plugin), `src/App.tsx`

**Interfaces:**

- Consumes: `Dados`, `hojeISO`, `diaSemanaDe`.
- Produces:
  - `type ItemPlano = { tipo: 'ficha'; ficha: Ficha } | { tipo: 'roteiro'; roteiro: Roteiro } | { tipo: 'atividade'; atividade: Atividade } | { tipo: 'descanso' }`
  - `resolverRef(dados: Dados, ref: string): ItemPlano` (atividade com `roteiro` → item roteiro)
  - `planoDoDia(dados: Dados, iso: string, excecoesLocais: Record<string, RefTreino>): { ref: RefTreino; itens: ItemPlano[]; origem: 'padrao'|'arquivo'|'local' }`
  - `idItem(item: ItemPlano): string`, `tituloItem(item: ItemPlano): string`, `exerciciosItem(item: ItemPlano): Exercicio[]`
  - `lerJson<T>(chave: string, schema: ZodType<T>, padrao: T): T` (valor inválido → padrão), `gravarJson(chave, valor)`
  - `type ProgressoDia = { itens: Record<string, { feito: boolean; cargaKg?: number }>; pesoKg?: number; alcoolDoses?: number; observacoes?: string; duracaoMin?: number; distanciaKm?: number }` — chave `treino:v1:dia:${iso}`; itens indexados por `${idItem}::${nomeExercicio}`
  - `useProgresso(iso: string): [ProgressoDia, (f: (p: ProgressoDia) => ProgressoDia) => void]`
  - `useExcecoes(): [Record<string, RefTreino>, (iso: string, ref: RefTreino | null) => void]` — chave `treino:v1:excecoes`
  - Rotas por hash: `#/hoje` (padrão), `#/semana`, `#/fichas`, `#/historico`, `#/registrar`.
- data-testid usados no E2E: `exercicio` (cartão), `progresso-texto` (`"3/11"`).

- [ ] **Step 1:** Testes de `planoDoDia`: padrão da semana; exceção do arquivo vence padrão; exceção local vence arquivo; lista de duas refs → dois itens; `descanso`.
- [ ] **Step 2:** Testes de progresso: grava e relê; JSON corrompido no localStorage → progresso vazio; item de exercício que não existe mais não é contado no progresso (contagem usa os exercícios atuais).
- [ ] **Step 3:** Teste da TelaHoje (data fixa numa segunda do exemplo): mostra título da Ficha A, marcar caixa atualiza `progresso-texto`, campo "Carga (kg)" do exercício tem `<label>`; dicas aparecem só após tocar "Dicas".
- [ ] **Step 4:** `pnpm test` → FAIL; implementar (cartão: checkbox grande `h-11 w-11`, input `inputmode="decimal"`, `<details>` para dicas); `pnpm test` → PASS.
- [ ] **Step 5:** `pnpm build` gera `manifest.webmanifest` e `sw.js` em `dist`.
- [ ] **Step 6:** Commit `feat(t05): navegação, PWA e tela Hoje com progresso salvo`.

### Task 6: Cronômetro de descanso e tela acesa

**Files:**

- Create: `src/componentes/Cronometro.tsx`, `src/dominio/cronometro.ts`, `src/dominio/cronometro.test.ts`, `src/dominio/alerta.ts`, `src/dominio/telaAcesa.ts`
- Modify: `src/telas/hoje/TelaHoje.tsx`

**Interfaces:**

- Produces:
  - `restante(fimEm: number | null, agora: number): number` (segundos inteiros, ≥ 0, arredonda para cima)
  - `useCronometro(): { restanteS: number; ativo: boolean; iniciar(segundos: 60|75|90): void; parar(): void }` — persiste `{ fimEm }` em `treino:v1:descanso`; ao chegar a 0 chama `alertarFim()` uma vez.
  - `alertarFim(): void` — `navigator.vibrate?.([200,100,200])`, bipe de 880 Hz por 300 ms via `AudioContext` (criado no primeiro toque em iniciar), classe de flash na tela.
  - `useTelaAcesa(ativa: boolean)` — `navigator.wakeLock?.request('screen')`, reativa em `visibilitychange`.

- [ ] **Step 1:** Testes de `restante`: `restante(null, x)` → 0; fim em 10,2 s → 11; passado → 0.
- [ ] **Step 2:** Teste do componente com `vi.useFakeTimers()`: iniciar 60, avançar 30 s → "0:30"; recriar componente (simula voltar do bloqueio) com o mesmo localStorage após mais 40 s → "Fim" e `alertarFim` chamado uma vez.
- [ ] **Step 3:** `pnpm test` → FAIL; implementar; `pnpm test` → PASS.
- [ ] **Step 4:** Commit `feat(t06): cronômetro de descanso com alerta e tela acesa`.

### Task 7: Telas Semana e Fichas

**Files:**

- Create: `src/telas/semana/TelaSemana.tsx`, `src/telas/semana/EscolherTreino.tsx`, `src/telas/semana/TelaSemana.test.tsx`, `src/telas/fichas/TelaFichas.tsx`, `src/telas/fichas/TelaFichas.test.tsx`

**Interfaces:**

- Consumes: `planoDoDia`, `useExcecoes`, `inicioSemana`, `somarDias`, `tituloItem`.
- data-testid: `dia-${iso}` (botão do dia), `dia-hoje` marcado com `aria-current="date"`.

- [ ] **Step 1:** Testes Semana: 7 dias de segunda a domingo; hoje com `aria-current="date"`; escolher outro treino num dia grava exceção e o rótulo muda; "Voltar ao padrão" remove a exceção; seta "Próxima semana" mostra a semana seguinte.
- [ ] **Step 2:** Testes Fichas: lista as 3 fichas e os roteiros; abrir uma ficha mostra exercícios com alternativa e dicas.
- [ ] **Step 3:** `pnpm test` → FAIL; implementar (escolha em `<dialog>` com botões ≥ 44 px, agrupado: Fichas, Roteiros, Atividades, Descanso); `pnpm test` → PASS.
- [ ] **Step 4:** Commit `feat(t07): telas Semana e Fichas`.

### Task 8: Histórico com gráficos

**Files:**

- Create: `src/dominio/estatisticas.ts`, `src/dominio/estatisticas.test.ts`, `src/telas/historico/TelaHistorico.tsx`, `src/telas/historico/Graficos.tsx`, `src/telas/historico/TelaHistorico.test.tsx`

**Interfaces:**

- Produces:
  - `resumo(registros): { pesoInicial?: number; pesoAtual?: number; variacao?: number; treinos: number; km: number }` (treinos = registros cuja atividade não é Descanso)
  - `porSemana(registros): Array<{ semana: string /* ISO da segunda */; porAtividade: Record<string, number>; km: number; doses: number | null; peso?: number }>` — semanas contínuas da primeira à última (sem buracos); `doses: null` quando nenhum registro da semana informou álcool; peso = último informado na semana.
  - `serieDePeso(registros): Array<{ data: string; peso: number }>`

- [ ] **Step 1:** Testes: semana sem registro algum aparece com zeros e `doses: null`; semana com um `0` informado → `doses: 0`; dois registros no mesmo dia contam como dois treinos; Descanso não conta; variação = atual − inicial.
- [ ] **Step 2:** Teste da tela: mostra cartões e lista em ordem decrescente de data (Chart.js mockado com `vi.mock('react-chartjs-2')`).
- [ ] **Step 3:** `pnpm test` → FAIL; implementar (Chart.js com registro só de LineElement, BarElement, escalas e Tooltip; cores via CSS vars para modo escuro; doses nulas como `null` → barra ausente com legenda "sem dado"); `pnpm test` → PASS.
- [ ] **Step 4:** Commit `feat(t08): histórico com resumo e gráficos semanais`.

### Task 9: Tela Registrar

**Files:**

- Create: `src/dominio/resumo.ts`, `src/dominio/resumo.test.ts`, `src/telas/registrar/TelaRegistrar.tsx`, `src/telas/registrar/TelaRegistrar.test.tsx`

**Interfaces:**

- Consumes: `planoDoDia`, `useProgresso`, `formatarDataBR`, `formatarNumeroBR`.
- Produces:
  - `COLUNAS_TREINOS = ['Data','Atividade','Detalhes','Duração (min)','Distância (km)','Pace (min/km)','Calorias','FC média','Álcool (doses)','Peso (kg)','Observações'] as const`
  - `montarRegistros(dados: Dados, iso: string, plano: ItemPlano[], p: ProgressoDia): RegistroHistorico[]` — um por item; Detalhes = `tituloItem` + `": "` + feitos (`"Leg press 40 kg"`, sem carga só o nome) separados por `", "`; Observações = `p.observacoes` + `"Não marcados: a, b"`; peso, doses, duração e distância só no primeiro registro; pace calculado (`mm:ss`) quando há duração e distância; descanso → atividade "Descanso", Detalhes "Sem treino".
  - `paraTexto(regs: RegistroHistorico[]): string` (legível, multilinha, pt-BR)
  - `paraTsv(regs): string` (sem cabeçalho, `\t`, data BR, vírgula decimal)
  - `paraCsv(regs): string` (`﻿` + cabeçalho + linhas, `;`, aspas quando há `;`, `"` ou quebra de linha, `\r\n`)
- data-testid: `resumo-texto`; botões "Copiar texto", "Copiar linha para a planilha", "Baixar CSV".

- [ ] **Step 1:** Testes de `montarRegistros`: ficha com 2 de 3 feitos e cargas → Detalhes e "Não marcados" corretos; duas refs no dia → dois registros, peso só no primeiro; pace de 42 min e 6 km → `"7:00"`.
- [ ] **Step 2:** Testes de `paraCsv`: começa com BOM, cabeçalho igual a `COLUNAS_TREINOS.join(';')`, campo com `;` entre aspas, `88,4`; `paraTsv` com 11 colunas.
- [ ] **Step 3:** Teste da tela: preencher peso e doses atualiza o resumo; "Copiar texto" chama `navigator.clipboard.writeText` com o texto e mostra "Copiado".
- [ ] **Step 4:** `pnpm test` → FAIL; implementar (download via `Blob` + `<a download="treino-AAAA-MM-DD.csv">`); `pnpm test` → PASS.
- [ ] **Step 5:** Commit `feat(t09): tela Registrar com texto, linha e CSV`.

### Task 10: Testes E2E e CI completo

**Files:**

- Create: `playwright.config.ts`, `e2e/apoio.ts`, `e2e/hoje.spec.ts`, `e2e/semana.spec.ts`, `e2e/registrar.spec.ts`
- Modify: `.github/workflows/ci.yml`

**Interfaces:**

- `playwright.config.ts`: `webServer: pnpm build && pnpm preview --port 4173`, projetos `iphone` (`devices['iPhone 14']`, WebKit) e `android-360` (Chromium, `viewport: { width: 360, height: 780 }`, `isMobile: true`).
- `e2e/apoio.ts`: fixture que chama `page.clock.setFixedTime(new Date('2026-12-14T10:00:00'))` (segunda) e, via `addInitScript`, substitui `navigator.clipboard.writeText` gravando em `window.__copiado`.

- [ ] **Step 1:** `hoje.spec.ts`: abre `/`, marca 2 exercícios, preenche carga `40` no primeiro, recarrega, vê as 2 caixas marcadas, carga `40` e `progresso-texto` `2/N`.
- [ ] **Step 2:** `semana.spec.ts`: vai em Semana, toca na terça, escolhe "Ficha C", vê o rótulo mudar; recarrega e continua; abre Hoje com relógio na terça e vê Ficha C.
- [ ] **Step 3:** `registrar.spec.ts`: marca um exercício, vai em Registrar, preenche peso `88,4`, clica "Copiar texto", `window.__copiado` contém `"14/12/2026"` e `"88,4"`; "Baixar CSV" dispara download com nome `treino-2026-12-14.csv`.
- [ ] **Step 4:** Teste de acessibilidade rápido em cada tela: todos os `button`, `a`, `input` visíveis com caixa ≥ 44×44 (exceto inputs de texto, altura ≥ 44).
- [ ] **Step 5:** `pnpm exec playwright install --with-deps webkit chromium` e `pnpm test:e2e` → PASS nos dois projetos.
- [ ] **Step 6:** CI: job `e2e` após `qualidade`, instala navegadores, roda `pnpm test:e2e`, sobe `playwright-report` como artefato quando falhar.
- [ ] **Step 7:** Commit `feat(t10): testes E2E e CI completo`.

### Task 11: README e repositório privado com os dados

**Files:**

- Create: `README.md`, `scripts/importar-xlsx.md` (passo a passo de exportação), no repositório privado: `data/*`
- Modify: nada no código.

- [ ] **Step 1:** README (pt-BR): o que é; os dois repositórios (como criar o privado: `git clone` do público, `git remote rename origin upstream`, `git remote add origin <privado>`, `git add -f data/`, `git pull upstream main` para atualizar); formato de cada arquivo de dados; como exportar as abas do Excel para CSV (Salvar como CSV UTF-8, qualquer separador funciona); rodar localmente (`pnpm i`, `pnpm dev`, `DATA_DIR=data pnpm dev`); testes; deploy no Cloudflare Pages (build `pnpm build`, saída `dist`, `DATA_DIR=data`, `NODE_VERSION=22`); Cloudflare Access (Zero Trust → Access → Applications → Self-hosted, domínio `*.pages.dev` do projeto incluindo previews, política Allow com o e-mail, login One-time PIN, sessão 1 mês); adicionar à tela de início no iPhone; limitações (sem vibração no iPhone, sem aviso com tela bloqueada).
- [ ] **Step 2:** Verificação final: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e` → PASS. `git grep -i -E "token|secret|api[_-]?key"` sem segredos.
- [ ] **Step 3:** Commit `docs(t11): README com dados, testes e deploy`.
- [ ] **Step 4:** Criar o repositório privado local (pasta irmã `treino-app-dados`), gerar `data/` a partir da planilha (fichas, histórico, semana do usuário, roteiro avulso de 16/12, rascunhos de futevôlei e corrida intervalada), `DATA_DIR=data pnpm build` e `pnpm test` → PASS; commit `feat: dados pessoais`.
- [ ] **Step 5:** Publicação no GitHub e Cloudflare: feita pelo usuário (ou com confirmação explícita), seguindo o README.
