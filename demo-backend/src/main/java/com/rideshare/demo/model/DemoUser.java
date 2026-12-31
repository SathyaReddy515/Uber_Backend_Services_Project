package com.rideshare.demo.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DemoUser {
    @Id
    private String id;

    @Column(nullable = false, unique = true)
    private String phone;

    @Column(nullable = false)
    private String name;

    private String email;

    @Column(nullable = false)
    private String role; // RIDER, DRIVER, ADMIN

    @Column(nullable = false)
    private String status;

    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID().toString();
        if (status == null) status = "ACTIVE";
        if (createdAt == null) createdAt = Instant.now();
    }
}
