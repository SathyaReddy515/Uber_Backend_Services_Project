package com.rideshare.demo.repository;

import com.rideshare.demo.model.DemoRide;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DemoRideRepository extends JpaRepository<DemoRide, String> {
    List<DemoRide> findByRiderIdOrderByCreatedAtDesc(String riderId);
    List<DemoRide> findTop10ByOrderByCreatedAtDesc();
}
