package com.rideshare.matchingservice.client;

import com.rideshare.matchingservice.dto.NearByDriverResponse;

import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

/**
 * T1.8: Feign client for location-service with Resilience4j circuit breaker.
 *
 * If location-service is down or slow:
 *  - After 5 failures in 10s → circuit OPENS
 *  - Falls back to locationServiceFallback() → propagates failure for retry/DLQ
 *  - After 30s → circuit enters HALF_OPEN state, tests one request
 *
 * Config is in matching-service/application.yaml under resilience4j.circuitbreaker
 */
@FeignClient(name = "location-service", url = "${location.service.url}")
public interface LocationServiceClient {

        Logger log = LoggerFactory.getLogger(LocationServiceClient.class);

    @GetMapping("/api/v1/locations/drivers/nearby")
    @CircuitBreaker(name = "locationService", fallbackMethod = "locationServiceFallback")
    List<NearByDriverResponse> getNearByDrivers(
            @RequestParam("latitude") double latitude,
            @RequestParam("longitude") double longitude,
            @RequestParam(value = "radius", defaultValue = "5.0") double radius
    );

    @PostMapping("/api/v1/locations/drivers/{driverId}/reserve")
    ReservationResponse reserveDriver(
            @PathVariable("driverId") String driverId,
            @RequestParam("rideId") String rideId);

    record ReservationResponse(boolean reserved) {}

    /**
     * Fallback: called when location-service is unreachable or circuit is open.
     * Propagates failure so Kafka retry/DLQ handling can retry the ride request.
     */
    default List<NearByDriverResponse> locationServiceFallback(
            double latitude, double longitude, double radius, Throwable ex) {
        log.error("LocationService fallback triggered. lat={} lon={} reason={}",
                latitude, longitude, ex.getMessage());
        throw new IllegalStateException("Location service unavailable", ex);
    }
}
