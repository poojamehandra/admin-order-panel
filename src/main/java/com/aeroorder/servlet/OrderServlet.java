package com.aeroorder.servlet;

import com.aeroorder.db.DbConnection;
import com.aeroorder.model.Order;
import com.aeroorder.model.OrderItem;
import com.aeroorder.model.OrderTimeline;
import com.google.gson.Gson;

import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class OrderServlet extends HttpServlet {
    private final Gson gson = new Gson();

    // GET /api/orders - List all orders with items and status timeline logs
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        List<Order> list = new ArrayList<>();
        String sql = "SELECT * FROM orders ORDER BY date DESC";

        try (Connection conn = DbConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                Order o = new Order();
                o.setId(rs.getString("id"));
                o.setCustomerId(rs.getString("customer_id"));
                o.setCustomerName(rs.getString("customer_name"));
                o.setCustomerEmail(rs.getString("customer_email"));
                o.setCustomerPhone(rs.getString("customer_phone"));
                o.setShippingAddress(rs.getString("shipping_address"));
                o.setDate(rs.getString("date"));
                o.setStatus(rs.getString("status"));
                o.setSubtotal(rs.getDouble("subtotal"));
                o.setDiscountPercent(rs.getInt("discount_percent"));
                o.setDiscount(rs.getDouble("discount"));
                o.setTax(rs.getDouble("tax"));
                o.setTotal(rs.getDouble("total"));
                o.setPaymentMethod(rs.getString("payment_method"));

                // Fetch Items
                List<OrderItem> items = new ArrayList<>();
                String itemsSql = "SELECT * FROM order_items WHERE order_id = ?";
                try (PreparedStatement itemPs = conn.prepareStatement(itemsSql)) {
                    itemPs.setString(1, o.getId());
                    try (ResultSet itemRs = itemPs.executeQuery()) {
                        while (itemRs.next()) {
                            items.add(new OrderItem(
                                    itemRs.getString("product_id"),
                                    itemRs.getString("name"),
                                    itemRs.getDouble("price"),
                                    itemRs.getInt("quantity"),
                                    itemRs.getString("sku")
                            ));
                        }
                    }
                }
                o.setItems(items);

                // Fetch Timeline
                List<OrderTimeline> timeline = new ArrayList<>();
                String timelineSql = "SELECT * FROM order_timeline WHERE order_id = ? ORDER BY time ASC";
                try (PreparedStatement tlPs = conn.prepareStatement(timelineSql)) {
                    tlPs.setString(1, o.getId());
                    try (ResultSet tlRs = tlPs.executeQuery()) {
                        while (tlRs.next()) {
                            timeline.add(new OrderTimeline(
                                    tlRs.getString("status"),
                                    tlRs.getString("time"),
                                    tlRs.getString("description")
                            ));
                        }
                    }
                }
                o.setTimeline(timeline);

                list.add(o);
            }

            resp.getWriter().write(gson.toJson(list));

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    // POST /api/orders - Create a manual order (Database Transaction & Stock updates)
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        try {
            Order newOrder = gson.fromJson(req.getReader(), Order.class);
            String orderDate = Instant.now().toString();

            try (Connection conn = DbConnection.getConnection()) {
                conn.setAutoCommit(false); // Start Transaction

                try {
                    // Generate Order ID number (e.g. ORD-1025)
                    int count = 0;
                    try (Statement stmt = conn.createStatement();
                         ResultSet rs = stmt.executeQuery("SELECT id FROM orders")) {
                        while (rs.next()) {
                            try {
                                int val = Integer.parseInt(rs.getString(1).split("-")[1]);
                                if (val > count) count = val;
                            } catch (Exception ignored) {}
                        }
                    }
                    if (count == 0) count = 1000;
                    String nextId = "ORD-" + (count + 1);

                    newOrder.setId(nextId);
                    newOrder.setDate(orderDate);
                    newOrder.setStatus("Pending");

                    // Compute Subtotals and apply updates
                    double subtotal = 0.0;
                    for (OrderItem item : newOrder.getItems()) {
                        subtotal += item.getPrice() * item.getQuantity();

                        // Check stock level first
                        int currentStock = 0;
                        try (PreparedStatement checkPs = conn.prepareStatement("SELECT stock FROM products WHERE id = ?")) {
                            checkPs.setString(1, item.getProductId());
                            try (ResultSet checkRs = checkPs.executeQuery()) {
                                if (checkRs.next()) currentStock = checkRs.getInt(1);
                            }
                        }

                        // Deduct product stock in database
                        try (PreparedStatement updateStockPs = conn.prepareStatement("UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?")) {
                            updateStockPs.setInt(1, item.getQuantity());
                            updateStockPs.setString(2, item.getProductId());
                            updateStockPs.executeUpdate();
                        }

                        // Write Item row
                        try (PreparedStatement itemPs = conn.prepareStatement("INSERT INTO order_items VALUES (?, ?, ?, ?, ?, ?)")) {
                            itemPs.setString(1, nextId);
                            itemPs.setString(2, item.getProductId());
                            itemPs.setString(3, item.getName());
                            itemPs.setDouble(4, item.getPrice());
                            itemPs.setInt(5, item.getQuantity());
                            itemPs.setString(6, item.getSku());
                            itemPs.executeUpdate();
                        }
                    }

                    double discount = (subtotal * newOrder.getDiscountPercent()) / 100.0;
                    double tax = (subtotal - discount) * 0.10;
                    double total = subtotal - discount + tax;

                    newOrder.setSubtotal(Math.round(subtotal * 100.0) / 100.0);
                    newOrder.setDiscount(Math.round(discount * 100.0) / 100.0);
                    newOrder.setTax(Math.round(tax * 100.0) / 100.0);
                    newOrder.setTotal(Math.round(total * 100.0) / 100.0);

                    // Insert Order row
                    String orderSql = "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
                    try (PreparedStatement orderPs = conn.prepareStatement(orderSql)) {
                        orderPs.setString(1, nextId);
                        orderPs.setString(2, newOrder.getCustomerId());
                        orderPs.setString(3, newOrder.getCustomerName());
                        orderPs.setString(4, newOrder.getCustomerEmail());
                        orderPs.setString(5, newOrder.getCustomerPhone());
                        orderPs.setString(6, newOrder.getShippingAddress());
                        orderPs.setString(7, newOrder.getDate());
                        orderPs.setString(8, newOrder.getStatus());
                        orderPs.setDouble(9, newOrder.getSubtotal());
                        orderPs.setInt(10, newOrder.getDiscountPercent());
                        orderPs.setDouble(11, newOrder.getDiscount());
                        orderPs.setDouble(12, newOrder.getTax());
                        orderPs.setDouble(13, newOrder.getTotal());
                        orderPs.setString(14, newOrder.getPaymentMethod());
                        orderPs.executeUpdate();
                    }

                    // Insert default Timeline entry
                    try (PreparedStatement tlPs = conn.prepareStatement("INSERT INTO order_timeline VALUES (?, ?, ?, ?)")) {
                        tlPs.setString(1, nextId);
                        tlPs.setString(2, "Pending");
                        tlPs.setString(3, orderDate);
                        tlPs.setString(4, "Order placed manually via administrative terminal.");
                        tlPs.executeUpdate();
                    }

                    conn.commit(); // Success: Commit all modifications
                    resp.setStatus(HttpServletResponse.SC_CREATED);
                    resp.getWriter().write(gson.toJson(newOrder));

                } catch (Exception e) {
                    conn.rollback(); // Error: Rollback changes
                    throw e;
                }
            }

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    // PUT /api/orders - Supports updating order status OR editing order items (Transactions)
    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        String orderId = req.getParameter("id");
        String newStatus = req.getParameter("status");
        String memo = req.getParameter("memo");

        if (orderId == null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\": \"Missing order ID parameter\"}");
            return;
        }

        try (Connection conn = DbConnection.getConnection()) {
            if (newStatus != null) {
                // Flow A: Update status workflow and write timeline check
                conn.setAutoCommit(false);
                try {
                    // Update Order status
                    try (PreparedStatement ps = conn.prepareStatement("UPDATE orders SET status = ? WHERE id = ?")) {
                        ps.setString(1, newStatus);
                        ps.setString(2, orderId);
                        ps.executeUpdate();
                    }

                    // Write timeline history
                    if (memo == null || memo.trim().isEmpty()) {
                        memo = getStatusTrackingMessage(newStatus);
                    }
                    try (PreparedStatement tlPs = conn.prepareStatement("INSERT INTO order_timeline VALUES (?, ?, ?, ?)")) {
                        tlPs.setString(1, orderId);
                        tlPs.setString(2, newStatus);
                        tlPs.setString(3, Instant.now().toString());
                        tlPs.setString(4, memo);
                        tlPs.executeUpdate();
                    }

                    conn.commit();
                    resp.getWriter().write("{\"status\": \"success\"}");
                } catch (Exception e) {
                    conn.rollback();
                    throw e;
                }
                return;
            }

            // Flow B: Editing order details and quantities builder row items
            Order updatedOrder = gson.fromJson(req.getReader(), Order.class);
            conn.setAutoCommit(false);

            try {
                // 1. Restore old items stock levels in products
                List<OrderItem> oldItems = new ArrayList<>();
                try (PreparedStatement oldPs = conn.prepareStatement("SELECT product_id, quantity FROM order_items WHERE order_id = ?")) {
                    oldPs.setString(1, orderId);
                    try (ResultSet oldRs = oldPs.executeQuery()) {
                        while (oldRs.next()) {
                            oldItems.add(new OrderItem(oldRs.getString(1), null, 0, oldRs.getInt(2), null));
                        }
                    }
                }
                for (OrderItem old : oldItems) {
                    try (PreparedStatement restockPs = conn.prepareStatement("UPDATE products SET stock = stock + ? WHERE id = ?")) {
                        restockPs.setInt(1, old.getQuantity());
                        restockPs.setString(2, old.getProductId());
                        restockPs.executeUpdate();
                    }
                }

                // 2. Delete old items logs mapping
                try (PreparedStatement delPs = conn.prepareStatement("DELETE FROM order_items WHERE order_id = ?")) {
                    delPs.setString(1, orderId);
                    delPs.executeUpdate();
                }

                // 3. Insert new items and deduct stock
                double subtotal = 0.0;
                for (OrderItem item : updatedOrder.getItems()) {
                    subtotal += item.getPrice() * item.getQuantity();

                    // Deduct product stock in database
                    try (PreparedStatement deductPs = conn.prepareStatement("UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?")) {
                        deductPs.setInt(1, item.getQuantity());
                        deductPs.setString(2, item.getProductId());
                        deductPs.executeUpdate();
                    }

                    // Insert Item row
                    try (PreparedStatement insItemPs = conn.prepareStatement("INSERT INTO order_items VALUES (?, ?, ?, ?, ?, ?)")) {
                        insItemPs.setString(1, orderId);
                        insItemPs.setString(2, item.getProductId());
                        insItemPs.setString(3, item.getName());
                        insItemPs.setDouble(4, item.getPrice());
                        insItemPs.setInt(5, item.getQuantity());
                        insItemPs.setString(6, item.getSku());
                        insItemPs.executeUpdate();
                    }
                }

                double discount = (subtotal * updatedOrder.getDiscountPercent()) / 100.0;
                double tax = (subtotal - discount) * 0.10;
                double total = subtotal - discount + tax;

                updatedOrder.setSubtotal(Math.round(subtotal * 100.0) / 100.0);
                updatedOrder.setDiscount(Math.round(discount * 100.0) / 100.0);
                updatedOrder.setTax(Math.round(tax * 100.0) / 100.0);
                updatedOrder.setTotal(Math.round(total * 100.0) / 100.0);

                // 4. Update Main Order details
                String updateOrderSql = "UPDATE orders SET customer_name = ?, customer_email = ?, customer_phone = ?, " +
                        "shipping_address = ?, subtotal = ?, discount_percent = ?, discount = ?, tax = ?, total = ? WHERE id = ?";
                try (PreparedStatement updateOrderPs = conn.prepareStatement(updateOrderSql)) {
                    updateOrderPs.setString(1, updatedOrder.getCustomerName());
                    updateOrderPs.setString(2, updatedOrder.getCustomerEmail());
                    updateOrderPs.setString(3, updatedOrder.getCustomerPhone());
                    updateOrderPs.setString(4, updatedOrder.getShippingAddress());
                    updateOrderPs.setDouble(5, updatedOrder.getSubtotal());
                    updateOrderPs.setInt(6, updatedOrder.getDiscountPercent());
                    updateOrderPs.setDouble(7, updatedOrder.getDiscount());
                    updateOrderPs.setDouble(8, updatedOrder.getTax());
                    updateOrderPs.setDouble(9, updatedOrder.getTotal());
                    updateOrderPs.setString(10, orderId);
                    updateOrderPs.executeUpdate();
                }

                // 5. Insert audit timeline entry
                try (PreparedStatement auditPs = conn.prepareStatement("INSERT INTO order_timeline VALUES (?, ?, ?, ?)")) {
                    auditPs.setString(1, orderId);
                    auditPs.setString(2, "Processing"); // Keep or log with current status
                    auditPs.setString(3, Instant.now().toString());
                    auditPs.setString(4, "Order structure edited by administrative panel.");
                    auditPs.executeUpdate();
                }

                conn.commit();
                resp.getWriter().write("{\"status\": \"success\"}");

            } catch (Exception e) {
                conn.rollback();
                throw e;
            }

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    private String getStatusTrackingMessage(String status) {
        switch (status) {
            case "Pending": return "Order placed and waiting for payment clearing.";
            case "Processing": return "Payment captured and items sent to routing warehouse.";
            case "Shipped": return "Consignment packaged and dispatched with cargo shipper.";
            case "Delivered": return "Package received and delivery signed by client.";
            case "Cancelled": return "Order processing revoked. Funds re-routed to source card.";
            default: return "Order timeline updated.";
        }
    }
}
