CREATE TABLE faculty_profiles (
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
 CONSTRAINT fk_faculty_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
 INDEX idx_faculty_profiles_department (department)
) ENGINE=InnoDB;

INSERT IGNORE INTO faculty_profiles (user_id)
 SELECT id FROM users WHERE role='teacher';
