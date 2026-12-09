package com.rideshare.authservice.dto;

import com.rideshare.authservice.model.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Phone number is required")
    private String phone;

    @NotBlank(message = "Name is required")
    private String name;

    private String email;

    private String password;

    @NotNull(message = "Role is required (RIDER, DRIVER, ADMIN)")
    private Role role;
}
