
package com.shopeasy.shopeasy.controller;

import com.shopeasy.shopeasy.dto.ReviewRequest;
import com.shopeasy.shopeasy.dto.ReviewResponse;
import com.shopeasy.shopeasy.dto.ReviewSummaryResponse;
import com.shopeasy.shopeasy.service.ReviewService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin(origins = {
        "http://localhost:5500",
        "http://127.0.0.1:5500"
})
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    // Get product reviews
    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ReviewResponse>> getReviews(
            @PathVariable int productId,
            Authentication authentication) {

        String email = authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal())
                ? authentication.getName()
                : null;

        return ResponseEntity.ok(
                reviewService.getReviews(productId, email)
        );
    }

    // Get product rating summary
    @GetMapping("/product/{productId}/summary")
    public ResponseEntity<ReviewSummaryResponse> getSummary(
            @PathVariable int productId) {

        return ResponseEntity.ok(
                reviewService.getSummary(productId)
        );
    }

    // Add review
    @PostMapping
    public ResponseEntity<ReviewResponse> addReview(
            Authentication authentication,
            @RequestParam int productId,
            @RequestBody ReviewRequest request) {

        ReviewResponse response = reviewService.addReview(
                authentication.getName(),
                productId,
                request
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // Update own review
    @PutMapping("/{reviewId}")
    public ResponseEntity<ReviewResponse> updateReview(
            Authentication authentication,
            @PathVariable Long reviewId,
            @RequestBody ReviewRequest request) {

        return ResponseEntity.ok(
                reviewService.updateReview(
                        authentication.getName(),
                        reviewId,
                        request
                )
        );
    }

    // Delete own review
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<Void> deleteReview(
            Authentication authentication,
            @PathVariable Long reviewId) {

        reviewService.deleteReview(
                authentication.getName(),
                reviewId
        );

        return ResponseEntity.noContent().build();
    }
}
