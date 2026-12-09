// Preenche os marcadores {{...}} do index.html no build (e no `npm run dev`).
// Tudo que depende do ano sai da mesma conta do navegador (src/business-days.js),
// então tabela, perguntas e título nunca divergem da calculadora.
//
// Marcadores:
//   {{ANO}}, {{ANO_SEGUINTE}}      ano do build e o seguinte
//   {{DATA_ATUALIZACAO}}           data do build (AAAA-MM-DD), para o schema.org
//   {{TABELA_ANO}}, {{TABELA_ANO_SEGUINTE}}  linhas da tabela do 5º dia útil
//   {{FERIADOS_ANO}}               frase com os feriados nacionais do ano
//   {{FAQ_JANEIRO_RESPOSTA}}       resposta da pergunta sobre janeiro
//   {{ADSENSE_PUBLISHER_ID}}       de src/ads-config.js
//   {{TURNSTILE_SITE_KEY}}         da variável de ambiente TURNSTILE_SITE_KEY
//   {{ESTILO}}                     src/estilo.css, inline (o mesmo das páginas geradas)
//   {{RESP_*}}, {{MES_*}}          a resposta do mês do build já escrita no HTML:
//                                  folhinha, frase, contagem, calendário e feriados.
//                                  Sem JavaScript (ou antes dele carregar) a pessoa
//                                  já vê a data; src/calculator.js usa as mesmas
//                                  funções (src/folhinha.js) quando ela troca o mês.

import { readFileSync } from 'node:fs';
import { calculateBusinessDay, firstBusinessDays, getHolidays, months } from '../src/business-days.js';
import { answerHtml, calendarHtml, countHtml, countMonth, holidaysHtml, monthName, sheetHtml } from '../src/folhinha.js';
import { ADSENSE } from '../src/ads-config.js';
import { getBuildDate, monthSlug } from './build-context.mjs';

// Chave pública de teste da Cloudflare: sempre passa. Serve para dev e para os
// previews da Vercel, onde o widget real (restrito ao domínio) não funciona.
export const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';

const pad2 = (n) => String(n).padStart(2, '0');
const weekdayOf = (date) => date.toLocaleDateString('pt-BR', { weekday: 'long' });
const listPt = (items) =>
  items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}` : String(items[0] ?? '');

function yearRows(year, build) {
  return months
    .map((monthName, month) => {
      const { date } = calculateBusinessDay(year, month, 5);
      const isCurrent = year === build.year && month === build.month;
      return `<tr${isCurrent ? ' class="is-current"' : ''} data-mes="${year}-${pad2(month + 1)}"><th scope="row"><a href="/${monthSlug(monthName, year)}/">${monthName}</a></th><td>${pad2(date.getDate())}/${pad2(month + 1)}/${year}</td><td>${weekdayOf(date)}</td></tr>`;
    })
    .join('\n              ');
}

const HOLIDAY_LABEL = {
  'Carnaval (Facultativo)': 'Carnaval — ponto facultativo',
  'Nossa Sra. Aparecida': 'Nossa Senhora Aparecida',
};

function holidaysSentence(year) {
  const items = getHolidays(year)
    .slice()
    .sort((a, b) => a.m - b.m || a.d - b.d)
    .map((h) => `${h.d === 1 ? '1º' : h.d} de ${months[h.m].toLowerCase()} (${HOLIDAY_LABEL[h.name] || h.name})`);
  return `${listPt(items)}.`;
}

function januaryAnswer(year) {
  const { date } = calculateBusinessDay(year, 0, 5);
  const days = firstBusinessDays(year, 0, 5);
  return `O 5º dia útil de janeiro de ${year} é ${weekdayOf(date)}, ${date.getDate()} de janeiro. Como 1º de janeiro é feriado, os cinco primeiros dias úteis do mês são ${listPt(days)} de janeiro.`;
}

export function resolveTurnstileSiteKey(env = process.env) {
  const key = (env.TURNSTILE_SITE_KEY || '').trim();
  if (key) return key;
  if (env.VERCEL_ENV === 'production') {
    console.warn('\n  AVISO: TURNSTILE_SITE_KEY não definida na Vercel — o formulário de contato sai com a chave de TESTE (CONTACT_SETUP.md).');
  }
  return TURNSTILE_TEST_SITE_KEY;
}

// O CSS do site inteiro, para ir inline (também usado por generate-pages.mjs).
export const readStyle = () => readFileSync(new URL('../src/estilo.css', import.meta.url), 'utf8');

// A resposta do mês do build: 5º dia útil, só feriados nacionais (o padrão da calculadora).
export function answerTokens(build) {
  const conta = countMonth(build.year, build.month, 5);
  return {
    RESP_FRASE: answerHtml(conta),
    RESP_FOLHA: sheetHtml(conta),
    RESP_CONTAGEM: countHtml(conta),
    RESP_CALENDARIO: calendarHtml(conta),
    RESP_FERIADOS: holidaysHtml(conta),
    RESP_MES_MINUSCULO: months[build.month].toLowerCase(),
    MES_ANTERIOR: monthName(build.month - 1),
    MES_SEGUINTE: monthName(build.month + 1),
  };
}

export function homeTokens(build, { turnstileSiteKey = TURNSTILE_TEST_SITE_KEY } = {}) {
  return {
    ESTILO: readStyle(),
    ...answerTokens(build),
    ANO: String(build.year),
    ANO_SEGUINTE: String(build.year + 1),
    DATA_ATUALIZACAO: build.iso,
    TABELA_ANO: yearRows(build.year, build),
    TABELA_ANO_SEGUINTE: yearRows(build.year + 1, build),
    FERIADOS_ANO: holidaysSentence(build.year),
    FAQ_JANEIRO_RESPOSTA: januaryAnswer(build.year),
    ADSENSE_PUBLISHER_ID: ADSENSE.publisherId,
    TURNSTILE_SITE_KEY: turnstileSiteKey,
  };
}

// Falha o build se sobrar marcador sem valor — melhor do que publicar "{{ANO}}".
export function fillTemplate(html, tokens) {
  return html.replace(/\{\{([A-Z_]+)\}\}/g, (match, name) => {
    if (!Object.hasOwn(tokens, name)) throw new Error(`Marcador sem valor no index.html: ${match}`);
    return tokens[name];
  });
}

export function homeContentPlugin() {
  return {
    name: '5diautil-home-content',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const tokens = homeTokens(getBuildDate(), { turnstileSiteKey: resolveTurnstileSiteKey() });
        return fillTemplate(html, tokens);
      },
    },
  };
}
