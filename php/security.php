<?php
/**
 * Integrity Plumbing — Shared Security Utilities
 * Origin validation & rate limiting for all POST endpoints
 */

require_once __DIR__ . '/config.php';

/**
 * Validate that the request Origin matches the expected domain.
 * Acts as CSRF protection for AJAX endpoints.
 */
function validate_origin() {
    $allowed = [
        'https://integrityplumbingok.com',
        'https://www.integrityplumbingok.com',
        'http://localhost',
        'http://127.0.0.1'
    ];

    // Check Origin header first, fall back to Referer
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (empty($origin)) {
        $referer = $_SERVER['HTTP_REFERER'] ?? '';
        if (!empty($referer)) {
            $parsed = parse_url($referer);
            $origin = ($parsed['scheme'] ?? '') . '://' . ($parsed['host'] ?? '');
            if (!empty($parsed['port'])) {
                $origin .= ':' . $parsed['port'];
            }
        }
    }

    // In production, enforce origin check. Allow empty origin for same-origin
    // form submissions (some browsers don't send Origin on same-origin POSTs)
    if (!empty($origin)) {
        // Also allow localhost with any port for development
        $is_localhost = preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin);
        if (!$is_localhost && !in_array($origin, $allowed)) {
            http_response_code(403);
            echo json_encode(['success' => false, 'error' => 'Forbidden']);
            exit;
        }
    }
}

/**
 * Rate-limit by IP address.
 * @param int $max_requests  Max requests allowed in the window
 * @param int $window_seconds  Time window in seconds
 * @return bool  True if allowed, false if rate-limited
 */
function check_rate_limit($max_requests = null, $window_seconds = null) {
    $max_requests = $max_requests ?? RATE_LIMIT_MAX;
    $window_seconds = $window_seconds ?? RATE_LIMIT_WINDOW;

    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $ip_hash = md5($ip);

    if (!is_dir(RATE_LIMIT_DIR)) {
        if (!mkdir(RATE_LIMIT_DIR, 0755, true)) {
            error_log('Failed to create rate limit directory: ' . RATE_LIMIT_DIR);
            return true; // Fail open if directory can't be created
        }
    }

    $file = RATE_LIMIT_DIR . $ip_hash . '.json';

    if (file_exists($file)) {
        $data = json_decode(file_get_contents($file), true);
        if (!is_array($data)) {
            $data = ['requests' => []];
        }
        $now = time();

        // Clean old entries
        $data['requests'] = array_values(array_filter($data['requests'], function($ts) use ($now, $window_seconds) {
            return ($now - $ts) < $window_seconds;
        }));

        if (count($data['requests']) >= $max_requests) {
            return false;
        }

        $data['requests'][] = $now;
    } else {
        $data = ['requests' => [time()]];
    }

    file_put_contents($file, json_encode($data));
    return true;
}

/**
 * Enforce rate limit — returns 429 and exits if exceeded.
 */
function enforce_rate_limit($max_requests = null, $window_seconds = null) {
    if (!check_rate_limit($max_requests, $window_seconds)) {
        http_response_code(429);
        echo json_encode(['success' => false, 'error' => 'Too many requests. Please try again later.']);
        exit;
    }
}
