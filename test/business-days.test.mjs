// Testes do cálculo de datas. Rodar com `npm test` (usa o test runner do Node,
// sem dependências). As datas esperadas foram conferidas no calendário, não
// copiadas da própria função.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getEasterDate,
  getHolidays,
  calculateBusinessDay,
  firstBusinessDays,
} from '../src/business-days.js';
import { getLocalHolidays } from '../src/local-holidays.js';

const ymd = (date) =>
  date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    : null;

test('Páscoa em anos conhecidos', () => {
  const known = {
    2019: '2019-04-21',
    2024: '2024-03-31',
    2025: '2025-04-20',
    2026: '2026-04-05',
    2027: '2027-03-28',
    2028: '2028-04-16',
    2030: '2030-04-21',
    2038: '2038-04-25',
  };
  for (const [year, expected] of Object.entries(known)) {
    assert.equal(ymd(getEasterDate(Number(year))), expected, `Páscoa de ${year}`);
  }
});

test('feriados nacionais de 2026, com os móveis no lugar certo', () => {
  const holidays = getHolidays(2026);
  assert.equal(holidays.length, 12);
  const byName = Object.fromEntries(holidays.map((h) => [h.name, `${h.d}/${h.m + 1}`]));
  assert.equal(byName['Carnaval (Facultativo)'], '17/2');
  assert.equal(byName['Sexta-feira Santa'], '3/4');
  assert.equal(byName['Corpus Christi'], '4/6');
  assert.equal(byName['Dia da Consciência Negra'], '20/11');
});

test('terça de Carnaval em outros anos', () => {
  const carnival = (year) => {
    const h = getHolidays(year).find((x) => x.name.startsWith('Carnaval'));
    return `${year}-${String(h.m + 1).padStart(2, '0')}-${String(h.d).padStart(2, '0')}`;
  };
  assert.equal(carnival(2025), '2025-03-04');
  assert.equal(carnival(2027), '2027-02-09');
  assert.equal(carnival(2030), '2030-03-05');
});

// Mesmas datas da tabela publicada na home desde julho/2026.
const FIFTH_BUSINESS_DAY = {
  2026: ['08/01', '06/02', '06/03', '08/04', '08/05', '08/06', '07/07', '07/08', '08/09', '07/10', '09/11', '07/12'],
  2027: ['08/01', '05/02', '05/03', '07/04', '07/05', '07/06', '07/07', '06/08', '08/09', '07/10', '08/11', '07/12'],
};

test('5º dia útil de cada mês de 2026 e 2027', () => {
  for (const [year, list] of Object.entries(FIFTH_BUSINESS_DAY)) {
    list.forEach((expected, month) => {
      const { date } = calculateBusinessDay(Number(year), month, 5);
      const got = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
      assert.equal(got, expected, `${month + 1}/${year}`);
    });
  }
});

test('cinco primeiros dias úteis de janeiro de 2026 pulam o feriado de 1º', () => {
  assert.deepEqual(firstBusinessDays(2026, 0, 5), [2, 5, 6, 7, 8]);
});

test('1º, 10º e 15º dia útil de janeiro de 2026', () => {
  assert.equal(ymd(calculateBusinessDay(2026, 0, 1).date), '2026-01-02');
  assert.equal(ymd(calculateBusinessDay(2026, 0, 10).date), '2026-01-15');
  assert.equal(ymd(calculateBusinessDay(2026, 0, 15).date), '2026-01-22');
});

test('terça de Carnaval conta como feriado por padrão (março de 2025)', () => {
  // 3/3 seg, 4/3 terça de Carnaval, 5, 6, 7 e 10/3
  assert.deepEqual(firstBusinessDays(2025, 2, 5), [3, 5, 6, 7, 10]);
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5).date), '2025-03-10');
});

test('feriados do mês vêm junto do resultado', () => {
  const { holidaysInMonth } = calculateBusinessDay(2026, 3, 5);
  assert.deepEqual(holidaysInMonth.map((h) => h.d).sort((a, b) => a - b), [3, 21]);
});

