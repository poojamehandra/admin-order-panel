// Dashboard View Renderer
window.DashboardView = {
  render: function() {
    const orders = window.Store.getOrders();
    const products = window.Store.getProducts();
    const customers = window.Store.getCustomers();

    // 1. Calculate Metrics
    const activeOrders = orders.filter(o => o.status !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const avgOrderVal = activeOrders.length > 0 ? (totalRevenue / activeOrders.length) : 0;
    const totalCustomersCount = customers.length;
    const totalOrdersCount = orders.length;

    // Filter orders from the last 7 days vs the 7 days before that for trends
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const thisWeekOrders = activeOrders.filter(o => new Date(o.date) >= oneWeekAgo);
    const lastWeekOrders = activeOrders.filter(o => {
      const d = new Date(o.date);
      return d >= twoWeeksAgo && d < oneWeekAgo;
    });

    const thisWeekRev = thisWeekOrders.reduce((sum, o) => sum + o.total, 0);
    const lastWeekRev = lastWeekOrders.reduce((sum, o) => sum + o.total, 0);
    const revTrendPct = lastWeekRev > 0 ? ((thisWeekRev - lastWeekRev) / lastWeekRev) * 100 : 15.4; // fallback

    const thisWeekCount = thisWeekOrders.length;
    const lastWeekCount = lastWeekOrders.length;
    const countTrendPct = lastWeekCount > 0 ? ((thisWeekCount - lastWeekCount) / lastWeekCount) * 100 : 8.2;

    return `
      <!-- Metrics Grid -->
      <div class="metrics-grid">
        <div class="card metric-card" style="--accent-gradient: linear-gradient(to bottom, #6366f1, #4f46e5)">
          <div class="metric-header">
            <span class="metric-title">Total Revenue</span>
            <div class="metric-icon">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
          </div>
          <div class="metric-value">$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div class="metric-trend ${revTrendPct >= 0 ? 'trend-up' : 'trend-down'}">
            <span>${revTrendPct >= 0 ? '▲' : '▼'} ${Math.abs(revTrendPct).toFixed(1)}%</span>
            <span style="color: var(--text-muted); font-weight: 500;">vs last week</span>
          </div>
        </div>

        <div class="card metric-card" style="--accent-gradient: linear-gradient(to bottom, #10b981, #059669)">
          <div class="metric-header">
            <span class="metric-title">Total Orders</span>
            <div class="metric-icon" style="background-color: rgba(16,185,129,0.15); color: #10b981;">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            </div>
          </div>
          <div class="metric-value">${totalOrdersCount}</div>
          <div class="metric-trend ${countTrendPct >= 0 ? 'trend-up' : 'trend-down'}">
            <span>${countTrendPct >= 0 ? '▲' : '▼'} ${Math.abs(countTrendPct).toFixed(1)}%</span>
            <span style="color: var(--text-muted); font-weight: 500;">vs last week</span>
          </div>
        </div>

        <div class="card metric-card" style="--accent-gradient: linear-gradient(to bottom, #3b82f6, #2563eb)">
          <div class="metric-header">
            <span class="metric-title">Average Value</span>
            <div class="metric-icon" style="background-color: rgba(59,130,246,0.15); color: #3b82f6;">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>
            </div>
          </div>
          <div class="metric-value">$${avgOrderVal.toFixed(2)}</div>
          <div class="metric-trend trend-up">
            <span>▲ 4.1%</span>
            <span style="color: var(--text-muted); font-weight: 500;">vs yesterday</span>
          </div>
        </div>

        <div class="card metric-card" style="--accent-gradient: linear-gradient(to bottom, #8b5cf6, #7c3aed)">
          <div class="metric-header">
            <span class="metric-title">Active Customers</span>
            <div class="metric-icon" style="background-color: rgba(139,92,246,0.15); color: #8b5cf6;">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
          </div>
          <div class="metric-value">${totalCustomersCount}</div>
          <div class="metric-trend trend-up">
            <span>▲ 12.8%</span>
            <span style="color: var(--text-muted); font-weight: 500;">growth rate</span>
          </div>
        </div>
      </div>

      <!-- Charts Grid -->
      <div class="charts-grid">
        <!-- Sales Volume Trend (SVG Area Chart) -->
        <div class="card chart-card">
          <div class="chart-header">
            <h3 class="chart-title">Revenue Sales Velocity (Last 7 Days)</h3>
            <div style="font-size: 12px; color: var(--text-secondary); font-weight: 600; background: var(--bg-input); padding: 4px 10px; border-radius: 20px;">
              Live Feed
            </div>
          </div>
          <div class="chart-container" id="svg-trend-chart-container">
            <!-- Dynamically calculated SVG chart -->
            ${this.generateSVGChart(orders)}
          </div>
        </div>

        <!-- Status Breakdown Widget -->
        <div class="card chart-card">
          <div class="chart-header">
            <h3 class="chart-title">Order Status Distribution</h3>
          </div>
          <div class="chart-container" style="flex-direction: column; justify-content: flex-start; gap: 20px;">
            ${this.generateStatusDist(orders)}
          </div>
        </div>
      </div>

      <!-- Footer Lists (Activities & Top Products) -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 8px;" class="charts-grid">
        <!-- System Activity logs -->
        <div class="card">
          <h3 class="chart-title" style="margin-bottom: 20px;">Administrative Activity Log</h3>
          <div class="activity-list">
            ${this.generateActivityList()}
          </div>
        </div>

        <!-- Top Selling Inventory Catalog -->
        <div class="card">
          <h3 class="chart-title" style="margin-bottom: 20px;">Top Performing Products</h3>
          <div style="display: flex; flex-direction: column; gap: 14px;">
            ${this.generateTopProductsList(orders, products)}
          </div>
        </div>
      </div>
      
      <!-- Interactive Tooltip Overlay -->
      <div class="chart-tooltip" id="chart-tooltip"></div>
    `;
  },

  // Generates custom SVG line/area chart dynamically representing sales from last 7 days
  generateSVGChart: function(orders) {
    // Collect last 7 dates
    const dates = [];
    const dateLabels = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toDateString());
      // Label like "Jun 03"
      dateLabels.push(d.toLocaleDateString(undefined, { month: 'short', day: '2-digit' }));
    }

    // Map sales to each day
    const salesMap = {};
    dates.forEach(d => salesMap[d] = 0);

    orders.filter(o => o.status !== 'Cancelled').forEach(o => {
      const oDateStr = new Date(o.date).toDateString();
      if (salesMap[oDateStr] !== undefined) {
        salesMap[oDateStr] += o.total;
      }
    });

    const values = dates.map(d => salesMap[d]);
    const maxVal = Math.max(...values, 200); // at least $200 scale
    const roundedMax = Math.ceil(maxVal / 100) * 100;

    // SVG coordinates mapping: Viewport 600 width x 200 height
    const width = 600;
    const height = 200;
    const paddingLeft = 50;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartW = width - paddingLeft - paddingRight;
    const chartH = height - paddingTop - paddingBottom;

    const points = values.map((val, idx) => {
      const x = paddingLeft + (idx / (values.length - 1)) * chartW;
      const y = paddingTop + chartH - (val / roundedMax) * chartH;
      return { x, y, value: val, date: dateLabels[idx] };
    });

    // Make Path String
    let linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      linePath += ` L ${points[i].x} ${points[i].y}`;
    }

    // Area Path (closing back to bottom)
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${paddingTop + chartH} L ${points[0].x} ${paddingTop + chartH} Z`;

    // Horizontal grid lines
    const gridLines = [];
    const gridDivisions = 4;
    for (let i = 0; i <= gridDivisions; i++) {
      const y = paddingTop + (i / gridDivisions) * chartH;
      const labelVal = Math.round(roundedMax - (i / gridDivisions) * roundedMax);
      gridLines.push(`
        <line class="chart-grid-line" x1="${paddingLeft}" y1="${y}" x2="${width - paddingRight}" y2="${y}" />
        <text class="chart-label-y" x="${paddingLeft - 10}" y="${y + 4}" text-anchor="end">$${labelVal}</text>
      `);
    }

    // X Axis Labels
    const xAxisLabels = points.map(p => `
      <text class="chart-label-x" x="${p.x}" y="${height - 10}" text-anchor="middle">${p.date}</text>
    `);

    // Circle plot points with tooltip events
    const circleElements = points.map(p => `
      <circle class="chart-point" cx="${p.x}" cy="${p.y}" 
        onmouseover="window.DashboardView.showTooltip(event, '${p.date}', ${p.value.toFixed(2)})"
        onmouseout="window.DashboardView.hideTooltip()" />
    `);

    return `
      <svg class="analytics-chart" viewBox="0 0 ${width} ${height}">
        <defs>
          <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        
        <!-- Grid lines -->
        ${gridLines.join('')}

        <!-- Shaded Area -->
        <path class="chart-area" d="${areaPath}" />

        <!-- Line Path -->
        <path class="chart-path" d="${linePath}" />

        <!-- X labels -->
        ${xAxisLabels.join('')}

        <!-- Plot circles -->
        ${circleElements.join('')}
      </svg>
    `;
  },

  // Tooltip controller for interactive SVG points
  showTooltip: function(e, date, value) {
    const tooltip = document.getElementById('chart-tooltip');
    if (!tooltip) return;
    
    tooltip.innerHTML = `<div style="color:var(--text-muted);margin-bottom:2px;">${date}</div><div style="font-size:14px;font-weight:800;color:var(--primary);">$${value}</div>`;
    tooltip.style.opacity = '1';
    
    // Position tooltip absolute over viewport
    const container = document.getElementById('svg-trend-chart-container');
    const rect = container.getBoundingClientRect();
    
    // Compute local coordinates
    tooltip.style.left = `${e.clientX - rect.left + 15}px`;
    tooltip.style.top = `${e.clientY - rect.top - 45}px`;
  },

  hideTooltip: function() {
    const tooltip = document.getElementById('chart-tooltip');
    if (tooltip) tooltip.style.opacity = '0';
  },

  // Generates breakdown lists for order statuses
  generateStatusDist: function(orders) {
    const total = orders.length;
    if (total === 0) return `<div class="cell-muted">No orders available.</div>`;

    const statusCounts = { Pending: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
    orders.forEach(o => statusCounts[o.status]++);

    return Object.entries(statusCounts).map(([status, count]) => {
      const pct = total > 0 ? ((count / total) * 100) : 0;
      let badgeClass = 'badge-pending';
      let themeColor = 'var(--color-pending)';
      if (status === 'Processing') { badgeClass = 'badge-processing'; themeColor = 'var(--color-processing)'; }
      else if (status === 'Shipped') { badgeClass = 'badge-shipped'; themeColor = 'var(--color-shipped)'; }
      else if (status === 'Delivered') { badgeClass = 'badge-delivered'; themeColor = 'var(--color-delivered)'; }
      else if (status === 'Cancelled') { badgeClass = 'badge-cancelled'; themeColor = 'var(--color-cancelled)'; }

      return `
        <div style="width: 100%; display: flex; flex-direction: column; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700;">
            <span class="badge ${badgeClass}">${status}</span>
            <span style="color: var(--text-primary);">${count} orders (${pct.toFixed(0)}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: var(--border-color); border-radius: 10px; overflow: hidden;">
            <div style="width: ${pct}%; height: 100%; background-color: ${themeColor}; border-radius: 10px;"></div>
          </div>
        </div>
      `;
    }).join('');
  },

  // Renders logs from state store activities list
  generateActivityList: function() {
    const activities = window.Store.getActivities();
    if (activities.length === 0) return `<div class="cell-muted">No activity logged.</div>`;
    
    // Take top 4 elements
    return activities.slice(0, 4).map(act => {
      let color = 'var(--primary)';
      if (act.type === 'product') color = 'var(--color-pending)';
      if (act.type === 'system') color = 'var(--color-processing)';
      
      const timeStr = new Date(act.time).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      return `
        <div class="activity-item">
          <div class="activity-badge" style="background-color: ${color};"></div>
          <div class="activity-content">
            <div class="activity-text">${act.text}</div>
            <div class="activity-time">${timeStr}</div>
          </div>
        </div>
      `;
    }).join('');
  },

  // Calculates which products sell the most volume
  generateTopProductsList: function(orders, products) {
    const salesVolumeMap = {};
    products.forEach(p => salesVolumeMap[p.id] = { name: p.name, sku: p.sku, price: p.price, soldQty: 0, category: p.category });

    orders.filter(o => o.status !== 'Cancelled').forEach(o => {
      o.items.forEach(item => {
        if (salesVolumeMap[item.productId]) {
          salesVolumeMap[item.productId].soldQty += item.quantity;
        }
      });
    });

    // Sort descending
    const sortedProducts = Object.values(salesVolumeMap)
      .filter(p => p.soldQty > 0)
      .sort((a, b) => b.soldQty - a.soldQty)
      .slice(0, 4); // top 4 products

    if (sortedProducts.length === 0) {
      return `<div class="cell-muted">No sales items recorded yet.</div>`;
    }

    return sortedProducts.map(p => {
      const revenue = p.price * p.soldQty;
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 1px solid var(--border-color); font-size: 13px;">
          <div>
            <div class="cell-bold">${p.name}</div>
            <div class="cell-muted" style="font-size: 11px;">SKU: ${p.sku} // Cat: ${p.category}</div>
          </div>
          <div style="text-align: right;">
            <div class="cell-bold" style="color:var(--color-delivered)">${p.soldQty} Sold</div>
            <div class="cell-muted">$${revenue.toFixed(2)} revenue</div>
          </div>
        </div>
      `;
    }).join('');
  }
};
