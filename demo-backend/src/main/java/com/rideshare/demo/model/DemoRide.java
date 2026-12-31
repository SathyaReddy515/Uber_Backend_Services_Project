package com.rideshare.demo.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "rides")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DemoRide {
    @Id
    private String id;

    @Column(nullable = false)
    private String riderId;

    private String riderPhone;
    private String driverId;

    private double pickupLatitude;
    private double pickupLongitude;
    private String pickupAddress;

    private double dropLatitude;
    private double dropLongitude;
    private String dropAddress;

    @Column(nullable = false)
    private String status;

    private double estimatedFare;
    private double actualFare;
    private String vehicleType;

    private Instant createdAt;
    private Instant startedAt;
    private Instant completedAt;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID().toString();
        if (createdAt == null) createdAt = Instant.now();
    }
}
