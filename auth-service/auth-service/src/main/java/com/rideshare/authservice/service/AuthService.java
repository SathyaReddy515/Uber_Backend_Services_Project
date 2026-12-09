package com.rideshare.authservice.service;

import com.rideshare.authservice.dto.*;
import com.rideshare.authservice.model.Role;
import com.rideshare.authservice.model.User;
import com.rideshare.authservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        log.info("Processing registration request");

        if (request.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Administrator accounts cannot be self-registered");
        }

        if (userRepository.existsByPhone(request.getPhone())) {
            throw new IllegalArgumentException("User with this phone number already exists");
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()
                && userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("User with this email already exists");
        }

        String encodedPassword = null;
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            encodedPassword = passwordEncoder.encode(request.getPassword());
        }

        User user = User.builder()
                .phone(request.getPhone())
                .name(request.getName())
                .email(request.getEmail())
                .password(encodedPassword)
                .role(request.getRole())
                .status("ACTIVE")
                .build();

        User savedUser = userRepository.save(user);
        log.info("User registered successfully with ID: {}", savedUser.getId());

        String token = jwtService.generateToken(savedUser);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(jwtService.getExpirationMs())
                .user(mapToUserDto(savedUser))
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        log.info("Processing login for identifier: {}", request.getIdentifier());

        User user = userRepository.findByPhone(request.getIdentifier())
                .or(() -> userRepository.findByEmail(request.getIdentifier()))
                .orElseThrow(() -> new IllegalArgumentException("Invalid phone/email or password"));

        if (user.getPassword() == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid phone/email or password");
        }

        String token = jwtService.generateToken(user);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(jwtService.getExpirationMs())
                .user(mapToUserDto(user))
                .build();
    }

    public void sendOtp(OtpSendRequest request) {
        otpService.generateOtp(request.getPhone());
    }

    @Transactional
    public AuthResponse verifyOtp(OtpVerifyRequest request) {
        boolean valid = otpService.verifyOtp(request.getPhone(), request.getOtp());
        if (!valid) {
            throw new IllegalArgumentException("Invalid or expired OTP");
        }

        // Check if user already exists
        User user = userRepository.findByPhone(request.getPhone()).orElse(null);

        if (user == null) {
            // Auto-register user on first OTP verification
            String name = (request.getName() != null && !request.getName().isBlank())
                    ? request.getName()
                    : "User " + request.getPhone().substring(Math.max(0, request.getPhone().length() - 4));

            Role role = (request.getRole() != null) ? request.getRole() : Role.RIDER;

            user = User.builder()
                    .phone(request.getPhone())
                    .name(name)
                    .role(role)
                    .status("ACTIVE")
                    .build();

            user = userRepository.save(user);
            log.info("Auto-registered new user via OTP: id={}, phone={}, role={}",
                    user.getId(), user.getPhone(), user.getRole());
        }

        String token = jwtService.generateToken(user);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(jwtService.getExpirationMs())
                .user(mapToUserDto(user))
                .build();
    }

    public UserDto getUserProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + userId));
        return mapToUserDto(user);
    }

    public UserDto mapToUserDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .phone(user.getPhone())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole())
                .profilePictureUrl(user.getProfilePictureUrl())
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
