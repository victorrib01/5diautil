// Textos das páginas mensais que dependem dos feriados do mês.

const pad2 = (n) => String(n).padStart(2, '0');
const dayMonth = (h) => `${pad2(h.d)}/${pad2(h.m + 1)}`;

// Resposta do FAQ "<Mês> de <ano> tem feriado?". A terça de Carnaval é ponto
// facultativo, não feriado nacional; a página a conta como dia não útil.
export function holidayFaqAnswer(holidays, { monthName, monthLower, year }) {
  if (!holidays.length) {
    return `Não. ${monthName} de ${year} não tem feriado nacional, então os dias úteis seguem apenas o calendário de segunda a sexta-feira.`;
  }
  if (holidays.every((h) => h.carnival)) {
    return `Não. ${monthName} de ${year} não tem feriado nacional, mas a terça de Carnaval (${dayMonth(holidays[0])}) é ponto facultativo e aqui não conta como dia útil.`;
  }
  const names = holidays.map((h) => `${h.name} (${dayMonth(h)})`).join(', ');
  return `Sim. Feriados nacionais em ${monthLower} de ${year}: ${names}.`;
}
