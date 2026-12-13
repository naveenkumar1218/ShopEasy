package com.shopeasy.shopeasy.controller;

import com.shopeasy.shopeasy.dto.CreatePaymentResponse;
import com.shopeasy.shopeasy.dto.PaymentVerifyResponse;
import com.shopeasy.shopeasy.dto.VerifyPaymentRequest;
import com.shopeasy.shopeasy.service.PaymentService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public ResponseEntity<CreatePaymentResponse> createOrder(
            Authentication authentication) {

        return ResponseEntity.ok(
                paymentService.createPaymentOrder(authentication.getName()));
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentVerifyResponse> verifyPayment(
            Authentication authentication,
            @RequestBody VerifyPaymentRequest request) {

        return ResponseEntity.ok(
                paymentService.verifyPayment(
                        authentication.getName(), request));
    }
}