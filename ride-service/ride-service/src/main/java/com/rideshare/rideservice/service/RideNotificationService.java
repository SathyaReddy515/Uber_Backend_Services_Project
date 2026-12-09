package com.rideshare.rideservice.service;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.client.RestClient;

import com.rideshare.rideservice.model.Ride;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class RideNotificationService {

    private final Map<String, SseEmitter> emitters = new ConcurrentHashMap<>();
    private final RestClient restClient = RestClient.builder().build();

    @Value("${notifications.sms.enabled:false}")
    private boolean smsEnabled;

    @Value("${notifications.sms.account-sid:}")
    private String accountSid;

    @Value("${notifications.sms.auth-token:}")
    private String authToken;

    @Value("${notifications.sms.from:}")
    private String fromNumber;

    public SseEmitter subscribe(String userId) {
        SseEmitter emitter = new SseEmitter(Duration.ofHours(2).toMillis());
        emitters.put(userId, emitter);
        emitter.onCompletion(() -> emitters.remove(userId, emitter));
        emitter.onTimeout(() -> emitters.remove(userId, emitter));
        emitter.onError(error -> emitters.remove(userId, emitter));
        return emitter;
    }

    public void notifyRide(Ride ride, String eventType) {
        Map<String, Object> event = Map.of(
                "type", eventType,
                "rideId", ride.getId(),
                "status", ride.getStatus().name(),
                "message", messageFor(eventType));

        SseEmitter emitter = emitters.get(ride.getRiderId());
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event()
                        .name("ride")
                        .data(event, MediaType.APPLICATION_JSON));
            } catch (Exception ex) {
                emitters.remove(ride.getRiderId(), emitter);
                log.debug("Removed disconnected notification stream for rider {}", ride.getRiderId());
            }
        }

        if (smsEnabled && ride.getRiderPhone() != null && !ride.getRiderPhone().isBlank()) {
            sendSms(ride.getRiderPhone(), event.get("message").toString());
        }
    }

    private void sendSms(String recipient, String message) {
        if (accountSid.isBlank() || authToken.isBlank() || fromNumber.isBlank()) {
            log.warn("SMS is enabled but Twilio credentials are incomplete");
            return;
        }
        try {
            restClient.post()
                    .uri("https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", accountSid)
                    .headers(headers -> headers.setBasicAuth(accountSid, authToken))
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body("To=" + encode(recipient) + "&From=" + encode(fromNumber)
                            + "&Body=" + encode(message))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ex) {
            log.error("Unable to send ride notification SMS", ex);
        }
    }

    private String encode(String value) {
        return java.net.URLEncoder.encode(value, java.nio.charset.StandardCharsets.UTF_8);
    }

    private String messageFor(String eventType) {
        return switch (eventType) {
            case "RIDE_REQUESTED" -> "Your ride request was received.";
            case "RIDE_ACCEPTED" -> "Your ride was accepted by a driver.";
            case "DRIVER_ARRIVING" -> "Your driver is arriving.";
            case "RIDE_STARTED" -> "Your ride has started.";
            case "RIDE_COMPLETED" -> "Your ride is completed.";
            case "RIDE_CANCELLED" -> "Your ride was cancelled.";
            default -> "Your ride status was updated.";
        };
    }
}
