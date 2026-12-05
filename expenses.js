function calculateGlobalSaldo() {
  const piggyInit = db.piggy.reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0);
  let opsDiff = 0;
  db.expenses.forEach(item => {
    if (item.dataZaplaty) {
      if (item.rodzaj === 'FV - PRZYCHÓD') opsDiff += item.suma;
      else opsDiff -= item.suma;
    }
  });
  return { piggyInit, opsDiff, finalSaldo: piggyInit + opsDiff };
}

function renderSaldoModal() {
  const { piggyInit, opsDiff, finalSaldo } = calculateGlobalSaldo();
  if (document.getElementById('modal-piggy-init')) {
    document.getElementById('modal-piggy-init').innerText = `${fmt(piggyInit)} PLN`;
    document.getElementById('modal-ops-diff').innerText = `${opsDiff >= 0 ? '+' : ''}${fmt(opsDiff)} PLN`;
    document.getElementById('modal-final-saldo').innerText = `${fmt(finalSaldo)} PLN`;
  }

  const lblCheck = document.getElementById('last-saldo-check');
  if (lblCheck) lblCheck.innerText = db.lastSaldoCheck || 'brak';

  const verifyBox = document.getElementById('saldo-verify-box');
  const verifyRows = document.getElementById('saldo-verify-rows');
  const mustVerify = typeof needsSaldoVerification === 'function' ? needsSaldoVerification() : false;

  if (verifyBox && verifyRows) {
    if (mustVerify && db.piggy.length > 0) {
      verifyBox.classList.remove('d-none');
      verifyRows.innerHTML = db.piggy.map(acc => `
        <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
          <div><strong>${acc.name}</strong> <small style="color:var(--text-muted);">(${formatIbanStr(acc.iban) || 'brak IBAN'})</small></div>
          <div style="width:150px;">
            <input type="text" class="form-control form-control-sm text-end verify-acc-input" data-acc-id="${acc.id}" value="${fmt(acc.balance)}" onfocus="clearZeroOnFocus(this)" onblur="formatBlurAmount(this)" oninput="formatInputThousands(this)" required>
          </div>
        </div>
      `).join('');
    } else {
      verifyBox.classList.add('d-none');
      verifyRows.innerHTML = '';
    }
  }
  const catNames = { osobiste: 'Osobiste', firmowe: 'Firmowe', oszczednosciowe: 'Oszczędnościowe', maklerskie: 'Maklerskie' };
  const tbody = document.getElementById('piggy-modal-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  db.piggy.forEach(acc => {
    const catLbl = catNames[acc.category] || 'Firmowe';
    tbody.innerHTML += `<tr><td><span class="badge bg-secondary">${catLbl}</span></td><td><strong>${acc.name}</strong></td><td class="font-monospace text-nowrap">${formatIbanStr(acc.iban) || '-'}</td><td class="text-end text-nowrap"><strong>${fmt(acc.balance)} PLN</strong></td><td><button class="act-btn act-del" onclick="removePiggy(${acc.id})"><i class="bi bi-trash"></i></button></td></tr>`;
  });
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function confirmSaldoCheck(e) {
  if (e) e.preventDefault();
  const inputs = document.querySelectorAll('.verify-acc-input');
  if (inputs.length > 0) {
    inputs.forEach(inp => {
      const id = Number(inp.getAttribute('data-acc-id'));
      const acc = db.piggy.find(a => a.id === id);
      if (acc) acc.balance = parseNum(inp.value);
    });
  }
  const sums = { osobiste: 0, firmowe: 0, oszczednosciowe: 0, maklerskie: 0 };
  db.piggy.forEach(acc => {
    const cat = acc.category || 'firmowe';
    if (sums[cat] !== undefined) sums[cat] += Number(acc.balance) || 0;
  });
  const { opsDiff } = calculateGlobalSaldo();
  sums.firmowe += opsDiff;
  const todayStr = new Date().toISOString().slice(0, 10);
  if (!db.balanceHistory) db.balanceHistory = [];
  db.balanceHistory.push({ date: todayStr, osobiste: sums.osobiste, firmowe: sums.firmowe, oszczednosciowe: sums.oszczednosciowe, maklerskie: sums.maklerskie });
  db.lastSaldoCheck = todayStr;
  saveDB(); renderAll(); showFloatingAlerts();
  createToast("Sukces!", "Zaktualizowano i potwierdzono stany wszystkich kont bankowych.", "success");
}

