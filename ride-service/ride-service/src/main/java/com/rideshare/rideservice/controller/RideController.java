package com.rideshare.rideservice.controller;

import com.rideshare.rideservice.dto.RideRequest;
import com.rideshare.rideservice.dto.RideResponse;
import com.rideshare.rideservice.service.RideService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rides")
@RequiredArgsConstructor
@Slf4j
public class RideController {

    private final RideService rideService;

    /** POST /api/v1/rides/request — Rider books a ride */
    @PostMapping("/request")
    public ResponseEntity<RideResponse> requestRide(
            @Valid @RequestBody RideRequest rideRequest,
            @AuthenticationPrincipal Jwt jwt) {

        requireUser(jwt, rideRequest.getRiderId());

        log.info("Ride request received from rider: {}", rideRequest.getRiderId());
        RideResponse response = rideService.requestRide(rideRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /** GET /api/v1/rides/{rideId} — Get ride details */
    @GetMapping("/{rideId}")
    public ResponseEntity<RideResponse> getRideById(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        RideResponse ride = rideService.getRideById(rideId);
        requireRideParticipant(jwt, ride);
        return ResponseEntity.ok(ride);
    }

    /** GET /api/v1/rides/rider/{riderId} — All rides for a rider */
    @GetMapping("/rider/{riderId}")
    public ResponseEntity<List<RideResponse>> getRidesByRider(
            @PathVariable String riderId,
            @AuthenticationPrincipal Jwt jwt) {
        requireUser(jwt, riderId);
        return ResponseEntity.ok(rideService.getRidesByRider(riderId));
    }

    /** PUT /api/v1/rides/{rideId}/arriving — Driver marks arrival at pickup */
    @PutMapping("/{rideId}/arriving")
    public ResponseEntity<RideResponse> markDriverArriving(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        requireDriverParticipant(jwt, rideId);
        return ResponseEntity.ok(rideService.markDriverArriving(rideId));
    }

    /** PUT /api/v1/rides/{rideId}/start — Driver starts the trip */
    @PutMapping("/{rideId}/start")
    public ResponseEntity<RideResponse> startRide(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        requireDriverParticipant(jwt, rideId);
        return ResponseEntity.ok(rideService.startRide(rideId));
    }

    /** PUT /api/v1/rides/{rideId}/complete — Driver completes the trip */
    @PutMapping("/{rideId}/complete")
    public ResponseEntity<RideResponse> completeRide(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        requireDriverParticipant(jwt, rideId);
        return ResponseEntity.ok(rideService.completeRide(rideId));
    }

    /** PUT /api/v1/rides/{rideId}/cancel — Cancel a ride */
    @PutMapping("/{rideId}/cancel")
    public ResponseEntity<RideResponse> cancelRide(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        RideResponse ride = rideService.getRideById(rideId);
        requireRideParticipant(jwt, ride);
        return ResponseEntity.ok(rideService.cancelRide(rideId));
    }

    private void requireUser(Jwt jwt, String userId) {
        if (jwt == null || !userId.equals(jwt.getSubject())) {
            throw new AccessDeniedException("The authenticated user does not own this resource");
        }
    }

    private void requireDriver(Jwt jwt) {
        if (jwt == null || !"DRIVER".equals(jwt.getClaimAsString("role"))) {
            throw new AccessDeniedException("Only drivers can update ride state");
        }
    }

    private void requireDriverParticipant(Jwt jwt, String rideId) {
        requireDriver(jwt);
        RideResponse ride = rideService.getRideById(rideId);
        if (!jwt.getSubject().equals(ride.getDriverId())) {
            throw new AccessDeniedException("The authenticated driver is not assigned to this ride");
        }
    }

    private void requireRideParticipant(Jwt jwt, RideResponse ride) {
        if (jwt == null
                || (!jwt.getSubject().equals(ride.getRiderId())
                && !jwt.getSubject().equals(ride.getDriverId()))) {
            throw new AccessDeniedException("The authenticated user is not a ride participant");
        }
    }
}
