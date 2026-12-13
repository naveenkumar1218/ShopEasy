package com.shopeasy.shopeasy.repository;

import com.shopeasy.shopeasy.entity.Payment;
import com.shopeasy.shopeasy.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    Optional<Payment> findByRazorpayOrderIdAndUser(
            String razorpayOrderId, User user);
}