function addPiggyAccount(e) {
  e.preventDefault();
  const category = document.getElementById('pg-category').value;
  const name = document.getElementById('pg-name').value;
  const iban = formatIbanStr(document.getElementById('pg-iban').value);
  const balance = parseNum(document.getElementById('pg-balance').value);
  db.piggy.push({ id: Date.now(), category, name, iban, balance });
  document.getElementById('pg-name').value = '';
  document.getElementById('pg-iban').value = '';
  document.getElementById('pg-balance').value = '0,00';
  saveDB(); renderAll();
}

function removePiggy(id) {
  if (confirm("Usunąć to konto?")) { db.piggy = db.piggy.filter(x => x.id !== id); saveDB(); renderAll(); }
}

function renderVendorsDatalist() {
  const dl = document.getElementById('vendors-datalist');
  if (!dl) return;
  const uniqueNames = [...new Set(db.expenses.map(x => x.nazwa).filter(Boolean))];
  dl.innerHTML = uniqueNames.map(n => `<option value="${n}">`).join('');
}

function handleTypeChange() {
  const rodzaj = document.getElementById('ex-rodzaj').value;
  const numerInput = document.getElementById('ex-numer');
  const ksieSelect = document.getElementById('ex-ksiegowosc');
  const okresInput = document.getElementById('ex-okres');
  const today = new Date();

  if (rodzaj === 'PODATEK / ZUS') {
    okresInput.value = getPrevMonthStr(today);
    ksieSelect.value = 'TAK'; numerInput.disabled = false; numerInput.required = false;
  } else if (rodzaj === 'INNE - WŁASNE') {
    okresInput.value = today.toISOString().slice(0, 7);
    ksieSelect.value = 'ND'; numerInput.value = ''; numerInput.disabled = true; numerInput.required = false;
  } else if (rodzaj === 'FV - PRZYCHÓD') {
    okresInput.value = today.toISOString().slice(0, 7);
    ksieSelect.value = 'TAK'; numerInput.disabled = false; numerInput.required = true;
  } else {
    okresInput.value = today.toISOString().slice(0, 7);
    ksieSelect.value = 'NIE'; numerInput.disabled = false; numerInput.required = true;
  }
}

function handleCountryChange() {
  const countryName = document.getElementById('ex-kraj').value;
  const found = COUNTRIES.find(c => c.name === countryName);
  const cur = found ? found.cur : 'PLN';
  document.getElementById('ex-wal').value = cur;
  const plnInput = document.getElementById('ex-kwota-pln');
  const provInput = document.getElementById('ex-prowizja');

  if (cur === 'PLN') {
    plnInput.value = '0,00'; provInput.value = '0,00';
    plnInput.disabled = true; provInput.disabled = true; plnInput.required = false;
  } else {
    plnInput.disabled = false; provInput.disabled = false; plnInput.required = true;
    if (!plnInput.value) plnInput.value = '0,00';
    if (!provInput.value) provInput.value = '0,00';
  }
  handleAmountInput();
}

function handleAmountInput() {
  const wal = document.getElementById('ex-wal').value;
  const kwota = parseNum(document.getElementById('ex-kwota').value);
  if (wal === 'PLN') document.getElementById('ex-suma').value = fmt(kwota);
  else calcTotalRow();
}

function calcTotalRow() {
  const wal = document.getElementById('ex-wal').value;
  if (wal === 'PLN') { handleAmountInput(); return; }
  document.getElementById('ex-suma').value = fmt(parseNum(document.getElementById('ex-kwota-pln').value) + parseNum(document.getElementById('ex-prowizja').value));
}

