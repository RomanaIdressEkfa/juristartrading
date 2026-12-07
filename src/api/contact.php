<?php
/**
 * Contact form handler for juristartrading.com (runs on the Hostnin cPanel server).
 * Sends the enquiry to the company inbox with PHP mail().
 *
 * - JavaScript forms post with fetch() and get JSON back.
 * - Without JavaScript the form posts normally and the visitor is redirected
 *   back to the contact page with ?sent=1 or ?error=1.
 */

$TO        = 'info@juristartrading.com';
$FROM      = 'info@juristartrading.com';      // must be an address on this domain for good delivery
$FROM_NAME = 'Juri Star Trading Website';

$isAjax = isset($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'fetch';

function finish($ok, $code, $isAjax) {
    if ($isAjax) {
        http_response_code($ok ? 200 : $code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok]);
        exit;
    }
    $lang = (isset($_POST['lang']) && $_POST['lang'] === 'ar') ? '/ar' : '';
    header('Location: ' . $lang . '/contact/?' . ($ok ? 'sent=1' : 'error=1') . '#message');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: /contact/');
    exit;
}

// Spam traps: hidden field must stay empty, and a person needs at least 3 seconds to fill the form
if (!empty($_POST['company'])) finish(true, 200, $isAjax);
$started = isset($_POST['t']) ? (int) $_POST['t'] : 0;
if ($started > 0 && (time() - $started) < 3) finish(true, 200, $isAjax);

$clean = function ($key, $max) {
    $v = isset($_POST[$key]) ? trim((string) $_POST[$key]) : '';
    $v = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $v);   // no header injection
    return mb_substr(strip_tags($v), 0, $max);
};

$name    = $clean('name', 100);
$phone   = $clean('phone', 40);
$email   = $clean('email', 120);
$service = $clean('service', 120);
$area    = $clean('area', 80);
$message = isset($_POST['message']) ? mb_substr(trim(strip_tags((string) $_POST['message'])), 0, 3000) : '';
$page    = $clean('page', 300);

if ($name === '' || !preg_match('/^[0-9+\-\s()]{7,}$/', $phone)) finish(false, 422, $isAjax);
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) $email = '';

$subject = 'Website enquiry' . ($service !== '' ? ': ' . $service : '') . ' - ' . $name;

$lines = [
    'New enquiry from juristartrading.com',
    '',
    'Name:    ' . $name,
    'Phone:   ' . $phone,
];
if ($email !== '')   $lines[] = 'Email:   ' . $email;
if ($service !== '') $lines[] = 'Service: ' . $service;
if ($area !== '')    $lines[] = 'Area:    ' . $area;
$lines[] = '';
$lines[] = 'Message:';
$lines[] = $message !== '' ? $message : '(no message)';
$lines[] = '';
$lines[] = '---';
if ($page !== '') $lines[] = 'Sent from: ' . $page;
$lines[] = 'Time: ' . gmdate('Y-m-d H:i') . ' UTC';
$lines[] = 'Reply on WhatsApp: https://wa.me/' . preg_replace('/\D+/', '', $phone);

$headers = [
    'From: ' . $FROM_NAME . ' <' . $FROM . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
];
// No Reply-To header on purpose: the Hostnin spam filter sends any enquiry that has one to Junk
// (tested 2026-12-07). The visitor's email is in the message body instead.

$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
$sent = @mail($TO, $encodedSubject, implode("\r\n", $lines), implode("\r\n", $headers), '-f' . $FROM);

finish($sent, 500, $isAjax);
