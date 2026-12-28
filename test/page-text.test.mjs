// Texto do FAQ de feriados das páginas mensais. Rodar com `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { holidayFaqAnswer } from '../scripts/page-text.mjs';

const carnaval2027 = { d: 9, m: 1, name: 'Carnaval (Facultativo)', carnival: true };
const tiradentes = { d: 21, m: 3, name: 'Tiradentes' };

test('mês só com Carnaval não diz que tem feriado nacional', () => {
  const a = holidayFaqAnswer([carnaval2027], { monthName: 'Fevereiro', monthLower: 'fevereiro', year: 2027 });
  assert.equal(a, 'Não. Fevereiro de 2027 não tem feriado nacional, mas a terça de Carnaval (09/02) é ponto facultativo e aqui não conta como dia útil.');
  assert.doesNotMatch(a, /Feriados nacionais/);
});

test('mês com feriado nacional lista os feriados', () => {
  const a = holidayFaqAnswer([tiradentes], { monthName: 'Abril', monthLower: 'abril', year: 2027 });
  assert.equal(a, 'Sim. Feriados nacionais em abril de 2027: Tiradentes (21/04).');
});

test('mês sem feriado', () => {
  const a = holidayFaqAnswer([], { monthName: 'Agosto', monthLower: 'agosto', year: 2027 });
  assert.match(a, /^Não\. Agosto de 2027 não tem feriado nacional/);
});

test('as páginas mensais usam esse texto no FAQ de feriados', () => {
  const src = readFileSync(new URL('../scripts/generate-pages.mjs', import.meta.url), 'utf8');
  assert.match(src, /a: holidayFaqAnswer\(holidays, \{ monthName, monthLower, year \}\)/);
  assert.doesNotMatch(src, /Feriados nacionais em \$\{monthLower\}/);
});
