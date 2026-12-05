const COUNTRIES = [
  { name: "Polska", iso: "PL", cur: "PLN", dietCur: "PLN", defaultDiet: 45, limit: 365, continent: "Europa" },
  { name: "Afganistan", iso: "AF", cur: "USD", dietCur: "EUR", defaultDiet: 47, limit: 183, continent: "Azja" },
  { name: "Albania", iso: "AL", cur: "ALL", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Europa" },
  { name: "Algieria", iso: "DZ", cur: "DZD", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Afryka" },
  { name: "Andora", iso: "AD", cur: "EUR", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Europa" },
  { name: "Angola", iso: "AO", cur: "AOA", dietCur: "USD", defaultDiet: 61, limit: 183, continent: "Afryka" },
  { name: "Arabia Saudyjska", iso: "SA", cur: "SAR", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Azja" },
  { name: "Argentyna", iso: "AR", cur: "ARS", dietCur: "USD", defaultDiet: 50, limit: 183, continent: "Ameryka Południowa" },
  { name: "Armenia", iso: "AM", cur: "AMD", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Azja" },
  { name: "Australia", iso: "AU", cur: "AUD", dietCur: "AUD", defaultDiet: 95, limit: 183, continent: "Australia i Oceania" },
  { name: "Austria", iso: "AT", cur: "EUR", dietCur: "EUR", defaultDiet: 57, limit: 183, continent: "Europa" },
  { name: "Azerbejdżan", iso: "AZ", cur: "AZN", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Azja" },
  { name: "Bangladesz", iso: "BD", cur: "BDT", dietCur: "USD", defaultDiet: 50, limit: 183, continent: "Azja" },
  { name: "Belgia", iso: "BE", cur: "EUR", dietCur: "EUR", defaultDiet: 55, limit: 183, continent: "Europa" },
  { name: "Białoruś", iso: "BY", cur: "BYN", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Europa" },
  { name: "Bośnia i Hercegowina", iso: "BA", cur: "BAM", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Europa" },
  { name: "Brazylia", iso: "BR", cur: "BRL", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Ameryka Południowa" },
  { name: "Bułgaria", iso: "BG", cur: "BGN", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Europa" },
  { name: "Chile", iso: "CL", cur: "CLP", dietCur: "USD", defaultDiet: 60, limit: 183, continent: "Ameryka Południowa" },
  { name: "Chiny", iso: "CN", cur: "CNY", dietCur: "EUR", defaultDiet: 55, limit: 183, continent: "Azja" },
  { name: "Chorwacja", iso: "HR", cur: "EUR", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Europa" },
  { name: "Cypr", iso: "CY", cur: "EUR", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Europa" },
  { name: "Czarnogóra", iso: "ME", cur: "EUR", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Europa" },
  { name: "Czechy", iso: "CZ", cur: "CZK", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Europa" },
  { name: "Dania", iso: "DK", cur: "DKK", dietCur: "DKK", defaultDiet: 446, limit: 183, continent: "Europa" },
  { name: "Egipt", iso: "EG", cur: "EGP", dietCur: "USD", defaultDiet: 55, limit: 183, continent: "Afryka" },
  { name: "Ekwador", iso: "EC", cur: "USD", dietCur: "USD", defaultDiet: 44, limit: 183, continent: "Ameryka Południowa" },
  { name: "Estonia", iso: "EE", cur: "EUR", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Europa" },
  { name: "Etiopia", iso: "ET", cur: "ETB", dietCur: "USD", defaultDiet: 55, limit: 183, continent: "Afryka" },
  { name: "Finlandia", iso: "FI", cur: "EUR", dietCur: "EUR", defaultDiet: 53, limit: 183, continent: "Europa" },
  { name: "Francja", iso: "FR", cur: "EUR", dietCur: "EUR", defaultDiet: 55, limit: 183, continent: "Europa" },
  { name: "Grecja", iso: "GR", cur: "EUR", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Europa" },
  { name: "Gruzja", iso: "GE", cur: "GEL", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Azja" },
  { name: "Hiszpania", iso: "ES", cur: "EUR", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Europa" },
  { name: "Holandia", iso: "NL", cur: "EUR", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Europa" },
  { name: "Indie", iso: "IN", cur: "INR", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Azja" },
  { name: "Indonezja", iso: "ID", cur: "IDR", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Irak", iso: "IQ", cur: "IQD", dietCur: "USD", defaultDiet: 60, limit: 183, continent: "Azja" },
  { name: "Iran", iso: "IR", cur: "IRR", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Irlandia", iso: "IE", cur: "EUR", dietCur: "EUR", defaultDiet: 52, limit: 183, continent: "Europa" },
  { name: "Islandia", iso: "IS", cur: "ISK", dietCur: "EUR", defaultDiet: 56, limit: 183, continent: "Europa" },
  { name: "Izrael", iso: "IL", cur: "ILS", dietCur: "EUR", defaultDiet: 50, limit: 183, continent: "Azja" },
  { name: "Japonia", iso: "JP", cur: "JPY", dietCur: "JPY", defaultDiet: 7532, limit: 183, continent: "Azja" },
  { name: "Jordania", iso: "JO", cur: "JOD", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Azja" },
  { name: "Kanada", iso: "CA", cur: "CAD", dietCur: "CAD", defaultDiet: 71, limit: 183, continent: "Ameryka Północna" },
  { name: "Katar", iso: "QA", cur: "QAR", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Kazachstan", iso: "KZ", cur: "KZT", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Kenia", iso: "KE", cur: "KES", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Afryka" },
  { name: "Kirgistan", iso: "KG", cur: "KGS", dietCur: "USD", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Kolumbia", iso: "CO", cur: "COP", dietCur: "USD", defaultDiet: 49, limit: 183, continent: "Ameryka Południowa" },
  { name: "Korea Południowa", iso: "KR", cur: "KRW", dietCur: "EUR", defaultDiet: 48, limit: 183, continent: "Azja" },
  { name: "Korea Północna", iso: "KP", cur: "KPW", dietCur: "EUR", defaultDiet: 48, limit: 183, continent: "Azja" },
  { name: "Kosowo", iso: "XK", cur: "EUR", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Europa" },
  { name: "Kostaryka", iso: "CR", cur: "CRC", dietCur: "USD", defaultDiet: 50, limit: 183, continent: "Ameryka Północna" },
  { name: "Kuba", iso: "CU", cur: "CUP", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Ameryka Północna" },
  { name: "Kuwejt", iso: "KW", cur: "KWD", dietCur: "EUR", defaultDiet: 39, limit: 183, continent: "Azja" },
  { name: "Laos", iso: "LA", cur: "LAK", dietCur: "USD", defaultDiet: 54, limit: 183, continent: "Azja" },
  { name: "Liban", iso: "LB", cur: "LBP", dietCur: "USD", defaultDiet: 57, limit: 183, continent: "Azja" },
  { name: "Libia", iso: "LY", cur: "LYD", dietCur: "EUR", defaultDiet: 52, limit: 183, continent: "Afryka" },
  { name: "Liechtenstein", iso: "LI", cur: "CHF", dietCur: "CHF", defaultDiet: 88, limit: 183, continent: "Europa" },
  { name: "Litwa", iso: "LT", cur: "EUR", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Europa" },
  { name: "Luksemburg", iso: "LU", cur: "EUR", dietCur: "EUR", defaultDiet: 55, limit: 183, continent: "Europa" },
  { name: "Łotwa", iso: "LV", cur: "EUR", dietCur: "EUR", defaultDiet: 57, limit: 183, continent: "Europa" },
  { name: "Macedonia Północna", iso: "MK", cur: "MKD", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Europa" },
  { name: "Malezja", iso: "MY", cur: "MYR", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Malta", iso: "MT", cur: "EUR", dietCur: "EUR", defaultDiet: 43, limit: 183, continent: "Europa" },
  { name: "Maroko", iso: "MA", cur: "MAD", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Afryka" },
  { name: "Meksyk", iso: "MX", cur: "MXN", dietCur: "USD", defaultDiet: 58, limit: 183, continent: "Ameryka Północna" },
  { name: "Mołdawia", iso: "MD", cur: "MDL", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Europa" },
  { name: "Monako", iso: "MC", cur: "EUR", dietCur: "EUR", defaultDiet: 55, limit: 183, continent: "Europa" },
  { name: "Mongolia", iso: "MN", cur: "MNT", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Azja" },
  { name: "Niemcy", iso: "DE", cur: "EUR", dietCur: "EUR", defaultDiet: 49, limit: 183, continent: "Europa" },
  { name: "Nigeria", iso: "NG", cur: "NGN", dietCur: "EUR", defaultDiet: 46, limit: 183, continent: "Afryka" },
  { name: "Norwegia", iso: "NO", cur: "NOK", dietCur: "NOK", defaultDiet: 496, limit: 183, continent: "Europa" },
  { name: "Nowa Zelandia", iso: "NZ", cur: "NZD", dietCur: "USD", defaultDiet: 58, limit: 183, continent: "Australia i Oceania" },
  { name: "Oman", iso: "OM", cur: "OMR", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Azja" },
  { name: "Pakistan", iso: "PK", cur: "PKR", dietCur: "EUR", defaultDiet: 38, limit: 183, continent: "Azja" },
  { name: "Panama", iso: "PA", cur: "PAB", dietCur: "USD", defaultDiet: 52, limit: 183, continent: "Ameryka Północna" },
  { name: "Peru", iso: "PE", cur: "PEN", dietCur: "USD", defaultDiet: 50, limit: 183, continent: "Ameryka Południowa" },
  { name: "Portugalia", iso: "PT", cur: "EUR", dietCur: "EUR", defaultDiet: 49, limit: 183, continent: "Europa" },
  { name: "Republika Południowej Afryki", iso: "ZA", cur: "ZAR", dietCur: "USD", defaultDiet: 52, limit: 183, continent: "Afryka" },
  { name: "Rosja", iso: "RU", cur: "RUB", dietCur: "EUR", defaultDiet: 48, limit: 183, continent: "Europa" },
  { name: "Rumunia", iso: "RO", cur: "RON", dietCur: "EUR", defaultDiet: 42, limit: 183, continent: "Europa" },
  { name: "San Marino", iso: "SM", cur: "EUR", dietCur: "EUR", defaultDiet: 53, limit: 183, continent: "Europa" },
  { name: "Senegal", iso: "SN", cur: "XOF", dietCur: "EUR", defaultDiet: 44, limit: 183, continent: "Afryka" },
  { name: "Serbia", iso: "RS", cur: "RSD", dietCur: "EUR", defaultDiet: 40, limit: 183, continent: "Europa" },
  { name: "Singapur", iso: "SG", cur: "SGD", dietCur: "USD", defaultDiet: 56, limit: 183, continent: "Azja" },
  { name: "Słowacja", iso: "SK", cur: "EUR", dietCur: "EUR", defaultDiet: 47, limit: 183, continent: "Europa" },
  { name: "Słowenia", iso: "SI", cur: "EUR", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Europa" },
  { name: "Stany Zjednoczone", iso: "US", cur: "USD", dietCur: "USD", defaultDiet: 59, limit: 183, continent: "Ameryka Północna" },
  { name: "Szwajcaria", iso: "CH", cur: "CHF", dietCur: "CHF", defaultDiet: 88, limit: 183, continent: "Europa" },
  { name: "Szwecja", iso: "SE", cur: "SEK", dietCur: "SEK", defaultDiet: 510, limit: 183, continent: "Europa" },
  { name: "Tajlandia", iso: "TH", cur: "THB", dietCur: "USD", defaultDiet: 42, limit: 183, continent: "Azja" },
  { name: "Tajwan", iso: "TW", cur: "TWD", dietCur: "EUR", defaultDiet: 46, limit: 183, continent: "Azja" },
  { name: "Tanzania", iso: "TZ", cur: "TZS", dietCur: "USD", defaultDiet: 53, limit: 183, continent: "Afryka" },
  { name: "Tunezja", iso: "TN", cur: "TND", dietCur: "EUR", defaultDiet: 37, limit: 183, continent: "Afryka" },
  { name: "Turcja", iso: "TR", cur: "TRY", dietCur: "USD", defaultDiet: 53, limit: 183, continent: "Azja" },
  { name: "Ukraina", iso: "UA", cur: "UAH", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Europa" },
  { name: "Urugwaj", iso: "UY", cur: "UYU", dietCur: "USD", defaultDiet: 50, limit: 183, continent: "Ameryka Południowa" },
  { name: "Uzbekistan", iso: "UZ", cur: "UZS", dietCur: "EUR", defaultDiet: 41, limit: 183, continent: "Azja" },
  { name: "Watykan", iso: "VA", cur: "EUR", dietCur: "EUR", defaultDiet: 53, limit: 183, continent: "Europa" },
  { name: "Wenezuela", iso: "VE", cur: "VES", dietCur: "USD", defaultDiet: 60, limit: 183, continent: "Ameryka Południowa" },
  { name: "Węgry", iso: "HU", cur: "HUF", dietCur: "EUR", defaultDiet: 44, limit: 183, continent: "Europa" },
  { name: "Wielka Brytania", iso: "GB", cur: "GBP", dietCur: "GBP", defaultDiet: 45, limit: 183, continent: "Europa" },
  { name: "Wietnam", iso: "VN", cur: "VND", dietCur: "USD", defaultDiet: 53, limit: 183, continent: "Azja" },
  { name: "Włochy", iso: "IT", cur: "EUR", dietCur: "EUR", defaultDiet: 53, limit: 183, continent: "Europa" },
  { name: "Wybrzeże Kości Słoniowej", iso: "CI", cur: "XOF", dietCur: "EUR", defaultDiet: 33, limit: 183, continent: "Afryka" },
  { name: "Zjednoczone Emiraty Arabskie", iso: "AE", cur: "AED", dietCur: "EUR", defaultDiet: 45, limit: 183, continent: "Azja" }
];

const MONTHS_PL = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
const MONTHS_SHORT = ["Sty", "Lut", "Mar", "Kwi", "Maj", "Cze", "Lip", "Sie", "Wrz", "Paź", "Lis", "Gru"];

const DEFAULT_DB = {
  userProfile: { name: "Jan Kowalski", email: "jan.kowalski@firma.pl" },
  ui: { mode: "dark", accent: "#6366f1", accentSoft: "rgba(99, 102, 241, 0.18)", badgeStyle: "soft-color", lang: "PL" },
  theme: { mode: "dark", accent: "#6366f1", accentSoft: "rgba(99, 102, 241, 0.18)", badgeStyle: "soft-color", lang: "PL" },
  settings: { jsonName: "baza_organizer_YYYY-MM-DD", csvName: "wydatki_YYYY-MM-DD", pdfName: "SEG_YYYY-MM" },
  lastSaldoCheck: new Date().toISOString().slice(0, 10),
  lastGeneratedMonth: "",
  piggy: [],
  balanceHistory: [],
  expenses: [],
  fixedCosts: [],
  delRegistry: [],
  history: [],
  diets: {}
};

const DB_STORAGE_KEY = Object.keys(localStorage).find(k => k.startsWith('organizer_db') && localStorage.getItem(k)?.length > 200) || 'organizer_db_v3';
let db = JSON.parse(localStorage.getItem(DB_STORAGE_KEY)) || JSON.parse(JSON.stringify(DEFAULT_DB));
if (!db.ui) db.ui = { ...(db.theme || DEFAULT_DB.ui) };
if (!db.theme) db.theme = { ...db.ui };
if (!db.userProfile) db.userProfile = { ...DEFAULT_DB.userProfile };
if (!db.balanceHistory) db.balanceHistory = [];
if (!db.diets) db.diets = {};
if (db.piggy) db.piggy.forEach(p => { if (!p.category) p.category = 'firmowe'; });

function saveDB() {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}
function fmt(num) {
  return (Number(num) || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseNum(str) {
  if (typeof str === 'number') return str;
  if (!str) return 0;
  let s = String(str).replace(/\s|\u00A0/g, '').replace(',', '.');
  let val = parseFloat(s);
  return isNaN(val) ? 0 : val;
}

function formatInputThousands(el) {
  let raw = el.value.replace(/[^0-9,]/g, '');
  let parts = raw.split(',');
  let intPart = parts[0].replace(/^0+(?=\d)/, '');
  intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  el.value = parts.length > 1 ? `${intPart},${parts[1].slice(0, 2)}` : intPart;
}

function clearZeroOnFocus(el) {
  if (el.value === '0,00' || el.value === '0') el.value = '';
}

function formatBlurAmount(el) {
  el.value = fmt(parseNum(el.value));
}

function formatIbanStr(val) {
  const clean = String(val || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 28);
  if (!clean) return '';
  if (/^[A-Z]{2}/.test(clean)) {
    const prefix = clean.slice(0, 4);
    const rest = clean.slice(4).match(/.{1,4}/g) || [];
    return [prefix, ...rest].join(' ');
  }
  return (clean.match(/.{1,4}/g) || []).join(' ');
}

function formatIbanInput(el) {
  el.value = formatIbanStr(el.value);
}

function formatFileName(template, periodStr = "") {
  const now = new Date();
  const yyyy = now.getFullYear().toString();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  let out = template || "plik";
  if (periodStr && periodStr.includes('-')) {
    const [py, pm] = periodStr.split('-');
    out = out.replace(/YYYY/g, py).replace(/MM/g, pm).replace(/DD/g, dd);
  } else {
    out = out.replace(/YYYY/g, yyyy).replace(/MM/g, mm).replace(/DD/g, dd);
  }
  return out;
}

function getPrevMonthStr(dateObj) {
  let y = dateObj.getFullYear();
  let m = dateObj.getMonth();
  if (m === 0) { y -= 1; m = 12; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

function populateCountrySelects() {
  document.querySelectorAll('.country-select').forEach(sel => {
    const currentVal = sel.value;
    sel.innerHTML = COUNTRIES.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
    if (currentVal) sel.value = currentVal;
  });
}

function loadSettingsToInputs() {
  if (document.getElementById('set-json-name')) {
    document.getElementById('set-json-name').value = db.settings.jsonName;
    document.getElementById('set-csv-name').value = db.settings.csvName;
    document.getElementById('set-pdf-name').value = db.settings.pdfName;
  }
}

function saveFileSettings(e) {
  e.preventDefault();
  db.settings.jsonName = document.getElementById('set-json-name').value.trim() || "baza_organizer_YYYY-MM-DD";
  db.settings.csvName = document.getElementById('set-csv-name').value.trim() || "wydatki_YYYY-MM-DD";
  db.settings.pdfName = document.getElementById('set-pdf-name').value.trim() || "SEG_YYYY-MM";
  saveDB(); createToast("Sukces!", "Zapisano szablony nazw plików.", "success");
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `${formatFileName(db.settings.jsonName)}.json`; a.click();
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = ev => { db = JSON.parse(ev.target.result); saveDB(); location.reload(); };
  r.readAsText(file);
}

function renderAll() {
  populateCountrySelects();
  if (typeof renderVendorsDatalist === 'function') renderVendorsDatalist();
  if (typeof renderTables === 'function') renderTables();
  if (typeof renderPDFReport === 'function') renderPDFReport();
  if (typeof renderDelegations === 'function') renderDelegations();
  if (typeof renderDashboardKPIs === 'function') renderDashboardKPIs();
  if (typeof renderStatistics === 'function') renderStatistics();
  if (typeof renderDelegationStatsView === 'function') renderDelegationStatsView();
  if (typeof renderFixedCosts === 'function') renderFixedCosts();
  if (typeof renderDietsTable === 'function') renderDietsTable();
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof applySavedUI === 'function') applySavedUI();
  loadSettingsToInputs();
  if (typeof checkAutoMonthGeneration === 'function') checkAutoMonthGeneration();
  renderAll();
  if (typeof showFloatingAlerts === 'function') showFloatingAlerts();
});
