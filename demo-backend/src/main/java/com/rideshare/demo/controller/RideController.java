package com.rideshare.demo.controller;

import com.rideshare.demo.model.DemoRide;
import com.rideshare.demo.repository.DemoRideRepository;
import com.rideshare.demo.service.DemoRideOrchestrator;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/rides")
@RequiredArgsConstructor
public class RideController {

    private final DemoRideOrchestrator orchestrator;
    private final DemoRideRepository rideRepository;

    @PostMapping("/request")
    public ResponseEntity<DemoRide> requestRide(@RequestBody Map<String, Object> req) {
        DemoRide ride = orchestrator.createAndMatchRide(
                String.valueOf(req.getOrDefault("riderId", "demo-rider-1")),
                req.get("riderPhone") != null ? String.valueOf(req.get("riderPhone")) : null,
                ((Number) req.get("pickupLatitude")).doubleValue(),
                ((Number) req.get("pickupLongitude")).doubleValue(),
                String.valueOf(req.getOrDefault("pickupAddress", "Pickup")),
                ((Number) req.get("dropLatitude")).doubleValue(),
                ((Number) req.get("dropLongitude")).doubleValue(),
                String.valueOf(req.getOrDefault("dropAddress", "Drop")),
                req.get("vehicleType") != null ? String.valueOf(req.get("vehicleType")) : "mini"
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ride);
    }

    @GetMapping("/{rideId}")
    public ResponseEntity<DemoRide> getRide(@PathVariable String rideId) {
        return rideRepository.findById(rideId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/rider/{riderId}")
    public ResponseEntity<List<DemoRide>> getRiderRides(@PathVariable String riderId) {
        return ResponseEntity.ok(rideRepository.findByRiderIdOrderByCreatedAtDesc(riderId));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<DemoRide>> getRecentRides() {
        return ResponseEntity.ok(rideRepository.findTop10ByOrderByCreatedAtDesc());
    }

    @PutMapping("/{rideId}/arriving")
    public ResponseEntity<DemoRide> arriving(@PathVariable String rideId) {
        return ResponseEntity.ok(orchestrator.updateStatus(rideId, "DRIVER_ARRIVING"));
    }

    @PutMapping("/{rideId}/start")
    public ResponseEntity<DemoRide> start(@PathVariable String rideId) {
        return ResponseEntity.ok(orchestrator.updateStatus(rideId, "RIDE_STARTED"));
    }

    @PutMapping("/{rideId}/complete")
    public ResponseEntity<DemoRide> complete(@PathVariable String rideId) {
        return ResponseEntity.ok(orchestrator.updateStatus(rideId, "COMPLETED"));
    }

    @PutMapping("/{rideId}/cancel")
    public ResponseEntity<DemoRide> cancel(@PathVariable String rideId) {
        return ResponseEntity.ok(orchestrator.updateStatus(rideId, "CANCELLED"));
    }
}