test('feriado estadual entra na conta quando pedido (SP, 9 de julho)', () => {
  const sp = getLocalHolidays('SP', false, 2026);
  assert.ok(sp.some((h) => h.d === 9 && h.m === 6 && h.scope === 'estadual'));
  // Julho/2026: 1, 2, 3, 6, 7, 8, 9, 10, 13, 14 → 10º = 14; sem o dia 9 → 15
  assert.equal(ymd(calculateBusinessDay(2026, 6, 10).date), '2026-07-14');
  assert.equal(ymd(calculateBusinessDay(2026, 6, 10, sp).date), '2026-07-15');
});

test('feriado da capital só entra com a capital marcada', () => {
  const semCapital = getLocalHolidays('SP', false, 2026);
  const comCapital = getLocalHolidays('SP', true, 2026);
  assert.ok(!semCapital.some((h) => h.d === 25 && h.m === 0));
  assert.ok(comCapital.some((h) => h.d === 25 && h.m === 0 && h.scope === 'municipal'));
});

test('feriado local que coincide com nacional não duplica', () => {
  const extra = [{ d: 1, m: 0, name: 'Repetido', scope: 'estadual' }];
  const { holidaysInMonth } = calculateBusinessDay(2026, 0, 5, extra);
  const first = holidaysInMonth.filter((h) => h.d === 1);
  assert.equal(first.length, 1);
  assert.equal(first[0].name, 'Confraternização Universal');
});

// ===== Terça de Carnaval como opção do usuário (DU-5) =====

test('com a opção, a terça de Carnaval vira dia útil (março de 2025 e 2030)', () => {
  const opt = { carnivalIsHoliday: false };
  assert.equal(getHolidays(2025, opt).length, 11);
  assert.deepEqual(firstBusinessDays(2025, 2, 5, [], opt), [3, 4, 5, 6, 7]);
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, [], opt).date), '2025-03-07');
  // Março/2030: 1, 4, (5 = Carnaval), 6, 7, 8
  assert.equal(ymd(calculateBusinessDay(2030, 2, 5).date), '2030-03-08');
  assert.equal(ymd(calculateBusinessDay(2030, 2, 5, [], opt).date), '2030-03-07');
});

test('a opção não muda o padrão de quem não escolheu nada', () => {
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, [], {}).date), '2025-03-10');
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, [], undefined).date), '2025-03-10');
});

test('onde a terça de Carnaval é feriado por lei local, ela continua feriado', () => {
  const opt = { carnivalIsHoliday: false };
  // RJ: feriado estadual (Lei 5.243/2008)
  const rj = getLocalHolidays('RJ', false, 2025);
  assert.ok(rj.some((h) => h.d === 4 && h.m === 2 && h.scope === 'estadual'));
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, rj, opt).date), '2025-03-10');
  // Manaus: feriado municipal (Lei 448/1998) — só com a capital marcada
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, getLocalHolidays('AM', false, 2025), opt).date), '2025-03-07');
  assert.equal(ymd(calculateBusinessDay(2025, 2, 5, getLocalHolidays('AM', true, 2025), opt).date), '2025-03-10');
});

test('com o Carnaval nacional ligado, o feriado local não duplica nem troca o nome', () => {
  const { holidaysInMonth } = calculateBusinessDay(2025, 2, 5, getLocalHolidays('RJ', false, 2025));
  const carnaval = holidaysInMonth.filter((h) => h.d === 4);
  assert.equal(carnaval.length, 1);
  assert.equal(carnaval[0].name, 'Carnaval (Facultativo)');
});

// ===== Virada para 2027 (revisão de 28/12/2026) =====
// Datas conferidas à mão no calendário de 2027 e 2028, não copiadas da função.

test('feriados nacionais de 2027: todas as datas', () => {
  const list = getHolidays(2027)
    .map((h) => `${String(h.d).padStart(2, '0')}/${String(h.m + 1).padStart(2, '0')} ${h.name}`)
    .sort((a, b) => a.slice(3, 5) - b.slice(3, 5) || a.slice(0, 2) - b.slice(0, 2));
  assert.deepEqual(list, [
    '01/01 Confraternização Universal',
    '09/02 Carnaval (Facultativo)',
    '26/03 Sexta-feira Santa',
    '21/04 Tiradentes',
    '01/05 Dia do Trabalho',
    '27/05 Corpus Christi',
    '07/09 Independência do Brasil',
    '12/10 Nossa Sra. Aparecida',
    '02/11 Finados',
    '15/11 Proclamação da República',
    '20/11 Dia da Consciência Negra',
    '25/12 Natal',
  ]);
});

