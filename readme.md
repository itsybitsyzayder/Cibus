DATABASE CREATION

CREATE DATABASE IF NOT EXISTS cibus_db;
USE cibus_db;

CREATE TABLE users (
user_id INT AUTO_INCREMENT PRIMARY KEY,
full_name VARCHAR(255) NOT NULL,
email VARCHAR(255) NOT NULL UNIQUE,
password_hash VARCHAR(255) NOT NULL,
role ENUM('user', 'admin') DEFAULT 'user',
status ENUM('active', 'inactive') DEFAULT 'active',
profile_picture VARCHAR(255) DEFAULT NULL,
reset_code VARCHAR(6) DEFAULT NULL,
reset_expiry DATETIME DEFAULT NULL,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
category_id INT AUTO_INCREMENT PRIMARY KEY,
name VARCHAR(100) NOT NULL UNIQUE,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE food_inventory (
food_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NOT NULL,
category_id INT NOT NULL,
name VARCHAR(255) NOT NULL,
weight_unit VARCHAR(50) NOT NULL,
quantity INT NOT NULL DEFAULT 1,
purchase_date DATE NOT NULL,
expiry_date DATE NOT NULL,
status ENUM('Available', 'Consumed', 'Wasted', 'Expired') DEFAULT 'Available',
image_file VARCHAR(255) DEFAULT 'foodsample.jpg',
created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE RESTRICT
);

CREATE TABLE waste_logs (
log_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NOT NULL,
food_id INT NOT NULL,
action ENUM('Consumed', 'Wasted', 'Expired') NOT NULL,
quantity_affected INT NOT NULL,
logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
FOREIGN KEY (food_id) REFERENCES food_inventory(food_id) ON DELETE CASCADE
);

CREATE TABLE ai_recommendations (
recommendation_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NOT NULL,
insight_type ENUM('recipe', 'portion_control', 'buying_habit', 'behavioral') NOT NULL,
title VARCHAR(255) NOT NULL,
content_data JSON NOT NULL,
is_saved BOOLEAN DEFAULT FALSE,
is_dismissed BOOLEAN DEFAULT FALSE,
generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE support_tickets (
ticket_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT DEFAULT NULL,
guest_name VARCHAR(255) DEFAULT NULL,
guest_email VARCHAR(255) DEFAULT NULL,
subject VARCHAR(255) NOT NULL,
message TEXT NOT NULL,
attachment VARCHAR(255) DEFAULT NULL,
status ENUM('Open', 'Pending', 'Resolved') DEFAULT 'Pending',
created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE feedbacks (
feedback_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT DEFAULT NULL,
rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);

CREATE TABLE articles (
article_id INT AUTO_INCREMENT PRIMARY KEY,
admin_id INT NOT NULL,
title VARCHAR(255) NOT NULL,
category VARCHAR(100) NOT NULL,
content TEXT NOT NULL,
status ENUM('Draft', 'Published') DEFAULT 'Draft',
published_at DATETIME DEFAULT NULL,
FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE daily_tips (
tip_id INT AUTO_INCREMENT PRIMARY KEY,
admin_id INT NOT NULL,
title VARCHAR(255) NOT NULL,
description TEXT NOT NULL,
created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE announcements (
announcement_id INT AUTO_INCREMENT PRIMARY KEY,
admin_id INT NOT NULL,
subject VARCHAR(255) NOT NULL,
type ENUM('Standard Announcement', 'Broadcast Alert') NOT NULL,
message TEXT NOT NULL,
status ENUM('Draft', 'Published') DEFAULT 'Published',
sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (admin_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE audit_logs (
audit_id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NOT NULL,
action_details VARCHAR(255) NOT NULL,
timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE TABLE system_settings (
setting_id INT AUTO_INCREMENT PRIMARY KEY,
setting_key VARCHAR(100) NOT NULL UNIQUE,
setting_value TEXT NOT NULL,
updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE user_announcements (
id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NOT NULL,
announcement_id INT NOT NULL,
is_read BOOLEAN DEFAULT FALSE,
is_deleted BOOLEAN DEFAULT FALSE,
FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id) ON DELETE CASCADE
);

=== ALTER ===

ALTER TABLE announcements
ADD COLUMN status ENUM('Draft', 'Published') DEFAULT 'Published' AFTER message;

ALTER TABLE users ADD COLUMN reset_code VARCHAR(6) DEFAULT NULL;
ALTER TABLE users ADD COLUMN reset_expiry DATETIME DEFAULT NULL;

ALTER TABLE food_inventory ADD COLUMN image_file VARCHAR(255) DEFAULT 'foodsample.jpg';

ALTER TABLE support_tickets ADD COLUMN attachment VARCHAR(255) DEFAULT NULL;
