package com.rideshare.authservice.dto;

import com.rideshare.authservice.model.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserDto {
    private String id;
    private String phone;
    private String email;
    private String name;
    private Role role;
    private String profilePictureUrl;
    private String status;
    private LocalDateTime createdAt;
}
