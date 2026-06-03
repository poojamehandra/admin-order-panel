// Data Store Layer - AeroOrder Panel (Async Servlet APIs)
class StateStore {
  constructor() {
    this.data = {
      orders: [],
      products: [],
      customers: [],
      activities: [],
      notifications: []
    };
  }

  async init() {
    await this.loadAll();
  }

  async loadAll() {
    try {
      const [ordersRes, productsRes, customersRes] = await Promise.all([
        fetch('api/orders').then(r => r.json()),
        fetch('api/products').then(r => r.json()),
        fetch('api/customers').then(r => r.json())
      ]);

      this.data.orders = ordersRes;
      this.data.products = productsRes;
      this.data.customers = customersRes;

      // Local recalculation of notifications & system log activity feeds
      this.recalculateActivitiesAndAlerts();
    } catch (e) {
      console.error("Error fetching data from Servlets API", e);
    }
  }

  // --- Synchronous Getters (Allows zero modifications in view logic!) ---
  getOrders() {
    return this.data.orders;
  }

  getOrder(id) {
    return this.data.orders.find(o => o.id === id);
  }

  getProducts() {
    return this.data.products;
  }

  getProduct(id) {
    return this.data.products.find(p => p.id === id);
  }

  getCustomers() {
    return this.data.customers;
  }

  getCustomer(id) {
    return this.data.customers.find(c => c.id === id);
  }

  getActivities() {
    return this.data.activities;
  }

  getNotifications() {
    return this.data.notifications;
  }

  // --- Async Mutations connecting to Java Web Servlets via HTTP ---

  async addOrder(orderData) {
    try {
      const res = await fetch('api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed placing manual order", e);
    }
    return false;
  }

  async updateOrderStatus(orderId, newStatus, memo = '') {
    try {
      const res = await fetch(`api/orders?id=${orderId}&status=${encodeURIComponent(newStatus)}&memo=${encodeURIComponent(memo)}`, {
        method: 'PUT'
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed updating order status", e);
    }
    return false;
  }

  async editOrderDetails(orderId, updatedData) {
    try {
      const res = await fetch(`api/orders?id=${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed editing order details", e);
    }
    return false;
  }

  async addProduct(prod) {
    try {
      const res = await fetch('api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prod)
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed creating product catalog entry", e);
    }
    return false;
  }

  async updateProduct(id, updatedFields) {
    try {
      const res = await fetch(`api/products?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed updating product detail", e);
    }
    return false;
  }

  async adjustStock(productId, delta) {
    try {
      const res = await fetch(`api/products?id=${productId}&stockAdjust=${delta}`, {
        method: 'POST'
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed quick restock product adjustments", e);
    }
    return false;
  }

  async addCustomer(cust) {
    try {
      const res = await fetch('api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cust)
      });
      if (res.ok) {
        await this.loadAll();
        return true;
      }
    } catch (e) {
      console.error("Failed registering customer profile", e);
    }
    return false;
  }

  recalculateActivitiesAndAlerts() {
    // Standard mock list based on database updates
    const lastEvent = this.data.orders.length > 0 ? this.data.orders[0] : null;
    
    this.data.activities = [
      { id: 'act-1', type: 'system', text: 'Administrative panel database successfully connected via JDBC.', time: new Date().toISOString() }
    ];

    if (lastEvent) {
      this.data.activities.unshift({
        id: 'act-2',
        type: 'order',
        text: `Latest action: Order <span>#${lastEvent.id}</span> by <span>${lastEvent.customerName}</span> is currently <span>${lastEvent.status}</span>.`,
        time: new Date().toISOString()
      });
    }

    // Build notifications queue from low stock products
    this.data.notifications = [];
    this.data.products.forEach(p => {
      if (p.stock === 0) {
        this.data.notifications.push({
          id: `notif-${p.id}`,
          text: `Out of Stock: ${p.name} (${p.sku}) is at 0 units!`,
          read: false,
          time: new Date().toISOString()
        });
      } else if (p.stock <= 5) {
        this.data.notifications.push({
          id: `notif-${p.id}`,
          text: `Low Stock: ${p.name} (${p.sku}) has only ${p.stock} left.`,
          read: false,
          time: new Date().toISOString()
        });
      }
    });
  }

  clearNotifications() {
    this.data.notifications = [];
  }
}

// Instantiate globally
window.Store = new StateStore();
