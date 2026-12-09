package com.rideshare.matchingservice.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

import com.rideshare.matchingservice.client.LocationServiceClient;
import com.rideshare.matchingservice.dto.NearByDriverResponse;
import com.rideshare.matchingservice.event.RideRequestedEvent;
import com.rideshare.matchingservice.event.RideMatchedEvent;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.mockito.Mockito;

class MatchingServiceTest {

    @Test
    void reservesBestDriverBeforePublishingMatch() {
        LocationServiceClient location = Mockito.mock(LocationServiceClient.class);
        @SuppressWarnings("unchecked")
        KafkaTemplate<String, RideMatchedEvent> kafka = Mockito.mock(KafkaTemplate.class);

        NearByDriverResponse nearest = new NearByDriverResponse("driver-1", 12.9, 77.5, 0.4);
        when(location.getNearByDrivers(12.9, 77.5, 5.0)).thenReturn(List.of(nearest));
        when(location.reserveDriver("driver-1", "ride-1"))
                .thenReturn(new LocationServiceClient.ReservationResponse(true));
        @SuppressWarnings("unchecked")
        SendResult<String, RideMatchedEvent> sendResult = Mockito.mock(SendResult.class);
        when(kafka.send(eq("ride.matched"), eq("ride-1"), any()))
                .thenReturn(CompletableFuture.completedFuture(sendResult));

        MatchingService service = new MatchingService(location, kafka);
        RideRequestedEvent event = new RideRequestedEvent(
                "ride-1", "rider-1", 12.9, 77.5, "pickup",
                12.95, 77.55, "drop");

        assertDoesNotThrow(() -> service.matchDriverForRide(event));
        verify(location).reserveDriver("driver-1", "ride-1");
        verify(kafka).send(eq("ride.matched"), eq("ride-1"), any());
    }

    @Test
    void propagatesLocationFailureForKafkaRetry() {
        LocationServiceClient location = Mockito.mock(LocationServiceClient.class);
        @SuppressWarnings("unchecked")
        KafkaTemplate<String, RideMatchedEvent> kafka = Mockito.mock(KafkaTemplate.class);
        when(location.getNearByDrivers(12.9, 77.5, 5.0))
                .thenThrow(new IllegalStateException("location unavailable"));

        MatchingService service = new MatchingService(location, kafka);
        RideRequestedEvent event = new RideRequestedEvent(
                "ride-2", "rider-1", 12.9, 77.5, "pickup",
                12.95, 77.55, "drop");

        assertThrows(IllegalStateException.class, () -> service.matchDriverForRide(event));
    }
}
