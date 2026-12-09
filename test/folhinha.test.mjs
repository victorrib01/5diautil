// Testes da folhinha (src/folhinha.js): a conta dia a dia e o HTML que o build
// já deixa escrito na home e nas páginas de cada mês. Rodar com `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerHtml, calendarHtml, countHtml, countMonth, holidaysHtml, sheetHtml } from '../src/folhinha.js';
import { getBuildDate } from '../scripts/build-context.mjs';
import { fillTemplate, homeTokens } from '../scripts/home-content.mjs';

test('janeiro de 2027: feriado no dia 1, fim de semana, pagamento na sexta 8', () => {
  const conta = countMonth(2027, 0, 5);
  assert.equal(conta.payday.getDate(), 8);
  assert.deepEqual(conta.days.map((d) => [d.d, d.counts, d.reason, d.order]), [
    [1, false, 'feriado', null],
    [2, false, 'sábado', null],
    [3, false, 'domingo', null],
    [4, true, null, 1],
    [5, true, null, 2],
    [6, true, null, 3],
    [7, true, null, 4],
    [8, true, null, 5],
  ]);
});

test('resposta e folha dizem o mesmo dia', () => {
  const conta = countMonth(2027, 0, 5);
  assert.equal(answerHtml(conta), 'Em janeiro de 2027, o 5º dia útil é <strong>sexta-feira, dia&nbsp;8</strong>.');
  assert.match(sheetHtml(conta), /<div class="folha-dia">8<\/div><div class="folha-semana">SEXTA-FEIRA<\/div>/);
  assert.match(sheetHtml(countMonth(2026, 11, 5)), /SEGUNDA-FEIRA/);
});

test('contagem: cada folha tem frase para leitor de tela e o desenho fica escondido', () => {
  const html = countHtml(countMonth(2027, 0, 5));
  assert.equal((html.match(/<li /g) || []).length, 8);
  assert.match(html, /Sexta-feira, 1º de janeiro: feriado \(Confraternização Universal\), não conta\./);
  assert.match(html, /Sexta-feira, 8 de janeiro: 5º dia útil, dia do pagamento\./);
  assert.equal((html.match(/aria-hidden="true"/g) || []).length, 8);
});

test('calendário é tabela de verdade, com feriado e pagamento escritos (não só cor)', () => {
  const html = calendarHtml(countMonth(2027, 0, 5), 9);
  assert.match(html, /^<table class="cal"><caption>Janeiro de 2027<\/caption>/);
  assert.match(html, /<td class="fer"><span class="n">1<\/span><span class="sr-only">, feriado: Confraternização Universal<\/span><\/td>/);
  assert.match(html, /<td class="pag"><span class="n">8<\/span><span class="sr-only">, dia do pagamento<\/span><\/td>/);
  assert.match(html, /<td class="fds hoje"><span class="n">9<\/span><span class="sr-only">, hoje<\/span><\/td>/);
});

test('feriados do mês e mês sem feriado', () => {
  assert.match(holidaysHtml(countMonth(2027, 0, 5)), /<span class="fer-data">01\/01<\/span>/);
  assert.equal(holidaysHtml(countMonth(2027, 7, 5)), '<p class="sem-feriado">Agosto de 2027 não tem feriado nacional.</p>');
});

test('home já sai do build com a resposta escrita (sem esperar o JavaScript)', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const html = fillTemplate(index, homeTokens(getBuildDate({ BUILD_DATE: '2027-01-01' })));
  assert.match(html, /<p class="resp" id="respFrase">Em janeiro de 2027, o 5º dia útil é <strong>sexta-feira, dia&nbsp;8<\/strong>\.<\/p>/);
  assert.match(html, /<div class="folha" id="folha"><div class="folha-mes"><span>JANEIRO<\/span><span>2027<\/span><\/div><div class="folha-dia">8<\/div>/);
  assert.match(html, /<span id="prevLabel">Dezembro<\/span>/);
  assert.match(html, /<span id="nextLabel">Fevereiro<\/span>/);
  assert.match(html, /@font-face\{font-family:"Atkinson Hyperlegible Next"/);
  assert.doesNotMatch(html, /fonts\.googleapis/);
});
