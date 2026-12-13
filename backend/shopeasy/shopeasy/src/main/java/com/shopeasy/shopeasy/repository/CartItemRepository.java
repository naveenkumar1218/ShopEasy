
package com.shopeasy.shopeasy.repository;

import com.shopeasy.shopeasy.entity.Cart;
import com.shopeasy.shopeasy.entity.CartItem;
import com.shopeasy.shopeasy.entity.Product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository
        extends JpaRepository<CartItem, Integer> {

    List<CartItem> findByCart(Cart cart);

    Optional<CartItem> findByCartAndProduct(
            Cart cart, Product product);
}
