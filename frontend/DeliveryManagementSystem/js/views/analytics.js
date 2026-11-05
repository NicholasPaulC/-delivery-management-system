'use strict';

/** @fileoverview Draws the Analytics page from DeliveryStatistics. */

/** Fills the period and staff drop-downs, keeping the current choice. */

async function fillStatisticsFilters() {
  const period = $('#statsPeriod');

  if (!period.options.length) {
    period.innerHTML = Object.entries(PERIODS)
      .map(([key, label]) => `<option value="${key}">${label}</option>`)
      .join('');

    period.value = 'monthly';
  }

  const staffSelect = $('#statsStaff');
  const chosen = staffSelect.value || 'all';

  // Retrieve staff from PostgreSQL
  const response = await apiService.getStaff();
  const staff = response.staff || [];

  staffSelect.innerHTML =
    '<option value="all">All staff</option>' +
    staff.map((s) =>
      `<option value="${esc(s.id)}">${esc(s.name)}</option>`
    ).join('');

  // Preserve the selected staff member
  staffSelect.value =
    staff.some((s) => String(s.id) === String(chosen))
      ? chosen
      : 'all';
}

/** Renders the metric cards, bar chart and staff table. */

async function renderAnalytics() {
  try {
    await fillStatisticsFilters();

    const stats = await apiService.getAnalyticsReport(
      $('#statsPeriod').value,
      $('#statsStaff').value
    );
    stats.period = PERIODS[stats.period] || stats.period;
    $('#statsMetrics').innerHTML =
      statCard('Delivered', stats.delivered, stats.period, '✓', 'green') +
      statCard('Failed', stats.failed, 'Could not be delivered', '!', 'orange') +
      statCard('Success rate', `${stats.successRate}%`, 'Delivered ÷ finished', '↗', 'blue') +
      statCard('Revenue', money(stats.revenue),
        `Average ${money(stats.averageValue)} per paid job`, '$', 'purple');

    const most = Math.max(1, ...stats.byStaff.map((row) => row.delivered));

    $('#statsChartCaption').textContent =
      `Parcels delivered · ${stats.period}`;

    $('#statsChart').innerHTML = stats.byStaff
      .map((row) => `
        <div class="bar-row">
          <label>${esc(row.staff.name)}</label>
          <div class="bar-track">
            <div class="bar-fill" style="width:${(row.delivered / most) * 100}%"></div>
          </div>
          <strong>${row.delivered}</strong>
        </div>`)
      .join('') || '<div class="empty-state">No staff to show.</div>';

    $('#statsTable').innerHTML = stats.byStaff
      .map((row) => `
        <tr>
          <td><strong>${esc(row.staff.name)}</strong><small>${esc(row.staff.id)}</small></td>
          <td>${row.delivered}</td>
          <td>${row.failed}</td>
          <td>${row.delivered + row.failed ? `${row.successRate}%` : '—'}</td>
          <td>${money(row.revenue)}</td>
        </tr>`)
      .join('') ||
      '<tr><td colspan="5" class="empty-state">No deliveries in this period.</td></tr>';

  } catch (error) {
    console.error('Failed to load analytics:', error);
    toast(error.message || 'Unable to load analytics.');
  }
}

