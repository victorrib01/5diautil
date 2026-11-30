// Gera, após o `vite build`, uma página estática por mês (ex.: dist/agosto-2026/),
// as páginas jurídicas, o ads.txt e o sitemap.xml completo. Usa a mesma lógica
// de src/business-days.js do calculador, então as datas nunca divergem do site.
//
// Os anos saem da data do build (scripts/build-context.mjs): de 2026 até o ano
// seguinte ao do build. Não há manutenção anual a fazer aqui.

import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateBusinessDay, firstBusinessDays, getCarnivalTuesday, months } from '../src/business-days.js';
import { ADSENSE, ADSENSE_PLACEHOLDER_ID } from '../src/ads-config.js';
import { getBuildDate, monthSlug, yearsToPublish } from './build-context.mjs';

const BUILD = getBuildDate();
const YEARS = yearsToPublish(BUILD);
const SITE = 'https://www.5diautil.com.br';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

// Dados do controlador usados na política de privacidade e nos termos de uso.
// Os campos marcados como "preencher" aparecem literalmente nas páginas
// publicadas — o build avisa no console enquanto algum deles estiver pendente.
//
// Sem endereço de propósito: o art. 9º da LGPD exige identificação e contato do
// controlador, não endereço físico (essa exigência vem do Decreto 7.962/2013,
// que trata de comércio eletrônico, e o site não vende nada). O endereço segue
// consultável no CNPJ, que é registro público.
const EMPRESA = {
  razaoSocial: 'VICTOR DE MOURA RIBEIRO LTDA',
  cnpj: '51.180.942/0001-30',
  email: 'contato@5diautil.com.br',
};

// Data de vigência dos documentos jurídicos. Atualize ao alterar o conteúdo.
const VIGENCIA = '1º de dezembro de 2026';

if (!existsSync(DIST)) {
  console.error('dist/ não encontrado — rode `vite build` antes.');
  process.exit(1);
}

const pad2 = (n) => String(n).padStart(2, '0');
const weekdayOf = (date) => date.toLocaleDateString('pt-BR', { weekday: 'long' });
const fullDate = (date) => date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const listPt = (nums) => nums.length > 1 ? `${nums.slice(0, -1).join(', ')} e ${nums[nums.length - 1]}` : String(nums[0] ?? '');

// Terça de Carnaval no mês: data e, se a empresa trabalhar nela, o novo 5º dia útil.
function carnivalInMonth(year, month, fifthDate) {
  const tuesday = getCarnivalTuesday(year);
  if (tuesday.getMonth() !== month) return null;
  const ifWorkday = calculateBusinessDay(year, month, 5, [], { carnivalIsHoliday: false }).date;
  return { tuesday, ifWorkday: ifWorkday.getTime() === fifthDate.getTime() ? null : ifWorkday };
}

// Todos os meses na ordem, com slug e datas calculadas
const pages = YEARS.flatMap((year) =>
  months.map((monthName, month) => {
    const fifth = calculateBusinessDay(year, month, 5);
    return {
      year,
      month,
      monthName,
      monthLower: monthName.toLowerCase(),
      slug: monthSlug(monthName, year),
      date: fifth.date,
      holidays: fifth.holidaysInMonth.slice().sort((a, b) => a.d - b.d),
      firstFive: firstBusinessDays(year, month, 5),
      others: [1, 10, 15].map((target) => ({ target, date: calculateBusinessDay(year, month, target).date })),
      carnival: carnivalInMonth(year, month, fifth.date),
    };
  })
);

