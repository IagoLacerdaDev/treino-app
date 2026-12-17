# Treino

PWA pessoal, mobile first (com layout próprio para computador), para acompanhar treinos no celular (pensado para o iPhone, na academia). Substitui a consulta diária a uma planilha com as abas "Fichas" e "Treinos".

- **Hoje:** o treino do dia, com caixa de feito, carga (kg), "Como fazer" (dicas, ilustração e vídeo), troca pela alternativa, barra de progresso e cronômetro de descanso (60, 75 e 90 s).
- **Semana:** os sete dias com o treino de cada um e, com rodízio, a semana do ciclo. Tocar num dia troca o treino (salvo no aparelho).
- **Fichas:** consulta de todas as fichas e roteiros.
- **Histórico:** resumo, gráficos (peso, treinos por semana, km por semana, doses por semana) e lista de registros.
- **Registrar:** em três passos: o que você fez ("Fiz", duração e distância de cada treino, atividade fora do plano), como você está (peso, álcool, observações) e salvar no histórico (pedido pronto para o Claude, linha para a planilha, CSV ou resumo em texto).

Sem backend: os dados vêm de arquivos e o progresso do dia fica no `localStorage`. Funciona offline e pode ser adicionado à tela de início.

**Primeira vez?** Siga o [passo a passo](COMO-USAR.md): da cópia privada ao app instalado no celular, começando pelo modelo de emagrecimento. Prefere que o Claude faça a parte técnica? Use o [guia com o Claude](COM-O-CLAUDE.md), com pedidos prontos para colar em cada etapa.

## Modelo pronto: emagrecimento

[`modelos/emagrecimento/`](modelos/emagrecimento/) é um ponto de partida para quem quer emagrecer: musculação de corpo inteiro (fichas A e B) três vezes por semana, corrida duas vezes, um dia de esporte à escolha e um de descanso, num rodízio de 4 semanas:

| Semana       | Seg | Ter               | Qua | Qui               | Sex | Sáb           | Dom      |
| ------------ | --- | ----------------- | --- | ----------------- | --- | ------------- | -------- |
| 1 (base)     | A   | Trote e caminhada | B   | Trote e caminhada | A   | Esporte       | Descanso |
| 2            | B   | Corrida contínua  | A   | Intervalada       | B   | Esporte       | Descanso |
| 3            | A   | Corrida contínua  | B   | Intervalada       | A   | Corrida longa | Descanso |
| 4 (variação) | B   | Bike              | A   | Corrida contínua  | B   | Esporte       | Descanso |

A corrida pode virar outro esporte de dois jeitos: no próprio treino, com "Trocar pela alternativa" (bike, natação, trilha), ou na tela Semana, trocando o dia por qualquer atividade da lista (futebol, futevôlei, beach tennis, natação, dança...).

Para usar: copie os arquivos da pasta para a sua pasta de dados (`data/` no repositório privado) e ajuste `ciclo.inicio` para a segunda-feira em que você vai começar. Para só olhar: `DATA_DIR=modelos/emagrecimento pnpm dev`. É uma sugestão genérica, não uma prescrição: se tiver alguma condição de saúde, confira com um profissional antes.

## Dois repositórios: código público, dados privados

| Repositório        | Conteúdo                               | Visibilidade |
| ------------------ | -------------------------------------- | ------------ |
| `treino-app`       | código e dados fictícios em `exemplo/` | público      |
| `treino-app-dados` | clone do público + sua pasta `data/`   | **privado**  |

O build lê a pasta indicada em `DATA_DIR` (padrão `exemplo`). A pasta `data/` está no `.gitignore` do público, então não vai para lá por engano. No privado ela é adicionada uma vez com `git add -f`, e daí em diante o git acompanha as mudanças normalmente.

### Criar o repositório privado

```bash
git clone https://github.com/<seu-usuario>/treino-app.git treino-app-dados
cd treino-app-dados
git remote rename origin upstream
gh repo create treino-app-dados --private --source . --remote origin
mkdir data   # copie para cá os seus 5 arquivos (veja "Formato dos dados")
git add -f data/
git commit -m "feat: dados pessoais"
git push -u origin main
```

### Trazer atualizações do código

```bash
git pull upstream main
git push
```

Não há conflito: o público nunca tem `data/`.

## Formato dos dados

Cinco arquivos na pasta de dados. Veja os exemplos em [`exemplo/`](exemplo/). Qualquer erro aparece na tela com o arquivo, a linha e o campo.

### `fichas.csv` (aba "Fichas")

Tabelas empilhadas, separadas por linha em branco. Cada uma tem:

1. título: `Ficha A (segunda): pernas, core e cardio` (o dia entre parênteses é opcional);
2. cabeçalho: `Exercício; Séries x repetições; Alternativa; Dicas de execução`, com a coluna opcional `Imagem` no fim;
3. uma linha por exercício.

