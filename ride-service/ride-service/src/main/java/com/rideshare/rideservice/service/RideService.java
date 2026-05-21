package com.rideshare.rideservice.service;

import com.rideshare.rideservice.dto.RideRequest;
import com.rideshare.rideservice.dto.RideResponse;
import com.rideshare.rideservice.event.RideRequestedEvent;
import com.rideshare.rideservice.model.Ride;
import com.rideshare.rideservice.model.RideStatus;
import com.rideshare.rideservice.repository.RideRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideService {

    private final RideRepository rideRepository;

    private final KafkaTemplate<String, RideRequestedEvent>
            kafkaTemplate;

    private static final String RIDE_REQUESTED_TOPIC =
            "ride.requested";

    /**
     * Rider requests a new ride
     */
    public RideResponse requestRide(
            RideRequest rideRequest
    ) {

        log.info(
                "New ride request received from rider: {}",
                rideRequest.getRiderId()
        );

        // Step 1 -> Create ride entity
        Ride ride = new Ride();

        ride.setRiderId(
                rideRequest.getRiderId()
        );

        ride.setPickupLatitude(
                rideRequest.getPickupLatitude()
        );

        ride.setPickupLongitude(
                rideRequest.getPickupLongitude()
        );

        ride.setPickupAddress(
                rideRequest.getPickupAddress()
        );

        ride.setDropLatitude(
                rideRequest.getDropLatitude()
        );

        ride.setDropLongitude(
                rideRequest.getDropLongitude()
        );

        ride.setDropAddress(
                rideRequest.getDropAddress()
        );

        // Initial ride status
        ride.setStatus(RideStatus.REQUESTED);

        // Estimated fare
        ride.setEstimatedFare(
                calculateEstimatedFare(
                        rideRequest
                )
        );

        // Save ride in DB
        Ride savedRide =
                rideRepository.save(ride);

        log.info(
                "Ride saved successfully with ID: {}",
                savedRide.getId()
        );

        // Step 2 -> Publish Kafka event
        RideRequestedEvent event =
                new RideRequestedEvent();

        event.setRideId(
                savedRide.getId()
        );

        event.setRiderId(
                savedRide.getRiderId()
        );

        event.setPickupLatitude(
                savedRide.getPickupLatitude()
        );

        event.setPickupLongitude(
                savedRide.getPickupLongitude()
        );

        event.setPickupAddress(
                savedRide.getPickupAddress()
        );

        event.setDropLatitude(
                savedRide.getDropLatitude()
        );

        event.setDropLongitude(
                savedRide.getDropLongitude()
        );

        event.setDropAddress(
                savedRide.getDropAddress()
        );
        kafkaTemplate.send(
                RIDE_REQUESTED_TOPIC,
                savedRide.getId(),
                event
        );

        log.info(
                "Ride requested event published to Kafka for ride: {}",
                savedRide.getId()
        );

        // Step 3 -> Update status to MATCHING
        savedRide.setStatus(
                RideStatus.MATCHING
        );

        rideRepository.save(savedRide);

        return mapToRideResponse(savedRide);
    }

    /**
     * Matching service updates ride
     * after driver assignment
     */
    public void updateRideWithDriver(

            String rideId,
            String driverId
    ) {

        Ride ride = rideRepository
                .findById(rideId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Ride not found"
                        )
                );

        ride.setDriverId(driverId);

        ride.setStatus(
                RideStatus.ACCEPTED
        );

        rideRepository.save(ride);

        log.info(
                "Driver {} assigned to ride {}",
                driverId,
                rideId
        );
    }

    /**
     * Get ride by ID
     */
    public RideResponse getRideById(
            String rideId
    ) {

        Ride ride = rideRepository
                .findById(rideId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Ride not found"
                        )
                );

        return mapToRideResponse(ride);
    }

    /**
     * Get all rides for rider
     */
    public List<RideResponse> getRidesByRider(
            String riderId
    ) {

        List<Ride> rides =
                rideRepository
                        .findByRiderIdOrderByCreatedAtDesc(
                                riderId
                        );

        return rides.stream()
                .map(this::mapToRideResponse)
                .collect(Collectors.toList());
    }

    /**
     * Driver starts ride
     */
    public RideResponse startRide(
            String rideId
    ) {

        Ride ride = rideRepository
                .findById(rideId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Ride not found"
                        )
                );

        // Validation
        if (ride.getStatus()
                != RideStatus.ACCEPTED) {

            throw new RuntimeException(
                    "Ride cannot be started. Current status: "
                            + ride.getStatus()
            );
        }

        ride.setStatus(
                RideStatus.RIDE_STARTED
        );

        ride.setStartedAt(
                LocalDateTime.now()
        );

        Ride updatedRide =
                rideRepository.save(ride);

        log.info(
                "Ride started: {}",
                rideId
        );

        return mapToRideResponse(updatedRide);
    }

    /**
     * Driver completes ride
     */
    public RideResponse completeRide(
            String rideId
    ) {

        Ride ride = rideRepository
                .findById(rideId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Ride not found"
                        )
                );

        // Validation
        if (ride.getStatus()
                != RideStatus.RIDE_STARTED) {

            throw new RuntimeException(
                    "Ride cannot be completed. Current status: "
                            + ride.getStatus()
            );
        }

        ride.setStatus(
                RideStatus.COMPLETED
        );

        ride.setCompletedAt(
                LocalDateTime.now()
        );

        // Dummy actual fare
        ride.setActualFare(
                ride.getEstimatedFare()
        );

        Ride updatedRide =
                rideRepository.save(ride);

        log.info(
                "Ride completed: {}",
                rideId
        );

        return mapToRideResponse(updatedRide);
    }

    /**
     * Cancel ride
     */
    public RideResponse cancelRide(
            String rideId
    ) {

        Ride ride = rideRepository
                .findById(rideId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Ride not found"
                        )
                );

        ride.setStatus(
                RideStatus.CANCELLED
        );

        Ride updatedRide =
                rideRepository.save(ride);

        log.info(
                "Ride cancelled: {}",
                rideId
        );

        return mapToRideResponse(updatedRide);
    }

    /**
     * Convert Entity -> DTO
     */
    private RideResponse mapToRideResponse(
            Ride ride
    ) {

        return new RideResponse(

                ride.getId(),

                ride.getRiderId(),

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

    /**
     * Calculate estimated fare
     * using Haversine distance formula
     */
    private double calculateEstimatedFare(
            RideRequest request
    ) {

        double lat1 = Math.toRadians(
                request.getPickupLatitude()
        );

        double lat2 = Math.toRadians(
                request.getDropLatitude()
        );

        double lon1 = Math.toRadians(
                request.getPickupLongitude()
        );

        double lon2 = Math.toRadians(
                request.getDropLongitude()
        );

        double dLat = lat2 - lat1;

        double dLon = lon2 - lon1;

        double a =
                Math.pow(
                        Math.sin(dLat / 2),
                        2
                )
                        +
                        Math.cos(lat1)
                                *
                                Math.cos(lat2)
                                *
                                Math.pow(
                                        Math.sin(dLon / 2),
                                        2
                                );

        double c =
                2 * Math.asin(
                        Math.sqrt(a)
                );

        double distanceInKm =
                6371 * c;

        // Base fare + per km charge
        double fare =
                50 + (distanceInKm * 12);

        return Math.round(
                fare * 100.0
        ) / 100.0;
    }
}