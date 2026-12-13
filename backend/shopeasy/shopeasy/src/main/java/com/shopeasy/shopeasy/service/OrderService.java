
package com.shopeasy.shopeasy.service;

import com.shopeasy.shopeasy.dto.OrderResponse;
import com.shopeasy.shopeasy.dto.OrderItemResponse;
import com.shopeasy.shopeasy.dto.AdminDashboardResponse;

import com.shopeasy.shopeasy.entity.*;
import com.shopeasy.shopeasy.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderService {

    private static final int LOW_STOCK_LIMIT = 5;

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public OrderService(
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {

        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    // Customer checkout with shipping address
    @Transactional
    public OrderResponse placeOrder(String email, String shippingAddress) {

        if (shippingAddress == null || shippingAddress.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Shipping address is required");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart not found"));

        List<CartItem> cartItems =
                cartItemRepository.findByCart(cart);

        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Your cart is empty");
        }

        // Validate stock
        for (CartItem item : cartItems) {

            Product product = item.getProduct();

            if (item.getQuantity() > product.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getName());
            }
        }

        double totalAmount = 0;

        for (CartItem item : cartItems) {
            totalAmount +=
                    item.getProduct().getPrice() * item.getQuantity();
        }

        // Create order
        Order order = new Order();
        order.setUser(user);
        order.setTotalAmount(totalAmount);
        order.setOrderStatus("PLACED");
        order.setCreatedAt(LocalDateTime.now());
        order.setShippingAddress(shippingAddress.trim());

        order = orderRepository.save(order);

        // Create order items and reduce stock
        for (CartItem cartItem : cartItems) {

            Product product = cartItem.getProduct();

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setPrice(product.getPrice());

            orderItemRepository.save(orderItem);

            product.setQuantity(
                    product.getQuantity() - cartItem.getQuantity());

            productRepository.save(product);
        }

        // Clear cart
        cartItemRepository.deleteAll(cartItems);

        return getOrderDetails(order);
    }

    // Customer order history
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        List<Order> orders =
                orderRepository.findByUserOrderByCreatedAtDesc(user);

        return orders.stream()
                .map(this::getOrderDetails)
                .toList();
    }

    // Convert order entity into response
    private OrderResponse getOrderDetails(Order order) {

        List<OrderItem> orderItems =
                orderItemRepository.findByOrder(order);

        List<OrderItemResponse> items = orderItems.stream()
                .map(item -> {

                    Integer productId = item.getProduct() == null
                            ? null : item.getProduct().getId();

                    double subtotal =
                            item.getPrice() * item.getQuantity();

                    return new OrderItemResponse(
                            productId,
                            item.getProductName(),
                            item.getQuantity(),
                            item.getPrice(),
                            subtotal);
                })
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getTotalAmount(),
                order.getOrderStatus(),
                order.getCreatedAt(),
                items);
    }

    // Admin: View all orders
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {

        List<Order> orders =
                orderRepository.findAllByOrderByCreatedAtDesc();

        return orders.stream()
                .map(this::getOrderDetails)
                .toList();
    }

    // Customer: Get individual order
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(String email, int orderId) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        Order order = orderRepository.findByIdAndUser(orderId, user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        return getOrderDetails(order);
    }

    // Admin: Update order status and restore stock on cancellation
    @Transactional
    public String updateOrderStatus(int orderId, String status) {

        if (status == null || status.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Order status is required");
        }

        String newStatus = status.trim().toUpperCase();

        List<String> allowedStatuses = List.of(
                "PLACED", "SHIPPED", "DELIVERED", "CANCELLED");

        if (!allowedStatuses.contains(newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid order status");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        String currentStatus = order.getOrderStatus();

        if ("CANCELLED".equals(currentStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cancelled order cannot be changed");
        }

        if ("CANCELLED".equals(newStatus)
                && !"PLACED".equals(currentStatus)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only placed orders can be cancelled");
        }

        // Restore product stock exactly once
        if ("CANCELLED".equals(newStatus)) {

            List<OrderItem> orderItems =
                    orderItemRepository.findByOrder(order);

            for (OrderItem item : orderItems) {

                Product product = item.getProduct();

                if (product != null) {
                    product.setQuantity(
                            product.getQuantity() + item.getQuantity());

                    productRepository.save(product);
                }
            }
        }

        order.setOrderStatus(newStatus);
        orderRepository.save(order);

        return "Order status updated successfully";
    }

    // Admin: Dashboard analytics
    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboardSummary() {

        List<Product> products = productRepository.findAll();
        List<Order> orders = orderRepository.findAll();
        List<User> users = userRepository.findAll();

        long totalProducts = products.size();
        long totalOrders = orders.size();

        long totalCustomers = users.stream()
                .filter(user -> user.getRole() == Role.CUSTOMER)
                .count();

        long lowStockProducts = products.stream()
                .filter(product ->
                        product.getQuantity() <= LOW_STOCK_LIMIT)
                .count();

        double totalRevenue = orders.stream()
                .filter(order ->
                        !"CANCELLED".equals(order.getOrderStatus()))
                .mapToDouble(Order::getTotalAmount)
                .sum();

        return new AdminDashboardResponse(
                totalProducts,
                totalOrders,
                totalCustomers,
                totalRevenue,
                lowStockProducts);
    }
}
