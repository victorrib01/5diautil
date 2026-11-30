import { calculateBusinessDay, getCarnivalTuesday, months, ordinals } from './business-days.js';
import { LOCAL_HOLIDAYS, UF_LIST, getLocalHolidays } from './local-holidays.js';

const monthSelect = document.getElementById('monthSelect');
const yearSelect = document.getElementById('yearSelect');
const prevBtn = document.getElementById('prevMonth');
const nextBtn = document.getElementById('nextMonth');
const btnToday = document.getElementById('btnToday');
const monthNameEl = document.getElementById('monthName');
const monthYearEl = document.getElementById('monthYear');
const answerLabel = document.getElementById('answerLabel');
const resultDate = document.getElementById('resultDate');
const resultWeekday = document.getElementById('resultWeekday');
const resultFullDate = document.getElementById('resultFullDate');
const countdownEl = document.getElementById('countdown');
const speakBtn = document.getElementById('speakBtn');
const speakLabel = document.getElementById('speakLabel');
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

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildCountdown(payday) {
  if (!payday) return null;
  const todayZero = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffDays = Math.round((payday - todayZero) / 86400000);

  if (diffDays === 0) return { text: 'O pagamento é hoje', speech: 'O pagamento é hoje!' };
  if (diffDays === 1) return { text: 'O pagamento é amanhã', speech: 'O pagamento é amanhã.' };
  if (diffDays > 1 && diffDays <= 60) return { text: `Faltam ${diffDays} dias`, speech: `Faltam ${diffDays} dias.` };
  if (diffDays < 0 && state.year === today.getFullYear() && state.month === today.getMonth()) {
    return { text: 'Este pagamento já caiu', speech: 'Este pagamento já caiu.' };
  }
  return null;
}

function renderCalendar(payday, holidaysInMonth) {
  calendarGrid.innerHTML = '';
  const firstWeekday = new Date(state.year, state.month, 1).getDay();
  const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
  const holidayDays = new Set(holidaysInMonth.map((h) => h.d));

  for (let i = 0; i < firstWeekday; i++) {
    calendarGrid.appendChild(document.createElement('div'));
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const cell = document.createElement('div');
    cell.className = 'cal-cell';
    cell.textContent = d;

    const weekday = new Date(state.year, state.month, d).getDay();
    if (weekday === 0 || weekday === 6) cell.classList.add('weekend');
    if (holidayDays.has(d)) cell.classList.add('holiday');
    if (payday && d === payday.getDate()) cell.classList.add('payday');
    if (state.year === today.getFullYear() && state.month === today.getMonth() && d === today.getDate()) {
      cell.classList.add('today');
    }
    calendarGrid.appendChild(cell);
  }
}

function renderHolidays(holidaysInMonth) {
  holidaysList.innerHTML = '';
  if (holidaysInMonth.length === 0) {
    const p = document.createElement('p');
    p.className = 'no-holidays';
    p.textContent = 'Este mês não tem feriado nacional.';
    holidaysList.appendChild(p);
    return;
  }
  holidaysInMonth
    .slice()
    .sort((a, b) => a.d - b.d)
    .forEach((h) => {
      const item = document.createElement('div');
      item.className = 'holiday-item';
      const name = document.createElement('span');
      name.textContent = h.scope ? `${h.name} (${h.scope})` : h.name;
      const date = document.createElement('span');
      date.className = 'holiday-date';
      date.textContent = `${String(h.d).padStart(2, '0')}/${String(h.m + 1).padStart(2, '0')}`;
      item.append(name, date);
      holidaysList.appendChild(item);
    });
}

function buildSpeech(payday, countdown) {
  const monthName = months[state.month];
  if (!payday) return `Não foi possível calcular o ${ordinals[state.target]} dia útil de ${monthName}.`;
  const weekday = payday.toLocaleDateString('pt-BR', { weekday: 'long' });
  const base = state.target === 5
    ? `O pagamento de ${monthName} de ${state.year} cai na ${weekday}, dia ${payday.getDate()}.`
    : `O ${ordinals[state.target]} dia útil de ${monthName} de ${state.year} é ${weekday}, dia ${payday.getDate()}.`;
  return countdown ? `${base} ${countdown.speech}` : base;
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

function render() {
  const extras = state.uf ? getLocalHolidays(state.uf, state.capital, state.year) : [];
  const options = { carnivalIsHoliday: !state.carnivalWorkday };
  const result = calculateBusinessDay(state.year, state.month, state.target, extras, options);
  const payday = result.date;
  const monthName = months[state.month];

  monthSelect.value = state.month;
  yearSelect.value = state.year;
  monthNameEl.textContent = monthName;
  monthYearEl.textContent = state.year;

  prevBtn.disabled = state.year === minYear && state.month === 0;
  nextBtn.disabled = state.year === maxYear && state.month === 11;

  const isCurrentMonth = state.year === today.getFullYear() && state.month === today.getMonth();
  btnToday.classList.toggle('hidden', isCurrentMonth);

  answerLabel.textContent = state.target === 5
    ? `O pagamento de ${monthName.toLowerCase()} cai no dia:`
    : `O ${state.target}º dia útil de ${monthName.toLowerCase()} é o dia:`;

  if (payday) {
    resultDate.textContent = payday.getDate();
    resultWeekday.textContent = capitalize(payday.toLocaleDateString('pt-BR', { weekday: 'long' }));
    resultFullDate.textContent = payday.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  } else {
    resultDate.textContent = '--';
    resultWeekday.textContent = 'Data inválida';
    resultFullDate.textContent = '';
  }

  const countdown = buildCountdown(payday);
  countdownEl.classList.toggle('hidden', !countdown);
  countdownEl.textContent = countdown ? countdown.text : '';

  const carnivalCounted = renderCarnivalOption(result.holidaysInMonth);

  // Lembra no resultado o que muda a conta em relação ao padrão.
  const notes = [];
  const regionEntry = LOCAL_HOLIDAYS[state.uf];
  if (regionEntry) {
    notes.push(state.capital && regionEntry.capitalHolidays.length
      ? `Incluindo feriados de ${regionEntry.name} e de ${regionEntry.capital}`
      : `Incluindo feriados estaduais de ${regionEntry.name}`);
  }
  if (carnivalCounted) notes.push('Terça de Carnaval contada como dia útil');
  localNote.textContent = notes.join('. ');
  localNote.classList.toggle('hidden', notes.length === 0);

  currentSpeech = buildSpeech(payday, countdown);

  renderCalendar(payday, result.holidaysInMonth);
  renderHolidays(result.holidaysInMonth);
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
  render();
}

prevBtn.addEventListener('click', () => changeMonth(-1));
nextBtn.addEventListener('click', () => changeMonth(1));

btnToday.addEventListener('click', () => {
  state.month = today.getMonth();
  state.year = today.getFullYear();
  render();
});

monthSelect.addEventListener('change', () => {
  state.month = parseInt(monthSelect.value, 10);
  render();
});

yearSelect.addEventListener('change', () => {
  state.year = parseInt(yearSelect.value, 10);
  render();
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
