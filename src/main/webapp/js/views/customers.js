// Customers Directory View Renderer (Async API Integration)
window.CustomersView = {
  state: {
    searchQuery: '',
    sortBy: 'ltv',
    sortOrder: 'desc'
  },

  render: function() {
    this.refreshFilteredCustomers();

    return `
      <!-- Controls Bar -->
      <div class="controls-bar">
        <div class="filters-group">
          <!-- Sort dropdown -->
          <select class="select-input" onchange="window.CustomersView.handleSort(this.value)">
            <option value="ltv" ${this.state.sortBy === 'ltv' ? 'selected' : ''}>Sort by Lifetime Value (LTV)</option>
            <option value="ordersCount" ${this.state.sortBy === 'ordersCount' ? 'selected' : ''}>Sort by Order Volume</option>
            <option value="name" ${this.state.sortBy === 'name' ? 'selected' : ''}>Sort by Name</option>
            <option value="joined" ${this.state.sortBy === 'joined' ? 'selected' : ''}>Sort by Date Joined</option>
          </select>
          
          <!-- Search input -->
          <input type="text" class="text-input" placeholder="Search customer registry..." 
            value="${this.state.searchQuery}" oninput="window.CustomersView.handleSearchInput(this.value)">
        </div>

        <div>
          <button class="btn" onclick="window.CustomersView.openAddCustomerModal()">
            <svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>
            Add Customer
          </button>
        </div>
      </div>

      <!-- Customers Registry Table -->
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Profile Name</th>
                <th>Contact Details</th>
                <th>Joined Date</th>
                <th style="text-align:center;">Orders Placed</th>
                <th style="text-align:right;">Lifetime Value (LTV)</th>
                <th style="text-align:right;">Client Hub Actions</th>
              </tr>
            </thead>
            <tbody>
              ${this.generateCustomerRows()}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  refreshFilteredCustomers: function() {
    const customers = [...window.Store.getCustomers()];
    const orders = window.Store.getOrders();

    // Map enriched metrics
    const enrichedCustomers = customers.map(c => {
      const clientOrders = orders.filter(o => o.customerId === c.id);
      const activeClientOrders = clientOrders.filter(o => o.status !== 'Cancelled');
      
      const ordersCount = clientOrders.length;
      const ltv = activeClientOrders.reduce((sum, o) => sum + o.total, 0);

      return {
        ...c,
        ordersCount,
        ltv
      };
    });

    // 1. Filter search query
    let filtered = enrichedCustomers;
    if (this.state.searchQuery.trim() !== '') {
      const q = this.state.searchQuery.toLowerCase();
      filtered = enrichedCustomers.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    }

    // 2. Sorting
    filtered.sort((a, b) => {
      let valA = a[this.state.sortBy];
      let valB = b[this.state.sortBy];

      if (this.state.sortBy === 'name') {
        return this.state.sortOrder === 'asc' 
          ? valA.localeCompare(valB) 
          : valB.localeCompare(valA);
      }
      
      if (this.state.sortBy === 'joined') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      }

      if (valA < valB) return this.state.sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return this.state.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    this.filteredCustomers = filtered;
  },

  generateCustomerRows: function() {
    if (!this.filteredCustomers || this.filteredCustomers.length === 0) {
      return `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
            No customer accounts found matching your query.
          </td>
        </tr>
      `;
    }

    return this.filteredCustomers.map(c => {
      const initials = c.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
      const joinDateStr = new Date(c.joined).toLocaleDateString(undefined, {
        month: 'short', day: '2-digit', year: 'numeric'
      });

      return `
        <tr>
          <td>
            <div class="cell-customer">
              <div class="cell-avatar" style="background:var(--primary-light); color:var(--primary); font-size:13px; font-weight:700;">
                ${initials}
              </div>
              <div>
                <div class="cell-bold">${c.name}</div>
                <div class="cell-muted" style="font-size: 11px;">ID: ${c.id}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="font-weight:600; font-size:13px;">${c.email}</div>
            <div class="cell-muted" style="font-size: 12px; margin-top:2px;">${c.phone}</div>
          </td>
          <td class="cell-muted">${joinDateStr}</td>
          <td style="text-align: center;">
            <span style="font-weight: 700; color: var(--text-secondary); background: var(--bg-input); padding: 4px 10px; border-radius: 10px; font-size:12px;">
              ${c.ordersCount}
            </span>
          </td>
          <td class="cell-bold" style="text-align: right; color: var(--color-delivered); font-size: 15px;">
            $${c.ltv.toFixed(2)}
          </td>
          <td style="text-align: right;">
            <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 11px;" onclick="window.CustomersView.openClientHistory('${c.id}')">
              View History
            </button>
          </td>
        </tr>
      `;
    }).join('');
  },

  handleSort: function(field) {
    this.state.sortBy = field;
    this.state.sortOrder = (field === 'name' || field === 'joined') ? 'asc' : 'desc'; // logic default
    renderCurrentView();
  },

  handleSearchInput: function(val) {
    this.state.searchQuery = val;
    renderCurrentView();
  },

  openAddCustomerModal: function() {
    const modalTitle = document.getElementById('order-invoice-title');
    const modalBody = document.getElementById('order-invoice-body');
    const modalFooter = document.querySelector('#order-details-modal .modal-footer');

    modalTitle.innerText = "Register New Customer Account";

    modalBody.innerHTML = `
      <form id="add-customer-form" onsubmit="window.CustomersView.handleAddCustomerSubmit(event)">
        <div class="form-grid">
          <div class="form-group">
            <label for="new-cust-name">Full Legal Name</label>
            <input type="text" id="new-cust-name" class="text-input" placeholder="e.g. Sandra Bullock" required>
          </div>
          <div class="form-group">
            <label for="new-cust-email">Email Address</label>
            <input type="email" id="new-cust-email" class="text-input" placeholder="e.g. sandra@gmail.com" required>
          </div>
          <div class="form-group">
            <label for="new-cust-phone">Primary Phone Number</label>
            <input type="text" id="new-cust-phone" class="text-input" placeholder="e.g. +1 (555) 019-2834" required>
          </div>
          <div class="form-group col-span-2">
            <label for="new-cust-address">Default Delivery Destination Address</label>
            <input type="text" id="new-cust-address" class="text-input" placeholder="e.g. 56 Main St, Boston, MA 02108" required>
          </div>
        </div>
      </form>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeModal('order-details-modal')">Cancel</button>
      <button class="btn" type="submit" form="add-customer-form">Save Customer Account</button>
    `;

    openModal('order-details-modal');
  },

  handleAddCustomerSubmit: async function(e) {
    e.preventDefault();
    const name = document.getElementById('new-cust-name').value;
    const email = document.getElementById('new-cust-email').value;
    const phone = document.getElementById('new-cust-phone').value;
    const address = document.getElementById('new-cust-address').value;

    await window.Store.addCustomer({
      name, email, phone, address
    });

    closeModal('order-details-modal');
    renderCurrentView();
  },

  // Open Client order logs history
  openClientHistory: function(custId) {
    const cust = window.Store.getCustomer(custId);
    if (!cust) return;

    const modalTitle = document.getElementById('order-invoice-title');
    const modalBody = document.getElementById('order-invoice-body');
    const modalFooter = document.querySelector('#order-details-modal .modal-footer');

    modalTitle.innerText = `Client History Profile - ${cust.name}`;

    // Get client orders
    const clientOrders = window.Store.getOrders().filter(o => o.customerId === custId);
    
    let historyRowsHtml = `
      <tr>
        <td colspan="5" style="text-align:center; padding:20px; color:var(--text-muted);">No purchases logged for this client yet.</td>
      </tr>
    `;

    if (clientOrders.length > 0) {
      historyRowsHtml = clientOrders.map(o => {
        let badgeClass = 'badge-pending';
        if (o.status === 'Processing') badgeClass = 'badge-processing';
        else if (o.status === 'Shipped') badgeClass = 'badge-shipped';
        else if (o.status === 'Delivered') badgeClass = 'badge-delivered';
        else if (o.status === 'Cancelled') badgeClass = 'badge-cancelled';

        const totalItems = o.items.reduce((sum, item) => sum + item.quantity, 0);
        const orderDateStr = new Date(o.date).toLocaleDateString(undefined, {
          month: 'short', day: '2-digit', year: 'numeric'
        });

        return `
          <tr>
            <td class="cell-bold">${o.id}</td>
            <td class="cell-muted">${orderDateStr}</td>
            <td style="text-align: center;">${totalItems} Items</td>
            <td class="cell-bold" style="text-align: right; color:var(--primary);">$${o.total.toFixed(2)}</td>
            <td style="text-align: right;"><span class="badge ${badgeClass}">${o.status}</span></td>
          </tr>
        `;
      }).join('');
    }

    modalBody.innerHTML = `
      <div class="invoice-grid" style="grid-template-columns: 1.2fr 0.8fr; border-bottom:1px solid var(--border-color); padding-bottom:20px;">
        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Customer Registry Profile</span>
          <div class="invoice-meta-val">${cust.name}</div>
          <div class="cell-muted" style="margin-top:2px;">Email: <strong style="color:var(--text-primary); font-weight:600;">${cust.email}</strong></div>
          <div class="cell-muted">Phone: <strong style="color:var(--text-primary); font-weight:600;">${cust.phone}</strong></div>
          <div class="cell-muted">Member Since: <strong style="color:var(--text-primary); font-weight:600;">${cust.joined}</strong></div>
        </div>
        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Shipping Base Destination</span>
          <div class="invoice-address-box" style="font-size:12px;">
            ${cust.address}
          </div>
        </div>
      </div>

      <div>
        <h4 style="margin-bottom:12px; font-size:14px; font-weight:800;">Order Log Files</h4>
        <div class="table-responsive" style="border-radius:var(--radius-sm);">
          <table class="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Order Date</th>
                <th style="text-align:center;">Volume</th>
                <th style="text-align:right;">Charge Value</th>
                <th style="text-align:right;">Transit Status</th>
              </tr>
            </thead>
            <tbody>
              ${historyRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="closeModal('order-details-modal')">Close</button>
    `;

    openModal('order-details-modal');
  }
};
