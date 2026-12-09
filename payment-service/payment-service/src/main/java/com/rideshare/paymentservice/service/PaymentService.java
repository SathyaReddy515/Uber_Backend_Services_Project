package com.rideshare.paymentservice.service;

import com.rideshare.paymentservice.dto.*;
import com.rideshare.paymentservice.model.*;
import com.rideshare.paymentservice.repository.PaymentRepository;
import com.rideshare.paymentservice.repository.WalletRepository;
import com.rideshare.paymentservice.repository.WalletTransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;

    @Transactional
    public PaymentResponse initiatePayment(InitiatePaymentRequest request) {
        log.info("Initiating payment for rideId: {}, riderId: {}, amount: ₹{}",
                request.getRideId(), request.getRiderId(), request.getAmount());

        // Check if an existing payment for this ride exists
        Payment payment = paymentRepository.findByRideId(request.getRideId())
                .orElse(null);

        if (payment == null) {
            payment = Payment.builder()
                    .rideId(request.getRideId())
                    .riderId(request.getRiderId())
                    .driverId(request.getDriverId())
                    .amount(request.getAmount())
                    .method(request.getMethod())
                    .status(PaymentStatus.PENDING)
                    .build();
        } else {
            payment.setAmount(request.getAmount());
            payment.setMethod(request.getMethod());
            payment.setDriverId(request.getDriverId());
            payment.setStatus(PaymentStatus.PENDING);
        }

        Payment saved = paymentRepository.save(payment);
        log.info("Payment record created with ID: {}", saved.getId());
        return mapToPaymentResponse(saved);
    }

    @Transactional
    public PaymentResponse processPayment(ProcessPaymentRequest request) {
        if (request.getGatewayTransactionId() != null && !request.getGatewayTransactionId().isBlank()) {
            Payment existing = paymentRepository.findByTransactionId(request.getGatewayTransactionId()).orElse(null);
            if (existing != null) {
                return mapToPaymentResponse(existing);
            }
        }

        Payment payment = paymentRepository.findById(request.getPaymentId())
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + request.getPaymentId()));

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            log.info("Payment {} is already completed", payment.getId());
            return mapToPaymentResponse(payment);
        }

        // If paying via WALLET, deduct balance
        if (payment.getMethod() == PaymentMethod.WALLET) {
            Wallet riderWallet = walletRepository.findByUserId(payment.getRiderId())
                    .orElseThrow(() -> new IllegalArgumentException("No wallet found for rider: " + payment.getRiderId()));

            if (riderWallet.getBalance().compareTo(payment.getAmount()) < 0) {
                payment.setStatus(PaymentStatus.FAILED);
                payment.setFailureReason("Insufficient wallet balance. Current: ₹" + riderWallet.getBalance());
                paymentRepository.save(payment);
                throw new IllegalStateException("Insufficient wallet balance (₹" + riderWallet.getBalance()
                        + ") for fare ₹" + payment.getAmount());
            }

            // Deduct from rider
            riderWallet.setBalance(riderWallet.getBalance().subtract(payment.getAmount()).setScale(2, RoundingMode.HALF_UP));
            walletRepository.save(riderWallet);

            walletTransactionRepository.save(WalletTransaction.builder()
                    .walletId(riderWallet.getId())
                    .amount(payment.getAmount())
                    .type("DEBIT")
                    .description("Fare payment for Ride #" + payment.getRideId())
                    .build());

            // Credit driver (80% net earnings, 20% platform commission)
            if (payment.getDriverId() != null) {
                creditDriverWallet(payment.getDriverId(),
                        payment.getAmount().multiply(new BigDecimal("0.80")).setScale(2, RoundingMode.HALF_UP),
                        payment.getRideId());
            }
        }

        // Generate clean transaction identifier
        String txnId = request.getGatewayTransactionId() != null && !request.getGatewayTransactionId().isBlank()
                ? request.getGatewayTransactionId()
                : "TXN_" + Instant.now().toEpochMilli() + "_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        payment.setTransactionId(txnId);
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setFailureReason(null);

        Payment completed = paymentRepository.save(payment);
        log.info("Payment completed successfully: ID={}, txnId={}, amount=₹{}",
                completed.getId(), txnId, completed.getAmount());

        return mapToPaymentResponse(completed);
    }

    public PaymentResponse getPaymentByRideId(String rideId) {
        Payment payment = paymentRepository.findByRideId(rideId)
                .orElseThrow(() -> new IllegalArgumentException("No payment found for ride: " + rideId));
        return mapToPaymentResponse(payment);
    }

    public PaymentResponse getPaymentById(String paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));
        return mapToPaymentResponse(payment);
    }

    public List<PaymentResponse> getPaymentsByRider(String riderId) {
        return paymentRepository.findByRiderIdOrderByCreatedAtDesc(riderId)
                .stream()
                .map(this::mapToPaymentResponse)
                .collect(Collectors.toList());
    }

    public WalletResponse getWallet(String userId) {
        Wallet wallet = walletRepository.findByUserId(userId)
                .orElseGet(() -> walletRepository.save(Wallet.builder()
                        .userId(userId)
                        .balance(BigDecimal.ZERO)
                        .build()));

        return WalletResponse.builder()
                .id(wallet.getId())
                .userId(wallet.getUserId())
                .balance(wallet.getBalance())
                .updatedAt(wallet.getUpdatedAt())
                .build();
    }

    @Transactional
    public WalletResponse topupWallet(WalletTopupRequest request) {
        Wallet wallet = walletRepository.findByUserId(request.getUserId())
                .orElseGet(() -> Wallet.builder()
                        .userId(request.getUserId())
                        .balance(BigDecimal.ZERO)
                        .build());

        wallet.setBalance(wallet.getBalance().add(request.getAmount()).setScale(2, RoundingMode.HALF_UP));
        Wallet saved = walletRepository.save(wallet);

        walletTransactionRepository.save(WalletTransaction.builder()
                .walletId(saved.getId())
                .amount(request.getAmount())
                .type("CREDIT")
                .description("Wallet top-up via UPI")
                .build());

        log.info("Wallet topped up for user {}: +₹{}, new balance: ₹{}",
                request.getUserId(), request.getAmount(), saved.getBalance());

        return WalletResponse.builder()
                .id(saved.getId())
                .userId(saved.getUserId())
                .balance(saved.getBalance())
                .updatedAt(saved.getUpdatedAt())
                .build();
    }

    private void creditDriverWallet(String driverId, BigDecimal amount, String rideId) {
        Wallet driverWallet = walletRepository.findByUserId(driverId)
                .orElseGet(() -> Wallet.builder().userId(driverId).balance(BigDecimal.ZERO).build());

        driverWallet.setBalance(driverWallet.getBalance().add(amount).setScale(2, RoundingMode.HALF_UP));
        Wallet saved = walletRepository.save(driverWallet);

        walletTransactionRepository.save(WalletTransaction.builder()
                .walletId(saved.getId())
                .amount(amount)
                .type("CREDIT")
                .description("Net ride earnings for Ride #" + rideId)
                .build());
    }

    private PaymentResponse mapToPaymentResponse(Payment p) {
        return PaymentResponse.builder()
                .id(p.getId())
                .rideId(p.getRideId())
                .riderId(p.getRiderId())
                .driverId(p.getDriverId())
                .amount(p.getAmount())
                .method(p.getMethod())
                .status(p.getStatus())
                .transactionId(p.getTransactionId())
                .failureReason(p.getFailureReason())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
