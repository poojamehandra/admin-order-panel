// Data Store Layer - AeroOrder Panel
const STORAGE_KEY = 'AERO_ORDER_ADMIN_DATA';

const DEFAULT_PRODUCTS = [
  { id: 'prod-1', name: 'Nebula Mechanical Keyboard', sku: 'KBD-NEB-01', price: 129.99, stock: 42, category: 'Electronics' },
  { id: 'prod-2', name: 'Aero Wireless Mouse', sku: 'MSE-AER-02', price: 79.99, stock: 8, category: 'Electronics' },
  { id: 'prod-3', name: 'Prism 4K LED Monitor', sku: 'MON-PRS-03', price: 349.99, stock: 15, category: 'Electronics' },
  { id: 'prod-4', name: 'Apex Ergonomic Comfort Chair', sku: 'CHR-APX-04', price: 299.99, stock: 3, category: 'Office Equipment' },
  { id: 'prod-5', name: 'Horizon ANC Headphones', sku: 'AUD-HOR-05', price: 199.99, stock: 95, category: 'Electronics' },
  { id: 'prod-6', name: 'Nova Condenser USB Mic', sku: 'AUD-NOV-06', price: 89.99, stock: 24, category: 'Electronics' },
  { id: 'prod-7', name: 'Nomad Commuter Backpack', sku: 'BAG-NOM-07', price: 119.99, stock: 68, category: 'Accessories' },
  { id: 'prod-8', name: 'Cyberpunk Leather Jacket', sku: 'CLT-CYB-08', price: 249.99, stock: 12, category: 'Apparel' },
  { id: 'prod-9', name: 'Glide RGB Desk Pad', sku: 'PAD-GLI-09', price: 39.99, stock: 140, category: 'Accessories' },
  { id: 'prod-10', name: 'Carbon Fiber Slim Wallet', sku: 'ACC-CFW-10', price: 54.99, stock: 0, category: 'Accessories' }
];

const DEFAULT_CUSTOMERS = [
  { id: 'cust-1', name: 'Alice Vance', email: 'alice@vance.io', phone: '+1 (555) 234-5678', address: '128 Nebula Way, Austin, TX 78701', joined: '2025-11-12' },
  { id: 'cust-2', name: 'Marcus Sterling', email: 'marcus@sterling.com', phone: '+1 (555) 345-6789', address: '89 Broad St, New York, NY 10004', joined: '2025-08-20' },
  { id: 'cust-3', name: 'Clara Oswald', email: 'clara@tardis.net', phone: '+44 20 7946 0912', address: '56 Baker St, London, UK NW1 6XE', joined: '2026-01-05' },
  { id: 'cust-4', name: 'David Miller', email: 'david.m@outlook.com', phone: '+1 (555) 456-7890', address: '402 Oak Ave, Seattle, WA 98101', joined: '2026-03-14' },
  { id: 'cust-5', name: 'Elena Rostova', email: 'elena@rostov.ru', phone: '+7 495 123-45-67', address: '14 Tverskaya St, Moscow, RU 125009', joined: '2025-05-30' },
  { id: 'cust-6', name: 'Kenji Sato', email: 'sato.kenji@sato.co.jp', phone: '+81 3 5555 1234', address: '3-chōme-1-1 Roppongi, Tokyo, JP 106-0032', joined: '2026-02-28' },
  { id: 'cust-7', name: 'Sophia Martinez', email: 'sophia@martinez.es', phone: '+34 91 555 6789', address: 'Gran Via 45, Madrid, ES 28013', joined: '2025-12-01' },
  { id: 'cust-8', name: 'Jackson Brooks', email: 'j.brooks@gmail.com', phone: '+1 (555) 901-2345', address: '711 Pine Ridge Dr, Denver, CO 80202', joined: '2026-04-10' }
];

class StateStore {
  constructor() {
    this.data = {
      orders: [],
      products: [],
      customers: [],
      activities: [],
      notifications: []
    };
    this.init();
  }

