/* ============================================================
   SPENDIX — Expense Tracker  |  script.js
   ============================================================ */

/* ── Constants ── */

const CATS = {
  Food:          '🍽',
  Transport:     '🚗',
  Shopping:      '🛍',
  Health:        '💊',
  Entertainment: '🎬',
  Bills:         '💡',
  Salary:        '💼',
  Investment:    '📈',
  Other:         '📦',
};

const CAT_COLORS = {
  Food:          '#f14a35',
  Transport:     '#35c8f1',
  Shopping:      '#c8f135',
  Health:        '#f1c135',
  Entertainment: '#a435f1',
  Bills:         '#f18a35',
  Salary:        '#35f18a',
  Investment:    '#35a4f1',
  Other:         '#888',
};

/* ── State ── */

let expenses    = JSON.parse(localStorage.getItem('spendix_v2') || '[]');
let editingId   = null;
let currentType = 'expense';

/* ============================================================
   INITIALISATION
   ============================================================ */

function init() {
  populateFilters();
  renderList();
  renderStats();
  renderAnalytics();
  document.getElementById('fDate').value = todayStr();
}

/* ============================================================
   HELPERS
   ============================================================ */

/** Returns today as YYYY-MM-DD */
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

/** Persist current expenses array to localStorage */
function save() {
  localStorage.setItem('spendix_v2', JSON.stringify(expenses));
}