A `Alternativa` aparece no cartão com o botão "Trocar pela alternativa": o exercício passa a ser feito na outra versão (nome, vídeo e o registro do dia usam a alternativa). A troca fica salva no aparelho, só para aquele dia.

Na coluna `Imagem`, os nomes dos arquivos da pasta `imagens/`, separados por vírgula: `leg-press-1.svg, leg-press-2.svg`. Com dois ou mais, o app alterna as imagens como uma animação.

### `historico.csv` (aba "Treinos")

As linhas de resumo do topo são ignoradas. A tabela começa na linha que tem as colunas `Data` e `Atividade`:

`Data, Atividade, Detalhes, Duração (min), Distância (km), Pace (min/km), Calorias, FC média, Álcool (doses), Peso (kg), Observações`

- Datas: `14/12/2026`, `14/12/26`, `2026-12-14`, `2026-12-14 00:00:00` ou número de série do Excel.
- Números com vírgula (`88,4`) ou ponto.
- Célula vazia é "não informado", diferente de `0`.
- Pode haver mais de um registro no mesmo dia.
- A atividade precisa existir em `atividades.json` (sem diferenciar acento e maiúsculas), ou ser `Descanso`.

### `atividades.json`

```json
[
  { "id": "musculacao", "nome": "Musculação" },
  { "id": "futebol", "nome": "Futebol", "rotulo": "Baba" },
  { "id": "futevolei", "nome": "Futevôlei", "roteiro": "aquecimento-futevolei" }
]
```

- `nome` é o texto da coluna Atividade da planilha.
- `rotulo` (opcional) é o texto exibido no app.
- `roteiro` (opcional) é o roteiro mostrado no dia dessa atividade.
- `musculacao` é obrigatória (as fichas são registradas com ela). `descanso` é reservado.

### `roteiros.json`

Treinos que não são fichas de academia (aquecimento do futevôlei, corrida intervalada) ou treinos avulsos de um dia:

```json
[
  {
    "id": "corrida-intervalada",
    "titulo": "Corrida intervalada na esteira",
    "atividade": "corrida",
    "descricao": "opcional",
    "exercicios": [
      {
        "nome": "Trote + caminhada",
        "seriesReps": "8 x (1:30 + 2:00)",
        "alternativa": "opcional",
        "dicas": "opcional",
        "imagens": ["opcional.gif"]
      }
    ]
  }
]
```

### `imagens/` (opcional)

Imagens dos exercícios (GIF, JPG, PNG, SVG ou WebP), citadas na coluna `Imagem` das fichas ou em `imagens` dos roteiros. No app, aparecem em **Como fazer** (tela Hoje) e **Ver execução** (tela Fichas), junto com um link para vídeos do exercício no YouTube. Vão junto no app e abrem sem internet. Arquivo citado que não existe faz o build falhar.

O crédito de cada imagem fica em `imagens/creditos.json` e aparece embaixo dela:

```json
{ "leg-press-1.svg": "Ilustração: Everkinetic (everkinetic.com), CC BY-SA 4.0" }
```

