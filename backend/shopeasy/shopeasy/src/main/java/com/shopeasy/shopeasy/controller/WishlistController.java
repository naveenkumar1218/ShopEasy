
package com.shopeasy.shopeasy.controller;

import com.shopeasy.shopeasy.entity.Product;
import com.shopeasy.shopeasy.service.WishlistService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    // View wishlist
    @GetMapping
    public ResponseEntity<List<Product>> getWishlist(
            Authentication authentication) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                wishlistService.getWishlist(email)
        );
    }

    // Add product
    @PostMapping("/add")
    public ResponseEntity<String> addToWishlist(
            Authentication authentication,
            @RequestParam int productId) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                wishlistService.addToWishlist(email, productId)
        );
    }

    // Remove product
    @DeleteMapping("/remove")
    public ResponseEntity<String> removeFromWishlist(
            Authentication authentication,
            @RequestParam int productId) {

        String email = authentication.getName();

        return ResponseEntity.ok(
                wishlistService.removeFromWishlist(email, productId)
        );
    }
}
