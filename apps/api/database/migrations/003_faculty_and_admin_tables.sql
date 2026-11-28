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

INSERT IGNORE INTO faculty(user_id,department,designation,qualification,specialization,phone,bio)
 SELECT user_id,department,designation,qualification,specialization,phone,bio FROM faculty_profiles;
INSERT IGNORE INTO faculty(user_id)
 SELECT id FROM users WHERE role='teacher';
INSERT IGNORE INTO admins(user_id)
 SELECT id FROM users WHERE role='admin';

DROP TABLE faculty_profiles;
