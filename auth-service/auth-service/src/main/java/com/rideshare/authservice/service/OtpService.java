package com.rideshare.authservice.service;

import java.security.SecureRandom;
import java.time.Duration;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private static final String MASTER_DEMO_OTP = "123456";
    private static final Duration OTP_VALIDITY = Duration.ofMinutes(5);
    private static final int MAX_ATTEMPTS = 5;

    private final StringRedisTemplate redisTemplate;
    private final SecureRandom random = new SecureRandom();

    @Value("${app.demo-otp-enabled:false}")
    private boolean demoOtpEnabled;

    public String generateOtp(String phone) {
        String cleanPhone = normalizePhone(phone);
        String code = String.format("%06d", random.nextInt(1_000_000));
        redisTemplate.opsForValue().set(otpKey(cleanPhone), code, OTP_VALIDITY);
        redisTemplate.delete(attemptKey(cleanPhone));
        log.info("OTP generated for phone ending in {}",
                cleanPhone.substring(Math.max(0, cleanPhone.length() - 4)));
        return code;
    }

    public boolean verifyOtp(String phone, String code) {
        String cleanPhone = normalizePhone(phone);

        if (demoOtpEnabled && MASTER_DEMO_OTP.equals(code)) {
            redisTemplate.delete(otpKey(cleanPhone));
            redisTemplate.delete(attemptKey(cleanPhone));
            return true;
        }

        String attemptsValue = redisTemplate.opsForValue().get(attemptKey(cleanPhone));
        int attempts = attemptsValue == null ? 0 : Integer.parseInt(attemptsValue);
        if (attempts >= MAX_ATTEMPTS) {
            log.warn("OTP attempt limit reached for phone ending in {}",
                    cleanPhone.substring(Math.max(0, cleanPhone.length() - 4)));
            return false;
        }

        String expected = redisTemplate.opsForValue().get(otpKey(cleanPhone));
        if (expected == null) {
            return false;
        }

        if (expected.equals(code == null ? "" : code.trim())) {
            redisTemplate.delete(otpKey(cleanPhone));
            redisTemplate.delete(attemptKey(cleanPhone));
            return true;
        }

        Long updatedAttempts = redisTemplate.opsForValue().increment(attemptKey(cleanPhone));
        if (updatedAttempts != null && updatedAttempts == 1) {
            redisTemplate.expire(attemptKey(cleanPhone), OTP_VALIDITY);
        }
        return false;
    }

    private String otpKey(String phone) {
        return "rideflow:otp:" + phone;
    }

    private String attemptKey(String phone) {
        return "rideflow:otp:attempts:" + phone;
    }

    private String normalizePhone(String phone) {
        return phone.replaceAll("[^0-9+]", "");
    }
}
