let pendingFinishDelId = null;
let pendingSettleDelId = null;
let expandedDelId = null;

function naturalCompare(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'pl', { numeric: true, sensitivity: 'base' });
}

function getDelStartDate(d) {
  return d.data || d.startDate || '';
}

function getDelStatus(d) {
  if (d.status) return d.status;
  if (d.isSettled) return 'SETTLED';
  if (d.isClosed || d.locked) return 'AWAITING_RATES';
  return 'OPEN';
}

function getNext13Workdays(endDateStr) {
  const res = [];
  if (!endDateStr) return res;
  const cur = new Date(`${endDateStr}T12:00:00`);
  if (isNaN(cur)) return res;
  while (res.length < 13) {
    cur.setDate(cur.getDate() + 1);
    const day = cur.getDay();
    if (day !== 0 && day !== 6) {
      res.push(cur.toISOString().slice(0, 10));
    }
  }
  return res;
}

function areAllRatesFilled(delObj) {
  const segs = db.history.filter(h => h.del === delObj.code);
  const currencies = [...new Set(segs.map(s => s.dietCur).filter(c => c && c !== 'PLN'))];
  if (currencies.length === 0) return true;
  const endDate = delObj.endDate || (segs.length > 0 ? segs[segs.length - 1].dgKoniec.slice(0, 10) : '');
  if (!endDate) return false;
  const days = getNext13Workdays(endDate);
  const ratesMap = delObj.exchangeRates || delObj.rates || {};
  if (days.length < 13) return false;
  for (const cur of currencies) {
    const arr = ratesMap[cur];
    if (!Array.isArray(arr) || arr.length < 13) return false;
    for (let i = 0; i < 13; i++) {
      if (!(Number(arr[i]) > 0)) return false;
    }
  }
  return true;
}

function getBestNbpRateInfo(delObj, cur) {
  if (!cur || cur === 'PLN') return { rate: 1, tableNo: '-', date: '-' };
  const ratesMap = delObj.exchangeRates || delObj.rates || {};
  const metaMap = delObj.exchangeRatesMeta || {};
  const arr = ratesMap[cur] || [];
  const metaArr = metaMap[cur] || [];
  let maxRate = 0;
  let maxIdx = -1;
  arr.forEach((v, i) => {
    const num = Number(v) || 0;
    if (num > maxRate) {
      maxRate = num;
      maxIdx = i;
    }
  });
  if (maxIdx === -1) return { rate: 0, tableNo: 'brak danych', date: '-' };
  const meta = metaArr[maxIdx] || {};
  const days = getNext13Workdays(delObj.endDate || '');
  return {
    rate: maxRate,
    tableNo: meta.tableNo || `Tabela z dn. ${meta.date || days[maxIdx] || '-'}`,
    date: meta.date || days[maxIdx] || '-'
  };
}

async function fetchNbpRatesForDelegation(delObj, currencies, days) {
  if (!currencies || currencies.length === 0 || !days || days.length === 0) return;
  const startDt = new Date(`${days[0]}T12:00:00`);
  startDt.setDate(startDt.getDate() - 5);
  const endDt = new Date(`${days[days.length - 1]}T12:00:00`);
  endDt.setDate(endDt.getDate() + 10);
  const todayStr = new Date().toISOString().slice(0, 10);
  const fromStr = startDt.toISOString().slice(0, 10);
  const toStr = endDt.toISOString().slice(0, 10) > todayStr ? todayStr : endDt.toISOString().slice(0, 10);
  if (fromStr > todayStr) return;
  if (!delObj.exchangeRates) delObj.exchangeRates = {};
  if (!delObj.exchangeRatesMeta) delObj.exchangeRatesMeta = {};

  for (const cur of currencies) {
    try {
      const resp = await fetch(`https://nbp.pl{cur.toLowerCase()}/${fromStr}/${toStr}/?format=json`);
      if (!resp.ok) continue;
      const data = await resp.json();
      const nbpRates = Array.isArray(data.rates) ? data.rates : [];
      if (!delObj.exchangeRates[cur]) delObj.exchangeRates[cur] = [];
      if (!delObj.exchangeRatesMeta[cur]) delObj.exchangeRatesMeta[cur] = [];

      const afterEndRates = nbpRates.filter(r => r.effectiveDate > (delObj.endDate || ''));
      for (let i = 0; i < 13; i++) {
        const matched = afterEndRates[i];
        if (matched && Number(matched.mid) > 0) {
          delObj.exchangeRates[cur][i] = Number(matched.mid);
          delObj.exchangeRatesMeta[cur][i] = { date: matched.effectiveDate, tableNo: matched.no };
        }
      }
    } catch (err) {
      console.warn(`Błąd pobierania kursów NBP dla ${cur}:`, err);
    }
  }
  delObj.rates = delObj.exchangeRates;
  saveDB();
}

function openNewDelModal() {
  const hasActive = db.delRegistry.some(d => getDelStatus(d) !== 'SETTLED');
  if (hasActive) {
    createToast("Uwaga!", "Masz już aktywną delegację. Rozlicz ją przed dodaniem kolejnej.", "warning");
    return;
  }
  document.getElementById('del-edit-id').value = '';
  document.getElementById('del-modal-title').innerText = 'Dodaj nową delegację';
  document.getElementById('del-nazwisko').value = (db.userProfile && db.userProfile.name) ? db.userProfile.name : 'Jan Kowalski';
  document.getElementById('del-start').value = new Date().toISOString().slice(0, 10);
  suggestDelCode();
  new bootstrap.Modal(document.getElementById('delFormModal')).show();
}