Use imagens suas ou com licença livre. As ilustrações do [Everkinetic](https://github.com/everkinetic/data) (pasta `dist/svg`, uma posição de relaxamento e outra de tensão por exercício) têm licença CC BY-SA 4.0: podem ser usadas com o crédito ao autor. As de `exemplo/imagens/` vêm de lá. Evite GIFs de sites e bancos de exercícios comuns: quase sempre têm direitos autorais.

### `semana.json`

```json
{
  "dias": {
    "segunda": "A",
    "terca": "futevolei",
    "quarta": "B",
    "quinta": "corrida-intervalada",
    "sexta": "C",
    "sabado": "futebol",
    "domingo": "descanso"
  },
  "excecoes": { "2026-12-25": "descanso", "2026-12-16": ["corrida", "futevolei"] }
}
```

Cada valor é o id de uma ficha, de um roteiro, de uma atividade ou `descanso`, ou uma lista deles (dois treinos no dia). O id não pode repetir entre fichas, roteiros e atividades.

Rodízio de semanas (opcional): `ciclo` faz as semanas variarem. A partir da semana de `inicio`, a semana 1 usa as trocas de `semanas[0]`, a 2 as de `semanas[1]` e assim por diante; depois da última, recomeça. Dia que a semana não cita usa `dias`.

```json
"ciclo": {
  "inicio": "2027-01-04",
  "semanas": [
    { "terca": "corrida-base", "quinta": "corrida-base" },
    { "terca": "corrida-continua", "quinta": "corrida-intervalada", "sabado": "corrida-longa" }
  ]
}
```

A troca feita na tela Semana fica só no aparelho e vale mais que `excecoes`, que vale mais que `ciclo`, que vale mais que `dias`.

## Atualizar os CSVs

1. No Excel, abra a aba "Fichas" e use **Arquivo > Salvar como > CSV**. Qualquer variante serve: separador `;` ou `,`, UTF-8 ou a codificação padrão do Windows.
2. Salve como `data/fichas.csv` no repositório privado.
3. Repita com a aba "Treinos", salvando como `data/historico.csv`.
4. Rode `pnpm validar`. Ele confere os arquivos de `data/` e, se houver problema, lista arquivo, linha e campo de cada um. Corrija até passar, depois faça o commit e o push. (Para ver no navegador: `DATA_DIR=data pnpm dev`.)
5. O Cloudflare Pages publica sozinho. O build dele valida os dados do mesmo jeito: se algo estiver errado, o deploy falha e o site continua na versão anterior, que funciona. No iPhone, feche e abra o app para pegar a versão nova.

Para devolver o treino do dia à planilha, use **Registrar > Copiar linha para a planilha** e cole na primeira célula vazia da coluna Data da aba "Treinos".

## Rodar localmente

Requisitos: Node 22 e pnpm 10.

```bash
pnpm install
pnpm dev                      # com os dados de exemplo
DATA_DIR=data pnpm dev        # com os seus dados (bash)
$env:DATA_DIR="data"; pnpm dev   # com os seus dados (PowerShell)
```

Para abrir no celular na mesma rede: `pnpm dev --host`.

## Testes

```bash
pnpm lint
pnpm typecheck
pnpm test                                        # unitários (Vitest)
pnpm exec playwright install webkit chromium     # uma vez
pnpm test:e2e                                    # E2E: iPhone (WebKit) e 360 px (Chromium)
```

O GitHub Actions roda tudo isso a cada push (`.github/workflows/ci.yml`). Os testes usam os dados de `exemplo/`.

## Deploy no Cloudflare Pages (repositório privado)

1. Cloudflare > **Workers & Pages > Create > Pages > Connect to Git**. Autorize o app da Cloudflare a ver o repositório `treino-app-dados` e selecione-o.
2. Configuração de build:
   - Framework preset: `None`
   - Build command: `pnpm build`
   - Build output directory: `dist`
   - Variáveis de ambiente: `DATA_DIR=data`, `NODE_VERSION=22`, `PNPM_VERSION=10`
3. Salve. Cada push na `main` publica em `https://<projeto>.pages.dev`.

Não há chaves nem segredos no código, e o build não precisa de nenhum.

## Proteger o site com Cloudflare Access (só você entra)

1. Cloudflare > **Zero Trust**. No primeiro acesso, escolha o plano Free (até 50 usuários).
2. **Settings > Authentication > Login methods**: confirme que **One-time PIN** está ativo (código enviado por e-mail).
3. **Access > Applications > Add an application > Self-hosted**:
   - Application domain: `<projeto>.pages.dev`. Adicione também `*.<projeto>.pages.dev` para proteger as prévias.
   - Session duration: **1 month**, para não pedir código a cada treino.
4. Policy: **Allow**, Include > **Emails** > o seu e-mail.
5. Salve e abra a URL numa janela anônima: deve aparecer a tela do Access pedindo o e-mail e o código.

Também é possível ligar **Settings > General > Access policy** no projeto do Pages, mas isso protege só as prévias. O passo 3 protege o domínio principal.

O manifesto do PWA é pedido com `crossorigin="use-credentials"`. Sem isso, o Access bloquearia o manifesto e o ícone na tela de início sairia errado.

## Instalar no iPhone

Abra a URL no Safari, entre com o código do Access, toque em **Compartilhar > Adicionar à Tela de Início**. Depois do primeiro acesso, o app abre mesmo sem internet.

## Limitações conhecidas

- **Vibração:** o Safari do iPhone não permite vibrar pelo navegador. No fim do descanso, o app toca um bipe curto e pisca a borda da tela. O bipe não toca com o iPhone no modo silencioso.
- **Tela bloqueada:** com a tela bloqueada, o aviso não dispara (seria preciso notificação push com servidor). O cronômetro guarda o horário de término e, ao desbloquear, mostra o tempo certo ou "Fim". Enquanto houver exercício pendente, o app tenta manter a tela acesa.
- **Dados por aparelho:** o progresso do dia e as trocas da tela Semana ficam no `localStorage` do aparelho e não sincronizam com outros aparelhos.
- **Histórico só pelo CSV:** o histórico vem só do CSV. O que você registra no app entra nele quando você cola na planilha e exporta de novo.

## Estrutura

```
exemplo/                 dados fictícios (CI e desenvolvimento)
modelos/emagrecimento/   modelo pronto: musculação + corrida em rodízio de 4 semanas
src/dados/               leitura de CSV/JSON, validação (zod), datas
src/dominio/             plano do dia, resumo/exportação, estatísticas, cronômetro
src/armazenamento/       localStorage versionado (prefixo treino:v1:)
src/telas/               Hoje, Semana, Fichas, Histórico, Registrar
src/componentes/         peças de interface reutilizadas
vite-plugin-dados.ts     lê DATA_DIR e corrige a codificação (UTF-8 / Windows-1252)
e2e/                     testes Playwright
docs/superpowers/        design e plano de implementação
```
