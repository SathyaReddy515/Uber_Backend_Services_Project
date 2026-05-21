package com.rideshare.rideservice.service;

import com.rideshare.rideservice.event.RideMatchedEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.annotation.KafkaListener;

import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideEventConsumer {
    private final RideService rideService;
    /**
     * Consume ride matched event
     * from matching-service
     */
    @KafkaListener(
            topics = "ride.matched",
            groupId = "ride-service-group"
    )
    public void consumeRideMatchedEvent(
            RideMatchedEvent event
    ) {
        try {
            log.info(
                    "Ride matched event received → Ride={} Driver={}",
                    event.getRideId(),
                    event.getDriverId()
            );
            rideService.updateRideWithDriver(
                    event.getRideId(),
                    event.getDriverId()
            );
            log.info(
                    "Ride updated successfully"
            );
        }
        catch(Exception ex) {
            log.error("Error processing ride matched event", ex);
        }
    }
}