function suggestDelCode() {
  const ds = document.getElementById('del-start').value;
  if (!ds) return;
  const ymd = ds.replace(/-/g, '');
  let maxSeq = 0;
  db.delRegistry.forEach(d => {
    const m = String(d.code || '').match(/(\d+)$/);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  });
  const nextNum = String(maxSeq + 1).padStart(3, '0');
  document.getElementById('del-code').value = `SEG/${ymd}/${nextNum}`;
}

function saveDelNumber(e) {
  e.preventDefault();
  const editId = document.getElementById('del-edit-id').value;
  const nazwisko = document.getElementById('del-nazwisko').value.trim();
  const startDate = document.getElementById('del-start').value;
  const code = document.getElementById('del-code').value.trim();

  if (editId) {
    const idx = db.delRegistry.findIndex(d => String(d.id) === String(editId));
    if (idx !== -1) {
      const oldCode = db.delRegistry[idx].code;
      db.delRegistry[idx].nazwisko = nazwisko;
      db.delRegistry[idx].data = startDate;
      db.delRegistry[idx].startDate = startDate;
      db.delRegistry[idx].code = code;
      db.history.forEach(h => { if (h.del === oldCode) h.del = code; });
    }
    createToast("Sukces!", "Zaktualizowano delegację.", "success");
  } else {
    if (db.delRegistry.some(d => d.code === code)) {
      createToast("Błąd!", "Delegacja o tym numerze już istnieje.", "danger");
      return;
    }
    db.delRegistry.push({
      id: Date.now(), nazwisko, data: startDate, startDate, code, endDate: "",
      status: 'CREATED', isClosed: false, isSettled: false, exchangeRates: {}, exchangeRatesMeta: {}
    });
    createToast("Sukces!", `Dodano delegację ${code}.`, "success");
  }
  saveDB();
  bootstrap.Modal.getInstance(document.getElementById('delFormModal'))?.hide();
  renderAll();
}

function cancelDelEdit() {
  const el = document.getElementById('del-edit-id');
  if (el) el.value = '';
}

function editDelRegistry(id) {
  const d = db.delRegistry.find(x => x.id === id);
  if (!d) return;
  document.getElementById('del-edit-id').value = d.id;
  document.getElementById('del-modal-title').innerText = `Edytuj delegację: ${d.code}`;
  document.getElementById('del-nazwisko').value = d.nazwisko || '';
  document.getElementById('del-start').value = getDelStartDate(d);
  document.getElementById('del-code').value = d.code;
  new bootstrap.Modal(document.getElementById('delFormModal')).show();
}

function deleteDelRegistry(id) {
  const d = db.delRegistry.find(x => x.id === id);
  if (!d) return;
  db.delRegistry = db.delRegistry.filter(x => x.id !== id);
  db.history = db.history.filter(h => h.del !== d.code);
  if (expandedDelId === id) expandedDelId = null;
  saveDB(); renderAll(); showFloatingAlerts();
}

function unlockDelegation(id) {
  const d = db.delRegistry.find(x => x.id === id);
  if (!d) return;
  const segs = db.history.filter(h => h.del === d.code);
  d.status = segs.length > 0 ? 'OPEN' : 'CREATED';
  d.isClosed = false;
  d.isSettled = false;
  d.locked = false;
  saveDB();
  renderAll();
  createToast("Odblokowano", `Delegacja ${d.code} została odblokowana do edycji.`, "info");
}
function openAddSegmentModal(delCode) {
  document.getElementById('his-edit-id').value = '';
  document.getElementById('seg-modal-header-title').innerHTML = `Dodaj etap dla delegacji: <span class="text-primary">${delCode}</span>`;
  document.getElementById('his-del').value = delCode;

  const prevSegs = db.history.filter(h => h.del === delCode);
  const lastSeg = prevSegs.length > 0 ? prevSegs[prevSegs.length - 1] : null;
  const blockedCountry = lastSeg ? lastSeg.krKoniec : null;

  const sel = document.getElementById('his-kraj');
  sel.innerHTML = COUNTRIES.map(c => {
    const dis = (blockedCountry && c.name === blockedCountry) ? 'disabled' : '';
    const note = dis ? ' (wybrano poprzednio)' : '';
    return `<option value="${c.name}" ${dis}>${c.name}${note}</option>`;
  }).join('');

  const firstAllowed = COUNTRIES.find(c => c.name !== blockedCountry);
  sel.value = (!lastSeg) ? 'Polska' : (firstAllowed ? firstAllowed.name : 'Niemcy');

  const delObj = db.delRegistry.find(d => d.code === delCode);
  const baseDate = lastSeg ? lastSeg.dgKoniec.slice(0, 10) : (delObj ? getDelStartDate(delObj) : new Date().toISOString().slice(0, 10));
  const baseTime = lastSeg ? lastSeg.dgKoniec.slice(11, 16) : '08:00';

  document.getElementById('his-data-start').value = baseDate;
  document.getElementById('his-godz-start').value = baseTime;
  document.getElementById('his-data-koniec').value = baseDate;
  document.getElementById('his-godz-koniec').value = '18:00';
  autoFillDietRate();
  new bootstrap.Modal(document.getElementById('addSegmentModal')).show();
}

