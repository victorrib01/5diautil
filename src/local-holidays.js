// Feriados estaduais das 27 UFs e municipais das capitais.
// m: 0-11 (mesma convenção de business-days.js).
//
// Regras do dataset:
// - Apenas feriados de lei — pontos facultativos não entram.
// - Feriados que coincidem com nacionais (Sexta-feira Santa, Corpus Christi,
//   20/11 etc.) não são listados: o merge em business-days.js deduplica por data.
// - Datas móveis ficam em MOVABLE_LOCAL, calculadas a partir da Páscoa.
// - Pesquisa verificada em fontes oficiais (leis, assembleias, prefeituras,
//   tribunais) em julho/2026. Leis citadas nos comentários de cada UF.

import { getCarnivalTuesday, getEasterDate, getHolidays } from './business-days.js';

// Terça de Carnaval como feriado de lei local. Enquanto o Carnaval nacional
// conta como feriado, o merge em business-days.js deduplica pela data.
const carnivalHoliday = (year, scope) => {
  const date = getCarnivalTuesday(year);
  return { d: date.getDate(), m: date.getMonth(), name: 'Carnaval', scope };
};

export const LOCAL_HOLIDAYS = {
  AC: {
    // Todos os feriados estaduais do AC estão em MOVABLE_LOCAL: a Lei 2.126/2009
    // transfere para a sexta-feira os que caem de terça a quinta (exceto 15/6).
    // Rio Branco: Lei municipal 330/1981.
    name: 'Acre',
    capital: 'Rio Branco',
    state: [],
    capitalHolidays: [{ d: 28, m: 11, name: 'Aniversário de Rio Branco' }],
  },
  AL: {
    // Estaduais: Leis 5.508/1993 (São João), 5.509/1993 (São Pedro); 16/9 data
    // magna (Lei 9.358/2024); 30/11 Dia Estadual do Evangélico em MOVABLE_LOCAL
    // (regra de deslocamento própria). Obs.: a Justiça do Trabalho (TRT-19) já
    // decidiu que 24/6 e 29/6 não obrigam a iniciativa privada, mas os decretos
    // estaduais seguem listando-os como feriados.
    // Maceió: Decreto municipal 10.234/2025 (calendário) — 27/8 e 8/12.
    name: 'Alagoas',
    capital: 'Maceió',
    state: [
      { d: 24, m: 5, name: 'São João' },
      { d: 29, m: 5, name: 'São Pedro' },
      { d: 16, m: 8, name: 'Emancipação Política de Alagoas' },
    ],
    capitalHolidays: [
      { d: 27, m: 7, name: 'Nossa Senhora dos Prazeres' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  AM: {
    // Estaduais: 5/9 (lei de 1977) e 8/12 (padroeira do AM). Manaus: 24/10
    // (Lei Orgânica art. 437). A terça de Carnaval é feriado municipal em Manaus
    // (Lei 448/1998) — está em MOVABLE_LOCAL, para continuar feriado quando o
    // usuário escolhe contar o Carnaval nacional como dia útil.
    name: 'Amazonas',
    capital: 'Manaus',
    state: [
      { d: 5, m: 8, name: 'Elevação do Amazonas à Província' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
    capitalHolidays: [{ d: 24, m: 9, name: 'Aniversário de Manaus' }],
  },
  AP: {
    // Estaduais: 19/3 São José (Lei 0667/2002) e 13/9 data magna. São Tiago (25/7)
    // foi declarado inconstitucional pelo STF — não entra. Macapá: Lei Orgânica art. 21.
    name: 'Amapá',
    capital: 'Macapá',
    state: [
      { d: 19, m: 2, name: 'São José' },
      { d: 13, m: 8, name: 'Criação do ex-Território do Amapá' },
    ],
    capitalHolidays: [{ d: 4, m: 1, name: 'Aniversário de Macapá' }],
  },
  BA: {
    // Estadual: 2/7 data magna (Lei federal 9.093/1995).
    // Salvador: Lei municipal 1.997/1967 — 24/6 e 8/12.
    name: 'Bahia',
    capital: 'Salvador',
    state: [{ d: 2, m: 6, name: 'Independência da Bahia' }],
    capitalHolidays: [
      { d: 24, m: 5, name: 'São João' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição da Praia' },
    ],
  },
  CE: {
    // Estadual: 25/3 data magna (EC estadual 73/2011). 19/3 NÃO é estadual
    // (facultativo no estado); é feriado municipal em Fortaleza (Lei 8.796/2003).
    name: 'Ceará',
    capital: 'Fortaleza',
    state: [{ d: 25, m: 2, name: 'Data Magna do Ceará' }],
    capitalHolidays: [
      { d: 19, m: 2, name: 'São José' },
      { d: 15, m: 7, name: 'Nossa Senhora da Assunção' },
    ],
  },
  DF: {
    // Distrital: Lei 963/1995 (Dia do Evangélico). Aniversário de Brasília (21/4)
    // coincide com Tiradentes (nacional). DF não tem municípios.
    name: 'Distrito Federal',
    capital: 'Brasília',
    state: [{ d: 30, m: 10, name: 'Dia do Evangélico' }],
    capitalHolidays: [],
  },
  ES: {
    // Estadual: apenas N. Sra. da Penha, móvel (Lei 11.010/2019) — ver MOVABLE_LOCAL.
    // 23/5 é facultativo no estado, não feriado. Vitória: Lei municipal 1.732/1967.
    name: 'Espírito Santo',
    capital: 'Vitória',
    state: [],
    capitalHolidays: [{ d: 8, m: 8, name: 'Nossa Senhora da Vitória' }],
  },
  GO: {
    // Estadual: 26/7 data magna. Goiânia: Lei 701/1956 (24/5) e lei de 1991 (24/10),
    // confirmados pela Câmara Municipal e TRE-GO.
    name: 'Goiás',
    capital: 'Goiânia',
    state: [{ d: 26, m: 6, name: 'Fundação da Cidade de Goiás' }],
    capitalHolidays: [
      { d: 24, m: 4, name: 'Nossa Senhora Auxiliadora' },
      { d: 24, m: 9, name: 'Aniversário de Goiânia' },
    ],
  },
  MA: {
    // Estadual: 28/7 (Lei 2.457/1964). São Luís: 29/6, 8/9 e 8/12
    // (São Marçal 30/6 é só ponto facultativo).
    name: 'Maranhão',
    capital: 'São Luís',
    state: [{ d: 28, m: 6, name: 'Adesão do Maranhão à Independência' }],
    capitalHolidays: [
      { d: 29, m: 5, name: 'São Pedro' },
      { d: 8, m: 8, name: 'Aniversário de São Luís' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  MG: {
    // Sem feriado estadual próprio (data magna = 21/4, coincide com Tiradentes).
    // BH: Lei municipal 1.327/1967 — 15/8 e 8/12.
    name: 'Minas Gerais',
    capital: 'Belo Horizonte',
    state: [],
    capitalHolidays: [
      { d: 15, m: 7, name: 'Assunção de Nossa Senhora' },
      { d: 8, m: 11, name: 'Imaculada Conceição' },
    ],
  },
  MS: {
    // Estadual: 11/10 criação do estado. Campo Grande: 13/6 (Santo Antônio)
    // e 26/8 (aniversário, desde 1914).
    name: 'Mato Grosso do Sul',
    capital: 'Campo Grande',
    state: [{ d: 11, m: 9, name: 'Criação de Mato Grosso do Sul' }],
    capitalHolidays: [
      { d: 13, m: 5, name: 'Santo Antônio' },
      { d: 26, m: 7, name: 'Aniversário de Campo Grande' },
    ],
  },
  MT: {
    // Sem feriado estadual próprio (20/11 virou nacional em 2023).
    // Cuiabá: Decreto municipal 11.585/2025 — 8/4 e 8/12.
    name: 'Mato Grosso',
    capital: 'Cuiabá',
    state: [],
    capitalHolidays: [
      { d: 8, m: 3, name: 'Fundação de Cuiabá' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  PA: {
    // Estadual: 15/8 Adesão do Pará (Lei 5.999/1996). Belém: apenas 8/12
    // (12/1, aniversário, é ponto facultativo; Círio cai sempre em domingo).
    name: 'Pará',
    capital: 'Belém',
    state: [{ d: 15, m: 7, name: 'Adesão do Pará à Independência' }],
    capitalHolidays: [{ d: 8, m: 11, name: 'Nossa Senhora da Conceição' }],
  },
  PB: {
    // Estadual: 5/8 data magna (Lei 10.601/2015; o antigo 26/7 foi extinto).
    // João Pessoa: Lei 13.768/2019 — 24/6 e 8/12 (5/8 coincide com o estadual).
    name: 'Paraíba',
    capital: 'João Pessoa',
    state: [{ d: 5, m: 7, name: 'Fundação do Estado da Paraíba' }],
    capitalHolidays: [
      { d: 24, m: 5, name: 'São João' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  PE: {
    // Estadual: 6/3 fixo (Lei 16.059/2017 revogou a regra do 1º domingo).
    // Recife: Lei municipal 9.777/1967 — 24/6, 16/7 e 8/12.
    name: 'Pernambuco',
    capital: 'Recife',
    state: [{ d: 6, m: 2, name: 'Data Magna de Pernambuco' }],
    capitalHolidays: [
      { d: 24, m: 5, name: 'São João' },
      { d: 16, m: 6, name: 'Nossa Senhora do Carmo' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  PI: {
    // Estadual: 19/10 Dia do Piauí (Lei 176/1937). Teresina: 16/8 e 8/12
    // (Lei municipal 2.847/1999).
    name: 'Piauí',
    capital: 'Teresina',
    state: [{ d: 19, m: 9, name: 'Dia do Piauí' }],
    capitalHolidays: [
      { d: 16, m: 7, name: 'Aniversário de Teresina' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  PR: {
    // Sem feriado estadual: 19/12 foi revogado pela Lei 18.384/2014.
    // Curitiba: Lei municipal 3.015/1967 — 8/9 (aniversário 29/3 NÃO é feriado).
    name: 'Paraná',
    capital: 'Curitiba',
    state: [],
    capitalHolidays: [{ d: 8, m: 8, name: 'Nossa Senhora da Luz dos Pinhais' }],
  },
  RJ: {
    // Estadual: 23/4 São Jorge (Lei 5.198/2008). A terça de Carnaval também é
    // feriado estadual (Lei 5.243/2008) — está em MOVABLE_LOCAL, para continuar
    // feriado quando o usuário escolhe contar o Carnaval nacional como dia útil.
    // 20/11 virou nacional. Rio: Lei municipal 1.271/1988.
    name: 'Rio de Janeiro',
    capital: 'Rio de Janeiro',
    state: [{ d: 23, m: 3, name: 'São Jorge' }],
    capitalHolidays: [{ d: 20, m: 0, name: 'São Sebastião' }],
  },
  RN: {
    // Estadual: 3/10 (Lei 8.913/2006). Natal: 6/1 e 21/11 (calendários oficiais).
    name: 'Rio Grande do Norte',
    capital: 'Natal',
    state: [{ d: 3, m: 9, name: 'Mártires de Cunhaú e Uruaçu' }],
    capitalHolidays: [
      { d: 6, m: 0, name: 'Santos Reis' },
      { d: 21, m: 10, name: 'Nossa Senhora da Apresentação' },
    ],
  },
  RO: {
    // Estadual: 4/1 criação do estado. Dia do Evangélico (18/6) foi declarado
    // inconstitucional pelo STF (ADI 3940) — não entra. Porto Velho:
    // Decreto estadual 31.210/2026 lista 24/1, 24/5 e 2/10.
    name: 'Rondônia',
    capital: 'Porto Velho',
    state: [{ d: 4, m: 0, name: 'Criação de Rondônia' }],
    capitalHolidays: [
      { d: 24, m: 0, name: 'Instalação de Porto Velho' },
      { d: 24, m: 4, name: 'Nossa Senhora Auxiliadora' },
      { d: 2, m: 9, name: 'Criação do Município de Porto Velho' },
    ],
  },
  RR: {
    // Estadual: 5/10 criação do estado (1988). Boa Vista: calendário oficial
    // no Diário do Município — 20/1, 29/6, 9/7 e 8/12.
    name: 'Roraima',
    capital: 'Boa Vista',
    state: [{ d: 5, m: 9, name: 'Aniversário de Roraima' }],
    capitalHolidays: [
      { d: 20, m: 0, name: 'São Sebastião' },
      { d: 29, m: 5, name: 'São Pedro' },
      { d: 9, m: 6, name: 'Aniversário de Boa Vista' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  RS: {
    // Estadual: 20/9 (Lei 2.072/1953). Porto Alegre: 2/2 (Lei municipal 3.033;
    // desde 2023, N. Sra. dos Navegantes e Iemanjá). Aniversário NÃO é feriado.
    name: 'Rio Grande do Sul',
    capital: 'Porto Alegre',
    state: [{ d: 20, m: 8, name: 'Revolução Farroupilha' }],
    capitalHolidays: [{ d: 2, m: 1, name: 'Nossa Senhora dos Navegantes e Iemanjá' }],
  },
  SC: {
    // Os feriados estaduais de SC (11/8 e 25/11) são transferidos por lei para o
    // domingo seguinte quando caem em dia útil — nunca afetam a contagem.
    // Florianópolis: Lei 832/1967 (consolidada em 2017) — 23/3.
    name: 'Santa Catarina',
    capital: 'Florianópolis',
    state: [],
    capitalHolidays: [{ d: 23, m: 2, name: 'Dia do Município de Florianópolis' }],
  },
  SE: {
    // Estadual: 8/7 emancipação. Aracaju: 17/3 (mudança da capital),
    // 24/6 (Lei 3.805/2009) e 8/12.
    name: 'Sergipe',
    capital: 'Aracaju',
    state: [{ d: 8, m: 6, name: 'Emancipação Política de Sergipe' }],
    capitalHolidays: [
      { d: 17, m: 2, name: 'Aniversário de Aracaju' },
      { d: 24, m: 5, name: 'São João' },
      { d: 8, m: 11, name: 'Nossa Senhora da Conceição' },
    ],
  },
  SP: {
    // Estadual: 9/7 (Lei 9.497/1997). Capital: 25/1 (Lei municipal 7.008/1967).
    name: 'São Paulo',
    capital: 'São Paulo',
    state: [{ d: 9, m: 6, name: 'Revolução Constitucionalista' }],
    capitalHolidays: [{ d: 25, m: 0, name: 'Aniversário de São Paulo' }],
  },
  TO: {
    // Estaduais: 15/8 Senhor do Bonfim (Lei 4.509/2024, vigente desde 2025 —
    // falta em muitas tabelas), 8/9 padroeira (Lei 627/1993) e 5/10 criação
    // (Lei 98/1989). Palmas: 19/3 e 20/5 (Leis municipais 108/1991 e 577/1996).
    name: 'Tocantins',
    capital: 'Palmas',
    state: [
      { d: 15, m: 7, name: 'Senhor do Bonfim' },
      { d: 8, m: 8, name: 'Nossa Senhora da Natividade' },
      { d: 5, m: 9, name: 'Criação do Tocantins' },
    ],
    capitalHolidays: [
      { d: 19, m: 2, name: 'São José' },
      { d: 20, m: 4, name: 'Aniversário de Palmas' },
    ],
  },
};

// Feriados locais com data móvel (dependem do ano). Cada função recebe o ano
// e devolve [{ d, m, name, scope }].
export const MOVABLE_LOCAL = {
  // AC: Lei 2.126/2009 — feriados estaduais que caem de terça a quinta são
  // transferidos para a sexta-feira da mesma semana (exceto o 15/6). Quando a
  // sexta já tem feriado, o decreto anual usa o dia útil anterior (caso 2026:
  // Dia do Católico 20/1 → 22/1). Aproximação da regra; o decreto anual manda.
  AC: (year) => {
    const fixed = [
      { d: 15, m: 5, name: 'Aniversário do Acre', transfer: false },
      { d: 20, m: 0, name: 'Dia do Católico', transfer: true },
      { d: 23, m: 0, name: 'Dia do Evangélico', transfer: true },
      { d: 8, m: 2, name: 'Dia Internacional da Mulher', transfer: true },
      { d: 5, m: 8, name: 'Dia da Amazônia', transfer: true },
      { d: 17, m: 10, name: 'Tratado de Petrópolis', transfer: true },
    ];
    const key = (date) => `${date.getDate()}/${date.getMonth()}`;
    const occupied = new Set(getHolidays(year).map((h) => `${h.d}/${h.m}`));
    const result = [];

    // Primeiro, quem não é transferido reserva a própria data
    const plain = [];
    const shifted = [];
    for (const h of fixed) {
      const date = new Date(year, h.m, h.d);
      const dow = date.getDay();
      if (h.transfer && dow >= 2 && dow <= 4) {
        shifted.push({ h, date });
      } else {
        occupied.add(key(date));
        plain.push({ h, date });
      }
    }
    for (const { h, date } of shifted) {
      date.setDate(date.getDate() + (5 - date.getDay()));
      while (occupied.has(key(date))) date.setDate(date.getDate() - 1);
      occupied.add(key(date));
      plain.push({ h, date });
    }
    for (const { h, date } of plain) {
      result.push({ d: date.getDate(), m: date.getMonth(), name: h.name, scope: 'estadual' });
    }
    return result;
  },
  // AL: Dia Estadual do Evangélico, 30/11 (Lei 7.530/2013) — se cai na terça é
  // antecipado para a segunda; se cai na quinta é adiado para a sexta.
  AL: (year) => {
    const date = new Date(year, 10, 30);
    const dow = date.getDay();
    if (dow === 2) date.setDate(29);
    else if (dow === 4) date.setDate(date.getDate() + 1);
    return [{ d: date.getDate(), m: date.getMonth(), name: 'Dia Estadual do Evangélico', scope: 'estadual' }];
  },
  // ES: N. Sra. da Penha (Lei 11.010/2019) — segunda-feira 8 dias após a Páscoa.
  ES: (year) => {
    const easter = getEasterDate(year);
    const penha = new Date(easter);
    penha.setDate(easter.getDate() + 8);
    return [{ d: penha.getDate(), m: penha.getMonth(), name: 'Nossa Senhora da Penha', scope: 'estadual' }];
  },
  // AM: terça de Carnaval é feriado municipal em Manaus (Lei 448/1998).
  AM: (year) => [carnivalHoliday(year, 'municipal')],
  // RJ: terça de Carnaval é feriado estadual (Lei 5.243/2008).
  RJ: (year) => [carnivalHoliday(year, 'estadual')],
};

// Lista de UFs disponíveis para o seletor, em ordem alfabética de nome.
export const UF_LIST = Object.entries(LOCAL_HOLIDAYS)
  .map(([uf, info]) => ({ uf, name: info.name }))
  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

// Retorna os feriados extras (estaduais e, se pedido, da capital) para o ano.
export function getLocalHolidays(uf, includeCapital, year) {
  const entry = LOCAL_HOLIDAYS[uf];
  if (!entry) return [];
  const list = entry.state.map((h) => ({ ...h, scope: 'estadual' }));
  if (includeCapital && entry.capitalHolidays.length) {
    list.push(...entry.capitalHolidays.map((h) => ({ ...h, scope: 'municipal' })));
  }
  const movable = MOVABLE_LOCAL[uf];
  if (movable) {
    for (const h of movable(year)) {
      if (h.scope !== 'municipal' || includeCapital) list.push(h);
    }
  }
  return list;
}
