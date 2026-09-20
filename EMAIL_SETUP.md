# Configuração do e-mail contato@5diautil.com.br

O endereço **contato@5diautil.com.br** está publicado em `/privacidade/` e em
`/termos/` como o canal para pedidos de LGPD e correções, e **já está
funcionando**. Este documento registra como ficou montado e o que fazer se algo
parar.

## Configuração em vigor

Encaminhamento pelo **ImprovMX** (plano gratuito: 1 domínio, até 25 apelidos,
500 encaminhamentos por dia), com o DNS apontado no Registro.br.

| Apelido | Encaminha para |
|---|---|
| `contato@5diautil.com.br` | e-mail pessoal do titular, guardado na conta do ImprovMX |

O apelido curinga (`*`) que o ImprovMX cria por padrão foi **removido de
propósito**: ele aceita qualquer coisa antes do @ e, além de multiplicar o spam,
poderia consumir o limite diário de 500 encaminhamentos e derrubar justamente o
canal de LGPD. Hoje só `contato@` é aceito; qualquer outro endereço dá erro de
entrega ao remetente, o que é o comportamento desejado.

O destino fica na conta do ImprovMX, **fora do DNS público** — era esse o motivo
de criar o `contato@` em vez de publicar o e-mail pessoal.

### Zona DNS (Registro.br)

Acrescentados três registros, sem tocar nos que já existiam:

| Tipo | Nome | Prioridade | Valor |
|---|---|---|---|
| MX | 5diautil.com.br | 10 | `mx1.improvmx.com` |
| MX | 5diautil.com.br | 20 | `mx2.improvmx.com` |
| TXT | 5diautil.com.br | — | `v=spf1 include:spf.improvmx.com ~all` |

Os registros que mantêm o site no ar seguem intactos:

```
5diautil.com.br   NS     d.sec.dns.br / e.sec.dns.br   (DNS no Registro.br)
5diautil.com.br   A      216.198.79.1                  (Vercel)
www               CNAME  df144f38ad778512.vercel-dns-017.com
5diautil.com.br   TXT    google-site-verification=... / vc-domain-verify=...
```

> **Atenção ao mexer nesta zona.** O domínio tem **DNSSEC ativo**. Acrescentar ou
> remover registros é seguro (o Registro.br reassina a zona sozinho), mas
> **trocar os nameservers** com DNSSEC ligado deixa o domínio inacessível. Veja a
> seção sobre a Cloudflare no fim deste documento.

Detalhe do painel: o Registro.br **não aceita `@` como nome** — use o domínio
completo, ou deixe o campo Nome em branco no formulário de nova entrada.

### Como conferir

```bash
dig 5diautil.com.br MX +short          # 10 mx1.improvmx.com. / 20 mx2.improvmx.com.
dig 5diautil.com.br TXT +short | grep spf
```

No painel do ImprovMX, a aba **DNS Records** mostra os três registros com ✓ e o
domínio como **Active**.

Para um teste de ponta a ponta, mande um e-mail de qualquer caixa para
contato@5diautil.com.br e veja se chega. O menu `•••` da linha do apelido também
tem um **Send Test**.

## Limitação conhecida: responder

O plano gratuito é **só de recebimento**. Dá para receber em contato@, mas ao
responder pelo Gmail o destinatário vê o endereço pessoal — o que anula parte do
motivo de ter o contato@. Para responder *como* contato@5diautil.com.br é
preciso o plano Premium do ImprovMX (SMTP, US$ 9/mês) e configurar o "Enviar
e-mail como" do Gmail.

Enquanto isso não for resolvido, uma saída sem custo é responder pedidos de LGPD
com poucas linhas e sem assinatura pessoal, ciente de que o endereço do Gmail
aparece no cabeçalho.

## Se o endereço mudar

O endereço está em um lugar só: `scripts/generate-pages.mjs`, constante
`EMPRESA.email`. Trocar lá e rodar `npm run build` atualiza a política de
privacidade e os termos.

---

## Alternativa que foi descartada: Forward Email

Dá para configurar encaminhamento **só com registros DNS**, sem conta nenhuma:

| Tipo | Nome | Prioridade | Valor |
|---|---|---|---|
| MX | `@` | 0 | `mx1.forwardemail.net` |
| MX | `@` | 0 | `mx2.forwardemail.net` |
| TXT | `@` | — | `forward-email=contato:SEU-EMAIL@gmail.com` |

Foi descartada porque, no plano gratuito, o endereço de destino fica escrito em texto
puro num registro TXT público. Qualquer pessoa — e qualquer robô coletor de
spam — consegue ler seu e-mail pessoal com um `dig`. Isso anula o motivo de ter
criado o contato@.

## Por que não a Cloudflare (por enquanto)

O Email Routing é gratuito, mantém o destino privado e você já tem conta por
causa do Turnstile. O problema são dois requisitos combinados.

**1. Exige DNS na Cloudflare.** O Email Routing só funciona com o domínio usando
os nameservers da Cloudflare. O modo parcial (CNAME, preservando o DNS externo)
é exclusivo dos planos Business e Enterprise.

**2. O domínio tem DNSSEC ativo.**

```
DS  12495 13 2 7DC90AAD75E99A8F89EAE94E5DECC44CDEBBC17A51E07E92058191F2 26302BE3
NS  d.sec.dns.br / e.sec.dns.br
```

Trocar os nameservers com DNSSEC ligado não deixa o site lento: deixa o site
**inacessível**. Os resolvedores que validam DNSSEC passam a responder SERVFAIL,
porque as assinaturas deixam de bater com as chaves publicadas no `.br`. E o
rollback não é imediato — é preciso remover o DS no Registro.br e esperar o TTL
expirar.

A sequência segura, se um dia a migração for feita por outro motivo:

1. Desligar o DNSSEC no painel do Registro.br (remove o DS).
2. Esperar o TTL do DS expirar — algumas horas, com margem melhor de um dia.
3. Criar a zona na Cloudflare com os três registros atuais **idênticos**, e
   deixar o A e o CNAME como **"DNS only"** (nuvem cinza). Com a Vercel,
   proxiar pela Cloudflare empilha dois CDNs, atrapalha a emissão de
   certificado e mexe justamente nas métricas que sustentam o ranqueamento.
4. Só então trocar os nameservers no Registro.br.
5. Religar o DNSSEC, agora com a chave da Cloudflare.

Como isso é uma operação de dois dias com modo de falha severo, não compensa
fazê-la apenas para ter um e-mail de contato.