function openEditSegmentModal(segId) {
  const seg = db.history.find(h => h.id === segId);
  if (!seg) return;
  document.getElementById('his-edit-id').value = seg.id;
  document.getElementById('seg-modal-header-title').innerHTML = `Edytuj etap delegacji: <span class="text-primary">${seg.del}</span>`;
  document.getElementById('his-del').value = seg.del;
  const delSegs = db.history.filter(h => h.del === seg.del);
  const idx = delSegs.findIndex(h => h.id === seg.id);
  const prevCountry = idx > 0 ? delSegs[idx - 1].krKoniec : null;
  const nextCountry = (idx !== -1 && idx < delSegs.length - 1) ? delSegs[idx + 1].krKoniec : null;

  const sel = document.getElementById('his-kraj');
  sel.innerHTML = COUNTRIES.map(c => {
    const dis = (c.name === prevCountry || c.name === nextCountry) ? 'disabled' : '';
    const note = dis ? ' (sąsiadujący kraj)' : '';
    return `<option value="${c.name}" ${dis}>${c.name}${note}</option>`;
  }).join('');
  sel.value = seg.krKoniec;

  document.getElementById('his-data-start').value = seg.dgStart.slice(0, 10);
  document.getElementById('his-godz-start').value = seg.dgStart.slice(11, 16);
  document.getElementById('his-data-koniec').value = seg.dgKoniec.slice(0, 10);
  document.getElementById('his-godz-koniec').value = seg.dgKoniec.slice(11, 16);
  document.getElementById('his-dieta').value = fmt(seg.dieta);
  document.getElementById('his-wal').value = seg.dietCur || 'PLN';
  new bootstrap.Modal(document.getElementById('addSegmentModal')).show();
}

function autoFillDietRate() {
  const country = document.getElementById('his-kraj').value;
  const cObj = COUNTRIES.find(c => c.name === country);
  const rate = (db.diets && db.diets[country] !== undefined) ? db.diets[country] : (cObj ? cObj.defaultDiet : 45);
  document.getElementById('his-dieta').value = fmt(rate);
  document.getElementById('his-wal').value = cObj ? cObj.dietCur : 'PLN';
}

function recalculateDelegationDiets(delCode) {
  const segs = db.history.filter(h => h.del === delCode);
  if (segs.length === 0) return;

  segs.forEach(s => {
    const fullDays = Math.floor(s.totalMinutes / 1440);
    const remMins = s.totalMinutes % 1440;
    const remHours = remMins / 60;
    let mult = fullDays;
    if (remMins > 0) {
      if (remHours <= 8) mult += (1 / 3);
      else if (remHours <= 12) mult += (1 / 2);
      else mult += 1;
    }
    s.czasStr = `${fullDays}d ${Math.floor(remMins / 60)}h ${remMins % 60}m`;
    s.wDieta = Math.round((mult * Number(s.dieta || 0) + Number.EPSILON) * 100) / 100;
  });
}

function addDelegationSegment(e) {
  e.preventDefault();
  const editId = document.getElementById('his-edit-id').value;
  const del = document.getElementById('his-del').value;
  const country = document.getElementById('his-kraj').value;
  const ds = document.getElementById('his-data-start').value;
  const gs = document.getElementById('his-godz-start').value;
  const dk = document.getElementById('his-data-koniec').value;
  const gk = document.getElementById('his-godz-koniec').value;
  const rate = parseNum(document.getElementById('his-dieta').value);
  const wal = document.getElementById('his-wal').value;

  const startDt = new Date(`${ds}T${gs}`);
  const endDt = new Date(`${dk}T${gk}`);
  const totalMinutes = Math.round((endDt - startDt) / 60000);
  if (isNaN(totalMinutes) || totalMinutes <= 0) {
    createToast("Błąd!", "Data i godzina końca muszą być późniejsze niż startu.", "danger");
    return;
  }

  const delSegs = db.history.filter(h => h.del === del);
  if (editId) {
    const idx = delSegs.findIndex(h => String(h.id) === String(editId));
    const prevC = idx > 0 ? delSegs[idx - 1].krKoniec : null;
    const nextC = (idx !== -1 && idx < delSegs.length - 1) ? delSegs[idx + 1].krKoniec : null;
    if (country === prevC || country === nextC) {
      createToast("Błąd!", "Ten sam kraj nie może występować bezpośrednio obok siebie.", "danger");
      return;
    }
    const target = db.history.find(h => String(h.id) === String(editId));
    if (target) {
      Object.assign(target, {
        krStart: country, dgStart: `${ds} ${gs}`, krKoniec: country, dgKoniec: `${dk} ${gk}`,
        totalMinutes, dieta: rate, dietCur: wal, wDietaPln: wal === 'PLN' ? target.wDieta : 0
      });
    }
    recalculateDelegationDiets(del);
    const delObj = db.delRegistry.find(d => d.code === del);
    if (delObj) {
      const updatedSegs = db.history.filter(h => h.del === del);
      if (updatedSegs.length > 0) delObj.endDate = updatedSegs[updatedSegs.length - 1].dgKoniec.slice(0, 10);
    }
    saveDB();
    bootstrap.Modal.getInstance(document.getElementById('addSegmentModal'))?.hide();
    renderAll();
    createToast("Sukces!", "Zaktualizowano etap delegacji.", "success");
    return;
  }

  const lastSeg = delSegs.length > 0 ? delSegs[delSegs.length - 1] : null;
  if (lastSeg && lastSeg.krKoniec === country) {
    createToast("Błąd!", `Kraj ${country} został już wpisany bezpośrednio przed tym etapem.`, "danger");
    return;
  }

  const isReturnToPoland = (country === 'Polska' && delSegs.length > 0);
  db.history.push({
    id: Date.now(), del, krStart: country, dgStart: `${ds} ${gs}`, krKoniec: country, dgKoniec: `${dk} ${gk}`,
    totalMinutes, czasStr: '', dieta: rate, dietCur: wal, wDieta: 0, wDietaPln: 0
  });
  recalculateDelegationDiets(del);

  const delObj = db.delRegistry.find(d => d.code === del);
  if (delObj) {
    delObj.endDate = dk;
    delObj.status = 'OPEN';
    expandedDelId = delObj.id;
  }

  saveDB();
  bootstrap.Modal.getInstance(document.getElementById('addSegmentModal'))?.hide();
  renderAll();

  if (isReturnToPoland && delObj) {
    pendingFinishDelId = delObj.id;
    document.getElementById('confirm-end-del-code').innerText = delObj.code;
    new bootstrap.Modal(document.getElementById('confirmEndDelModal')).show();
  }
}

