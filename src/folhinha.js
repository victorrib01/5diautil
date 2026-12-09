// Desenho da folhinha, da contagem dia a dia e do calendário do mês.
//
// Roda nos dois lados: no build (scripts/home-content.mjs e
// scripts/generate-pages.mjs), para a resposta já sair escrita no HTML, e no
// navegador (src/calculator.js), quando a pessoa troca o mês. Por isso só
// devolve texto HTML e não usa nada do navegador nem do Node. Nomes de dias e
// meses ficam aqui, sem toLocaleDateString, para o build e o navegador nunca
// escreverem diferente.

import { calculateBusinessDay, months } from './business-days.js';

export const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const WEEKDAYS_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const WEEKDAYS_SHEET = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];
const CAL_HEAD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const pad2 = (n) => String(n).padStart(2, '0');
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
export const weekdayName = (date) => WEEKDAYS[date.getDay()];
export const fullDate = (date) => `${date.getDate()} de ${months[date.getMonth()].toLowerCase()} de ${date.getFullYear()}`;

const holidayLabel = (h) => {
  const name = h.name.replace(' (Facultativo)', ', ponto facultativo').replace('Nossa Sra.', 'Nossa Senhora');
  return h.scope ? `${name}, feriado ${h.scope}` : name;
};

// Faz a conta e devolve cada dia do mês até o dia do pagamento, dizendo se
// conta e por quê. `extras` e `options` são os mesmos de calculateBusinessDay.
export function countMonth(year, month, target = 5, extras = [], options = {}) {
  const result = calculateBusinessDay(year, month, target, extras, options);
  const holidays = result.holidaysInMonth.slice().sort((a, b) => a.d - b.d);
  const byDay = new Map(holidays.map((h) => [h.d, h]));
  const payday = result.date;
  const days = [];
  if (payday) {
    let order = 0;
    for (let d = 1; d <= payday.getDate(); d++) {
      const date = new Date(year, month, d);
      const wd = date.getDay();
      const holiday = byDay.get(d);
      let reason = null;
      if (wd === 0) reason = 'domingo';
      else if (wd === 6) reason = 'sábado';
      else if (holiday) reason = 'feriado';
      days.push({ d, wd, counts: !reason, order: reason ? null : ++order, reason, holiday: holiday || null });
    }
  }
  return { year, month, target, payday, holidays, days };
}

// Frase da resposta (vai dentro de um <p>, com o destaque em <strong>).
export function answerHtml({ year, month, target, payday }) {
  const monthLower = months[month].toLowerCase();
  if (!payday) return `Não foi possível calcular o ${target}º dia útil de ${monthLower} de ${year}.`;
  return `Em ${monthLower} de ${year}, o ${target}º dia útil é <strong>${weekdayName(payday)}, dia&nbsp;${payday.getDate()}</strong>.`;
}

// Miolo da folha da folhinha: mês, número, dia da semana e o carimbo.
export function sheetHtml({ year, month, target, payday }) {
  if (!payday) return '';
  return `<div class="folha-mes"><span>${months[month].toUpperCase()}</span><span>${year}</span></div>`
    + `<div class="folha-dia">${payday.getDate()}</div>`
    + `<div class="folha-semana">${WEEKDAYS_SHEET[payday.getDay()]}${payday.getDay() >= 1 && payday.getDay() <= 5 ? '-FEIRA' : ''}</div>`
    + `<div class="carimbo">${target}º DIA ÚTIL<b>PAGAMENTO</b></div>`;
}

// As folhas arrancadas, uma por dia, até a do pagamento. Quem não enxerga a
// figura ouve a frase escondida de cada item.
export function countHtml({ year, month, target, payday, days }) {
  const mon = months[month].slice(0, 3).toUpperCase();
  const monthLower = months[month].toLowerCase();
  return days
    .map((day) => {
      const isPayday = payday && day.d === payday.getDate();
      const cls = isPayday ? 'f f-pag' : day.counts ? 'f' : 'f f-nao';
      let tag;
      let spoken;
      const when = `${capitalize(WEEKDAYS[day.wd])}, ${day.d === 1 ? '1º' : day.d} de ${monthLower}`;
      if (isPayday) {
        tag = 'pagamento';
        spoken = `${when}: ${target}º dia útil, dia do pagamento.`;
      } else if (day.counts) {
        tag = 'dia útil';
        spoken = `${when}: ${day.order}º dia útil.`;
      } else if (day.reason === 'feriado') {
        tag = day.holiday.scope ? `feriado ${day.holiday.scope}` : 'feriado';
        spoken = `${when}: feriado (${holidayLabel(day.holiday)}), não conta.`;
      } else {
        tag = 'não conta';
        spoken = `${when}: ${day.reason}, não conta.`;
      }
      const badge = day.counts ? `<b class="f-o">${day.order}º</b>` : '';
      return `<li class="${cls}"><span class="sr-only">${esc(spoken)}</span><span class="f-vis" aria-hidden="true"><span class="f-m">${mon}</span><span class="f-d">${day.d}</span><span class="f-s">${WEEKDAYS_SHEET[day.wd]}</span><span class="f-x">${tag}</span>${badge}</span></li>`;
    })
    .join('');
}

// Calendário do mês em tabela de verdade (o leitor de tela anda por ela).
// `todayDay` marca o dia de hoje quando o mês mostrado é o atual.
export function calendarHtml({ year, month, payday, holidays }, todayDay = null) {
  const byDay = new Map(holidays.map((h) => [h.d, h]));
  const first = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<td></td>');
  for (let d = 1; d <= total; d++) {
    const wd = new Date(year, month, d).getDay();
    const holiday = byDay.get(d);
    const classes = [];
    const notes = [];
    if (wd === 0 || wd === 6) classes.push('fds');
    if (holiday) {
      classes.push('fer');
      notes.push(`feriado: ${holidayLabel(holiday)}`);
    }
    if (payday && d === payday.getDate()) {
      classes.push('pag');
      notes.push('dia do pagamento');
    }
    if (todayDay === d) {
      classes.push('hoje');
      notes.push('hoje');
    }
    const sr = notes.length ? `<span class="sr-only">, ${esc(notes.join('; '))}</span>` : '';
    cells.push(`<td${classes.length ? ` class="${classes.join(' ')}"` : ''}><span class="n">${d}</span>${sr}</td>`);
  }
  while (cells.length % 7) cells.push('<td></td>');
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
  const head = CAL_HEAD.map((letter, i) => `<th scope="col"><span aria-hidden="true">${letter}</span><span class="sr-only">${WEEKDAYS[i]}</span></th>`).join('');
  return `<table class="cal"><caption>${months[month]} de ${year}</caption><thead><tr>${head}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

// Lista dos feriados do mês.
export function holidaysHtml({ year, month, holidays }) {
  if (!holidays.length) return `<p class="sem-feriado">${months[month]} de ${year} não tem feriado nacional.</p>`;
  return `<ul class="feriados">${holidays
    .map((h) => `<li><span class="fer-data">${pad2(h.d)}/${pad2(h.m + 1)}</span> <span>${esc(holidayLabel(h))}</span></li>`)
    .join('')}</ul>`;
}

export const monthName = (month) => months[((month % 12) + 12) % 12];
