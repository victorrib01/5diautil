import { getCarnivalTuesday, months, ordinals } from './business-days.js';
import { answerHtml, calendarHtml, countHtml, countMonth, holidaysHtml, monthName, sheetHtml, weekdayName } from './folhinha.js';
import { LOCAL_HOLIDAYS, UF_LIST, getLocalHolidays } from './local-holidays.js';

const monthSelect = document.getElementById('monthSelect');
const yearSelect = document.getElementById('yearSelect');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const btnToday = document.getElementById('btnToday');
const prevLabel = document.getElementById('prevLabel');
const nextLabel = document.getElementById('nextLabel');
const respFrase = document.getElementById('respFrase');
const countdownEl = document.getElementById('countdown');
const speakBtn = document.getElementById('speakBtn');
const speakLabel = document.getElementById('speakLabel');
const folha = document.getElementById('folha');
const bloco = document.getElementById('bloco');
const folhinhaEl = document.getElementById('folhinha');
const contagem = document.getElementById('contagem');
const btnContar = document.getElementById('btnContar');
const ferMes = document.getElementById('ferMes');
const legendaHoje = document.getElementById('legendaHoje');
const calendarGrid = document.getElementById('calendarGrid');
const holidaysList = document.getElementById('holidaysList');
const chips = Array.from(document.querySelectorAll('.chip[data-target]'));
const ufSelect = document.getElementById('ufSelect');
const capitalToggle = document.getElementById('capitalToggle');
const capitalNameEl = document.getElementById('capitalName');
const localNote = document.getElementById('localNote');
const geoSuggest = document.getElementById('geoSuggest');
const geoSuggestText = document.getElementById('geoSuggestText');
const geoAccept = document.getElementById('geoAccept');
const geoDismiss = document.getElementById('geoDismiss');
const carnivalOption = document.getElementById('carnivalOption');
const carnivalText = document.getElementById('carnivalText');
const carnivalToggle = document.getElementById('carnivalToggle');
const carnivalLocalNote = document.getElementById('carnivalLocalNote');

const today = new Date();
const currentYear = today.getFullYear();
const minYear = currentYear - 1;
const maxYear = currentYear + 5;

const STORAGE_KEYS = {
  uf: '5diautil_uf',
  capital: '5diautil_capital',
  geoDismissed: '5diautil_geo_dismissed',
  // '1' = a empresa trabalha na terça de Carnaval (conta como dia útil)
  carnivalWorkday: '5diautil_carnaval_util',
};

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // sem storage disponível: segue sem persistir
  }
}

const savedUf = readStorage(STORAGE_KEYS.uf);
const state = {
  month: today.getMonth(),
  year: currentYear,
  target: 5,
  uf: savedUf && LOCAL_HOLIDAYS[savedUf] ? savedUf : '',
  capital: readStorage(STORAGE_KEYS.capital) === '1',
  carnivalWorkday: readStorage(STORAGE_KEYS.carnivalWorkday) === '1',
};

months.forEach((m, i) => monthSelect.add(new Option(m, i)));
for (let i = minYear; i <= maxYear; i++) {
  yearSelect.add(new Option(i, i));
}
UF_LIST.forEach(({ uf, name }) => ufSelect.add(new Option(`${name} (${uf})`, uf)));

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const espera = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Configurações da conta (região e Carnaval) para um mês qualquer.
function contaDe(year, month) {
  const extras = state.uf ? getLocalHolidays(state.uf, state.capital, year) : [];
  return countMonth(year, month, state.target, extras, { carnivalIsHoliday: !state.carnivalWorkday });
}

function buildCountdown(payday) {
  if (!payday) return null;
  const todayZero = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((payday - todayZero) / 86400000);

  if (diffDays === 0) return { text: 'O pagamento é hoje.', speech: 'O pagamento é hoje!' };
  if (diffDays === 1) return { text: 'O pagamento é amanhã.', speech: 'O pagamento é amanhã.' };
  if (diffDays > 1 && diffDays <= 60) return { text: `Faltam ${diffDays} dias.`, speech: `Faltam ${diffDays} dias.` };
  if (diffDays < 0 && state.year === today.getFullYear() && state.month === today.getMonth()) {
    // Já passou: diz logo quando é o próximo, que é o que a pessoa quer saber.
    const nextMonth = (state.month + 1) % 12;
    const nextYear = state.month === 11 ? state.year + 1 : state.year;
    const next = contaDe(nextYear, nextMonth).payday;
    if (!next) return { text: 'Este pagamento já caiu.', speech: 'Este pagamento já caiu.' };
    const quando = `${weekdayName(next)}, ${next.getDate()} de ${months[nextMonth].toLowerCase()}`;
    return {
      text: `Este pagamento já caiu. O próximo é ${quando}.`,
      speech: `Este pagamento já caiu. O próximo é ${quando}.`,
    };
  }
  return null;
}

