package com.rideshare.paymentservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.math.BigDecimal;

@Entity
@Table(name = "wallet_transactions")
@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class WalletTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String walletId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    // CREDIT or DEBIT
    @Column(nullable = false, length = 10)
    private String type;

    @Column(length = 255)
    private String description;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
