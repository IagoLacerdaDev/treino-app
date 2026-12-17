# Montar o seu app de treino com o Claude

Passo a passo para quem quer o próprio app de treino a partir deste repositório, deixando o Claude fazer a parte técnica. Você descreve o que quer, ele edita os arquivos, confere e publica. Se preferir fazer tudo à mão, siga o [COMO-USAR.md](COMO-USAR.md).

**No fim você terá:**

- um site só seu, que funciona como app no celular e é protegido por um código enviado ao seu e-mail;
- o treino do dia, a semana, as fichas e o histórico com gráficos;
- uma rotina de fim de dia em que você cola o resumo numa conversa com o Claude e ele atualiza o seu histórico.

Cada etapa traz um **pedido pronto** para colar no Claude. Troque o que estiver entre `<...>`.

## 0. Antes de começar (uma vez)

Você precisa de:

- **Contas no GitHub e no Cloudflare.** As duas são grátis. É você quem cria as contas e faz os logins. Nunca cole senhas, códigos de verificação ou tokens na conversa.
- **[Claude Code](https://claude.com/claude-code):** o app do Claude para computador (aba **Code**) ou o comando `claude` no terminal. Ele precisa trabalhar numa pasta do seu computador para editar arquivos e rodar comandos.
- **Programas no computador:**
  - [Git](https://git-scm.com), [Node 22](https://nodejs.org) e o [GitHub CLI](https://cli.github.com) (`gh`).
  - Para fazer login no GitHub pelo `gh`, rode `gh auth login` no terminal e siga as instruções. O login é você quem faz.

Crie uma pasta vazia, por exemplo `Treino`, e abra o Claude Code nela.

> Dica: o Claude pede a sua confirmação antes de publicar (push) e antes de ações que não dá para desfazer. Leia o que ele vai fazer e só então aprove.

## 1. Criar a sua cópia privada

Os seus dados (peso, histórico) ficam num repositório **privado**, que continua recebendo as melhorias do app público.

**Pedido:**

```text
Quero montar o meu app de treino a partir de https://github.com/IagoLacerdaDev/treino-app.
1. Clone esse repositório nesta pasta como "treino-app-dados".
2. Renomeie o remote "origin" para "upstream".
3. Crie no meu GitHub um repositório PRIVADO "treino-app-dados" e configure como "origin" (ainda sem dar push).
4. Rode "pnpm install" e me mostre o app com os dados de exemplo ("pnpm dev").
Leia o README.md e o COMO-USAR.md antes, para entender como os dados funcionam.
```

Confira no navegador que o app abriu. Os dados que aparecem são fictícios.

## 2. Deixar o Claude sempre a par das regras

Crie um arquivo de instruções que o Claude lê toda vez que abrir esse repositório. Assim você não precisa repetir as regras em cada conversa.

**Pedido:**

```text
Crie um CLAUDE.md na raiz de treino-app-dados com estas regras e faça commit:
- Este é o meu repositório PRIVADO. Os meus dados ficam em data/ (adicionada com "git add -f").
- Nunca copie nada de data/ para o repositório público (remote "upstream") nem abra pull request lá com os meus dados.
- Antes de qualquer commit em data/, rode "pnpm validar" e só continue se passar.
- Para adicionar treinos ao histórico: acrescente as linhas no fim de data/historico.csv sem mudar as linhas que já existem, mantendo o separador e a codificação do arquivo. Se já existir uma linha com a mesma data e a mesma atividade, me pergunte antes.
- Para atualizar o código: "git pull upstream main". Nunca altere o código do app aqui; melhorias vão para o repositório público.
- Depois de validar, faça commit com uma mensagem curta em português e push na main.
```

## 3. Montar os seus treinos

Escolha **um** dos caminhos abaixo.

### 3a. Partir do modelo de emagrecimento

O modelo traz musculação de corpo inteiro três vezes por semana, corrida duas vezes, um dia de esporte e um de descanso, num rodízio de 4 semanas. A tabela completa está no [README](README.md#modelo-pronto-emagrecimento).

**Pedido:**

```text
Copie modelos/emagrecimento para data/. Ajuste o "inicio" do "ciclo" em data/semana.json para a segunda-feira <AAAA-MM-DD>.
Depois personalize:
- o meu esporte de fim de semana é <futebol / vôlei / natação / ...>;
- treino na academia <segunda, quarta e sexta / ...>;
- <limitações, ex.: "evitar impacto no joelho direito", "sem barra fixa na minha academia">.
Rode "pnpm validar" e me mostre a semana 1 no app ("pnpm dev" com DATA_DIR=data).
```

### 3b. Partir da sua planilha

Se você já controla os treinos numa planilha, coloque o arquivo `.xlsx` dentro da pasta `Treino`.

**Pedido:**

```text
Leia a planilha <nome-do-arquivo.xlsx> e monte a pasta data/ no formato descrito no README:
- as fichas viram data/fichas.csv;
- o histórico vira data/historico.csv (mantenha os dados como estão, só ajuste ao formato);
- monte data/semana.json com a minha semana: <seg: ficha A, ter: corrida, ...>;
- crie em data/atividades.json todas as atividades que aparecem no histórico.
Se algo da planilha não couber no formato, me pergunte em vez de inventar.
Rode "pnpm validar" e me mostre o app com os meus dados.
```

### 3c. Partir do zero, descrevendo

**Pedido:**

```text
Monte a pasta data/ para mim a partir do formato do README e dos arquivos de exemplo/.
- Objetivo: <emagrecer / ganhar condicionamento / ...>.
- Disponibilidade: <4 dias por semana, 1 hora cada>.
- Atividades de que gosto: <musculação, bike, beach tennis>.
- Restrições: <...>.
Escreva as fichas com séries x repetições, uma alternativa para quando o aparelho estiver ocupado e dicas curtas de execução.
Rode "pnpm validar" e me mostre o resultado.
```

> É uma sugestão genérica de treino, não uma prescrição. Se você tiver alguma condição de saúde, mostre as fichas a um profissional antes.

### Ajustes depois

Peça em português, do jeito que você falaria:

- "Troque o leg press da ficha A por agachamento no smith e deixe o leg press como alternativa."
- "Na semana 3, quero corrida longa no domingo em vez de sábado."
- "Acrescente 'beach tennis' às atividades."
- "Coloque esta imagem `<arquivo>` no exercício cadeira extensora." Use só imagens que você pode usar, e veja os créditos no README.

Depois de cada ajuste, o Claude roda `pnpm validar`. Se der erro, ele mostra o arquivo e a linha e corrige.

## 4. Publicar

**Pedido:**

```text
Rode "pnpm validar". Se passar, faça "git add -f data/", commit "meus dados" e push para o origin (o meu repositório privado).
Confirme que o repositório no GitHub está como privado.
```

Depois, **você** liga o site no Cloudflare. O Claude pode te guiar passo a passo, mas os cliques e o login são seus:

1. No Cloudflare, abra **Workers & Pages > Create > Pages > Connect to Git** e escolha `treino-app-dados`.
2. Configure assim:
   - Build command: `pnpm build`
   - Build output directory: `dist`
   - Variáveis: `DATA_DIR=data`, `NODE_VERSION=22`, `PNPM_VERSION=10`
3. Em uns 2 minutos, o site fica em `https://<nome>.pages.dev`.

Se o deploy falhar, copie o erro do Cloudflare e cole no Claude: "O deploy falhou com este erro: <erro>. Corrija."

## 5. Proteger o site (só você entra)

Siga a seção [Proteger o site com Cloudflare Access](README.md#proteger-o-site-com-cloudflare-access-só-você-entra) do README. Em resumo: em **Zero Trust > Access > Applications > Self-hosted**, informe o domínio do site, defina a sessão de 1 mês e libere só o seu e-mail.

Se travar, peça ao Claude: "Estou na tela <descreva o que vê> do Cloudflare Zero Trust. Qual é o próximo passo para proteger <nome>.pages.dev só para o meu e-mail?"

Teste abrindo o site numa janela anônima. Ele deve pedir o e-mail e o código.

## 6. Instalar no celular

- **iPhone:** abra o site no Safari, entre com o código e toque em **Compartilhar > Adicionar à Tela de Início**.
- **Android:** no Chrome, toque em menu > **Instalar app**.

## 7. A rotina do dia a dia

1. **Na academia:** abra **Hoje**, marque os exercícios e anote as cargas. Use o cronômetro de descanso no rodapé.
2. **No fim do dia:** abra **Registrar** e:
   - marque **Fiz** em cada treino feito, com duração e distância quando for corrida ou esporte;
   - preencha peso, doses de álcool e observações;
   - toque em **Copiar para o Claude**.
3. **Cole numa conversa com o Claude aberta no `treino-app-dados`.** O texto copiado já pede para acrescentar as linhas ao `data/historico.csv`. Com as regras do passo 2, ele valida, faz commit e publica.
4. **Em uns 2 minutos,** a tela **Histórico** mostra o dia novo. Feche e abra o app no celular para atualizar.

**Pelo celular, sem o computador:** use o Claude Code na web ([claude.ai/code](https://claude.ai/code)) com o repositório `treino-app-dados` conectado e cole o mesmo texto. Se ele abrir um pull request em vez de publicar direto, aprove o merge no GitHub.

**Esqueceu um dia?** Em **Registrar**, escolha **Ontem**. Se for um dia mais antigo, peça direto ao Claude: "Acrescente ao histórico: 12/01, corrida, 35 min, 5 km."

## 8. Perguntar sobre o seu progresso

Com o histórico no repositório, o Claude também responde perguntas sobre ele:

- "Quanto peso perdi desde o início, e qual a média por semana?"
- "Em quais semanas treinei menos de 3 vezes?"
- "Monte um resumo do mês de <mês> para eu acompanhar."

## 9. Receber melhorias do app

De vez em quando, peça ao Claude:

```text
Puxe as novidades do app público ("git pull upstream main"), rode "pnpm validar" e, se passar, dê push.
Me diga em poucas linhas o que mudou.
```

Os seus dados não são tocados: o repositório público nunca tem a pasta `data/`.

## Se algo der errado

| O que aconteceu                         | O que pedir ao Claude                                                |
| --------------------------------------- | -------------------------------------------------------------------- |
| O app mostra uma lista de erros         | "O app mostra este erro: <cole>. Corrija os dados."                  |
| O deploy no Cloudflare falhou           | "O deploy falhou com: <cole o log>. O que está errado?"              |
| Um treino entrou errado no histórico    | "A linha de <data> no histórico está errada: <o certo>. Corrija."    |
| O `git pull upstream main` deu conflito | "O pull do upstream deu conflito. Resolva sem mexer nos meus dados." |
| O celular não mostra a mudança          | Feche o app por completo e abra de novo, com internet.               |

## Privacidade

- O repositório com os seus dados precisa ser **privado**. Confira em GitHub > repositório > **Settings > General > Danger Zone**: deve aparecer "Change visibility" e "This repository is currently private".
- O Claude edita e publica no seu repositório porque você abriu a conversa nele. Os dados não vão para o repositório público.
- Senhas, códigos do e-mail e tokens são só seus: digite direto no GitHub e no Cloudflare, nunca na conversa.
