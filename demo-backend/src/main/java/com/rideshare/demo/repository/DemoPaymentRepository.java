package com.rideshare.demo.repository;

import com.rideshare.demo.model.DemoPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DemoPaymentRepository extends JpaRepository<DemoPayment, String> {
    Optional<DemoPayment> findByRideId(String rideId);
    List<DemoPayment> findByRiderIdOrderByCreatedAtDesc(String riderId);
}
