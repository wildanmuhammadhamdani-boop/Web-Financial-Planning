/* Financial Planning Pribadi — State, Persistence & Ledger Engine */
(function () {
  window.FP = window.FP || {};
  const D = window.FP.data;

  let state = null;
  let lastSnapshot = null; // For undo after delete

  function sanitizeNumber(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  }

  function sanitizeSignedNumber(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : 0;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(D.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (validateImportedData(parsed).ok) {
          state = normalizeState(parsed);
          return state;
        }
      }
    } catch (err) {
      console.warn('Failed to load state from localStorage:', err);
    }
    state = D.buildEmptyState(null);
    return state;
  }

  function hasProfile() {
    const p = getState().profile;
    return Boolean(p && p.name && Number(p.age) >= 15 && p.job);
  }

  function getProfile() {
    return getState().profile || null;
  }

  function completeOnboarding(profileData, startMode) {
    const profile = {
      name: String(profileData.name || '').trim(),
      age: sanitizeNumber(profileData.age),
      job: String(profileData.job || '').trim(),
      createdAt: new Date().toISOString()
    };
    if (startMode === 'empty') {
      state = D.buildEmptyState(profile);
    } else {
      state = D.buildDemoState();
      state.profile = profile;
    }
    lastSnapshot = null;
    saveState();
    return state;
  }

  function updateProfile(profileData) {
    const s = getState();
    s.profile = {
      ...(s.profile || {}),
      name: String(profileData.name || '').trim(),
      age: sanitizeNumber(profileData.age),
      job: String(profileData.job || '').trim(),
      updatedAt: new Date().toISOString()
    };
    saveState();
    return s.profile;
  }

  function logoutAndReset() {
    lastSnapshot = null;
    state = D.buildEmptyState(null);
    try {
      localStorage.removeItem(D.STORAGE_KEY);
    } catch (err) {
      console.warn('Failed to clear localStorage:', err);
    }
    return state;
  }

  function saveState() {
    if (!state) return;
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist state to localStorage:', err);
    }
  }

  function getState() {
    if (!state) loadState();
    return state;
  }

  function pushUndoSnapshot() {
    try {
      lastSnapshot = JSON.stringify(state);
    } catch (e) {
      lastSnapshot = null;
    }
  }

  function undoLastAction() {
    if (!lastSnapshot) return false;
    try {
      state = normalizeState(JSON.parse(lastSnapshot));
      lastSnapshot = null;
      saveState();
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetDemoData() {
    pushUndoSnapshot();
    const existingProfile = state ? state.profile : null;
    state = D.buildDemoState();
    state.profile = existingProfile;
    saveState();
    return state;
  }

  function normalizeProfile(rawProfile) {
    if (!rawProfile || typeof rawProfile !== 'object') return null;
    const name = String(rawProfile.name || '').trim();
    const age = sanitizeNumber(rawProfile.age);
    const job = String(rawProfile.job || '').trim();
    if (!name || age < 15 || !job) return null;
    return {
      name,
      age,
      job,
      createdAt: String(rawProfile.createdAt || new Date().toISOString()),
      updatedAt: rawProfile.updatedAt ? String(rawProfile.updatedAt) : undefined
    };
  }

  function normalizeState(raw) {
    const defaults = D.buildDemoState();
    const s = {
      version: 1,
      profile: normalizeProfile(raw?.profile),
      settings: {
        currency: D.CURRENCIES[raw?.settings?.currency] ? raw.settings.currency : 'IDR',
        compactNumbers: Boolean(raw?.settings?.compactNumbers),
        emergencyFundTarget: sanitizeNumber(raw?.settings?.emergencyFundTarget ?? defaults.settings.emergencyFundTarget)
      },
      plans: Array.isArray(raw?.plans) ? raw.plans.map((p) => ({
        id: String(p.id || D.uid('plan')),
        name: String(p.name || 'Rencana Tanpa Nama').trim(),
        category: String(p.category || 'Lainnya'),
        targetAmount: sanitizeNumber(p.targetAmount),
        targetDate: String(p.targetDate || todayStr()),
        priority: D.PRIORITIES[p.priority] ? p.priority : 'Sedang',
        status: ['active', 'achieved', 'used'].includes(p.status) ? p.status : 'active',
        notes: String(p.notes || ''),
        createdAt: String(p.createdAt || new Date().toISOString())
      })) : [],
      transactions: Array.isArray(raw?.transactions) ? raw.transactions.map((tx) => ({
        ...tx,
        id: String(tx.id || D.uid('tx')),
        amount: sanitizeNumber(tx.amount),
        savingsAmount: tx.type === 'income' ? Math.min(sanitizeNumber(tx.amount), sanitizeNumber(tx.savingsAmount)) : 0,
        date: String(tx.date || todayStr()),
        notes: String(tx.notes || ''),
        createdAt: String(tx.createdAt || new Date().toISOString())
      })) : [],
      customIncomeSources: Array.isArray(raw?.customIncomeSources) ? [...new Set(raw.customIncomeSources.filter(Boolean).map(String))] : [],
      customExpenseCategories: Array.isArray(raw?.customExpenseCategories) ? [...new Set(raw.customExpenseCategories.filter(Boolean).map(String))] : [],
      updatedAt: String(raw?.updatedAt || new Date().toISOString())
    };
    return s;
  }

  function validateImportedData(obj) {
    if (!obj || typeof obj !== 'object') {
      return { ok: false, error: 'Format JSON tidak valid (harus berupa objek).' };
    }
    if (!Array.isArray(obj.transactions)) {
      return { ok: false, error: 'Data transaksi tidak ditemukan di file JSON.' };
    }
    if (!Array.isArray(obj.plans)) {
      return { ok: false, error: 'Data DiPlanning tidak ditemukan di file JSON.' };
    }
    const validTypes = new Set(['income', 'expense', 'transfer', 'adjustment', 'plan_fund', 'plan_refund', 'plan_use']);
    for (let i = 0; i < obj.transactions.length; i++) {
      const tx = obj.transactions[i];
      if (!tx || typeof tx !== 'object' || !validTypes.has(tx.type) || !Number.isFinite(Number(tx.amount))) {
        return { ok: false, error: `Baris transaksi ke-${i + 1} tidak valid.` };
      }
    }
    return { ok: true };
  }

  function importData(obj) {
    const check = validateImportedData(obj);
    if (!check.ok) return check;
    pushUndoSnapshot();
    const currentProfile = state ? state.profile : null;
    const normalized = normalizeState(obj);
    if (!normalized.profile && currentProfile) {
      normalized.profile = currentProfile;
    }
    state = normalized;
    saveState();
    return { ok: true, state };
  }

  function exportJsonString() {
    return JSON.stringify(getState(), null, 2);
  }

  function todayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getMonthKey(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '';
    return dateStr.slice(0, 7); // YYYY-MM
  }

  function formatDateID(dateStr) {
    if (!dateStr) return '-';
    const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return dateStr;
    return `${d} ${D.MONTHS_SHORT_ID[m - 1]} ${y}`;
  }

  function formatMonthLabel(monthKey, short) {
    if (!monthKey || monthKey === 'all') return 'Semua Periode';
    const [y, m] = monthKey.split('-').map(Number);
    if (!y || !m) return monthKey;
    return `${short ? D.MONTHS_SHORT_ID[m - 1] : D.MONTHS_ID[m - 1]} ${y}`;
  }

  // Currency formatting (supports IDR default + USD/SGD/MYR + compact mode)
  function formatMoney(amountIDR, options) {
    const opts = options || {};
    const curCode = opts.currency || getState().settings.currency || 'IDR';
    const cur = D.CURRENCIES[curCode] || D.CURRENCIES.IDR;
    const compact = opts.compact !== undefined ? opts.compact : getState().settings.compactNumbers;
    const showSign = Boolean(opts.showSign);

    const numIDR = Number(amountIDR) || 0;
    const converted = numIDR * cur.rate;
    const absVal = Math.abs(converted);
    const signPrefix = converted < 0 ? '-' : (showSign && converted > 0 ? '+' : '');

    if (compact) {
      if (cur.code === 'IDR') {
        if (absVal >= 1_000_000_000) {
          return `${signPrefix}Rp ${(absVal / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
        }
        if (absVal >= 1_000_000) {
          return `${signPrefix}Rp ${(absVal / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`;
        }
        if (absVal >= 1_000) {
          return `${signPrefix}Rp ${(absVal / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
        }
        return `${signPrefix}Rp ${Math.round(absVal).toLocaleString('id-ID')}`;
      } else {
        if (absVal >= 1_000_000) {
          return `${signPrefix}${cur.symbol}${(absVal / 1_000_000).toFixed(2)}M`;
        }
        if (absVal >= 1_000) {
          return `${signPrefix}${cur.symbol}${(absVal / 1_000).toFixed(1)}k`;
        }
        return `${signPrefix}${cur.symbol}${absVal.toFixed(cur.decimals)}`;
      }
    }

    if (cur.code === 'IDR') {
      return `${signPrefix}Rp ${Math.round(absVal).toLocaleString('id-ID')}`;
    }

    return `${signPrefix}${cur.symbol}${absVal.toLocaleString(cur.locale, {
      minimumFractionDigits: cur.decimals,
      maximumFractionDigits: cur.decimals
    })}`;
  }

  function formatMoneyAxis(amountIDR) {
    return formatMoney(amountIDR, { compact: true });
  }

  function getAllIncomeSources() {
    const s = getState();
    const fromTx = s.transactions.filter((t) => t.type === 'income' && t.source).map((t) => t.source);
    return [...new Set([...D.INCOME_SOURCES, ...s.customIncomeSources, ...fromTx])];
  }

  function getAllExpenseCategories() {
    const s = getState();
    const fromTx = s.transactions
      .filter((t) => (t.type === 'expense' || t.type === 'plan_use') && t.category)
      .map((t) => t.category);
    return [...new Set([...D.EXPENSE_CATEGORIES, ...s.customExpenseCategories, ...fromTx])];
  }

  // Ledger Calculation Engine — single source of truth!
  function computeMetrics(periodKey) {
    const s = getState();
    let mainBalance = 0;
    let savingsBalance = 0;

    // Track per-plan collected & used totals
    const planMap = {};
    s.plans.forEach((p) => {
      planMap[p.id] = {
        ...p,
        collected: 0,
        totalFunded: 0,
        totalUsed: 0,
        totalRefunded: 0,
        txCount: 0,
        logs: []
      };
    });

    // Monthly series dictionary for charts
    const monthlySeries = {};
    const ensureMonth = (mk) => {
      if (!monthlySeries[mk]) {
        monthlySeries[mk] = { key: mk, income: 0, expense: 0, transferToSavings: 0, planFunded: 0 };
      }
      return monthlySeries[mk];
    };

    // Period metrics
    const isAll = !periodKey || periodKey === 'all';
    let periodIncome = 0;
    let periodExpense = 0;
    let periodPlanFunded = 0;
    let periodNetSavingsTransfer = 0;
    const periodIncomeSources = new Set();
    const periodExpenseByCategory = {};

    // Sort transactions chronologically for clean logs
    const sortedAsc = [...s.transactions].sort((a, b) => {
      const dc = a.date.localeCompare(b.date);
      if (dc !== 0) return dc;
      return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
    });

    for (const tx of sortedAsc) {
      const amt = sanitizeNumber(tx.amount);
      const mk = getMonthKey(tx.date);
      const inPeriod = isAll || mk === periodKey;

      if (tx.type === 'income') {
        const savAmt = tx.destination === 'savings'
          ? amt
          : tx.destination === 'split'
            ? Math.min(amt, sanitizeNumber(tx.savingsAmount))
            : 0;
        const mainAmt = amt - savAmt;

        mainBalance += mainAmt;
        savingsBalance += savAmt;

        if (mk) ensureMonth(mk).income += amt;
        if (inPeriod) {
          periodIncome += amt;
          if (tx.source) periodIncomeSources.add(tx.source);
        }
      } else if (tx.type === 'expense') {
        if (tx.fundingSource === 'plan' && tx.planId && planMap[tx.planId]) {
          planMap[tx.planId].collected -= amt;
          planMap[tx.planId].totalUsed += amt;
          planMap[tx.planId].txCount += 1;
          planMap[tx.planId].logs.push(tx);
        } else {
          mainBalance -= amt;
        }

        if (mk) ensureMonth(mk).expense += amt;
        if (inPeriod) {
          periodExpense += amt;
          const cat = tx.category || 'Lainnya';
          periodExpenseByCategory[cat] = (periodExpenseByCategory[cat] || 0) + amt;
        }
      } else if (tx.type === 'transfer') {
        if (tx.direction === 'savings_to_main') {
          savingsBalance -= amt;
          mainBalance += amt;
          if (inPeriod) periodNetSavingsTransfer -= amt;
        } else {
          mainBalance -= amt;
          savingsBalance += amt;
          if (mk) ensureMonth(mk).transferToSavings += amt;
          if (inPeriod) periodNetSavingsTransfer += amt;
        }
      } else if (tx.type === 'adjustment') {
        const delta = tx.direction === 'decrease' ? -amt : amt;
        if (tx.account === 'savings') {
          savingsBalance += delta;
        } else {
          mainBalance += delta;
        }
      } else if (tx.type === 'plan_fund') {
        if (tx.fundingSource === 'savings') {
          savingsBalance -= amt;
        } else {
          mainBalance -= amt;
        }
        if (tx.planId && planMap[tx.planId]) {
          planMap[tx.planId].collected += amt;
          planMap[tx.planId].totalFunded += amt;
          planMap[tx.planId].txCount += 1;
          planMap[tx.planId].logs.push(tx);
        }
        if (mk) ensureMonth(mk).planFunded += amt;
        if (inPeriod) periodPlanFunded += amt;
      } else if (tx.type === 'plan_refund') {
        if (tx.planId && planMap[tx.planId]) {
          planMap[tx.planId].collected -= amt;
          planMap[tx.planId].totalRefunded += amt;
          planMap[tx.planId].txCount += 1;
          planMap[tx.planId].logs.push(tx);
        }
        if (tx.destination === 'savings') {
          savingsBalance += amt;
        } else {
          mainBalance += amt;
        }
      } else if (tx.type === 'plan_use') {
        if (tx.planId && planMap[tx.planId]) {
          planMap[tx.planId].collected -= amt;
          planMap[tx.planId].totalUsed += amt;
          planMap[tx.planId].txCount += 1;
          planMap[tx.planId].logs.push(tx);
        }
        if (mk) ensureMonth(mk).expense += amt;
        if (inPeriod) {
          periodExpense += amt;
          const cat = tx.category || 'Lainnya';
          periodExpenseByCategory[cat] = (periodExpenseByCategory[cat] || 0) + amt;
        }
      }
    }

    // Enhance plans with progress & monthly saving estimates
    const now = new Date();
    const plansWithMetrics = Object.values(planMap).map((p) => {
      const pct = p.targetAmount > 0 ? Math.min(100, (p.collected / p.targetAmount) * 100) : 0;
      const remaining = Math.max(0, p.targetAmount - p.collected);

      // Compute months remaining until targetDate
      let monthsLeft = 0;
      let isPastDue = false;
      if (p.targetDate) {
        const [ty, tm, td] = p.targetDate.split('-').map(Number);
        const target = new Date(ty, (tm || 1) - 1, td || 1);
        const diffMs = target.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        if (diffMs < 0) {
          isPastDue = true;
          monthsLeft = 0;
        } else {
          monthsLeft = Math.max(1, (ty - now.getFullYear()) * 12 + ((tm - 1) - now.getMonth()) + (td >= now.getDate() ? 0 : -1));
          if (monthsLeft === 0) monthsLeft = 1;
        }
      }

      const monthlyNeeded = remaining > 0 ? (monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : remaining) : 0;

      // Auto-suggest display status
      const logsDesc = [...p.logs].reverse();

      return {
        ...p,
        pct,
        remaining,
        monthsLeft,
        isPastDue,
        monthlyNeeded,
        logs: logsDesc
      };
    });

    // Active DiPlanning totals
    const activePlans = plansWithMetrics.filter((p) => p.status !== 'used');
    const totalPlanningCollected = activePlans.reduce((sum, p) => sum + Math.max(0, p.collected), 0);
    const totalPlanningTarget = activePlans.reduce((sum, p) => sum + p.targetAmount, 0);
    const totalPlanningRemaining = activePlans.reduce((sum, p) => sum + p.remaining, 0);
    const totalNetWorth = mainBalance + savingsBalance + totalPlanningCollected;

    // Expense to income ratio
    const expenseRatio = periodIncome > 0 ? (periodExpense / periodIncome) * 100 : (periodExpense > 0 ? 100 : 0);

    // Available month keys (ensure current month + last 5 months always exist)
    const monthKeySet = new Set(Object.keys(monthlySeries).filter(Boolean));
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthKeySet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    const availableMonths = [...monthKeySet].sort();

    // Savings movements (for TabunganKu history)
    const savingsLogs = [...s.transactions]
      .filter((tx) => {
        if (tx.type === 'transfer') return true;
        if (tx.type === 'adjustment' && tx.account === 'savings') return true;
        if (tx.type === 'income' && (tx.destination === 'savings' || (tx.destination === 'split' && sanitizeNumber(tx.savingsAmount) > 0))) return true;
        if (tx.type === 'plan_fund' && tx.fundingSource === 'savings') return true;
        if (tx.type === 'plan_refund' && tx.destination === 'savings') return true;
        return false;
      })
      .sort((a, b) => {
        const dc = b.date.localeCompare(a.date);
        if (dc !== 0) return dc;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });

    return {
      mainBalance,
      savingsBalance,
      totalPlanningCollected,
      totalPlanningTarget,
      totalPlanningRemaining,
      totalNetWorth,
      periodIncome,
      periodExpense,
      periodPlanFunded,
      periodNetSavingsTransfer,
      periodIncomeSourcesCount: periodIncomeSources.size,
      periodIncomeSources: [...periodIncomeSources],
      expenseRatio,
      periodExpenseByCategory,
      plans: plansWithMetrics,
      activePlanCount: plansWithMetrics.filter((p) => p.status === 'active').length,
      achievedPlanCount: plansWithMetrics.filter((p) => p.status === 'achieved').length,
      usedPlanCount: plansWithMetrics.filter((p) => p.status === 'used').length,
      monthlySeries,
      availableMonths,
      savingsLogs
    };
  }

  // Get plan balance quickly (useful for live validation inside forms)
  function getPlanCollected(planId) {
    const m = computeMetrics('all');
    const p = m.plans.find((x) => x.id === planId);
    return p ? p.collected : 0;
  }

  // Get sorted transactions descending
  function getTransactionsDesc() {
    return [...getState().transactions].sort((a, b) => {
      const dc = b.date.localeCompare(a.date);
      if (dc !== 0) return dc;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function addTransaction(tx) {
    const s = getState();
    const record = {
      ...tx,
      id: D.uid('tx'),
      amount: sanitizeNumber(tx.amount),
      savingsAmount: tx.type === 'income' ? sanitizeNumber(tx.savingsAmount) : 0,
      createdAt: new Date().toISOString()
    };
    if (record.type === 'income' && record.source && !D.INCOME_SOURCES.includes(record.source)) {
      if (!s.customIncomeSources.includes(record.source)) {
        s.customIncomeSources.push(record.source);
      }
    }
    if ((record.type === 'expense' || record.type === 'plan_use') && record.category && !D.EXPENSE_CATEGORIES.includes(record.category)) {
      if (!s.customExpenseCategories.includes(record.category)) {
        s.customExpenseCategories.push(record.category);
      }
    }
    s.transactions.push(record);
    saveState();
    return record;
  }

  function updateTransaction(id, updates) {
    const s = getState();
    const idx = s.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    const prev = s.transactions[idx];
    const next = {
      ...prev,
      ...updates,
      id: prev.id,
      amount: sanitizeNumber(updates.amount ?? prev.amount),
      savingsAmount: (updates.type || prev.type) === 'income' ? sanitizeNumber(updates.savingsAmount ?? prev.savingsAmount) : 0
    };
    if (next.type === 'income' && next.source && !D.INCOME_SOURCES.includes(next.source)) {
      if (!s.customIncomeSources.includes(next.source)) s.customIncomeSources.push(next.source);
    }
    if ((next.type === 'expense' || next.type === 'plan_use') && next.category && !D.EXPENSE_CATEGORIES.includes(next.category)) {
      if (!s.customExpenseCategories.includes(next.category)) s.customExpenseCategories.push(next.category);
    }
    s.transactions[idx] = next;
    saveState();
    return next;
  }

  function deleteTransaction(id) {
    const s = getState();
    const idx = s.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    pushUndoSnapshot();
    const [removed] = s.transactions.splice(idx, 1);
    saveState();
    return removed;
  }

  function addPlan(planData) {
    const s = getState();
    const plan = {
      id: D.uid('plan'),
      name: String(planData.name || '').trim(),
      category: String(planData.category || 'Lainnya'),
      targetAmount: sanitizeNumber(planData.targetAmount),
      targetDate: String(planData.targetDate || todayStr()),
      priority: D.PRIORITIES[planData.priority] ? planData.priority : 'Sedang',
      status: 'active',
      notes: String(planData.notes || '').trim(),
      createdAt: new Date().toISOString()
    };
    s.plans.push(plan);
    saveState();
    return plan;
  }

  function updatePlan(id, updates) {
    const s = getState();
    const idx = s.plans.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const prev = s.plans[idx];
    const next = {
      ...prev,
      ...updates,
      id: prev.id,
      targetAmount: updates.targetAmount !== undefined ? sanitizeNumber(updates.targetAmount) : prev.targetAmount
    };
    s.plans[idx] = next;
    // Update snapshot names on existing tx so labels stay crisp if renamed
    if (updates.name && updates.name !== prev.name) {
      s.transactions.forEach((tx) => {
        if (tx.planId === id) {
          tx.planNameSnapshot = updates.name;
        }
      });
    }
    saveState();
    return next;
  }

  function deletePlan(id, refundDestination) {
    const s = getState();
    const idx = s.plans.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    pushUndoSnapshot();
    const plan = s.plans[idx];
    const collected = getPlanCollected(id);

    if (collected > 0 && (refundDestination === 'main' || refundDestination === 'savings')) {
      s.transactions.push({
        id: D.uid('tx'),
        type: 'plan_refund',
        amount: collected,
        date: todayStr(),
        planId: null,
        planNameSnapshot: plan.name,
        destination: refundDestination,
        notes: `Pengembalian dana dari rencana yang dihapus: ${plan.name}`,
        createdAt: new Date().toISOString()
      });
    }

    // Detach planId cleanly on historical transactions while keeping snapshot name
    s.transactions.forEach((tx) => {
      if (tx.planId === id) {
        tx.planNameSnapshot = tx.planNameSnapshot || plan.name;
      }
    });

    s.plans.splice(idx, 1);
    saveState();
    return true;
  }

  function updateSettings(partial) {
    const s = getState();
    s.settings = { ...s.settings, ...partial };
    saveState();
    return s.settings;
  }

  window.FP.store = {
    loadState,
    saveState,
    getState,
    hasProfile,
    getProfile,
    completeOnboarding,
    updateProfile,
    logoutAndReset,
    resetDemoData,
    undoLastAction,
    importData,
    exportJsonString,
    todayStr,
    getMonthKey,
    formatDateID,
    formatMonthLabel,
    formatMoney,
    formatMoneyAxis,
    getAllIncomeSources,
    getAllExpenseCategories,
    computeMetrics,
    getPlanCollected,
    getTransactionsDesc,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addPlan,
    updatePlan,
    deletePlan,
    updateSettings,
    sanitizeNumber,
    sanitizeSignedNumber
  };
})();
