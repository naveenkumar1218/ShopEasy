
package com.shopeasy.shopeasy.dto;

import java.util.List;

public class CartResponse {

    private List<CartItemResponse> items;
    private double totalAmount;

    public CartResponse(
            List<CartItemResponse> items,
            double totalAmount) {

        this.items = items;
        this.totalAmount = totalAmount;
    }

    public List<CartItemResponse> getItems() {
        return items;
    }

    public double getTotalAmount() {
        return totalAmount;
    }
}