function buildSpeech(payday, countdown) {
  const monthLower = months[state.month].toLowerCase();
  if (!payday) return `Não foi possível calcular o ${ordinals[state.target]} dia útil de ${monthLower}.`;
  const weekday = weekdayName(payday);
  const base = state.target === 5
    ? `O pagamento de ${monthLower} de ${state.year} cai na ${weekday}, dia ${payday.getDate()}.`
    : `O ${ordinals[state.target]} dia útil de ${monthLower} de ${state.year} é ${weekday}, dia ${payday.getDate()}.`;
  return countdown ? `${base} ${countdown.speech}` : base;
}

// Só troca o HTML quando muda de verdade: o build já deixa a resposta escrita,
// e reescrever igual faria o leitor de tela repetir tudo ao abrir a página.
const htmlAtual = new WeakMap();
const molde = document.createElement('template');
function setHtml(el, html) {
  if (htmlAtual.get(el) === html) return;
  htmlAtual.set(el, html);
  molde.innerHTML = html;
  if (el.innerHTML !== molde.innerHTML) el.innerHTML = html;
}

// ===== A folhinha =====

let folhaVersao = 0; // cancela a contagem animada quando a pessoa troca o mês

// Troca a folha de cima. direction > 0: arranca a atual (próximo mês);
// direction < 0: a folha anterior volta para o bloco.
function trocarFolha(html, direction = 0, classes = 'folha') {
  const animate = direction !== 0 && !reduceMotion.matches && folha.childElementCount > 0;
  if (animate && direction > 0) arrancarFolha();
  folha.className = classes;
  setHtml(folha, html);
  if (animate && direction < 0) {
    folha.classList.remove('folha-desce');
    void folha.offsetWidth; // reinicia a animação
    folha.classList.add('folha-desce');
  }
}

function arrancarFolha() {
  const clone = folha.cloneNode(true);
  clone.removeAttribute('id');
  clone.classList.add('folha-voa');
  clone.style.top = `${folha.offsetTop}px`;
  bloco.appendChild(clone);
  const remove = () => clone.remove();
  clone.addEventListener('animationend', remove, { once: true });
  setTimeout(remove, 1200);
}

const WEEKDAYS_SHEET = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];

// Folha de um dia qualquer, usada na contagem folha por folha.
function folhaDoDia(conta, day) {
  const semana = WEEKDAYS_SHEET[day.wd] + (day.wd >= 1 && day.wd <= 5 ? '-FEIRA' : '');
  const tag = day.counts ? `${day.order}º DIA ÚTIL` : day.reason === 'feriado' ? 'FERIADO · NÃO CONTA' : 'NÃO CONTA';
  return `<div class="folha-mes"><span>${months[conta.month].toUpperCase()}</span><span>${conta.year}</span></div>`
    + `<div class="folha-dia">${day.d}</div><div class="folha-semana">${semana}</div><div class="folha-tag">${tag}</div>`;
}

let ultimaConta = null;

// A brincadeira: arranca as folhas do dia 1 até o pagamento, uma por uma,
// e cada folha arrancada cai no chão, na lista da contagem.
async function contarFolhaPorFolha() {
  const conta = ultimaConta;
  if (!conta || !conta.days.length) return;
  const minha = ++folhaVersao;
  btnContar.disabled = true;
  const rect = folhinhaEl.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    folhinhaEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    await espera(reduceMotion.matches ? 0 : 450);
  }
  const itens = Array.from(new DOMParser().parseFromString(`<ol>${countHtml(conta)}</ol>`, 'text/html').querySelectorAll('li'));
  const passo = Math.max(280, Math.min(650, Math.round(5200 / conta.days.length)));
  contagem.innerHTML = '';
  htmlAtual.delete(contagem);
  for (let i = 0; i < conta.days.length; i++) {
    if (minha !== folhaVersao) return;
    const day = conta.days[i];
    const ultimo = i === conta.days.length - 1;
    trocarFolha(ultimo ? sheetHtml(conta) : folhaDoDia(conta, day), i === 0 ? 0 : 1,
      ultimo ? 'folha' : `folha de-dia${day.counts ? '' : ' nao'}`);
    const item = document.importNode(itens[i], true);
    if (!reduceMotion.matches) item.classList.add('entra');
    contagem.appendChild(item);
    await espera(ultimo ? 0 : passo);
  }
  if (minha !== folhaVersao) return;
  htmlAtual.set(contagem, countHtml(conta));
  btnContar.disabled = false;
}

