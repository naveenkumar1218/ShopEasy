
package com.shopeasy.shopeasy.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.shopeasy.shopeasy.dto.CreatePaymentResponse;
import com.shopeasy.shopeasy.dto.OrderResponse;
import com.shopeasy.shopeasy.dto.PaymentVerifyResponse;
import com.shopeasy.shopeasy.dto.VerifyPaymentRequest;

import com.shopeasy.shopeasy.entity.*;
import com.shopeasy.shopeasy.repository.*;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class PaymentService {

    @Value("${razorpay.key.id}")
    private String keyId;

    @Value("${razorpay.key.secret}")
    private String keySecret;

    private final ObjectMapper objectMapper;
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final PaymentRepository paymentRepository;
    private final OrderService orderService;

    public PaymentService(
            ObjectMapper objectMapper,
            UserRepository userRepository,
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            PaymentRepository paymentRepository,
            OrderService orderService) {

        this.objectMapper = objectMapper;
        this.userRepository = userRepository;
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.paymentRepository = paymentRepository;
        this.orderService = orderService;
    }

    // Create Razorpay order
    @Transactional
    public CreatePaymentResponse createPaymentOrder(String email) {

        User user = getUser(email);
        List<CartItem> items = getCartItems(user);

        BigDecimal total = calculateTotal(items);

        long amountInPaise = total
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();

        try {

            String receipt = "shopeasy_" + UUID.randomUUID();

            Map<String, Object> requestBody = Map.of(
                    "amount", amountInPaise,
                    "currency", "INR",
                    "receipt", receipt
            );

            String credentials = keyId + ":" + keySecret;

            String basicAuth = Base64.getEncoder().encodeToString(
                    credentials.getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            objectMapper.writeValueAsString(requestBody)))
                    .build();

            HttpClient client = HttpClient.newHttpClient();

            HttpResponse<String> response = client.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Unable to create Razorpay order.");
            }

            JsonNode responseJson = objectMapper.readTree(response.body());

            String razorpayOrderId = responseJson.get("id").asText();

            Payment payment = new Payment();
            payment.setUser(user);
            payment.setRazorpayOrderId(razorpayOrderId);
            payment.setAmount(total.doubleValue());
            payment.setPaymentStatus("PENDING");

            paymentRepository.save(payment);

            return new CreatePaymentResponse(
                    keyId,
                    razorpayOrderId,
                    amountInPaise,
                    "INR");

        } catch (ResponseStatusException e) {
            throw e;

        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Payment order creation failed. Please try again.");
        }
    }

    // Verify payment and create order with shipping address
    @Transactional
    public PaymentVerifyResponse verifyPayment(
            String email,
            VerifyPaymentRequest request) {

        if (request.getRazorpayOrderId() == null
                || request.getRazorpayPaymentId() == null
                || request.getRazorpaySignature() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment verification details are missing");
        }

        // Validate shipping address
        String shippingAddress = request.getShippingAddress();

        if (shippingAddress == null || shippingAddress.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Shipping address is required");
        }

        User user = getUser(email);

        Payment payment = paymentRepository
                .findByRazorpayOrderIdAndUser(
                        request.getRazorpayOrderId(), user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Payment record not found"));

        if ("PAID".equals(payment.getPaymentStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This payment has already been processed");
        }

        String message = request.getRazorpayOrderId()
                + "|" + request.getRazorpayPaymentId();

        String expectedSignature = generateSignature(message);

        boolean validSignature = MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                request.getRazorpaySignature().getBytes(StandardCharsets.UTF_8));

        if (!validSignature) {

            payment.setPaymentStatus("FAILED");
            paymentRepository.save(payment);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment signature verification failed");
        }

        // Check cart amount
        List<CartItem> items = getCartItems(user);

        BigDecimal currentTotal = calculateTotal(items);

        if (currentTotal.compareTo(
                BigDecimal.valueOf(payment.getAmount())) != 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cart amount changed. Please create a new payment.");
        }

        // Create order with shipping address
        OrderResponse order = orderService.placeOrder(
                email,
                shippingAddress.trim());

        payment.setRazorpayPaymentId(
                request.getRazorpayPaymentId());

        payment.setPaymentStatus("PAID");
        payment.setOrderId(order.getOrderId());

        paymentRepository.save(payment);

        return new PaymentVerifyResponse(
                "Payment successful. Your order has been placed.",
                order);
    }

    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));
    }

    private List<CartItem> getCartItems(User user) {

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cart not found"));

        List<CartItem> items = cartItemRepository.findByCart(cart);

        if (items.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your cart is empty");
        }

        return items;
    }

    private BigDecimal calculateTotal(List<CartItem> items) {

        BigDecimal total = BigDecimal.ZERO;

        for (CartItem item : items) {

            Product product = item.getProduct();

            if (item.getQuantity() > product.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getName());
            }

            BigDecimal price = BigDecimal.valueOf(product.getPrice());

            BigDecimal quantity = BigDecimal.valueOf(item.getQuantity());

            total = total.add(price.multiply(quantity));
        }

        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private String generateSignature(String message) {

        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            SecretKeySpec secretKey = new SecretKeySpec(
                    keySecret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256");

            mac.init(secretKey);

            byte[] hash = mac.doFinal(
                    message.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(hash);

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to verify payment signature");
        }
    }
}
