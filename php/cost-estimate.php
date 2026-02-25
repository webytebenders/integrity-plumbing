<?php
/**
 * Integrity Plumbing — Cost Estimate Logger
 * Optional server-side logging of cost estimate requests
 */

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Origin validation (CSRF protection) and rate limiting
require_once __DIR__ . '/security.php';
validate_origin();
enforce_rate_limit(30, 300); // 30 estimates per 5 minutes

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid request']);
    exit;
}

$log_entry = [
    'timestamp' => date('Y-m-d H:i:s'),
    'service' => htmlspecialchars($data['service'] ?? ''),
    'urgency' => htmlspecialchars($data['urgency'] ?? ''),
    'property' => htmlspecialchars($data['property'] ?? ''),
    'ip' => md5($_SERVER['REMOTE_ADDR'] ?? 'unknown')
];

// Log to file (optional analytics)
$log_file = __DIR__ . '/../.logs/estimates.log';
$log_dir = dirname($log_file);
if (!is_dir($log_dir)) {
    if (!mkdir($log_dir, 0755, true)) {
        error_log('Failed to create log directory: ' . $log_dir);
    }
}
if (file_put_contents($log_file, json_encode($log_entry) . "\n", FILE_APPEND | LOCK_EX) === false) {
    error_log('Failed to write to estimates log: ' . $log_file);
}

echo json_encode(['success' => true]);
