<?php
/**
 * Integrity Plumbing — Centralized Configuration
 */

// OpenAI API Key (replace with actual key when deploying)
define('OPENAI_API_KEY', '');

// Company Info
define('COMPANY_NAME', 'Integrity Plumbing');
define('COMPANY_PHONE', '(918) 955-4160');
define('COMPANY_EMAIL', 'integrityplumbingdc@me.com');
define('COMPANY_ADDRESS', '17713 E 92nd St N, Owasso, OK 74055');

// SMTP Configuration
define('SMTP_HOST', '');           // e.g. smtp.gmail.com, mail.yourdomain.com
define('SMTP_PORT', 587);          // 587 for TLS, 465 for SSL
define('SMTP_USERNAME', '');       // your SMTP login (usually email address)
define('SMTP_PASSWORD', '');       // your SMTP password or app password
define('SMTP_FROM_EMAIL', 'noreply@integrityplumbingok.com');
define('SMTP_FROM_NAME', 'Integrity Plumbing');
define('SMTP_ENCRYPTION', 'tls');  // 'tls' or 'ssl'

// Rate Limiting
define('RATE_LIMIT_MAX', 20);          // Max requests per window
define('RATE_LIMIT_WINDOW', 3600);     // Window in seconds (1 hour)
define('RATE_LIMIT_DIR', __DIR__ . '/../.rate_limits/');

// Error Reporting — suppress display, log to server
ini_set('display_errors', '0');
error_reporting(E_ALL);
ini_set('log_errors', '1');

// Blog Settings
define('BLOG_POSTS_DIR', __DIR__ . '/../blog/posts/');
define('BLOG_BASE_URL', '/blog/');