async function handleConfirmEndDel(shouldFinish) {
  bootstrap.Modal.getInstance(document.getElementById('confirmEndDelModal'))?.hide();
  if (!shouldFinish || !pendingFinishDelId) {
    pendingFinishDelId = null;
    return;
  }
  const delObj = db.delRegistry.find(d => d.id === pendingFinishDelId);
  pendingFinishDelId = null;
  if (!delObj) return;

  delObj.status = 'AWAITING_RATES';
  delObj.isClosed = true;
  delObj.isSettled = false;
  saveDB();
  renderAll();
  await openExchangeRatesModal(delObj.id);
}

function deleteHistorySeg(id) {
  const seg = db.history.find(h => h.id === id);
  db.history = db.history.filter(h => h.id !== id);
  if (seg) {
    recalculateDelegationDiets(seg.del);
    const delObj = db.delRegistry.find(d => d.code === seg.del);
    const remSegs = db.history.filter(h => h.del === seg.del);
    if (delObj) {
      delObj.endDate = remSegs.length > 0 ? remSegs[remSegs.length - 1].dgKoniec.slice(0, 10) : "";
      if (remSegs.length === 0 && delObj.status === 'OPEN') delObj.status = 'CREATED';
    }
  }
  saveDB(); renderAll();
}

async function openExchangeRatesModal(delId) {
  const delObj = db.delRegistry.find(d => d.id === delId);
  if (!delObj) return;
  const segs = db.history.filter(h => h.del === delObj.code);
  const currencies = [...new Set(segs.map(s => s.dietCur).filter(c => c && c !== 'PLN'))];
  const endDate = delObj.endDate || (segs.length > 0 ? segs[segs.length - 1].dgKoniec.slice(0, 10) : getDelStartDate(delObj));
  delObj.endDate = endDate;
  const days = getNext13Workdays(endDate);

  document.getElementById('rates-del-id').value = delObj.id;
  document.getElementById('rates-modal-title').innerText = `Kursy NBP (13 dni roboczych po powrocie ${endDate}) — ${delObj.code}`;

  const body = document.getElementById('rates-modal-body');
  if (currencies.length === 0) {
    body.innerHTML = `<div class="p-3 rounded" style="background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.4);">Ta delegacja zawiera wyłącznie etapy rozliczane w <strong>PLN</strong>. Kliknij <strong>ZAPISZ</strong>, aby przejść do rozliczenia.</div>`;
    new bootstrap.Modal(document.getElementById('exchangeRatesModal')).show();
    return;
  }
  body.innerHTML = `<div class="text-center py-3 text-info fw-bold">Pobieranie kursów średnich z NBP...</div>`;
  const modalInstance = new bootstrap.Modal(document.getElementById('exchangeRatesModal'));
  modalInstance.show();

  await fetchNbpRatesForDelegation(delObj, currencies, days);
  const ratesMap = delObj.exchangeRates || delObj.rates || {};
  const metaMap = delObj.exchangeRatesMeta || {};

  let bestInfoHtml = `<div class="mb-2 d-flex flex-wrap gap-3">`;
  currencies.forEach(cur => {
    const best = getBestNbpRateInfo(delObj, cur);
    bestInfoHtml += `<div class="px-3 py-1 rounded" style="background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.4);font-size:12px;">
      Najwyższy kurs <strong>${cur}</strong>: <strong class="text-success">${best.rate > 0 ? best.rate.toFixed(4).replace('.', ',') : 'brak'} PLN</strong> (${best.tableNo})
    </div>`;
  });
  bestInfoHtml += `</div>`;

  let html = `${bestInfoHtml}<div class="table-responsive"><table class="table table-sm table-bordered rates-table-compact align-middle text-center mb-0"><thead class="table-dark"><tr><th class="text-start">Waluta</th>`;
  for (let i = 0; i < 13; i++) {
    const firstCurMeta = metaMap[currencies[0]] && metaMap[currencies[0]][i];
    const colDate = (firstCurMeta && firstCurMeta.date) ? firstCurMeta.date.slice(5) : (days[i] ? days[i].slice(5) : `${i + 1}`);
    html += `<th>${colDate}</th>`;
  }
  html += `</tr></thead><tbody>`;
  currencies.forEach(cur => {
    const saved = ratesMap[cur] || [];
    const metaArr = metaMap[cur] || [];
    html += `<tr><td class="text-start fw-bold">${cur}</td>`;
    for (let i = 0; i < 13; i++) {
      const val = saved[i] ? Number(saved[i]).toFixed(4).replace('.', ',') : '';
      const tblTitle = (metaArr[i] && metaArr[i].tableNo) ? `Tabela NBP: ${metaArr[i].tableNo}` : '';
      html += `<td title="${tblTitle}"><input type="text" class="form-control form-control-sm text-end rate-inp" data-cur="${cur}" data-idx="${i}" value="${val}" placeholder="0,0000"></td>`;
    }
    html += `</tr>`;
  });
  html += `</tbody></table></div>`;
  body.innerHTML = html;
}

