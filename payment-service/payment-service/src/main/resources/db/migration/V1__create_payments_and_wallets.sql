CREATE TABLE wallets (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(255) NOT NULL,
    balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    version BIGINT NOT NULL DEFAULT 0,
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_wallets_user (user_id)
);

CREATE TABLE payments (
    id VARCHAR(36) NOT NULL,
    ride_id VARCHAR(255) NOT NULL,
    rider_id VARCHAR(255) NOT NULL,
    driver_id VARCHAR(255),
    amount DECIMAL(12,2) NOT NULL,
    method VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    transaction_id VARCHAR(255),
    failure_reason VARCHAR(255),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_payments_transaction (transaction_id),
    UNIQUE KEY uk_payments_ride (ride_id),
    KEY idx_payments_rider_created (rider_id, created_at)
);

CREATE TABLE wallet_transactions (
    id VARCHAR(36) NOT NULL,
    wallet_id VARCHAR(255) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    type VARCHAR(10) NOT NULL,
    description VARCHAR(255),
    created_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_wallet_transactions_wallet_created (wallet_id, created_at)
);
