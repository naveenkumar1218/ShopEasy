
package com.shopeasy.shopeasy.repository;

import com.shopeasy.shopeasy.entity.ProductReview;
import com.shopeasy.shopeasy.entity.Product;
import com.shopeasy.shopeasy.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository
        extends JpaRepository<ProductReview, Long> {

    List<ProductReview> findByProduct_IdOrderByCreatedAtDesc(
            int productId
    );

    Optional<ProductReview> findByUserAndProduct(
            User user,
            Product product
    );

    Optional<ProductReview> findByIdAndUser(
            Long id,
            User user
    );

    long countByProduct_Id(int productId);

    @Query("""
        SELECT AVG(r.rating)
        FROM ProductReview r
        WHERE r.product.id = :productId
    """)
    Double findAverageRating(
            @Param("productId") int productId
    );
}
