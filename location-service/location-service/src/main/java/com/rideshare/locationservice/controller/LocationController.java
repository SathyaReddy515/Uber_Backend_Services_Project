package com.rideshare.locationservice.controller;

import com.rideshare.locationservice.dto.DriverLocationRequest;
import com.rideshare.locationservice.dto.NearByDriverResponse;
import com.rideshare.locationservice.service.LocationService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Positive;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * T1.9: Added @Valid on POST body + @Validated + param constraints on GET.
 */
@RestController
@RequestMapping("/api/v1/locations")
@Slf4j
@RequiredArgsConstructor
@Validated
public class LocationController {

    private final LocationService locationService;

    /**
     * POST /api/v1/locations/drivers/update
     * Driver app calls this every 3 seconds to update GPS position.
     */
    @PostMapping("/drivers/update")
    public ResponseEntity<String> updateDriverLocation(
            @Valid @RequestBody DriverLocationRequest request) {

        locationService.updateDriverLocation(request);
        return ResponseEntity.ok("Driver location updated");
    }

    /**
     * GET /api/v1/locations/drivers/nearby
     * Called by matching-service to find drivers near a pickup point.
     */
    @GetMapping("/drivers/nearby")
    public ResponseEntity<List<NearByDriverResponse>> getNearByDrivers(

            @RequestParam
            @DecimalMin(value = "-90.0",  message = "Latitude must be >= -90")
            @DecimalMax(value = "90.0",   message = "Latitude must be <= 90")
            double latitude,

            @RequestParam
            @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
            @DecimalMax(value = "180.0",  message = "Longitude must be <= 180")
            double longitude,

            @RequestParam(defaultValue = "5.0")
            @Positive(message = "Radius must be positive")
            double radius) {

        return ResponseEntity.ok(
                locationService.findNearByDrivers(latitude, longitude, radius));
    }

    /**
     * DELETE /api/v1/locations/drivers/{driverId}
     * Called when driver goes offline.
     */
    @DeleteMapping("/drivers/{driverId}")
    public ResponseEntity<String> removeDriver(@PathVariable String driverId) {
        locationService.removeDriver(driverId);
        return ResponseEntity.ok("Driver removed successfully");
    }

    @PostMapping("/drivers/{driverId}/reserve")
    public ResponseEntity<Map<String, Boolean>> reserveDriver(
            @PathVariable String driverId,
            @RequestParam String rideId) {
        return ResponseEntity.ok(Map.of(
                "reserved", locationService.reserveDriver(driverId, rideId)));
    }

    @DeleteMapping("/drivers/{driverId}/reservation")
    public ResponseEntity<Void> releaseDriverReservation(
            @PathVariable String driverId,
            @RequestParam String rideId) {
        locationService.releaseDriverReservation(driverId, rideId);
        return ResponseEntity.noContent().build();
    }
}
