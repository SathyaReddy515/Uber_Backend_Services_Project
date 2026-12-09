package com.rideshare.paymentservice.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProcessPaymentRequest {

    @NotBlank(message = "Payment ID is required")
    private String paymentId;

    private String gatewayTransactionId;
}
