package com.rideshare.demo.controller;

import com.rideshare.demo.model.DemoUser;
import com.rideshare.demo.repository.DemoUserRepository;
import com.rideshare.demo.service.JwtHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final DemoUserRepository userRepository;
    private final JwtHelper jwtHelper;
    private final Map<String, String> otpStore = new ConcurrentHashMap<>();

    @PostMapping("/otp/send")
    public ResponseEntity<Map<String, String>> sendOtp(@RequestBody Map<String, String> req) {
        String phone = req.getOrDefault("phone", "").trim();
        otpStore.put(phone, "123456");
        return ResponseEntity.ok(Map.of(
                "message", "Demo OTP ready (use 123456)",
                "demoOtp", "123456"
        ));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> req) {
        String phone = req.getOrDefault("phone", "").trim();
        String otp = req.getOrDefault("otp", "").trim();
        String role = req.getOrDefault("role", "RIDER").toUpperCase();
        String name = req.getOrDefault("name", "").trim();

        if (!"123456".equals(otp) && !otp.equals(otpStore.get(phone))) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid OTP. Use 123456 in demo mode."));
        }

        String defaultName = switch (role) {
            case "DRIVER" -> "Rajesh Kumar (Captain)";
            case "ADMIN" -> "Admin Command";
            default -> "RideFlow User";
        };

        DemoUser user = userRepository.findByPhone(phone)
                .map(existing -> {
                    existing.setRole(role);
                    if (!name.isEmpty()) existing.setName(name);
                    return userRepository.save(existing);
                })
                .orElseGet(() -> userRepository.save(DemoUser.builder()
                        .phone(phone)
                        .name(name.isEmpty() ? defaultName : name)
                        .role(role)
                        .status("ACTIVE")
                        .build()));

        String token = jwtHelper.generateToken(user);
        return ResponseEntity.ok(Map.of("token", token, "user", user));
    }
}
