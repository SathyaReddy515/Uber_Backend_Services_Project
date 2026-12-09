package com.rideshare.rideservice.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.config.TopicConfig;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    // ── Main Topics ─────────────────────────────────────────────────────────

    /**
     * Ride requested topic — published by ride-service, consumed by matching-service
     */
    @Bean
    public NewTopic rideRequestedTopic() {
        return TopicBuilder
                .name("ride.requested")
                .partitions(3)
                .replicas(1)
                .build();
    }

    /**
     * Ride matched topic — published by matching-service, consumed by ride-service
     */
    @Bean
    public NewTopic rideMatchTopic() {
        return TopicBuilder
                .name("ride.matched")
                .partitions(3)
                .replicas(1)
                .build();
    }

    // ── T1.4: Dead Letter Queue Topics ──────────────────────────────────────
    // Failed events land here instead of being silently dropped.
    // Retained for 7 days for manual inspection / replay.

    @Bean
    public NewTopic rideRequestedDLQ() {
        return TopicBuilder
                .name("ride.requested.DLQ")
                .partitions(1)
                .replicas(1)
                .config(TopicConfig.RETENTION_MS_CONFIG, "604800000") // 7 days
                .build();
    }

    @Bean
    public NewTopic rideMatchedDLQ() {
        return TopicBuilder
                .name("ride.matched.DLQ")
                .partitions(1)
                .replicas(1)
                .config(TopicConfig.RETENTION_MS_CONFIG, "604800000") // 7 days
                .build();
    }
}
