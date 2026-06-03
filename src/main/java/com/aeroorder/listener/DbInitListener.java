package com.aeroorder.listener;

import com.aeroorder.db.DbConnection;

import javax.servlet.ServletContextEvent;
import javax.servlet.ServletContextListener;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Random;

public class DbInitListener implements ServletContextListener {

    @Override
    public void contextInitialized(ServletContextEvent sce) {
        System.out.println("Initializing H2 Database Schema via JDBC...");
        try (Connection conn = DbConnection.getConnection();
             Statement stmt = conn.createStatement()) {

            // Create Tables
            stmt.execute("CREATE TABLE IF NOT EXISTS customers (" +
                    "id VARCHAR(255) PRIMARY KEY, " +
                    "name VARCHAR(255), " +
                    "email VARCHAR(255), " +
                    "phone VARCHAR(255), " +
                    "address VARCHAR(1000), " +
                    "joined VARCHAR(255))");

            stmt.execute("CREATE TABLE IF NOT EXISTS products (" +
                    "id VARCHAR(255) PRIMARY KEY, " +
                    "name VARCHAR(255), " +
                    "sku VARCHAR(255) UNIQUE, " +
                    "price DOUBLE, " +
                    "stock INT, " +
                    "category VARCHAR(255))");

            stmt.execute("CREATE TABLE IF NOT EXISTS orders (" +
                    "id VARCHAR(255) PRIMARY KEY, " +
                    "customer_id VARCHAR(255), " +
                    "customer_name VARCHAR(255), " +
                    "customer_email VARCHAR(255), " +
                    "customer_phone VARCHAR(255), " +
                    "shipping_address VARCHAR(1000), " +
                    "date VARCHAR(255), " +
                    "status VARCHAR(255), " +
                    "subtotal DOUBLE, " +
                    "discount_percent INT, " +
                    "discount DOUBLE, " +
                    "tax DOUBLE, " +
                    "total DOUBLE, " +
                    "payment_method VARCHAR(255))");

            stmt.execute("CREATE TABLE IF NOT EXISTS order_items (" +
                    "order_id VARCHAR(255), " +
                    "product_id VARCHAR(255), " +
                    "name VARCHAR(255), " +
                    "price DOUBLE, " +
                    "quantity INT, " +
                    "sku VARCHAR(255))");

            stmt.execute("CREATE TABLE IF NOT EXISTS order_timeline (" +
                    "order_id VARCHAR(255), " +
                    "status VARCHAR(255), " +
                    "time VARCHAR(255), " +
                    "description VARCHAR(1000))");

            System.out.println("H2 Database tables verified/created successfully.");

            // Seed Products
            ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM products");
            rs.next();
            if (rs.getInt(1) == 0) {
                System.out.println("Seeding default product inventory...");
                String[][] products = {
                        {"prod-1", "Nebula Mechanical Keyboard", "KBD-NEB-01", "129.99", "42", "Electronics"},
                        {"prod-2", "Aero Wireless Mouse", "MSE-AER-02", "79.99", "8", "Electronics"},
                        {"prod-3", "Prism 4K LED Monitor", "MON-PRS-03", "349.99", "15", "Electronics"},
                        {"prod-4", "Apex Ergonomic Comfort Chair", "CHR-APX-04", "299.99", "3", "Office Equipment"},
                        {"prod-5", "Horizon ANC Headphones", "AUD-HOR-05", "199.99", "95", "Electronics"},
                        {"prod-6", "Nova Condenser USB Mic", "AUD-NOV-06", "89.99", "24", "Electronics"},
                        {"prod-7", "Nomad Commuter Backpack", "BAG-NOM-07", "119.99", "68", "Accessories"},
                        {"prod-8", "Cyberpunk Leather Jacket", "CLT-CYB-08", "249.99", "12", "Apparel"},
                        {"prod-9", "Glide RGB Desk Pad", "PAD-GLI-09", "39.99", "140", "Accessories"},
                        {"prod-10", "Carbon Fiber Slim Wallet", "ACC-CFW-10", "54.99", "0", "Accessories"}
                };
                try (PreparedStatement ps = conn.prepareStatement("INSERT INTO products VALUES (?, ?, ?, ?, ?, ?)")) {
                    for (String[] p : products) {
                        ps.setString(1, p[0]);
                        ps.setString(2, p[1]);
                        ps.setString(3, p[2]);
                        ps.setDouble(4, Double.parseDouble(p[3]));
                        ps.setInt(5, Integer.parseInt(p[4]));
                        ps.setString(6, p[5]);
                        ps.executeUpdate();
                    }
                }
            }

            // Seed Customers
            rs = stmt.executeQuery("SELECT COUNT(*) FROM customers");
            rs.next();
            if (rs.getInt(1) == 0) {
                System.out.println("Seeding default customer directory...");
                String[][] customers = {
                        {"cust-1", "Alice Vance", "alice@vance.io", "+1 (555) 234-5678", "128 Nebula Way, Austin, TX 78701", "2025-11-12"},
                        {"cust-2", "Marcus Sterling", "marcus@sterling.com", "+1 (555) 345-6789", "89 Broad St, New York, NY 10004", "2025-08-20"},
                        {"cust-3", "Clara Oswald", "clara@tardis.net", "+44 20 7946 0912", "56 Baker St, London, UK NW1 6XE", "2026-01-05"},
                        {"cust-4", "David Miller", "david.m@outlook.com", "+1 (555) 456-7890", "402 Oak Ave, Seattle, WA 98101", "2026-03-14"},
                        {"cust-5", "Elena Rostova", "elena@rostov.ru", "+7 495 123-45-67", "14 Tverskaya St, Moscow, RU 125009", "2025-05-30"},
                        {"cust-6", "Kenji Sato", "sato.kenji@sato.co.jp", "+81 3 5555 1234", "3-chōme-1-1 Roppongi, Tokyo, JP 106-0032", "2026-02-28"},
                        {"cust-7", "Sophia Martinez", "sophia@martinez.es", "+34 91 555 6789", "Gran Via 45, Madrid, ES 28013", "2025-12-01"},
                        {"cust-8", "Jackson Brooks", "j.brooks@gmail.com", "+1 (555) 901-2345", "711 Pine Ridge Dr, Denver, CO 80202", "2026-04-10"}
                };
                try (PreparedStatement ps = conn.prepareStatement("INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?)")) {
                    for (String[] c : customers) {
                        ps.setString(1, c[0]);
                        ps.setString(2, c[1]);
                        ps.setString(3, c[2]);
                        ps.setString(4, c[3]);
                        ps.setString(5, c[4]);
                        ps.setString(6, c[5]);
                        ps.executeUpdate();
                    }
                }
            }

            // Seed Orders (if empty, generate 15 realistic orders)
            rs = stmt.executeQuery("SELECT COUNT(*) FROM orders");
            rs.next();
            if (rs.getInt(1) == 0) {
                System.out.println("Seeding initial mock order history logs...");
                Random rand = new Random();
                String[] statuses = {"Delivered", "Shipped", "Processing", "Pending", "Cancelled"};
                double[] weights = {0.6, 0.15, 0.1, 0.1, 0.05};
                String[] payMethods = {"Credit Card", "PayPal", "Bank Transfer", "Cash on Delivery"};
                
                String[][] custs = {
                        {"cust-1", "Alice Vance", "alice@vance.io", "+1 (555) 234-5678", "128 Nebula Way, Austin, TX 78701"},
                        {"cust-2", "Marcus Sterling", "marcus@sterling.com", "+1 (555) 345-6789", "89 Broad St, New York, NY 10004"},
                        {"cust-3", "Clara Oswald", "clara@tardis.net", "+44 20 7946 0912", "56 Baker St, London, UK NW1 6XE"},
                        {"cust-4", "David Miller", "david.m@outlook.com", "+1 (555) 456-7890", "402 Oak Ave, Seattle, WA 98101"}
                };

                String[][] prods = {
                        {"prod-1", "Nebula Mechanical Keyboard", "KBD-NEB-01", "129.99"},
                        {"prod-2", "Aero Wireless Mouse", "MSE-AER-02", "79.99"},
                        {"prod-5", "Horizon ANC Headphones", "AUD-HOR-05", "199.99"},
                        {"prod-7", "Nomad Commuter Backpack", "BAG-NOM-07", "119.99"}
                };

                for (int i = 1; i <= 20; i++) {
                    String orderId = "ORD-" + (1000 + i);
                    String[] customer = custs[rand.nextInt(custs.length)];
                    
                    // Status selector
                    String status = "Pending";
                    double r = rand.nextDouble();
                    double cumulative = 0.0;
                    for (int s = 0; s < statuses.length; s++) {
                        cumulative += weights[s];
                        if (r <= cumulative) {
                            status = statuses[s];
                            break;
                        }
                    }

                    // Timestamp spanning last 15 days
                    Instant date = Instant.now().minus(rand.nextInt(15), ChronoUnit.DAYS).minus(rand.nextInt(24), ChronoUnit.HOURS);
                    String payMethod = payMethods[rand.nextInt(payMethods.length)];

                    // Select 1 to 2 random items
                    int itemsCount = rand.nextInt(2) + 1;
                    double subtotal = 0.0;
                    
                    for (int it = 0; it < itemsCount; it++) {
                        String[] prod = prods[rand.nextInt(prods.length)];
                        double price = Double.parseDouble(prod[3]);
                        int qty = rand.nextInt(2) + 1;
                        subtotal += price * qty;

                        // Insert Item
                        try (PreparedStatement itemPs = conn.prepareStatement("INSERT INTO order_items VALUES (?, ?, ?, ?, ?, ?)")) {
                            itemPs.setString(1, orderId);
                            itemPs.setString(2, prod[0]);
                            itemPs.setString(3, prod[1]);
                            itemPs.setDouble(4, price);
                            itemPs.setInt(5, qty);
                            itemPs.setString(6, prod[2]);
                            itemPs.executeUpdate();
                        }
                    }

                    // Calculation
                    int discountPercent = rand.nextDouble() < 0.25 ? 10 : 0;
                    double discount = (subtotal * discountPercent) / 100.0;
                    double tax = (subtotal - discount) * 0.10;
                    double total = subtotal - discount + tax;

                    // Insert Order
                    try (PreparedStatement orderPs = conn.prepareStatement("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")) {
                        orderPs.setString(1, orderId);
                        orderPs.setString(2, customer[0]);
                        orderPs.setString(3, customer[1]);
                        orderPs.setString(4, customer[2]);
                        orderPs.setString(5, customer[3]);
                        orderPs.setString(6, customer[4]);
                        orderPs.setString(7, date.toString());
                        orderPs.setString(8, status);
                        orderPs.setDouble(9, subtotal);
                        orderPs.setInt(10, discountPercent);
                        orderPs.setDouble(11, discount);
                        orderPs.setDouble(12, tax);
                        orderPs.setDouble(13, total);
                        orderPs.setString(14, payMethod);
                        orderPs.executeUpdate();
                    }

                    // Timeline updates
                    try (PreparedStatement tlPs = conn.prepareStatement("INSERT INTO order_timeline VALUES (?, ?, ?, ?)")) {
                        tlPs.setString(1, orderId);
                        tlPs.setString(2, "Pending");
                        tlPs.setString(3, date.toString());
                        tlPs.setString(4, "Order placed and waiting for payment clearing.");
                        tlPs.executeUpdate();

                        if (!status.equals("Pending")) {
                            Instant payTime = date.plus(15, ChronoUnit.MINUTES);
                            tlPs.setString(1, orderId);
                            tlPs.setString(2, "Processing");
                            tlPs.setString(3, payTime.toString());
                            tlPs.setString(4, "Payment approved via " + payMethod + ".");
                            tlPs.executeUpdate();

                            if (status.equals("Shipped") || status.equals("Delivered")) {
                                Instant shipTime = payTime.plus(8, ChronoUnit.HOURS);
                                tlPs.setString(1, orderId);
                                tlPs.setString(2, "Shipped");
                                tlPs.setString(3, shipTime.toString());
                                tlPs.setString(4, "Package pickup by logistics carrier.");
                                tlPs.executeUpdate();

                                if (status.equals("Delivered")) {
                                    Instant delivTime = shipTime.plus(1, ChronoUnit.DAYS);
                                    tlPs.setString(1, orderId);
                                    tlPs.setString(2, "Delivered");
                                    tlPs.setString(3, delivTime.toString());
                                    tlPs.setString(4, "Shipment delivered to customer signature verified.");
                                    tlPs.executeUpdate();
                                }
                            } else if (status.equals("Cancelled")) {
                                Instant cancelTime = payTime.plus(2, ChronoUnit.HOURS);
                                tlPs.setString(1, orderId);
                                tlPs.setString(2, "Cancelled");
                                tlPs.setString(3, cancelTime.toString());
                                tlPs.setString(4, "Transaction cancelled. Payment refunded.");
                                tlPs.executeUpdate();
                            }
                        }
                    }
                }
                System.out.println("Successfully seeded database with mock metrics!");
            }

        } catch (Exception e) {
            System.err.println("Error initializing H2 Database Schema during listener startup!");
            e.printStackTrace();
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent sce) {
        System.out.println("AeroOrder context destroyed. Database closed.");
    }
}
