// views.js — renders every section of the site and wires up every
// control: month switching, budget-limit editing, adding and deleting
// transactions, and deposits into savings goals. State lives in
// localStorage so edits survive a reload; the seeded data is the fallback.

import { CATEGORIES, MONTHS, buildSeedState, fmtRp, fmtPct } from './data.js';
import { drawDonut, drawTrend, trendInsight } from './charts.js';

const STORAGE_KEY = 'anggaran-rt-v1';
const monthIndexOf = (key) => MONTHS.findIndex((m) => m.key === key);

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    const saved = JSON.parse(raw);
    if (!saved || !saved.transactions || !saved.limits || !saved.goals) return buildSeedState();
    return saved;
  } catch {
    return buildSeedState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full store: the site still works for this visit.
  }
}

function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id);
}

function monthTotals(state, monthKey) {
  const month = MONTHS[monthIndexOf(monthKey)];
  const txns = state.transactions[monthKey] ?? [];
  const income = txns.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const spentByCat = {};
  for (const c of CATEGORIES) spentByCat[c.id] = 0;
  for (const t of txns) {
    if (t.type === 'out' && t.category) spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
  }
  const spent = Object.values(spentByCat).reduce((a, b) => a + b, 0);
  return { month, income, spent, left: income - spent, spentByCat };
}

function statusOf(spent, limit) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  if (pct > 100) return { cls: 'over', pct, label: `Lewat ${fmtRp(spent - limit)} · ${fmtPct(pct)}` };
  if (pct >= 80) return { cls: 'warn', pct, label: `Sisa ${fmtRp(limit - spent)} · ${fmtPct(pct)} terpakai` };
  return { cls: 'ok', pct, label: `Sisa ${fmtRp(limit - spent)} · ${fmtPct(pct)} terpakai` };
}

function txnRow(t, onDelete) {
  const li = document.createElement('li');
  const cat = t.category ? categoryById(t.category) : null;
  const dot = cat ? cat.color : '#4a7a4a';
  const sign = t.type === 'in' ? '+' : '−';
  li.innerHTML =
    `<span class="txn-dot" style="background:${dot}"></span>` +
    `<span class="txn-main"><span class="txn-desc"></span><br>` +
    `<span class="txn-meta">${t.day} ${t.monthShort} · ${cat ? cat.name : 'Pemasukan'}</span></span>` +
    `<span class="txn-amount${t.type === 'in' ? ' in' : ''}">${sign}${fmtRp(t.amount)}</span>`;
  li.querySelector('.txn-desc').textContent = t.desc;
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'txn-del';
  del.setAttribute('aria-label', `Hapus ${t.desc}`);
  del.textContent = '×';
  del.addEventListener('click', () => onDelete(t.id));
  li.appendChild(del);
  return li;
}

function goalBlock(goal, onDeposit, compact) {
  const wrap = document.createElement('div');
  wrap.className = 'goal';
  const pct = Math.min(100, (goal.current / goal.target) * 100);
  wrap.innerHTML =
    `<div class="goal-head"><span class="gname">${goal.name} <small>· ${goal.note}</small></span>` +
    `<span class="gamount">${fmtRp(goal.current)} <small>/ ${fmtRp(goal.target)}</small></span></div>` +
    `<div class="bar"><i style="width:${pct}%"></i></div>` +
    `<div class="goal-foot"><span>${fmtPct(pct)} tercapai</span><span>Sisa ${fmtRp(goal.target - goal.current)}</span></div>`;
  // The deposit button lives on the same row as the progress text, so each
  // goal stays compact enough for the budget view to fit in one screen.
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'btn-add';
  add.textContent = '+ Tambah';
  add.addEventListener('click', () => {
    const form = wrap.querySelector('.goal-deposit');
    form.style.display = form.style.display === 'flex' ? 'none' : 'flex';
    form.querySelector('input').focus();
  });
  wrap.querySelector('.goal-foot').appendChild(add);
  const form = document.createElement('div');
  form.className = 'goal-deposit';
  form.style.display = 'none';
  form.innerHTML = `<input type="number" min="500" step="500" placeholder="Jumlah (Rp)" aria-label="Jumlah setoran">` +
    `<button type="button">Simpan</button>`;
  form.querySelector('button').addEventListener('click', () => {
    const value = Number(form.querySelector('input').value);
    if (Number.isFinite(value) && value >= 500) onDeposit(goal.id, value);
  });
  wrap.appendChild(form);
  return wrap;
}

