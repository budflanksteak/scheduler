<?php
/**
 * PACS Request Logger
 *
 * Drop this file into your XAMPP htdocs directory.
 * Access via: http://localhost/pacs_logger.php?param1=value1&param2=value2
 *
 * Logs are written to: C:/xampp/htdocs/logs/pacs_requests.log
 */

// --- Configuration ---
define('LOG_DIR',  __DIR__ . '/logs');
define('LOG_FILE', LOG_DIR . '/pacs_requests.log');
define('MAX_LOG_SIZE_MB', 10);   // Rotate log when it exceeds this size
define('RETURN_JSON_RESPONSE', true); // Set false to return plain text

// ---------------------

// Ensure log directory exists
if (!is_dir(LOG_DIR)) {
    mkdir(LOG_DIR, 0755, true);
}

// Rotate log if it has grown too large
if (file_exists(LOG_FILE) && filesize(LOG_FILE) > MAX_LOG_SIZE_MB * 1024 * 1024) {
    $rotated = LOG_DIR . '/pacs_requests_' . date('Ymd_His') . '.log';
    rename(LOG_FILE, $rotated);
}

// ---- Collect request data ----

$timestamp      = date('Y-m-d H:i:s');
$remote_ip      = $_SERVER['REMOTE_ADDR']        ?? 'unknown';
$remote_port    = $_SERVER['REMOTE_PORT']         ?? 'unknown';
$method         = $_SERVER['REQUEST_METHOD']      ?? 'unknown';
$request_uri    = $_SERVER['REQUEST_URI']         ?? 'unknown';
$query_string   = $_SERVER['QUERY_STRING']        ?? '';
$script_name    = $_SERVER['SCRIPT_NAME']         ?? '';
$http_host      = $_SERVER['HTTP_HOST']           ?? 'unknown';
$user_agent     = $_SERVER['HTTP_USER_AGENT']     ?? 'unknown';
$content_type   = $_SERVER['CONTENT_TYPE']        ?? '';

// Reconstruct full URL
$scheme      = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$full_url    = $scheme . '://' . $http_host . $request_uri;

// GET parameters (sanitized for logging — values not modified for response)
$get_params = [];
foreach ($_GET as $key => $value) {
    $get_params[htmlspecialchars($key, ENT_QUOTES)] = is_array($value)
        ? array_map('htmlspecialchars', $value)
        : htmlspecialchars($value, ENT_QUOTES);
}

// POST parameters (if any)
$post_params = [];
foreach ($_POST as $key => $value) {
    $post_params[htmlspecialchars($key, ENT_QUOTES)] = is_array($value)
        ? array_map('htmlspecialchars', $value)
        : htmlspecialchars($value, ENT_QUOTES);
}

// Raw request body (useful for HL7, JSON, or XML payloads)
$raw_body = file_get_contents('php://input');
$raw_body_display = ($raw_body !== '') ? $raw_body : '(empty)';

// Selected HTTP headers
$headers_of_interest = [
    'HTTP_ACCEPT',
    'HTTP_ACCEPT_ENCODING',
    'HTTP_ACCEPT_LANGUAGE',
    'HTTP_CONNECTION',
    'HTTP_REFERER',
    'HTTP_X_FORWARDED_FOR',
    'HTTP_X_REAL_IP',
    'HTTP_AUTHORIZATION',   // masked below
];
$captured_headers = [];
foreach ($headers_of_interest as $h) {
    if (!empty($_SERVER[$h])) {
        // Mask authorization value
        $val = ($h === 'HTTP_AUTHORIZATION')
            ? preg_replace('/(?<=\s).+/', '***MASKED***', $_SERVER[$h])
            : $_SERVER[$h];
        $captured_headers[str_replace('HTTP_', '', $h)] = $val;
    }
}

// ---- Format log entry ----

$separator = str_repeat('-', 80);

$log_entry  = "\n" . $separator . "\n";
$log_entry .= "[{$timestamp}]  {$method}  {$full_url}\n";
$log_entry .= $separator . "\n";
$log_entry .= "  Remote IP/Port : {$remote_ip}:{$remote_port}\n";
$log_entry .= "  Host           : {$http_host}\n";
$log_entry .= "  Script         : {$script_name}\n";
$log_entry .= "  User-Agent     : {$user_agent}\n";
$log_entry .= "  Content-Type   : " . ($content_type ?: '(none)') . "\n";

$log_entry .= "\n  -- Full URI --\n";
$log_entry .= "  {$full_url}\n";

$log_entry .= "\n  -- Raw Query String --\n";
$log_entry .= "  " . ($query_string ?: '(none)') . "\n";

$log_entry .= "\n  -- GET Parameters (" . count($get_params) . ") --\n";
if (!empty($get_params)) {
    foreach ($get_params as $k => $v) {
        $display_v = is_array($v) ? implode(', ', $v) : $v;
        $log_entry .= "    {$k} = {$display_v}\n";
    }
} else {
    $log_entry .= "    (none)\n";
}

$log_entry .= "\n  -- POST Parameters (" . count($post_params) . ") --\n";
if (!empty($post_params)) {
    foreach ($post_params as $k => $v) {
        $display_v = is_array($v) ? implode(', ', $v) : $v;
        $log_entry .= "    {$k} = {$display_v}\n";
    }
} else {
    $log_entry .= "    (none)\n";
}

$log_entry .= "\n  -- Raw Body --\n";
// Indent multi-line body
$indented_body = '    ' . str_replace("\n", "\n    ", $raw_body_display);
$log_entry .= $indented_body . "\n";

if (!empty($captured_headers)) {
    $log_entry .= "\n  -- Notable HTTP Headers --\n";
    foreach ($captured_headers as $k => $v) {
        $log_entry .= "    {$k}: {$v}\n";
    }
}

$log_entry .= $separator . "\n";

// ---- Write to log file ----

$write_ok = file_put_contents(LOG_FILE, $log_entry, FILE_APPEND | LOCK_EX);

// ---- Send response ----

if (RETURN_JSON_RESPONSE) {
    header('Content-Type: application/json');
    echo json_encode([
        'status'    => 'logged',
        'timestamp' => $timestamp,
        'logged_to' => LOG_FILE,
        'write_ok'  => ($write_ok !== false),
        'method'    => $method,
        'uri'       => $request_uri,
        'get_count' => count($get_params),
        'get_params'=> $get_params,
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
} else {
    header('Content-Type: text/plain');
    echo "PACS Logger: request received and logged at {$timestamp}\n";
    echo "Log file: " . LOG_FILE . "\n";
    echo "Parameters received: " . count($get_params) . "\n";
}
