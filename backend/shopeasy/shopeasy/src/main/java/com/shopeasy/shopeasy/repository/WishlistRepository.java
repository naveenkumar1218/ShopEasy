
package com.shopeasy.shopeasy.repository;

import com.shopeasy.shopeasy.entity.WishlistItem;
import com.shopeasy.shopeasy.entity.User;
import com.shopeasy.shopeasy.entity.Product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository
        extends JpaRepository<WishlistItem, Long> {

    List<WishlistItem> findByUser(User user);

    Optional<WishlistItem> findByUserAndProduct(
            User user,
            Product product
    );
}
