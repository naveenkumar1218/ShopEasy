package com.shopeasy.shopeasy.dto;

public class CreatePaymentResponse {

    private String keyId;
    private String razorpayOrderId;
    private long amount;
    private String currency;

    public CreatePaymentResponse(
            String keyId, String razorpayOrderId,
            long amount, String currency) {
        this.keyId = keyId;
        this.razorpayOrderId = razorpayOrderId;
        this.amount = amount;
        this.currency = currency;
    }

    public String getKeyId() { return keyId; }
    public String getRazorpayOrderId() { return razorpayOrderId; }
    public long getAmount() { return amount; }
    public String getCurrency() { return currency; }
}