package com.rideshare.rideservice.event;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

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