  init() {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      try {
        this.data = JSON.parse(cached);
        // Clean and validate date strings
        return;
      } catch (e) {
        console.error("Cache parsing error, resetting database", e);
      }
    }
    this.seedDatabase();
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  seedDatabase() {
    this.data.products = [...DEFAULT_PRODUCTS];
    this.data.customers = [...DEFAULT_CUSTOMERS];
    this.data.orders = [];
    this.data.activities = [];
    this.data.notifications = [];

    const statuses = ['Delivered', 'Shipped', 'Processing', 'Pending', 'Cancelled'];
    const statusWeights = [0.55, 0.15, 0.12, 0.10, 0.08]; // Probability weight distribution
    const payMethods = ['Credit Card', 'PayPal', 'Bank Transfer', 'Cash on Delivery'];

    // Generate 50 mock orders spanning 30 days
    const totalMockOrders = 50;
    const now = new Date();

    for (let i = 1; i <= totalMockOrders; i++) {
      const orderId = `ORD-${1000 + i}`;
      // Random customer
      const customer = this.data.customers[Math.floor(Math.random() * this.data.customers.length)];
      
      // Random date between 30 days ago and today
      const dateOffsetDays = Math.random() * 30;
      const orderDate = new Date(now.getTime() - dateOffsetDays * 24 * 60 * 60 * 1000);

      // Weighted random status selection
      let status = 'Pending';
      const r = Math.random();
      let cumulative = 0;
      for (let s = 0; s < statuses.length; s++) {
        cumulative += statusWeights[s];
        if (r <= cumulative) {
          status = statuses[s];
          break;
        }
      }

      // Random products count (1 to 3 items)
      const lineItemsCount = Math.floor(Math.random() * 3) + 1;
      const orderItems = [];
      let subtotal = 0;
      const chosenProdIds = new Set();

      while (orderItems.length < lineItemsCount) {
        const prod = this.data.products[Math.floor(Math.random() * this.data.products.length)];
        if (chosenProdIds.has(prod.id)) continue;
        chosenProdIds.add(prod.id);

        const qty = Math.floor(Math.random() * 2) + 1; // 1 or 2 items
        orderItems.push({
          productId: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: qty,
          sku: prod.sku
        });
        subtotal += prod.price * qty;
      }

      // Discount (occasionally apply a discount percentage)
      const discountPct = Math.random() < 0.25 ? Math.floor(Math.random() * 4 + 2) * 5 : 0; // 0, 10%, 15%, 20%, etc.
      const discountVal = parseFloat(((subtotal * discountPct) / 100).toFixed(2));
      const taxRate = 0.10; // 10% tax
      const taxVal = parseFloat(((subtotal - discountVal) * taxRate).toFixed(2));
      const totalVal = parseFloat((subtotal - discountVal + taxVal).toFixed(2));

      // Build history logs/timeline for the order
      const timeline = [];
      const placeTime = new Date(orderDate);
      timeline.push({ status: 'Pending', time: placeTime.toISOString(), desc: 'Order placed by customer via online terminal.' });
      
      if (status !== 'Pending') {
        const payTime = new Date(placeTime.getTime() + 10 * 60 * 1000); // +10 mins
        timeline.push({ status: 'Processing', time: payTime.toISOString(), desc: `Payment processed successfully using ${payMethods[Math.floor(Math.random() * payMethods.length)]}.` });
        
        if (status === 'Shipped' || status === 'Delivered') {
          const shipTime = new Date(payTime.getTime() + (Math.floor(Math.random() * 12) + 8) * 60 * 60 * 1000); // +8-20 hrs
          timeline.push({ status: 'Shipped', time: shipTime.toISOString(), desc: 'Package picked up by carrier. Airway Bill tracking code generated.' });

          if (status === 'Delivered') {
            const delivTime = new Date(shipTime.getTime() + (Math.floor(Math.random() * 24) + 12) * 60 * 60 * 1000); // +12-36 hrs
            timeline.push({ status: 'Delivered', time: delivTime.toISOString(), desc: 'Shipment delivered to customer address. Signature verified.' });
          }
        } else if (status === 'Cancelled') {
          const cancelTime = new Date(payTime.getTime() + 2 * 60 * 60 * 1000); // +2 hrs
          timeline.push({ status: 'Cancelled', time: cancelTime.toISOString(), desc: 'Order transaction revoked. Customer request or inventory mismatch.' });
        }
      }

      this.data.orders.push({
        id: orderId,
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        shippingAddress: customer.address,
        date: orderDate.toISOString(),
        status: status,
        items: orderItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        discountPercent: discountPct,
        discount: discountVal,
        tax: taxVal,
        total: totalVal,
        paymentMethod: payMethods[Math.floor(Math.random() * payMethods.length)],
        timeline: timeline
      });
    }

    // Sort orders by date descending
    this.data.orders.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Populate initial logs and system events
    this.data.activities = [
      { id: 'act-1', type: 'system', text: 'Administrative panel database successfully seeded.', time: new Date(now - 30 * 60 * 1000).toISOString() },
      { id: 'act-2', type: 'order', text: 'Manual audit completed for order <span>#ORD-1011</span>.', time: new Date(now - 12 * 60 * 1000).toISOString() },
      { id: 'act-3', type: 'product', text: 'Stock level alert: <span>Apex Ergonomic Comfort Chair</span> is running low (3 units).', time: new Date(now - 5 * 60 * 1000).toISOString() }
    ];

    // Seed initial notifications queue
    this.data.notifications = [
      { id: 'notif-1', text: 'Low stock levels detected on 3 products.', read: false, time: new Date(now - 35 * 60 * 1000).toISOString() },
      { id: 'notif-2', text: 'A transaction of value over $500.00 is pending verification.', read: false, time: new Date(now - 15 * 60 * 1000).toISOString() }
    ];

    this.save();
  }