// ---------------------------------------------------------------------------
// The app object: holds state + the selected month, renders all four views.
// ---------------------------------------------------------------------------
export function createApp() {
  const state = loadState();
  let monthKey = MONTHS[MONTHS.length - 1].key;
  let view = 'summary';
  let txnFilter = 'all';

  const $ = (id) => document.getElementById(id);

  function renderMonthPicker() {
    const idx = monthIndexOf(monthKey);
    const month = MONTHS[idx];
    $('monthName').textContent = month.label;
    $('monthSub').textContent = `Bulan ke-${idx + 1} · 6 bulan terakhir`;
    $('prevMonth').disabled = idx === 0;
    $('nextMonth').disabled = idx === MONTHS.length - 1;
    $('donutMonth').textContent = month.label;
  }

  function renderSummary() {
    const t = monthTotals(state, monthKey);
    const pctSpent = t.income > 0 ? Math.round((t.spent / t.income) * 100) : 0;
    const totalLimit = CATEGORIES.reduce((s, c) => s + state.limits[c.id], 0);
    const ok = t.left >= 0;
    $('summaryRow').innerHTML =
      `<article class="card summary-card"><span class="label">Pemasukan</span>` +
      `<div class="amount">${fmtRp(t.income)}</div>` +
      `<span class="sub">Gaji ${fmtRp(t.month.income.gaji)} + pemasukan lain</span></article>` +
      `<article class="card summary-card"><span class="label">Pengeluaran</span>` +
      `<div class="amount">${fmtRp(t.spent)}</div>` +
      `<span class="sub">${pctSpent}% dari pemasukan</span></article>` +
      `<article class="card summary-card dark"><span class="label">Sisa Anggaran</span>` +
      `<div class="amount">${fmtRp(t.left)}</div>` +
      `<span class="sub">${ok ? 'Aman' : 'Melebihi pemasukan'} · di bawah anggaran ${fmtRp(totalLimit)}</span></article>`;

    const slices = CATEGORIES.map((c) => ({ name: c.name, value: t.spentByCat[c.id], color: c.color }));
    drawDonut($('donutMini'), slices);
    $('legendMini').innerHTML = slices.map((s) => {
      const pct = t.spent > 0 ? Math.round((s.value / t.spent) * 100) : 0;
      return `<li><span class="swatch" style="background:${s.color}"></span>` +
        `<span class="lname">${s.name}</span><span class="lval">${fmtRp(s.value)}</span>` +
        `<span class="lpct">· ${pct}%</span></li>`;
    }).join('');

    const goals = $('goalsMini');
    goals.innerHTML = '';
    state.goals.forEach((goal, i) => {
      const block = goalBlock(goal, deposit);
      if (i > 0) block.classList.add('goal-extra');
      goals.appendChild(block);
    });

    const recent = [...(state.transactions[monthKey] ?? [])]
      .filter((x) => x.type === 'out')
      .sort((a, b) => b.day - a.day || b.amount - a.amount)
      .slice(0, 5);
    const list = $('recentTxns');
    list.innerHTML = '';
    recent.forEach((txn, i) => {
      const row = txnRow({ ...txn, monthShort: t.month.short }, deleteTxn);
      if (i > 1) row.classList.add('txn-extra');
      list.appendChild(row);
    });
  }

  function renderCharts() {
    const t = monthTotals(state, monthKey);
    const slices = CATEGORIES.map((c) => ({ name: c.name, value: t.spentByCat[c.id], color: c.color }));
    drawDonut($('donutBig'), slices);
    $('legendBig').innerHTML = slices.map((s) => {
      const pct = t.spent > 0 ? Math.round((s.value / t.spent) * 100) : 0;
      return `<li><span class="swatch" style="background:${s.color}"></span>` +
        `<span class="lname">${s.name}</span><span class="lval">${fmtRp(s.value)}</span>` +
        `<span class="lpct">· ${pct}%</span></li>`;
    }).join('');

    const trend = MONTHS.map((m) => {
      const mt = monthTotals(state, m.key);
      return { short: m.short, label: m.label, income: mt.income, spent: mt.spent };
    });
    drawTrend($('trendChart'), trend);
    $('trendInsight').textContent = trendInsight(trend);
  }

  function renderBudget() {
    const t = monthTotals(state, monthKey);
    const totalLimit = CATEGORIES.reduce((s, c) => s + state.limits[c.id], 0);
    $('totalLimit').textContent = fmtRp(totalLimit);
    $('totalSpent').textContent = fmtRp(t.spent);
    $('totalLeft').textContent = fmtRp(totalLimit - t.spent);
    $('totalBar').style.width = Math.min(100, (t.spent / totalLimit) * 100) + '%';

    const grid = $('budgetGrid');
    grid.innerHTML = '';
    for (const c of CATEGORIES) {
      const spent = t.spentByCat[c.id];
      const limit = state.limits[c.id];
      const st = statusOf(spent, limit);
      const card = document.createElement('article');
      card.className = `card budget-card ${st.cls}`;
      card.innerHTML =
        `<div class="b-head"><span class="b-name"><span class="swatch" style="background:${c.color}"></span>${c.name}</span>` +
        `<button type="button" class="b-edit">Ubah</button></div>` +
        `<div class="b-figures"><strong>${fmtRp(spent)}</strong> <span>dari ${fmtRp(limit)}</span></div>` +
        `<div class="bar"><i style="width:${Math.min(100, st.pct)}%"></i></div>` +
        `<div class="b-status${st.cls === 'over' ? ' over' : ''}">${st.label}</div>`;
      const edit = card.querySelector('.b-edit');
      edit.addEventListener('click', () => {
        if (card.querySelector('.b-limit-edit')) return;
        const form = document.createElement('div');
        form.className = 'b-limit-edit';
        form.innerHTML = `<input type="number" min="0" step="50000" value="${limit}" aria-label="Batas baru untuk ${c.name}">` +
          `<button type="button">Simpan</button>`;
        form.querySelector('button').addEventListener('click', () => {
          const value = Number(form.querySelector('input').value);
          if (Number.isFinite(value) && value >= 0) {
            state.limits[c.id] = value;
            saveState(state);
            renderAll();
          }
        });
        card.appendChild(form);
        form.querySelector('input').focus();
        form.querySelector('input').select();
      });
      grid.appendChild(card);
    }

    const goals = $('goalsFull');
    goals.innerHTML = '';
    state.goals.forEach((goal) => goals.appendChild(goalBlock(goal, deposit)));
  }

  function renderTxns() {
    const t = monthTotals(state, monthKey);
    const all = [...(state.transactions[monthKey] ?? [])]
      .sort((a, b) => b.day - a.day || b.amount - a.amount);
    const shown = txnFilter === 'all' ? all : all.filter((x) => x.category === txnFilter);
    $('txnCount').textContent = `${shown.length} dari ${all.length} transaksi · ${t.month.label}`;
    const list = $('txnList');
    list.innerHTML = '';
    if (shown.length === 0) {
      list.innerHTML = '<li class="txn-empty">Belum ada transaksi untuk filter ini.</li>';
    } else {
      shown.forEach((txn) => list.appendChild(txnRow({ ...txn, monthShort: t.month.short }, deleteTxn)));
    }
  }

  function renderAll() {
    renderMonthPicker();
    renderSummary();
    renderCharts();
    renderBudget();
    renderTxns();
  }

  function deleteTxn(id) {
    state.transactions[monthKey] = (state.transactions[monthKey] ?? []).filter((x) => x.id !== id);
    saveState(state);
    renderAll();
  }

  function deposit(goalId, amount) {
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal) return;
    goal.current = Math.min(goal.target, goal.current + amount);
    saveState(state);
    renderAll();
  }

  function addTxn(desc, category, amount, day, type) {
    const id = `${monthKey}-user-${Date.now()}`;
    const row = { id, desc, category: type === 'in' ? null : category, amount, day, type };
    state.transactions[monthKey] = [row, ...(state.transactions[monthKey] ?? [])];
    saveState(state);
    renderAll();
    return id;
  }

  function setMonth(key) {
    if (monthIndexOf(key) === -1) return;
    monthKey = key;
    renderAll();
  }

  function stepMonth(delta) {
    const idx = monthIndexOf(monthKey) + delta;
    if (idx >= 0 && idx < MONTHS.length) setMonth(MONTHS[idx].key);
  }

  function setView(next) {
    view = next;
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.view === next);
    });
    document.querySelectorAll('.view').forEach((section) => {
      section.classList.toggle('is-active', section.id === `view-${next}`);
    });
    // Canvases only measure correctly while visible: redraw on switch.
    renderAll();
  }

  function initForm() {
    const catSelect = $('fCat');
    catSelect.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    const filter = $('txnFilter');
    filter.innerHTML = `<option value="all">Semua kategori</option>` +
      CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('') +
      `<option value="__in">Pemasukan</option>`;
    filter.addEventListener('change', () => {
      txnFilter = filter.value === '__in' ? '__in' : filter.value;
      renderTxns();
    });
    // "Pemasukan" is a type filter, not a category: handle it in renderTxns.
    const origRenderTxns = renderTxns;
    renderTxns = function patchedRenderTxns() {
      if (txnFilter === '__in') {
        const t = monthTotals(state, monthKey);
        const all = [...(state.transactions[monthKey] ?? [])]
          .filter((x) => x.type === 'in')
          .sort((a, b) => b.day - a.day || b.amount - a.amount);
        $('txnCount').textContent = `${all.length} pemasukan · ${t.month.label}`;
        const list = $('txnList');
        list.innerHTML = '';
        all.forEach((txn) => list.appendChild(txnRow({ ...txn, monthShort: t.month.short }, deleteTxn)));
        return;
      }
      origRenderTxns();
    };

    $('addForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const desc = $('fDesc').value.trim();
      const amount = Number($('fAmount').value);
      const day = Number($('fDay').value);
      const type = document.querySelector('input[name="fType"]:checked').value;
      if (!desc || !Number.isFinite(amount) || amount < 500 || day < 1 || day > 31) {
        $('formNote').textContent = 'Periksa lagi: deskripsi, jumlah minimal Rp500, dan tanggal 1–31.';
        return;
      }
      addTxn(desc, $('fCat').value, amount, day, type);
      $('formNote').textContent = `“${desc}” tersimpan — total & grafik ${monthKey === MONTHS[MONTHS.length - 1].key ? 'bulan ini' : 'bulan itu'} sudah diperbarui.`;
      $('addForm').reset();
      $('fDay').value = '26';
    });

    $('resetData').addEventListener('click', () => {
      const fresh = buildSeedState();
      state.limits = fresh.limits;
      state.goals = fresh.goals;
      state.transactions = fresh.transactions;
      saveState(state);
      renderAll();
    });

    $('prevMonth').addEventListener('click', () => stepMonth(-1));
    $('nextMonth').addEventListener('click', () => stepMonth(1));
  }

  return {
    init() {
      initForm();
      renderAll();
      return { state, get monthKey() { return monthKey; }, get view() { return view; }, setMonth, setView, renderAll };
    },
    // Exposed for the router in main.js.
    setMonth,
    setView,
  };
}
