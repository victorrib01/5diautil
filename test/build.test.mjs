// Testes da virada de ano automática (DU-3): data do build e preenchimento do
// index.html. Rodar com `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getBuildDate, yearsToPublish, monthSlug } from '../scripts/build-context.mjs';
import { fillTemplate, homeTokens, resolveTurnstileSiteKey, TURNSTILE_TEST_SITE_KEY } from '../scripts/home-content.mjs';

const INDEX = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('data do build segue o horário de Brasília', () => {
  // 31/12/2026 23h30 em Brasília = 01/01/2027 02h30 UTC
  const lateNewYearsEve = new Date('2027-01-01T02:30:00Z');
  assert.deepEqual(getBuildDate({}, lateNewYearsEve), { iso: '2026-12-31', year: 2026, month: 11, day: 31 });
  // 01/01/2027 00h30 em Brasília
  assert.equal(getBuildDate({}, new Date('2027-01-01T03:30:00Z')).year, 2027);
});

test('BUILD_DATE força a data e rejeita formato errado', () => {
  assert.deepEqual(getBuildDate({ BUILD_DATE: '2027-03-15' }), { iso: '2027-03-15', year: 2027, month: 2, day: 15 });
  assert.throws(() => getBuildDate({ BUILD_DATE: '15/03/2027' }));
});

test('anos publicados vão de 2026 até o ano seguinte ao do build', () => {
  assert.deepEqual(yearsToPublish({ year: 2026 }), [2026, 2027]);
  assert.deepEqual(yearsToPublish({ year: 2028 }), [2026, 2027, 2028, 2029]);
});

test('slug das páginas mensais', () => {
  assert.equal(monthSlug('Março', 2027), 'marco-2027');
});

function fill(iso) {
  return fillTemplate(INDEX, homeTokens(getBuildDate({ BUILD_DATE: iso })));
}

test('index.html de 2027: título, destaque, tabela e perguntas do ano certo', () => {
  const html = fill('2027-01-01');
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html), 'sobrou marcador sem valor');
  assert.match(html, /<title>5º Dia Útil 2027:/);
  assert.match(html, /5º dia útil de cada mês em 2027/);
  assert.match(html, /Ver as datas do 5º dia útil em 2028/);
  assert.match(html, /"dateModified": "2027-01-01"/);
  const current = [...html.matchAll(/<tr class="is-current" data-mes="([\d-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(current, ['2027-01']);
  assert.match(html, /O 5º dia útil de janeiro de 2027 é sexta-feira, 8 de janeiro\./);
  assert.match(html, /href="\/janeiro-2028\/"/);
  assert.doesNotMatch(html, /2026/);
});

test('dados estruturados continuam JSON válido depois de preenchidos', () => {
  const html = fill('2026-11-30');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 2);
  for (const [, json] of blocks) JSON.parse(json);
});

test('marcador desconhecido derruba o build', () => {
  assert.throws(() => fillTemplate('<p>{{NAO_EXISTE}}</p>', {}), /NAO_EXISTE/);
});

test('chave do Turnstile: variável de ambiente ou chave de teste', () => {
  assert.equal(resolveTurnstileSiteKey({ TURNSTILE_SITE_KEY: ' 0x4AAAreal ' }), '0x4AAAreal');
  assert.equal(resolveTurnstileSiteKey({}), TURNSTILE_TEST_SITE_KEY);
});