let currentSpeech = '';

function syncRegionUI() {
  ufSelect.value = state.uf;
  const entry = LOCAL_HOLIDAYS[state.uf];
  const hasCapital = Boolean(entry?.capitalHolidays.length);
  if (!hasCapital) state.capital = false;
  capitalToggle.classList.toggle('hidden', !hasCapital);
  if (entry) capitalNameEl.textContent = entry.capital;
  capitalToggle.setAttribute('aria-pressed', String(hasCapital && state.capital));
}

const pad2 = (n) => String(n).padStart(2, '0');

// Opção da terça de Carnaval: só aparece nos meses que têm o Carnaval.
// Devolve true quando a terça está de fato sendo contada como dia útil.
function renderCarnivalOption(holidaysInMonth) {
  const carnival = getCarnivalTuesday(state.year);
  const inMonth = carnival.getMonth() === state.month;
  carnivalOption.classList.toggle('hidden', !inMonth);
  if (!inMonth) return false;

  const when = `${pad2(carnival.getDate())}/${pad2(carnival.getMonth() + 1)}`;
  carnivalText.textContent = state.carnivalWorkday
    ? `A terça de Carnaval (${when}) é ponto facultativo. Você escolheu contar esse dia como dia útil.`
    : `A terça de Carnaval (${when}) é ponto facultativo: cada empresa decide se abre. Por padrão, o cálculo trata esse dia como feriado.`;
  carnivalToggle.setAttribute('aria-pressed', String(state.carnivalWorkday));

  // Onde a terça é feriado por lei local, ela continua fora da conta.
  const localCarnival = state.carnivalWorkday
    && holidaysInMonth.find((h) => h.scope && h.d === carnival.getDate() && h.m === carnival.getMonth());
  carnivalLocalNote.textContent = localCarnival
    ? `Mas a terça de Carnaval é feriado ${localCarnival.scope} na região escolhida, então continua fora da conta.`
    : '';
  carnivalLocalNote.classList.toggle('hidden', !localCarnival);
  return state.carnivalWorkday && !localCarnival;
}

function render(direction = 0) {
  const conta = contaDe(state.year, state.month);
  ultimaConta = conta;
  const { payday } = conta;
  const isCurrentMonth = state.year === today.getFullYear() && state.month === today.getMonth();

  // Trocar o mês interrompe a contagem folha por folha, se estiver rodando.
  folhaVersao++;
  btnContar.disabled = false;

  monthSelect.value = state.month;
  yearSelect.value = state.year;
  prevLabel.textContent = monthName(state.month - 1);
  nextLabel.textContent = monthName(state.month + 1);
  prevBtn.disabled = state.year === minYear && state.month === 0;
  nextBtn.disabled = state.year === maxYear && state.month === 11;
  btnToday.classList.toggle('hidden', isCurrentMonth);
  legendaHoje.classList.toggle('hidden', !isCurrentMonth);

  trocarFolha(sheetHtml(conta), direction);
  setHtml(respFrase, answerHtml(conta));

  const countdown = buildCountdown(payday);
  countdownEl.classList.toggle('hidden', !countdown);
  countdownEl.textContent = countdown ? countdown.text : '';

  const carnivalCounted = renderCarnivalOption(conta.holidays);

  // Lembra no resultado o que muda a conta em relação ao padrão.
  const notes = [];
  const regionEntry = LOCAL_HOLIDAYS[state.uf];
  if (regionEntry) {
    notes.push(state.capital && regionEntry.capitalHolidays.length
      ? `Incluindo os feriados de ${regionEntry.name} e de ${regionEntry.capital}.`
      : `Incluindo os feriados estaduais de ${regionEntry.name}.`);
  }
  if (carnivalCounted) notes.push('Terça de Carnaval contada como dia útil.');
  localNote.textContent = notes.join(' ');
  localNote.classList.toggle('hidden', notes.length === 0);

  currentSpeech = buildSpeech(payday, countdown);

  setHtml(contagem, countHtml(conta));
  setHtml(calendarGrid, calendarHtml(conta, isCurrentMonth ? today.getDate() : null));
  setHtml(holidaysList, holidaysHtml(conta));
  ferMes.textContent = months[state.month].toLowerCase();
}

function changeMonth(delta) {
  let month = state.month + delta;
  let year = state.year;
  if (month < 0) {
    month = 11;
    year--;
  } else if (month > 11) {
    month = 0;
    year++;
  }
  if (year < minYear || year > maxYear) return;
  state.month = month;
  state.year = year;
  render(delta);
}

prevBtn.addEventListener('click', () => changeMonth(-1));
nextBtn.addEventListener('click', () => changeMonth(1));

