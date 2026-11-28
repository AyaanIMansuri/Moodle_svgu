-- Run this in phpMyAdmin with the moodle database selected.
CREATE TABLE IF NOT EXISTS schema_migrations (
 name VARCHAR(190) PRIMARY KEY,
 applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS faculty (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NOT NULL UNIQUE,
 department VARCHAR(120) NULL,
 designation VARCHAR(120) NULL,
 qualification VARCHAR(160) NULL,
 specialization VARCHAR(160) NULL,
 phone VARCHAR(32) NULL,
 bio TEXT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_faculty_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 INDEX idx_faculty_department (department)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NOT NULL UNIQUE,
 department VARCHAR(120) NULL,
 title VARCHAR(120) NULL,
 phone VARCHAR(32) NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_admins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 INDEX idx_admins_department (department)
) ENGINE=InnoDB;

INSERT IGNORE INTO faculty(user_id) SELECT id FROM users WHERE role='teacher';
INSERT IGNORE INTO admins(user_id) SELECT id FROM users WHERE role='admin';
INSERT IGNORE INTO schema_migrations(name)
 VALUES ('001_foundation.sql'), ('002_faculty_profiles.sql'), ('003_faculty_and_admin_tables.sql');
