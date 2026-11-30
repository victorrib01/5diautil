# Manutenção

## Virada de ano (automática)

Tudo que depende do ano sai da **data do build**, no horário de Brasília
(`scripts/build-context.mjs`):

- home: título, descrição, tabela do 5º dia útil do ano e do seguinte, mês em
  destaque, lista de feriados, pergunta sobre janeiro e `dateModified`
  (marcadores `{{...}}` no `index.html`, preenchidos por `scripts/home-content.mjs`);
- páginas mensais: de 2026 até o ano seguinte ao do build — as antigas
  continuam no ar para não quebrar links;
- sitemap.

Para o ano trocar sem commit, a Vercel refaz o deploy **todo dia 1º, entre 0h e
1h de Brasília** (cron em `vercel.json` → `api/rebuild.js` → Deploy Hook). Isso
precisa de duas variáveis no ambiente **Production** da Vercel, criadas uma vez:

1. **Settings → Git → Deploy Hooks**: criar um hook `virada-mensal` para a
   branch `main` e copiar a URL.
2. **Settings → Environment Variables** (só Production):
   - `DEPLOY_HOOK_URL` = a URL do passo 1;
   - `CRON_SECRET` = um texto aleatório longo (ex.: saída de `openssl rand -hex 32`).
3. Fazer um redeploy para o cron passar a valer.

Para conferir: **Settings → Cron Jobs** mostra o `/api/rebuild` e o histórico;
em 1º de janeiro, a lista de deploys deve ter um deploy novo vindo do hook.

Mesmo sem o rebuild, o navegador do visitante move o destaque da tabela para o
mês atual. O título e a tabela do ano, porém, só mudam com um build novo.

Para ver como o site fica em outra data:

```bash
BUILD_DATE=2027-01-01 npm run build && npm run preview
```

## Terça de Carnaval

Por padrão conta como feriado (`src/business-days.js`). Na calculadora, em
fevereiro ou março, o usuário pode contá-la como dia útil; a escolha fica no
navegador (`localStorage`, chave `5diautil_carnaval_util`). Onde ela é feriado
por lei local (estado do RJ e Manaus, em `src/local-holidays.js`), continua
feriado quando o usuário escolhe o estado/capital.

## Uma vez por ano (manual)

- Revisar a base de feriados estaduais e das capitais (`src/local-holidays.js`),
  incluindo outros lugares onde a terça de Carnaval seja feriado por lei.

## Testes

```bash
npm test
```

O CI (`.github/workflows/ci.yml`) roda testes e build em cada PR e push na `main`.
