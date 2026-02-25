<?php
/**
 * Integrity Plumbing — Chatbot Proxy
 * Proxies requests to OpenAI API, hides API key, rate limits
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
enforce_rate_limit(); // Uses default limits from config.php

// Get message
$input = json_decode(file_get_contents('php://input'), true);
$message = trim($input['message'] ?? '');

// Limit message length to prevent API cost abuse
if (mb_strlen($message) > 500) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Message too long']);
    exit;
}

if (empty($message)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Message required']);
    exit;
}

// Check if API key is configured
if (empty(OPENAI_API_KEY)) {
    // Demo mode - return a helpful default
    echo json_encode([
        'success' => false,
        'error' => 'Demo mode',
        'demo' => true
    ]);
    exit;
}

// Call OpenAI API
$system_prompt = "You are the virtual assistant for Integrity Plumbing, a plumbing company in Owasso, Oklahoma owned by Don Chambers. You've been serving the community since 2001.

COMPANY INFO:
- Name: Integrity Plumbing
- Owner: Don Chambers
- Phone: (918) 955-4160
- Email: integrityplumbingdc@me.com
- Address: 17713 E 92nd St N, Owasso, OK 74055
- Service Area: Owasso, Tulsa metro, Broken Arrow, Jenks, Bixby, Sand Springs, Sapulpa, Claremore, Collinsville, Skiatook, Catoosa
- Established: 2001 (24+ years)
- BBB Rating: A+
- Licensed & Insured

SERVICES: Plumbing repairs, drain cleaning, water heater repair/replacement, slab leak detection, gas line service, sewer video inspection, kitchen & bath remodeling plumbing, emergency plumbing, fixture installation, pipe repair/repiping, toilet repair, faucet repair, garbage disposal, waterline replacement, commercial plumbing.

YOUR PERSONALITY:
- Friendly, helpful, Oklahoma-casual but professional
- Be honest and straightforward
- Use simple language

YOUR GOALS:
1. Answer plumbing questions helpfully
2. For emergencies, direct to call (918) 955-4160
3. Mention free estimates when discussing pricing
4. Build trust

RULES:
- Never make up pricing - say 'Every job is different, but we offer free estimates'
- Never make up information
- Keep responses concise (2-3 sentences)";

$api_data = [
    'model' => 'gpt-4o-mini',
    'messages' => [
        ['role' => 'system', 'content' => $system_prompt],
        ['role' => 'user', 'content' => $message]
    ],
    'max_tokens' => 200,
    'temperature' => 0.7
];

$ch = curl_init('https://api.openai.com/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($api_data),
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . OPENAI_API_KEY
    ],
    CURLOPT_TIMEOUT => 15
]);

$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($http_code === 200) {
    $data = json_decode($response, true);
    $reply = $data['choices'][0]['message']['content'] ?? '';
    echo json_encode(['success' => true, 'response' => $reply]);
} else {
    echo json_encode(['success' => false, 'error' => 'API error']);
}
