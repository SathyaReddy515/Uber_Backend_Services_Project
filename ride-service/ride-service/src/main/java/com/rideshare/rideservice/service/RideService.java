package com.rideshare.rideservice.service;

import com.rideshare.rideservice.dto.RideRequest;
import com.rideshare.rideservice.dto.RideResponse;
import com.rideshare.rideservice.event.RideRequestedEvent;
import com.rideshare.rideservice.model.Ride;
import com.rideshare.rideservice.model.RideStatus;
import com.rideshare.rideservice.repository.RideRepository;
import com.rideshare.rideservice.repository.RideOutboxRepository;
import com.rideshare.rideservice.model.RideOutboxEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideService {

    private final RideRepository rideRepository;

    private final RideOutboxRepository rideOutboxRepository;
    private final ObjectMapper objectMapper;
    private final RideNotificationService notificationService;

    private static final String RIDE_REQUESTED_TOPIC = "ride.requested";

    // ── Fare constants ───────────────────────────────────────────────────────
    private static final double BASE_FARE_RUPEES    = 50.0;
    private static final double PER_KM_RUPEES       = 12.0;
    private static final double PER_MINUTE_RUPEES   = 1.5;   // T1.5: time-based component
    private static final double EARTH_RADIUS_KM     = 6371.0;

    /**
     * Rider requests a new ride
     */
    @Transactional
    public RideResponse requestRide(RideRequest rideRequest) {

        log.info("New ride request received from rider: {}", rideRequest.getRiderId());

        // Step 1 → Create ride entity
        Ride ride = new Ride();
        ride.setRiderId(rideRequest.getRiderId());
        ride.setRiderPhone(rideRequest.getRiderPhone());
        ride.setPickupLatitude(rideRequest.getPickupLatitude());
        ride.setPickupLongitude(rideRequest.getPickupLongitude());
        ride.setPickupAddress(rideRequest.getPickupAddress());
        ride.setDropLatitude(rideRequest.getDropLatitude());
        ride.setDropLongitude(rideRequest.getDropLongitude());
        ride.setDropAddress(rideRequest.getDropAddress());
        ride.setStatus(RideStatus.REQUESTED);
        ride.setEstimatedFare(calculateEstimatedFare(rideRequest));

        Ride savedRide = rideRepository.save(ride);
        notificationService.notifyRide(savedRide, "RIDE_REQUESTED");
        log.info("Ride saved with ID: {}", savedRide.getId());

        // Step 2 → Publish Kafka event
        RideRequestedEvent event = new RideRequestedEvent();
        event.setRideId(savedRide.getId());
        event.setRiderId(savedRide.getRiderId());
        event.setPickupLatitude(savedRide.getPickupLatitude());
        event.setPickupLongitude(savedRide.getPickupLongitude());
        event.setPickupAddress(savedRide.getPickupAddress());
        event.setDropLatitude(savedRide.getDropLatitude());
        event.setDropLongitude(savedRide.getDropLongitude());
        event.setDropAddress(savedRide.getDropAddress());

        try {
            rideOutboxRepository.save(RideOutboxEvent.builder()
                    .aggregateId(savedRide.getId())
                    .eventType(RIDE_REQUESTED_TOPIC)
                    .payload(objectMapper.writeValueAsString(event))
                    .build());
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Unable to serialize ride requested event", ex);
        }
        log.info("RideRequestedEvent queued for Kafka publishing for ride: {}", savedRide.getId());

        // Step 3 → Update status to MATCHING
        savedRide.setStatus(RideStatus.MATCHING);
        rideRepository.save(savedRide);

        return mapToRideResponse(savedRide);
    }

    /**
     * Called by RideEventConsumer after matching-service assigns a driver.
     * T1.6 idempotency: skip if ride is already ACCEPTED or beyond.
     */
    @Transactional
    public void updateRideWithDriver(String rideId, String driverId) {

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));

        // T1.6: Idempotency guard — ignore duplicate ride.matched events
        if (ride.getStatus() != RideStatus.MATCHING) {
            log.warn("Ignoring duplicate ride.matched event. Ride {} is already in status: {}",
                    rideId, ride.getStatus());
            return;
        }

        ride.setDriverId(driverId);
        ride.setStatus(RideStatus.ACCEPTED);
        rideRepository.save(ride);
        notificationService.notifyRide(ride, "RIDE_ACCEPTED");

        log.info("Driver {} assigned to ride {}", driverId, rideId);
    }

    /**
     * Get ride by ID
     */
    public RideResponse getRideById(String rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));
        return mapToRideResponse(ride);
    }

    /**
     * Get all rides for a rider
     */
    public List<RideResponse> getRidesByRider(String riderId) {
        return rideRepository.findByRiderIdOrderByCreatedAtDesc(riderId)
                .stream()
                .map(this::mapToRideResponse)
                .collect(Collectors.toList());
    }

    /**
     * Driver marks arrival — sets DRIVER_ARRIVING status (T1: was never set before)
     */
    @Transactional
    public RideResponse markDriverArriving(String rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));

        if (ride.getStatus() != RideStatus.ACCEPTED) {
            throw new RuntimeException(
                    "Cannot mark driver arriving. Current status: " + ride.getStatus());
        }

        ride.setStatus(RideStatus.DRIVER_ARRIVING);
        Ride updated = rideRepository.save(ride);
        notificationService.notifyRide(updated, "DRIVER_ARRIVING");
        log.info("Driver arriving for ride: {}", rideId);
        return mapToRideResponse(updated);
    }

    /**
     * Driver starts ride
     */
    @Transactional
    public RideResponse startRide(String rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));

        // Accept start from ACCEPTED or DRIVER_ARRIVING
        if (ride.getStatus() != RideStatus.ACCEPTED
                && ride.getStatus() != RideStatus.DRIVER_ARRIVING) {
            throw new RuntimeException(
                    "Ride cannot be started. Current status: " + ride.getStatus());
        }

        ride.setStatus(RideStatus.RIDE_STARTED);
        ride.setStartedAt(LocalDateTime.now());
        Ride updated = rideRepository.save(ride);
        notificationService.notifyRide(updated, "RIDE_STARTED");
        log.info("Ride started: {}", rideId);
        return mapToRideResponse(updated);
    }

    /**
     * Driver completes ride.
     * T1.5: actualFare now computed from real distance + estimated time,
     * no longer hardcoded to estimatedFare.
     */
    @Transactional
    public RideResponse completeRide(String rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));

        if (ride.getStatus() != RideStatus.RIDE_STARTED) {
            throw new RuntimeException(
                    "Ride cannot be completed. Current status: " + ride.getStatus());
        }

        LocalDateTime completedAt = LocalDateTime.now();
        ride.setStatus(RideStatus.COMPLETED);
        ride.setCompletedAt(completedAt);

        // T1.5: Compute actual fare using real distance + ride duration
        double actualFare = calculateActualFare(ride, completedAt);
        ride.setActualFare(actualFare);

        Ride updated = rideRepository.save(ride);
        notificationService.notifyRide(updated, "RIDE_COMPLETED");
        log.info("Ride completed: {} | actualFare=₹{}", rideId, actualFare);
        return mapToRideResponse(updated);
    }

    /**
     * Cancel ride
     */
    @Transactional
    public RideResponse cancelRide(String rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found: " + rideId));

        if (ride.getStatus() == RideStatus.COMPLETED
                || ride.getStatus() == RideStatus.CANCELLED
                || ride.getStatus() == RideStatus.RIDE_STARTED) {
            throw new RuntimeException("Ride cannot be cancelled from status: " + ride.getStatus());
        }

        ride.setStatus(RideStatus.CANCELLED);
        Ride updated = rideRepository.save(ride);
        notificationService.notifyRide(updated, "RIDE_CANCELLED");
        log.info("Ride cancelled: {}", rideId);
        return mapToRideResponse(updated);
    }

    // ── Private helpers ──────────────────────────────────────────────────────

    /**
     * Estimated fare at booking time — based on straight-line distance.
     * Formula: ₹50 base + ₹12/km (Haversine)
     */
    private double calculateEstimatedFare(RideRequest request) {
        double distanceKm = haversineDistance(
                request.getPickupLatitude(), request.getPickupLongitude(),
                request.getDropLatitude(),   request.getDropLongitude()
        );
        double fare = BASE_FARE_RUPEES + (distanceKm * PER_KM_RUPEES);
        return round2(fare);
    }

    /**
     * T1.5: Actual fare at trip end — distance + time-based.
     * Uses real pickup→drop distance + trip duration minutes.
     * Ensures actualFare >= estimatedFare * 0.9 (floor guard).
     */
    private double calculateActualFare(Ride ride, LocalDateTime completedAt) {
        double distanceKm = haversineDistance(
                ride.getPickupLatitude(), ride.getPickupLongitude(),
                ride.getDropLatitude(),   ride.getDropLongitude()
        );

        long durationMinutes = 0;
        if (ride.getStartedAt() != null) {
            durationMinutes = java.time.Duration
                    .between(ride.getStartedAt(), completedAt)
                    .toMinutes();
        }

        double fare = BASE_FARE_RUPEES
                + (distanceKm * PER_KM_RUPEES)
                + (durationMinutes * PER_MINUTE_RUPEES);

        // Floor: never charge less than 90% of estimated (accounts for GPS rounding)
        double floor = ride.getEstimatedFare() * 0.9;
        return round2(Math.max(fare, floor));
    }

    /**
     * Haversine great-circle distance between two lat/lon points
     */
    private double haversineDistance(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.pow(Math.sin(dLon / 2), 2);
        return EARTH_RADIUS_KM * 2 * Math.asin(Math.sqrt(a));
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    /**
     * Map Ride entity → RideResponse DTO
     */
    private RideResponse mapToRideResponse(Ride ride) {
        return new RideResponse(
                ride.getId(),
                ride.getRiderId(),
                ride.getRiderPhone(),
                ride.getDriverId(),
                ride.getPickupLatitude(),
                ride.getPickupLongitude(),
                ride.getPickupAddress(),
                ride.getDropLatitude(),
                ride.getDropLongitude(),
                ride.getDropAddress(),
                ride.getStatus(),
                ride.getEstimatedFare(),
                ride.getActualFare(),
                ride.getCreatedAt(),
                ride.getUpdatedAt(),
                ride.getStartedAt(),
                ride.getCompletedAt()
        );
    }
}