  // --- CRUD FUNCTIONS ---

  // Orders
  getOrders() {
    return this.data.orders;
  }

  getOrder(id) {
    return this.data.orders.find(o => o.id === id);
  }

  addOrder(orderData) {
    const nextNum = this.data.orders.length > 0 
      ? Math.max(...this.data.orders.map(o => parseInt(o.id.split('-')[1]))) + 1 
      : 1001;
    
    const newOrder = {
      id: `ORD-${nextNum}`,
      date: new Date().toISOString(),
      status: 'Pending',
      timeline: [{
        status: 'Pending',
        time: new Date().toISOString(),
        desc: 'Manual order created by administrative officer.'
      }],
      ...orderData
    };

    // Auto calculate totals based on items list
    let subtotal = 0;
    newOrder.items.forEach(item => {
      subtotal += item.price * item.quantity;
      // Deduct stock
      this.adjustStock(item.productId, -item.quantity);
    });
    newOrder.subtotal = parseFloat(subtotal.toFixed(2));
    const discountVal = parseFloat(((subtotal * (newOrder.discountPercent || 0)) / 100).toFixed(2));
    newOrder.discount = discountVal;
    newOrder.tax = parseFloat(((subtotal - discountVal) * 0.10).toFixed(2));
    newOrder.total = parseFloat((subtotal - discountVal + newOrder.tax).toFixed(2));

    this.data.orders.unshift(newOrder);
    
    // Add Activity Log
    this.addActivity('order', `New order <span>#${newOrder.id}</span> ($${newOrder.total}) generated manually for customer ${newOrder.customerName}.`);
    
    this.save();
    return newOrder;
  }

  updateOrderStatus(orderId, newStatus, memo = '') {
    const order = this.getOrder(orderId);
    if (!order) return false;

    if (order.status === newStatus) return true;

    order.status = newStatus;
    
    // Add status step to tracking history timeline
    const trackingMsg = memo || this.getStatusTrackingMessage(newStatus);
    order.timeline.push({
      status: newStatus,
      time: new Date().toISOString(),
      desc: trackingMsg
    });

    // Add activity logger event
    this.addActivity('order', `Order <span>#${orderId}</span> status updated to <span>${newStatus}</span>.`);
    
    this.save();
    return true;
  }

  getStatusTrackingMessage(status) {
    switch(status) {
      case 'Pending': return 'Order placed and waiting for payment clearing.';
      case 'Processing': return 'Payment captured and items sent to routing warehouse.';
      case 'Shipped': return 'Consignment packaged and dispatched with cargo shipper.';
      case 'Delivered': return 'Package received and delivery signed by client.';
      case 'Cancelled': return 'Order processing revoked. Funds re-routed to source card.';
      default: return 'Order log history entry.';
    }
  }

