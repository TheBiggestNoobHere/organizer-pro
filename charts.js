let hasAnimatedDashboardSparks = false;
let hasAnimatedDonuts = false;
let donutCardSortState = {
  countries: 'default',
  year: 'default',
  continents: 'default',
  dietPln: 'default',
  dietShare: 'default',
  delDays: 'default'
};

function toggleDonutCardSort(cardKey) {
  const cur = donutCardSortState[cardKey] || 'default';
  if (cur === 'default') donutCardSortState[cardKey] = 'name_asc';
  else if (cur === 'name_asc') donutCardSortState[cardKey] = 'val_desc';
  else donutCardSortState[cardKey] = 'default';
  renderDelegationStatsView();
}

function sortDonutItems(items, mode) {
  const arr = [...items];
  if (mode === 'name_asc') {
    arr.sort((a, b) => String(a.label || '').localeCompare(String(b.label || ''), 'pl', { numeric: true, sensitivity: 'base' }));
  } else if (mode === 'val_desc') {
    arr.sort((a, b) => (Number(b.val) || 0) - (Number(a.val) || 0));
  }
  return arr;
}

const COUNTRY_CONTINENTS = {
  "Polska": "Europa", "Niemcy": "Europa", "Holandia": "Europa", "Belgia": "Europa",
  "Francja": "Europa", "Austria": "Europa", "Włochy": "Europa", "Hiszpania": "Europa",
  "Czechy": "Europa", "Słowacja": "Europa", "Dania": "Europa", "Szwecja": "Europa",
  "Norwegia": "Europa", "Szwajcaria": "Europa", "Wielka Brytania": "Europa",
  "Turcja": "Azja", "USA": "Ameryka Płn."
};

function applySavedUI() {
  if (!db.ui) return;
  const savedAccent = (db.ui.accent || '#6366f1').toLowerCase();
  document.documentElement.style.setProperty('--accent', savedAccent);
  document.documentElement.style.setProperty('--accent-soft', db.ui.accentSoft || 'rgba(99, 102, 241, 0.18)');
  document.querySelectorAll('.color-tile').forEach(c => {
    const tileHex = (c.getAttribute('data-accent') || '').toLowerCase();
    c.classList.toggle('active', tileHex === savedAccent);
  });
  const savedLang = db.ui.lang || 'PL';
  document.querySelectorAll('.lang-tile').forEach(b => {
    b.classList.toggle('active', b.innerText.trim() === savedLang);
  });
  setBadgeStyle(db.ui.badgeStyle || 'soft-color', null, false);
  setThemeMode(db.ui.mode || 'dark', false);
  updateProfileUI();
}

function setBadgeStyle(style, el, shouldSave = true) {
  document.body.classList.remove('badge-soft-mono', 'badge-soft-color', 'badge-glass-mono', 'badge-glass-color');
  const valid = ['badge-soft-mono', 'badge-soft-color', 'badge-glass-mono', 'badge-glass-color'].includes(`badge-${style}`)
    ? style : 'soft-color';
  document.body.classList.add(`badge-${valid}`);
  document.querySelectorAll('.badge-style-tile').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  else document.getElementById(`badge-style-${valid}`)?.classList.add('active');
  if (shouldSave) { db.ui.badgeStyle = valid; saveDB(); }
}

function updateProfileUI() {
  const p = db.userProfile || { name: 'Jan Kowalski', email: 'jan.kowalski@firma.pl' };
  const initials = p.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'JK';
  if (document.getElementById('user-avatar-initials')) document.getElementById('user-avatar-initials').innerText = initials;
  if (document.getElementById('dd-user-name')) document.getElementById('dd-user-name').innerText = p.name;
  if (document.getElementById('dd-user-email')) document.getElementById('dd-user-email').innerText = p.email;
  if (document.getElementById('prof-name')) document.getElementById('prof-name').value = p.name;
  if (document.getElementById('prof-email')) document.getElementById('prof-email').value = p.email;
  const delNameEl = document.getElementById('del-nazwisko');
  if (delNameEl && !document.getElementById('del-edit-id')?.value) delNameEl.value = p.name;
}

