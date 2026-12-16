# Treino App — Design

## Intenção

PWA pessoal, mobile first, para acompanhar treinos com foco em emagrecimento, substituindo a consulta diária a uma planilha de três abas ("Treino do dia", "Fichas", "Treinos"). Uso principal: iPhone, na academia, com a mão suada.

O código é genérico e público. Os dados pessoais ficam num repositório privado derivado do público.

## Objetivos

- Ver o treino do dia, marcar exercícios, anotar carga e cronometrar o descanso.
- Planejar a semana e trocar o treino de um dia pela interface.
- Consultar fichas e roteiros.
- Ver o histórico com gráficos simples (peso, treinos/semana por atividade, km/semana, doses/semana).
- Gerar o resumo do dia e devolvê-lo à planilha (texto, linha TSV, CSV).

## Não objetivos

- Backend, contas, sincronização entre aparelhos.
- Gravar de volta nos CSVs a partir do app (o histórico do app vem só do CSV).
- Notificação com a tela bloqueada (exigiria push com servidor).

## Anti-objetivos

- Dados pessoais no repositório público (nem no histórico do git).
- Tipos de atividade fixos no código.
- Perder o progresso do dia ao recarregar ou bloquear a tela.

## Restrições

- Vite + React + TypeScript strict, Tailwind, PWA offline, Vitest, Playwright com viewport de iPhone.
- Funciona a partir de 360 px, modo escuro automático, pt-BR, alvos de toque ≥ 44 px, rótulos nos campos.
- Nenhum segredo no código.
- CI no GitHub Actions: lint, unitários e E2E a cada push.
- Deploy no Cloudflare Pages ligado ao repositório privado, protegido por Cloudflare Access (código por e-mail).

## Abordagens consideradas

|                   | Como                                                                                                                                                                                          | Troca                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **A (escolhida)** | Repositório público com `exemplo/`; repositório privado (clone) com `data/`, força-adicionada (`git add -f`) apesar do `.gitignore`. Build escolhe a pasta por `DATA_DIR` (padrão `exemplo`). | Dois repositórios; atualização por `git pull upstream main` sem conflito. |
| B                 | Público com `data/` ignorado; deploy local via wrangler.                                                                                                                                      | Deploy deixa de ser automático.                                           |
| C                 | Público; CSVs importados dentro do app.                                                                                                                                                       | Muda o fluxo de atualizar os CSVs.                                        |

O usuário escolheu A.

## Dados

Arquivos em `DATA_DIR`: `fichas.csv`, `historico.csv`, `semana.json`, `roteiros.json`, `atividades.json`.

- **CSV do Excel pt-BR:** separador `;` ou `,` (detectado), aspas, BOM, vírgula decimal, codificação UTF-8 ou Windows-1252 (o plugin do Vite converte).
- **fichas.csv:** tabelas empilhadas. Linha de título `Ficha A (segunda): descrição`, linha de cabeçalho (Exercício; Séries x repetições; Alternativa; Dicas de execução), exercícios, linha em branco. O dia entre parênteses é opcional.
- **historico.csv:** resumo nas primeiras linhas é ignorado; o cabeçalho é a primeira linha cuja primeira célula é `Data`. Colunas: Data, Atividade, Detalhes, Duração (min), Distância (km), Pace (min/km), Calorias, FC média, Álcool (doses), Peso (kg), Observações. Datas `dd/mm/aaaa`, `dd/mm/aa`, `aaaa-mm-dd`, `aaaa-mm-dd hh:mm:ss`, serial do Excel. Vazio ≠ 0. Pode haver mais de um registro na mesma data.
- **atividades.json:** `{ id, nome, rotulo?, roteiro? }`. `nome` é o texto da coluna Atividade da planilha; `rotulo` é o texto exibido. Precisa existir `musculacao` (fichas são registradas como ela).
- **roteiros.json:** `{ id, titulo, atividade, descricao?, exercicios[] }`. Serve para futevôlei, corrida intervalada e treinos avulsos de um dia.
- **semana.json:** `{ dias: Record<DiaSemana, string | string[]>, excecoes?: Record<AAAA-MM-DD, string | string[]> }`. Cada id aponta para ficha, roteiro ou atividade (ids únicos entre os três), ou `descanso`.

Toda leitura é validada (zod). Erro mostra tela com arquivo, linha e campo.

## Estado local (localStorage)

- `treino:v1:dia:AAAA-MM-DD` → `ProgressoDia { treino, itens: Record<nome, { feito, cargaKg? }>, pesoKg?, alcoolDoses?, observacoes? }`.
- `treino:v1:excecoes` → `Record<AAAA-MM-DD, string | string[]>`.
- `treino:v1:descanso` → `{ fimEm: number }` (timestamp do fim do cronômetro).
- Prioridade do plano: exceção da interface > exceção do arquivo > padrão da semana.
- "Hoje" usa a data local, nunca UTC.

## Telas

Barra inferior: Hoje · Semana · Fichas · Histórico · Registrar.

1. **Hoje:** treino(s) do dia. Ficha/roteiro: cartões com nome, séries x reps, alternativa, dicas recolhíveis, caixa "feito", carga (kg). Barra de progresso. Cronômetro de descanso 60/75/90 s, persistido pelo horário de término; no fim: bipe, flash e `navigator.vibrate` onde existir (o Safari do iPhone não vibra). Tela acesa durante o treino (Wake Lock, quando suportado). Atividade sem roteiro ou descanso: mensagem.
2. **Semana:** segunda a domingo, setas para trocar de semana, hoje destacado. Tocar no dia abre a escolha (fichas, roteiros, atividades, descanso, "voltar ao padrão").
3. **Fichas:** fichas e roteiros, recolhíveis.
4. **Histórico:** cartões (peso inicial, atual, variação, treinos, km), gráficos (peso; treinos/semana por atividade, empilhado; km/semana; doses/semana, semanas sem dado distintas de zero), lista dos registros (mais recentes primeiro). Semanas começam na segunda. Chart.js.
5. **Registrar:** formulário (peso, doses, observações, e para atividades sem ficha: duração, distância) e resumo. Detalhes = treino + exercícios feitos com carga; Observações = observações + "não marcados: …". Botões: copiar texto, copiar linha para a planilha (TSV, mesmas colunas), baixar CSV (`;`, UTF-8 com BOM, data `dd/mm/aaaa`, vírgula decimal). Um registro por treino do dia.

## PWA e deploy

- `vite-plugin-pwa`, precache de tudo (os dados entram no bundle).
- `<link rel="manifest" crossorigin="use-credentials">` para funcionar atrás do Cloudflare Access.
- Cloudflare Pages: build `pnpm build`, saída `dist`, variável `DATA_DIR=data` no repositório privado.
- README documenta Access com One-time PIN e sessão longa (30 dias).

## Testes

- Unitários: parser CSV, fichas e histórico (linhas em branco, títulos, datas variadas, `;`/`,`, vírgula decimal), plano, resumo, estatísticas.
- E2E (WebKit iPhone + Chromium 360 px, relógio fixo, clipboard simulado no WebKit): Hoje marcar/carga/recarregar; Semana trocar treino; Registrar gerar e copiar.

## Deixado ao implementador

Estilo visual dentro das regras acima, nomes internos de componentes, ícone do app.
