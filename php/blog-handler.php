<?php
/**
 * Integrity Plumbing — Blog Post Handler
 * Routes clean blog URLs to the correct post file
 */

require_once __DIR__ . '/config.php';

$slug = isset($_GET['slug']) ? preg_replace('/[^a-z0-9-]/', '', $_GET['slug']) : '';

// Limit slug length
$slug = substr($slug, 0, 100);

if (empty($slug)) {
    header('Location: /blog/');
    exit;
}

$post_file = BLOG_POSTS_DIR . $slug . '.html';

// Validate the resolved path stays within the posts directory
$real_path = realpath($post_file);
$allowed_dir = realpath(BLOG_POSTS_DIR);

if ($real_path === false || $allowed_dir === false || strpos($real_path, $allowed_dir) !== 0) {
    http_response_code(404);
    header('Content-Type: text/html; charset=UTF-8');
    echo '<!DOCTYPE html><html><head><title>Post Not Found</title>';
    echo '<link rel="stylesheet" href="/css/style.css"></head>';
    echo '<body><main class="section-padding"><div class="container" style="text-align:center;">';
    echo '<h1>Post Not Found</h1>';
    echo '<p>The blog post you\'re looking for doesn\'t exist.</p>';
    echo '<a href="/blog/" class="btn btn-primary">Back to Blog</a>';
    echo '</div></main></body></html>';
    exit;
}

header('Content-Type: text/html; charset=UTF-8');
readfile($real_path);
