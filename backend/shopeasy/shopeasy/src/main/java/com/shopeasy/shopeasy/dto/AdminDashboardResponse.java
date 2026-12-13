
package com.shopeasy.shopeasy.dto;

public class AdminDashboardResponse {

    private long totalProducts;
    private long totalOrders;
    private long totalCustomers;
    private double totalRevenue;
    private long lowStockProducts;

    public AdminDashboardResponse(
            long totalProducts,
            long totalOrders,
            long totalCustomers,
            double totalRevenue,
            long lowStockProducts) {

        this.totalProducts = totalProducts;
        this.totalOrders = totalOrders;
        this.totalCustomers = totalCustomers;
        this.totalRevenue = totalRevenue;
        this.lowStockProducts = lowStockProducts;
    }

    public long getTotalProducts() {
        return totalProducts;
    }

    public long getTotalOrders() {
        return totalOrders;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public double getTotalRevenue() {
        return totalRevenue;
    }

    public long getLowStockProducts() {
        return lowStockProducts;
    }
}
