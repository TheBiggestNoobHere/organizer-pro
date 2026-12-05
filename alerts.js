function runMonthlyAutomations() {
  const today = new Date();
  const curMonth = today.toISOString().slice(0, 7);
  let changed = false;

  if (db.lastAutoTaxMonth !== curMonth) {
    generateMonthlyTaxesForMonth(curMonth, false);
    db.lastAutoTaxMonth = curMonth;
    changed = true;
  }
  if (db.lastAutoFixedMonth !== curMonth) {
    generateFixedCostsForMonth(curMonth, false);
    db.lastAutoFixedMonth = curMonth;
    changed = true;
  }
  if (changed) saveDB();
}

function generateMonthlyTaxesForMonth(curMonth, notify = false) {
  const [yStr, mStr] = curMonth.split('-');
  const prevOkres = getPrevMonthStr(new Date(Number(yStr), Number(mStr) - 1, 1));
  const [prevY, prevM] = prevOkres.split('-');
  const prevYY = prevY.slice(2);

  const taxes = [
    { nazwa: "ZUS CHRZANÓW", numer: `${prevM}/${prevY}`, termin: `${curMonth}-20` },
    { nazwa: "US CHRZANÓW", numer: `${prevYY}M${prevM}/SFP/PIT-5L`, termin: `${curMonth}-20` },
    { nazwa: "US CHRZANÓW", numer: `${prevYY}M${prevM}/SFP/VAT-7`, termin: `${curMonth}-25` }
  ];
  let added = 0;
  taxes.forEach((t, i) => {
    const exists = db.expenses.some(x => x.okres === prevOkres && x.numer === t.numer);
    if (!exists) {
      db.expenses.push({
        id: Date.now() + i + 100, rodzaj: "PODATEK / ZUS", okres: prevOkres, termin: t.termin,
        dataZaplaty: "", nazwa: t.nazwa, numer: t.numer, kraj: "Polska",
        kwota: 0, wal: "PLN", kwotaPln: 0, prowizja: 0, suma: 0,
        ksiegowosc: "TAK", seg: "NIE", forma: "PRZELEW", isFixed: true
      });
      added++;
    }
  });
  if (notify) {
    saveDB(); renderAll();
    createToast("Sukces!", added > 0 ? `Wygenerowano ${added} deklaracji podatkowych.` : "Deklaracje za ten okres już istnieją.", "success");
  }
}

function forceAddMonthlyTaxes() {
  generateMonthlyTaxesForMonth(new Date().toISOString().slice(0, 7), true);
}
function generateFixedCostsForMonth(curMonth, notify = false) {
  let added = 0;
  db.fixedCosts.forEach((fc, idx) => {
    const dayStr = String(fc.day || 10).padStart(2, '0');
    const exists = db.expenses.some(x => x.okres === curMonth && x.nazwa === fc.nazwa && x.rodzaj === fc.rodzaj);
    if (!exists) {
      db.expenses.push({
        id: Date.now() + idx + 500, rodzaj: fc.rodzaj, okres: curMonth, termin: `${curMonth}-${dayStr}`,
        dataZaplaty: "", nazwa: fc.nazwa, numer: "-", kraj: fc.kraj || "Polska",
        kwota: fc.kwota, wal: fc.wal || "PLN", kwotaPln: fc.kwotaPln || 0, prowizja: fc.prowizja || 0,
        suma: fc.suma, ksiegowosc: fc.ksiegowosc || "NIE", seg: fc.seg || "NIE", forma: "KARTA", isFixed: true
      });
      added++;
    }
  });
  if (notify) {
    saveDB(); renderAll();
    createToast("Sukces!", added > 0 ? `Dodano ${added} pozycji z szablonów stałych.` : "Wszystkie koszty stałe za ten miesiąc są już dodane.", "success");
  }
}

function needsSaldoVerification() {
  if (db.piggy.length === 0) return false;
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  if (!db.lastSaldoCheck) return true;
  if (today.getDate() === 1 && db.lastSaldoCheck !== todayStr) return true;
  const t0 = new Date(todayStr);
  const t1 = new Date(db.lastSaldoCheck);
  const diffDays = Math.floor((t0 - t1) / (1000 * 60 * 60 * 24));
  return diffDays >= 14;
}

function createToast(title, msg, type = "warning") {
  const stack = document.getElementById('alert-stack-container');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `alert alert-${type} alert-dismissible fade show`;
  el.innerHTML = `<div class="d-flex align-items-center justify-content-between w-100"><div><strong>${title}</strong> ${msg}</div><button type="button" class="btn-close" onclick="this.closest('.alert').remove()"></button></div>`;
  stack.appendChild(el);
  if (typeof renderBootstrapIcons === 'function') renderBootstrapIcons();
}

function showFloatingAlerts() {
  const stack = document.getElementById('alert-stack-container');
  if (!stack) return;
  stack.innerHTML = '';

  const todayStr = new Date().toISOString().slice(0, 10);

  if (needsSaldoVerification()) {
    createToast(
      "Weryfikacja salda:",
      "Wymagane potwierdzenie aktualnego stanu wszystkich kont bankowych (1. dzień miesiąca lub minęło 14 dni).",
      "info"
    );
  }

  if (typeof calculateCountryLimits === 'function') {
    const limits = calculateCountryLimits();
    Object.keys(limits).forEach(country => {
      if (country === 'Polska') return;
      const st = limits[country];
      if (st.hasActiveDelegation && st.remaining <= 15) {
        createToast(
          "Uwaga (limit dni):",
          `W kraju <b>${country}</b> pozostało tylko <b>${st.remaining} dni</b> do limitu rezydencji podatkowej!`,
          "danger"
        );
      }
    });
  }

  db.delRegistry.forEach(d => {
    if (d.isClosed && !d.isSettled && d.endDate && todayStr > d.endDate) {
      createToast(
        "Rozliczenie delegacji:",
        `Delegacja <b>${d.code}</b> zakończyła się (${d.endDate}). Wpisz kursy walut z 13 dni roboczych.`,
        "warning"
      );
    }
  });

  const missingDocs = db.expenses.filter(x => x.ksiegowosc === 'NIE' && x.dataZaplaty);
  if (missingDocs.length > 0) {
    createToast(
      "Brak dokumentów (@):",
      `Masz <b>${missingDocs.length}</b> opłaconych pozycji bez dostarczonego dokumentu do księgowości.`,
      "warning"
    );
  }

  const overdue = db.expenses.filter(x => !x.dataZaplaty && x.termin && x.termin < todayStr);
  if (overdue.length > 0) {
    createToast(
      "Przeterminowane płatności:",
      `Liczba nieopłaconych dokumentów po terminie: <b>${overdue.length}</b>.`,
      "danger"
    );
  }
}