function saveUserProfile(e) {
  e.preventDefault();
  db.userProfile.name = document.getElementById('prof-name').value.trim() || 'Jan Kowalski';
  db.userProfile.email = document.getElementById('prof-email').value.trim() || 'jan.kowalski@firma.pl';
  saveDB(); updateProfileUI();
  createToast("Sukces!", "Zapisano ustawienia profilu.", "success");
}
function toggleStatsMenu() {
  const sub = document.getElementById('stats-submenu');
  const chev = document.getElementById('stats-menu-chev');
  if (!sub) return;
  const open = sub.style.display === 'flex';
  sub.style.display = open ? 'none' : 'flex';
  if (chev) chev.style.transform = open ? 'rotate(-90deg)' : 'rotate(0deg)';
}

function switchView(name, el) {
  closeAllMenus();
  document.querySelectorAll('.nav-item, .nav-subitem').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  if (name === 'wydatki') document.getElementById('nav-wydatki')?.classList.add('active');
  if (name === 'delegacje') document.getElementById('nav-delegacje')?.classList.add('active');
  if (name.startsWith('statystyki-')) {
    const sub = document.getElementById('stats-submenu');
    const chev = document.getElementById('stats-menu-chev');
    if (sub) sub.style.display = 'flex';
    if (chev) chev.style.transform = 'rotate(0deg)';
  }
  document.querySelectorAll('.view-sec').forEach(s => s.style.display = 'none');
  const sec = document.getElementById('view-' + name);
  if (sec) sec.style.display = 'flex';
  if (name === 'dashboard') renderDashboardKPIs();
  if (name === 'statystyki-finanse') renderStatistics();
  if (name === 'statystyki-delegacje') renderDelegationStatsView();
  if (name === 'wydatki') renderTables();
  if (name === 'zestawienie') renderPDFReport();
  if (name === 'delegacje') renderDelegations();
}

function toggleUserDropdown(e) {
  e.stopPropagation();
  const dd = document.getElementById('user-dropdown');
  const wasOpen = dd.classList.contains('open');
  closeAllMenus();
  if (!wasOpen) dd.classList.add('open');
}

function openAppearanceDrawer(e) {
  e.stopPropagation();
  closeAllMenus();
  document.getElementById('drawer-backdrop').classList.add('open');
  document.getElementById('appearance-drawer').classList.add('open');
}

function closeAllMenus() {
  document.getElementById('user-dropdown')?.classList.remove('open');
  document.getElementById('drawer-backdrop')?.classList.remove('open');
  document.getElementById('appearance-drawer')?.classList.remove('open');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('#user-dropdown') && !e.target.closest('#appearance-drawer')) closeAllMenus();
});

