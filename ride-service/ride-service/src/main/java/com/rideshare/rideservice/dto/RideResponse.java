package com.rideshare.rideservice.dto;

import com.rideshare.rideservice.model.RideStatus;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RideResponse {

    private String id;

    // Rider details
    private String riderId;

    private String riderPhone;

    // Driver details
    private String driverId;

    // Pickup details
    private double pickupLatitude;

    private double pickupLongitude;

    private String pickupAddress;

    // Drop details
    private double dropLatitude;

    private double dropLongitude;

    private String dropAddress;

    // Ride status
    private RideStatus status;

    // Fare details
    private double estimatedFare;

    private double actualFare;

    // Timestamps
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;
}