function resetExpenseForm() {
  const today = new Date();
  document.getElementById('expense-form').reset();
  document.getElementById('ex-edit-id').value = '';
  document.getElementById('ex-termin').value = today.toISOString().slice(0, 10);
  document.getElementById('ex-kraj').value = 'Polska';
  document.getElementById('ex-kwota').value = '0,00';
  document.getElementById('ex-kwota-pln').value = '0,00';
  document.getElementById('ex-prowizja').value = '0,00';
  document.getElementById('ex-suma').value = '0,00';
  document.getElementById('ex-fixed').checked = false;
  document.getElementById('form-title').innerText = 'Dodaj nowy wpis';
  handleTypeChange(); handleCountryChange();
}
function saveExpenseForm(e) {
  e.preventDefault();
  const editId = document.getElementById('ex-edit-id').value;
  const wal = document.getElementById('ex-wal').value;
  const kwota = parseNum(document.getElementById('ex-kwota').value);
  const kwotaPln = wal === 'PLN' ? 0 : parseNum(document.getElementById('ex-kwota-pln').value);
  const prowizja = wal === 'PLN' ? 0 : parseNum(document.getElementById('ex-prowizja').value);
  const suma = wal === 'PLN' ? kwota : (kwotaPln + prowizja);
  const termin = document.getElementById('ex-termin').value;
  const isFixedChecked = document.getElementById('ex-fixed').checked;

  const record = {
    id: editId ? Number(editId) : Date.now(),
    rodzaj: document.getElementById('ex-rodzaj').value,
    okres: document.getElementById('ex-okres').value,
    termin, dataZaplaty: document.getElementById('ex-data-zaplaty').value,
    nazwa: document.getElementById('ex-nazwa').value.trim(),
    numer: document.getElementById('ex-numer').disabled ? '-' : document.getElementById('ex-numer').value.trim(),
    kraj: document.getElementById('ex-kraj').value,
    kwota, wal, kwotaPln, prowizja, suma,
    ksiegowosc: document.getElementById('ex-ksiegowosc').value,
    seg: document.getElementById('ex-seg').value,
    forma: "KARTA", isFixed: isFixedChecked
  };

  if (editId) {
    const idx = db.expenses.findIndex(x => x.id === Number(editId));
    if (idx !== -1) { record.forma = db.expenses[idx].forma || "KARTA"; db.expenses[idx] = record; }
  } else {
    db.expenses.push(record);
    if (isFixedChecked) {
      const dayNum = parseInt(termin.split('-')[2], 10) || 10;
      db.fixedCosts.push({
        id: Date.now() + 5, day: dayNum, rodzaj: record.rodzaj, nazwa: record.nazwa,
        kraj: record.kraj, kwota: record.kwota, wal: record.wal, kwotaPln: record.kwotaPln,
        prowizja: record.prowizja, suma: record.suma, ksiegowosc: record.ksiegowosc, seg: record.seg
      });
    }
  }
  saveDB();
  const modalInstance = bootstrap.Modal.getInstance(document.getElementById('expenseModal'));
  if (modalInstance) modalInstance.hide();
  resetExpenseForm(); renderAll(); showFloatingAlerts();
}
function editExpense(id) {
  const item = db.expenses.find(x => x.id === id);
  if (!item) return;
  document.getElementById('ex-edit-id').value = item.id;
  document.getElementById('ex-rodzaj').value = item.rodzaj;
  handleTypeChange();
  document.getElementById('ex-okres').value = item.okres;
  document.getElementById('ex-termin').value = item.termin;
  document.getElementById('ex-data-zaplaty').value = item.dataZaplaty || '';
  document.getElementById('ex-nazwa').value = item.nazwa;
  if (!document.getElementById('ex-numer').disabled) document.getElementById('ex-numer').value = item.numer === '-' ? '' : item.numer;
  document.getElementById('ex-kraj').value = item.kraj;
  handleCountryChange();
  document.getElementById('ex-kwota').value = fmt(item.kwota);
  if (item.wal !== 'PLN') {
    document.getElementById('ex-kwota-pln').value = fmt(item.kwotaPln);
    document.getElementById('ex-prowizja').value = fmt(item.prowizja);
  }
  document.getElementById('ex-suma').value = fmt(item.suma);
  document.getElementById('ex-ksiegowosc').value = item.ksiegowosc;
  document.getElementById('ex-seg').value = item.seg;
  document.getElementById('ex-fixed').checked = !!item.isFixed;
  document.getElementById('form-title').innerText = `Edycja wpisu: ${item.nazwa}`;
  new bootstrap.Modal(document.getElementById('expenseModal')).show();
}

