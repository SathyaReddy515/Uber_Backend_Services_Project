package com.rideshare.rideservice.config;

import org.apache.kafka.clients.admin.NewTopic;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.kafka.config.TopicBuilder;


@Configuration
public class KafkaConfig {

    /**
     * Create Kafka Topic
     */
    @Bean
    public NewTopic rideRequestedTopic() {

        return TopicBuilder
                .name("ride.requested")
                .partitions(3)
                .replicas(1)
                .build();
    }

    @Bean
    public NewTopic rideMatchTopic() {

        return TopicBuilder
                .name("ride.matched")
                .partitions(3)
                .replicas(1)
                .build();
    }
}