  editOrderDetails(orderId, updatedData) {
    const order = this.getOrder(orderId);
    if (!order) return false;

    // Calculate delta on inventory stock levels if quantities change
    // For simplicity: restore original items stock, then deduct new items stock
    order.items.forEach(item => {
      this.adjustStock(item.productId, item.quantity); // restore stock
    });

    // Apply updates
    order.customerName = updatedData.customerName;
    order.customerEmail = updatedData.customerEmail;
    order.customerPhone = updatedData.customerPhone;
    order.shippingAddress = updatedData.shippingAddress;
    order.items = updatedData.items;
    order.discountPercent = updatedData.discountPercent;
    
    // Recalculate billing numbers
    let subtotal = 0;
    order.items.forEach(item => {
      subtotal += item.price * item.quantity;
      this.adjustStock(item.productId, -item.quantity); // deduct stock
    });
    order.subtotal = parseFloat(subtotal.toFixed(2));
    const discountVal = parseFloat(((subtotal * (order.discountPercent || 0)) / 100).toFixed(2));
    order.discount = discountVal;
    order.tax = parseFloat(((subtotal - discountVal) * 0.10).toFixed(2));
    order.total = parseFloat((subtotal - discountVal + order.tax).toFixed(2));

    order.timeline.push({
      status: order.status,
      time: new Date().toISOString(),
      desc: 'Order composition updated by administrative panel.'
    });

    this.addActivity('order', `Order <span>#${orderId}</span> details was edited by administrator.`);
    this.save();
    return true;
  }

  // Products
  getProducts() {
    return this.data.products;
  }

  getProduct(id) {
    return this.data.products.find(p => p.id === id);
  }

  addProduct(prod) {
    const nextId = `prod-${this.data.products.length + 1}`;
    const newProd = {
      id: nextId,
      stock: 0,
      ...prod
    };
    this.data.products.push(newProd);
    this.addActivity('product', `New catalog product added: <span>${newProd.name}</span> SKU: <span>${newProd.sku}</span>.`);
    
    // Check low stock triggers immediately
    this.checkStockTriggers(newProd);

    this.save();
    return newProd;
  }

  updateProduct(id, updatedFields) {
    const idx = this.data.products.findIndex(p => p.id === id);
    if (idx === -1) return false;
    
    this.data.products[idx] = { ...this.data.products[idx], ...updatedFields };
    const prod = this.data.products[idx];
    
    this.addActivity('product', `Product info updated: <span>${prod.name}</span>.`);
    this.checkStockTriggers(prod);
    
    this.save();
    return true;
  }

  adjustStock(productId, delta) {
    const prod = this.getProduct(productId);
    if (!prod) return;

    prod.stock = Math.max(0, prod.stock + delta);
    this.checkStockTriggers(prod);
  }

  checkStockTriggers(prod) {
    if (prod.stock <= 5) {
      const warningText = `Stock Warning: Product ${prod.name} (${prod.sku}) is critically low at ${prod.stock} units!`;
      // Check if alert already exists recently to avoid spam
      const alreadyNotified = this.data.notifications.some(n => n.text.includes(prod.sku) && !n.read);
      
      if (!alreadyNotified) {
        this.data.notifications.unshift({
          id: `notif-${Date.now()}`,
          text: warningText,
          read: false,
          time: new Date().toISOString()
        });
      }
    }
  }

  // Customers
  getCustomers() {
    return this.data.customers;
  }

  getCustomer(id) {
    return this.data.customers.find(c => c.id === id);
  }

  addCustomer(cust) {
    const nextId = `cust-${this.data.customers.length + 1}`;
    const newCust = {
      id: nextId,
      joined: new Date().toISOString().split('T')[0],
      ...cust
    };
    this.data.customers.push(newCust);
    this.addActivity('system', `Registered new customer: <span>${newCust.name}</span> (${newCust.email}).`);
    this.save();
    return newCust;
  }

  // Activities & Alerts
  addActivity(type, text) {
    this.data.activities.unshift({
      id: `act-${Date.now()}`,
      type,
      text,
      time: new Date().toISOString()
    });
    // Cap activities list
    if (this.data.activities.length > 50) {
      this.data.activities.pop();
    }
  }

  getActivities() {
    return this.data.activities;
  }

  getNotifications() {
    return this.data.notifications;
  }

  clearNotifications() {
    this.data.notifications = [];
    this.save();
  }
}

// Instantiate globally
window.Store = new StateStore();