function markAsDelivered(id) {
  const item = db.expenses.find(x => x.id === id);
  if (item && item.ksiegowosc === 'NIE') { item.ksiegowosc = 'TAK'; saveDB(); renderAll(); showFloatingAlerts(); }
}
function toggleSegStatus(id) {
  const item = db.expenses.find(x => x.id === id);
  if (item) { item.seg = item.seg === 'TAK' ? 'NIE' : 'TAK'; saveDB(); renderAll(); }
}
function quickPay(id) {
  const item = db.expenses.find(x => x.id === id);
  if (!item) return;
  const d = prompt("Podaj datę przelewu (RRRR-MM-DD):", new Date().toISOString().slice(0, 10));
  if (d) { item.dataZaplaty = d; saveDB(); renderAll(); showFloatingAlerts(); }
}
function deleteExpense(id) {
  if (confirm("Usunąć ten wpis?")) { db.expenses = db.expenses.filter(x => x.id !== id); saveDB(); renderAll(); showFloatingAlerts(); }
}
function isDuplicateDoc(item) {
  if (!item.numer || item.numer === '-') return false;
  return db.expenses.filter(x => x.nazwa.toLowerCase() === item.nazwa.toLowerCase() && x.numer.toLowerCase() === item.numer.toLowerCase()).length > 1;
}
function hasFixedBadge(item) {
  if (item.isFixed) return true;
  return db.fixedCosts.some(fc => fc.nazwa.toLowerCase() === item.nazwa.toLowerCase() && fc.rodzaj === item.rodzaj);
}
function renderActionButtons(id, showPay = false) {
  const firstBtn = showPay
    ? `<button class="act-btn" title="Oznacz jako opłacone" onclick="quickPay(${id})"><i class="bi bi-check-circle"></i></button>`
    : `<button class="act-btn" title="Podgląd / Edytuj" onclick="editExpense(${id})"><i class="bi bi-eye"></i></button>`;
  return `<div class="action-group">${firstBtn}<button class="act-btn act-edit" title="Edytuj" onclick="editExpense(${id})"><i class="bi bi-pencil"></i></button><button class="act-btn act-del" title="Usuń" onclick="deleteExpense(${id})"><i class="bi bi-trash"></i></button></div>`;
}