const CSS = `
:root{--verde-900:#08432d;--verde-800:#0b5d3f;--verde-700:#0e6e4b;--verde-claro:#eaf3ee;--foco:#f59e0b;--fundo:#f4f6f5;--cartao:#fff;--borda:#dfe5e2;--tinta:#1e2a24;--tinta-suave:#57655e;--rosa-feriado:#fdecec;--vermelho-feriado:#b42318;--raio:14px}
*{box-sizing:border-box}
html{font-size:112.5%;-webkit-text-size-adjust:100%}
body{font-family:"Inter","Segoe UI",system-ui,sans-serif;background:var(--fundo);color:var(--tinta);margin:0;min-height:100vh;line-height:1.55}
body::before{content:"";display:block;height:4px;background:var(--verde-800)}
.page{max-width:34rem;margin:0 auto;padding:1.5rem 1rem 3rem}
:focus-visible{outline:3px solid var(--foco);outline-offset:2px;border-radius:8px}
.brand{display:flex;align-items:center;gap:.85rem;margin-bottom:.9rem}
.brand a{display:flex;align-items:center;gap:.85rem;text-decoration:none;color:inherit}
.brand-name{margin:0;font-size:.78rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--verde-700)}
.page-title{margin:0 0 .6rem;font-size:1.45rem;font-weight:800;line-height:1.25;letter-spacing:-.01em}
.intro{font-size:.98rem;color:var(--tinta-suave);margin:0 0 1.4rem}
.card{background:var(--cartao);border:1px solid var(--borda);border-radius:var(--raio);padding:1.4rem 1.3rem;box-shadow:0 1px 3px rgba(15,40,30,.05);margin-bottom:1rem}
.card h2{font-size:1.1rem;font-weight:700;margin:0 0 .6rem}
.answer-card{background:var(--verde-800);border-radius:16px;padding:1.7rem 1.3rem 1.5rem;margin-bottom:1rem;text-align:center;color:#fff;box-shadow:0 2px 8px rgba(8,67,45,.2)}
.answer-label{margin:0 0 .4rem;font-size:1.1rem;font-weight:600;color:#cfe6da}
.big-date{font-size:clamp(4.5rem,24vw,6.5rem);font-weight:800;line-height:1;margin:0;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.weekday{font-size:1.45rem;font-weight:700;margin-top:.35rem}
.full-date{font-size:1rem;font-weight:600;color:#b9d8c9;margin-top:.15rem}
.card p{font-size:.98rem;color:var(--tinta-suave);margin:0 0 1rem}
.card p:last-child{margin-bottom:0}
table{width:100%;border-collapse:collapse;font-size:.98rem}
th,td{text-align:left;padding:.5rem .6rem;border-bottom:1px solid var(--borda)}
thead th{font-size:.8rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tinta-suave)}
tbody th{font-weight:600}
tbody tr:last-child th,tbody tr:last-child td{border-bottom:none}
td{font-variant-numeric:tabular-nums}
tr.destaque th,tr.destaque td{background:var(--verde-claro);font-weight:700}
.holiday-item{display:flex;justify-content:space-between;align-items:center;gap:.75rem;padding:.55rem 0;font-size:1rem}
.holiday-item+.holiday-item{border-top:1px solid var(--borda)}
.holiday-date{flex-shrink:0;background:var(--rosa-feriado);color:var(--vermelho-feriado);font-weight:700;padding:.2rem .65rem;border-radius:999px;font-size:.9rem;font-variant-numeric:tabular-nums}
.faq details{border-bottom:1px solid var(--borda)}
.faq details:last-of-type{border-bottom:none}
.faq summary{cursor:pointer;font-size:1rem;font-weight:700;padding:.75rem .2rem}
.faq p{margin:.1rem 0 .9rem;font-size:.98rem;color:var(--tinta-suave)}
.nav-links{display:grid;gap:.6rem}
.nav-links a{display:block;background:#fff;border:1.5px solid var(--borda);border-radius:12px;min-height:52px;padding:.75rem 1rem;text-decoration:none;color:var(--verde-800);font-weight:700;font-size:1rem}
.nav-links a:hover{background:var(--verde-claro);border-color:var(--verde-700)}
.cta{display:block;text-align:center;background:var(--verde-800);color:#fff;border-radius:12px;min-height:58px;padding:.95rem 1rem;text-decoration:none;font-weight:700;font-size:1.1rem;margin-bottom:1rem}
.cta:hover{background:var(--verde-900)}
.footer{text-align:center;font-size:.88rem;color:var(--tinta-suave);padding-top:.5rem}
.footer a{color:var(--verde-700);text-decoration:none;font-weight:700}
.footer a:hover{text-decoration:underline}
.footer-funding{margin:0 0 .35rem}
.result-note{font-size:.9rem;color:#cfe6da;margin:.9rem 0 0;line-height:1.4}
.result-note a{color:#fff;text-decoration:underline}
.ad-slot{display:none;margin:2.25rem 0}
.ad-slot.ad-slot--on{display:block;min-height:300px}
.ad-slot.ad-slot--empty{display:none;min-height:0;margin:0}
.ad-label{display:block;font-size:.72rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--tinta-suave);text-align:center;margin-bottom:.4rem}
@media(min-width:40rem){.ad-slot.ad-slot--on{min-height:270px}}
.legal h2{font-size:1.1rem;font-weight:700;margin:1.8rem 0 .6rem}
.legal h2:first-of-type{margin-top:0}
.legal p,.legal li{font-size:.98rem;color:var(--tinta-suave);margin:0 0 .9rem}
.legal li{margin-bottom:.5rem}
.legal ul,.legal ol{padding-left:1.2rem;margin:0 0 .9rem}
.legal strong{color:var(--tinta)}
.legal a{color:var(--verde-700);font-weight:600}
.legal .updated{font-size:.88rem;margin-bottom:1.6rem}
.legal table{margin-bottom:1rem}
.legal th,.legal td{vertical-align:top;font-size:.9rem}
`.trim();

