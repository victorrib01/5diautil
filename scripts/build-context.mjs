// Data de referência do build, compartilhada pelo plugin da home
// (scripts/home-content.mjs, via vite.config.js) e pelo gerador das páginas
// mensais (scripts/generate-pages.mjs). Tudo que dependia do ano — título,
// tabela, perguntas, destaque do mês, páginas mensais e sitemap — sai daqui,
// então a virada de ano não precisa mais de edição manual: basta um build
// depois de 1º de janeiro (a Vercel refaz o deploy todo dia 1º, ver
// api/rebuild.js e vercel.json).
//
// Para conferir como o site fica em outra data: BUILD_DATE=2027-01-01 npm run build

// Primeiro ano com páginas mensais publicadas. As URLs antigas continuam no ar
// (e no sitemap) para não quebrar links já indexados.
export const FIRST_YEAR = 2026;

const TIME_ZONE = 'America/Sao_Paulo';

export function getBuildDate(env = process.env, now = new Date()) {
  let iso = env.BUILD_DATE;
  if (iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      throw new Error(`BUILD_DATE inválida: "${iso}" (use AAAA-MM-DD)`);
    }
  } else {
    // en-CA formata como AAAA-MM-DD; o fuso evita que um build às 22h de
    // 31/12 em Brasília (01h UTC) já saia com o ano seguinte, ou vice-versa.
    iso = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  }
  const [year, month, day] = iso.split('-').map(Number);
  return { iso, year, month: month - 1, day };
}

// Slug da página mensal: "Março", 2027 → "marco-2027".
export const monthSlug = (monthName, year) =>
  `${monthName.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}-${year}`;

// Anos com página mensal: do primeiro publicado até o ano seguinte ao do build.
export function yearsToPublish(build) {
  const years = [];
  for (let y = Math.min(FIRST_YEAR, build.year); y <= build.year + 1; y++) years.push(y);
  return years;
}
