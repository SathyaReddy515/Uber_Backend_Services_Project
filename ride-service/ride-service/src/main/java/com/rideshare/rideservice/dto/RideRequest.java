package com.rideshare.rideservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RideRequest {

    @NotBlank(message = "Rider ID is required")
    private String riderId;

    private String riderPhone;

    // Pickup details
    @NotNull(message = "Pickup latitude is required")
    @DecimalMin(value = "-90.0", message = "Pickup latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Pickup latitude must be <= 90")
    private Double pickupLatitude;

    @NotNull(message = "Pickup longitude is required")
    @DecimalMin(value = "-180.0", message = "Pickup longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Pickup longitude must be <= 180")
    private Double pickupLongitude;

    @NotBlank(message = "Pickup address is required")
    private String pickupAddress;

    // Drop details
    @NotNull(message = "Drop latitude is required")
    @DecimalMin(value = "-90.0", message = "Drop latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Drop latitude must be <= 90")
    private Double dropLatitude;

    @NotNull(message = "Drop longitude is required")
    @DecimalMin(value = "-180.0", message = "Drop longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Drop longitude must be <= 180")
    private Double dropLongitude;

    @NotBlank(message = "Drop address is required")
    private String dropAddress;
}