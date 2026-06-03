package com.aeroorder.servlet;

import com.aeroorder.db.DbConnection;
import com.aeroorder.model.Customer;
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
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class CustomerServlet extends HttpServlet {
    private final Gson gson = new Gson();

    // GET /api/customers - List all customers from H2 database
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        List<Customer> list = new ArrayList<>();
        String sql = "SELECT * FROM customers ORDER BY id ASC";

        try (Connection conn = DbConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                list.add(new Customer(
                        rs.getString("id"),
                        rs.getString("name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("address"),
                        rs.getString("joined")
                ));
            }

            resp.getWriter().write(gson.toJson(list));

        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }

    // POST /api/customers - Register a new customer
    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");

        try {
            Customer newCust = gson.fromJson(req.getReader(), Customer.class);

            try (Connection conn = DbConnection.getConnection()) {
                // Generate next customer ID
                int count = 0;
                try (Statement stmt = conn.createStatement();
                     ResultSet rs = stmt.executeQuery("SELECT COUNT(*) FROM customers")) {
                    if (rs.next()) {
                        count = rs.getInt(1);
                    }
                }
                String newId = "cust-" + (count + 1);
                String joinDate = LocalDate.now().toString();

                newCust.setId(newId);
                newCust.setJoined(joinDate);

                // Insert into database
                String sql = "INSERT INTO customers (id, name, email, phone, address, joined) VALUES (?, ?, ?, ?, ?, ?)";
                try (PreparedStatement ps = conn.prepareStatement(sql)) {
                    ps.setString(1, newCust.getId());
                    ps.setString(2, newCust.getName());
                    ps.setString(3, newCust.getEmail());
                    ps.setString(4, newCust.getPhone());
                    ps.setString(5, newCust.getAddress());
                    ps.setString(6, newCust.getJoined());
                    ps.executeUpdate();
                }

                resp.setStatus(HttpServletResponse.SC_CREATED);
                resp.getWriter().write(gson.toJson(newCust));

            }
        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\": \"" + e.getMessage() + "\"}");
            e.printStackTrace();
        }
    }
}