const LOGO = '<svg viewBox="0 0 48 48" width="44" height="44" role="img" aria-label="Logotipo 5º Dia Útil"><rect x="3" y="6" width="42" height="39" rx="9" fill="#0b5d3f"/><path d="M3 15 h42 v3 H3 z" fill="#08432d"/><rect x="3" y="6" width="42" height="9" rx="4.5" fill="#08432d"/><rect x="12" y="2" width="5" height="9" rx="2.5" fill="#08432d"/><rect x="31" y="2" width="5" height="9" rx="2.5" fill="#08432d"/><text x="24" y="38" font-size="18" font-weight="800" text-anchor="middle" fill="#ffffff" font-family="Inter, sans-serif">5º</text></svg>';

// Bloco de anúncio. O rótulo "Publicidade" é o único permitido pelas políticas
// de posicionamento do Google (junto de "Links Patrocinados") e também atende à
// identificação da publicidade exigida pelo art. 36 do CDC. Nenhum texto sobre
// financiamento do site pode ficar aqui: colado ao anúncio, seria lido como
// incentivo indireto ao clique, o que é violação.
const adSlot = (name) =>
  `<aside class="ad-slot" data-ad-slot="${name}" aria-label="Publicidade">
        <span class="ad-label">Publicidade</span>
      </aside>`;

// As páginas mensais e jurídicas não carregam nenhum bundle (os assets do Vite
// têm hash no nome), então o carregador vai inline, a partir da mesma fonte que
// a home usa. Nas jurídicas não há bloco: ele só põe o link "Opções de cookies".
const ADS_SCRIPT = ADSENSE.enabled
  ? `<script>${readFileSync(join(ROOT, 'src', 'ads-loader.js'), 'utf8')
      .replace('export function initAds', 'function initAds')}
    initAds(${JSON.stringify(ADSENSE)});</script>`
  : '';

// Declaração factual de como o site se mantém. Sem verbo dirigido ao leitor e
// longe dos blocos de anúncio, pelo mesmo motivo acima.
const FOOTER = `<footer class="footer" role="contentinfo">
        <p class="footer-funding">Site gratuito, mantido pela publicidade exibida nas páginas.</p>
        <a href="/privacidade/">Privacidade</a>
        &middot;
        <a href="/termos/">Termos de uso</a>
        &middot;
        Desenvolvido por
        <a href="https://www.victorrib.com.br" target="_blank" rel="noopener noreferrer">Victor Ribeiro</a>
      </footer>`;

