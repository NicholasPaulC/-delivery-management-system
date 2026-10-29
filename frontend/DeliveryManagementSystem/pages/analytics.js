'use strict';

/** @fileoverview HTML template for the Analytics (statistics) page. */

window.DMSPageTemplates = window.DMSPageTemplates || {};
window.DMSPageTemplates.analytics = `
<section class="page" id="page-analytics">
  <div class="page-heading">
    <div>
      <div class="eyebrow">REPORTING</div>
      <h1>Delivery statistics</h1>
      <p class="subheading">
        Completed and failed deliveries for a period, for the whole business
        or one staff member.
      </p>
    </div>
  </div>
  <div class="table-toolbar panel filter-bar">
    <div class="field">
      <label for="statsPeriod">Reporting period</label>
      <select id="statsPeriod"></select>
    </div>
    <div class="field">
      <label for="statsStaff">Delivery staff</label>
      <select id="statsStaff"></select>
    </div>
  </div>
  <div class="metrics" id="statsMetrics"></div>
  <div class="analytics-grid">
    <section class="panel chart-panel">
      <div class="panel-head">
        <div>
          <h2>Completed deliveries by staff</h2>
          <p id="statsChartCaption">Number of parcels delivered</p>
        </div>
      </div>
      <div class="bar-chart" id="statsChart"></div>
    </section>
    <section class="panel chart-panel">
      <div class="panel-head">
        <div>
          <h2>Staff performance</h2>
          <p>Delivered, failed and payments collected</p>
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>STAFF</th>
              <th>DELIVERED</th>
              <th>FAILED</th>
              <th>SUCCESS</th>
              <th>REVENUE</th>
            </tr>
          </thead>
          <tbody id="statsTable"></tbody>
        </table>
      </div>
    </section>
  </div>
</section>`;
