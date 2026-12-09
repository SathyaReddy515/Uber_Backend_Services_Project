package com.rideshare.matchingservice.service;

import com.rideshare.matchingservice.event.RideRequestedEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideEventConsumer {

    private final MatchingService matchingService;

    /**
     * Consume ride.requested
     */
    @KafkaListener(
            topics = "ride.requested",
            groupId = "matching-service-group"
    )
    public void consumeRideRequestedEvent(
            RideRequestedEvent event
    ) {
        log.info("Received ride request for ride {}", event.getRideId());
        matchingService.matchDriverForRide(event);
        log.info("Matching completed for ride {}", event.getRideId());
    }
}