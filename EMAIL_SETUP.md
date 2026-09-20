# Configuração do e-mail contato@5diautil.com.br

O endereço **contato@5diautil.com.br** já está publicado em `/privacidade/` e em
`/termos/` como o canal para pedidos de LGPD e correções. Ele **precisa receber
mensagens de verdade**: a LGPD exige que o titular consiga exercer os direitos
dele, e um canal publicado que não funciona é pior do que canal nenhum.

## Situação hoje

```
5diautil.com.br      NS    d.sec.dns.br / e.sec.dns.br   (DNS no Registro.br)
5diautil.com.br      A     216.198.79.1                  (Vercel)
www                  CNAME df144f38ad778512.vercel-dns-017.com
5diautil.com.br      TXT   google-site-verification=3uapXxEvSwPAeDGDSIWjzokRRhUtl0-Zdh1zjgf20aQ
5diautil.com.br      MX    (nenhum)
```

Sem registro MX, o domínio não recebe e-mail nenhum — quem escrever para
contato@5diautil.com.br hoje recebe erro de entrega.

O Registro.br **não hospeda nem encaminha e-mail**. Ele só permite apontar
registros MX para um serviço externo. Por isso o processo tem duas partes: criar
o encaminhamento em um serviço, e apontar o DNS para ele.

> **Atenção ao mexer no DNS.** Os registros A e CNAME acima são o que mantém o
> site no ar. Adicione apenas os registros novos; não edite nem remova os que já
> existem. Se o site sair do ar, é porque algum deles foi alterado.

---

## Caminho recomendado: ImprovMX (grátis)

O plano gratuito encaminha para 1 domínio com até 25 apelidos. O endereço de
destino fica guardado na conta do ImprovMX, **fora do DNS público** — que é o
ponto importante, já que a ideia de criar o contato@ era justamente não deixar
seu e-mail pessoal exposto.

### Passo 1 — Criar a conta (você, ~1 minuto)

1. Acesse <https://improvmx.com>.
2. No formulário da página inicial, informe o domínio `5diautil.com.br` e o
   e-mail para onde as mensagens devem ser encaminhadas (o seu Gmail).
3. Crie a conta com e-mail e senha quando for solicitado.

### Passo 2 — Criar o apelido

No painel do ImprovMX, confirme que existe o apelido:

| Apelido | Encaminha para |
|---|---|
| `contato` | o seu e-mail pessoal |

Evite o apelido curinga (`*`), que aceita qualquer coisa antes do @ e multiplica
o spam.

### Passo 3 — Apontar o DNS no Registro.br

Entre em <https://registro.br>, vá no domínio `5diautil.com.br` → **DNS** →
**Editar zona** e **acrescente** estes três registros:

| Tipo | Nome | Prioridade | Valor |
|---|---|---|---|
| MX | `@` (ou em branco) | 10 | `mx1.improvmx.com` |
| MX | `@` (ou em branco) | 20 | `mx2.improvmx.com` |
| TXT | `@` (ou em branco) | — | `v=spf1 include:spf.improvmx.com ~all` |

O registro TXT é o SPF: ele declara quem pode enviar em nome do domínio e evita
que as mensagens encaminhadas caiam em spam. O TXT do
`google-site-verification` já existente **continua valendo** — os dois convivem,
é normal um domínio ter vários TXT.

Salve e aguarde a propagação (costuma levar minutos; o Registro.br fala em até
24h).

### Passo 4 — Conferir

No terminal:

```bash
dig +short MX 5diautil.com.br
```

Deve responder:

```
10 mx1.improvmx.com.
20 mx2.improvmx.com.
```

E então mande um e-mail de teste para contato@5diautil.com.br de outra caixa. Se
chegar no seu Gmail, acabou.

---

## Alternativa sem criar conta: Forward Email

Dá para configurar encaminhamento **só com registros DNS**, sem conta nenhuma:

| Tipo | Nome | Prioridade | Valor |
|---|---|---|---|
| MX | `@` | 0 | `mx1.forwardemail.net` |
| MX | `@` | 0 | `mx2.forwardemail.net` |
| TXT | `@` | — | `forward-email=contato:SEU-EMAIL@gmail.com` |

**O problema:** no plano gratuito o endereço de destino fica escrito em texto
puro num registro TXT público. Qualquer pessoa — e qualquer robô coletor de
spam — consegue ler seu e-mail pessoal com um `dig`. Isso anula o motivo de ter
criado o contato@. Só use se quiser resolver hoje sem criar conta, e considere
migrar para o ImprovMX depois.

## Alternativa se um dia migrar o DNS: Cloudflare Email Routing

Você já tem conta na Cloudflare por causa do Turnstile, e o Email Routing é
gratuito e mantém o destino privado. Só que ele exige mover os **nameservers**
do domínio do Registro.br para a Cloudflare — ou seja, mover todo o DNS de um
site cujo valor inteiro é o posicionamento no Google. Não compensa o risco
agora; fica anotado caso o DNS mude de casa por outro motivo.

---

## Se o endereço mudar

Se você decidir usar outro endereço, ele está em um lugar só:
`scripts/generate-pages.mjs`, constante `EMPRESA.email`. Trocar lá e rodar
`npm run build` atualiza a política de privacidade e os termos.
