/* Financial Planning Pribadi — Main UI Controller & Interactivity */
(function () {
  window.FP = window.FP || {};
  const D = window.FP.data;
  const S = window.FP.store;
  const C = window.FP.charts;

  const ui = {
    view: 'dashboard',
    period: getCurrentMonthKey(),
    txTypeFilter: 'all',
    txCategoryFilter: 'all',
    txSearch: '',
    txIgnorePeriod: false,
    planStatusFilter: 'all',
    planSort: 'priority',
    expandedPlanLogs: new Set()
  };

  let confirmCallback = null;
  let lastFocusedEl = null;

  function getCurrentMonthKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseNumericInput(val) {
    const digits = String(val ?? '').replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function formatNumericInput(num) {
    const n = parseNumericInput(num);
    return n > 0 ? n.toLocaleString('id-ID') : '';
  }

  function bindMoneyMask(inputEl, onChange) {
    if (!inputEl) return;
    inputEl.addEventListener('input', () => {
      const n = parseNumericInput(inputEl.value);
      inputEl.value = n > 0 ? n.toLocaleString('id-ID') : '';
      if (typeof onChange === 'function') onChange(n);
    });
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  /* ================= TOAST ================= */
  function showToast(message, options) {
    const opts = options || {};
    const container = $('toast-container');
    if (!container) return;

    const el = document.createElement('div');
    el.className = 'fp-toast pointer-events-auto';
    const iconName = opts.type === 'error' ? 'alert-circle' : (opts.type === 'info' ? 'info' : 'check-circle-2');
    const iconColor = opts.type === 'error' ? '#FDBA74' : (opts.type === 'info' ? '#93C5FD' : '#6EE7B7');

    el.innerHTML = `
      <i data-lucide="${iconName}" class="w-4 h-4 shrink-0" style="color:${iconColor}"></i>
      <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
      ${opts.undo ? `<button type="button" class="text-xs font-bold text-[#6EE7B7] hover:underline px-1.5 py-0.5 rounded shrink-0">Urungkan</button>` : ''}
    `;

    container.appendChild(el);
    refreshIcons();

    if (opts.undo) {
      const undoBtn = el.querySelector('button');
      undoBtn.addEventListener('click', () => {
        if (S.undoLastAction()) {
          el.remove();
          renderAll();
          showToast('Tindakan dibatalkan dan data dipulihkan.', { type: 'info' });
        }
      });
    }

    const duration = opts.undo ? 5500 : 3200;
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, duration);
  }

  /* ================= MODALS ================= */
  function openModal(id) {
    const modal = $(id);
    if (!modal) return;
    lastFocusedEl = document.activeElement;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    refreshIcons();
    setTimeout(() => {
      const firstInput = modal.querySelector('input:not([type="hidden"]):not(.hidden), select:not(.hidden), button:not([data-close-modal])');
      if (firstInput) firstInput.focus();
    }, 60);
  }

  function closeModal(id) {
    const modal = $(id);
    if (!modal) return;
    modal.classList.remove('open');
    const anyOpen = document.querySelector('.fp-modal-backdrop.open');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  function openConfirm({ title, message, confirmLabel, showRefundPicker, onConfirm }) {
    $('modal-confirm-title').textContent = title || 'Konfirmasi';
    $('modal-confirm-message').textContent = message || 'Apakah Anda yakin ingin melanjutkan?';
    $('btn-confirm-ok').textContent = confirmLabel || 'Ya, Lanjutkan';

    const extra = $('confirm-extra-refund');
    if (showRefundPicker) {
      extra.classList.remove('hidden');
      $('confirm-refund-dest').value = 'main';
    } else {
      extra.classList.add('hidden');
    }

    confirmCallback = onConfirm;
    openModal('modal-confirm');
  }

  /* ================= ONBOARDING & PROFILE ================= */
  function getInitials(name) {
    const parts = String(name || 'RF').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'RF';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function populateJobSelect(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = D.JOB_OPTIONS.map((j) => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`).join('');
  }

  function showOnboardingScreen() {
    const ob = $('onboarding-screen');
    const shell = $('app-shell');
    const mobNav = $('mobile-bottom-nav');

    shell.classList.add('hidden');
    shell.classList.remove('flex');
    mobNav.classList.add('hidden');

    ob.classList.remove('hidden');
    ob.classList.add('flex');
    document.body.style.paddingBottom = '0';

    populateJobSelect($('ob-job'));
    $('ob-job').value = D.JOB_OPTIONS[0];
    $('ob-job-custom-wrap').classList.add('hidden');
    $('ob-job-custom').value = '';
    $('ob-error').classList.add('hidden');
    $('form-onboarding').reset();
    updateOnboardingModeHighlight();
    refreshIcons();
    setTimeout(() => $('ob-name')?.focus(), 80);
  }

  function showAppShell() {
    const ob = $('onboarding-screen');
    const shell = $('app-shell');
    const mobNav = $('mobile-bottom-nav');

    ob.classList.add('hidden');
    ob.classList.remove('flex');

    shell.classList.remove('hidden');
    shell.classList.add('flex');
    mobNav.classList.remove('hidden');
    document.body.style.paddingBottom = '';

    renderProfileUI();
    setView(ui.view || 'dashboard');
  }

  function updateOnboardingModeHighlight() {
    const selected = document.querySelector('input[name="ob-start-mode"]:checked')?.value || 'demo';
    document.querySelectorAll('[data-ob-mode-card]').forEach((card) => {
      card.classList.toggle('selected', card.getAttribute('data-ob-mode-card') === selected);
    });
  }

  function renderProfileUI() {
    const profile = S.getProfile();
    if (!profile) return;
    $('sidebar-avatar').textContent = getInitials(profile.name);
    $('sidebar-profile-name').textContent = profile.name;
    $('sidebar-profile-meta').textContent = `${profile.age} thn • ${profile.job}`;
  }

  function validateProfileInput(nameVal, ageVal, jobSelectVal, jobCustomVal) {
    const name = String(nameVal || '').trim();
    const age = Number(ageVal);
    const job = jobSelectVal === 'Lainnya' ? String(jobCustomVal || '').trim() : String(jobSelectVal || '').trim();

    if (!name || name.length < 2) {
      return { ok: false, error: 'Nama lengkap wajib diisi (minimal 2 karakter).' };
    }
    if (!Number.isInteger(age) || age < 15 || age > 100) {
      return { ok: false, error: 'Usia harus berupa angka antara 15 hingga 100 tahun.' };
    }
    if (!job) {
      return { ok: false, error: 'Silakan pilih atau ketik pekerjaan Anda.' };
    }
    return { ok: true, profile: { name, age, job } };
  }

  function handleOnboardingSubmit(e) {
    e.preventDefault();
    const errEl = $('ob-error');
    errEl.classList.add('hidden');

    const check = validateProfileInput(
      $('ob-name').value,
      $('ob-age').value,
      $('ob-job').value,
      $('ob-job-custom').value
    );
    if (!check.ok) {
      errEl.textContent = check.error;
      errEl.classList.remove('hidden');
      return;
    }

    const mode = document.querySelector('input[name="ob-start-mode"]:checked')?.value || 'demo';
    S.completeOnboarding(check.profile, mode);
    ui.period = getCurrentMonthKey();
    ui.view = 'dashboard';
    ui.txTypeFilter = 'all';
    ui.txCategoryFilter = 'all';
    ui.txSearch = '';
    showAppShell();
    showToast(
      mode === 'empty'
        ? `Halo, ${check.profile.name}! Ruang keuangan Anda siap dimulai dari nol.`
        : `Halo, ${check.profile.name}! Data contoh (demo) siap dieksplorasi.`
    );
  }

  function openEditProfileModal() {
    const profile = S.getProfile();
    if (!profile) return;
    populateJobSelect($('prof-job'));
    $('prof-name').value = profile.name;
    $('prof-age').value = profile.age;

    if (D.JOB_OPTIONS.includes(profile.job) && profile.job !== 'Lainnya') {
      $('prof-job').value = profile.job;
      $('prof-job-custom-wrap').classList.add('hidden');
      $('prof-job-custom').value = '';
    } else {
      $('prof-job').value = 'Lainnya';
      $('prof-job-custom-wrap').classList.remove('hidden');
      $('prof-job-custom').value = profile.job;
    }
    $('prof-error').classList.add('hidden');
    openModal('modal-profile');
  }

  function handleEditProfileSubmit(e) {
    e.preventDefault();
    const errEl = $('prof-error');
    errEl.classList.add('hidden');

    const check = validateProfileInput(
      $('prof-name').value,
      $('prof-age').value,
      $('prof-job').value,
      $('prof-job-custom').value
    );
    if (!check.ok) {
      errEl.textContent = check.error;
      errEl.classList.remove('hidden');
      return;
    }

    S.updateProfile(check.profile);
    closeModal('modal-profile');
    renderProfileUI();
    updatePageHeader();
    showToast('Profil berhasil diperbarui!');
  }

  function updatePageHeader() {
    const profile = S.getProfile();
    const greeting = profile ? `Halo, ${profile.name}!` : 'Dashboard Keuangan';
    const titles = {
      dashboard: [greeting, 'Ringkasan kas, tabungan, dan rencana keuangan pribadi Anda'],
      transactions: ['Riwayat Transaksi', 'Kelola pemasukkan, pengeluaran, transfer, dan log DiPlanning'],
      savings: ['TabunganKu', 'Saldo tabungan terpisah dari kas harian & target dana darurat'],
      planning: ['DiPlanning', 'Atur rencana keuangan pribadi, prioritas, dan alokasi dana']
    };
    const [t, s] = titles[ui.view] || titles.dashboard;
    $('page-title').textContent = t;
    $('page-subtitle').textContent = s;
  }

  /* ================= SIDEBAR & NAV ================= */
  function openMobileSidebar() {
    $('sidebar').classList.remove('-translate-x-full');
    $('sidebar-backdrop').classList.remove('hidden');
  }

  function closeMobileSidebar() {
    $('sidebar').classList.add('-translate-x-full');
    $('sidebar-backdrop').classList.add('hidden');
  }

  function setView(viewName) {
    ui.view = viewName;
    const views = ['dashboard', 'transactions', 'savings', 'planning'];
    views.forEach((v) => {
      const el = $(`view-${v}`);
      if (el) el.classList.toggle('hidden', v !== viewName);
    });

    // Update nav items
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      const isActive = btn.getAttribute('data-nav') === viewName;
      btn.classList.toggle('active', isActive);
      if (isActive) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    // Update header title & subtitle
    updatePageHeader();

    // Show KPI strip prominently on Dashboard (and keep compact on others? Actually showing on dashboard keeps other pages spacious and crisp!)
    $('kpi-section').classList.toggle('hidden', viewName !== 'dashboard');

    closeMobileSidebar();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ================= LABEL HELPERS ================= */
  function getPlanNameById(planId, fallbackSnapshot, metrics) {
    if (planId) {
      const found = metrics.plans.find((p) => p.id === planId);
      if (found) return found.name;
    }
    return fallbackSnapshot || 'Rencana (terhapus)';
  }

  function describeTx(tx, metrics) {
    if (tx.type === 'income') {
      const destLabel = tx.destination === 'savings'
        ? 'Langsung ke TabunganKu'
        : tx.destination === 'split'
          ? `Split: ${S.formatMoney(tx.savingsAmount)} ke TabunganKu`
          : 'Masuk ke Saldo Utama';
      return {
        typeLabel: 'Pemasukkan',
        badgeStyle: 'background:#DCFCE7; color:#15803D;',
        icon: 'arrow-down-left',
        title: tx.source || 'Pemasukkan',
        flow: destLabel,
        amountPrefix: '+',
        amountColor: 'color:#15803D;',
        filterGroup: 'income'
      };
    }
    if (tx.type === 'expense') {
      const fromPlan = tx.fundingSource === 'plan';
      const planName = fromPlan ? getPlanNameById(tx.planId, tx.planNameSnapshot, metrics) : null;
      return {
        typeLabel: 'Pengeluaran',
        badgeStyle: 'background:#FFEDD5; color:#C2410C;',
        icon: 'arrow-up-right',
        title: tx.category || 'Pengeluaran',
        flow: `${tx.paymentMethod || 'QRIS'} • ${fromPlan ? `Dari ${planName}` : 'Saldo Utama'}`,
        amountPrefix: '-',
        amountColor: 'color:#C2410C;',
        filterGroup: 'expense'
      };
    }
    if (tx.type === 'transfer') {
      const isWithdraw = tx.direction === 'savings_to_main';
      return {
        typeLabel: isWithdraw ? 'Tarik Tabungan' : 'Setor Tabungan',
        badgeStyle: 'background:#EFF6FF; color:#2563EB;',
        icon: isWithdraw ? 'arrow-up-from-line' : 'arrow-down-to-line',
        title: tx.reason || (isWithdraw ? 'Tarik ke Saldo Utama' : 'Setor ke TabunganKu'),
        flow: isWithdraw ? 'TabunganKu → Saldo Utama' : 'Saldo Utama → TabunganKu',
        amountPrefix: '',
        amountColor: 'color:#2563EB;',
        filterGroup: 'transfer'
      };
    }
    if (tx.type === 'adjustment') {
      const isInc = tx.direction !== 'decrease';
      const acc = tx.account === 'savings' ? 'TabunganKu' : 'Saldo Utama';
      return {
        typeLabel: 'Penyesuaian',
        badgeStyle: 'background:#EFF4F1; color:#0F766E;',
        icon: 'sliders-horizontal',
        title: tx.reason || 'Penyesuaian Saldo',
        flow: `Koreksi ${acc} (${isInc ? 'Tambah' : 'Kurang'})`,
        amountPrefix: isInc ? '+' : '-',
        amountColor: isInc ? 'color:#0F766E;' : 'color:#C2410C;',
        filterGroup: 'transfer'
      };
    }
    if (tx.type === 'plan_fund') {
      const pName = getPlanNameById(tx.planId, tx.planNameSnapshot, metrics);
      const src = tx.fundingSource === 'savings' ? 'TabunganKu' : 'Saldo Utama';
      return {
        typeLabel: 'Alokasi DiPlanning',
        badgeStyle: 'background:#F3E8FF; color:#7C3AED;',
        icon: 'target',
        title: pName,
        flow: `${src} → ${pName}`,
        amountPrefix: '',
        amountColor: 'color:#7C3AED;',
        filterGroup: 'planning'
      };
    }
    if (tx.type === 'plan_refund') {
      const pName = getPlanNameById(tx.planId, tx.planNameSnapshot, metrics);
      const dest = tx.destination === 'savings' ? 'TabunganKu' : 'Saldo Utama';
      return {
        typeLabel: 'Refund DiPlanning',
        badgeStyle: 'background:#F3E8FF; color:#6D28D9;',
        icon: 'corner-up-left',
        title: pName,
        flow: `${pName} → ${dest}`,
        amountPrefix: '+',
        amountColor: 'color:#0F766E;',
        filterGroup: 'planning'
      };
    }
    // plan_use
    const pName = getPlanNameById(tx.planId, tx.planNameSnapshot, metrics);
    return {
      typeLabel: 'Pakai DiPlanning',
      badgeStyle: 'background:#FEF3C7; color:#B45309;',
      icon: 'shopping-bag',
      title: `${tx.category || 'Pengeluaran'} (${pName})`,
      flow: `${tx.paymentMethod || 'Transfer'} • Dana ${pName}`,
      amountPrefix: '-',
      amountColor: 'color:#C2410C;',
      filterGroup: 'expense'
    };
  }

  /* ================= RENDERERS ================= */
  function renderPeriodOptions(metrics) {
    const sel = $('period-filter');
    const prev = ui.period;
    const monthsDesc = [...metrics.availableMonths].reverse();

    let html = `<option value="all">Semua Periode</option>`;
    monthsDesc.forEach((mk) => {
      html += `<option value="${mk}">${escapeHtml(S.formatMonthLabel(mk))}</option>`;
    });
    sel.innerHTML = html;

    if (prev === 'all' || metrics.availableMonths.includes(prev)) {
      sel.value = prev;
    } else {
      ui.period = monthsDesc[0] || 'all';
      sel.value = ui.period;
    }
  }

  function renderCurrencyControls() {
    const settings = S.getState().settings;
    $('currency-select').value = settings.currency;
    const compactBtn = $('btn-toggle-compact');
    compactBtn.textContent = settings.compactNumbers ? 'Ringkas' : 'Penuh';
    compactBtn.classList.toggle('bg-[#ECFDF5]', settings.compactNumbers);
    compactBtn.classList.toggle('text-[#0F766E]', settings.compactNumbers);
  }

  function renderSidebarSummary(metrics) {
    const s = S.getState();
    $('nav-tx-count').textContent = s.transactions.length;
    $('nav-plan-count').textContent = metrics.activePlanCount + metrics.achievedPlanCount;
    $('sidebar-net-worth').textContent = S.formatMoney(metrics.totalNetWorth);
    $('sidebar-main-bal').textContent = S.formatMoney(metrics.mainBalance);
    $('sidebar-savings-bal').textContent = S.formatMoney(metrics.savingsBalance);
    $('sidebar-planning-bal').textContent = S.formatMoney(metrics.totalPlanningCollected);
  }

  function renderKpis(metrics) {
    const isAll = ui.period === 'all';
    const settings = S.getState().settings;

    $('kpi-main-balance').textContent = S.formatMoney(metrics.mainBalance);
    const mainMetaEl = $('kpi-main-meta');
    if (metrics.mainBalance < 0) {
      mainMetaEl.innerHTML = `<span class="inline-block w-1.5 h-1.5 rounded-full bg-[#C2410C]"></span><span class="text-[#C2410C]">Perlu penyesuaian saldo</span>`;
    } else {
      mainMetaEl.innerHTML = `<span class="inline-block w-1.5 h-1.5 rounded-full bg-[#10B981]"></span><span>Aktif & likuid</span>`;
    }

    $('kpi-savings-balance').textContent = S.formatMoney(metrics.savingsBalance);
    if (settings.emergencyFundTarget > 0) {
      const pct = Math.min(100, (metrics.savingsBalance / settings.emergencyFundTarget) * 100);
      $('kpi-savings-meta').textContent = `Target darurat: ${pct.toFixed(0)}% tercapai`;
    } else {
      $('kpi-savings-meta').textContent = `${metrics.savingsLogs.length} riwayat mutasi`;
    }

    $('kpi-income-title').textContent = isAll ? 'Total Pemasukkan' : 'Pemasukkan Bulan Ini';
    $('kpi-income-amount').textContent = S.formatMoney(metrics.periodIncome);
    $('kpi-income-meta').textContent = `${metrics.periodIncomeSourcesCount} sumber pemasukkan`;

    $('kpi-expense-title').textContent = isAll ? 'Total Pengeluaran' : 'Pengeluaran Bulan Ini';
    $('kpi-expense-amount').textContent = S.formatMoney(metrics.periodExpense);
    const ratio = metrics.expenseRatio.toFixed(1).replace('.', ',');
    $('kpi-expense-meta').textContent = `${ratio}% dari pemasukkan`;

    $('kpi-planning-amount').textContent = S.formatMoney(metrics.totalPlanningCollected);
    $('kpi-planning-meta').textContent = `dari target ${S.formatMoney(metrics.totalPlanningTarget)}`;

    const net = metrics.periodIncome - metrics.periodExpense;
    const pill = $('dash-cashflow-pill');
    if (net >= 0) {
      pill.style.cssText = 'background:#ECFDF5; color:#0F766E; border:1px solid #A7F3D0;';
      pill.textContent = `Arus bersih (${S.formatMonthLabel(ui.period, true)}): +${S.formatMoney(net)}`;
    } else {
      pill.style.cssText = 'background:#FFEDD5; color:#C2410C; border:1px solid #FED7AA;';
      pill.textContent = `Arus bersih (${S.formatMonthLabel(ui.period, true)}): ${S.formatMoney(net)}`;
    }
  }

  function renderDashboard(metrics) {
    // Charts
    C.renderCashflowChart($('cashflow-chart'), metrics, ui.period);
    $('donut-subtitle').textContent = `${S.formatMonthLabel(ui.period)} • Klik kategori untuk filter`;
    C.renderDonutChart(
      $('donut-chart'),
      $('donut-legend'),
      $('donut-empty'),
      metrics,
      (clickedCat) => {
        ui.txTypeFilter = 'expense';
        ui.txCategoryFilter = clickedCat;
        ui.txIgnorePeriod = ui.period === 'all';
        setView('transactions');
      }
    );

    // Chart toggle buttons
    const isLine = C.getCashflowType() === 'line';
    const barBtn = $('chart-type-bar');
    const lineBtn = $('chart-type-line');
    barBtn.className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isLine ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#5C6B66] hover:text-[#18221F]'}`;
    lineBtn.className = `px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isLine ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#5C6B66] hover:text-[#18221F]'}`;

    // DiPlanning preview (top 4 active/achieved)
    const previewPlans = [...metrics.plans]
      .filter((p) => p.status !== 'used')
      .sort((a, b) => (D.PRIORITIES[b.priority]?.rank || 0) - (D.PRIORITIES[a.priority]?.rank || 0))
      .slice(0, 4);

    const planListEl = $('dash-planning-list');
    if (previewPlans.length === 0) {
      planListEl.innerHTML = `
        <div class="py-8 text-center text-xs text-[#5C6B66]">
          <div class="w-10 h-10 mx-auto rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center mb-2">
            <i data-lucide="target" class="w-5 h-5"></i>
          </div>
          Belum ada rencana aktif.
        </div>`;
    } else {
      planListEl.innerHTML = previewPlans.map((p) => {
        const pr = D.PRIORITIES[p.priority] || D.PRIORITIES.Sedang;
        const barColor = p.status === 'achieved' ? '#10B981' : '#7C3AED';
        return `
          <div class="fp-inset p-3.5 hover:border-[#CBD6D0] transition-colors">
            <div class="flex items-start justify-between gap-2 mb-1.5">
              <div class="min-w-0">
                <div class="text-xs font-bold text-[#18221F] truncate">${escapeHtml(p.name)}</div>
                <div class="text-[11px] text-[#5C6B66]">Target ${S.formatDateID(p.targetDate)}</div>
              </div>
              <span class="fp-badge shrink-0" style="background:${pr.bg}; color:${pr.color}; border:1px solid ${pr.border};">${escapeHtml(pr.label)}</span>
            </div>
            <div class="flex justify-between items-baseline text-[11px] tabular-nums mb-1.5">
              <span class="font-bold text-[#7C3AED]">${S.formatMoney(p.collected)}</span>
              <span class="text-[#5C6B66]">/ ${S.formatMoney(p.targetAmount)} (${p.pct.toFixed(0)}%)</span>
            </div>
            <div class="fp-progress-track h-2">
              <div class="fp-progress-fill" style="width:${p.pct}%; background:${barColor};"></div>
            </div>
          </div>`;
      }).join('');
    }

    // Recent transactions preview
    const recentTxs = S.getTransactionsDesc()
      .filter((tx) => ui.period === 'all' || S.getMonthKey(tx.date) === ui.period)
      .slice(0, 6);

    $('dash-recent-subtitle').textContent = `Menampilkan ${recentTxs.length} aktivitas terbaru (${S.formatMonthLabel(ui.period)})`;
    const recentEl = $('dash-recent-list');
    if (recentTxs.length === 0) {
      recentEl.innerHTML = `
        <div class="py-10 text-center text-xs text-[#5C6B66]">
          <div class="w-11 h-11 mx-auto rounded-xl bg-[#EFF4F1] text-[#7F8E89] flex items-center justify-center mb-2">
            <i data-lucide="calendar-x" class="w-5 h-5"></i>
          </div>
          Belum ada transaksi pada periode ini.
        </div>`;
    } else {
      recentEl.innerHTML = recentTxs.map((tx) => {
        const meta = describeTx(tx, metrics);
        return `
          <div class="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-[#F6F8F7] transition-colors border border-transparent hover:border-[#E4EAE7]">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style="${meta.badgeStyle}">
                <i data-lucide="${meta.icon}" class="w-4 h-4"></i>
              </span>
              <div class="min-w-0">
                <div class="text-[13px] font-semibold text-[#18221F] truncate">${escapeHtml(meta.title)}</div>
                <div class="text-[11px] text-[#5C6B66] truncate">${escapeHtml(S.formatDateID(tx.date))} • ${escapeHtml(meta.flow)}${tx.notes ? ` • ${escapeHtml(tx.notes)}` : ''}</div>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <div class="text-right tabular-nums">
                <div class="text-[13px] font-bold" style="${meta.amountColor}">${meta.amountPrefix}${escapeHtml(S.formatMoney(tx.amount))}</div>
                <div class="text-[10px] text-[#7F8E89]">${escapeHtml(meta.typeLabel)}</div>
              </div>
              <button type="button" data-edit-tx="${tx.id}" class="p-1.5 rounded-lg text-[#7F8E89] hover:text-[#0F766E] hover:bg-[#ECFDF5]" title="Edit transaksi" aria-label="Edit transaksi">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>`;
      }).join('');
    }
  }

  function renderTransactions(metrics) {
    // Populate category/source filter dynamically
    const catSel = $('tx-category-filter');
    const prevCat = ui.txCategoryFilter;
    const sources = S.getAllIncomeSources();
    const cats = S.getAllExpenseCategories();
    const planNames = [...new Set(metrics.plans.map((p) => p.name))];

    let catHtml = `<option value="all">Semua Kategori / Sumber</option>`;
    if (ui.txTypeFilter === 'all' || ui.txTypeFilter === 'income') {
      catHtml += `<optgroup label="Sumber Pemasukkan">`;
      sources.forEach((s) => { catHtml += `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`; });
      catHtml += `</optgroup>`;
    }
    if (ui.txTypeFilter === 'all' || ui.txTypeFilter === 'expense') {
      catHtml += `<optgroup label="Kategori Pengeluaran">`;
      cats.forEach((c) => { catHtml += `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`; });
      catHtml += `</optgroup>`;
    }
    if ((ui.txTypeFilter === 'all' || ui.txTypeFilter === 'planning') && planNames.length) {
      catHtml += `<optgroup label="Rencana DiPlanning">`;
      planNames.forEach((n) => { catHtml += `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`; });
      catHtml += `</optgroup>`;
    }
    catSel.innerHTML = catHtml;
    if ([...catSel.options].some((o) => o.value === prevCat)) {
      catSel.value = prevCat;
    } else {
      ui.txCategoryFilter = 'all';
      catSel.value = 'all';
    }

    // Update type chips
    document.querySelectorAll('[data-tx-type]').forEach((chip) => {
      chip.classList.toggle('active', chip.getAttribute('data-tx-type') === ui.txTypeFilter);
    });
    $('tx-ignore-period').checked = ui.txIgnorePeriod;

    // Filter rows
    const q = ui.txSearch.trim().toLowerCase();
    const allDesc = S.getTransactionsDesc();
    const filtered = allDesc.filter((tx) => {
      if (!ui.txIgnorePeriod && ui.period !== 'all' && S.getMonthKey(tx.date) !== ui.period) {
        return false;
      }
      const meta = describeTx(tx, metrics);

      if (ui.txTypeFilter !== 'all') {
        if (ui.txTypeFilter === 'planning') {
          if (!['plan_fund', 'plan_refund', 'plan_use'].includes(tx.type)) return false;
        } else if (meta.filterGroup !== ui.txTypeFilter) {
          return false;
        }
      }

      if (ui.txCategoryFilter !== 'all') {
        const pName = getPlanNameById(tx.planId, tx.planNameSnapshot, metrics);
        const matches = tx.source === ui.txCategoryFilter
          || tx.category === ui.txCategoryFilter
          || (['plan_fund', 'plan_refund', 'plan_use'].includes(tx.type) && pName === ui.txCategoryFilter);
        if (!matches) return false;
      }

      if (q) {
        const haystack = [
          meta.typeLabel,
          meta.title,
          meta.flow,
          tx.notes,
          tx.source,
          tx.category,
          tx.reason,
          tx.paymentMethod,
          tx.planNameSnapshot,
          tx.date
        ].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    // Summary strip for filtered items
    let sumInc = 0;
    let sumExp = 0;
    filtered.forEach((tx) => {
      if (tx.type === 'income') sumInc += tx.amount;
      if (tx.type === 'expense' || tx.type === 'plan_use') sumExp += tx.amount;
    });
    $('tx-sum-income').textContent = S.formatMoney(sumInc);
    $('tx-sum-expense').textContent = S.formatMoney(sumExp);
    const net = sumInc - sumExp;
    const netEl = $('tx-sum-net');
    netEl.textContent = (net > 0 ? '+' : '') + S.formatMoney(net);
    netEl.style.color = net >= 0 ? '#0F766E' : '#C2410C';

    // Table body
    const tbody = $('tx-table-body');
    const emptyState = $('tx-empty-state');
    const footer = $('tx-footer-bar');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyState.classList.remove('hidden');
      footer.classList.add('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    footer.classList.remove('hidden');
    $('tx-showing-count').textContent = `Menampilkan ${filtered.length} transaksi`;

    tbody.innerHTML = filtered.map((tx) => {
      const meta = describeTx(tx, metrics);
      return `
        <tr>
          <td class="whitespace-nowrap text-xs font-medium text-[#5C6B66] tabular-nums">${escapeHtml(S.formatDateID(tx.date))}</td>
          <td class="whitespace-nowrap">
            <span class="fp-badge" style="${meta.badgeStyle}">
              <i data-lucide="${meta.icon}" class="w-3 h-3"></i>
              ${escapeHtml(meta.typeLabel)}
            </span>
          </td>
          <td class="min-w-[200px]">
            <div class="font-semibold text-[#18221F] text-[13px]">${escapeHtml(meta.title)}</div>
            ${tx.notes ? `<div class="text-[11px] text-[#5C6B66] mt-0.5 line-clamp-2">${escapeHtml(tx.notes)}</div>` : ''}
          </td>
          <td class="text-xs text-[#5C6B66] whitespace-nowrap">${escapeHtml(meta.flow)}</td>
          <td class="text-right whitespace-nowrap font-bold tabular-nums text-[13px]" style="${meta.amountColor}">
            ${meta.amountPrefix}${escapeHtml(S.formatMoney(tx.amount))}
          </td>
          <td class="text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" data-edit-tx="${tx.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#0F766E] hover:bg-[#ECFDF5] transition-colors" title="Edit transaksi" aria-label="Edit transaksi">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-delete-tx="${tx.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#C2410C] hover:bg-[#FFEDD5] transition-colors" title="Hapus transaksi" aria-label="Hapus transaksi">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderSavings(metrics) {
    const target = S.getState().settings.emergencyFundTarget || 0;
    const bal = metrics.savingsBalance;
    $('savings-hero-balance').textContent = S.formatMoney(bal);
    $('savings-main-available').textContent = S.formatMoney(metrics.mainBalance);

    if (target > 0) {
      const pct = Math.max(0, Math.min(100, (bal / target) * 100));
      const rem = Math.max(0, target - bal);
      $('savings-target-amount').textContent = S.formatMoney(target);
      $('savings-target-pct').textContent = `${pct.toFixed(0)}%`;
      $('savings-target-bar').style.width = `${pct}%`;
      $('savings-target-remaining').textContent = rem > 0 ? S.formatMoney(rem) : 'Target Tercapai!';
      $('savings-hero-note').textContent = rem > 0
        ? `Kurang ${S.formatMoney(rem)} lagi untuk mencapai target dana darurat Anda.`
        : 'Selamat! Dana darurat di TabunganKu sudah memenuhi target yang ditetapkan.';
    } else {
      $('savings-target-amount').textContent = 'Belum diatur';
      $('savings-target-pct').textContent = '—';
      $('savings-target-bar').style.width = '0%';
      $('savings-target-remaining').textContent = '-';
      $('savings-hero-note').textContent = 'Klik "Ubah" di kartu Target Dana Darurat untuk menetapkan target opsional.';
    }

    const logs = metrics.savingsLogs;
    $('savings-log-count').textContent = `${logs.length} mutasi`;
    const tbody = $('savings-table-body');
    const empty = $('savings-empty-state');

    if (logs.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    tbody.innerHTML = logs.map((tx) => {
      let label = 'Mutasi';
      let badgeStyle = 'background:#EFF6FF; color:#2563EB;';
      let signedAmt = tx.amount;
      let prefix = '+';
      let amtColor = '#15803D';
      let desc = tx.notes || '-';

      if (tx.type === 'transfer') {
        if (tx.direction === 'savings_to_main') {
          label = 'Tarik ke Saldo Utama';
          badgeStyle = 'background:#FFEDD5; color:#C2410C;';
          prefix = '-';
          amtColor = '#C2410C';
          desc = tx.reason || tx.notes || 'Penarikan tabungan';
        } else {
          label = 'Setor dari Saldo Utama';
          badgeStyle = 'background:#EFF6FF; color:#2563EB;';
          prefix = '+';
          amtColor = '#2563EB';
          desc = tx.reason || tx.notes || 'Setoran tabungan';
        }
      } else if (tx.type === 'income') {
        signedAmt = tx.destination === 'savings' ? tx.amount : tx.savingsAmount;
        label = tx.destination === 'savings' ? 'Pemasukkan Langsung' : 'Split Pemasukkan';
        badgeStyle = 'background:#DCFCE7; color:#15803D;';
        prefix = '+';
        amtColor = '#15803D';
        desc = `${tx.source || 'Pemasukkan'}${tx.notes ? ` — ${tx.notes}` : ''}`;
      } else if (tx.type === 'plan_fund') {
        label = 'Alokasi ke DiPlanning';
        badgeStyle = 'background:#F3E8FF; color:#7C3AED;';
        prefix = '-';
        amtColor = '#7C3AED';
        desc = `${getPlanNameById(tx.planId, tx.planNameSnapshot, metrics)}${tx.notes ? ` — ${tx.notes}` : ''}`;
      } else if (tx.type === 'plan_refund') {
        label = 'Refund dari DiPlanning';
        badgeStyle = 'background:#ECFDF5; color:#0F766E;';
        prefix = '+';
        amtColor = '#0F766E';
        desc = `${getPlanNameById(tx.planId, tx.planNameSnapshot, metrics)}${tx.notes ? ` — ${tx.notes}` : ''}`;
      } else if (tx.type === 'adjustment') {
        const isInc = tx.direction !== 'decrease';
        label = 'Penyesuaian Tabungan';
        badgeStyle = 'background:#EFF4F1; color:#0F766E;';
        prefix = isInc ? '+' : '-';
        amtColor = isInc ? '#0F766E' : '#C2410C';
        desc = tx.reason || tx.notes || 'Koreksi saldo tabungan';
      }

      return `
        <tr>
          <td class="whitespace-nowrap text-xs font-medium text-[#5C6B66] tabular-nums">${escapeHtml(S.formatDateID(tx.date))}</td>
          <td class="whitespace-nowrap"><span class="fp-badge" style="${badgeStyle}">${escapeHtml(label)}</span></td>
          <td class="text-[13px] text-[#18221F]">${escapeHtml(desc)}</td>
          <td class="text-right whitespace-nowrap font-bold tabular-nums text-[13px]" style="color:${amtColor}">
            ${prefix}${escapeHtml(S.formatMoney(signedAmt))}
          </td>
          <td class="text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" data-edit-tx="${tx.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#0F766E] hover:bg-[#ECFDF5]" title="Edit" aria-label="Edit mutasi">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button type="button" data-delete-tx="${tx.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#C2410C] hover:bg-[#FFEDD5]" title="Hapus" aria-label="Hapus mutasi">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderPlanning(metrics) {
    $('plan-sum-collected').textContent = S.formatMoney(metrics.totalPlanningCollected);
    $('plan-sum-target').textContent = S.formatMoney(metrics.totalPlanningTarget);
    $('plan-sum-remaining').textContent = S.formatMoney(metrics.totalPlanningRemaining);

    let list = [...metrics.plans];
    if (ui.planStatusFilter !== 'all') {
      list = list.filter((p) => p.status === ui.planStatusFilter);
    }

    list.sort((a, b) => {
      // Push 'used' items to bottom when showing all
      if (ui.planStatusFilter === 'all') {
        if (a.status === 'used' && b.status !== 'used') return 1;
        if (b.status === 'used' && a.status !== 'used') return -1;
      }
      if (ui.planSort === 'date') return String(a.targetDate).localeCompare(String(b.targetDate));
      if (ui.planSort === 'progress') return b.pct - a.pct;
      if (ui.planSort === 'target') return b.targetAmount - a.targetAmount;
      return (D.PRIORITIES[b.priority]?.rank || 0) - (D.PRIORITIES[a.priority]?.rank || 0);
    });

    const grid = $('planning-cards-grid');
    const empty = $('planning-empty-state');

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    grid.innerHTML = list.map((p) => {
      const pr = D.PRIORITIES[p.priority] || D.PRIORITIES.Sedang;
      const catColor = D.CATEGORY_COLORS[p.category] || '#7C3AED';
      const catBg = D.CATEGORY_BG[p.category] || '#F3E8FF';
      const isAchieved = p.status === 'achieved';
      const isUsed = p.status === 'used';
      const barColor = isUsed ? '#94A3B8' : (isAchieved || p.pct >= 100 ? '#10B981' : '#7C3AED');

      let statusBadge = '';
      if (isAchieved) {
        statusBadge = `<span class="fp-badge bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]"><i data-lucide="check-circle-2" class="w-3 h-3"></i>Tercapai</span>`;
      } else if (isUsed) {
        statusBadge = `<span class="fp-badge bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]"><i data-lucide="package-check" class="w-3 h-3"></i>Digunakan</span>`;
      } else {
        statusBadge = `<span class="fp-badge bg-[#F3E8FF] text-[#7C3AED] border border-[#DDD6FE]">Berjalan</span>`;
      }

      let estText = '';
      if (isUsed) {
        estText = `Total dana pernah dipakai: ${S.formatMoney(p.totalUsed)}`;
      } else if (p.remaining <= 0) {
        estText = `Target nominal sudah terpenuhi 🎉`;
      } else if (p.isPastDue) {
        estText = `Tenggat terlewat • Sisa ${S.formatMoney(p.remaining)}`;
      } else {
        estText = `Est. ${S.formatMoney(p.monthlyNeeded)}/bln (${p.monthsLeft} bln lagi)`;
      }

      const logsExpanded = ui.expandedPlanLogs.has(p.id);
      const recentLogs = p.logs.slice(0, 5);

      return `
        <article class="fp-card fp-card-hover p-5 flex flex-col justify-between gap-4 ${isUsed ? 'opacity-80' : ''}">
          <div class="space-y-3.5">
            <!-- Header -->
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5 mb-2">
                  <span class="fp-badge" style="background:${catBg}; color:${catColor};">${escapeHtml(p.category)}</span>
                  <span class="fp-badge" style="background:${pr.bg}; color:${pr.color}; border:1px solid ${pr.border};">Prioritas ${escapeHtml(pr.label)}</span>
                  ${statusBadge}
                </div>
                <h3 class="text-base font-bold text-[#18221F] leading-snug">${escapeHtml(p.name)}</h3>
                ${p.notes ? `<p class="text-xs text-[#5C6B66] mt-1 line-clamp-2">${escapeHtml(p.notes)}</p>` : ''}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-edit-plan="${p.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#0F766E] hover:bg-[#ECFDF5]" title="Edit rencana" aria-label="Edit rencana">
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button type="button" data-delete-plan="${p.id}" class="p-1.5 rounded-lg text-[#5C6B66] hover:text-[#C2410C] hover:bg-[#FFEDD5]" title="Hapus rencana" aria-label="Hapus rencana">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

            <!-- Progress Numbers -->
            <div class="fp-inset p-3.5 space-y-2.5">
              <div class="flex items-end justify-between gap-2 tabular-nums">
                <div>
                  <div class="text-[11px] font-medium text-[#5C6B66]">Dana Terkumpul</div>
                  <div class="text-xl font-extrabold" style="color:${isUsed ? '#475569' : '#7C3AED'}">${S.formatMoney(p.collected)}</div>
                </div>
                <div class="text-right">
                  <div class="text-[11px] font-medium text-[#5C6B66]">Target Nominal</div>
                  <div class="text-sm font-bold text-[#18221F]">${S.formatMoney(p.targetAmount)}</div>
                </div>
              </div>

              <div class="fp-progress-track h-2.5">
                <div class="fp-progress-fill" style="width:${p.pct}%; background:${barColor};"></div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span class="font-bold text-[#18221F] tabular-nums">${p.pct.toFixed(1)}% tercapai</span>
                <span class="font-medium text-[#5C6B66] tabular-nums">Sisa: ${S.formatMoney(p.remaining)}</span>
              </div>
            </div>

            <!-- Metadata row -->
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6B66]">
              <span class="inline-flex items-center gap-1.5">
                <i data-lucide="calendar-clock" class="w-3.5 h-3.5 text-[#7C3AED]"></i>
                Target: <strong class="text-[#18221F]">${escapeHtml(S.formatDateID(p.targetDate))}</strong>
              </span>
              <span class="font-semibold text-[#B45309] tabular-nums">${escapeHtml(estText)}</span>
            </div>

            <!-- Collapsible Logs -->
            ${p.logs.length > 0 ? `
              <div>
                <button type="button" data-toggle-plan-log="${p.id}" class="text-[11px] font-semibold text-[#5C6B66] hover:text-[#7C3AED] inline-flex items-center gap-1">
                  <i data-lucide="${logsExpanded ? 'chevron-up' : 'chevron-down'}" class="w-3.5 h-3.5"></i>
                  <span>${logsExpanded ? 'Sembunyikan' : 'Lihat'} riwayat dana (${p.logs.length})</span>
                </button>
                ${logsExpanded ? `
                  <div class="mt-2 pt-2 border-t border-[#EEF2F0] space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                    ${recentLogs.map((log) => {
                      const isAdd = log.type === 'plan_fund';
                      const sign = isAdd ? '+' : '-';
                      const col = isAdd ? '#15803D' : '#C2410C';
                      const label = log.type === 'plan_fund'
                        ? `Dari ${log.fundingSource === 'savings' ? 'TabunganKu' : 'Saldo Utama'}`
                        : log.type === 'plan_refund'
                          ? `Refund ke ${log.destination === 'savings' ? 'TabunganKu' : 'Saldo Utama'}`
                          : `Dipakai (${log.category || 'Pengeluaran'})`;
                      return `
                        <div class="flex items-center justify-between text-[11px] py-1">
                          <div class="min-w-0 pr-2">
                            <span class="font-medium text-[#5C6B66] tabular-nums">${escapeHtml(S.formatDateID(log.date))}</span>
                            <span class="text-[#18221F] ml-1.5">${escapeHtml(label)}</span>
                          </div>
                          <span class="font-bold tabular-nums shrink-0" style="color:${col}">${sign}${escapeHtml(S.formatMoney(log.amount))}</span>
                        </div>`;
                    }).join('')}
                  </div>` : ''}
              </div>` : ''}
          </div>

          <!-- Actions -->
          <div class="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EEF2F0]">
            ${!isUsed ? `
              <button type="button" data-fund-plan="${p.id}" class="fp-btn fp-btn-planning text-xs py-2 px-3 flex-1 sm:flex-none">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                <span>Tambah Dana</span>
              </button>` : ''}
            <button type="button" data-use-plan="${p.id}" class="fp-btn fp-btn-outline text-xs py-2 px-3 ${p.collected <= 0 ? 'opacity-50' : ''}" ${p.collected <= 0 ? 'disabled title="Tambahkan dana terlebih dahulu"' : ''}>
              <i data-lucide="shopping-bag" class="w-3.5 h-3.5"></i>
              <span>Gunakan Dana</span>
            </button>
            ${!isUsed ? `
              <button type="button" data-toggle-achieved="${p.id}" class="fp-btn fp-btn-soft text-xs py-2 px-3 ml-auto">
                <i data-lucide="${isAchieved ? 'rotate-ccw' : 'check-circle-2'}" class="w-3.5 h-3.5 text-[#15803D]"></i>
                <span>${isAchieved ? 'Aktifkan' : 'Tandai Tercapai'}</span>
              </button>` : ''}
          </div>
        </article>`;
    }).join('');
  }

  function renderAll() {
    if (!S.hasProfile()) return;
    const metrics = S.computeMetrics(ui.period);
    renderProfileUI();
    updatePageHeader();
    renderPeriodOptions(metrics);
    renderCurrencyControls();
    renderSidebarSummary(metrics);
    renderKpis(metrics);

    if (ui.view === 'dashboard') renderDashboard(metrics);
    if (ui.view === 'transactions') renderTransactions(metrics);
    if (ui.view === 'savings') renderSavings(metrics);
    if (ui.view === 'planning') renderPlanning(metrics);

    refreshIcons();
  }

  /* ================= TRANSACTION MODAL LOGIC ================= */
  function populateTxSelects() {
    const metrics = S.computeMetrics('all');

    // Income sources
    const incSel = $('tx-income-source');
    const sources = S.getAllIncomeSources();
    incSel.innerHTML = sources.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')
      + `<option value="__custom__">+ Tulis sumber kustom...</option>`;

    // Expense categories
    const expCatSel = $('tx-expense-cat');
    const cats = S.getAllExpenseCategories();
    expCatSel.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')
      + `<option value="__custom__">+ Tulis kategori kustom...</option>`;

    // Payment methods
    $('tx-payment-method').innerHTML = D.PAYMENT_METHODS.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');

    // Expense funding sources (Saldo Utama + plans)
    const expSrcSel = $('tx-expense-source');
    const plansOptions = metrics.plans
      .filter((p) => p.status !== 'used' || p.collected > 0)
      .map((p) => `<option value="plan:${p.id}">DiPlanning: ${escapeHtml(p.name)} (${escapeHtml(S.formatMoney(p.collected))})</option>`)
      .join('');
    expSrcSel.innerHTML = `<option value="main">Saldo Utama (${escapeHtml(S.formatMoney(metrics.mainBalance))})</option>${plansOptions}`;

    // Plan fund select
    const planFundSel = $('tx-plan-select');
    const activePlans = metrics.plans.filter((p) => p.status !== 'used');
    if (activePlans.length === 0) {
      planFundSel.innerHTML = `<option value="">Belum ada rencana aktif — buat di menu DiPlanning</option>`;
    } else {
      planFundSel.innerHTML = activePlans.map((p) =>
        `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(S.formatMoney(p.collected))} / ${escapeHtml(S.formatMoney(p.targetAmount))})</option>`
      ).join('');
    }
  }

  function setTxMode(mode) {
    $('tx-mode').value = mode;
    document.querySelectorAll('#tx-mode-tabs .fp-seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
    $('fields-income').classList.toggle('hidden', mode !== 'income');
    $('fields-expense').classList.toggle('hidden', mode !== 'expense');
    $('fields-transfer').classList.toggle('hidden', mode !== 'transfer');
    $('fields-plan-fund').classList.toggle('hidden', mode !== 'plan_fund');

    const saveBtn = $('btn-save-tx');
    saveBtn.className = 'fp-btn ' + (
      mode === 'expense' ? 'fp-btn-expense' :
      mode === 'transfer' ? 'fp-btn-savings' :
      mode === 'plan_fund' ? 'fp-btn-planning' : 'fp-btn-primary'
    );
    $('tx-form-error').classList.add('hidden');
    updateTxDynamicUI();
  }

  function getSelectedSourceBalance(mode) {
    const metrics = S.computeMetrics('all');
    const editId = $('tx-edit-id').value;
    // If editing an existing transaction, add back its old impact on the same account so warning is accurate
    const oldTx = editId ? S.getState().transactions.find((t) => t.id === editId) : null;

    if (mode === 'expense') {
      const src = $('tx-expense-source').value;
      if (src.startsWith('plan:')) {
        const pid = src.slice(5);
        let bal = S.getPlanCollected(pid);
        if (oldTx && (oldTx.type === 'expense' || oldTx.type === 'plan_use') && oldTx.planId === pid) {
          bal += oldTx.amount;
        }
        return { label: 'Dana Rencana', balance: bal };
      }
      let bal = metrics.mainBalance;
      if (oldTx && oldTx.type === 'expense' && oldTx.fundingSource !== 'plan') bal += oldTx.amount;
      return { label: 'Saldo Utama', balance: bal };
    }

    if (mode === 'transfer') {
      const dir = $('tx-transfer-dir').value;
      if (dir === 'savings_to_main') {
        let bal = metrics.savingsBalance;
        if (oldTx && oldTx.type === 'transfer' && oldTx.direction === 'savings_to_main') bal += oldTx.amount;
        return { label: 'TabunganKu', balance: bal };
      }
      let bal = metrics.mainBalance;
      if (oldTx && oldTx.type === 'transfer' && oldTx.direction !== 'savings_to_main') bal += oldTx.amount;
      return { label: 'Saldo Utama', balance: bal };
    }

    if (mode === 'plan_fund') {
      const src = $('tx-plan-source').value;
      if (src === 'savings') {
        let bal = metrics.savingsBalance;
        if (oldTx && oldTx.type === 'plan_fund' && oldTx.fundingSource === 'savings') bal += oldTx.amount;
        return { label: 'TabunganKu', balance: bal };
      }
      let bal = metrics.mainBalance;
      if (oldTx && oldTx.type === 'plan_fund' && oldTx.fundingSource !== 'savings') bal += oldTx.amount;
      return { label: 'Saldo Utama', balance: bal };
    }

    return null;
  }

  function updateTxDynamicUI() {
    const mode = $('tx-mode').value;
    const amt = parseNumericInput($('tx-amount').value);

    // Income custom source & split preview
    if (mode === 'income') {
      const isCustom = $('tx-income-source').value === '__custom__';
      $('tx-income-source-custom').classList.toggle('hidden', !isCustom);

      const dest = $('tx-income-dest').value;
      $('income-split-box').classList.toggle('hidden', dest !== 'split');
      if (dest === 'split') {
        const splitVal = Math.min(amt, parseNumericInput($('tx-income-split-amt').value));
        $('income-split-main-preview').textContent = S.formatMoney(Math.max(0, amt - splitVal));
      }
      $('tx-balance-hint').classList.add('hidden');
      $('tx-overdraft-warning').classList.add('hidden');
      return;
    }

    // Expense custom category
    if (mode === 'expense') {
      $('tx-expense-cat-custom').classList.toggle('hidden', $('tx-expense-cat').value !== '__custom__');
    }

    // Transfer withdraw confirmation
    if (mode === 'transfer') {
      const isWithdraw = $('tx-transfer-dir').value === 'savings_to_main';
      $('withdraw-confirm-box').classList.toggle('hidden', !isWithdraw);
    }

    // Live balance check
    const info = getSelectedSourceBalance(mode);
    if (info) {
      $('tx-balance-hint').classList.remove('hidden');
      $('tx-balance-value').textContent = S.formatMoney(info.balance);
      $('tx-balance-value').style.color = info.balance < 0 ? '#C2410C' : '#0F766E';

      const over = amt > 0 && amt > info.balance;
      $('tx-overdraft-warning').classList.toggle('hidden', !over);
      if (over) {
        const shortfall = amt - info.balance;
        $('tx-overdraft-text').textContent =
          `Perhatian: Nominal (${S.formatMoney(amt)}) melebihi saldo ${info.label} (${S.formatMoney(info.balance)}). Kekurangan sebesar ${S.formatMoney(shortfall)}.`;
      } else {
        $('tx-allow-negative').checked = false;
      }
    }
  }

  function openNewTxModal(mode, prefill) {
    populateTxSelects();
    $('form-tx').reset();
    $('tx-edit-id').value = '';
    $('tx-mode-tabs').classList.remove('hidden');
    $('modal-tx-title').textContent = 'Catat Transaksi';
    $('tx-date').value = S.todayStr();
    $('tx-allow-negative').checked = false;
    $('tx-withdraw-ack').checked = false;
    $('tx-income-dest').value = 'main';
    $('tx-expense-source').value = 'main';
    $('tx-transfer-dir').value = 'main_to_savings';
    $('tx-plan-source').value = 'main';

    setTxMode(mode || 'income');

    if (prefill) {
      if (prefill.transferDir) $('tx-transfer-dir').value = prefill.transferDir;
      if (prefill.planId && [...$('tx-plan-select').options].some((o) => o.value === prefill.planId)) {
        $('tx-plan-select').value = prefill.planId;
      }
      if (prefill.expenseSource) $('tx-expense-source').value = prefill.expenseSource;
    }

    updateTxDynamicUI();
    openModal('modal-tx');
  }

  function openEditTxModal(txId) {
    const tx = S.getState().transactions.find((t) => t.id === txId);
    if (!tx) return;

    // Adjustments open their own clear editor/toast info or adjust modal; let's support inline quick edit for core types + adjustment!
    if (tx.type === 'adjustment') {
      showToast('Untuk mengoreksi penyesuaian, hapus baris ini lalu catat Penyesuaian Saldo baru.', { type: 'info' });
      return;
    }
    if (tx.type === 'plan_refund') {
      showToast('Riwayat refund otomatis dibuat saat menghapus rencana. Hapus baris ini jika tidak diperlukan.', { type: 'info' });
      return;
    }

    populateTxSelects();
    $('form-tx').reset();
    $('tx-edit-id').value = tx.id;
    $('tx-mode-tabs').classList.add('hidden');
    $('modal-tx-title').textContent = 'Edit Transaksi';
    $('tx-amount').value = formatNumericInput(tx.amount);
    $('tx-date').value = tx.date;
    $('tx-notes').value = tx.notes || '';
    $('tx-allow-negative').checked = true;
    $('tx-withdraw-ack').checked = true;

    if (tx.type === 'income') {
      setTxMode('income');
      const incSel = $('tx-income-source');
      if ([...incSel.options].some((o) => o.value === tx.source)) {
        incSel.value = tx.source;
      } else {
        incSel.value = '__custom__';
        $('tx-income-source-custom').value = tx.source || '';
      }
      $('tx-income-dest').value = tx.destination || 'main';
      $('tx-income-split-amt').value = formatNumericInput(tx.savingsAmount || 0);
    } else if (tx.type === 'expense' || tx.type === 'plan_use') {
      setTxMode('expense');
      const catSel = $('tx-expense-cat');
      if ([...catSel.options].some((o) => o.value === tx.category)) {
        catSel.value = tx.category;
      } else {
        catSel.value = '__custom__';
        $('tx-expense-cat-custom').value = tx.category || '';
      }
      $('tx-payment-method').value = tx.paymentMethod || 'QRIS';
      if (tx.type === 'plan_use' || tx.fundingSource === 'plan') {
        const val = `plan:${tx.planId}`;
        if ([...$('tx-expense-source').options].some((o) => o.value === val)) {
          $('tx-expense-source').value = val;
        }
      } else {
        $('tx-expense-source').value = 'main';
      }
    } else if (tx.type === 'transfer') {
      setTxMode('transfer');
      $('tx-transfer-dir').value = tx.direction || 'main_to_savings';
      $('tx-transfer-reason').value = tx.reason || '';
    } else if (tx.type === 'plan_fund') {
      setTxMode('plan_fund');
      if ([...$('tx-plan-select').options].some((o) => o.value === tx.planId)) {
        $('tx-plan-select').value = tx.planId;
      }
      $('tx-plan-source').value = tx.fundingSource || 'main';
    }

    updateTxDynamicUI();
    openModal('modal-tx');
  }

  function handleTxSubmit(e) {
    e.preventDefault();
    const errEl = $('tx-form-error');
    const showErr = (msg) => {
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    };
    errEl.classList.add('hidden');

    const editId = $('tx-edit-id').value;
    const oldTx = editId ? S.getState().transactions.find((t) => t.id === editId) : null;
    const mode = $('tx-mode').value;
    const amount = parseNumericInput($('tx-amount').value);
    const date = $('tx-date').value || S.todayStr();
    const notes = $('tx-notes').value.trim();

    if (amount <= 0) return showErr('Nominal harus lebih besar dari Rp 0.');

    // Check overdraft
    const balInfo = getSelectedSourceBalance(mode);
    if (balInfo && amount > balInfo.balance && !$('tx-allow-negative').checked) {
      return showErr(`Nominal melebihi saldo ${balInfo.label}. Centang konfirmasi di atas jika tetap ingin menyimpan.`);
    }

    let payload = null;

    if (mode === 'income') {
      const selSrc = $('tx-income-source').value;
      const source = selSrc === '__custom__' ? $('tx-income-source-custom').value.trim() : selSrc;
      if (!source) return showErr('Silakan pilih atau ketik sumber pemasukkan.');
      const destination = $('tx-income-dest').value;
      let savingsAmount = 0;
      if (destination === 'savings') savingsAmount = amount;
      if (destination === 'split') {
        savingsAmount = parseNumericInput($('tx-income-split-amt').value);
        if (savingsAmount <= 0 || savingsAmount >= amount) {
          return showErr('Nominal split ke TabunganKu harus antara Rp 1 dan kurang dari total pemasukkan.');
        }
      }
      payload = { type: 'income', amount, date, source, destination, savingsAmount, notes };
    } else if (mode === 'expense') {
      const selCat = $('tx-expense-cat').value;
      const category = selCat === '__custom__' ? $('tx-expense-cat-custom').value.trim() : selCat;
      if (!category) return showErr('Silakan pilih atau ketik kategori pengeluaran.');
      const paymentMethod = $('tx-payment-method').value;
      const srcVal = $('tx-expense-source').value;

      if (srcVal.startsWith('plan:')) {
        const planId = srcVal.slice(5);
        const plan = S.getState().plans.find((p) => p.id === planId);
        payload = {
          type: oldTx?.type === 'plan_use' ? 'plan_use' : 'expense',
          amount,
          date,
          category,
          paymentMethod,
          fundingSource: 'plan',
          planId,
          planNameSnapshot: plan?.name || oldTx?.planNameSnapshot || '',
          notes
        };
      } else {
        payload = {
          type: 'expense',
          amount,
          date,
          category,
          paymentMethod,
          fundingSource: 'main',
          planId: null,
          notes
        };
      }
    } else if (mode === 'transfer') {
      const direction = $('tx-transfer-dir').value;
      const reason = $('tx-transfer-reason').value.trim();
      if (!reason) return showErr('Mohon isi alasan transfer agar riwayat tetap jelas.');
      if (direction === 'savings_to_main' && !$('tx-withdraw-ack').checked) {
        return showErr('Centang kotak konfirmasi penarikan dana dari TabunganKu terlebih dahulu.');
      }
      payload = { type: 'transfer', amount, date, direction, reason, notes };
    } else if (mode === 'plan_fund') {
      const planId = $('tx-plan-select').value;
      if (!planId) return showErr('Pilih rencana DiPlanning tujuan terlebih dahulu.');
      const plan = S.getState().plans.find((p) => p.id === planId);
      const fundingSource = $('tx-plan-source').value;
      payload = {
        type: 'plan_fund',
        amount,
        date,
        planId,
        planNameSnapshot: plan?.name || '',
        fundingSource,
        notes
      };
    }

    if (editId) {
      S.updateTransaction(editId, payload);
      showToast('Transaksi berhasil diperbarui. Saldo & grafik dihitung ulang.');
    } else {
      S.addTransaction(payload);
      showToast('Transaksi baru berhasil dicatat!');
    }

    closeModal('modal-tx');
    renderAll();
  }

  /* ================= ADJUSTMENT MODAL LOGIC ================= */
  function openAdjustModal(defaultAccount) {
    $('form-adjust').reset();
    $('adj-account').value = defaultAccount || 'main';
    $('adj-method').value = 'set';
    $('adj-date').value = S.todayStr();
    $('adj-error').classList.add('hidden');
    updateAdjustPreview();
    openModal('modal-adjust');
  }

  function updateAdjustPreview() {
    const metrics = S.computeMetrics('all');
    const acc = $('adj-account').value;
    const current = acc === 'savings' ? metrics.savingsBalance : metrics.mainBalance;
    const method = $('adj-method').value;
    const val = parseNumericInput($('adj-amount').value);

    $('adj-current-balance').textContent = S.formatMoney(current);
    const label = $('adj-amount-label');
    const preview = $('adj-diff-preview');

    if (method === 'set') {
      label.textContent = 'Saldo Akhir Sebenarnya (Rp) *';
      if ($('adj-amount').value.trim() !== '') {
        const diff = val - current;
        preview.textContent = diff === 0
          ? 'Tidak ada selisih dengan saldo tercatat.'
          : `Selisih penyesuaian: ${diff > 0 ? '+' : ''}${S.formatMoney(diff)}`;
        preview.style.color = diff >= 0 ? '#0F766E' : '#C2410C';
      } else {
        preview.textContent = '';
      }
    } else if (method === 'increase') {
      label.textContent = 'Nominal Tambahan (Rp) *';
      preview.textContent = val > 0 ? `Saldo baru menjadi: ${S.formatMoney(current + val)}` : '';
      preview.style.color = '#0F766E';
    } else {
      label.textContent = 'Nominal Pengurangan (Rp) *';
      preview.textContent = val > 0 ? `Saldo baru menjadi: ${S.formatMoney(current - val)}` : '';
      preview.style.color = '#C2410C';
    }
  }

  function handleAdjustSubmit(e) {
    e.preventDefault();
    const errEl = $('adj-error');
    errEl.classList.add('hidden');

    const metrics = S.computeMetrics('all');
    const account = $('adj-account').value;
    const current = account === 'savings' ? metrics.savingsBalance : metrics.mainBalance;
    const method = $('adj-method').value;
    const inputVal = parseNumericInput($('adj-amount').value);
    const date = $('adj-date').value || S.todayStr();
    const reason = $('adj-reason').value.trim();

    if (!reason) {
      errEl.textContent = 'Alasan penyesuaian wajib diisi.';
      errEl.classList.remove('hidden');
      return;
    }

    let direction = 'increase';
    let amount = inputVal;
    if (method === 'set') {
      const diff = inputVal - current;
      if (diff === 0) {
        errEl.textContent = 'Saldo baru sama dengan saldo saat ini — tidak ada koreksi yang diperlukan.';
        errEl.classList.remove('hidden');
        return;
      }
      direction = diff > 0 ? 'increase' : 'decrease';
      amount = Math.abs(diff);
    } else {
      if (inputVal <= 0) {
        errEl.textContent = 'Nominal koreksi harus lebih dari Rp 0.';
        errEl.classList.remove('hidden');
        return;
      }
      direction = method;
    }

    S.addTransaction({
      type: 'adjustment',
      account,
      direction,
      amount,
      date,
      reason,
      notes: `Saldo sebelumnya ${S.formatMoney(current, { currency: 'IDR', compact: false })}`
    });

    closeModal('modal-adjust');
    renderAll();
    showToast(`Penyesuaian ${account === 'savings' ? 'TabunganKu' : 'Saldo Utama'} berhasil disimpan.`);
  }

  /* ================= DIPLANNING MODAL LOGIC ================= */
  function populatePlanCategorySelects() {
    $('plan-category').innerHTML = D.PLAN_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    $('use-category').innerHTML = S.getAllExpenseCategories().map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    $('use-method').innerHTML = D.PAYMENT_METHODS.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
  }

  function openNewPlanModal() {
    populatePlanCategorySelects();
    $('form-plan').reset();
    $('plan-edit-id').value = '';
    $('modal-plan-title').textContent = 'Rencana DiPlanning Baru';
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    $('plan-target-date').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(Math.min(25, d.getDate())).padStart(2, '0')}`;
    $('plan-priority').value = 'Sedang';
    $('plan-error').classList.add('hidden');
    openModal('modal-plan');
  }

  function openEditPlanModal(planId) {
    const plan = S.getState().plans.find((p) => p.id === planId);
    if (!plan) return;
    populatePlanCategorySelects();
    $('form-plan').reset();
    $('plan-edit-id').value = plan.id;
    $('modal-plan-title').textContent = 'Edit Rencana DiPlanning';
    $('plan-name').value = plan.name;
    $('plan-category').value = D.PLAN_CATEGORIES.includes(plan.category) ? plan.category : 'Lainnya';
    $('plan-priority').value = plan.priority;
    $('plan-target-amount').value = formatNumericInput(plan.targetAmount);
    $('plan-target-date').value = plan.targetDate;
    $('plan-notes').value = plan.notes || '';
    $('plan-error').classList.add('hidden');
    openModal('modal-plan');
  }

  function handlePlanSubmit(e) {
    e.preventDefault();
    const errEl = $('plan-error');
    errEl.classList.add('hidden');

    const editId = $('plan-edit-id').value;
    const name = $('plan-name').value.trim();
    const category = $('plan-category').value;
    const priority = $('plan-priority').value;
    const targetAmount = parseNumericInput($('plan-target-amount').value);
    const targetDate = $('plan-target-date').value;
    const notes = $('plan-notes').value.trim();

    if (!name) {
      errEl.textContent = 'Nama rencana tidak boleh kosong.';
      errEl.classList.remove('hidden');
      return;
    }
    if (targetAmount <= 0) {
      errEl.textContent = 'Target nominal harus lebih dari Rp 0.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!targetDate) {
      errEl.textContent = 'Pilih target tanggal rencana.';
      errEl.classList.remove('hidden');
      return;
    }

    if (editId) {
      S.updatePlan(editId, { name, category, priority, targetAmount, targetDate, notes });
      showToast('Rencana DiPlanning berhasil diperbarui.');
    } else {
      S.addPlan({ name, category, priority, targetAmount, targetDate, notes });
      showToast('Rencana DiPlanning baru berhasil dibuat!');
    }

    closeModal('modal-plan');
    renderAll();
  }

  function openUsePlanModal(planId) {
    const metrics = S.computeMetrics('all');
    const plan = metrics.plans.find((p) => p.id === planId);
    if (!plan || plan.collected <= 0) return;

    populatePlanCategorySelects();
    $('form-plan-use').reset();
    $('use-plan-id').value = plan.id;
    $('use-plan-name').textContent = plan.name;
    $('use-plan-available').textContent = S.formatMoney(plan.collected);
    $('use-amount').value = formatNumericInput(plan.collected);
    $('use-date').value = S.todayStr();
    $('use-category').value = S.getAllExpenseCategories().includes(plan.category) ? plan.category : 'Belanja Barang';
    $('use-method').value = 'Transfer';
    $('use-mark-used').checked = true;
    $('use-notes').value = `Realisasi rencana: ${plan.name}`;
    $('use-error').classList.add('hidden');
    openModal('modal-plan-use');
  }

  function handleUsePlanSubmit(e) {
    e.preventDefault();
    const errEl = $('use-error');
    errEl.classList.add('hidden');

    const planId = $('use-plan-id').value;
    const plan = S.getState().plans.find((p) => p.id === planId);
    if (!plan) return;

    const available = S.getPlanCollected(planId);
    const amount = parseNumericInput($('use-amount').value);
    const date = $('use-date').value || S.todayStr();
    const category = $('use-category').value;
    const paymentMethod = $('use-method').value;
    const notes = $('use-notes').value.trim();
    const markUsed = $('use-mark-used').checked;

    if (amount <= 0) {
      errEl.textContent = 'Nominal yang digunakan harus lebih dari Rp 0.';
      errEl.classList.remove('hidden');
      return;
    }
    if (amount > available) {
      errEl.textContent = `Nominal melebihi dana terkumpul (${S.formatMoney(available)}).`;
      errEl.classList.remove('hidden');
      return;
    }

    S.addTransaction({
      type: 'plan_use',
      planId,
      planNameSnapshot: plan.name,
      amount,
      date,
      category,
      paymentMethod,
      notes
    });

    if (markUsed) {
      S.updatePlan(planId, { status: 'used' });
    }

    closeModal('modal-plan-use');
    renderAll();
    showToast(`Penggunaan dana "${plan.name}" tercatat sebagai pengeluaran!`);
  }

  /* ================= EXPORT / IMPORT / RESET ================= */
  function handleExportJson() {
    const json = S.exportJsonString();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruang-finansial-${S.todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Data berhasil diekspor ke file JSON.');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = S.importData(parsed);
        if (!res.ok) {
          showToast(res.error || 'File JSON tidak valid.', { type: 'error' });
          return;
        }
        renderAll();
        showToast('Data JSON berhasil diimpor & seluruh saldo diperbarui!', { undo: true });
      } catch (err) {
        showToast('Gagal membaca file JSON. Pastikan format file benar.', { type: 'error' });
      }
    };
    reader.readAsText(file);
  }

  /* ================= EVENT BINDINGS ================= */
  function bindEvents() {
    // Sidebar mobile drawer
    $('btn-open-sidebar').addEventListener('click', openMobileSidebar);
    $('btn-close-sidebar').addEventListener('click', closeMobileSidebar);
    $('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Onboarding form bindings
    $('form-onboarding').addEventListener('submit', handleOnboardingSubmit);
    $('ob-job').addEventListener('change', (e) => {
      $('ob-job-custom-wrap').classList.toggle('hidden', e.target.value !== 'Lainnya');
      if (e.target.value === 'Lainnya') $('ob-job-custom').focus();
    });
    document.querySelectorAll('input[name="ob-start-mode"]').forEach((radio) => {
      radio.addEventListener('change', updateOnboardingModeHighlight);
    });

    // Profile edit & logout bindings
    $('btn-edit-profile').addEventListener('click', openEditProfileModal);
    $('prof-job').addEventListener('change', (e) => {
      $('prof-job-custom-wrap').classList.toggle('hidden', e.target.value !== 'Lainnya');
      if (e.target.value === 'Lainnya') $('prof-job-custom').focus();
    });
    $('form-profile').addEventListener('submit', handleEditProfileSubmit);
    $('btn-logout-account').addEventListener('click', () => {
      const prof = S.getProfile();
      openConfirm({
        title: 'Keluar / Ganti Akun?',
        message: `Profil "${prof?.name || 'Saat ini'}" beserta seluruh data lokal di browser ini akan dihapus dan direset ke halaman Daftar Akun. Ekspor JSON terlebih dahulu jika Anda ingin menyimpan cadangan.`,
        confirmLabel: 'Ya, Keluar & Reset',
        onConfirm() {
          closeMobileSidebar();
          S.logoutAndReset();
          showOnboardingScreen();
          showToast('Sesi berakhir. Silakan daftar akun baru untuk memulai.', { type: 'info' });
        }
      });
    });

    // Nav buttons
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.getAttribute('data-nav')));
    });

    // Inline view links
    document.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.getAttribute('data-go')));
    });

    // Clickable KPI cards
    document.querySelectorAll('[data-kpi-nav]').forEach((card) => {
      const go = () => {
        const target = card.getAttribute('data-kpi-nav');
        if (target === 'savings') setView('savings');
        else if (target === 'planning') setView('planning');
        else if (target === 'income') {
          ui.txTypeFilter = 'income';
          ui.txCategoryFilter = 'all';
          ui.txIgnorePeriod = false;
          setView('transactions');
        } else if (target === 'expense') {
          ui.txTypeFilter = 'expense';
          ui.txCategoryFilter = 'all';
          ui.txIgnorePeriod = false;
          setView('transactions');
        }
      };
      card.addEventListener('click', go);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });

    // Topbar controls
    $('period-filter').addEventListener('change', (e) => {
      ui.period = e.target.value;
      renderAll();
    });

    $('currency-select').addEventListener('change', (e) => {
      S.updateSettings({ currency: e.target.value });
      renderAll();
      showToast(`Format tampilan diubah ke ${e.target.value}.`, { type: 'info' });
    });

    $('btn-toggle-compact').addEventListener('click', () => {
      const cur = S.getState().settings.compactNumbers;
      S.updateSettings({ compactNumbers: !cur });
      renderAll();
    });

    $('btn-new-tx').addEventListener('click', () => openNewTxModal('income'));
    $('btn-empty-new-tx').addEventListener('click', () => openNewTxModal('income'));

    // Quick actions
    document.querySelectorAll('[data-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-quick');
        if (action === 'income') openNewTxModal('income');
        else if (action === 'expense') openNewTxModal('expense');
        else if (action === 'transfer_to_savings') openNewTxModal('transfer', { transferDir: 'main_to_savings' });
        else if (action === 'plan_fund') openNewTxModal('plan_fund');
        else if (action === 'adjust_main') openAdjustModal('main');
      });
    });

    // Chart type toggle
    $('chart-type-bar').addEventListener('click', () => {
      C.setCashflowType('bar');
      renderDashboard(S.computeMetrics(ui.period));
      refreshIcons();
    });
    $('chart-type-line').addEventListener('click', () => {
      C.setCashflowType('line');
      renderDashboard(S.computeMetrics(ui.period));
      refreshIcons();
    });

    // Export / Import / Reset
    $('btn-export-json').addEventListener('click', handleExportJson);
    $('btn-import-json').addEventListener('click', () => $('import-file-input').click());
    $('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      handleImportFile(file);
      e.target.value = '';
    });
    $('btn-reset-demo').addEventListener('click', () => {
      openConfirm({
        title: 'Reset ke Demo Data?',
        message: 'Semua transaksi dan rencana saat ini akan diganti dengan data contoh awal. Anda tetap bisa menekan "Urungkan" setelah reset.',
        confirmLabel: 'Ya, Reset Data',
        onConfirm() {
          S.resetDemoData();
          ui.period = getCurrentMonthKey();
          renderAll();
          showToast('Data berhasil dikembalikan ke demo awal.', { undo: true });
        }
      });
    });

    // Transaction filters
    document.querySelectorAll('[data-tx-type]').forEach((chip) => {
      chip.addEventListener('click', () => {
        ui.txTypeFilter = chip.getAttribute('data-tx-type');
        ui.txCategoryFilter = 'all';
        renderTransactions(S.computeMetrics(ui.period));
        refreshIcons();
      });
    });
    $('tx-ignore-period').addEventListener('change', (e) => {
      ui.txIgnorePeriod = e.target.checked;
      renderTransactions(S.computeMetrics(ui.period));
      refreshIcons();
    });
    $('tx-search').addEventListener('input', (e) => {
      ui.txSearch = e.target.value;
      renderTransactions(S.computeMetrics(ui.period));
      refreshIcons();
    });
    $('tx-category-filter').addEventListener('change', (e) => {
      ui.txCategoryFilter = e.target.value;
      renderTransactions(S.computeMetrics(ui.period));
      refreshIcons();
    });
    $('btn-tx-clear-filters').addEventListener('click', () => {
      ui.txTypeFilter = 'all';
      ui.txCategoryFilter = 'all';
      ui.txSearch = '';
      ui.txIgnorePeriod = false;
      $('tx-search').value = '';
      renderTransactions(S.computeMetrics(ui.period));
      refreshIcons();
    });

    // Savings page buttons
    $('btn-savings-deposit').addEventListener('click', () => openNewTxModal('transfer', { transferDir: 'main_to_savings' }));
    $('btn-savings-withdraw').addEventListener('click', () => openNewTxModal('transfer', { transferDir: 'savings_to_main' }));
    $('btn-savings-adjust').addEventListener('click', () => openAdjustModal('savings'));
    $('btn-edit-emergency-target').addEventListener('click', () => {
      const cur = S.getState().settings.emergencyFundTarget || 0;
      $('emergency-target-input').value = formatNumericInput(cur);
      openModal('modal-target');
    });
    $('form-target').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = parseNumericInput($('emergency-target-input').value);
      S.updateSettings({ emergencyFundTarget: val });
      closeModal('modal-target');
      renderAll();
      showToast('Target dana darurat berhasil diperbarui.');
    });

    // Planning page buttons
    $('btn-new-plan').addEventListener('click', openNewPlanModal);
    $('btn-empty-new-plan').addEventListener('click', openNewPlanModal);
    $('plan-status-filter').addEventListener('change', (e) => {
      ui.planStatusFilter = e.target.value;
      renderPlanning(S.computeMetrics(ui.period));
      refreshIcons();
    });
    $('plan-sort').addEventListener('change', (e) => {
      ui.planSort = e.target.value;
      renderPlanning(S.computeMetrics(ui.period));
      refreshIcons();
    });

    // Transaction modal bindings
    document.querySelectorAll('#tx-mode-tabs .fp-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTxMode(btn.getAttribute('data-mode')));
    });
    bindMoneyMask($('tx-amount'), updateTxDynamicUI);
    bindMoneyMask($('tx-income-split-amt'), updateTxDynamicUI);
    bindMoneyMask($('adj-amount'), updateAdjustPreview);
    bindMoneyMask($('plan-target-amount'));
    bindMoneyMask($('use-amount'));
    bindMoneyMask($('emergency-target-input'));

    ['tx-income-source', 'tx-income-dest', 'tx-expense-cat', 'tx-expense-source', 'tx-transfer-dir', 'tx-plan-source'].forEach((id) => {
      $(id).addEventListener('change', updateTxDynamicUI);
    });
    document.querySelectorAll('[data-split-pct]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pct = Number(btn.getAttribute('data-split-pct'));
        const total = parseNumericInput($('tx-amount').value);
        if (total <= 0) return;
        const splitVal = Math.round((total * pct) / 100);
        $('tx-income-split-amt').value = formatNumericInput(splitVal);
        updateTxDynamicUI();
      });
    });

    $('form-tx').addEventListener('submit', handleTxSubmit);

    // Adjustment modal bindings
    ['adj-account', 'adj-method'].forEach((id) => $(id).addEventListener('change', updateAdjustPreview));
    $('form-adjust').addEventListener('submit', handleAdjustSubmit);

    // Plan modals
    $('form-plan').addEventListener('submit', handlePlanSubmit);
    $('form-plan-use').addEventListener('submit', handleUsePlanSubmit);

    // Confirm modal buttons
    $('btn-confirm-cancel').addEventListener('click', () => {
      confirmCallback = null;
      closeModal('modal-confirm');
    });
    $('btn-confirm-ok').addEventListener('click', () => {
      const cb = confirmCallback;
      confirmCallback = null;
      closeModal('modal-confirm');
      if (typeof cb === 'function') cb();
    });

    // Close modals via buttons or backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    document.querySelectorAll('.fp-modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop.id);
      });
    });

    // Global Escape key handler
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const openModals = [...document.querySelectorAll('.fp-modal-backdrop.open')];
        if (openModals.length > 0) {
          closeModal(openModals[openModals.length - 1].id);
        } else {
          closeMobileSidebar();
        }
      }
    });

    // Delegated click handler for dynamic rows & cards
    document.addEventListener('click', (e) => {
      const editTxBtn = e.target.closest('[data-edit-tx]');
      if (editTxBtn) {
        openEditTxModal(editTxBtn.getAttribute('data-edit-tx'));
        return;
      }

      const delTxBtn = e.target.closest('[data-delete-tx]');
      if (delTxBtn) {
        const id = delTxBtn.getAttribute('data-delete-tx');
        openConfirm({
          title: 'Hapus Transaksi?',
          message: 'Menghapus transaksi ini akan menghitung ulang Saldo Utama, TabunganKu, DiPlanning, dan semua grafik secara otomatis.',
          confirmLabel: 'Hapus',
          onConfirm() {
            S.deleteTransaction(id);
            renderAll();
            showToast('Transaksi berhasil dihapus.', { undo: true });
          }
        });
        return;
      }

      const fundPlanBtn = e.target.closest('[data-fund-plan]');
      if (fundPlanBtn) {
        openNewTxModal('plan_fund', { planId: fundPlanBtn.getAttribute('data-fund-plan') });
        return;
      }

      const editPlanBtn = e.target.closest('[data-edit-plan]');
      if (editPlanBtn) {
        openEditPlanModal(editPlanBtn.getAttribute('data-edit-plan'));
        return;
      }

      const usePlanBtn = e.target.closest('[data-use-plan]');
      if (usePlanBtn && !usePlanBtn.disabled) {
        openUsePlanModal(usePlanBtn.getAttribute('data-use-plan'));
        return;
      }

      const toggleAchievedBtn = e.target.closest('[data-toggle-achieved]');
      if (toggleAchievedBtn) {
        const pid = toggleAchievedBtn.getAttribute('data-toggle-achieved');
        const plan = S.getState().plans.find((p) => p.id === pid);
        if (!plan) return;
        const nextStatus = plan.status === 'achieved' ? 'active' : 'achieved';
        S.updatePlan(pid, { status: nextStatus });
        renderAll();
        showToast(nextStatus === 'achieved'
          ? `Selamat! "${plan.name}" ditandai Tercapai.`
          : `"${plan.name}" diaktifkan kembali.`);
        return;
      }

      const delPlanBtn = e.target.closest('[data-delete-plan]');
      if (delPlanBtn) {
        const pid = delPlanBtn.getAttribute('data-delete-plan');
        const plan = S.getState().plans.find((p) => p.id === pid);
        if (!plan) return;
        const collected = S.getPlanCollected(pid);
        openConfirm({
          title: `Hapus "${plan.name}"?`,
          message: collected > 0
            ? `Rencana ini masih memiliki dana terkumpul sebesar ${S.formatMoney(collected)}. Pilih rekening tujuan pengembalian dana.`
            : 'Rencana ini tidak memiliki dana terkumpul dan akan dihapus dari daftar DiPlanning.',
          confirmLabel: 'Hapus Rencana',
          showRefundPicker: collected > 0,
          onConfirm() {
            const refundDest = collected > 0 ? $('confirm-refund-dest').value : null;
            S.deletePlan(pid, refundDest);
            renderAll();
            showToast(`Rencana "${plan.name}" berhasil dihapus.`, { undo: true });
          }
        });
        return;
      }

      const toggleLogBtn = e.target.closest('[data-toggle-plan-log]');
      if (toggleLogBtn) {
        const pid = toggleLogBtn.getAttribute('data-toggle-plan-log');
        if (ui.expandedPlanLogs.has(pid)) ui.expandedPlanLogs.delete(pid);
        else ui.expandedPlanLogs.add(pid);
        renderPlanning(S.computeMetrics(ui.period));
        refreshIcons();
      }
    });
  }

  /* ================= BOOT ================= */
  function init() {
    S.loadState();
    bindEvents();
    if (S.hasProfile()) {
      showAppShell();
    } else {
      showOnboardingScreen();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
