package com.rideshare.matchingservice.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Event consumed from Kafka topic: ride. Requested
 * Published by Ride Service
 * when rider requests a ride.
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class RideRequestedEvent {

    // Ride details
    private String rideId;

    private String riderId;

    // Pickup location
    private double pickupLatitude;

    private double pickupLongitude;

    private String pickupAddress;

    // Drop location
    private double dropLatitude;

    private double dropLongitude;

    private String dropAddress;
}