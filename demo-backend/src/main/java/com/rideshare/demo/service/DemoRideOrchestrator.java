package com.rideshare.demo.service;

import com.rideshare.demo.model.DemoRide;
import com.rideshare.demo.repository.DemoRideRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class DemoRideOrchestrator {

    private final DemoRideRepository rideRepository;
    private final InMemoryGeoService geoService;
    private final SseHubService sseHub;

    public DemoRide createAndMatchRide(
            String riderId,
            String riderPhone,
            double pickupLat,
            double pickupLng,
            String pickupAddress,
            double dropLat,
            double dropLng,
            String dropAddress,
            String vehicleType) {

        double distKm = Math.max(1.0, InMemoryGeoService.haversineKm(pickupLat, pickupLng, dropLat, dropLng));
        double base = switch (vehicleType == null ? "mini" : vehicleType) {
            case "bike" -> 25;
            case "auto" -> 35;
            case "sedan" -> 75;
            default -> 50;
        };
        double perKm = switch (vehicleType == null ? "mini" : vehicleType) {
            case "bike" -> 8;
            case "auto" -> 11;
            case "sedan" -> 18;
            default -> 14;
        };
        double estimatedFare = Math.round(base + distKm * perKm);

        DemoRide ride = DemoRide.builder()
                .riderId(riderId)
                .riderPhone(riderPhone)
                .pickupLatitude(pickupLat)
                .pickupLongitude(pickupLng)
                .pickupAddress(pickupAddress)
                .dropLatitude(dropLat)
                .dropLongitude(dropLng)
                .dropAddress(dropAddress)
                .vehicleType(vehicleType == null ? "mini" : vehicleType)
                .estimatedFare(estimatedFare)
                .actualFare(0)
                .status("MATCHING")
                .build();

        DemoRide saved = rideRepository.save(ride);
        sseHub.publish(riderId, "RIDE_REQUESTED", saved.getId(), "MATCHING", "Searching nearby captains");
        matchAsync(saved.getId());
        return saved;
    }

    @Async
    public void matchAsync(String rideId) {
        try {
            Thread.sleep(1500);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
            return;
        }

        rideRepository.findById(rideId).ifPresent(ride -> {
            if (!"MATCHING".equals(ride.getStatus())) return;

            List<InMemoryGeoService.DriverSpot> nearby = geoService.findNearby(
                    ride.getPickupLatitude(), ride.getPickupLongitude(), 25.0);
            String driverId = nearby.isEmpty() ? "driver-001" : nearby.get(0).driverId();

            ride.setDriverId(driverId);
            ride.setStatus("ACCEPTED");
            rideRepository.save(ride);
            log.info("Demo matched ride {} -> driver {}", ride.getId(), driverId);
            sseHub.publish(ride.getRiderId(), "RIDE_ACCEPTED", ride.getId(), "ACCEPTED", "Captain assigned");
        });
    }

    public DemoRide updateStatus(String rideId, String newStatus) {
        DemoRide ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new IllegalArgumentException("Ride not found: " + rideId));
        ride.setStatus(newStatus);
        if ("RIDE_STARTED".equals(newStatus) && ride.getStartedAt() == null) {
            ride.setStartedAt(Instant.now());
        }
        if ("COMPLETED".equals(newStatus)) {
            ride.setCompletedAt(Instant.now());
            ride.setActualFare(ride.getEstimatedFare());
            if (ride.getDriverId() != null) {
                geoService.releaseDriver(ride.getDriverId(), ride.getId());
            }
        }
        if ("CANCELLED".equals(newStatus) && ride.getDriverId() != null) {
            geoService.releaseDriver(ride.getDriverId(), ride.getId());
        }
        DemoRide saved = rideRepository.save(ride);
        sseHub.publish(saved.getRiderId(), newStatus, saved.getId(), newStatus, "Ride status updated to " + newStatus);
        return saved;
    }
}