function renderPage(page, index) {
  const { year, monthName, monthLower, slug, date, holidays, firstFive, others } = page;
  const dd = pad2(date.getDate());
  const mm = pad2(date.getMonth() + 1);
  const weekday = weekdayOf(date);
  const prev = pages[index - 1];
  const next = pages[index + 1];
  // Mesmo mês no ano seguinte (ou, no último ano publicado, no anterior)
  const sameMonthOtherYear = pages.find((p) => p.month === page.month && p.year === year + 1)
    || pages.find((p) => p.month === page.month && p.year === year - 1);

  const holidayBefore = holidays.find((h) => h.d <= date.getDate());
  let pushNote = '';
  if (holidayBefore) {
    const diaTexto = holidayBefore.d === 1 ? '1º' : `o dia ${holidayBefore.d}`;
    const nomeFeriado = holidayBefore.name.replace(' (Facultativo)', ' (ponto facultativo)');
    pushNote = ` Como ${diaTexto} de ${monthLower} é ${nomeFeriado}, a contagem dos dias úteis fica mais espaçada neste mês.`;
  }

  let carnivalNote = '';
  if (page.carnival) {
    const { tuesday, ifWorkday } = page.carnival;
    const quando = `${tuesday.getDate()} de ${monthLower}`;
    carnivalNote = ifWorkday
      ? ` A terça de Carnaval (${quando}) é ponto facultativo e aqui conta como feriado. Se a sua empresa trabalha nesse dia, o 5º dia útil passa a ser ${weekdayOf(ifWorkday)}, dia ${ifWorkday.getDate()}.`
      : ` A terça de Carnaval (${quando}) é ponto facultativo e aqui conta como feriado, mas isso não muda o 5º dia útil deste mês.`;
  }

  const holidayNames = holidays.map((h) => `${h.name} (${pad2(h.d)}/${pad2(h.m + 1)})`).join(', ');

  const faq = [
    {
      q: `Quando cai o 5º dia útil de ${monthLower} de ${year}?`,
      a: `O 5º dia útil de ${monthLower} de ${year} é ${weekday}, dia ${date.getDate()}. Os cinco primeiros dias úteis do mês são os dias ${listPt(firstFive)}.`,
    },
    {
      q: `Quando cai o pagamento em ${monthLower} de ${year}?`,
      a: `Pela CLT (artigo 459, §1º), o salário mensal deve ser pago até o 5º dia útil do mês seguinte ao trabalhado. Em ${monthLower} de ${year}, isso significa até ${weekday}, ${fullDate(date)}.`,
    },
    {
      q: `${monthName} de ${year} tem feriado?`,
      a: holidays.length
        ? `Sim. Feriados nacionais em ${monthLower} de ${year}: ${holidayNames}.`
        : `Não. ${monthName} de ${year} não tem feriado nacional, então os dias úteis seguem apenas o calendário de segunda a sexta-feira.`,
    },
    {
      q: 'Feriados estaduais ou municipais mudam essa data?',
      a: `Esta página considera apenas feriados nacionais. Na calculadora da página inicial você pode incluir os feriados do seu estado e da capital para ver a data ajustada à sua região. Se a sua cidade tiver feriado local nos primeiros dias de ${monthLower} de ${year}, o 5º dia útil na sua região pode cair depois da data mostrada aqui.`,
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: `5º dia útil de ${monthLower} de ${year}`, item: `${SITE}/${slug}/` },
    ],
  };

  const title = `5º Dia Útil de ${monthName} de ${year}: ${dd}/${mm} (${weekday})`;
  const description = `O 5º dia útil de ${monthLower} de ${year} cai na ${weekday}, dia ${date.getDate()}. Veja também o 1º, 10º e 15º dia útil, os feriados nacionais do mês e quando o pagamento cai.`;

  const holidaysHtml = holidays.length
    ? holidays.map((h) => `<div class="holiday-item"><span>${h.name}</span><span class="holiday-date">${pad2(h.d)}/${pad2(h.m + 1)}</span></div>`).join('\n          ')
    : `<p>${monthName} de ${year} não tem feriado nacional.</p>`;

  const othersRows = [
    { target: 1, label: '1º dia útil', date: others[0].date },
    { target: 5, label: '5º dia útil', date, destaque: true },
    { target: 10, label: '10º dia útil', date: others[1].date },
    { target: 15, label: '15º dia útil', date: others[2].date },
  ]
    .map((r) => `<tr${r.destaque ? ' class="destaque"' : ''}><th scope="row">${r.label}</th><td>${pad2(r.date.getDate())}/${pad2(r.date.getMonth() + 1)}/${year}</td><td>${weekdayOf(r.date)}</td></tr>`)
    .join('\n              ');

  const navLinks = [
    prev && `<a href="/${prev.slug}/">Mês anterior: ${prev.monthLower} de ${prev.year}</a>`,
    next && `<a href="/${next.slug}/">Próximo mês: ${next.monthLower} de ${next.year}</a>`,
    sameMonthOtherYear && `<a href="/${sameMonthOtherYear.slug}/">${monthName} de ${sameMonthOtherYear.year}</a>`,
  ].filter(Boolean).join('\n          ');

  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="Victor Ribeiro" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta name="google-adsense-account" content="${ADSENSE.publisherId}" />
    <link rel="canonical" href="${SITE}/${slug}/" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <meta name="theme-color" content="#0b5d3f" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="5º Dia Útil" />
    <meta property="og:url" content="${SITE}/${slug}/" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${SITE}/og-image.jpg" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="twitter:card" content="summary_large_image" />
    <meta property="twitter:title" content="${title}" />
    <meta property="twitter:description" content="${description}" />
    <meta property="twitter:image" content="${SITE}/og-image.jpg" />
    <style>${CSS}</style>
    <script type="application/ld+json">${JSON.stringify(faqSchema)}</script>
    <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>
  </head>
  <body>
    <main class="page">
      <header class="brand">
        <a href="/">
          ${LOGO}
          <span class="brand-name">5º Dia Útil</span>
        </a>
      </header>
      <h1 class="page-title">5º dia útil de ${monthLower} de ${year}</h1>

      <p class="intro">Data já calculada descontando fins de semana e todos os <strong>feriados nacionais</strong> (feriados estaduais e municipais não entram no cálculo). É a referência mais comum para o <strong>dia do pagamento</strong>.</p>

      <section class="answer-card" aria-label="Resultado">
        <p class="answer-label">O 5º dia útil de ${monthLower} de ${year} é:</p>
        <p class="big-date">${date.getDate()}</p>
        <p class="weekday">${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}</p>
        <p class="full-date">${fullDate(date)}</p>
        <p class="result-note">Cálculo baseado nos feriados nacionais. Confirme a data com seu empregador ou banco. <a href="/termos/">Termos de uso</a>.</p>
      </section>

      <a class="cta" href="/">Calcular outro mês na calculadora</a>

      <section class="card" aria-label="Contagem dos dias úteis">
        <h2>Como chegamos nessa data</h2>
        <p>Os cinco primeiros dias úteis de ${monthLower} de ${year} são os dias <strong>${listPt(firstFive)}</strong>. Contam-se apenas os dias de segunda a sexta-feira que não são feriado nacional — feriados estaduais e municipais não são considerados.${pushNote}${carnivalNote}</p>
        <p>Pela <strong>CLT (artigo 459, §1º)</strong>, o salário do mês trabalhado deve ser pago até o 5º dia útil do mês seguinte — por isso tantas empresas pagam exatamente nesta data.</p>
      </section>

      <section class="card" aria-label="Outros dias úteis do mês">
        <h2>1º, 10º e 15º dia útil de ${monthLower} de ${year}</h2>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr><th scope="col">Referência</th><th scope="col">Data</th><th scope="col">Dia da semana</th></tr>
            </thead>
            <tbody>
              ${othersRows}
            </tbody>
          </table>
        </div>
      </section>

      ${adSlot('inContent')}

      <section class="card" aria-label="Feriados do mês">
        <h2>Feriados em ${monthLower} de ${year}</h2>
        ${holidaysHtml}
        <p>Somente feriados nacionais entram no cálculo desta página. Na <a href="/">calculadora</a> você pode incluir os feriados do seu estado e da capital.</p>
      </section>

      ${adSlot('afterInfo')}

      <section class="card faq" aria-labelledby="faqTitle">
        <h2 id="faqTitle">Perguntas frequentes</h2>
        ${faq.map(({ q, a }) => `<details>\n          <summary>${q}</summary>\n          <p>${a}</p>\n        </details>`).join('\n        ')}
      </section>

      <nav class="card" aria-label="Outros meses">
        <h2>Ver outros meses</h2>
        <div class="nav-links">
          ${navLinks}
          <a href="/">Tabela completa e calculadora do 5º dia útil</a>
        </div>
      </nav>

      ${FOOTER}
    </main>
    ${ADS_SCRIPT}
  </body>
