
package com.shopeasy.shopeasy.dto;

import java.time.LocalDateTime;

public class ReviewResponse {

    private Long id;
    private String customerName;
    private int rating;
    private String title;
    private String comment;
    private LocalDateTime createdAt;
    private boolean mine;

    public ReviewResponse() {
    }

    public ReviewResponse(
            Long id,
            String customerName,
            int rating,
            String title,
            String comment,
            LocalDateTime createdAt,
            boolean mine) {

        this.id = id;
        this.customerName = customerName;
        this.rating = rating;
        this.title = title;
        this.comment = comment;
        this.createdAt = createdAt;
        this.mine = mine;
    }

    public Long getId() {
        return id;
    }

    public String getCustomerName() {
        return customerName;
    }

    public int getRating() {
        return rating;
    }

    public String getTitle() {
        return title;
    }

    public String getComment() {
        return comment;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public boolean isMine() {
        return mine;
    }
}
