
package com.shopeasy.shopeasy.service;

import com.shopeasy.shopeasy.entity.Product;
import com.shopeasy.shopeasy.entity.User;
import com.shopeasy.shopeasy.entity.WishlistItem;

import com.shopeasy.shopeasy.repository.ProductRepository;
import com.shopeasy.shopeasy.repository.UserRepository;
import com.shopeasy.shopeasy.repository.WishlistRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public WishlistService(
            WishlistRepository wishlistRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {

        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    // Get customer wishlist
    @Transactional(readOnly = true)
    public List<Product> getWishlist(String email) {

        User user = getUser(email);

        return wishlistRepository.findByUser(user)
                .stream()
                .map(WishlistItem::getProduct)
                .toList();
    }

    // Add product to wishlist
    @Transactional
    public String addToWishlist(String email, int productId) {

        User user = getUser(email);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found"
                ));

        boolean alreadyExists = wishlistRepository
                .findByUserAndProduct(user, product)
                .isPresent();

        if (alreadyExists) {
            return "Product is already in wishlist";
        }

        WishlistItem item = new WishlistItem();
        item.setUser(user);
        item.setProduct(product);

        wishlistRepository.save(item);

        return "Product added to wishlist successfully";
    }

    // Remove product from wishlist
    @Transactional
    public String removeFromWishlist(
            String email,
            int productId) {

        User user = getUser(email);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found"
                ));

        WishlistItem item = wishlistRepository
                .findByUserAndProduct(user, product)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found in wishlist"
                ));

        wishlistRepository.delete(item);

        return "Product removed from wishlist successfully";
    }

    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }
}
