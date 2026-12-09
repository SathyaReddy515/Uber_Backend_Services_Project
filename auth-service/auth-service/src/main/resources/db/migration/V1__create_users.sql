CREATE TABLE users (
    id VARCHAR(36) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    name VARCHAR(100) NOT NULL,
    password VARCHAR(255),
    role VARCHAR(20) NOT NULL,
    profile_picture_url VARCHAR(255),
    status VARCHAR(20),
    created_at DATETIME(6),
    updated_at DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_phone (phone),
    UNIQUE KEY uk_users_email (email),
    KEY idx_users_role_status (role, status)
);
