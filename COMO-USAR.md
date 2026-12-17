# Como usar: passo a passo

Guia para montar o seu próprio app de treino a partir deste repositório, começando pelo modelo de emagrecimento. Leva uns 30 minutos na primeira vez. Os detalhes técnicos de cada arquivo estão no [README](README.md). Se preferir que o Claude faça a parte técnica, use o [guia com o Claude](COM-O-CLAUDE.md).

O que você vai ter no fim: um site só seu (protegido por login com código no e-mail), que funciona como app no celular, com o treino do dia, a semana em rodízio, as fichas e o histórico.

## 0. O que você precisa

- Conta no [GitHub](https://github.com) e no [Cloudflare](https://dash.cloudflare.com) (os dois grátis).
- No computador: [Git](https://git-scm.com), [Node 22](https://nodejs.org) e o pnpm (`npm install -g pnpm@10`). O [GitHub CLI](https://cli.github.com) (`gh`) facilita o passo 1, mas é opcional.

## 1. Criar a sua cópia privada

Os seus dados (peso, histórico) nunca vão para o repositório público. Você trabalha numa cópia **privada**, que continua recebendo as atualizações do código.

```bash
git clone https://github.com/IagoLacerdaDev/treino-app.git treino-app-dados
cd treino-app-dados
git remote rename origin upstream
gh repo create treino-app-dados --private --source . --remote origin
```

Sem o `gh`: crie no site do GitHub um repositório **privado** vazio chamado `treino-app-dados` e rode `git remote add origin https://github.com/<seu-usuario>/treino-app-dados.git`.

## 2. Ver funcionando com os dados de exemplo

```bash
pnpm install
pnpm dev
```

Abra o endereço que aparecer (normalmente `http://localhost:5173`). São dados fictícios, só para conhecer as telas.

## 3. Começar pelo modelo de emagrecimento

Copie o modelo para a pasta `data/`, que é onde ficam os seus dados:

```bash
mkdir data
cp -r modelos/emagrecimento/* data/
```

No PowerShell (Windows):

```powershell
New-Item -ItemType Directory data
Copy-Item -Recurse modelos\emagrecimento\* data\
```

Depois abra `data/semana.json` e troque a data de `"inicio"` (dentro de `"ciclo"`) pela **segunda-feira** em que você vai começar. A semana 1 do rodízio começa nela.

O modelo traz:

| Semana       | Seg | Ter               | Qua | Qui               | Sex | Sáb           | Dom      |
| ------------ | --- | ----------------- | --- | ----------------- | --- | ------------- | -------- |
| 1 (base)     | A   | Trote e caminhada | B   | Trote e caminhada | A   | Esporte       | Descanso |
| 2            | B   | Corrida contínua  | A   | Intervalada       | B   | Esporte       | Descanso |
| 3            | A   | Corrida contínua  | B   | Intervalada       | A   | Corrida longa | Descanso |
| 4 (variação) | B   | Bike              | A   | Corrida contínua  | B   | Esporte       | Descanso |

Depois da semana 4, volta para a 1. É uma sugestão genérica, não uma prescrição: se tiver alguma condição de saúde, confira com um profissional antes.

## 4. Deixar com a sua cara

Tudo é texto e pode ser editado no Excel (os `.csv`) ou no bloco de notas (os `.json`):

| Quero...                                        | Arquivo                          | O que fazer                                                                                                                                                               |
| ----------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| trocar exercícios, séries ou cargas sugeridas   | `fichas.csv`                     | Uma linha por exercício. No Excel, salve como **CSV** (separado por `;` ou `,`).                                                                                          |
| dar uma opção quando o aparelho estiver ocupado | `fichas.csv`, coluna Alternativa | O app mostra o botão **Trocar pela alternativa** no cartão.                                                                                                               |
| mudar o que cai em cada dia                     | `semana.json`, `"dias"`          | Use o id de uma ficha (`A`, `B`...), de um roteiro (`corrida-continua`...), de uma atividade (`futebol`...) ou `descanso`. Dois no mesmo dia: `["corrida", "futevolei"]`. |
| mudar o rodízio                                 | `semana.json`, `"ciclo"`         | Cada semana só lista os dias que mudam. Pode ter quantas semanas quiser, ou apagar o `"ciclo"` para a semana ser sempre igual.                                            |
| trocar o esporte do sábado                      | `semana.json` ou a tela Semana   | No arquivo, troque `esporte` por `futebol`, `futevolei`, `natacao`... Pelo app, toque no dia na tela Semana.                                                              |
| acrescentar um esporte que não está na lista    | `atividades.json`                | Adicione `{ "id": "volei", "nome": "Vôlei" }`.                                                                                                                            |
| colocar ilustração num exercício                | pasta `imagens/` e coluna Imagem | Ponha o arquivo na pasta e escreva o nome na coluna Imagem. Use só imagens que você pode usar (veja o README).                                                            |
| registrar o seu peso inicial                    | `historico.csv`                  | Pode começar vazio. O app vai alimentando com o passo 8.                                                                                                                  |

## 5. Conferir

```bash
pnpm validar
```

Se algo estiver errado, ele mostra o arquivo, a linha e o campo. Corrija e rode de novo até passar. Para ver no navegador com os seus dados:

```bash
DATA_DIR=data pnpm dev
```

No PowerShell: `$env:DATA_DIR="data"; pnpm dev`

## 6. Publicar

Salve os dados no seu repositório privado (o `-f` é necessário só na primeira vez, porque `data/` é ignorada no público):

```bash
git add -f data/
git commit -m "meus dados"
git push -u origin main
```

Depois, no Cloudflare: **Workers & Pages > Create > Pages > Connect to Git**, escolha `treino-app-dados` e configure:

- Build command: `pnpm build`
- Build output directory: `dist`
- Variáveis de ambiente: `DATA_DIR=data`, `NODE_VERSION=22`, `PNPM_VERSION=10`

Em uns 2 minutos o site está em `https://treino-app-dados.pages.dev` (ou o nome que você escolher).

## 7. Proteger (só você entra)

Siga [Proteger o site com Cloudflare Access](README.md#proteger-o-site-com-cloudflare-access-só-você-entra) no README: em resumo, Zero Trust > Access > Applications > Self-hosted, com o domínio do site, sessão de 1 mês e permissão só para o seu e-mail. A partir daí, para abrir o site é preciso digitar o código que chega no e-mail (uma vez por mês).

## 8. Instalar no celular e usar

No iPhone, abra o site no Safari, entre com o código e toque em **Compartilhar > Adicionar à Tela de Início**. No Android, no Chrome, menu > **Instalar app**.

No dia a dia:

1. **Hoje:** abre direto no treino do dia. Marque cada exercício feito e anote a carga. **Como fazer** mostra dicas, ilustração e vídeo. **Trocar pela alternativa** troca o exercício quando o aparelho estiver ocupado. O cronômetro de descanso fica no rodapé.
2. **Semana:** mostra a semana do rodízio. Tocou num dia, troca o treino dele (por exemplo, corrida virou futevôlei).
3. **Registrar**, no fim do dia, em três passos:
   1. **O que você fez:** marque **Fiz** em cada treino feito (vale mesmo sem ter marcado os exercícios). Em corrida, futevôlei e afins, informe a duração e a distância. Fez algo fora do plano (correu no lugar do futevôlei, por exemplo)? Toque em **Fiz outra atividade**.
   2. **Como você está:** peso, doses de álcool e observações.
   3. **Salvar no histórico:** o app não grava sozinho. Escolha um caminho:
      - **Copiar para o Claude:** cole numa conversa com o Claude que tenha acesso ao seu repositório privado. O texto já pede para adicionar as linhas ao `data/historico.csv`, e ele faz o commit e o push;
      - **Copiar linha para a planilha:** cole na primeira célula vazia da coluna Data da aba Treinos, salve a aba como `data/historico.csv` e faça commit e push;
      - **Baixar CSV:** para juntar ao `historico.csv` no computador.
4. **Histórico:** peso, treinos e km por semana, atualizados a cada push.

O progresso do dia fica salvo no próprio celular. Depois de cada publicação, feche e abra o app para pegar a versão nova.

## 9. Receber melhorias do app

De vez em quando, puxe as novidades do repositório público. Os seus dados não são tocados:

```bash
git pull upstream main
git push
```

## Se algo der errado

- **O app mostra uma lista de erros:** é o mesmo resultado do `pnpm validar`. Corrija o arquivo e a linha indicados.
- **O deploy no Cloudflare falhou:** quase sempre é erro nos dados. O site continua na versão anterior até você corrigir.
- **Acentos estranhos depois de salvar no Excel:** não precisa fazer nada, o app entende tanto UTF-8 quanto a codificação padrão do Windows.
- **O celular não mostra a mudança:** feche o app por completo e abra de novo.
