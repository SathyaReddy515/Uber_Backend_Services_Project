package com.rideshare.authservice.controller;

import com.rideshare.authservice.dto.*;
import com.rideshare.authservice.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final AuthService authService;

    /**
     * Standard registration with phone/email and password
     */
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        log.info("Received registration request");
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Standard login with phone/email identifier and password
     */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        log.info("Received login request");
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Send OTP to phone for passwordless login / quick registration
     */
    @PostMapping("/otp/send")
    public ResponseEntity<Map<String, String>> sendOtp(@Valid @RequestBody OtpSendRequest request) {
        log.info("Received OTP send request");
        authService.sendOtp(request);
        return ResponseEntity.ok(Map.of(
                "message", "OTP sent successfully to " + request.getPhone(),
                "note", "OTP delivery is configured by the service environment"
        ));
    }

    /**
     * Verify OTP code and return JWT (auto-registers if first time!)
     */
    @PostMapping("/otp/verify")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody OtpVerifyRequest request) {
        log.info("Received OTP verification request");
        AuthResponse response = authService.verifyOtp(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Get currently logged-in user details from JWT token
     */
    @GetMapping("/me")
    public ResponseEntity<UserDto> getCurrentUser(@AuthenticationPrincipal String userId) {
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        UserDto userDto = authService.getUserProfile(userId);
        return ResponseEntity.ok(userDto);
    }

    /**
     * Query user details by ID (used by frontend and inter-service calls)
     */
    @GetMapping("/users/{userId}")
    public ResponseEntity<UserDto> getUserById(@PathVariable String userId) {
        UserDto userDto = authService.getUserProfile(userId);
        return ResponseEntity.ok(userDto);
    }
}
