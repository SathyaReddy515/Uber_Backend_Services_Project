CREATE TABLE rides (
    id VARCHAR(36) NOT NULL,
    rider_id VARCHAR(255) NOT NULL,
    driver_id VARCHAR(255),
    pickup_latitude DOUBLE NOT NULL,
    pickup_longitude DOUBLE NOT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    drop_latitude DOUBLE NOT NULL,
    drop_longitude DOUBLE NOT NULL,
    drop_address VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL,
    estimated_fare DOUBLE NOT NULL,
    actual_fare DOUBLE NOT NULL,
    created_at DATETIME(6),
    updated_at DATETIME(6),
    started_at DATETIME(6),
    completed_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_rides_rider_created (rider_id, created_at),
    KEY idx_rides_driver_status (driver_id, status)
);

CREATE TABLE ride_outbox_events (
    id VARCHAR(36) NOT NULL,
    aggregate_id VARCHAR(36) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    attempts INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL,
    published_at DATETIME(6),
    PRIMARY KEY (id),
    KEY idx_outbox_pending (published, created_at)
);