function setThemeMode(mode, shouldSave = true) {
  document.querySelectorAll('.square-tile[id^="mode-"]').forEach(b => b.classList.remove('active'));
  document.getElementById('mode-' + mode)?.classList.add('active');
  const isLight = mode === 'light' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
  document.body.classList.toggle('light-mode', isLight);
  const bulb = document.getElementById('bulb-icon');
  if (bulb) bulb.className = isLight ? 'bi bi-lightbulb-fill' : 'bi bi-lightbulb';
  if (shouldSave) { db.ui.mode = mode; saveDB(); }
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function quickToggleLightDark() {
  setThemeMode(document.body.classList.contains('light-mode') ? 'dark' : 'light');
}

function setAccent(hex, soft, el) {
  document.documentElement.style.setProperty('--accent', hex);
  document.documentElement.style.setProperty('--accent-soft', soft);
  document.querySelectorAll('.color-tile').forEach(c => c.classList.remove('active'));
  if (el) el.classList.add('active');
  db.ui.accent = hex; db.ui.accentSoft = soft; saveDB();
}

function setLang(code, el) {
  document.querySelectorAll('.lang-tile').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  db.ui.lang = code; saveDB();
}
function buildSparkPointsFromSeries(series) {
  const clean = series.filter(v => typeof v === 'number' && !isNaN(v));
  if (clean.length < 2) return '0,20 30,20 60,20 90,20 120,20';
  const slice = clean.slice(-8);
  const min = Math.min(...slice), max = Math.max(...slice);
  if (Math.abs(max - min) < 0.01) return '0,20 30,20 60,20 90,20 120,20';
  return slice.map((v, idx) => {
    const x = Math.round((idx * 120) / (slice.length - 1));
    const y = Math.round(34 - ((v - min) / (max - min)) * 28);
    return `${x},${y}`;
  }).join(' ');
}

function setSparklineState(cat, state, pts, animateOnce = false) {
  const color = state === 'up' ? '#10b981' : (state === 'down' ? '#f43f5e' : '#f59e0b');
  const poly = document.getElementById(`spark-line-${cat}`);
  const area = document.getElementById(`spark-area-${cat}`);
  const svg = poly ? poly.closest('svg') : null;
  if (poly) { poly.setAttribute('stroke', color); poly.setAttribute('points', pts); }
  if (area) { area.setAttribute('fill', color); area.setAttribute('points', `0,40 ${pts} 120,40`); }
  if (svg && animateOnce) {
    svg.classList.add('chart-animate-once');
    setTimeout(() => svg.classList.remove('chart-animate-once'), 2900);
  }
}

function renderDashboardKPIs() {
  const initSums = { osobiste: 0, firmowe: 0, oszczednosciowe: 0, maklerskie: 0 };
  db.piggy.forEach(acc => {
    const cat = acc.category || 'firmowe';
    if (initSums[cat] !== undefined) initSums[cat] += Number(acc.balance) || 0;
  });

  const { opsDiff } = calculateGlobalSaldo();
  const curSums = {
    osobiste: initSums.osobiste,
    firmowe: initSums.firmowe + opsDiff,
    oszczednosciowe: initSums.oszczednosciowe,
    maklerskie: initSums.maklerskie
  };

  const hist = db.balanceHistory || [];
  const prevSnap = hist.length > 0 ? hist[hist.length - 1] : null;
  const dashSec = document.getElementById('view-dashboard');
  const isDashVisible = dashSec && dashSec.offsetParent !== null;
  const shouldAnimate = isDashVisible && !hasAnimatedDashboardSparks;
  if (shouldAnimate) hasAnimatedDashboardSparks = true;

  ['osobiste', 'firmowe', 'oszczednosciowe', 'maklerskie'].forEach(cat => {
    const val = curSums[cat];
    const el = document.getElementById(`kpi-${cat}`);
    const tr = document.getElementById(`kpi-${cat}-trend`);
    if (el) el.innerText = `${fmt(val)} PLN`;
    if (!tr) return;

    const baseline = prevSnap !== null ? (Number(prevSnap[cat]) || 0) : (cat === 'firmowe' ? initSums.firmowe : 0);
    const diff = val - baseline;
    const pctStr = baseline !== 0 ? ` (${diff >= 0 ? '+' : ''}${((diff / Math.abs(baseline)) * 100).toFixed(1)}%)` : '';
    const histSeries = hist.map(h => Number(h[cat]) || 0);
    const series = histSeries.length > 0 ? [...histSeries, val] : [baseline, val];
    const pts = buildSparkPointsFromSeries(series);

    if (Math.abs(diff) < 0.01) {
      tr.className = 'trend-flat';
      tr.innerHTML = `<i class="bi bi-dash-circle"></i> 0,00 PLN stabilnie`;
      setSparklineState(cat, 'flat', pts, shouldAnimate);
    } else if (diff > 0) {
      tr.className = 'trend-up';
      tr.innerHTML = `<i class="bi bi-arrow-up-right"></i> +${fmt(diff)} PLN${pctStr}`;
      setSparklineState(cat, 'up', pts, shouldAnimate);
    } else {
      tr.className = 'trend-down';
      tr.innerHTML = `<i class="bi bi-arrow-down-right"></i> ${fmt(diff)} PLN${pctStr}`;
      setSparklineState(cat, 'down', pts, shouldAnimate);
    }
  });

  renderCurrentCountryCard();
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function renderCurrentCountryCard() {
  const nameEl = document.getElementById('dash-cur-country');
  const subEl = document.getElementById('dash-cur-sub');
  const badgeEl = document.getElementById('dash-cur-badge');
  if (!nameEl) return;

  const now = new Date();
  let matchedSeg = null;
  db.history.forEach(h => {
    const s = new Date(String(h.dgStart || '').replace(' ', 'T'));
    const e = new Date(String(h.dgKoniec || '').replace(' ', 'T'));
    if (!isNaN(s) && !isNaN(e) && now >= s && now <= e) matchedSeg = h;
  });

  if (!matchedSeg) {
    const activeDel = db.delRegistry.find(d => d.status !== 'SETTLED' && d.status !== 'AWAITING_RATES' && d.status !== 'READY_TO_SETTLE' && !d.isClosed && !d.isSettled);
    if (activeDel) {
      const segs = db.history.filter(h => h.del === activeDel.code);
      if (segs.length > 0) matchedSeg = segs[segs.length - 1];
    }
  }

  const curCountry = matchedSeg ? matchedSeg.krKoniec : 'Polska';
  const cObj = COUNTRIES.find(c => c.name === curCountry);
  nameEl.innerText = curCountry;
  subEl.innerText = matchedSeg ? `Delegacja ${matchedSeg.del} (${matchedSeg.dgStart.slice(0,10)} – ${matchedSeg.dgKoniec.slice(0,10)})` : 'Brak aktywnej delegacji na dzień dzisiejszy';
  badgeEl.innerText = matchedSeg ? `${cObj ? cObj.iso : 'EU'} — Aktywny pobyt zagraniczny` : 'PL — Baza krajowa';
}

let chartMonthlyCache = [];

function getNiceChartMax(val) {
  if (val <= 0) return 10000;
  const pow = Math.pow(10, Math.floor(Math.log10(val)));
  const norm = val / pow;
  const nice = norm <= 1 ? 1 : (norm <= 2 ? 2 : (norm <= 3 ? 3 : (norm <= 5 ? 5 : 10)));
  return nice * pow;
}

function formatAxisK(val) {
  if (val === 0) return '0';
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return String(Math.round(val));
}

function buildSmoothCurve(pts) {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const cx = Math.round((p0.x + p1.x) / 2);
    d += ` C ${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
  }
  return d;
}
function showFinanceChartPoint(idx) {
  const d = chartMonthlyCache[idx];
  const vline = document.getElementById('chart-hover-vline');
  const dotInc = document.getElementById('chart-dot-inc');
  const dotOut = document.getElementById('chart-dot-out');
  const tip = document.getElementById('finance-chart-tooltip');
  if (!d || !vline || !dotInc || !dotOut || !tip) return;

  vline.setAttribute('x1', d.x); vline.setAttribute('x2', d.x); vline.style.display = 'block';
  dotInc.setAttribute('cx', d.x); dotInc.setAttribute('cy', d.yInc); dotInc.style.display = 'block';
  dotOut.setAttribute('cx', d.x); dotOut.setAttribute('cy', d.yOut); dotOut.style.display = 'block';

  tip.innerHTML = `<div class="fw-bold mb-1" style="border-bottom:1px solid var(--glass-border);padding-bottom:3px;">${d.fullName}</div><div class="d-flex justify-content-between gap-3"><span style="color:#10b981;">● Przychody:</span><strong>${fmt(d.inc)} PLN</strong></div><div class="d-flex justify-content-between gap-3"><span style="color:#f43f5e;">● Wydatki:</span><strong>${fmt(d.out)} PLN</strong></div>`;
  tip.style.display = 'block';
  tip.style.left = idx > 7 ? 'auto' : `${Math.min(76, (d.x / 1100) * 100)}%`;
  tip.style.right = idx > 7 ? `${Math.max(2, ((1100 - d.x) / 1100) * 100)}%` : 'auto';
}

function hideFinanceChartPoint() {
  ['chart-hover-vline', 'chart-dot-inc', 'chart-dot-out'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  const tip = document.getElementById('finance-chart-tooltip');
  if (tip) tip.style.display = 'none';
}

function formatSignedCell(val, isExpense = false) {
  const clean = Math.abs(Number(val) || 0) < 0.005 ? 0 : Number(val);
  if (clean === 0) return { text: '0,00 PLN', cls: 'bal-zero' };
  if (isExpense) return { text: `-${fmt(clean)} PLN`, cls: 'bal-neg' };
  return clean > 0
    ? { text: `+${fmt(clean)} PLN`, cls: 'bal-pos' }
    : { text: `${fmt(clean)} PLN`, cls: 'bal-neg' };
}

function renderStatistics() {
  const yearSel = document.getElementById('stats-year');
  const tbody = document.getElementById('stats-table-body');
  const tfoot = document.getElementById('stats-table-foot');
  if (!yearSel || !tbody) return;
  const curYear = String(new Date().getFullYear());
  const years = [...new Set([curYear, ...db.expenses.map(x => (x.okres || '').slice(0, 4)).filter(Boolean)])].sort().reverse();
  const prevSel = yearSel.value || curYear;
  yearSel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
  yearSel.value = years.includes(prevSel) ? prevSel : curYear;

  const selectedYear = yearSel.value;
  tbody.innerHTML = '';
  let yInc = 0, yCost = 0, yTax = 0, yCount = 0;
  const rawMonthly = [];

  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    const okresKey = `${selectedYear}-${mm}`;
    const items = db.expenses.filter(x => x.okres === okresKey && x.dataZaplaty);
    let inc = 0, cost = 0, tax = 0;
    items.forEach(x => {
      if (x.rodzaj === 'FV - PRZYCHÓD') inc += x.suma;
      else if (x.rodzaj === 'PODATEK / ZUS') tax += x.suma;
      else cost += x.suma;
    });
    const totalOut = cost + tax;
    const balance = inc - totalOut;
    yInc += inc; yCost += cost; yTax += tax; yCount += items.length;
    rawMonthly.push({ label: MONTHS_SHORT[m - 1], fullName: `${MONTHS_PL[m - 1]} ${selectedYear}`, inc, out: totalOut });

    const incFmt = inc === 0 ? { text: '0,00 PLN', cls: 'bal-zero' } : { text: `${fmt(inc)} PLN`, cls: 'bal-pos' };
    const outFmt = formatSignedCell(totalOut, true);
    const balFmt = formatSignedCell(balance, false);
    tbody.innerHTML += `<tr><td><strong>${MONTHS_PL[m - 1]} ${selectedYear}</strong></td><td class="text-end ${incFmt.cls}">${incFmt.text}</td><td class="text-end ${outFmt.cls}">${outFmt.text}</td><td class="text-end ${balFmt.cls}">${balFmt.text}</td><td class="text-center">${items.length}</td></tr>`;
  }

  const yOut = yCost + yTax, yBal = yInc - yOut;
  const yIncFmt = yInc === 0 ? { text: '0,00 PLN', cls: 'bal-zero' } : { text: `${fmt(yInc)} PLN`, cls: 'bal-pos' };
  const yOutFmt = formatSignedCell(yOut, true);
  const yBalFmt = formatSignedCell(yBal, false);
  tfoot.innerHTML = `<tr><td>RAZEM ${selectedYear}:</td><td class="text-end ${yIncFmt.cls}">${yIncFmt.text}</td><td class="text-end ${yOutFmt.cls}">${yOutFmt.text}</td><td class="text-end ${yBalFmt.cls}">${yBalFmt.text}</td><td class="text-center">${yCount}</td></tr>`;

  const svgArea = document.getElementById('smooth-area-svg');
  if (svgArea) {
    const rawMax = Math.max(0, ...rawMonthly.map(d => Math.max(d.inc, d.out)));
    const niceMax = getNiceChartMax(rawMax);
    const leftPad = 48, rightX = 1085, topY = 16, botY = 134, h = botY - topY;
    chartMonthlyCache = rawMonthly.map((d, i) => ({
      x: Math.round(leftPad + (i * (rightX - leftPad)) / 11),
      yInc: Math.round(botY - (d.inc / niceMax) * h),
      yOut: Math.round(botY - (d.out / niceMax) * h),
      label: d.label, fullName: d.fullName, inc: d.inc, out: d.out
    }));

    const incPath = buildSmoothCurve(chartMonthlyCache.map(d => ({ x: d.x, y: d.yInc })));
    const outPath = buildSmoothCurve(chartMonthlyCache.map(d => ({ x: d.x, y: d.yOut })));
    const incArea = `${incPath} L ${rightX},${botY} L ${leftPad},${botY} Z`;
    const outArea = `${outPath} L ${rightX},${botY} L ${leftPad},${botY} Z`;

    const ySteps = [1, 0.75, 0.5, 0.25, 0];
    const gridLines = ySteps.map(s => {
      const yPos = Math.round(topY + (1 - s) * h);
      const lbl = formatAxisK(niceMax * s);
      return `<line x1="${leftPad}" y1="${yPos}" x2="${rightX}" y2="${yPos}" stroke="rgba(148,163,184,0.14)" stroke-width="1"/><text x="${leftPad - 8}" y="${yPos + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-weight="600">${lbl}</text>`;
    }).join('');

    const xLabels = chartMonthlyCache.map(d => `<text x="${d.x}" y="153" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="600">${d.label}</text>`).join('');
    const stepW = Math.round((rightX - leftPad) / 11);
    const hitZones = chartMonthlyCache.map((d, i) => `<rect x="${d.x - stepW / 2}" y="0" width="${stepW}" height="158" fill="transparent" style="cursor:pointer;" onmouseenter="showFinanceChartPoint(${i})" onclick="showFinanceChartPoint(${i})"/>`).join('');

    svgArea.innerHTML = `${gridLines}<g><path fill="rgba(16,185,129,0.16)" d="${incArea}"/><path fill="none" stroke="#10b981" stroke-width="2.6" stroke-linecap="round" d="${incPath}"/><path fill="rgba(244,63,94,0.14)" d="${outArea}"/><path fill="none" stroke="#f43f5e" stroke-width="2.6" stroke-linecap="round" d="${outPath}"/></g>${xLabels}<line id="chart-hover-vline" x1="${leftPad}" y1="${topY}" x2="${leftPad}" y2="${botY}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4" style="display:none;pointer-events:none;"/><circle id="chart-dot-inc" cx="${leftPad}" cy="${topY}" r="5" fill="#10b981" stroke="#fff" stroke-width="2" style="display:none;pointer-events:none;"/><circle id="chart-dot-out" cx="${leftPad}" cy="${topY}" r="5" fill="#f43f5e" stroke="#fff" stroke-width="2" style="display:none;pointer-events:none;"/>${hitZones}`;
  }
}

