// Main Application Coordinator - AeroOrder SPA (Asynchronous Servlet Sync)

// 1. Theme Toggle Engine
const themeToggleBtn = document.getElementById('theme-toggle');
const sunIcon = document.getElementById('theme-sun');
const moonIcon = document.getElementById('theme-moon');

function initTheme() {
  const savedTheme = localStorage.getItem('AERO_THEME') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  if (savedTheme === 'light') {
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  } else {
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  }
}

themeToggleBtn.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('AERO_THEME', newTheme);
  
  if (newTheme === 'light') {
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  } else {
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  }
});

// 2. Mobile Responsive Sidebar Handler
const menuToggleBtn = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');

menuToggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  sidebar.classList.toggle('sidebar-open');
});

document.addEventListener('click', (e) => {
  if (sidebar.classList.contains('sidebar-open') && !sidebar.contains(e.target) && e.target !== menuToggleBtn) {
    sidebar.classList.remove('sidebar-open');
  }
});

// 3. SPA Routing & View Mounting Engine
const viewRoutes = {
  dashboard: {
    title: 'Executive Insights',
    subtitle: 'Real-time financial analytics & inventory velocity reports (H2 DB)',
    viewObj: window.DashboardView
  },
  orders: {
    title: 'Order Management Hub',
    subtitle: 'Track transit workflows, invoice auditing, and billing logs (H2 DB)',
    viewObj: window.OrdersView
  },
  products: {
    title: 'Product Catalog Registry',
    subtitle: 'Manage warehouse SKU levels, pricing structures, and categories (H2 DB)',
    viewObj: window.ProductsView
  },
  customers: {
    title: 'Customer Directory Index',
    subtitle: 'Analyze client lifetime values, profiles, and order frequencies (H2 DB)',
    viewObj: window.CustomersView
  }
};

let currentViewId = 'dashboard';

function handleRouting() {
  const hash = window.location.hash.substring(1) || 'dashboard';
  const route = viewRoutes[hash];
  
  if (route) {
    currentViewId = hash;
    
    // Update active state in sidebar UI menu
    document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
      if (item.getAttribute('data-view') === hash) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update Header labels
    document.getElementById('current-view-title').innerText = route.title;
    document.getElementById('current-view-subtitle').innerText = route.subtitle;

    // Render current view HTML
    const contentMount = document.getElementById('content-mount');
    contentMount.innerHTML = route.viewObj.render();
    
    // Close sidebar on mobile routing
    sidebar.classList.remove('sidebar-open');
    
    // Reset general header search value matching current view state query
    const globalSearch = document.getElementById('global-search');
    if (hash === 'orders') {
      globalSearch.value = window.OrdersView.state.searchQuery;
      globalSearch.placeholder = "Search order registry...";
    } else if (hash === 'products') {
      globalSearch.value = window.ProductsView.state.searchQuery;
      globalSearch.placeholder = "Search product SKUs...";
    } else if (hash === 'customers') {
      globalSearch.value = window.CustomersView.state.searchQuery;
      globalSearch.placeholder = "Search customers index...";
    } else {
      globalSearch.value = "";
      globalSearch.placeholder = "Quick search dashboard...";
    }
  }
}

// Attach navigation listeners
window.addEventListener('hashchange', handleRouting);
document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
  item.addEventListener('click', (e) => {
    const view = item.getAttribute('data-view');
    window.location.hash = view;
  });
});

// Render helper to trigger current active view update
window.renderCurrentView = function() {
  const route = viewRoutes[currentViewId];
  if (route) {
    document.getElementById('content-mount').innerHTML = route.viewObj.render();
  }
};

// 4. Notifications System Alert Pop-up
const notifBtn = document.getElementById('notif-btn');
const notifBadge = document.getElementById('notif-badge');

function initNotifications() {
  const notifs = window.Store.getNotifications();
  const unreadCount = notifs.filter(n => !n.read).length;
  
  if (unreadCount > 0) {
    notifBadge.style.display = 'block';
  } else {
    notifBadge.style.display = 'none';
  }
}

notifBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const notifs = window.Store.getNotifications();
  
  if (notifs.length === 0) {
    alert("System status: All integrations are fully operational. No warnings detected.");
    return;
  }

  // Format notifications list string
  const notifListStr = notifs.map(n => {
    return `- ${n.text}`;
  }).join('\n\n');

  alert(`AeroOrder Control Notifications:\n\n${notifListStr}`);
  
  // Clear notifications read count
  window.Store.clearNotifications();
  initNotifications();
});

// 5. Global Search Controller (Bridges to specific view states)
const searchInput = document.getElementById('global-search');
searchInput.addEventListener('input', (e) => {
  const q = e.target.value;
  if (currentViewId === 'orders') {
    window.OrdersView.state.searchQuery = q;
    renderCurrentView();
  } else if (currentViewId === 'products') {
    window.ProductsView.state.searchQuery = q;
    renderCurrentView();
  } else if (currentViewId === 'customers') {
    window.CustomersView.state.searchQuery = q;
    renderCurrentView();
  }
});

// 6. Global Modals Controller
window.openModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('open');
};

window.closeModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('open');
    // Restore default modal footer styling for details modal
    if (modalId === 'order-details-modal') {
      const footer = modal.querySelector('.modal-footer');
      footer.innerHTML = `
        <div class="invoice-actions-section" style="margin-right: auto; display: flex; gap: 8px;">
          <button class="btn btn-secondary" onclick="window.print()">
            <svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            Print Invoice
          </button>
        </div>
        <button class="btn btn-secondary" onclick="closeModal('order-details-modal')">Close</button>
      `;
    }
  }
};

// Start application on page load after fetching async JDBC details
window.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  // Display loading message
  document.getElementById('content-mount').innerHTML = `
    <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:300px; gap:16px; color:var(--text-secondary);">
      <svg style="width:48px; height:48px; stroke:var(--primary); animation: spin 2s linear infinite;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line></svg>
      <div style="font-weight:700; font-size:16px;">Syncing with JDBC H2 Engine...</div>
    </div>
    <style>@keyframes spin { 100% { transform: rotate(360deg); } }</style>
  `;
  
  await window.Store.init(); // Wait for data sync from Java Server
  initNotifications();
  handleRouting();
});
