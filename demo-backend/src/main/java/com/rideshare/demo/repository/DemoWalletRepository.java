package com.rideshare.demo.repository;

import com.rideshare.demo.model.DemoWallet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DemoWalletRepository extends JpaRepository<DemoWallet, String> {
    Optional<DemoWallet> findByUserId(String userId);
}
