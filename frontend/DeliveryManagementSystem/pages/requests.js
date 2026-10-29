'use strict';
window.DMSPageTemplates = window.DMSPageTemplates || {};
window.DMSPageTemplates.requests = `<section class="page" id="page-requests">
          <div class="page-heading">
          <div>
          <div class="eyebrow">FULFILMENT</div>
          <h1>Delivery requests</h1>
          <p class="subheading">Manage every delivery from request to doorstep.</p>
          </div>
          <button class="primary-btn" data-action="new-request">＋ New request</button>
          </div>
          <div class="panel large-panel">
          <div class="table-toolbar">
          <div class="search-field">
          <span>⌕</span>
          <input aria-label="Search delivery requests" id="requestSearch" placeholder="Search by customer, destination or reference"/>
          </div>
          <select aria-label="Filter delivery status" id="requestStatusFilter">
          <option value="all">All statuses</option>
          <option value="requested">Requested</option>
          <option value="quoted">Quoted</option>
          <option value="accepted">Accepted</option>
          <option value="assigned">Assigned</option>
          <option value="picked_up">Picked up</option>
          <option value="delivered">Delivered</option>
          </select>
          </div>
          <div class="table-scroll">
          <table>
          <thead>
          <tr>
          <th>REQUEST</th>
          <th>CUSTOMER</th>
          <th>ROUTE</th>
          <th>STATUS</th>
          <th>STAFF</th>
          <th>
          </th>
          </tr>
          </thead>
          <tbody id="requestsBody">
          </tbody>
          </table>
          </div>
          </div>
          </section>`;
