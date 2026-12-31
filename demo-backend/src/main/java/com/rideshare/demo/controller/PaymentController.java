package com.rideshare.demo.controller;

import com.rideshare.demo.model.DemoPayment;
import com.rideshare.demo.model.DemoWallet;
import com.rideshare.demo.repository.DemoPaymentRepository;
import com.rideshare.demo.repository.DemoWalletRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final DemoPaymentRepository paymentRepository;
    private final DemoWalletRepository walletRepository;

    @PostMapping("/initiate")
    public ResponseEntity<DemoPayment> initiate(@RequestBody Map<String, Object> req) {
        String rideId = String.valueOf(req.getOrDefault("rideId", "demo-ride"));
        DemoPayment existing = paymentRepository.findByRideId(rideId).orElse(null);
        if (existing != null) {
            return ResponseEntity.ok(existing);
        }

        BigDecimal amount = new BigDecimal(String.valueOf(req.getOrDefault("amount", "100")));
        DemoPayment payment = paymentRepository.save(DemoPayment.builder()
                .rideId(rideId)
                .riderId(String.valueOf(req.getOrDefault("riderId", "demo-rider-1")))
                .driverId(req.get("driverId") != null ? String.valueOf(req.get("driverId")) : "driver-001")
                .amount(amount)
                .method(String.valueOf(req.getOrDefault("method", "WALLET")))
                .status("PENDING")
                .transactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(payment);
    }

    @PostMapping("/process")
    @Transactional
    public ResponseEntity<DemoPayment> process(@RequestBody Map<String, String> req) {
        String paymentId = req.get("paymentId");
        DemoPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + paymentId));

        if (!"COMPLETED".equals(payment.getStatus())) {
            if ("WALLET".equalsIgnoreCase(payment.getMethod())) {
                DemoWallet riderWallet = getOrCreateWallet(payment.getRiderId());
                if (riderWallet.getBalance().compareTo(payment.getAmount()) >= 0) {
                    riderWallet.setBalance(riderWallet.getBalance().subtract(payment.getAmount()));
                    walletRepository.save(riderWallet);
                }
            }
            if (payment.getDriverId() != null) {
                DemoWallet driverWallet = getOrCreateWallet(payment.getDriverId());
                BigDecimal captainShare = payment.getAmount().multiply(new BigDecimal("0.80")).setScale(2, RoundingMode.HALF_UP);
                driverWallet.setBalance(driverWallet.getBalance().add(captainShare));
                walletRepository.save(driverWallet);
            }
            payment.setStatus("COMPLETED");
            payment = paymentRepository.save(payment);
        }
        return ResponseEntity.ok(payment);
    }

    @GetMapping("/wallet/{userId}")
    public ResponseEntity<DemoWallet> getWallet(@PathVariable String userId) {
        return ResponseEntity.ok(getOrCreateWallet(userId));
    }

    @PostMapping("/wallet/topup")
    @Transactional
    public ResponseEntity<DemoWallet> topup(@RequestBody Map<String, Object> req) {
        String userId = String.valueOf(req.get("userId"));
        BigDecimal amount = new BigDecimal(String.valueOf(req.getOrDefault("amount", "200")));
        DemoWallet wallet = getOrCreateWallet(userId);
        wallet.setBalance(wallet.getBalance().add(amount));
        return ResponseEntity.ok(walletRepository.save(wallet));
    }

    private DemoWallet getOrCreateWallet(String userId) {
        return walletRepository.findByUserId(userId)
                .orElseGet(() -> walletRepository.save(DemoWallet.builder()
                        .userId(userId)
                        .balance(new BigDecimal("500.00"))
                        .build()));
    }
}
