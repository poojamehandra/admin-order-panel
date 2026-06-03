// Products Inventory View Renderer
window.ProductsView = {
  state: {
    categoryFilter: 'All',
    searchQuery: '',
    stockStatusFilter: 'All' // All, Low, Out
  },

  render: function() {
    this.refreshFilteredProducts();

    return `
      <!-- Controls Bar -->
      <div class="controls-bar">
        <div class="filters-group">
          <!-- Category Filter -->
          <select class="select-input" onchange="window.ProductsView.handleCategoryFilter(this.value)">
            <option value="All" ${this.state.categoryFilter === 'All' ? 'selected' : ''}>All Categories</option>
            <option value="Electronics" ${this.state.categoryFilter === 'Electronics' ? 'selected' : ''}>Electronics</option>
            <option value="Office Equipment" ${this.state.categoryFilter === 'Office Equipment' ? 'selected' : ''}>Office Equipment</option>
            <option value="Accessories" ${this.state.categoryFilter === 'Accessories' ? 'selected' : ''}>Accessories</option>
            <option value="Apparel" ${this.state.categoryFilter === 'Apparel' ? 'selected' : ''}>Apparel</option>
          </select>
          
          <!-- Stock Level Filter -->
          <select class="select-input" onchange="window.ProductsView.handleStockFilter(this.value)">
            <option value="All" ${this.state.stockStatusFilter === 'All' ? 'selected' : ''}>All Stock Levels</option>
            <option value="Low" ${this.state.stockStatusFilter === 'Low' ? 'selected' : ''}>Low Stock (≤ 5)</option>
            <option value="Out" ${this.state.stockStatusFilter === 'Out' ? 'selected' : ''}>Out of Stock (0)</option>
          </select>
          
          <!-- Search input -->
          <input type="text" class="text-input" placeholder="Search SKU or description..." 
            value="${this.state.searchQuery}" oninput="window.ProductsView.handleSearchInput(this.value)">
        </div>

        <div>
          <button class="btn" onclick="window.ProductsView.openAddProductModal()">
            <svg style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Product
          </button>
        </div>
      </div>

      <!-- Product Card Grid -->
      <div class="product-grid">
        ${this.generateProductCards()}
      </div>
    `;
  },

  refreshFilteredProducts: function() {
    let products = [...window.Store.getProducts()];

    // 1. Filter by category
    if (this.state.categoryFilter !== 'All') {
      products = products.filter(p => p.category === this.state.categoryFilter);
    }

    // 2. Filter by stock level
    if (this.state.stockStatusFilter === 'Low') {
      products = products.filter(p => p.stock > 0 && p.stock <= 5);
    } else if (this.state.stockStatusFilter === 'Out') {
      products = products.filter(p => p.stock === 0);
    }

    // 3. Search query
    if (this.state.searchQuery.trim() !== '') {
      const q = this.state.searchQuery.toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.sku.toLowerCase().includes(q)
      );
    }

    this.filteredProducts = products;
  },

  generateProductCards: function() {
    if (!this.filteredProducts || this.filteredProducts.length === 0) {
      return `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: var(--text-muted);">
          No products matched your catalog filter criteria.
        </div>
      `;
    }

    return this.filteredProducts.map(p => {
      // Stock health styling
      let stockColorClass = 'high-stock';
      let stockPercent = Math.min((p.stock / 50) * 100, 100); // capped at 50 for 100% full look
      let isLow = false;
      let isOut = false;

      if (p.stock === 0) {
        stockColorClass = 'low-stock';
        isOut = true;
      } else if (p.stock <= 5) {
        stockColorClass = 'medium-stock';
        isLow = true;
      }

      // Draw SVG Icon mapping for category representation
      let catIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>`; // Electronics
      if (p.category === 'Office Equipment') {
        catIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`;
      } else if (p.category === 'Accessories') {
        catIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>`;
      } else if (p.category === 'Apparel') {
        catIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.5 5a2 2 0 0 0 1.23 1.66l5 2.22V21a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-6.43l5-2.22a2 2 0 0 0 1.23-1.66l.5-5a2 2 0 0 0-1.34-2.23z"></path></svg>`;
      }

      return `
        <div class="card product-card">
          <div class="product-image-container">
            <div class="product-img-placeholder">
              ${catIcon}
            </div>
            <div style="position: absolute; top: 12px; right: 12px; background: rgba(5,8,15,0.65); padding: 4px 8px; border-radius: 8px; font-size:11px; font-weight:700; border:1px solid var(--border-color);">
              ${p.category}
            </div>
          </div>

          <div class="product-info-row">
            <h4 class="product-name">${p.name}</h4>
            <span class="product-price">$${p.price.toFixed(2)}</span>
          </div>
          
          <div class="product-sku">SKU: ${p.sku}</div>

          <div style="margin-top: auto; display: flex; flex-direction: column; gap: 8px;">
            <div class="product-stock-bar">
              <div class="product-stock-fill ${stockColorClass}" style="width: ${stockPercent}%;"></div>
            </div>

            <div class="product-stock-text">
              <span>Stock Level: <strong style="color:var(--text-primary); font-size:13px;">${p.stock} units</strong></span>
              ${isOut ? `
                <span class="stock-alert">OUT OF STOCK</span>
              ` : isLow ? `
                <span class="stock-alert" style="color:var(--color-pending);">CRITICALLY LOW</span>
              ` : `
                <span style="color:var(--color-delivered)">HEALTHY</span>
              `}
            </div>

            <div style="display:flex; gap:10px; margin-top:12px; border-top:1px solid var(--border-color); padding-top:12px;">
              <button class="btn btn-secondary" style="flex-grow:1; font-size:12px; padding:6px 12px;" onclick="window.ProductsView.openEditProductModal('${p.id}')">
                Edit Details
              </button>
              <button class="icon-btn" title="Add Stock (Quick actions)" style="width:32px; height:32px;" onclick="window.ProductsView.handleQuickRestock('${p.id}', 10)">
                +10
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  handleCategoryFilter: function(val) {
    this.state.categoryFilter = val;
    renderCurrentView();
  },

  handleStockFilter: function(val) {
    this.state.stockStatusFilter = val;
    renderCurrentView();
  },

  handleSearchInput: function(val) {
    this.state.searchQuery = val;
    renderCurrentView();
  },

  handleQuickRestock: function(prodId, count) {
    window.Store.adjustStock(prodId, count);
    window.Store.addActivity('product', `Stock level for product <span>${window.Store.getProduct(prodId).name}</span> increased by +${count} units via Quick Action.`);
    renderCurrentView();
  },

  openAddProductModal: function() {
    // Reset fields
    document.getElementById('product-form-id').value = '';
    document.getElementById('product-form-name').value = '';
    document.getElementById('product-form-category').selectedIndex = 0;
    document.getElementById('product-form-price').value = '';
    document.getElementById('product-form-stock').value = '';
    document.getElementById('product-form-stock').disabled = false;
    document.getElementById('product-form-sku').value = '';
    document.getElementById('product-form-sku').disabled = false;

    document.getElementById('product-modal-title').innerText = "Add New Catalog Product";
    openModal('product-modal');
  },

  openEditProductModal: function(prodId) {
    const prod = window.Store.getProduct(prodId);
    if (!prod) return;

    document.getElementById('product-form-id').value = prod.id;
    document.getElementById('product-form-name').value = prod.name;
    document.getElementById('product-form-category').value = prod.category;
    document.getElementById('product-form-price').value = prod.price;
    document.getElementById('product-form-stock').value = prod.stock;
    // Don't disable stock input during edits, but note changing stock has audit alerts
    document.getElementById('product-form-stock').disabled = false;
    document.getElementById('product-form-sku').value = prod.sku;
    document.getElementById('product-form-sku').disabled = true; // SKU is primary unique ID

    document.getElementById('product-modal-title').innerText = `Edit Product Details - ${prod.sku}`;
    openModal('product-modal');
  }
};

window.handleProductSubmit = function(e) {
  e.preventDefault();
  const prodId = document.getElementById('product-form-id').value;
  const name = document.getElementById('product-form-name').value;
  const category = document.getElementById('product-form-category').value;
  const price = parseFloat(document.getElementById('product-form-price').value);
  const stock = parseInt(document.getElementById('product-form-stock').value) || 0;
  const sku = document.getElementById('product-form-sku').value;

  if (prodId === '') {
    // Add Mode
    // Verify unique SKU check
    const existing = window.Store.getProducts().some(p => p.sku.toLowerCase() === sku.toLowerCase());
    if (existing) {
      alert("Error: A product with this SKU already exists in the catalog registry!");
      return;
    }

    window.Store.addProduct({
      name, category, price, stock, sku
    });
  } else {
    // Edit Mode
    window.Store.updateProduct(prodId, {
      name, category, price, stock
    });
  }

  closeModal('product-modal');
  renderCurrentView();
};
