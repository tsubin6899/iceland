(function () {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const money = value => `$${Number(value).toLocaleString('zh-TW', {maximumFractionDigits: 0})}`;
  const unitsFor = base => ['dated', 'unknown', 'prep', 'travel'].flatMap(key => base.paymentSchedule[key]);

  function calculate(base, states) {
    const result = clone(base);
    const units = unitsFor(base);
    const ids = new Set();
    for (const unit of units) {
      if (!unit.id || ids.has(unit.id)) throw new Error('Duplicate payment identifier');
      ids.add(unit.id);
      if (states[unit.id] !== true) continue;
      if (unit.category === '住宿（待付）') {
        const pending = result.categories.find(row => row.category === '住宿（待付）');
        const paid = result.categories.find(row => row.category === '住宿（已付）');
        pending.amount -= unit.personal;
        paid.amount += unit.personal;
        paid.note = '含訂單原已付住宿與時程表勾選已付的住宿，依預算均分金額轉列。';
        if (pending.amount < 0) throw new Error('Lodging payments exceed budget');
      } else {
        const row = result.categories.find(row => row.category === unit.category);
        if (!row) throw new Error('Unknown payment category');
        row.status = '已付款';
        row.note = `已勾選整項結清，按預算金額轉列；實際金額另見收據與分帳。${row.note.replace('預估未付款', '原預算')}`;
      }
    }
    for (const row of result.categories) row.amountDisplay = money(row.amount);
    result.personalBreakdown = clone(result.categories);
    const tags = {};
    for (const row of result.categories) for (const tag of row.tags || ['其他']) tags[tag] = (tags[tag] || 0) + row.amount;
    result.categoryBreakdown = Object.entries(tags).sort((a,b) => b[1]-a[1]).map(([category, amount]) => ({category, amount, amountDisplay: money(amount)}));
    result.paymentGroups = ['已付款', '已預訂未付款', '未預訂未付款'].map((label, index) => {
      const items = result.categories.filter(row => row.status === label);
      const amount = items.reduce((sum,row) => sum + row.amount, 0);
      const field = ['paidPersonalTotal', 'bookedUnpaidPersonalTotal', 'plannedUnpaidPersonalTotal'][index];
      result[field] = amount;
      result[field+'Display'] = money(amount);
      return {label, items, amount, personalAmount: amount, amountDisplay: money(amount), personalAmountDisplay: money(amount)};
    });
    const total = result.categories.reduce((sum,row) => sum + row.amount, 0);
    if (total !== base.personalTotal) throw new Error('Payment status changed total budget');
    const n = result.participantCount;
    const b = result.budgetOverview;
    b.paidPersonal = result.paidPersonalTotal;
    b.paid = b.paidPersonal*n;
    b.bookedPersonal = result.bookedUnpaidPersonalTotal;
    b.booked = b.bookedPersonal*n;
    b.plannedPersonal = result.plannedUnpaidPersonalTotal;
    b.planned = b.plannedPersonal*n;
    b.pendingPersonal = b.bookedPersonal+b.plannedPersonal;
    b.pending = b.pendingPersonal*n;
    b.remainingPersonalWithReserve = b.pendingPersonal+b.reservePersonal;
    b.remainingWithReserve = b.pending+b.reserve;
    return result;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {calculate, unitsFor};
    return;
  }
  const trip = window.ICELAND_DATA?.trip;
  const panel = document.querySelector('.payment-schedule');
  if (!trip?.expenses?.paymentSchedule || !panel) return;
  const base = clone(trip.expenses);
  const units = unitsFor(base);
  const known = new Set(units.map(unit => unit.id));
  const settings = window.TRIP_EXPENSE_FIREBASE || {};
  let code;
  try { code = localStorage.getItem('iceland-expense-trip-code') || settings.tripCode; } catch (_) { code = settings.tripCode; }
  code = String(code || 'LOCAL').trim().replace(/[\/#?[\]]/g, '-').toUpperCase().slice(0,40);
  const key = 'iceland-payment-status-v1:' + code;
  let values = {}, pending = {}, collection = null, unsubscribe = null;
  let ready = false, failed = false, storageOK = true, serial = 0;
  const inflight = new Set();
  const statusNode = document.querySelector('#paymentSyncStatus');
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
  const validValues = raw => Object.fromEntries(Object.entries(raw || {}).filter(([id,value]) => known.has(id) && typeof value === 'boolean'));
  function read() {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}');
      values = validValues(stored.values);
      pending = Object.fromEntries(Object.entries(stored.pending || {}).filter(([id,row]) => known.has(id) && row && typeof row.paid === 'boolean' && typeof row.token === 'string'));
      for (const [id,row] of Object.entries(pending)) values[id] = row.paid;
    } catch (_) { values = {}; pending = {}; storageOK = false; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify({values, pending})); storageOK = true; }
    catch (_) { storageOK = false; }
  }
  function status() {
    let text;
    if (!storageOK) text = '本機儲存不可用；尚未同步的變更可能在關閉後遺失。';
    else if (!settings.enabled || !window.firebase) text = '本機模式：勾選已保存於此瀏覽器；目前未連接同行雲端。';
    else if (failed) text = '雲端同步未完成，勾選暫存本機。請檢查連線後按「重新同步」。';
    else if (Object.keys(pending).length || navigator.onLine === false) text = '勾選已暫存本機，等待雲端同步；請保留此瀏覽器資料。';
    else if (ready) text = '付款狀態已與同旅行代碼的同行友人同步。';
    else text = '正在連接付款狀態；先顯示本機保存內容。';
    statusNode.textContent = text;
  }
  function render() {
    const view = calculate(base, values);
    Object.assign(trip.expenses, view);
    for (const unit of units) {
      const checkbox = panel.querySelector(`[data-payment-id="${unit.id}"]`);
      if (!checkbox) continue;
      const paid = values[unit.id] === true;
      checkbox.checked = paid;
      checkbox.closest('tr').classList.toggle('payment-row--paid', paid);
      checkbox.nextElementSibling.textContent = paid ? '已付款' : '勾選已付款';
      const method = checkbox.closest('tr').querySelector('[data-payment-method]');
      method.textContent = paid ? '已付款（依勾選，按預算轉列）' : unit.method;
    }
    const live = ['liveExpenseTotal','liveExpenseCount'].map(id => [id, document.getElementById(id)?.textContent]);
    renderExpenses();
    for (const [id,text] of live) if (text != null) document.getElementById(id).textContent = text;
    document.querySelector('#expenseSource').textContent = '付款進度依訂單基準與時程表勾選更新；金額沿用預算，實際分帳帳本另列，不自動新增分帳或執行付款。';
    const b = view.budgetOverview;
    const rows = {base:[b.total,b.personal],paid:[b.paid,b.paidPersonal],pending:[b.pending,b.pendingPersonal],reserve:[b.reserve,b.reservePersonal],grand:[b.totalWithReserve,b.personalWithReserve],remaining:[b.remainingWithReserve,b.remainingPersonalWithReserve]};
    for (const [kind,amounts] of Object.entries(rows)) {
      document.querySelectorAll(`.budget-overview__${kind} td`).forEach((node,index) => node.textContent = 'NT'+money(amounts[index]));
    }
    document.querySelector('[data-payment-breakdown]').textContent = `待付款包含：已預訂未付 六人 NT${money(b.booked)}／每人 NT${money(b.bookedPersonal)}；未預訂及估算項目 六人 NT${money(b.planned)}／每人 NT${money(b.plannedPersonal)}。`;
    document.querySelector('.budget-overview__breakdown tbody').innerHTML = view.categories.map(row => `<tr><th scope="row">${escape(row.category)}</th><td>${escape(row.status)}</td><td>NT${money(row.amount*view.participantCount)}</td><td>NT${money(row.amount)}</td></tr>`).join('');
    const paidStat = document.querySelector('#stats .stat--paid');
    paidStat.querySelector('strong').textContent = money(b.paid);
    paidStat.querySelector('small').textContent = `${(b.paid/b.total*100).toFixed(1)}% 已完成付款`;
    const dueStat = document.querySelector('#stats .stat--due');
    dueStat.querySelector('strong').textContent = money(b.pending);
    dueStat.querySelector('small').textContent = `每人約 ${money(b.pendingPersonal)}`;
    document.querySelector('#paymentMarkedCount').textContent = `本表 ${units.filter(unit => values[unit.id] === true).length}／${units.length} 項已勾選付款；可取消勾選更正。`;
    status();
  }
  function flush() {
    if (!collection || !ready || navigator.onLine === false) return;
    for (const [id,row] of Object.entries(pending)) {
      if (inflight.has(id)) continue;
      inflight.add(id);
      const token = row.token;
      collection.doc(id).set({paid:row.paid,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()}, {merge:true}).then(() => {
        if (pending[id]?.token === token) delete pending[id];
        failed = false;
        save();
      }).catch(() => { failed = true; }).finally(() => {
        inflight.delete(id);
        status();
        if (pending[id] && pending[id].token !== token) flush();
      });
    }
  }
  function connect() {
    if (!settings.enabled || !settings.config || !window.firebase) { status(); return; }
    failed = false;
    ready = false;
    if (unsubscribe) unsubscribe();
    try {
      if (!window.firebase.apps.length) window.firebase.initializeApp(settings.config);
      collection = window.firebase.firestore().collection('tripExpenseBooks').doc(code).collection('paymentStatuses');
      unsubscribe = collection.onSnapshot({includeMetadataChanges:true}, snapshot => {
        if (!snapshot.metadata.fromCache) ready = true;
        const remote = {};
        snapshot.forEach(doc => { const row=doc.data(); if (known.has(doc.id) && typeof row.paid === 'boolean') remote[doc.id]=row.paid; });
        if (!snapshot.metadata.fromCache) values = remote;
        else values = {...values,...remote};
        for (const [id,row] of Object.entries(pending)) values[id]=row.paid;
        save(); render(); flush();
      }, () => { failed=true; ready=false; status(); });
    } catch (_) { failed=true; status(); }
    status();
  }
  read(); render(); connect();
  panel.addEventListener('change', event => {
    const box=event.target;
    if (!box.matches('input[data-payment-id]') || !known.has(box.dataset.paymentId)) return;
    const id=box.dataset.paymentId;
    values[id]=box.checked;
    pending[id]={paid:box.checked,token:Date.now()+'-'+(++serial)};
    save(); render(); flush();
  });
  document.querySelector('#paymentSyncRetry').addEventListener('click', () => { connect(); flush(); });
  window.addEventListener('online', () => { if (failed || !ready) connect(); else flush(); status(); });
  window.addEventListener('offline', status);
  window.addEventListener('storage', event => {
    if (event.key===key) { read(); render(); flush(); }
    else if (event.key==='iceland-expense-trip-code') location.reload();
  });
})();
