package com.rideshare.rideservice.controller;

import com.rideshare.rideservice.dto.RideRequest;
import com.rideshare.rideservice.dto.RideResponse;
import com.rideshare.rideservice.service.RideService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rides")
@RequiredArgsConstructor
@Slf4j
public class RideController {

    private final RideService rideService;

    /**
     * Rider requests a new ride
     */
    @PostMapping("/request")
    public ResponseEntity<RideResponse> requestRide(

            @Valid
            @RequestBody RideRequest rideRequest
    ) {

        log.info(
                "Ride request received from rider: {}",
                rideRequest.getRiderId()
        );

        RideResponse response =
                rideService.requestRide(rideRequest);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /**
     * Get ride details by ride ID
     */
    @GetMapping("/{rideId}")
    public ResponseEntity<RideResponse> getRideById(

            @PathVariable String rideId
    ) {

        RideResponse response =
                rideService.getRideById(rideId);

        return ResponseEntity.ok(response);
    }

    /**
     * Get all rides for a rider
     */
    @GetMapping("/rider/{riderId}")
    public ResponseEntity<List<RideResponse>> getRidesByRider(

            @PathVariable String riderId
    ) {

        List<RideResponse> rides =
                rideService.getRidesByRider(riderId);

        return ResponseEntity.ok(rides);
    }
    @PutMapping("/{rideId}/start")
    public ResponseEntity<RideResponse> startRide(

            @PathVariable String rideId
    ) {

        RideResponse response =
                rideService.startRide(rideId);

        return ResponseEntity.ok(response);
    }

    @PutMapping("/{rideId}/complete")
    public ResponseEntity<RideResponse> completeRide(

            @PathVariable String rideId
    ) {

        RideResponse response =
                rideService.completeRide(rideId);

        return ResponseEntity.ok(response);
    }
    /**
     * Cancel a ride
     */
    @PutMapping("/{rideId}/cancel")
    public ResponseEntity<String> cancelRide(

            @PathVariable String rideId
    ) {

        rideService.cancelRide(rideId);

        return ResponseEntity.ok(
                "Ride cancelled successfully"
        );
    }
}