/** Generate a short unique ID */
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Format a number in Indian locale (e.g. 1,23,456.78) */
function fmtNum(n) {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

/** Escape HTML special characters to prevent XSS */
function escHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   MODAL — Add / Edit
   ============================================================ */

/**
 * Open the Add/Edit modal.
 * @param {string|null} id  – pass an expense id to edit, or omit to add new.
 */
function openModal(id = null) {
  editingId = id;
  const overlay = document.getElementById('modalOverlay');
  document.getElementById('modalTitle').textContent = id ? 'Edit Transaction' : 'Add Transaction';

  if (id) {
    // Populate form with existing data
    const e = expenses.find(x => x.id === id);
    setType(e.type);
    document.getElementById('fDesc').value   = e.desc;
    document.getElementById('fAmount').value = e.amount;
    document.getElementById('fCat').value    = e.category;
    document.getElementById('fDate').value   = e.date;
  } else {
    // Reset form
    setType('expense');
    document.getElementById('fDesc').value   = '';
    document.getElementById('fAmount').value = '';
    document.getElementById('fCat').value    = 'Food';
    document.getElementById('fDate').value   = todayStr();
  }

  overlay.classList.add('open');
}

/** Close the modal */
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

/** Close modal when clicking the dark overlay (outside the card) */
function closeModalOutside(e) {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
}

/** Switch between Expense / Income type in the modal form */
function setType(t) {
  currentType = t;
  document.getElementById('typeExpBtn').classList.toggle('active', t === 'expense');
  document.getElementById('typeIncBtn').classList.toggle('active', t === 'income');
}

/* ============================================================
   CRUD — Create / Update / Delete
   ============================================================ */

/** Validate form and save (create or update) a transaction */
function saveTransaction() {
  const desc     = document.getElementById('fDesc').value.trim();
  const amount   = parseFloat(document.getElementById('fAmount').value);
  const category = document.getElementById('fCat').value;
  const date     = document.getElementById('fDate').value;

  // Validation
  if (!desc)               { toast('Enter a description', 'error'); return; }
  if (!amount || amount <= 0) { toast('Enter a valid amount', 'error'); return; }
  if (!date)               { toast('Select a date', 'error');   return; }

  if (editingId) {
    // Update existing
    const i = expenses.findIndex(x => x.id === editingId);
    expenses[i] = { ...expenses[i], desc, amount, category, date, type: currentType };
    toast('Transaction updated ✓', 'success');
  } else {
    // Create new (prepend so newest appears first)
    expenses.unshift({ id: genId(), desc, amount, category, date, type: currentType });
    toast('Transaction added ✓', 'success');
  }

  save();
  closeModal();
  populateFilters();
  renderList();
  renderStats();
  renderAnalytics();
}

/** Delete a transaction by id */
function deleteExpense(id) {
  if (!confirm('Delete this transaction?')) return;
  expenses = expenses.filter(x => x.id !== id);
  save();
  populateFilters();
  renderList();
  renderStats();
  renderAnalytics();
  toast('Deleted', 'error');
}

/* ============================================================
   FILTERS
   ============================================================ */

/** Rebuild the category and month <select> options */
function populateFilters() {
  // Category filter
  const catSel = document.getElementById('filterCat');
  const curCat = catSel.value;
  catSel.innerHTML = '<option value="">All Categories</option>';
  [...new Set(expenses.map(e => e.category))].sort().forEach(c => {
    const o = document.createElement('option');
    o.value       = c;
    o.textContent = (CATS[c] || '📦') + ' ' + c;
    catSel.appendChild(o);
  });
  catSel.value = curCat;

  // Month filter
  const monthSel = document.getElementById('filterMonth');
  const curMonth = monthSel.value;
  monthSel.innerHTML = '<option value="">All Months</option>';
  [...new Set(expenses.map(e => e.date.slice(0, 7)))].sort().reverse().forEach(m => {
    const o = document.createElement('option');
    o.value       = m;
    const d       = new Date(m + '-01');
    o.textContent = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    monthSel.appendChild(o);
  });
  monthSel.value = curMonth;
}

/** Return expenses matching all active filter values */
function getFiltered() {
  const cat    = document.getElementById('filterCat').value;
  const type   = document.getElementById('filterType').value;
  const month  = document.getElementById('filterMonth').value;
  const search = document.getElementById('filterSearch').value.toLowerCase();

  return expenses.filter(e =>
    (!cat    || e.category === cat) &&
    (!type   || e.type     === type) &&
    (!month  || e.date.startsWith(month)) &&
    (!search || e.desc.toLowerCase().includes(search) || e.category.toLowerCase().includes(search))
  );
}

/* ============================================================
   RENDER — Transaction List
   ============================================================ */

function renderList() {
  const list = document.getElementById('expenseList');
  const data = getFiltered();

  if (!data.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="big">🧾</div>
        <p>No transactions found.<br>Try adjusting your filters or add a new one.</p>
      </div>`;
    return;
  }

  list.innerHTML = data.map(e => {
    const color   = CAT_COLORS[e.category] || '#888';
    const sign    = e.type === 'income' ? '+' : '-';
    const d       = new Date(e.date + 'T00:00:00');
    const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    return `
      <div class="expense-item">
        <div class="expense-icon" style="background:${color}22;color:${color}">
          ${CATS[e.category] || '📦'}
        </div>
        <div class="expense-info">
          <div class="expense-desc">${escHtml(e.desc)}</div>
          <div class="expense-meta">
            <span>${dateStr}</span>
            <span class="cat-badge" style="color:${color};border-color:${color}44">${e.category}</span>
          </div>
        </div>
        <div class="expense-amount ${e.type}">${sign}₹${fmtNum(e.amount)}</div>
        <div class="expense-actions">
          <button class="icon-btn"     onclick="openModal('${e.id}')"    title="Edit">✏</button>
          <button class="icon-btn del" onclick="deleteExpense('${e.id}')" title="Delete">✕</button>
        </div>
      </div>`;
  }).join('');
}

/* ============================================================
   RENDER — Stats Cards
   ============================================================ */

function renderStats() {
  const totalIncome  = expenses.filter(e => e.type === 'income') .reduce((s, e) => s + e.amount, 0);
  const totalExpense = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const balance      = totalIncome - totalExpense;

  document.getElementById('statCount').textContent   = expenses.length;
  document.getElementById('statIncome').textContent  = '₹' + fmtNum(totalIncome);
  document.getElementById('statExpense').textContent = '₹' + fmtNum(totalExpense);
  document.getElementById('statBalance').textContent =
    (balance < 0 ? '-₹' : '₹') + fmtNum(Math.abs(balance));
  document.getElementById('statBalance').style.color =
    balance < 0 ? 'var(--danger)' : 'var(--accent2)';
}

/* ============================================================
   RENDER — Analytics
   ============================================================ */

function renderAnalytics() {
  renderCatChart();
  renderMonthChart();
  renderFullBreakdown();
}

/** Horizontal bar chart: expense amount per category */
function renderCatChart() {
  const el    = document.getElementById('catChart');
  const bycat = {};

  expenses.filter(e => e.type === 'expense').forEach(e => {
    bycat[e.category] = (bycat[e.category] || 0) + e.amount;
  });

  const sorted = Object.entries(bycat).sort((a, b) => b[1] - a[1]);
  const max    = sorted[0]?.[1] || 1;

  if (!sorted.length) {
    el.innerHTML = '<div class="no-data">No expense data yet</div>';
    return;
  }

  el.innerHTML = sorted.map(([cat, amt]) => `
    <div class="bar-group">
      <div class="bar-label">
        <span>${CATS[cat] || '📦'} ${cat}</span>
        <span>₹${fmtNum(amt)}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill"
             style="width:${(amt / max * 100).toFixed(1)}%;background:${CAT_COLORS[cat] || '#888'}">
        </div>
      </div>
    </div>`).join('');
}

/** Side-by-side bar chart: monthly expense vs income (last 6 months) */
function renderMonthChart() {
  const el      = document.getElementById('monthChart');
  const byMonth = {};

  expenses.forEach(e => {
    const m = e.date.slice(0, 7);
    if (!byMonth[m]) byMonth[m] = { income: 0, expense: 0 };
    byMonth[m][e.type] += e.amount;
  });

  const months = Object.keys(byMonth).sort().slice(-6);

  if (!months.length) {
    el.innerHTML = '<div class="no-data">No data</div>';
    return;
  }

  const maxVal = Math.max(...months.map(m => Math.max(byMonth[m].income, byMonth[m].expense)), 1);

  el.innerHTML = months.map(m => {
    const data  = byMonth[m];
    const eH    = (data.expense / maxVal * 72).toFixed(1);
    const iH    = (data.income  / maxVal * 72).toFixed(1);
    const label = new Date(m + '-01').toLocaleDateString('en-IN', { month: 'short' });

    return `
      <div class="month-col">
        <div class="month-bar-wrap"
             style="gap:2px;flex-direction:row;align-items:flex-end;justify-content:center;">
          <div class="month-bar"
               style="height:${eH}px;background:var(--danger);opacity:0.85;width:45%;"></div>
          <div class="month-bar"
               style="height:${iH}px;background:var(--accent3);opacity:0.85;width:45%;"></div>
        </div>
        <div class="month-name">${label}</div>
      </div>`;
  }).join('');
}

/** Full category breakdown: dual bar — expense (left) vs income (right) */
function renderFullBreakdown() {
  const el        = document.getElementById('fullBreakdown');
  const breakdown = {};

  expenses.forEach(e => {
    if (!breakdown[e.category]) breakdown[e.category] = { income: 0, expense: 0 };
    breakdown[e.category][e.type] += e.amount;
  });

  const rows = Object.entries(breakdown)
    .sort((a, b) => (b[1].expense + b[1].income) - (a[1].expense + a[1].income));

  if (!rows.length) {
    el.innerHTML = '<div class="no-data">Add transactions to see breakdown</div>';
    return;
  }

  el.innerHTML = rows.map(([cat, data]) => {
    const peak = Math.max(data.expense, data.income, 1);
    return `
      <div class="bar-group">
        <div class="bar-label">
          <span>${CATS[cat] || '📦'} ${cat}</span>
          <span style="color:var(--danger)">-₹${fmtNum(data.expense)}</span>
          <span style="color:var(--accent3)">+₹${fmtNum(data.income)}</span>
        </div>
        <div style="display:flex;gap:4px;margin-top:4px;">
          <div class="bar-track" style="flex:1">
            <div class="bar-fill"
                 style="width:${(data.expense / peak * 100).toFixed(1)}%;background:var(--danger)">
            </div>
          </div>
          <div class="bar-track" style="flex:1">
            <div class="bar-fill"
                 style="width:${(data.income / peak * 100).toFixed(1)}%;background:var(--accent3)">
            </div>
          </div>
        </div>
      </div>`;
  }).join('');
}

/* ============================================================
   TAB SWITCHING
   ============================================================ */

function switchTab(name) {
  document.querySelectorAll('.tab-btn').forEach((b, i) =>
    b.classList.toggle('active', ['transactions', 'analytics'][i] === name)
  );
  document.querySelectorAll('.tab-panel').forEach(p =>
    p.classList.toggle('active', p.id === 'tab-' + name)
  );
  if (name === 'analytics') renderAnalytics();
}

/* ============================================================
   EXPORT TO CSV
   ============================================================ */

function exportCSV() {
  if (!expenses.length) { toast('No data to export', 'error'); return; }

  const rows = [['Date', 'Description', 'Category', 'Type', 'Amount']];
  expenses.forEach(e => rows.push([e.date, e.desc, e.category, e.type, e.amount]));

  const csv = rows
    .map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','))
    .join('\n');

  const a    = document.createElement('a');
  a.href     = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = 'spendix_' + todayStr() + '.csv';
  a.click();

  toast('CSV exported ✓', 'success');
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */

/**
 * Show a brief notification at the bottom-right of the screen.
 * @param {string} msg   – message text
 * @param {'success'|'error'} type
 */
function toast(msg, type = 'success') {
  const area = document.getElementById('toastArea');
  const el   = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = (type === 'success' ? '✓' : '✕') + ' ' + msg;
  area.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/* ============================================================
   DEMO DATA SEED
   Runs only when localStorage is empty (first visit).
   ============================================================ */

if (!expenses.length) {
  const now = new Date();
  const y   = now.getFullYear();
  const m   = String(now.getMonth() + 1).padStart(2, '0');
  const pm  = String(now.getMonth()).padStart(2, '0') || '12';
  const py  = now.getMonth() === 0 ? y - 1 : y;

  expenses = [
    { id: genId(), desc: 'Salary',                amount: 75000, category: 'Salary',        date: `${y}-${m}-01`,  type: 'income'  },
    { id: genId(), desc: 'Groceries',             amount: 3200,  category: 'Food',           date: `${y}-${m}-03`,  type: 'expense' },
    { id: genId(), desc: 'Metro Pass',            amount: 500,   category: 'Transport',      date: `${y}-${m}-04`,  type: 'expense' },
    { id: genId(), desc: 'Netflix',               amount: 649,   category: 'Entertainment',  date: `${y}-${m}-05`,  type: 'expense' },
    { id: genId(), desc: 'Electricity Bill',      amount: 1800,  category: 'Bills',          date: `${y}-${m}-06`,  type: 'expense' },
    { id: genId(), desc: 'Freelance Project',     amount: 15000, category: 'Other',          date: `${y}-${m}-08`,  type: 'income'  },
    { id: genId(), desc: 'Dinner — Barbeque Nation', amount: 2400, category: 'Food',         date: `${y}-${m}-10`,  type: 'expense' },
    { id: genId(), desc: 'SIP Investment',        amount: 5000,  category: 'Investment',     date: `${y}-${m}-11`,  type: 'expense' },
    { id: genId(), desc: 'Pharmacy',              amount: 680,   category: 'Health',         date: `${y}-${m}-12`,  type: 'expense' },
    { id: genId(), desc: 'Online Shopping',       amount: 3499,  category: 'Shopping',       date: `${y}-${m}-14`,  type: 'expense' },
    { id: genId(), desc: 'Salary',                amount: 75000, category: 'Salary',         date: `${py}-${pm}-01`, type: 'income'  },
    { id: genId(), desc: 'Rent',                  amount: 18000, category: 'Bills',          date: `${py}-${pm}-02`, type: 'expense' },
    { id: genId(), desc: 'Cab rides',             amount: 1200,  category: 'Transport',      date: `${py}-${pm}-15`, type: 'expense' },
  ];
  save();
}

/* ── Boot ── */
init();