function buildConicDonut(donutId, legendId, centerId, subLabelId, defaultSubText, items, animateOnce = false, isCurrency = false) {
  const donutEl = document.getElementById(donutId);
  const legendEl = document.getElementById(legendId);
  const centerEl = document.getElementById(centerId);
  const subEl = document.getElementById(subLabelId);
  if (!donutEl || !legendEl) return;

  const activeItems = items.filter(it => it.val > 0);
  const total = activeItems.reduce((s, it) => s + it.val, 0);
  const formatCenter = (v) => isCurrency ? `${fmt(v)} PLN` : `${Math.round(v)} dni`;

  if (total <= 0) {
    donutEl.style.background = 'rgba(128,128,128,0.2)';
    if (centerEl) centerEl.innerText = isCurrency ? '0,00 PLN' : '0';
    if (subEl) subEl.innerText = defaultSubText;
    legendEl.innerHTML = '<small class="text-muted">Brak danych</small>';
    return;
  }
  const gapPct = activeItems.length > 1 ? 1.4 : 0;
  const usablePct = 100 - gapPct * activeItems.length;
  let accPct = 0;
  const segRanges = [];
  legendEl.innerHTML = '';

  const buildGradient = (activeIndex, sweepLimitPct = 100) => {
    const stops = [];
    segRanges.forEach((r, idx) => {
      if (r.startPct >= sweepLimitPct) return;
      const clampedEnd = Math.min(r.endPct, sweepLimitPct);
      const col = (activeIndex === -1 || activeIndex === idx) ? r.color : `${r.color}38`;
      stops.push(`${col} ${r.startPct.toFixed(2)}% ${clampedEnd.toFixed(2)}%`);
      if (gapPct > 0 && clampedEnd < sweepLimitPct) {
        const clampedGap = Math.min(r.endPct + gapPct, sweepLimitPct);
        stops.push(`var(--donut-hole-bg) ${clampedEnd.toFixed(2)}% ${clampedGap.toFixed(2)}%`);
      }
    });
    if (sweepLimitPct < 100) stops.push(`transparent ${sweepLimitPct.toFixed(2)}% 100%`);
    donutEl.style.background = `conic-gradient(${stops.join(', ')})`;
    donutEl.style.transform = activeIndex !== -1 ? 'scale(1.04)' : 'scale(1)';
  };

  items.forEach(it => {
    const pct = ((it.val / total) * 100).toFixed(1);
    const activeIdx = activeItems.indexOf(it);
    if (activeIdx !== -1) {
      const spanPct = (it.val / total) * usablePct;
      const start = accPct;
      accPct += spanPct;
      segRanges.push({
        startPct: start, endPct: accPct,
        startDeg: (start / 100) * 360, endDeg: ((accPct + gapPct) / 100) * 360,
        val: it.val, label: it.label, color: it.color
      });
      accPct += gapPct;
    }
    legendEl.innerHTML += `<div id="${legendId}-row-${activeIdx}" class="d-flex justify-content-between align-items-center py-1 px-2 rounded border-bottom" style="border-color:var(--glass-border)!important; min-width:235px; gap:24px; transition:0.15s;"><span style="padding-right:12px;"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${it.color};margin-right:8px;"></span><strong>${it.label}</strong></span><strong style="color:${it.color}; white-space:nowrap;">${pct}%</strong></div>`;
  });

  if (animateOnce) {
    const startTs = performance.now();
    const duration = 1500;
    const stepAnim = (now) => {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      buildGradient(-1, eased * 100);
      if (t < 1) requestAnimationFrame(stepAnim);
    };
    requestAnimationFrame(stepAnim);
  } else {
    buildGradient(-1, 100);
  }

  if (centerEl) centerEl.innerText = isCurrency ? `${fmt(total)} PLN` : String(Math.round(total));
  if (subEl) subEl.innerText = defaultSubText;

  const highlightSeg = (hitIdx) => {
    buildGradient(hitIdx, 100);
    segRanges.forEach((_, idx) => {
      const row = document.getElementById(`${legendId}-row-${idx}`);
      if (row) row.style.background = idx === hitIdx ? 'rgba(128,128,128,0.16)' : 'transparent';
    });
    if (hitIdx !== -1 && centerEl) {
      centerEl.innerText = formatCenter(segRanges[hitIdx].val);
      if (subEl) subEl.innerText = segRanges[hitIdx].label;
    } else if (centerEl) {
      centerEl.innerText = isCurrency ? `${fmt(total)} PLN` : String(Math.round(total));
      if (subEl) subEl.innerText = defaultSubText;
    }
  };

  donutEl.onmousemove = (e) => {
    const rect = donutEl.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 46 || dist > 78) { highlightSeg(-1); return; }
    let deg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (deg < 0) deg += 360;
    const hitIdx = segRanges.findIndex(r => deg >= r.startDeg && deg <= r.endDeg);
    highlightSeg(hitIdx);
  };
  donutEl.onmouseleave = () => highlightSeg(-1);
}
function renderDelegationStatsView() {
  const stats = calculateCountryLimits();
  const curYear = new Date().getFullYear();
  const yb = calculateYearBreakdown(curYear);
  const palette = ['#10b981', '#38bdf8', '#f59e0b', '#a855f7', '#f43f5e', '#6366f1', '#14b8a6', '#eab308'];

  const rawCountryItems = [];
  if (yb.polandTotalDays > 0) {
    rawCountryItems.push({ label: 'Polska', val: yb.polandTotalDays, color: palette[0] });
  }
  Object.keys(stats).forEach((c, idx) => {
    rawCountryItems.push({ label: c, val: stats[c].roundedDays, color: palette[(idx + 1) % palette.length] });
  });
  const countryItems = sortDonutItems(rawCountryItems, donutCardSortState.countries);

  const statsSec = document.getElementById('view-statystyki-delegacje');
  const isVisible = statsSec && statsSec.offsetParent !== null;
  const shouldAnimate = isVisible && !hasAnimatedDonuts;
  if (shouldAnimate) hasAnimatedDonuts = true;

  buildConicDonut('donut-visual', 'donut-legend', 'donut-center-days', 'donut-center-sub', 'Łącznie dni', countryItems, shouldAnimate, false);

  if (document.getElementById('year-breakdown-title')) document.getElementById('year-breakdown-title').innerText = `Struktura roku (${curYear})`;
  const yearItems = sortDonutItems([
    { label: 'Delegacja', val: yb.abroadDays, color: '#38bdf8' },
    { label: 'Polska', val: yb.polandTotalDays, color: '#10b981' }
  ], donutCardSortState.year);
  buildConicDonut('year-donut-visual', 'year-donut-legend', 'year-donut-center', 'year-donut-sub', 'Dni w roku', yearItems, shouldAnimate, false);

  const continentDays = { "Europa": yb.polandTotalDays };
  Object.keys(stats).forEach(c => {
    const cont = COUNTRY_CONTINENTS[c] || "Europa";
    continentDays[cont] = (continentDays[cont] || 0) + stats[c].roundedDays;
  });
  const rawContinentItems = Object.keys(continentDays)
    .filter(cont => continentDays[cont] > 0)
    .map((cont, idx) => ({
      label: cont, val: continentDays[cont], color: palette[(idx + 2) % palette.length]
    }));
  const continentItems = sortDonutItems(rawContinentItems, donutCardSortState.continents);
  buildConicDonut('continent-donut-visual', 'continent-donut-legend', 'continent-donut-center', 'continent-donut-sub', 'Kontynenty (dni)', continentItems, shouldAnimate, false);
  const dietByCountryPln = { "Polska": 0 };
  Object.keys(stats).forEach(c => { if (dietByCountryPln[c] === undefined) dietByCountryPln[c] = 0; });
  const dietByDelPln = {};
  const daysByDel = {};

  const sortedDels = [...db.delRegistry].sort((a, b) => naturalCompare(a.code, b.code));
  sortedDels.forEach(d => {
    const hasYearSegs = db.history.some(h => h.del === d.code && String(h.dgStart || '').startsWith(String(curYear)));
    if (hasYearSegs) {
      dietByDelPln[d.code] = 0;
      daysByDel[d.code] = 0;
    }
  });

  db.history.forEach(h => {
    if (String(h.dgStart || '').startsWith(String(curYear))) {
      const c = h.krKoniec || 'Polska';
      if (dietByCountryPln[c] === undefined) dietByCountryPln[c] = 0;
      const valPln = Number(h.wDietaPln) || (h.dietCur === 'PLN' ? Number(h.wDieta) || 0 : 0);
      dietByCountryPln[c] += valPln;
      if (h.del) {
        dietByDelPln[h.del] = (dietByDelPln[h.del] || 0) + valPln;
        daysByDel[h.del] = (daysByDel[h.del] || 0) + Math.max(1, Math.round((Number(h.totalMinutes) || 0) / 1440));
      }
    }
  });

  const rawDietPlnItems = Object.keys(dietByCountryPln).map((c, idx) => ({
    label: c, val: Number(dietByCountryPln[c].toFixed(2)), color: palette[(idx + 1) % palette.length]
  }));
  const dietPlnItems = sortDonutItems(rawDietPlnItems, donutCardSortState.dietPln);
  buildConicDonut('diet-pln-donut', 'diet-pln-legend', 'diet-pln-center', 'diet-pln-sub', `Diety wg krajów (${curYear})`, dietPlnItems, shouldAnimate, true);

  const rawDelPlnItems = Object.keys(dietByDelPln).map((delCode, idx) => ({
    label: delCode, val: Number(dietByDelPln[delCode].toFixed(2)), color: palette[idx % palette.length]
  }));
  const delPlnItems = sortDonutItems(rawDelPlnItems, donutCardSortState.dietShare);
  buildConicDonut('diet-share-donut', 'diet-share-legend', 'diet-share-center', 'diet-share-sub', `Diety delegacji (${curYear})`, delPlnItems, shouldAnimate, true);

  const rawDelDaysItems = Object.keys(daysByDel).map((delCode, idx) => ({
    label: delCode, val: daysByDel[delCode], color: palette[(idx + 3) % palette.length]
  }));
  const delDaysItems = sortDonutItems(rawDelDaysItems, donutCardSortState.delDays);
  buildConicDonut('del-days-donut', 'del-days-legend', 'del-days-center', 'del-days-sub', `Czas delegacji (${curYear})`, delDaysItems, shouldAnimate, false);

  const limBody = document.getElementById('stats-limiter-body');
  if (limBody) {
    limBody.innerHTML = '';
    Object.keys(stats).forEach(country => {
      const s = stats[country], pct = (s.roundedDays / s.limit) * 100;
      const remClass = s.remaining <= 7 ? 'bal-neg' : (s.remaining <= 15 ? 'text-warning fw-bold' : 'bal-pos');
      limBody.innerHTML += `<tr><td><strong>${country}</strong></td><td class="text-end">${s.limit} dni</td><td class="text-end"><strong>${s.roundedDays} dni</strong></td><td class="text-end ${remClass}">${s.remaining} dni</td><td class="text-end"><strong>${pct.toFixed(2)}%</strong></td></tr>`;
    });
  }
}
