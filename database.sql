CREATE TABLE IF NOT EXISTS qx_chat_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_message TEXT NOT NULL,
    assistant_reply TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_qx_chat_history_created_at (created_at)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS patient_details (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_name VARCHAR(120) NOT NULL,
    age TINYINT UNSIGNED NOT NULL,
    gender VARCHAR(32) NOT NULL,
    health_conditions TEXT NOT NULL,
    allergies TEXT NOT NULL,
    medications TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_patient_details_created_at (created_at)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
