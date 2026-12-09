package com.rideshare.rideservice.controller;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.rideshare.rideservice.service.RideNotificationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class RideNotificationController {

    private final RideNotificationService notificationService;

    @GetMapping(value = "/rides/{userId}", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(
            @PathVariable String userId,
            @AuthenticationPrincipal Jwt jwt) {
        if (jwt == null || !userId.equals(jwt.getSubject())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "The authenticated user does not own this notification stream");
        }
        return notificationService.subscribe(userId);
    }
}