</html>
`;
}

// Páginas jurídicas: mesmo CSS, logotipo e rodapé das páginas mensais.
function renderLegalPage({ slug, title, description, h1, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="Victor Ribeiro" />
    <meta name="robots" content="index, follow" />
    <meta name="google-adsense-account" content="${ADSENSE.publisherId}" />
    <link rel="canonical" href="${SITE}/${slug}/" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <meta name="theme-color" content="#0b5d3f" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <style>${CSS}</style>
  </head>
  <body>
    <main class="page">
      <header class="brand">
        <a href="/">
          ${LOGO}
          <span class="brand-name">5º Dia Útil</span>
        </a>
      </header>
      <h1 class="page-title">${h1}</h1>

      <section class="card legal">
        ${bodyHtml}
      </section>

      ${FOOTER}
    </main>
    ${ADS_SCRIPT}
  </body>
</html>
`;
}

const PRIVACIDADE = `
        <p class="updated">Vigente desde ${VIGENCIA}.</p>

        <h2>Quem é o responsável pelos seus dados</h2>
        <p>O site 5º Dia Útil (5diautil.com.br) é operado por <strong>${EMPRESA.razaoSocial}</strong>, inscrita no CNPJ sob o nº ${EMPRESA.cnpj}. É ela a <strong>controladora</strong> dos dados pessoais tratados neste site, nos termos do art. 5º, VI, da Lei nº 13.709/2018 (LGPD).</p>
        <p>Para qualquer assunto relativo a dados pessoais, inclusive para exercer os direitos descritos mais abaixo, escreva para <strong>${EMPRESA.email}</strong>.</p>

        <h2>Como o site se mantém</h2>
        <p>O 5º Dia Útil é gratuito e não cobra nada de quem usa. Os custos de domínio, hospedagem e manutenção são cobertos pela publicidade exibida nas páginas — é o que permite manter a calculadora no ar e atualizada a cada ano. Os anúncios são servidos pelo Google e aparecem sempre identificados com o rótulo "Publicidade".</p>

        <h2>Quais dados são tratados</h2>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr><th scope="col">Dado</th><th scope="col">Para quê</th><th scope="col">Base legal</th><th scope="col">Por quanto tempo</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">Endereço IP e localização aproximada (cidade e estado)</th><td>Sugerir os feriados do seu estado e da sua capital no cálculo</td><td>Legítimo interesse (art. 7º, IX)</td><td>Não é armazenado: a informação é lida durante a requisição e descartada em seguida</td></tr>
              <tr><th scope="row">Mensagem enviada pelo formulário, além de nome e e-mail quando você os preenche</th><td>Responder dúvidas e corrigir erros apontados</td><td>Consentimento (art. 7º, I)</td><td>Enquanto durar o atendimento</td></tr>
              <tr><th scope="row">Endereço IP e sinais do navegador</th><td>Verificação antibot do formulário (Cloudflare Turnstile)</td><td>Legítimo interesse</td><td>Conforme a política da Cloudflare</td></tr>
              <tr><th scope="row">Dados de acesso agregados</th><td>Medir a audiência do site</td><td>Legítimo interesse</td><td>Agregados, sem identificar quem acessou</td></tr>
              <tr><th scope="row">Cookies e identificadores de publicidade</th><td>Exibir anúncios e medir seu desempenho</td><td>Consentimento</td><td>Conforme a política do Google</td></tr>
              <tr><th scope="row">Estado, capital, preferências da calculadora (como a terça de Carnaval) e a sua resposta ao aviso de cookies</th><td>Lembrar a sua escolha na próxima visita</td><td>Legítimo interesse</td><td>Fica guardado no seu próprio navegador e não é enviado para nós</td></tr>
            </tbody>
          </table>
        </div>

        <h2>O que este site não faz</h2>
        <p>Não vendemos dados pessoais. Não há cadastro, login ou senha. Nunca pedimos CPF, dados bancários, número de cartão ou qualquer informação financeira — se alguma página pedir isso em nosso nome, não é nossa. O cálculo das datas acontece inteiramente dentro do seu navegador: as consultas que você faz na calculadora não são enviadas nem registradas.</p>

        <h2>Publicidade e cookies de terceiros</h2>
        <p>Fornecedores terceiros, incluindo o Google, usam cookies para veicular anúncios com base em visitas anteriores do usuário a este site ou a outros sites. O uso de cookies de publicidade pelo Google permite que ele e seus parceiros exibam anúncios com base nessas visitas.</p>
        <p>Você pode desativar a publicidade personalizada nas <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Configurações de anúncios do Google</a>. Para entender como o Google usa dados de sites parceiros, veja <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">policies.google.com/technologies/partner-sites</a>. Para desativar o uso de cookies por outros fornecedores, acesse <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info/choices</a>.</p>

        <h2>Cookies utilizados</h2>
        <ul>
          <li><strong>Necessários</strong> — usados pela verificação antibot do formulário de contato. Sem eles o formulário não funciona, e por isso não dependem de consentimento.</li>
          <li><strong>Analíticos</strong> — medição de audiência de forma agregada.</li>
          <li><strong>Publicidade</strong> — cookies do Google para exibir e medir anúncios. <strong>Dependem do seu consentimento</strong> e só são usados para personalização depois que você aceita o aviso de cookies.</li>
        </ul>
        <p>Os anúncios só são carregados depois que você responde ao aviso de cookies. Se você recusar, os anúncios continuam aparecendo, mas sem personalização. Você pode rever a sua escolha a qualquer momento pelo link "Opções de cookies", no rodapé das páginas, ou apagando os dados deste site nas configurações do seu navegador. Recusar os cookies de publicidade não bloqueia o acesso a nenhuma parte do site.</p>

        <h2>Com quem os dados são compartilhados e transferência internacional</h2>
        <p>Alguns fornecedores tratam dados fora do Brasil. Nos termos do art. 33 da LGPD, informamos quais são:</p>
        <ul>
          <li><strong>Vercel</strong> (Estados Unidos) — hospedagem do site e medição de audiência.</li>
          <li><strong>Cloudflare</strong> (Estados Unidos) — verificação antibot do formulário.</li>
          <li><strong>Telegram</strong> (fora do Brasil) — as mensagens enviadas pelo formulário de contato, com o nome e o e-mail que você tenha preenchido, são entregues por esse aplicativo.</li>
          <li><strong>Google</strong> (Estados Unidos) — exibição e medição dos anúncios.</li>
        </ul>

        <h2>Seus direitos</h2>
        <p>A LGPD garante a você, a qualquer momento e sem custo, o direito de obter confirmação de que tratamos seus dados, acessá-los, corrigi-los, solicitar sua anonimização, bloqueio ou eliminação, pedir a portabilidade, saber com quem foram compartilhados, revogar o consentimento e ser informado sobre as consequências de não fornecê-los (art. 18).</p>
        <p>Basta escrever para <strong>${EMPRESA.email}</strong>. Respondemos no menor prazo possível e, nos casos em que a lei fixa prazo, dentro dele.</p>
        <p>Se entender que algo está errado, você também pode apresentar reclamação à <a href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">Autoridade Nacional de Proteção de Dados (ANPD)</a>.</p>

        <h2>Segurança</h2>
        <p>O site é servido exclusivamente por conexão criptografada (HTTPS). As chaves de acesso dos serviços usados ficam em variáveis de ambiente no servidor e nunca são expostas no navegador. O formulário de contato é protegido por validação e por verificação antibot. Não mantemos banco de dados de usuários.</p>

        <h2>Crianças e adolescentes</h2>
        <p>O site trata de datas de pagamento de salário e não se destina a crianças e adolescentes. Não coletamos intencionalmente dados de menores de idade.</p>

        <h2>Alterações desta política</h2>
        <p>Esta política pode ser atualizada quando houver mudança nos serviços utilizados ou na legislação. A data de vigência no topo da página indica a versão em vigor.</p>
`;

