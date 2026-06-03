package com.aeroorder.servlet;

import com.aeroorder.db.DbConnection;
import com.aeroorder.model.Product;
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
import java.util.ArrayList;
import java.util.List;

public class ProductServlet extends HttpServlet {
    private final Gson gson = new Gson();

    // GET /api/products - List all products
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        List<Product> list = new ArrayList<>();
        String sql = "SELECT * FROM products ORDER BY id ASC";

        try (Connection conn = DbConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                list.add(new Product(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getString("sku"),
                        rs.getDouble("price"),
                        rs.getInt("stock"),
                        rs.getString("category")
                ));
            }

            resp.getWriter().write(gson.toJson(list));

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    // POST /api/products - Supports either quick restock or adding new product
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        String adjustId = req.getParameter("id");
        String stockAdjustStr = req.getParameter("stockAdjust");

        try (Connection conn = DbConnection.getConnection()) {
            if (adjustId != null && stockAdjustStr != null) {
                // Quick stock level adjustments
                int delta = Integer.parseInt(stockAdjustStr);
                String sql = "UPDATE products SET stock = GREATEST(0, stock + ?) WHERE id = ?";
                try (PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setInt(1, delta);
                    ps.setString(2, adjustId);
                    ps.executeUpdate();
                }
                resp.getWriter().write("{\"status\": \"success\"}");
                return;
            }

            // Normal Flow: Adding a new product
            Product newProd = gson.fromJson(req.getReader(), Product.class);

            // Verify unique SKU check
            String skuCheckSql = "SELECT COUNT(*) FROM products WHERE LOWER(sku) = LOWER(?)";
            try (PreparedStatement checkPs = conn.prepareStatement(skuCheckSql)) {
                checkPs.setString(1, newProd.getSku());
                try (ResultSet checkRs = checkPs.executeQuery()) {
                    if (checkRs.next() && checkRs.getInt(1) > 0) {
                        resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                        resp.getWriter().write("{\"error\": \"A product with this SKU already exists.\"}");
                        return;
                    }
                }
            }

            // Generate next product ID
            int count = 0;
            try (Statement stmt = conn.createStatement();
                 ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM products")) {
                if (rs.next()) {
                    count = rs.getInt(1);
                }
            }
            String newId = "prod-" + (count + 1);
            newProd.setId(newId);

            // Insert into database
            String insertSql = "INSERT INTO products (id, name, sku, price, stock, category) VALUES (?, ?, ?, ?, ?, ?)";
            try (PreparedStatement ps = conn.prepareStatement(insertSql)) {
                ps.setString(1, newProd.getId());
                ps.setString(2, newProd.getName());
                ps.setString(3, newProd.getSku());
                ps.setDouble(4, newProd.getPrice());
                ps.setInt(5, newProd.getStock());
                ps.setString(6, newProd.getCategory());
                ps.executeUpdate();
            }

            resp.setStatus(HttpServletResponse.SC_CREATED);
            resp.getWriter().write(gson.toJson(newProd));

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    // PUT /api/products?id={id} - Edit product catalog details
    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        String editId = req.getParameter("id");
        if (editId == null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\": \"Missing product ID parameter\"}");
            return;
        }

        try {
            Product updatedProd = gson.fromJson(req.getReader(), Product.class);

            String sql = "UPDATE products SET name = ?, price = ?, stock = ?, category = ? WHERE id = ?";
            try (Connection conn = DbConnection.getConnection();
                 PreparedStatement ps = conn.prepareStatement(sql)) {
                
                ps.setString(1, updatedProd.getName());
                ps.setDouble(2, updatedProd.getPrice());
                ps.setInt(3, updatedProd.getStock());
                ps.setString(4, updatedProd.getCategory());
                ps.setString(5, editId);
                
                int updated = ps.executeUpdate();
                if (updated == 0) {
                    resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    resp.getWriter().write("{\"error\": \"Product not found\"}");
                } else {
                    resp.getWriter().write("{\"status\": \"success\"}");
                }
            }
        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }
}
