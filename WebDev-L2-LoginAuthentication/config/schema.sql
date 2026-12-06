-- SecureGate Database Schema
-- Run this script in MySQL before starting the application.

CREATE DATABASE IF NOT EXISTS securegate_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE securegate_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