const TERMOS = `
        <p class="updated">Vigente desde ${VIGENCIA}.</p>

        <h2>1. O que é este site</h2>
        <p>O 5º Dia Útil (5diautil.com.br) é uma ferramenta gratuita de consulta que calcula em que dia cai o 5º dia útil do mês — e também o 1º, o 10º e o 15º —, descontando fins de semana e feriados. O uso não exige cadastro nem pagamento. Ao usar o site, você concorda com estes termos.</p>
        <p>O site é operado por <strong>${EMPRESA.razaoSocial}</strong>, CNPJ nº ${EMPRESA.cnpj}.</p>

        <h2>2. Natureza da informação</h2>
        <p>O conteúdo tem <strong>caráter exclusivamente informativo</strong>. O site se compromete a empregar os melhores esforços para manter o cálculo e a base de feriados corretos e atualizados, mas <strong>não garante resultado</strong> e não substitui orientação jurídica, contábil ou financeira profissional.</p>
        <p>A referência ao art. 459, §1º, da CLT é apenas explicativa do contexto em que a data costuma ser usada, e não constitui consultoria jurídica.</p>

        <h2>3. O que o cálculo cobre — e o que não cobre</h2>
        <ul>
          <li>Considera os <strong>feriados nacionais</strong>, inclusive os móveis (Sexta-feira Santa e Corpus Christi). A terça de Carnaval, que é ponto facultativo, entra como feriado por padrão; na calculadora você pode escolher contá-la como dia útil.</li>
          <li>Opcionalmente, considera os <strong>feriados estaduais</strong> das 27 unidades federativas e os <strong>feriados municipais das capitais</strong>, quando você seleciona o estado e a capital na calculadora.</li>
          <li><strong>Não cobre feriados municipais de cidades que não sejam capitais.</strong> Se a sua cidade tem feriado local nos primeiros dias do mês, o 5º dia útil na sua região pode ser diferente do mostrado.</li>
          <li>Feriados podem ser criados, alterados ou revogados por lei a qualquer tempo, e pontos facultativos não são feriados.</li>
          <li>A data efetiva do seu pagamento também pode depender de convenção coletiva, acordo sindical, política interna da empresa ou do prazo de compensação bancária.</li>
        </ul>

        <h2>4. Confira antes de decidir</h2>
        <p>Use o resultado como referência, não como confirmação. <strong>Antes de tomar qualquer decisão que dependa da data</strong> — assumir compromisso, agendar pagamento, contestar atraso —, confirme com o seu empregador, o seu banco ou o seu contador.</p>

        <h2>5. Responsabilidade</h2>
        <p>Na máxima extensão permitida pela legislação brasileira, a responsabilidade por eventuais danos decorrentes do uso do site limita-se aos <strong>danos diretos e comprovadamente causados por falha atribuível ao serviço</strong>, ficando afastados lucros cessantes, danos indiretos e prejuízos decorrentes de decisões tomadas sem a conferência recomendada no item 4.</p>
        <p>Esta cláusula não pretende — nem poderia — afastar a responsabilidade por dolo, nem as hipóteses em que a lei, em especial o Código de Defesa do Consumidor, não admite limitação ou exclusão.</p>

        <h2>6. Publicidade de terceiros</h2>
        <p>O site exibe anúncios servidos pelo Google, identificados com o rótulo "Publicidade". Não escolhemos, não revisamos e não endossamos os produtos, serviços ou anunciantes apresentados. A responsabilidade pela oferta, pelo conteúdo do anúncio e pela relação de consumo dele decorrente é do respectivo anunciante.</p>

        <h2>7. Disponibilidade</h2>
        <p>O site é oferecido no estado em que se encontra. Não há garantia de funcionamento ininterrupto: ele pode sair do ar para manutenção, por falha de terceiros ou por decisão do operador, sem aviso prévio.</p>

        <h2>8. Propriedade intelectual</h2>
        <p>Os textos, o nome, o logotipo, o desenho das páginas e a organização da base de feriados são protegidos por direitos autorais. Você pode consultar e compartilhar o conteúdo livremente, inclusive citando-o com indicação da fonte e link. Não é permitida a reprodução integral do conteúdo em outro site, nem a extração automatizada em massa dos dados.</p>

        <h2>9. Contato e correções</h2>
        <p>Encontrou uma data ou um feriado errado? Avise pelo formulário na <a href="/">página inicial</a> ou por <strong>${EMPRESA.email}</strong>. Correções apontadas por quem usa o site são a principal forma de mantê-lo confiável.</p>

        <h2>10. Alterações destes termos</h2>
        <p>Estes termos podem ser atualizados a qualquer momento. A data de vigência no topo indica a versão em vigor, e o uso do site após a alteração significa concordância com a nova versão.</p>

        <h2>11. Lei aplicável</h2>
        <p>Estes termos são regidos pela legislação brasileira. Eventuais controvérsias serão dirimidas pela Justiça brasileira, observadas as regras legais de competência — inclusive o direito do consumidor de demandar no foro do seu próprio domicílio, nos termos do art. 101, I, do Código de Defesa do Consumidor.</p>
`;

