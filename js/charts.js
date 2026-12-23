/* Financial Planning Pribadi — Chart.js Visualizations */
(function () {
  window.FP = window.FP || {};
  const D = window.FP.data;
  const S = window.FP.store;

  let cashflowChart = null;
  let donutChart = null;
  let cashflowType = 'bar'; // 'bar' or 'line'

  function setCashflowType(type) {
    cashflowType = type === 'line' ? 'line' : 'bar';
  }

  function getCashflowType() {
    return cashflowType;
  }

  function getMonthKeysForChart(metrics, selectedPeriod) {
    const all = metrics.availableMonths;
    if (selectedPeriod === 'all') {
      return all.slice(-12);
    }
    // Show up to 6 months ending at selectedPeriod (or surrounding if needed)
    const idx = all.indexOf(selectedPeriod);
    if (idx === -1) return all.slice(-6);
    const start = Math.max(0, idx - 5);
    const end = Math.min(all.length, start + 6);
    return all.slice(Math.max(0, end - 6), end);
  }

  function renderCashflowChart(canvas, metrics, selectedPeriod) {
    if (!canvas || typeof Chart === 'undefined') return;
    const keys = getMonthKeysForChart(metrics, selectedPeriod);
    const labels = keys.map((k) => S.formatMonthLabel(k, true));
    const incomeData = keys.map((k) => (metrics.monthlySeries[k]?.income || 0));
    const expenseData = keys.map((k) => (metrics.monthlySeries[k]?.expense || 0));
    const netData = keys.map((_, i) => incomeData[i] - expenseData[i]);

    const ctx = canvas.getContext('2d');
    if (cashflowChart) {
      cashflowChart.destroy();
      cashflowChart = null;
    }

    const isLine = cashflowType === 'line';

    const datasets = isLine
      ? [
          {
            label: 'Pemasukkan',
            data: incomeData,
            borderColor: '#15803D',
            backgroundColor: 'rgba(21, 128, 61, 0.12)',
            borderWidth: 2.5,
            tension: 0.36,
            fill: true,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#15803D',
            pointBorderWidth: 2
          },
          {
            label: 'Pengeluaran',
            data: expenseData,
            borderColor: '#C2410C',
            backgroundColor: 'rgba(194, 65, 12, 0.08)',
            borderWidth: 2.5,
            tension: 0.36,
            fill: true,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#C2410C',
            pointBorderWidth: 2
          },
          {
            label: 'Arus Bersih (Net)',
            data: netData,
            borderColor: '#0F766E',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [5, 4],
            tension: 0.36,
            fill: false,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#0F766E'
          }
        ]
      : [
          {
            label: 'Pemasukkan',
            data: incomeData,
            backgroundColor: '#16A34A',
            hoverBackgroundColor: '#15803D',
            borderRadius: 7,
            borderSkipped: false,
            maxBarThickness: 28,
            categoryPercentage: 0.68,
            barPercentage: 0.86
          },
          {
            label: 'Pengeluaran',
            data: expenseData,
            backgroundColor: '#EA580C',
            hoverBackgroundColor: '#C2410C',
            borderRadius: 7,
            borderSkipped: false,
            maxBarThickness: 28,
            categoryPercentage: 0.68,
            barPercentage: 0.86
          },
          {
            type: 'line',
            label: 'Arus Bersih',
            data: netData,
            borderColor: '#0F766E',
            backgroundColor: '#0F766E',
            borderWidth: 2,
            tension: 0.35,
            pointRadius: 3.5,
            pointHoverRadius: 5.5,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#0F766E',
            pointBorderWidth: 2,
            fill: false
          }
        ];

    cashflowChart = new Chart(ctx, {
      type: isLine ? 'line' : 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              padding: 16,
              color: '#5C6B66',
              font: {
                family: "'Plus Jakarta Sans', 'Inter', sans-serif",
                size: 12,
                weight: '600'
              }
            }
          },
          tooltip: {
            backgroundColor: '#18221F',
            titleColor: '#E4EAE7',
            bodyColor: '#FFFFFF',
            padding: 12,
            cornerRadius: 12,
            displayColors: true,
            boxPadding: 5,
            titleFont: {
              family: "'Plus Jakarta Sans', 'Inter', sans-serif",
              size: 12,
              weight: '700'
            },
            bodyFont: {
              family: "'Plus Jakarta Sans', 'Inter', sans-serif",
              size: 12
            },
            callbacks: {
              label(context) {
                const label = context.dataset.label || '';
                return ` ${label}: ${S.formatMoney(context.parsed.y, { compact: false })}`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#5C6B66',
              font: {
                family: "'Plus Jakarta Sans', 'Inter', sans-serif",
                size: 12,
                weight: '500'
              }
            }
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: {
              color: '#E9EFEA',
              drawTicks: false
            },
            ticks: {
              color: '#7F8E89',
              padding: 8,
              font: {
                family: "'Plus Jakarta Sans', 'Inter', sans-serif",
                size: 11
              },
              callback(value) {
                return S.formatMoneyAxis(value);
              }
            }
          }
        }
      }
    });
  }

  function renderDonutChart(canvas, legendEl, emptyEl, metrics, onCategoryClick) {
    if (!canvas || typeof Chart === 'undefined') return;
    if (donutChart) {
      donutChart.destroy();
      donutChart = null;
    }

    const entries = Object.entries(metrics.periodExpenseByCategory)
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1]);

    const total = entries.reduce((sum, [, val]) => sum + val, 0);

    if (entries.length === 0 || total === 0) {
      canvas.parentElement.style.display = 'none';
      if (legendEl) legendEl.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    canvas.parentElement.style.display = 'block';
    if (emptyEl) emptyEl.classList.add('hidden');

    const fallbackPalette = ['#0F766E', '#D97706', '#2563EB', '#C2410C', '#7C3AED', '#0284C7', '#15803D', '#64748B'];
    const labels = entries.map(([cat]) => cat);
    const values = entries.map(([, val]) => val);
    const colors = labels.map((cat, idx) => D.CATEGORY_COLORS[cat] || fallbackPalette[idx % fallbackPalette.length]);

    const ctx = canvas.getContext('2d');
    donutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderColor: '#FFFFFF',
            borderWidth: 2.5,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        onClick(evt, elements) {
          if (elements && elements.length > 0 && typeof onCategoryClick === 'function') {
            const idx = elements[0].index;
            onCategoryClick(labels[idx]);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#18221F',
            padding: 11,
            cornerRadius: 11,
            titleFont: { family: "'Plus Jakarta Sans', 'Inter', sans-serif", size: 12, weight: '700' },
            bodyFont: { family: "'Plus Jakarta Sans', 'Inter', sans-serif", size: 12 },
            callbacks: {
              label(context) {
                const v = context.parsed;
                const pct = ((v / total) * 100).toFixed(1);
                return ` ${S.formatMoney(v, { compact: false })} (${pct}%)`;
              }
            }
          }
        }
      }
    });

    if (legendEl) {
      legendEl.innerHTML = entries
        .map(([cat, val], idx) => {
          const pct = ((val / total) * 100).toFixed(1);
          const color = colors[idx];
          return `
            <button type="button" data-donut-cat="${escapeAttr(cat)}"
              class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F3F6F4] transition-colors text-left group">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${color}"></span>
                <span class="text-xs font-medium text-[#18221F] truncate group-hover:text-[#0F766E]">${escapeHtml(cat)}</span>
              </div>
              <div class="flex items-center gap-2 shrink-0 tabular-nums">
                <span class="text-xs font-semibold text-[#18221F]">${escapeHtml(S.formatMoney(val))}</span>
                <span class="text-[11px] font-medium text-[#5C6B66] w-11 text-right">${pct}%</span>
              </div>
            </button>
          `;
        })
        .join('');

      legendEl.querySelectorAll('[data-donut-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof onCategoryClick === 'function') {
            onCategoryClick(btn.getAttribute('data-donut-cat'));
          }
        });
      });
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  window.FP.charts = {
    setCashflowType,
    getCashflowType,
    renderCashflowChart,
    renderDonutChart
  };
})();