function renderTables() {
  const filterOkres = document.getElementById('filter-okres')?.value || '';
  const searchTxt = (document.getElementById('filter-search')?.value || '').toLowerCase();
  const unpaidCard = document.getElementById('unpaid-card');
  const unpaidBody = document.getElementById('unpaid-table-body');
  const paidBody = document.getElementById('paid-table-body');
  if (!unpaidBody || !paidBody) return;
  unpaidBody.innerHTML = ''; paidBody.innerHTML = '';

  const { piggyInit } = calculateGlobalSaldo();
  const unpaid = db.expenses.filter(x => !x.dataZaplaty).sort((a, b) => (a.termin || '').localeCompare(b.termin || ''));
  unpaidCard.classList.toggle('d-none', unpaid.length === 0);

  unpaid.forEach((item, idx) => {
    const dup = isDuplicateDoc(item);
    const ksieBadge = item.ksiegowosc === 'NIE' ? `<span class="badge bg-danger" style="cursor:pointer;" onclick="markAsDelivered(${item.id})">NIE</span>` : `<span class="badge ${item.ksiegowosc === 'TAK' ? 'bg-success' : 'bg-secondary'}">${item.ksiegowosc}</span>`;
    const segBadge = `<span class="badge ${item.seg === 'TAK' ? 'bg-info' : 'bg-secondary'}" style="cursor:pointer;" onclick="toggleSegStatus(${item.id})">${item.seg === 'TAK' ? 'Tak' : 'Nie'}</span>`;
    const fixedIcon = hasFixedBadge(item) ? `<i class="bi bi-arrow-repeat fixed-cycle-icon" title="Koszt stały"></i>` : '';
    const dupBadge = dup ? `<span class="badge bg-danger ms-1">DUPLIKAT</span>` : '';
    const typeClass = item.rodzaj === 'FV - PRZYCHÓD' ? 'bg-success' : (item.rodzaj === 'PODATEK / ZUS' ? 'bg-primary' : 'bg-secondary');

    unpaidBody.innerHTML += `<tr class="${dup ? 'table-danger' : ''}"><td>${idx + 1}</td><td>${item.okres}</td><td><strong>${item.termin}</strong></td><td><span class="badge ${typeClass}">${item.rodzaj}</span></td><td><strong>${item.nazwa}</strong>${fixedIcon}${dupBadge}</td><td>${item.numer || '-'}</td><td>${item.kraj}</td><td class="text-end">${fmt(item.kwota)}</td><td>${item.wal}</td><td>${ksieBadge}</td><td>-</td><td class="text-end">${fmt(item.kwotaPln)}</td><td class="text-end">${fmt(item.prowizja)}</td><td class="text-end"><strong>${fmt(item.suma)}</strong></td><td>${segBadge}</td><td>${renderActionButtons(item.id, true)}</td></tr>`;
  });
  const paidAll = db.expenses.filter(x => x.dataZaplaty).sort((a, b) => a.dataZaplaty.localeCompare(b.dataZaplaty) || a.id - b.id);
  let runningSaldo = piggyInit, paidLp = 1;

  paidAll.forEach(item => {
    if (item.rodzaj === 'FV - PRZYCHÓD') runningSaldo += item.suma;
    else runningSaldo -= item.suma;
    if (filterOkres && item.okres !== filterOkres) return;
    if (searchTxt && !`${item.nazwa} ${item.numer} ${item.rodzaj}`.toLowerCase().includes(searchTxt)) return;

    const dup = isDuplicateDoc(item);
    const ksieBadge = item.ksiegowosc === 'NIE' ? `<span class="badge bg-danger" style="cursor:pointer;" onclick="markAsDelivered(${item.id})">NIE</span>` : `<span class="badge ${item.ksiegowosc === 'TAK' ? 'bg-success' : 'bg-secondary'}">${item.ksiegowosc}</span>`;
    const segBadge = `<span class="badge ${item.seg === 'TAK' ? 'bg-info' : 'bg-secondary'}" style="cursor:pointer;" onclick="toggleSegStatus(${item.id})">${item.seg === 'TAK' ? 'Tak' : 'Nie'}</span>`;
    const fixedIcon = hasFixedBadge(item) ? `<i class="bi bi-arrow-repeat fixed-cycle-icon" title="Koszt stały"></i>` : '';
    const dupBadge = dup ? `<span class="badge bg-danger ms-1">DUPLIKAT</span>` : '';
    const typeClass = item.rodzaj === 'FV - PRZYCHÓD' ? 'bg-success' : (item.rodzaj === 'PODATEK / ZUS' ? 'bg-primary' : 'bg-secondary');
    const sign = item.rodzaj === 'FV - PRZYCHÓD' ? '+' : '-';
    const amountColor = item.rodzaj === 'FV - PRZYCHÓD' ? 'bal-pos' : 'bal-neg';

    paidBody.innerHTML += `<tr class="${dup ? 'table-danger' : ''}"><td>${paidLp++}</td><td>${item.okres}</td><td>${item.termin}</td><td><span class="badge ${typeClass}">${item.rodzaj}</span></td><td>${item.nazwa}${fixedIcon}${dupBadge}</td><td>${item.numer || '-'}</td><td>${item.kraj}</td><td class="text-end">${fmt(item.kwota)}</td><td>${item.wal}</td><td>${ksieBadge}</td><td><strong>${item.dataZaplaty}</strong></td><td class="text-end">${fmt(item.kwotaPln)}</td><td class="text-end">${fmt(item.prowizja)}</td><td class="text-end ${amountColor}">${sign}${fmt(item.suma)}</td><td class="text-end"><strong>${fmt(runningSaldo)} PLN</strong></td><td>${segBadge}</td><td>${renderActionButtons(item.id, false)}</td></tr>`;
  });
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function renderPDFReport() {
  const container = document.getElementById('pdf-accordion-list');
  if (!container) return;
  container.innerHTML = '';

  const segItems = db.expenses.filter(x => x.seg === 'TAK');
  const periods = [...new Set(segItems.map(x => x.okres).filter(Boolean))].sort().reverse();

  if (periods.length === 0) {
    container.innerHTML = '<div class="text-center p-4" style="color:var(--text-muted);">Brak pozycji oznaczonych jako SEG = Tak.</div>';
    return;
  }

  periods.forEach(okres => {
    const [y, m] = okres.split('-');
    const monthTitle = `${MONTHS_PL[parseInt(m, 10) - 1] || m} ${y}`;
    const list = segItems.filter(x => x.okres === okres).sort((a, b) => (a.dataZaplaty || a.termin || '').localeCompare(b.dataZaplaty || b.termin || ''));
    let sumTotal = 0;

    const rowsHtml = list.map((item, i) => {
      const dateVal = item.dataZaplaty || item.termin;
      const kwotaBVal = item.wal === 'PLN' ? 0 : item.kwotaPln;
      const prowizjaCVal = item.wal === 'PLN' ? 0 : item.prowizja;
      const formaVal = item.forma || 'KARTA';
      sumTotal += item.suma;
      return `<tr><td>${i + 1}.</td><td>${dateVal}</td><td>${item.nazwa}</td><td>${item.kraj}</td><td class="text-end">${fmt(item.kwota)}</td><td>${item.wal}</td><td class="text-end">${fmt(kwotaBVal)} PLN</td><td class="text-end">${fmt(prowizjaCVal)} PLN</td><td class="text-end"><strong>${fmt(item.suma)} PLN</strong></td><td><select class="form-select form-select-sm no-print py-0" onchange="updateItemForma(${item.id}, this.value)"><option value="KARTA" ${formaVal === 'KARTA' ? 'selected' : ''}>KARTA</option><option value="PRZELEW" ${formaVal === 'PRZELEW' ? 'selected' : ''}>PRZELEW</option><option value="GOTÓWKA" ${formaVal === 'GOTÓWKA' ? 'selected' : ''}>GOTÓWKA</option></select><span class="d-none d-print-inline">${formaVal}</span></td></tr>`;
    }).join('');

    container.innerHTML += `
      <div class="acc-item-box" id="pdf-block-${okres}">
        <div class="acc-month-row no-print" onclick="togglePdfMonth('${okres}')">
          <div class="d-flex align-items-center gap-3">
            <i class="bi bi-chevron-down" id="chev-${okres}" style="transform:rotate(-90deg); transition:0.2s;"></i>
            <div><strong>${monthTitle}</strong></div>
          </div>
          <div class="d-flex align-items-center gap-3">
            <strong>${fmt(sumTotal)} PLN</strong>
            <button class="circle-btn" title="Pobierz / Drukuj PDF dla ${monthTitle}" onclick="event.stopPropagation(); printSingleMonthPDF('${okres}')"><i class="bi bi-download"></i></button>
          </div>
        </div>
        <div id="pdf-body-${okres}" style="display:none;" class="acc-item-body">
          <div class="d-none d-print-block text-center mb-3"><h2 class="fw-bold mb-0">ZESTAWIENIE KOSZTÓW</h2><div>${monthTitle}</div></div>
          <div class="table-responsive">
            <table class="table table-sm table-hover align-middle mb-0 text-nowrap">
              <thead class="table-dark"><tr><th>Lp.</th><th>DATA</th><th>NAZWA</th><th>KRAJ</th><th class="text-end">RACH [A]</th><th>WAL</th><th class="text-end">KWOTA [B]</th><th class="text-end">PROWIZJA [C]</th><th class="text-end">SUMA</th><th>FORMA</th></tr></thead>
              <tbody>${rowsHtml}</tbody>
              <tfoot><tr class="pdf-razem-row"><td colspan="8" class="text-end pe-3">RAZEM:</td><td class="text-end">${fmt(sumTotal)} PLN</td><td></td></tr></tfoot>
            </table>
          </div>
        </div>
      </div>`;
  });
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function togglePdfMonth(okres) {
  const block = document.getElementById(`pdf-block-${okres}`);
  const body = document.getElementById(`pdf-body-${okres}`);
  const chev = document.getElementById(`chev-${okres}`);
  if (!body) return;
  const hidden = body.style.display === 'none';
  body.style.display = hidden ? 'block' : 'none';
  if (block) block.classList.toggle('expanded', hidden);
  if (chev) chev.style.transform = hidden ? 'rotate(0deg)' : 'rotate(-90deg)';
}
function printSingleMonthPDF(okres) {
  document.querySelectorAll('[id^="pdf-block-"]').forEach(el => el.classList.add('no-print'));
  const target = document.getElementById(`pdf-block-${okres}`);
  const body = document.getElementById(`pdf-body-${okres}`);
  if (target && body) {
    target.classList.remove('no-print');
    body.style.display = 'block';
    const oldTitle = document.title;
    document.title = formatFileName(db.settings.pdfName, okres);
    window.print();
    document.title = oldTitle;
  }
  document.querySelectorAll('[id^="pdf-block-"]').forEach(el => el.classList.remove('no-print'));
}

function updateItemForma(id, val) {
  const item = db.expenses.find(x => x.id === id);
  if (item) { item.forma = val; saveDB(); renderPDFReport(); }
}

function renderFixedCosts() {
  const tbody = document.getElementById('fixed-costs-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  db.fixedCosts.forEach(fc => {
    tbody.innerHTML += `<tr><td>${fc.day}. dzień m-ca</td><td>${fc.rodzaj}</td><td><strong>${fc.nazwa}</strong></td><td>${fc.kraj}</td><td class="text-end">${fmt(fc.suma)}</td><td>${fc.wal}</td><td>${fc.ksiegowosc}</td><td>${fc.seg}</td><td><button class="act-btn act-del" onclick="deleteFixedCost(${fc.id})"><i class="bi bi-trash"></i></button></td></tr>`;
  });
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function deleteFixedCost(id) {
  if (confirm("Usunąć szablon kosztu stałego?")) { db.fixedCosts = db.fixedCosts.filter(x => x.id !== id); saveDB(); renderFixedCosts(); }
}