const legalPages = [
  {
    slug: 'privacidade',
    title: 'Política de Privacidade | 5º Dia Útil',
    description: 'Como o 5diautil.com.br trata dados pessoais, quais cookies utiliza, com quem compartilha e como exercer seus direitos previstos na LGPD.',
    h1: 'Política de Privacidade',
    bodyHtml: PRIVACIDADE,
  },
  {
    slug: 'termos',
    title: 'Termos de Uso | 5º Dia Útil',
    description: 'Condições de uso da calculadora do 5º dia útil: natureza informativa, o que o cálculo cobre, limites de responsabilidade e publicidade de terceiros.',
    h1: 'Termos de Uso',
    bodyHtml: TERMOS,
  },
];

// Escreve as páginas
pages.forEach((page, index) => {
  const dir = join(DIST, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), renderPage(page, index), 'utf8');
});

legalPages.forEach((page) => {
  const dir = join(DIST, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), renderLegalPage(page), 'utf8');
});

// Sitemap com home + páginas mensais + páginas jurídicas
const today = BUILD.iso;
const currentYear = BUILD.year;
const urls = [
  `  <url>\n    <loc>${SITE}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ...pages.map((p) => `  <url>\n    <loc>${SITE}/${p.slug}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>${p.year === currentYear ? '0.8' : '0.6'}</priority>\n  </url>`),
  ...legalPages.map((p) => `  <url>\n    <loc>${SITE}/${p.slug}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.3</priority>\n  </url>`),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
writeFileSync(join(DIST, 'sitemap.xml'), sitemap, 'utf8');

// ads.txt sai do mesmo publisherId da meta de verificação e dos blocos, para os
// três nunca divergirem (src/ads-config.js).
const adsTxt = `# ads.txt - 5diautil.com.br
# Declara quem pode vender o inventário de anúncios deste domínio.
# Gerado no build a partir de src/ads-config.js (ver ADS_SETUP.md).
google.com, ${ADSENSE.publisherId.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0
`;
writeFileSync(join(DIST, 'ads.txt'), adsTxt, 'utf8');

const totalUrls = pages.length + legalPages.length + 1;
console.log(`Build de ${BUILD.iso}: anos ${YEARS[0]} a ${YEARS[YEARS.length - 1]}.`);
console.log(`Geradas ${pages.length} páginas mensais + ${legalPages.length} páginas jurídicas + ads.txt + sitemap.xml (${totalUrls} URLs).`);

// Avisos de pendência: publicar os documentos com placeholder é pior do que não
// publicá-los, então o build grita enquanto faltar preencher.
const pendentes = Object.entries(EMPRESA)
  .filter(([, valor]) => valor.includes('preencher'))
  .map(([campo]) => campo);
if (pendentes.length) {
  console.warn(`\n  AVISO: preencha em scripts/generate-pages.mjs -> EMPRESA: ${pendentes.join(', ')}`);
  console.warn('  Esses campos aparecem literalmente na política de privacidade e nos termos.');
}
if (ADSENSE.publisherId === ADSENSE_PLACEHOLDER_ID) {
  console.warn('\n  AVISO: publisherId do AdSense ainda é o de exemplo (src/ads-config.js). A verificação do site e o ads.txt não valem até trocar.');
}
if (!ADSENSE.enabled) {
  console.warn('\n  AVISO: anúncios desligados (src/ads-config.js -> enabled: false). Nenhum bloco é renderizado.');
}
