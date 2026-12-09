package com.rideshare.rideservice.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.rideshare.rideservice.model.RideOutboxEvent;

public interface RideOutboxRepository extends JpaRepository<RideOutboxEvent, String> {
    List<RideOutboxEvent> findTop100ByPublishedFalseOrderByCreatedAtAsc();
}
