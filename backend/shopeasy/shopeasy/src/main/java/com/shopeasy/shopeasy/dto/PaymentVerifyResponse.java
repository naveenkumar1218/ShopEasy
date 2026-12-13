package com.shopeasy.shopeasy.dto;

public class PaymentVerifyResponse {

    private String message;
    private OrderResponse order;

    public PaymentVerifyResponse(String message, OrderResponse order) {
        this.message = message;
        this.order = order;
    }

    public String getMessage() { return message; }
    public OrderResponse getOrder() { return order; }
}