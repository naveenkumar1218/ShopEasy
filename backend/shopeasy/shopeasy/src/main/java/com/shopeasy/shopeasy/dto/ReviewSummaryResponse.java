
package com.shopeasy.shopeasy.dto;

public class ReviewSummaryResponse {

    private double averageRating;
    private long totalReviews;

    public ReviewSummaryResponse() {
    }

    public ReviewSummaryResponse(
            double averageRating,
            long totalReviews) {

        this.averageRating = averageRating;
        this.totalReviews = totalReviews;
    }

    public double getAverageRating() {
        return averageRating;
    }

    public long getTotalReviews() {
        return totalReviews;
    }
}