function saveExchangeRates(e) {
  e.preventDefault();
  const delId = Number(document.getElementById('rates-del-id').value);
  const delObj = db.delRegistry.find(d => d.id === delId);
  if (!delObj) return;
  if (!delObj.exchangeRates) delObj.exchangeRates = delObj.rates ? { ...delObj.rates } : {};
  document.querySelectorAll('#rates-modal-body .rate-inp').forEach(inp => {
    const cur = inp.dataset.cur;
    const idx = Number(inp.dataset.idx);
    if (!delObj.exchangeRates[cur]) delObj.exchangeRates[cur] = [];
    delObj.exchangeRates[cur][idx] = parseNum(inp.value);
  });
  delObj.rates = delObj.exchangeRates;

  bootstrap.Modal.getInstance(document.getElementById('exchangeRatesModal'))?.hide();

  if (areAllRatesFilled(delObj)) {
    delObj.status = 'AWAITING_RATES';
    saveDB();
    renderAll();
    pendingSettleDelId = delObj.id;
    document.getElementById('confirm-settle-del-code').innerText = delObj.code;
    new bootstrap.Modal(document.getElementById('confirmSettleDelModal')).show();
  } else {
    delObj.status = 'AWAITING_RATES';
    saveDB();
    renderAll();
    showFloatingAlerts();
    createToast("Zapisano częściowo", "Uzupełnij pozostałe kursy walut, aby przejść do rozliczenia.", "warning");
  }
}

function handleConfirmSettleDel(shouldSettle) {
  bootstrap.Modal.getInstance(document.getElementById('confirmSettleDelModal'))?.hide();
  if (!pendingSettleDelId) return;
  const delObj = db.delRegistry.find(d => d.id === pendingSettleDelId);
  pendingSettleDelId = null;
  if (!delObj) return;

  if (shouldSettle) {
    delObj.status = 'SETTLED';
    delObj.isClosed = true;
    delObj.isSettled = true;
    saveDB();
    renderAll();
    showFloatingAlerts();
    createToast("Rozliczono!", `Delegacja ${delObj.code} została zamknięta i rozliczona.`, "success");
  } else {
    delObj.status = 'AWAITING_RATES';
    delObj.isClosed = true;
    delObj.isSettled = false;
    saveDB();
    renderAll();
    showFloatingAlerts();
  }
}

