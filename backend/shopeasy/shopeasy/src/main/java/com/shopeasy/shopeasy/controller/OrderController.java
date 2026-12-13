
package com.shopeasy.shopeasy.controller;

import com.shopeasy.shopeasy.dto.OrderResponse;
import com.shopeasy.shopeasy.dto.AdminDashboardResponse;
import com.shopeasy.shopeasy.service.OrderService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // Customer: Get logged-in customer's orders
    @GetMapping("/my-orders")
    public ResponseEntity<List<OrderResponse>> getMyOrders(
            Authentication authentication) {

        return ResponseEntity.ok(
                orderService.getMyOrders(authentication.getName()));
    }

    // Customer: Get individual order
    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getOrderDetails(
            @PathVariable Integer orderId,
            Authentication authentication) {

        return ResponseEntity.ok(
                orderService.getOrderById(
                        authentication.getName(), orderId));
    }

    // Admin: Dashboard summary
    @GetMapping("/admin/summary")
    public ResponseEntity<AdminDashboardResponse> getAdminSummary() {

        return ResponseEntity.ok(
                orderService.getDashboardSummary());
    }

    // Admin: Get all orders
    @GetMapping("/admin/all")
    public ResponseEntity<List<OrderResponse>> getAllOrders() {

        return ResponseEntity.ok(
                orderService.getAllOrders());
    }

    // Admin: Update order status
    @PutMapping("/admin/{orderId}/status")
    public ResponseEntity<String> updateOrderStatus(
            @PathVariable Integer orderId,
            @RequestParam String status) {

        return ResponseEntity.ok(
                orderService.updateOrderStatus(orderId, status));
    }
}
