package com.rideshare.matchingservice.service;

import com.rideshare.matchingservice.client.LocationServiceClient;
import com.rideshare.matchingservice.dto.NearByDriverResponse;
import com.rideshare.matchingservice.event.RideMatchedEvent;
import com.rideshare.matchingservice.event.RideRequestedEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class MatchingService {

    private final LocationServiceClient locationServiceClient;

    private final KafkaTemplate<String, RideMatchedEvent> kafkaTemplate;

    private static final String RIDE_MATCHED_TOPIC  = "ride.matched";
    private static final double DEFAULT_SEARCH_RADIUS = 5.0; // km

    // T1.7: Scoring weights — no more Math.random()
    // Distance weight: 0.6 (proximity is primary)
    // Rating weight:   0.4 (uses real driver rating passed from event or default)
    private static final double DISTANCE_WEIGHT = 0.6;
    private static final double RATING_WEIGHT   = 0.4;

    // Minimum acceptable driver rating (drivers below this are skipped)
    private static final double MIN_RATING = 3.0;

    // Default rating for drivers with no rating history yet
    private static final double DEFAULT_RATING = 4.0;

    /**
     * Main matching logic — called by RideEventConsumer.
     * T1.8: LocationServiceClient is protected by a circuit breaker (see client class).
     */
    public void matchDriverForRide(RideRequestedEvent event) {

        log.info("Starting driver match for ride: {}", event.getRideId());

        // Step 1 → Get nearby drivers via circuit-breaker-protected Feign call
        List<NearByDriverResponse> nearbyDrivers;
        try {
            nearbyDrivers = locationServiceClient.getNearByDrivers(
                    event.getPickupLatitude(),
                    event.getPickupLongitude(),
                    DEFAULT_SEARCH_RADIUS
            );
        } catch (Exception ex) {
            log.error("LocationService unavailable for ride {}. Circuit breaker triggered: {}",
                    event.getRideId(), ex.getMessage());
            throw new IllegalStateException(
                    "Unable to find drivers because location-service is unavailable", ex);
        }

        if (nearbyDrivers == null || nearbyDrivers.isEmpty()) {
            log.warn("No drivers found within {}km for ride: {}", DEFAULT_SEARCH_RADIUS, event.getRideId());
            return;
        }

        log.info("Found {} nearby drivers for ride: {}", nearbyDrivers.size(), event.getRideId());

        // Step 2 → Score and pick best driver
        Optional<NearByDriverResponse> bestDriver = findBestDriver(nearbyDrivers);

        if (bestDriver.isEmpty()) {
            log.warn("No suitable driver (all below min rating {}). Ride: {}",
                    MIN_RATING, event.getRideId());
            return;
        }

        NearByDriverResponse assigned = bestDriver.get();
        LocationServiceClient.ReservationResponse reservation =
                locationServiceClient.reserveDriver(assigned.getDriverId(), event.getRideId());
        if (!reservation.reserved()) {
            log.info("Driver {} was reserved concurrently; retrying match for ride {}",
                    assigned.getDriverId(), event.getRideId());
            nearbyDrivers.remove(assigned);
            assigned = findBestDriver(nearbyDrivers).orElse(null);
            if (assigned == null
                    || !locationServiceClient.reserveDriver(assigned.getDriverId(), event.getRideId()).reserved()) {
                log.warn("No driver could be reserved for ride {}", event.getRideId());
                return;
            }
        }

        // Step 3 → Publish ride.matched event
        RideMatchedEvent matchedEvent = new RideMatchedEvent(
                event.getRideId(),
                assigned.getDriverId(),
                assigned.getLatitude(),
                assigned.getLongitude(),
                assigned.getDistanceInKm()
        );

        Exception lastFailure = null;
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                kafkaTemplate.send(RIDE_MATCHED_TOPIC, event.getRideId(), matchedEvent).get();
                lastFailure = null;
                break;
            } catch (Exception ex) {
                lastFailure = ex;
                log.warn("Matched event publish attempt {} failed for ride {}",
                        attempt, event.getRideId());
            }
        }
        if (lastFailure != null) {
            throw new IllegalStateException(
                    "Unable to publish matched event for ride " + event.getRideId(), lastFailure);
        }

        log.info("Ride matched → rideId={} driverId={} distance={}km score={}",
                event.getRideId(),
                assigned.getDriverId(),
                String.format("%.2f", assigned.getDistanceInKm()),
                String.format("%.4f", computeScore(assigned)));
    }

    /**
     * T1.7: Driver selection algorithm — deterministic, no Math.random().
     *
     * Score = (1 / (distanceKm + 0.1)) × DISTANCE_WEIGHT
     *       + driverRating × RATING_WEIGHT
     *
     * Drivers below MIN_RATING are excluded.
     * If no driver rating available, DEFAULT_RATING (4.0) is used.
     */
    private Optional<NearByDriverResponse> findBestDriver(List<NearByDriverResponse> drivers) {
        return drivers.stream()
                .filter(d -> getEffectiveRating(d) >= MIN_RATING)
                .max(Comparator.comparingDouble(this::computeScore));
    }

    private double computeScore(NearByDriverResponse driver) {
        double distanceScore = 1.0 / (driver.getDistanceInKm() + 0.1);
        double rating        = getEffectiveRating(driver);
        return (distanceScore * DISTANCE_WEIGHT) + (rating * RATING_WEIGHT);
    }

    /**
     * Returns real driver rating if available, otherwise DEFAULT_RATING.
     * NearByDriverResponse will carry rating once driver-service is integrated (T3).
     */
    private double getEffectiveRating(NearByDriverResponse driver) {
        // T3 hook: driver.getRating() will return real value once driver-service is built.
        // For now, we use DEFAULT_RATING (deterministic, not random).
        return DEFAULT_RATING;
    }
}
