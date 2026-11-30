# Configuração da área de contato

A área de contato usa **Cloudflare Turnstile** (anti-bot) e envia as mensagens para o seu **Telegram**. Nada vai para o seu e-mail diretamente; você controla tudo pelo Telegram.

## 1. Telegram (receber as mensagens)

1. Abra o Telegram e converse com [@BotFather](https://t.me/BotFather).
2. Envie `/newbot`, dê um nome e um username (ex: `MeuSiteContatoBot`).
3. Guarde o **token** que ele enviar (ex: `123456:ABC-DEF...`).
4. Para receber as mensagens no seu celular/computador:
   - Envie qualquer mensagem para o seu bot (ex: `/start`).
   - Acesse no navegador:  
     `https://api.telegram.org/bot<SEU_TOKEN>/getUpdates`
   - Procure `"chat":{"id":` no JSON; o número é o **chat_id** (ex: `-1001234567890` ou `123456789`).

## 2. Cloudflare Turnstile (anti-spam/anti-bot)

1. Acesse [dash.cloudflare.com](https://dash.cloudflare.com) → **Turnstile** → **Add widget**.
2. Nome: `5diautil contato`. Hostname: `5diautil.com.br` (o domínio raiz já cobre o `www`). Modo: **Managed**.
3. Anote:
   - **Site Key** (pública, começa com `0x`);
   - **Secret Key** (privada).

## 3. Variáveis de ambiente na Vercel

No projeto na Vercel: **Settings → Environment Variables**. Marque só o ambiente
**Production** nas quatro:

| Nome | Valor | Observação |
|------|--------|------------|
| `TURNSTILE_SITE_KEY` | Site Key do Turnstile | Vai para o HTML no build. Sem ela, sai a chave de teste. |
| `TURNSTILE_SECRET_KEY` | Secret Key do Turnstile | Obrigatório |
| `TELEGRAM_BOT_TOKEN` | Token do BotFather | Obrigatório |
| `TELEGRAM_CHAT_ID` | Seu chat_id | Obrigatório |

Sem `TURNSTILE_SECRET_KEY`, `TELEGRAM_BOT_TOKEN` ou `TELEGRAM_CHAT_ID`, a API
responde "Serviço indisponível" e nada chega.

Depois, faça um novo deploy (Deployments → ⋯ → Redeploy), porque a Site Key só
entra no HTML no build.

**Previews (opcional).** O widget real só funciona no domínio de produção, então
os previews da Vercel saem com a chave pública de teste da Cloudflare
(`1x00000000000000000000AA`, sempre passa). Para o formulário funcionar num
preview, cadastre no ambiente **Preview** `TURNSTILE_SECRET_KEY` =
`1x0000000000000000000000000000000AA` (segredo de teste, também sempre passa) e
as duas do Telegram.

## 4. Conferir

1. Abra https://www.5diautil.com.br, envie uma mensagem de teste pelo formulário
   e veja se chegou no Telegram.
2. Se der erro, abra **Vercel → Logs** e procure `Contact API`:
   - `missing env` → falta alguma das três variáveis obrigatórias;
   - `Turnstile falhou: invalid-input-secret` → Secret Key errada;
   - `Turnstile falhou: invalid-input-response` → Site Key e Secret Key de
     widgets diferentes, ou a Site Key não foi para o HTML (falta o redeploy).

A Site Key é pública e o build a lê de `TURNSTILE_SITE_KEY`
(`scripts/home-content.mjs`); não precisa editar o `index.html`.

---

## Segurança implementada

- **Honeypot**: campo invisível “website”; se for preenchido, a mensagem é ignorada (bot).
- **Turnstile**: validação no backend; sem token válido, nada é enviado.
- **Validação**: mensagem entre 10 e 2000 caracteres; nome e e-mail opcionais e limitados.
- **CORS**: API só aceita requisições do seu domínio (e localhost em dev).
- **Sem exposição**: e-mail e Telegram só existem no backend (variáveis de ambiente); o front nunca os vê.

Se quiser limitar ainda mais (ex.: máximo de envios por IP por hora), dá para acrescentar rate limit com [Upstash Redis](https://upstash.com) na função `/api/contact`.
