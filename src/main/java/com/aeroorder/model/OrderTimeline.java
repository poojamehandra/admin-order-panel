package com.aeroorder.model;

public class OrderTimeline {
    private String status;
    private String time;
    private String desc;

    public OrderTimeline() {}

    public OrderTimeline(String status, String time, String desc) {
        this.status = status;
        this.time = time;
        this.desc = desc;
    }

    // Getters and Setters
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTime() { return time; }
    public void setTime(String time) { this.time = time; }

    public String getDesc() { return desc; }
    public void setDesc(String desc) { this.desc = desc; }
}
