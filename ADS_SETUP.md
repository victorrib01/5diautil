# Configuração dos anúncios (Google AdSense)

Toda a estrutura já está no código, **desligada**. Enquanto `enabled` for `false`,
nenhum script do Google é carregado e nenhum espaço é reservado nas páginas — dá
para publicar o site normalmente durante a análise da conta.

## 1. Antes da aprovação

**Criar a caixa `contato@5diautil.com.br`** (ou um redirecionamento para o e-mail
que você lê de verdade). Esse endereço já está publicado na política de
privacidade e nos termos como canal para pedidos de LGPD — publicar um canal que
não recebe mensagens é pior do que não ter canal, porque a LGPD exige que o
titular consiga exercer os direitos dele.

Os dados do controlador ficam em `scripts/generate-pages.mjs`, na constante
`EMPRESA`. Qualquer campo marcado como "preencher" **aparece literalmente** nas
páginas publicadas, e o build avisa no console enquanto houver algum pendente.

Não há endereço ali de propósito: o art. 9º da LGPD exige identificação e
contato do controlador, não endereço físico — essa exigência vem do Decreto
7.962/2013, que trata de comércio eletrônico, e este site não vende nada. O
endereço segue consultável no CNPJ, que é registro público.

Trocar o publisher ID (`ca-pub-...`, o AdSense fornece já no cadastro) em **um
lugar só**: `publisherId` em `src/ads-config.js`. Dele saem, no build, a meta
`google-adsense-account` de todas as páginas e o `/ads.txt`. Com isso o AdSense
já consegue verificar o site, mesmo com `enabled: false`.

## 2. Depois da aprovação

1. Criar **dois blocos de anúncio** do tipo "Display" no painel do AdSense e
   anotar os `data-ad-slot` de cada um.
2. Preencher `src/ads-config.js`:

   ```js
   export const ADSENSE = {
     enabled: true,
     publisherId: 'ca-pub-SEU_ID',
     slots: {
       inContent: 'ID_DO_PRIMEIRO_BLOCO',
       afterInfo: 'ID_DO_SEGUNDO_BLOCO',
     },
   };
   ```

3. No painel do AdSense, **desligar os Auto ads**. Eles injetam âncora fixa e
   intersticial por cima dos blocos manuais, o que derruba o CLS e aproxima
   anúncios dos botões — os dois principais riscos deste site.
4. Em **Privacidade e mensagens**, ativar a **mensagem de regulamentações
   europeias** (obrigatória para servir anúncios personalizados no EEE, Reino
   Unido e Suíça; a mensagem do próprio Google já é CMP certificada).
   O painel **não** tem mensagem para o Brasil (LGPD): o aviso de cookies para o
   Brasil é o do próprio site, descrito abaixo.
5. Depois do deploy, abrir `https://www.5diautil.com.br/ads.txt` e conferir que
   o publisher ID é o real.

## Aviso de cookies (LGPD)

Com `enabled: true`, o site mostra um aviso no rodapé da tela com **Aceitar** e
**Recusar** do mesmo tamanho (o que a ANPD espera para cookies de publicidade):

- **Nenhum anúncio é pedido antes da resposta.** Quem não responde não vê
  anúncio — é a escolha mais segura; dá para rever se a receita pedir.
- **Aceitar** → anúncios personalizados.
- **Recusar** → anúncios **não personalizados**
  (`requestNonPersonalizedAds = 1`), caminho que o Google indica para a LGPD.
- A resposta fica no navegador (`localStorage`, chave `5diautil_anuncios`) e pode
  ser revista pelo link **"Opções de cookies"**, que aparece no rodapé de todas as
  páginas. A política de privacidade descreve exatamente isso.
- Visitantes do EEE/Reino Unido também veem a mensagem europeia do Google.

## Regras que não podem ser quebradas

O Google suspende conta por isso, então vale deixar registrado:

- O **único rótulo permitido** ao lado de um bloco é **"Publicidade"** ou
  **"Links Patrocinados"**. Nada de "recursos", "links úteis" ou similar.
- **Nenhum texto que incentive clique**, direta ou indiretamente. O Google cita
  nominalmente "clique nos anúncios", "ajude-nos", "acesse estes links" e
  "contribua para a causa clicando no anúncio". Por isso o aviso de que o site
  se mantém com publicidade fica no **rodapé** e na política de privacidade —
  como declaração de fato, sem verbo dirigido ao leitor — e **nunca** colado ao
  bloco.
- **Nada de mensagem anti-adblock.**
- **Distância de botões e links.** Os blocos ficam em trechos só de texto, longe
  da navegação, dos seletores e do formulário, porque clique acidental é
  violação mesmo quando não intencional. Ao mover um bloco, verificar isso.

## Como funciona no código

- `src/ads-config.js` — configuração única: publisher ID, blocos e liga/desliga.
  Daqui saem a meta de verificação, o `/ads.txt` e os blocos de todas as páginas.
- `src/ads-loader.js` — mostra o aviso de cookies; depois da resposta, reserva o
  espaço (evita salto de layout), mas só baixa o `adsbygoogle.js` quando o
  primeiro bloco se aproxima da tela.
  Se o bloco não for preenchido em 4s (bloqueador, inventário vazio), o espaço
  reservado é devolvido ao conteúdo. Mesmo padrão do lazy-load do Turnstile em
  `src/contact-form.js`.
- `src/ads.js` — ponto de entrada da home.
- `scripts/generate-pages.mjs` — injeta o mesmo carregador inline nas páginas
  mensais e jurídicas, que não carregam bundle, e gera o `/ads.txt`.