btnToday.addEventListener('click', () => {
  const direction = Math.sign((today.getFullYear() - state.year) * 12 + today.getMonth() - state.month);
  state.month = today.getMonth();
  state.year = today.getFullYear();
  render(direction);
});

btnContar.addEventListener('click', contarFolhaPorFolha);

monthSelect.addEventListener('change', () => {
  const month = parseInt(monthSelect.value, 10);
  const direction = Math.sign(month - state.month);
  state.month = month;
  render(direction);
});

yearSelect.addEventListener('change', () => {
  const year = parseInt(yearSelect.value, 10);
  const direction = Math.sign(year - state.year);
  state.year = year;
  render(direction);
});

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.target = parseInt(chip.dataset.target, 10);
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    render();
  });
});

// ===== Feriados da região =====

function hideGeoSuggest() {
  geoSuggest.classList.add('hidden');
}

ufSelect.addEventListener('change', () => {
  state.uf = LOCAL_HOLIDAYS[ufSelect.value] ? ufSelect.value : '';
  state.capital = false;
  writeStorage(STORAGE_KEYS.uf, state.uf);
  writeStorage(STORAGE_KEYS.capital, '0');
  hideGeoSuggest();
  syncRegionUI();
  render();
});

carnivalToggle.addEventListener('click', () => {
  state.carnivalWorkday = !state.carnivalWorkday;
  writeStorage(STORAGE_KEYS.carnivalWorkday, state.carnivalWorkday ? '1' : '0');
  render();
});

capitalToggle.addEventListener('click', () => {
  state.capital = !state.capital;
  writeStorage(STORAGE_KEYS.capital, state.capital ? '1' : '0');
  syncRegionUI();
  render();
});

function normalizeCity(text) {
  return (text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

// Sugere a região detectada pelo IP (via /api/geo), sem prompt de permissão.
// Só aparece se nada foi configurado nem dispensado antes.
function initGeoSuggest() {
  if (state.uf || readStorage(STORAGE_KEYS.geoDismissed) === '1') return;
  fetch('/api/geo')
    .then((r) => (r.ok ? r.json() : null))
    .then((geo) => {
      if (geo?.country !== 'BR' || state.uf) return;
      const uf = String(geo.region || '').toUpperCase();
      const entry = LOCAL_HOLIDAYS[uf];
      if (!entry) return;
      const isCapital = Boolean(entry.capitalHolidays.length) && normalizeCity(geo.city) === normalizeCity(entry.capital);
      geoSuggestText.textContent = isCapital
        ? `Parece que você está em ${entry.capital} (${uf}). Quer incluir os feriados do estado e da cidade no cálculo do pagamento?`
        : `Parece que você está no estado: ${entry.name}. Quer incluir os feriados estaduais no cálculo do pagamento?`;
      geoAccept.addEventListener('click', () => {
        state.uf = uf;
        state.capital = isCapital;
        writeStorage(STORAGE_KEYS.uf, uf);
        writeStorage(STORAGE_KEYS.capital, isCapital ? '1' : '0');
        hideGeoSuggest();
        syncRegionUI();
        render();
      });
      geoDismiss.addEventListener('click', () => {
        writeStorage(STORAGE_KEYS.geoDismissed, '1');
        hideGeoSuggest();
      });
      geoSuggest.classList.remove('hidden');
    })
    .catch(() => {
      // sem /api/geo (dev/offline): segue sem sugestão
    });
}

if ('speechSynthesis' in window) {
  speakBtn.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentSpeech);
    utterance.lang = 'pt-BR';
    utterance.rate = 0.9;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (voice) utterance.voice = voice;
    speakLabel.textContent = 'Falando...';
    const restore = () => {
      speakLabel.textContent = 'Ouvir a resposta';
    };
    utterance.onend = restore;
    utterance.onerror = restore;
    window.speechSynthesis.speak(utterance);
  });
} else {
  speakBtn.classList.add('hidden');
}

// A tabela anual vem pronta do build com o mês do build em destaque. Aqui o
// destaque passa para o mês de quem está vendo, caso o último build seja de
// outro mês; se esse mês estiver na tabela do ano seguinte, ela já abre.
function highlightCurrentMonthRow() {
  const key = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}`;
  const rows = document.querySelectorAll('.dates-table tr[data-mes]');
  rows.forEach((row) => row.classList.toggle('is-current', row.dataset.mes === key));
  const current = document.querySelector(`.dates-table tr[data-mes="${key}"]`);
  const details = current?.closest('details');
  if (details) details.open = true;
}

syncRegionUI();
render();
highlightCurrentMonthRow();
initGeoSuggest();
