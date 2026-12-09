package com.rideshare.paymentservice.repository;

import com.rideshare.paymentservice.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, String> {
    Optional<Payment> findByRideId(String rideId);
    Optional<Payment> findByTransactionId(String transactionId);
    List<Payment> findByRiderIdOrderByCreatedAtDesc(String riderId);
    List<Payment> findByDriverIdOrderByCreatedAtDesc(String driverId);
}
