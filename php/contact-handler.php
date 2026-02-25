<?php
/**
 * Integrity Plumbing — Contact Form Handler
 * Processes form submissions, validates, sends emails via SMTP
 */

header('Content-Type: application/json');

// Only allow POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// Origin validation (CSRF protection) and rate limiting
require_once __DIR__ . '/security.php';
validate_origin();
enforce_rate_limit(10, 300); // 10 submissions per 5 minutes

// Sanitize input
function sanitize($input) {
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

// Validate required fields
$name = sanitize($_POST['name'] ?? '');
$phone = sanitize($_POST['phone'] ?? '');
$email = filter_var(trim($_POST['email'] ?? ''), FILTER_VALIDATE_EMAIL);
if ($email === false) $email = '';
$service_type = sanitize($_POST['service_type'] ?? '');
$sub_service = sanitize($_POST['sub_service'] ?? '');
$description = sanitize($_POST['description'] ?? '');
$urgency = sanitize($_POST['urgency'] ?? 'not-urgent');
$best_time = sanitize($_POST['best_time'] ?? '');
$contact_method = sanitize($_POST['contact_method'] ?? 'call');

if (empty($name) || empty($phone)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Name and phone are required']);
    exit;
}

// Validate phone (at least 10 digits)
$phone_digits = preg_replace('/\D/', '', $phone);
if (strlen($phone_digits) < 10) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid phone number']);
    exit;
}

// Collect adaptive question answers
$adaptive_answers = [];
$adaptive_fields = ['drain_type', 'drain_duration', 'wh_action', 'wh_type', 'wh_age',
                    'leak_location', 'leak_active', 'gas_type', 'gas_smell',
                    'remodel_area', 'remodel_type', 'other_service'];

foreach ($adaptive_fields as $field) {
    if (!empty($_POST[$field])) {
        $adaptive_answers[$field] = sanitize($_POST[$field]);
    }
}

// Format urgency for display
$urgency_labels = [
    'not-urgent' => 'Not Urgent',
    'soon' => 'Soon (1-2 days)',
    'asap' => 'ASAP'
];
$urgency_display = $urgency_labels[$urgency] ?? $urgency;

// Build email body
$email_body = "NEW LEAD — Integrity Plumbing Website\n";
$email_body .= "========================================\n\n";
$email_body .= "Name: {$name}\n";
$email_body .= "Phone: {$phone}\n";
$email_body .= "Email: {$email}\n\n";
$email_body .= "Service: {$service_type}\n";
if (!empty($sub_service)) {
    $email_body .= "Sub-Service: {$sub_service}\n";
}
$email_body .= "Urgency: {$urgency_display}\n";
$email_body .= "Best Time: {$best_time}\n";
$email_body .= "Preferred Contact: {$contact_method}\n\n";

if (!empty($adaptive_answers)) {
    $email_body .= "Details:\n";
    foreach ($adaptive_answers as $key => $value) {
        $label = ucwords(str_replace('_', ' ', $key));
        $email_body .= "  {$label}: {$value}\n";
    }
    $email_body .= "\n";
}

if (!empty($description)) {
    $email_body .= "Description:\n{$description}\n\n";
}

$email_body .= "========================================\n";
$email_body .= "Submitted: " . date('Y-m-d H:i:s') . "\n";

// Send notification to Don
require_once 'send-email.php';

$notification_sent = send_email(
    COMPANY_EMAIL,
    "New Lead: {$service_type} — {$name}" . ($urgency === 'asap' ? ' [URGENT]' : ''),
    $email_body,
    $email  // reply-to = customer email
);

// Send confirmation to customer (if email provided)
if (!empty($email)) {
    $confirmation_body = "Hi {$name},\n\n";
    $confirmation_body .= "Thank you for contacting Integrity Plumbing! We've received your request and Don will be in touch soon.\n\n";
    $confirmation_body .= "Your Request:\n";
    $confirmation_body .= "Service: {$service_type}\n";
    if (!empty($sub_service)) {
        $confirmation_body .= "Specific Service: {$sub_service}\n";
    }
    if (!empty($description)) {
        $confirmation_body .= "Description: {$description}\n";
    }
    $confirmation_body .= "\nIf this is urgent, please call us directly at (918) 955-4160.\n\n";
    $confirmation_body .= "Thank you for choosing Integrity Plumbing!\n";
    $confirmation_body .= "— Don Chambers & Team\n";

    send_email(
        $email,
        "We Got Your Request — Integrity Plumbing",
        $confirmation_body
    );
}

echo json_encode([
    'success' => $notification_sent,
    'message' => $notification_sent ? 'Form submitted successfully' : 'Submission received but email delivery issue'
]);
