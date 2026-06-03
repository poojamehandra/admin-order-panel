// Orders View Renderer and UI handlers (Async API Integration)
window.OrdersView = {
  // Local state for pagination, filters, sorting
  state: {
    statusFilter: 'All',
    searchQuery: '',
    sortBy: 'date',
    sortOrder: 'desc', // desc or asc
    currentPage: 1,
    pageSize: 10
  },

  render: function() {
    this.refreshFilteredOrders();

    return `
      <!-- Controls Bar -->
      <div class="controls-bar">
        <div class="filters-group">
          <!-- Status selector -->
          <select id="filter-status" class="select-input" onchange="window.OrdersView.handleStatusFilterChange(this.value)">
            <option value="All" ${this.state.statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
            <option value="Pending" ${this.state.statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Processing" ${this.state.statusFilter === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Shipped" ${this.state.statusFilter === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${this.state.statusFilter === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${this.state.statusFilter === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
          
          <!-- Search input (local override) -->
          <input type="text" id="order-search" class="text-input" placeholder="Search order, client..." 
            value="${this.state.searchQuery}" oninput="window.OrdersView.handleSearchInput(this.value)">
        </div>

        <div style="display: flex; gap: 12px;">
          <!-- Export Button -->
          <button class="btn btn-secondary" onclick="window.OrdersView.exportToCSV()">
            <svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export CSV
          </button>
          
          <!-- Create Order Trigger -->
          <button class="btn" onclick="window.OrdersView.openCreateOrderWizard()">
            <svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Create Order
          </button>
        </div>
      </div>

      <!-- Orders Data Grid Table -->
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th onclick="window.OrdersView.handleSort('id')" class="${this.getSortClass('id')}">Order ID</th>
                <th onclick="window.OrdersView.handleSort('date')" class="${this.getSortClass('date')}">Date</th>
                <th onclick="window.OrdersView.handleSort('customerName')" class="${this.getSortClass('customerName')}">Customer</th>
                <th style="text-align:center;">Items</th>
                <th onclick="window.OrdersView.handleSort('total')" class="${this.getSortClass('total')}" style="text-align:right;">Total</th>
                <th>Method</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${this.generateTableRows()}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination Footer -->
      ${this.generatePaginationControls()}
    `;
  },

  getSortClass: function(column) {
    if (this.state.sortBy !== column) return '';
    return this.state.sortOrder === 'asc' ? 'sort-asc' : 'sort-desc';
  },

  refreshFilteredOrders: function() {
    let orders = [...window.Store.getOrders()];

    // 1. Apply status filter
    if (this.state.statusFilter !== 'All') {
      orders = orders.filter(o => o.status === this.state.statusFilter);
    }

    // 2. Apply search filter
    if (this.state.searchQuery.trim() !== '') {
      const q = this.state.searchQuery.toLowerCase();
      orders = orders.filter(o => 
        o.id.toLowerCase().includes(q) || 
        o.customerName.toLowerCase().includes(q) || 
        o.customerEmail.toLowerCase().includes(q) ||
        o.items.some(item => item.name.toLowerCase().includes(q))
      );
    }

    // 3. Apply sorting
    orders.sort((a, b) => {
      let valA = a[this.state.sortBy];
      let valB = b[this.state.sortBy];

      // Handle dates specifically
      if (this.state.sortBy === 'date') {
        valA = new Date(valA).getTime();
        valB = new Date(valB).getTime();
      }
      
      // Compare
      if (valA < valB) return this.state.sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return this.state.sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    this.filteredOrders = orders;
  },

  generateTableRows: function() {
    if (!this.filteredOrders || this.filteredOrders.length === 0) {
      return `
        <tr>
          <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-muted);">
            No orders found matching the filter parameters.
          </td>
        </tr>
      `;
    }

    // Page boundaries
    const startIndex = (this.state.currentPage - 1) * this.state.pageSize;
    const endIndex = Math.min(startIndex + this.state.pageSize, this.filteredOrders.length);
    const paginatedOrders = this.filteredOrders.slice(startIndex, endIndex);

    return paginatedOrders.map(o => {
      let badgeClass = 'badge-pending';
      if (o.status === 'Processing') badgeClass = 'badge-processing';
      else if (o.status === 'Shipped') badgeClass = 'badge-shipped';
      else if (o.status === 'Delivered') badgeClass = 'badge-delivered';
      else if (o.status === 'Cancelled') badgeClass = 'badge-cancelled';

      const dateStr = new Date(o.date).toLocaleDateString(undefined, {
        month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const totalItems = o.items.reduce((sum, item) => sum + item.quantity, 0);

      // Create initial letters for avatar icon
      const initials = o.customerName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

      return `
        <tr>
          <td class="cell-bold">${o.id}</td>
          <td class="cell-muted">${dateStr}</td>
          <td>
            <div class="cell-customer">
              <div class="cell-avatar">${initials}</div>
              <div>
                <div class="cell-bold">${o.customerName}</div>
                <div class="cell-muted" style="font-size: 11px;">${o.customerEmail}</div>
              </div>
            </div>
          </td>
          <td style="text-align: center;">
            <span style="font-weight: 700; color: var(--text-secondary); background: var(--bg-input); padding: 4px 10px; border-radius: 10px; font-size:12px;">
              ${totalItems}
            </span>
          </td>
          <td class="cell-bold" style="text-align: right; color: var(--primary); font-size: 15px;">
            $${o.total.toFixed(2)}
          </td>
          <td class="cell-muted" style="font-size: 12px;">${o.paymentMethod}</td>
          <td><span class="badge ${badgeClass}">${o.status}</span></td>
          <td style="text-align: right;">
            <div class="actions-cell" style="justify-content: flex-end;">
              <button class="action-icon" title="View details & status timeline" onclick="window.OrdersView.openOrderInvoice('${o.id}')">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
              </button>
              <button class="action-icon" title="Edit Order items" onclick="window.OrdersView.openEditOrderModal('${o.id}')">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"></path></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  generatePaginationControls: function() {
    const totalCount = this.filteredOrders.length;
    const totalPages = Math.ceil(totalCount / this.state.pageSize);
    if (totalPages <= 1) return '';

    const startItem = (this.state.currentPage - 1) * this.state.pageSize + 1;
    const endItem = Math.min(startItem + this.state.pageSize - 1, totalCount);

    return `
      <div class="pagination-container">
        <div class="pagination-info">
          Showing <span style="font-weight: 700;">${startItem}-${endItem}</span> of <span style="font-weight: 700;">${totalCount}</span> entries
        </div>
        <div class="pagination-buttons">
          <button class="btn btn-secondary" style="padding: 6px 12px;" 
            ${this.state.currentPage === 1 ? 'disabled' : ''} 
            onclick="window.OrdersView.setPage(${this.state.currentPage - 1})">
            Previous
          </button>
          
          <button class="btn btn-secondary" style="padding: 6px 12px;" 
            ${this.state.currentPage === totalPages ? 'disabled' : ''} 
            onclick="window.OrdersView.setPage(${this.state.currentPage + 1})">
            Next
          </button>
        </div>
      </div>
    `;
  },

  setPage: function(page) {
    this.state.currentPage = page;
    renderCurrentView();
  },

  handleStatusFilterChange: function(val) {
    this.state.statusFilter = val;
    this.state.currentPage = 1;
    renderCurrentView();
  },

  handleSearchInput: function(val) {
    this.state.searchQuery = val;
    this.state.currentPage = 1;
    renderCurrentView();
  },

  handleSort: function(col) {
    if (this.state.sortBy === col) {
      this.state.sortOrder = this.state.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.state.sortBy = col;
      this.state.sortOrder = 'asc';
    }
    this.state.currentPage = 1;
    renderCurrentView();
  },

  // Open Detailed Invoice Invoice
  openOrderInvoice: function(orderId) {
    const order = window.Store.getOrder(orderId);
    if (!order) return;

    const modalTitle = document.getElementById('order-invoice-title');
    const modalBody = document.getElementById('order-invoice-body');
    const modalFooter = document.querySelector('#order-details-modal .modal-footer');

    modalTitle.innerText = `Invoice Summary #${order.id}`;

    // Compute status options
    const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    const statusDropdownOptions = statuses.map(s => `
      <option value="${s}" ${order.status === s ? 'selected' : ''}>${s}</option>
    `).join('');

    const invoiceDateStr = new Date(order.date).toLocaleDateString(undefined, {
      month: 'long', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    // Populate timeline logs
    const timelineItemsHtml = order.timeline.map((step, idx) => {
      let stepClass = '';
      if (step.status === 'Delivered') stepClass = 'delivered-step';
      else if (step.status === 'Cancelled') stepClass = 'cancelled-step';
      
      const stepTimeStr = new Date(step.time).toLocaleString(undefined, {
        month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit'
      });

      return `
        <div class="timeline-item ${idx === order.timeline.length - 1 ? 'active' : ''} ${stepClass}">
          <div class="timeline-dot"></div>
          <div class="timeline-content">
            <div class="timeline-title">${step.status} - ${step.desc}</div>
            <div class="timeline-time">${stepTimeStr}</div>
          </div>
        </div>
      `;
    }).join('');

    // Generate table rows for invoice items
    const invoiceItemsHtml = order.items.map(item => `
      <tr>
        <td class="cell-bold">${item.name}</td>
        <td class="cell-muted">${item.sku}</td>
        <td style="text-align: center;">${item.quantity}</td>
        <td style="text-align: right;">$${item.price.toFixed(2)}</td>
        <td style="text-align: right;" class="cell-bold">$${(item.price * item.quantity).toFixed(2)}</td>
      </tr>
    `).join('');

    // Invoice elements layout
    modalBody.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;" class="invoice-actions-section">
        <div>
          <span style="font-size:12px; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px;">Order Status Workflow</span>
          <div style="display:flex; gap:10px; margin-top:6px; align-items:center;">
            <select id="invoice-status-updater" class="select-input" style="padding:6px 12px; font-size:12px;">
              ${statusDropdownOptions}
            </select>
            <input type="text" id="invoice-status-memo" class="text-input" placeholder="Add optional log description..." style="padding:6px 12px; font-size:12px; width:220px;">
            <button class="btn" style="padding:6px 12px; font-size:12px; box-shadow:none;" onclick="window.OrdersView.updateOrderStatusFromInvoice('${order.id}')">Update</button>
          </div>
        </div>
      </div>

      <div class="invoice-grid">
        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Billed To</span>
          <div class="invoice-meta-val">${order.customerName}</div>
          <div class="cell-muted" style="margin-top:2px;">${order.customerEmail}</div>
          <div class="cell-muted">${order.customerPhone}</div>
        </div>

        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Shipping Details</span>
          <div class="invoice-address-box">
            ${order.shippingAddress}
          </div>
        </div>

        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Transaction Summary</span>
          <div class="invoice-meta-val" style="display:flex; align-items:center; gap:8px;">
            Date: <span class="cell-muted" style="font-weight:600;">${invoiceDateStr}</span>
          </div>
          <div class="invoice-meta-val" style="display:flex; align-items:center; gap:8px; margin-top:2px;">
            Payment: <span class="cell-muted" style="font-weight:600;">${order.paymentMethod}</span>
          </div>
        </div>

        <div class="invoice-meta-col">
          <span class="invoice-meta-label">Current Transit Status</span>
          <div style="margin-top:4px;">
            <span class="badge ${order.status === 'Pending' ? 'badge-pending' : order.status === 'Processing' ? 'badge-processing' : order.status === 'Shipped' ? 'badge-shipped' : order.status === 'Delivered' ? 'badge-delivered' : 'badge-cancelled'}">
              ${order.status}
            </span>
          </div>
        </div>
      </div>

      <!-- Items Table -->
      <div>
        <h4 style="margin-bottom:12px; font-size:14px; font-weight:800;">Order Inventory Line Items</h4>
        <div class="table-responsive" style="border-radius:var(--radius-sm);">
          <table class="data-table">
            <thead>
              <tr>
                <th>Product Description</th>
                <th>SKU</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${invoiceItemsHtml}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Billing Totals Breakdown -->
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:32px;">
        <!-- Timeline status log -->
        <div style="flex-grow:1; max-width:60%;">
          <h4 style="margin-bottom:12px; font-size:14px; font-weight:800;">Audit & Transit History</h4>
          <div class="timeline">
            ${timelineItemsHtml}
          </div>
        </div>

        <!-- Totals details -->
        <div style="width:240px; display:flex; flex-direction:column; gap:8px; align-self:flex-end;">
          <div style="display:flex; justify-content:space-between; font-size:13px;">
            <span style="color:var(--text-secondary); font-weight:600;">Subtotal:</span>
            <span style="font-weight:700;">$${order.subtotal.toFixed(2)}</span>
          </div>
          ${order.discountPercent > 0 ? `
            <div style="display:flex; justify-content:space-between; font-size:13px; color:var(--color-cancelled);">
              <span>Discount (${order.discountPercent}%):</span>
              <span style="font-weight:700;">-$${order.discount.toFixed(2)}</span>
            </div>
          ` : ''}
          <div style="display:flex; justify-content:space-between; font-size:13px;">
            <span style="color:var(--text-secondary); font-weight:600;">Sales Tax (10%):</span>
            <span style="font-weight:700;">$${order.tax.toFixed(2)}</span>
          </div>
          <hr style="border:0; border-top:1px solid var(--border-color); margin:4px 0;">
          <div style="display:flex; justify-content:space-between; font-size:16px;">
            <span style="font-weight:800;">Total Charged:</span>
            <span style="font-weight:800; color:var(--primary);">$${order.total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    `;

    openModal('order-details-modal');
  },

  updateOrderStatusFromInvoice: async function(orderId) {
    const statusSelect = document.getElementById('invoice-status-updater');
    const memoInput = document.getElementById('invoice-status-memo');
    if (!statusSelect) return;

    const newStatus = statusSelect.value;
    const memo = memoInput.value.trim();

    const success = await window.Store.updateOrderStatus(orderId, newStatus, memo);
    if (success) {
      memoInput.value = '';
      // Refresh modal view internally
      this.openOrderInvoice(orderId);
      // Refresh list under overlay
      this.refreshFilteredOrders();
      renderCurrentView();
    }
  },

  // Edit Order modal handler
  openEditOrderModal: function(orderId) {
    const order = window.Store.getOrder(orderId);
    if (!order) return;

    const modalTitle = document.getElementById('order-invoice-title');
    const modalBody = document.getElementById('order-invoice-body');
    const modalFooter = document.querySelector('#order-details-modal .modal-footer');

    modalTitle.innerText = `Edit Order #${order.id}`;

    // Get catalog products list
    const products = window.Store.getProducts();
    const productOptionsHtml = products.map(p => `
      <option value="${p.id}" data-price="${p.price}" data-sku="${p.sku}">${p.name} ($${p.price.toFixed(2)})</option>
    `).join('');

    // Generate dynamic item editors
    const itemsBuilderRowsHtml = order.items.map((item, index) => {
      const otherProductOptions = products.map(p => `
        <option value="${p.id}" ${p.id === item.productId ? 'selected' : ''} data-price="${p.price}" data-sku="${p.sku}">${p.name} ($${p.price.toFixed(2)})</option>
      `).join('');

      return `
        <div class="builder-row" id="edit-builder-row-${index}">
          <select class="select-input edit-row-product" style="padding:6px 12px;" onchange="window.OrdersView.handleEditRowProductChange(${index})">
            ${otherProductOptions}
          </select>
          <input type="text" class="text-input edit-row-sku" style="padding:6px 12px; text-align:center;" value="${item.sku}" disabled>
          <input type="number" class="text-input edit-row-qty" style="padding:6px 12px; text-align:center;" min="1" value="${item.quantity}" oninput="window.OrdersView.recalculateEditTotals()">
          <button type="button" class="action-icon" style="color:var(--color-cancelled);" onclick="window.OrdersView.removeEditRow(${index})">✕</button>
        </div>
      `;
    }).join('');

    modalBody.innerHTML = `
      <form id="edit-order-form" onsubmit="window.OrdersView.handleEditOrderSubmit(event, '${order.id}')">
        <div class="form-grid">
          <div class="form-group">
            <label for="edit-cust-name">Customer Name</label>
            <input type="text" id="edit-cust-name" class="text-input" value="${order.customerName}" required>
          </div>
          <div class="form-group">
            <label for="edit-cust-email">Email Address</label>
            <input type="email" id="edit-cust-email" class="text-input" value="${order.customerEmail}" required>
          </div>
          <div class="form-group">
            <label for="edit-cust-phone">Phone Number</label>
            <input type="text" id="edit-cust-phone" class="text-input" value="${order.customerPhone}" required>
          </div>
          <div class="form-group">
            <label for="edit-cust-address">Shipping Destination</label>
            <input type="text" id="edit-cust-address" class="text-input" value="${order.shippingAddress}" required>
          </div>

          <!-- Items builder list -->
          <div class="form-group col-span-2">
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>Product Line Items</span>
              <button type="button" class="btn btn-secondary" style="padding:4px 8px; font-size:11px;" onclick="window.OrdersView.addEditRow('${orderId}')">+ Add Product</button>
            </label>
            <div class="order-items-builder" id="edit-items-builder-container">
              ${itemsBuilderRowsHtml}
            </div>
          </div>

          <!-- Total price indicators -->
          <div class="form-group col-span-2" style="background:var(--bg-app); padding:16px; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span style="font-weight:600; font-size:13px; color:var(--text-secondary);">Subtotal:</span>
              <span id="edit-subtotal" style="font-weight:700;">$${order.subtotal.toFixed(2)}</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; align-items:center;">
              <span style="font-weight:600; font-size:13px; color:var(--text-secondary);">Discount %:</span>
              <input type="number" id="edit-discount" class="text-input" min="0" max="100" value="${order.discountPercent}" style="padding:4px 8px; width:70px; text-align:right;" oninput="window.OrdersView.recalculateEditTotals()">
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
              <span style="font-weight:600; font-size:13px; color:var(--text-secondary);">Sales Tax (10%):</span>
              <span id="edit-tax" style="font-weight:600;">$${order.tax.toFixed(2)}</span>
            </div>
            <hr style="border:0; border-top:1px solid var(--border-color); margin:8px 0;">
            <div style="display:flex; justify-content:space-between;">
              <span style="font-weight:800; font-size:15px; color:var(--text-primary);">New Total:</span>
              <span id="edit-total" style="font-weight:800; font-size:16px; color:var(--primary);">$${order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </form>
    `;

    modalFooter.innerHTML = `
      <button class="btn btn-secondary" onclick="window.OrdersView.openOrderInvoice('${order.id}')">Cancel</button>
      <button class="btn" type="submit" form="edit-order-form">Apply Changes</button>
    `;

    openModal('order-details-modal');
  },

  handleEditRowProductChange: function(idx) {
    const row = document.getElementById(`edit-builder-row-${idx}`);
    if (!row) return;

    const select = row.querySelector('.edit-row-product');
    const selectedOpt = select.options[select.selectedIndex];
    const sku = selectedOpt.getAttribute('data-sku');
    
    row.querySelector('.edit-row-sku').value = sku;
    this.recalculateEditTotals();
  },

  addEditRow: function(orderId) {
    const container = document.getElementById('edit-items-builder-container');
    if (!container) return;

    const index = container.children.length;
    const products = window.Store.getProducts();
    const productOptionsHtml = products.map(p => `
      <option value="${p.id}" data-price="${p.price}" data-sku="${p.sku}">${p.name} ($${p.price.toFixed(2)})</option>
    `).join('');

    const row = document.createElement('div');
    row.className = 'builder-row';
    row.id = `edit-builder-row-${index}`;
    row.innerHTML = `
      <select class="select-input edit-row-product" style="padding:6px 12px;" onchange="window.OrdersView.handleEditRowProductChange(${index})">
        ${productOptionsHtml}
      </select>
      <input type="text" class="text-input edit-row-sku" style="padding:6px 12px; text-align:center;" value="${products[0].sku}" disabled>
      <input type="number" class="text-input edit-row-qty" style="padding:6px 12px; text-align:center;" min="1" value="1" oninput="window.OrdersView.recalculateEditTotals()">
      <button type="button" class="action-icon" style="color:var(--color-cancelled);" onclick="window.OrdersView.removeEditRow(${index})">✕</button>
    `;

    container.appendChild(row);
    this.recalculateEditTotals();
  },

  removeEditRow: function(idx) {
    const row = document.getElementById(`edit-builder-row-${idx}`);
    if (row) {
      row.remove();
      this.recalculateEditTotals();
    }
  },

  recalculateEditTotals: function() {
    const container = document.getElementById('edit-items-builder-container');
    if (!container) return;

    let subtotal = 0;
    const rows = container.querySelectorAll('.builder-row');
    
    rows.forEach(row => {
      const select = row.querySelector('.edit-row-product');
      if (!select) return;
      const selectedOpt = select.options[select.selectedIndex];
      if (!selectedOpt) return;
      const price = parseFloat(selectedOpt.getAttribute('data-price'));
      const qty = parseInt(row.querySelector('.edit-row-qty').value) || 0;
      subtotal += price * qty;
    });

    const discountPercent = parseInt(document.getElementById('edit-discount').value) || 0;
    const discountVal = parseFloat(((subtotal * discountPercent) / 100).toFixed(2));
    const taxVal = parseFloat(((subtotal - discountVal) * 0.10).toFixed(2));
    const totalVal = parseFloat((subtotal - discountVal + taxVal).toFixed(2));

    document.getElementById('edit-subtotal').innerText = `$${subtotal.toFixed(2)}`;
    document.getElementById('edit-tax').innerText = `$${taxVal.toFixed(2)}`;
    document.getElementById('edit-total').innerText = `$${totalVal.toFixed(2)}`;
  },

  handleEditOrderSubmit: async function(e, orderId) {
    e.preventDefault();
    const container = document.getElementById('edit-items-builder-container');
    const rows = container.querySelectorAll('.builder-row');
    
    const items = [];
    const products = window.Store.getProducts();

    rows.forEach(row => {
      const select = row.querySelector('.edit-row-product');
      const prodId = select.value;
      const qty = parseInt(row.querySelector('.edit-row-qty').value) || 1;
      
      const prod = products.find(p => p.id === prodId);
      if (prod) {
        items.push({
          productId: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: qty,
          sku: prod.sku
        });
      }
    });

    if (items.length === 0) {
      alert("An order must contain at least one line item product!");
      return;
    }

    const updatedData = {
      customerName: document.getElementById('edit-cust-name').value,
      customerEmail: document.getElementById('edit-cust-email').value,
      customerPhone: document.getElementById('edit-cust-phone').value,
      shippingAddress: document.getElementById('edit-cust-address').value,
      items: items,
      discountPercent: parseInt(document.getElementById('edit-discount').value) || 0
    };

    const success = await window.Store.editOrderDetails(orderId, updatedData);
    if (success) {
      // Re-render orders view & details
      this.refreshFilteredOrders();
      this.openOrderInvoice(orderId);
      renderCurrentView();
    }
  },

  // Manual Order Wizard (Creation)
  openCreateOrderWizard: function() {
    const selectCustomer = document.getElementById('order-customer-select');
    const container = document.getElementById('items-builder-container');
    
    // Clear wizard items
    container.innerHTML = '';
    
    // Populate customers dropdown list
    const customers = window.Store.getCustomers();
    selectCustomer.innerHTML = customers.map(c => `
      <option value="${c.id}">${c.name} (${c.email})</option>
    `).join('');

    // Reset discount
    document.getElementById('wizard-discount').value = 0;

    // Add first row automatically
    this.addWizardRow();
    
    openModal('create-order-modal');
  },

  addWizardRow: function() {
    const container = document.getElementById('items-builder-container');
    if (!container) return;

    const index = container.children.length;
    const products = window.Store.getProducts();
    const productOptionsHtml = products.map(p => `
      <option value="${p.id}" data-price="${p.price}" data-sku="${p.sku}">${p.name} ($${p.price.toFixed(2)})</option>
    `).join('');

    const row = document.createElement('div');
    row.className = 'builder-row';
    row.id = `wizard-builder-row-${index}`;
    row.innerHTML = `
      <select class="select-input wizard-row-product" style="padding:6px 12px;" onchange="window.OrdersView.handleWizardRowProductChange(${index})">
        ${productOptionsHtml}
      </select>
      <input type="text" class="text-input wizard-row-sku" style="padding:6px 12px; text-align:center;" value="${products[0].sku}" disabled>
      <input type="number" class="text-input wizard-row-qty" style="padding:6px 12px; text-align:center;" min="1" value="1" oninput="window.OrdersView.recalculateWizardTotals()">
      <button type="button" class="action-icon" style="color:var(--color-cancelled);" onclick="window.OrdersView.removeWizardRow(${index})">✕</button>
    `;

    container.appendChild(row);
    this.recalculateWizardTotals();
  },

  handleWizardRowProductChange: function(idx) {
    const row = document.getElementById(`wizard-builder-row-${idx}`);
    if (!row) return;

    const select = row.querySelector('.wizard-row-product');
    const selectedOpt = select.options[select.selectedIndex];
    const sku = selectedOpt.getAttribute('data-sku');
    
    row.querySelector('.wizard-row-sku').value = sku;
    this.recalculateWizardTotals();
  },

  removeWizardRow: function(idx) {
    const row = document.getElementById(`wizard-builder-row-${idx}`);
    if (row) {
      row.remove();
      this.recalculateWizardTotals();
    }
  },

  recalculateWizardTotals: function() {
    const container = document.getElementById('items-builder-container');
    if (!container) return;

    let subtotal = 0;
    const rows = container.querySelectorAll('.builder-row');
    
    rows.forEach(row => {
      const select = row.querySelector('.wizard-row-product');
      if (!select) return;
      const selectedOpt = select.options[select.selectedIndex];
      if (!selectedOpt) return;
      const price = parseFloat(selectedOpt.getAttribute('data-price'));
      const qty = parseInt(row.querySelector('.wizard-row-qty').value) || 0;
      subtotal += price * qty;
    });

    const discountPercent = parseInt(document.getElementById('wizard-discount').value) || 0;
    const discountVal = parseFloat(((subtotal * discountPercent) / 100).toFixed(2));
    const taxVal = parseFloat(((subtotal - discountVal) * 0.10).toFixed(2));
    const totalVal = parseFloat((subtotal - discountVal + taxVal).toFixed(2));

    document.getElementById('wizard-subtotal').innerText = `$${subtotal.toFixed(2)}`;
    document.getElementById('wizard-total').innerText = `$${totalVal.toFixed(2)}`;
  },

  // Export to CSV Function
  exportToCSV: function() {
    this.refreshFilteredOrders();
    const list = this.filteredOrders;
    if (list.length === 0) {
      alert("No data available to export.");
      return;
    }

    const headers = [
      'Order ID', 'Order Date', 'Customer Name', 'Customer Email', 'Customer Phone',
      'Status', 'Subtotal ($)', 'Discount ($)', 'Tax ($)', 'Total ($)',
      'Payment Method', 'Shipping Destination'
    ];

    const rows = list.map(o => [
      o.id,
      new Date(o.date).toISOString().replace('T', ' ').substring(0, 19),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerEmail,
      o.customerPhone,
      o.status,
      o.subtotal.toFixed(2),
      o.discount.toFixed(2),
      o.tax.toFixed(2),
      o.total.toFixed(2),
      o.paymentMethod,
      `"${o.shippingAddress.replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `AeroOrder_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

// Global Wizard Helpers
window.addOrderItemsBuilderRow = function() {
  window.OrdersView.addWizardRow();
};

window.recalculateWizardTotals = function() {
  window.OrdersView.recalculateWizardTotals();
};

window.handleCreateOrderSubmit = async function(e) {
  e.preventDefault();
  const selectCustomer = document.getElementById('order-customer-select');
  const custId = selectCustomer.value;
  const payMethod = document.getElementById('order-payment-select').value;
  
  const container = document.getElementById('items-builder-container');
  const rows = container.querySelectorAll('.builder-row');
  
  const items = [];
  const products = window.Store.getProducts();

  rows.forEach(row => {
    const select = row.querySelector('.wizard-row-product');
    const prodId = select.value;
    const qty = parseInt(row.querySelector('.wizard-row-qty').value) || 1;
    
    const prod = products.find(p => p.id === prodId);
    if (prod) {
      items.push({
        productId: prod.id,
        name: prod.name,
        price: prod.price,
        quantity: qty,
        sku: prod.sku
      });
    }
  });

  if (items.length === 0) {
    alert("An order must contain at least one line item product!");
    return;
  }

  const customer = window.Store.getCustomer(custId);
  if (!customer) return;

  const discountPercent = parseInt(document.getElementById('wizard-discount').value) || 0;

  const success = await window.Store.addOrder({
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    shippingAddress: customer.address,
    paymentMethod: payMethod,
    discountPercent: discountPercent,
    items: items
  });

  closeModal('create-order-modal');
  window.OrdersView.refreshFilteredOrders();
  renderCurrentView();
};
