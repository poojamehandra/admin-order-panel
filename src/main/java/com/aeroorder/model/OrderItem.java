package com.aeroorder.model;

public class OrderItem {
    private String productId;
    private String name;
    private double price;
    private int quantity;
    private String sku;

    public OrderItem() {}

    public OrderItem(String productId, String name, double price, int quantity, String sku) {
        this.productId = productId;
        this.name = name;
        this.price = price;
        this.quantity = quantity;
        this.sku = sku;
    }

    // Getters and Setters
    public String getProductId() { return productId; }
    public void setProductId(String productId) { this.productId = productId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
}
