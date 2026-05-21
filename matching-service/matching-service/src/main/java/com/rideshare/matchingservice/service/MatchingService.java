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

    private final KafkaTemplate<
            String,
            RideMatchedEvent
            > kafkaTemplate;

    private static final String
            RIDE_MATCHED_TOPIC =
            "ride.matched";

    private static final double
            DEFAULT_SEARCH_RADIUS =
            5.0;

    private static final double
            DISTANCE_WEIGHT =
            0.7;

    private static final double
            RATING_WEIGHT =
            0.3;

    /**
     * Main matching algorithm
     */
    public void matchDriverForRide(
            RideRequestedEvent event
    ) {

        log.info(
                "Matching ride {}",
                event.getRideId()
        );

        // Step 1 → Get nearby drivers

        List<NearByDriverResponse>
                nearbyDrivers =
                locationServiceClient
                        .getNearByDrivers(
                                event.getPickupLatitude(),
                                event.getPickupLongitude(),
                                DEFAULT_SEARCH_RADIUS
                        );

        if (nearbyDrivers == null ||
                nearbyDrivers.isEmpty()
        ) {
            log.warn("No nearby drivers found");
            return;
        }

        // Step 2 → Find best driver
        Optional<NearByDriverResponse>
                bestDriver = findBestDriver(nearbyDrivers);
        if (bestDriver.isEmpty()) {
            log.warn("No suitable driver");
            return;
        }

        NearByDriverResponse assignedDriver = bestDriver.get();

        // Step 3 → Publish event

        RideMatchedEvent matchedEvent =
                new RideMatchedEvent(

                        event.getRideId(),

                        assignedDriver.getDriverId(),

                        assignedDriver.getLatitude(),

                        assignedDriver.getLongitude(),

                        assignedDriver.getDistanceInKm()
                );

        kafkaTemplate.send(
                RIDE_MATCHED_TOPIC,
                event.getRideId(),
                matchedEvent
        );

        log.info(
                "Ride matched → Ride={} Driver={}",
                event.getRideId(),
                assignedDriver.getDriverId()
        );

        log.info(
                "Published event = {}",
                matchedEvent
        );
    }

    /**
     * Driver selection algorithm
     */
    private Optional<NearByDriverResponse> findBestDriver(
            List<NearByDriverResponse> drivers){
        return drivers.stream().max(Comparator.comparingDouble(
                driver -> {
                    double distanceScore = 1.0 / (driver.getDistanceInKm() + 0.1);
                    double simulatedRating = 4.0 + Math.random();
                    return (distanceScore * DISTANCE_WEIGHT
                    ) + (simulatedRating * RATING_WEIGHT);
                }
                                )
                );
    }

}