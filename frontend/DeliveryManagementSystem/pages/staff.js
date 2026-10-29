'use strict';

/** @fileoverview HTML template for the Delivery staff page. */

window.DMSPageTemplates = window.DMSPageTemplates || {};
window.DMSPageTemplates.staff = `
<section class="page" id="page-staff">
  <div class="page-heading">
    <div>
      <div class="eyebrow">TEAM</div>
      <h1>Delivery staff</h1>
      <p class="subheading">
        Add staff, update who is available and remove staff who have left.
      </p>
    </div>
    <button class="primary-btn" data-action="new-staff">＋ Add staff</button>
  </div>
  <div class="staff-grid" id="staffGrid"></div>
</section>`;
