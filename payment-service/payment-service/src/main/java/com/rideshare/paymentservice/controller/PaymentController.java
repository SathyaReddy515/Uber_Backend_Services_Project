package com.rideshare.paymentservice.controller;

import com.rideshare.paymentservice.dto.*;
import com.rideshare.paymentservice.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/initiate")
    public ResponseEntity<PaymentResponse> initiatePayment(
            @Valid @RequestBody InitiatePaymentRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        requireUser(jwt, request.getRiderId());
        log.info("Received payment initiation request for ride: {}", request.getRideId());
        PaymentResponse response = paymentService.initiatePayment(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/process")
    public ResponseEntity<PaymentResponse> processPayment(
            @Valid @RequestBody ProcessPaymentRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        log.info("Received payment processing request for paymentId: {}", request.getPaymentId());
        PaymentResponse existing = paymentService.getPaymentById(request.getPaymentId());
        requireUser(jwt, existing.getRiderId());
        PaymentResponse response = paymentService.processPayment(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/ride/{rideId}")
    public ResponseEntity<PaymentResponse> getPaymentByRideId(
            @PathVariable String rideId,
            @AuthenticationPrincipal Jwt jwt) {
        PaymentResponse payment = paymentService.getPaymentByRideId(rideId);
        requireUser(jwt, payment.getRiderId());
        return ResponseEntity.ok(payment);
    }

    @GetMapping("/rider/{riderId}")
    public ResponseEntity<List<PaymentResponse>> getPaymentsByRider(
            @PathVariable String riderId,
            @AuthenticationPrincipal Jwt jwt) {
        requireUser(jwt, riderId);
        return ResponseEntity.ok(paymentService.getPaymentsByRider(riderId));
    }

    @GetMapping("/wallet/{userId}")
    public ResponseEntity<WalletResponse> getWallet(
            @PathVariable String userId,
            @AuthenticationPrincipal Jwt jwt) {
        requireUser(jwt, userId);
        return ResponseEntity.ok(paymentService.getWallet(userId));
    }

    @PostMapping("/wallet/topup")
    public ResponseEntity<WalletResponse> topupWallet(
            @Valid @RequestBody WalletTopupRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        requireUser(jwt, request.getUserId());
        return ResponseEntity.ok(paymentService.topupWallet(request));
    }

    private void requireUser(Jwt jwt, String userId) {
        if (jwt == null || !userId.equals(jwt.getSubject())) {
            throw new AccessDeniedException("The authenticated user does not own this resource");
        }
    }
}
