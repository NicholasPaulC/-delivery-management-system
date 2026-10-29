'use strict';
window.DMSPageTemplates = window.DMSPageTemplates || {};
window.DMSPageTemplates.overview = `<section class="page active" id="page-overview">
          <div class="hero-row">
          <div>
          <div class="eyebrow">OPERATIONS DASHBOARD</div>
          <h1>Good day, team <span class="wave">✳</span>
          </h1>
          <p class="subheading">Here's what's happening with your deliveries today.</p>
          </div>
          <button class="primary-btn" data-action="new-request">
          <span class="plus">＋</span> New delivery request</button>
          </div>
          <div class="metrics" id="overviewMetrics">
          </div>
          <div class="dashboard-grid">
          <section class="panel recent-panel">
          <div class="panel-head">
          <div>
          <h2>Recent deliveries</h2>
          <p>Track requests from pickup to destination</p>
          </div>
          <button class="text-btn" data-go="requests">View all <span>→</span>
          </button>
          </div>
          <div id="recentDeliveries">
          </div>
          </section>
          <section class="panel team-panel">
          <div class="panel-head">
          <div>
          <h2>Team availability</h2>
          <p>Your drivers at a glance</p>
          </div>
          <button aria-label="View staff" class="icon-btn" data-go="staff">↗</button>
          </div>
          <div id="teamOverview">
          </div>
          <button class="team-action" data-go="staff">Manage delivery staff <span>→</span>
          </button>
          </section>
          </div>
          <div class="tip-line">
          <span>✧</span> Your workflow: <strong>Request → Quote → Accept → Assign → Pick up → Deliver</strong>
          </div>
          </section>`;
