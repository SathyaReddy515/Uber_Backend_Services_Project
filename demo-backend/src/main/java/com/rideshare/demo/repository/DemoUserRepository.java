package com.rideshare.demo.repository;

import com.rideshare.demo.model.DemoUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DemoUserRepository extends JpaRepository<DemoUser, String> {
    Optional<DemoUser> findByPhone(String phone);
}