test('2027: os móveis caem nos dias da semana certos a partir da Páscoa (28/03, domingo)', () => {
  const easter = getEasterDate(2027);
  assert.equal(ymd(easter), '2027-03-28');
  assert.equal(easter.getDay(), 0);
  const at = (name) => {
    const h = getHolidays(2027).find((x) => x.name === name);
    return new Date(2027, h.m, h.d);
  };
  assert.equal(at('Carnaval (Facultativo)').getDay(), 2); // terça, 47 dias antes
  assert.equal(at('Sexta-feira Santa').getDay(), 5);
  assert.equal(at('Corpus Christi').getDay(), 4); // quinta, 60 dias depois
});

test('a segunda de Carnaval (08/02/2027) é ponto facultativo e conta como dia útil', () => {
  // Fevereiro/2027: 1 a 5 (seg a sex), 8 (segunda de Carnaval), 9 (terça de Carnaval), 10…
  assert.deepEqual(firstBusinessDays(2027, 1, 7), [1, 2, 3, 4, 5, 8, 10]);
  // Com a terça contando como útil, ela entra na sequência
  assert.deepEqual(firstBusinessDays(2027, 1, 7, [], { carnivalIsHoliday: false }), [1, 2, 3, 4, 5, 8, 9]);
  // O 5º dia útil de fevereiro vem antes do Carnaval nos dois casos
  assert.equal(ymd(calculateBusinessDay(2027, 1, 5).date), '2027-02-05');
  assert.equal(ymd(calculateBusinessDay(2027, 1, 5, [], { carnivalIsHoliday: false }).date), '2027-02-05');
});

test('cinco primeiros dias úteis de cada mês de 2027', () => {
  const expected = [
    [4, 5, 6, 7, 8], // jan: 1º é feriado (sexta), 2 e 3 fim de semana
    [1, 2, 3, 4, 5], // fev
    [1, 2, 3, 4, 5], // mar: Sexta-feira Santa só no dia 26
    [1, 2, 5, 6, 7], // abr: começa na quinta
    [3, 4, 5, 6, 7], // mai: 1º de maio cai no sábado
    [1, 2, 3, 4, 7], // jun: Corpus Christi foi em 27/05
    [1, 2, 5, 6, 7], // jul
    [2, 3, 4, 5, 6], // ago: 1º é domingo
    [1, 2, 3, 6, 8], // set: 7 de setembro numa terça
    [1, 4, 5, 6, 7], // out
    [1, 3, 4, 5, 8], // nov: Finados numa terça
    [1, 2, 3, 6, 7], // dez
  ];
  expected.forEach((days, month) => {
    assert.deepEqual(firstBusinessDays(2027, month, 5), days, `${month + 1}/2027`);
  });
});

test('5º dia útil de cada mês de 2028', () => {
  // 2028 é bissexto: Páscoa 16/04, terça de Carnaval 29/02, Sexta-feira Santa 14/04,
  // Corpus Christi 15/06. Novembro: 1, (2 Finados), 3, 6, 7, 8.
  const byName = Object.fromEntries(getHolidays(2028).map((h) => [h.name, `${h.d}/${h.m + 1}`]));
  assert.equal(byName['Carnaval (Facultativo)'], '29/2');
  assert.equal(byName['Sexta-feira Santa'], '14/4');
  assert.equal(byName['Corpus Christi'], '15/6');
  const expected = ['07/01', '07/02', '07/03', '07/04', '08/05', '07/06', '07/07', '07/08', '08/09', '06/10', '08/11', '07/12'];
  expected.forEach((dm, month) => {
    const { date } = calculateBusinessDay(2028, month, 5);
    assert.equal(`${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`, dm, `${month + 1}/2028`);
  });
});