function openSummaryModal(delId, markAsSettledOnClose = false) {
  const delObj = db.delRegistry.find(d => d.id === delId);
  if (!delObj) return;
  recalculateDelegationDiets(delObj.code);
  const segs = db.history.filter(h => h.del === delObj.code);
  const currencies = [...new Set(segs.map(s => s.dietCur).filter(c => c && c !== 'PLN'))];
  const bestRates = { PLN: { rate: 1, tableNo: '-', date: '-' } };

  currencies.forEach(cur => {
    bestRates[cur] = getBestNbpRateInfo(delObj, cur);
  });

  let totalPln = 0;
  let rowsHtml = '';
  segs.forEach((s, idx) => {
    const info = bestRates[s.dietCur] || { rate: 0, tableNo: '-', date: '-' };
    const plnVal = s.dietCur === 'PLN' ? s.wDieta : Math.round((s.wDieta * info.rate + Number.EPSILON) * 100) / 100;
    s.wDietaPln = plnVal;
    totalPln += plnVal;
    rowsHtml += `<tr>
      <td>${idx + 1}</td>
      <td><strong>${s.krKoniec}</strong></td>
      <td>${s.dgStart} – ${s.dgKoniec}</td>
      <td class="text-center">${s.czasStr}</td>
      <td class="text-end">${fmt(s.wDieta)} ${s.dietCur}</td>
      <td class="text-end">${s.dietCur === 'PLN' ? '1,0000' : info.rate.toFixed(4).replace('.', ',')}</td>
      <td class="text-center">${s.dietCur === 'PLN' ? '-' : info.tableNo}</td>
      <td class="text-end fw-bold">${fmt(plnVal)} PLN</td>
    </tr>`;
  });

  let nbpFooterHtml = '';
  if (currencies.length > 0) {
    nbpFooterHtml = `<div class="mt-2 small" style="color:var(--text-muted);">` + currencies.map(cur => {
      const b = bestRates[cur];
      return `<div><strong>Kurs ${cur} (max z 13 dni roboczych po powrocie):</strong> ${b.rate.toFixed(4).replace('.', ',')} PLN — Tabela NBP: <strong>${b.tableNo}</strong> (${b.date})</div>`;
    }).join('') + `</div>`;
  }
  document.getElementById('summary-del-id').value = delObj.id;
  document.getElementById('summary-mark-settled').value = markAsSettledOnClose ? '1' : '0';
  document.getElementById('summary-modal-title').innerText = `Podsumowanie finansowe delegacji — ${delObj.code}`;
  document.getElementById('summary-print-area').innerHTML = `
    <div class="mb-3 d-flex justify-content-between flex-wrap gap-2">
      <div><strong>Delegowany:</strong> ${delObj.nazwisko || ''}</div>
      <div><strong>Numer delegacji:</strong> ${delObj.code}</div>
      <div><strong>Okres:</strong> ${getDelStartDate(delObj)} – ${delObj.endDate || '-'}</div>
    </div>
    <div class="table-responsive">
      <table class="table table-sm table-bordered align-middle mb-0">
        <thead class="table-dark">
          <tr><th>Lp</th><th>Kraj</th><th>Termin pobytu</th><th class="text-center">Czas (dni/godz)</th><th class="text-end">Kwota w walucie</th><th class="text-end">Kurs NBP (max)</th><th class="text-center">Tabela NBP</th><th class="text-end">Wartość PLN</th></tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr class="pdf-razem-row"><td colspan="7" class="text-end fw-bold">SUMA KOŃCOWA DIET DO WYPŁATY:</td><td class="text-end fw-bold fs-6">${fmt(totalPln)} PLN</td></tr>
        </tfoot>
      </table>
    </div>
    ${nbpFooterHtml}`;

  saveDB();
  new bootstrap.Modal(document.getElementById('summaryModal')).show();
}

function closeSummaryModal() {
  const delId = Number(document.getElementById('summary-del-id').value);
  const shouldMark = document.getElementById('summary-mark-settled').value === '1';
  bootstrap.Modal.getInstance(document.getElementById('summaryModal'))?.hide();
  if (shouldMark && delId) {
    const delObj = db.delRegistry.find(d => d.id === delId);
    if (delObj) {
      delObj.status = 'SETTLED';
      delObj.isClosed = true;
      delObj.isSettled = true;
      saveDB();
      renderAll();
      showFloatingAlerts();
    }
  }
}

function printDelegationSummary(delId) {
  openSummaryModal(delId, false);
  setTimeout(() => window.print(), 300);
}

