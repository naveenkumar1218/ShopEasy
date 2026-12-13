
package com.shopeasy.shopeasy.controller;

import com.shopeasy.shopeasy.dto.CartResponse;
import com.shopeasy.shopeasy.service.CartService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    // 1. Add product to cart
    @PostMapping("/add")
    public ResponseEntity<String> addToCart(
            Authentication authentication,
            @RequestParam int productId,
            @RequestParam int quantity) {

        String email = authentication.getName();

        String response = cartService.addToCart(
                email, productId, quantity);

        return ResponseEntity.ok(response);
    }

    // 2. View cart
    @GetMapping
    public ResponseEntity<CartResponse> viewCart(
            Authentication authentication) {

        String email = authentication.getName();

        CartResponse response = cartService.getCart(email);

        return ResponseEntity.ok(response);
    }

    // 3. Update cart quantity
    @PutMapping("/update")
    public ResponseEntity<String> updateCartItem(
            Authentication authentication,
            @RequestParam int productId,
            @RequestParam int quantity) {

        String email = authentication.getName();

        String response = cartService.updateCartItem(
                email, productId, quantity);

        return ResponseEntity.ok(response);
    }

    // 4. Remove product from cart
    @DeleteMapping("/remove")
    public ResponseEntity<String> removeCartItem(
            Authentication authentication,
            @RequestParam int productId) {

        String email = authentication.getName();

        String response = cartService.removeCartItem(
                email, productId);

        return ResponseEntity.ok(response);
    }
}
