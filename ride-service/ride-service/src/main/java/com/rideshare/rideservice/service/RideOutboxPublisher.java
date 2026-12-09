package com.rideshare.rideservice.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rideshare.rideservice.event.RideRequestedEvent;
import com.rideshare.rideservice.model.RideOutboxEvent;
import com.rideshare.rideservice.repository.RideOutboxRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideOutboxPublisher {

    private static final String TOPIC = "ride.requested";

    private final RideOutboxRepository outboxRepository;
    private final KafkaTemplate<String, RideRequestedEvent> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Scheduled(fixedDelayString = "${outbox.publish-delay-ms:1000}")
    @Transactional
    public void publishPendingEvents() {
        List<RideOutboxEvent> pending = outboxRepository.findTop100ByPublishedFalseOrderByCreatedAtAsc();
        for (RideOutboxEvent outboxEvent : pending) {
            try {
                RideRequestedEvent event = objectMapper.readValue(
                        outboxEvent.getPayload(), RideRequestedEvent.class);
                outboxEvent.setAttempts(outboxEvent.getAttempts() + 1);
                kafkaTemplate.send(TOPIC, outboxEvent.getAggregateId(), event).get();
                outboxEvent.setPublished(true);
                outboxEvent.setPublishedAt(LocalDateTime.now());
                outboxRepository.save(outboxEvent);
            } catch (Exception ex) {
                outboxEvent.setAttempts(outboxEvent.getAttempts() + 1);
                outboxRepository.save(outboxEvent);
                log.error("Failed to publish ride outbox event {}", outboxEvent.getId(), ex);
            }
        }
    }
}