function downloadDelegationSummary(delId) {
  const delObj = db.delRegistry.find(d => d.id === delId);
  if (!delObj) return;
  openSummaryModal(delId, false);
  setTimeout(() => {
    const content = document.getElementById('summary-print-area').innerHTML;
    const blob = new Blob([`<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #000;padding:6px;}</style></head><body>${content}</body></html>`], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Rozliczenie_${delObj.code.replace(/\//g, '_')}.doc`;
    a.click();
  }, 200);
}

function toggleDelAccordion(id) {
  expandedDelId = (expandedDelId === id) ? null : id;
  renderDelegations();
}

function renderDelegations() {
  const acc = document.getElementById('del-accordion-container');
  const addBtnWrap = document.getElementById('btn-new-delegation-wrap');
  const addBtn = document.getElementById('btn-new-delegation-top');
  if (!acc) return;
  acc.innerHTML = '';

  const hasActive = db.delRegistry.some(d => getDelStatus(d) !== 'SETTLED');
  if (addBtnWrap && addBtn) {
    if (hasActive) {
      addBtnWrap.style.display = 'none';
    } else {
      addBtnWrap.style.display = 'flex';
      addBtn.style.marginTop = db.delRegistry.length === 0 ? '50px' : '12px';
    }
  }

  const sortedDels = [...db.delRegistry].sort((a, b) => naturalCompare(a.code, b.code));

  sortedDels.forEach(d => {
    const segs = db.history.filter(h => h.del === d.code);
    let st = getDelStatus(d);
    if (st === 'READY_TO_SETTLE') st = 'AWAITING_RATES';
    const isExpanded = (expandedDelId === d.id);

    let statusBadge = `<span class="badge bg-info">Otwarta</span>`;
    if (st === 'AWAITING_RATES') statusBadge = `<span class="badge bg-warning">Oczekująca na kursy walut</span>`;
    else if (st === 'SETTLED') statusBadge = `<span class="badge bg-success">Rozliczona</span>`;

    let actionsHtml = '';
    if (st === 'OPEN' || st === 'CREATED') {
      actionsHtml = `<div class="action-group" onclick="event.stopPropagation()">
        <button class="act-btn act-add" title="Dodaj etap" onclick="openAddSegmentModal('${d.code}')"><i class="bi bi-plus-lg"></i></button>
        <button class="act-btn act-edit" title="Edytuj delegację" onclick="editDelRegistry(${d.id})"><i class="bi bi-pencil"></i></button>
        <button class="act-btn act-del" title="Usuń delegację" onclick="deleteDelRegistry(${d.id})"><i class="bi bi-trash"></i></button>
        <button class="act-btn act-lock-green" title="Delegacja otwarta" style="cursor:default;"><i class="bi bi-unlock"></i></button>
      </div>`;
    } else if (st === 'AWAITING_RATES') {
      actionsHtml = `<div class="action-group" onclick="event.stopPropagation()">
        <button class="act-btn act-rates" title="Wpisz kursy walut" onclick="openExchangeRatesModal(${d.id})"><i class="bi bi-currency-exchange"></i></button>
        <button class="act-btn act-del" title="Usuń delegację" onclick="deleteDelRegistry(${d.id})"><i class="bi bi-trash"></i></button>
        <button class="act-btn act-lock-orange" title="Kliknij, aby odblokować delegację" onclick="unlockDelegation(${d.id})"><i class="bi bi-lock"></i></button>
      </div>`;
    } else if (st === 'SETTLED') {
      actionsHtml = `<div class="action-group" onclick="event.stopPropagation()">
        <button class="act-btn act-view" title="Podgląd rozliczenia" onclick="openSummaryModal(${d.id}, false)"><i class="bi bi-eye"></i></button>
        <button class="act-btn act-add" title="Pobierz PDF" onclick="printDelegationSummary(${d.id})"><i class="bi bi-download"></i></button>
        <button class="act-btn act-lock-red" title="Kliknij, aby odblokować delegację" onclick="unlockDelegation(${d.id})"><i class="bi bi-lock"></i></button>
      </div>`;
    }

    let rowsHtml = segs.map((h, i) => {
      let segAct = '';
      if (st === 'OPEN' || st === 'CREATED') {
        segAct = `<div class="action-group">
          <button class="act-btn act-edit" title="Edytuj etap" onclick="openEditSegmentModal(${h.id})"><i class="bi bi-pencil"></i></button>
          <button class="act-btn act-del" title="Usuń etap" onclick="deleteHistorySeg(${h.id})"><i class="bi bi-trash"></i></button>
        </div>`;
      } else if (st === 'AWAITING_RATES') {
        segAct = `<div class="action-group">
          <button class="act-btn act-del" title="Usuń etap" onclick="deleteHistorySeg(${h.id})"><i class="bi bi-trash"></i></button>
        </div>`;
      }

      return `<tr>
        <td>${i + 1}</td>
        <td><strong>${h.krKoniec}</strong></td>
        <td>${h.dgStart}</td>
        <td>${h.dgKoniec}</td>
        <td>${h.czasStr}</td>
        <td class="text-end">${fmt(h.dieta)} ${h.dietCur}</td>
        <td class="text-end fw-bold">${fmt(h.wDieta)} ${h.dietCur}</td>
        <td class="text-center">${segAct}</td>
      </tr>`;
    }).join('');

    if (!rowsHtml) {
      rowsHtml = `<tr><td colspan="8" class="text-center py-2 text-muted">Brak dodanych etapów delegacji.</td></tr>`;
    }

    const detailsBlock = isExpanded ? `
      <div class="acc-item-body">
        <div class="table-responsive">
          <table class="table table-sm table-hover align-middle mb-0 text-nowrap">
            <thead class="table-dark"><tr><th>Lp</th><th>Kraj</th><th>Start</th><th>Koniec</th><th>Czas</th><th class="text-end">Stawka</th><th class="text-end">Dieta</th><th class="text-center">Akcje</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>` : '';

    acc.innerHTML += `
      <div class="acc-item-box ${isExpanded ? 'expanded' : ''}">
        <div class="acc-month-row" onclick="toggleDelAccordion(${d.id})">
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <i class="bi bi-chevron-down" style="transform:${isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'}; transition:0.2s;"></i>
            <strong class="fs-6">${d.code}</strong>
            ${statusBadge}
          </div>
          <div class="d-flex align-items-center gap-2">
            ${actionsHtml}
          </div>
        </div>
        ${detailsBlock}
      </div>`;
  });

  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}
function renderDietsTable() {
  const tbody = document.getElementById('diets-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  COUNTRIES.forEach(c => {
    const rate = (db.diets && db.diets[c.name] !== undefined) ? db.diets[c.name] : c.defaultDiet;
    tbody.innerHTML += `<tr>
      <td><strong>${c.name}</strong></td>
      <td>${c.dietCur}</td>
      <td class="text-end"><input type="text" id="diet-inp-${c.iso}" class="form-control form-control-sm text-end d-inline-block" style="width:110px;" value="${fmt(rate)}" onblur="formatBlurAmount(this)" oninput="formatInputThousands(this)"></td>
      <td><button class="btn btn-primary btn-sm" onclick="saveSingleDiet('${c.name}', '${c.iso}')"><i class="bi bi-floppy"></i></button></td>
    </tr>`;
  });
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function saveSingleDiet(countryName, iso) {
  const inp = document.getElementById(`diet-inp-${iso}`);
  if (!inp) return;
  if (!db.diets) db.diets = {};
  db.diets[countryName] = parseNum(inp.value);
  saveDB();
  createToast("Zapisano", `Stawka diety dla kraju ${countryName} została zaktualizowana.`, "success");
}

function calculateCountryLimits() {
  const curYear = String(new Date().getFullYear());
  const map = {};
  COUNTRIES.forEach(c => {
    if (c.name !== 'Polska') map[c.name] = { mins: 0, limit: c.limit || 183 };
  });
  db.history.forEach(h => {
    if (h.krKoniec && h.krKoniec !== 'Polska' && String(h.dgStart || '').startsWith(curYear)) {
      if (!map[h.krKoniec]) map[h.krKoniec] = { mins: 0, limit: 183 };
      map[h.krKoniec].mins += Number(h.totalMinutes) || 0;
    }
  });
  const activeMap = {};
  Object.keys(map).forEach(k => {
    if (map[k].mins > 0) {
      activeMap[k] = {
        mins: map[k].mins,
        limit: map[k].limit,
        roundedDays: Math.max(1, Math.round(map[k].mins / 1440)),
        remaining: Math.max(0, map[k].limit - Math.max(1, Math.round(map[k].mins / 1440)))
      };
    }
  });
  return activeMap;
}

function calculateYearBreakdown(year) {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  const totalDays = isLeap ? 366 : 365;
  let abroadMins = 0, polandDelMins = 0;
  db.history.forEach(h => {
    if (String(h.dgStart || '').startsWith(String(year))) {
      if (h.krKoniec === 'Polska') polandDelMins += Number(h.totalMinutes) || 0;
      else abroadMins += Number(h.totalMinutes) || 0;
    }
  });
  const abroadDays = Math.round(abroadMins / 1440);
  const polandDelDays = Math.round(polandDelMins / 1440);
  const freeGapDays = Math.max(0, totalDays - abroadDays - polandDelDays);
  const polandTotalDays = polandDelDays + freeGapDays;
  return { abroadDays, polandDelDays, freeGapDays, polandTotalDays, totalDays };
}

function exportDelegationsCSV() {
  const headers = [
    "DEL_KOD", "DELEGOWANY", "DEL_DATA_START", "DEL_DATA_KONIEC", "DEL_STATUS",
    "ETAP_KRAJ", "ETAP_START", "ETAP_KONIEC", "ETAP_MINUTY", "ETAP_STAWKA",
    "ETAP_WALUTA", "ETAP_DIETA_WAL", "ETAP_DIETA_PLN", "KURSY_JSON", "KURSY_META_JSON"
  ];
  const rows = [headers.join(";")];
  const sortedDels = [...db.delRegistry].sort((a, b) => naturalCompare(a.code, b.code));

  sortedDels.forEach(d => {
    const segs = db.history.filter(h => h.del === d.code);
    const ratesStr = JSON.stringify(d.exchangeRates || d.rates || {}).replace(/;/g, ',');
    const metaStr = JSON.stringify(d.exchangeRatesMeta || {}).replace(/;/g, ',');
    const st = getDelStatus(d);
    if (segs.length === 0) {
      rows.push([
        d.code, d.nazwisko || '', getDelStartDate(d), d.endDate || '', st,
        '', '', '', 0, 0, '', 0, 0, ratesStr, metaStr
      ].join(";"));
    } else {
      segs.forEach(s => {
        rows.push([
          d.code, d.nazwisko || '', getDelStartDate(d), d.endDate || '', st,
          s.krKoniec, s.dgStart, s.dgKoniec, s.totalMinutes || 0, s.dieta || 0,
          s.dietCur || 'PLN', s.wDieta || 0, s.wDietaPln || 0, ratesStr, metaStr
        ].join(";"));
      });
    }
  });

  const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `delegacje_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function importDelegationsCSV(e) {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = ev => {
    const lines = ev.target.result.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return;
    const newRegistry = [];
    const newHistory = [];
    lines.slice(1).forEach((line, idx) => {
      const c = line.split(";");
      const code = (c[0] || '').trim();
      if (!code) return;
      let reg = newRegistry.find(x => x.code === code);
      if (!reg) {
        let ratesObj = {}, metaObj = {};
        try { if (c[13]) ratesObj = JSON.parse(c[13]); } catch (err) {}
        try { if (c[14]) metaObj = JSON.parse(c[14]); } catch (err) {}
        const st = (c[4] || 'OPEN').trim();
        reg = {
          id: Date.now() + idx * 10, nazwisko: (c[1] || '').trim(),
          data: (c[2] || '').trim(), startDate: (c[2] || '').trim(),
          endDate: (c[3] || '').trim(), code, status: st,
          isClosed: st !== 'OPEN' && st !== 'CREATED', isSettled: st === 'SETTLED',
          exchangeRates: ratesObj, rates: ratesObj, exchangeRatesMeta: metaObj
        };
        newRegistry.push(reg);
      }
      if ((c[5] || '').trim()) {
        newHistory.push({
          id: Date.now() + idx * 10 + 1, del: code, krStart: c[5].trim(), dgStart: (c[6] || '').trim(),
          krKoniec: c[5].trim(), dgKoniec: (c[7] || '').trim(), totalMinutes: Number(c[8]) || 0,
          czasStr: '', dieta: parseNum(c[9]), dietCur: (c[10] || 'PLN').trim(),
          wDieta: parseNum(c[11]), wDietaPln: parseNum(c[12])
        });
      }
    });
    db.delRegistry = newRegistry;
    db.history = newHistory;
    db.delRegistry.forEach(d => recalculateDelegationDiets(d.code));
    saveDB();
    renderAll();
    createToast("Sukces!", `Wczytano ${newRegistry.length} delegacji z pliku CSV.`, "success");
  };
  r.readAsText(file, "UTF-8");
}
