
package com.shopeasy.shopeasy.service;

import com.shopeasy.shopeasy.dto.ReviewRequest;
import com.shopeasy.shopeasy.dto.ReviewResponse;
import com.shopeasy.shopeasy.dto.ReviewSummaryResponse;

import com.shopeasy.shopeasy.entity.Product;
import com.shopeasy.shopeasy.entity.ProductReview;
import com.shopeasy.shopeasy.entity.User;

import com.shopeasy.shopeasy.repository.ProductRepository;
import com.shopeasy.shopeasy.repository.ReviewRepository;
import com.shopeasy.shopeasy.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {

        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    // Get all reviews for a product
    @Transactional(readOnly = true)
    public List<ReviewResponse> getReviews(
            int productId,
            String email) {

        getProduct(productId);

        return reviewRepository
                .findByProduct_IdOrderByCreatedAtDesc(productId)
                .stream()
                .map(review -> toResponse(review, email))
                .toList();
    }

    // Get average rating and review count
    @Transactional(readOnly = true)
    public ReviewSummaryResponse getSummary(int productId) {

        getProduct(productId);

        Double average =
                reviewRepository.findAverageRating(productId);

        long count =
                reviewRepository.countByProduct_Id(productId);

        return new ReviewSummaryResponse(
                average == null ? 0.0 : Math.round(average * 10.0) / 10.0,
                count
        );
    }

    // Add a review
    @Transactional
    public ReviewResponse addReview(
            String email,
            int productId,
            ReviewRequest request) {

        User user = getUser(email);
        Product product = getProduct(productId);

        validate(request);

        if (reviewRepository.findByUserAndProduct(user, product).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "You have already reviewed this product"
            );
        }

        ProductReview review = new ProductReview();

        review.setUser(user);
        review.setProduct(product);
        review.setRating(request.getRating());
        review.setTitle(request.getTitle().trim());
        review.setComment(request.getComment().trim());

        ProductReview saved = reviewRepository.save(review);

        return toResponse(saved, email);
    }

    // Update own review
    @Transactional
    public ReviewResponse updateReview(
            String email,
            Long reviewId,
            ReviewRequest request) {

        User user = getUser(email);

        validate(request);

        ProductReview review = reviewRepository
                .findByIdAndUser(reviewId, user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Your review was not found"
                ));

        review.setRating(request.getRating());
        review.setTitle(request.getTitle().trim());
        review.setComment(request.getComment().trim());

        return toResponse(
                reviewRepository.save(review),
                email
        );
    }

    // Delete own review
    @Transactional
    public void deleteReview(
            String email,
            Long reviewId) {

        User user = getUser(email);

        ProductReview review = reviewRepository
                .findByIdAndUser(reviewId, user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Your review was not found"
                ));

        reviewRepository.delete(review);
    }

    private void validate(ReviewRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review details are required"
            );
        }

        if (request.getRating() < 1 || request.getRating() > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Rating must be between 1 and 5"
            );
        }

        if (request.getTitle() == null ||
                request.getTitle().isBlank() ||
                request.getTitle().trim().length() > 150) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review title is required and must be at most 150 characters"
            );
        }

        if (request.getComment() == null ||
                request.getComment().isBlank() ||
                request.getComment().trim().length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review comment is required and must be at most 2000 characters"
            );
        }
    }

    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private Product getProduct(int productId) {

        return productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found"
                ));
    }

    private ReviewResponse toResponse(
            ProductReview review,
            String email) {

        boolean mine = email != null &&
                review.getUser().getEmail().equals(email);

        return new ReviewResponse(
                review.getId(),
                review.getUser().getName(),
                review.getRating(),
                review.getTitle(),
                review.getComment(),
                review.getCreatedAt(),
                mine
        );
    }
}
