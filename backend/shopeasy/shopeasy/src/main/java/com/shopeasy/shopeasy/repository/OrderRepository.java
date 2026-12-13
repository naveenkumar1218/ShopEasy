
package com.shopeasy.shopeasy.repository;

import com.shopeasy.shopeasy.entity.Order;
import com.shopeasy.shopeasy.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OrderRepository
        extends JpaRepository<Order, Integer> {

    List<Order> findByUserOrderByCreatedAtDesc(User user);

    List<Order> findAllByOrderByCreatedAtDesc();

    Optional<Order> findByIdAndUser(Integer id, User user);
}
