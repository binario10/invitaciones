<?php
require_once __DIR__ . '/config.php';

$slug = sanitizeSlug($_GET['slug'] ?? '');
if (!$slug) {
    http_response_code(400);
    echo 'Evento no especificado';
    exit;
}

$baseDir = getEventosBaseDir();
$configFile = $baseDir . DIRECTORY_SEPARATOR . $slug . DIRECTORY_SEPARATOR . 'config.json';
if (!file_exists($configFile)) {
    http_response_code(404);
    echo 'Evento no encontrado';
    exit;
}

$event = json_decode(file_get_contents($configFile), true) ?: [];
$hero = $event['hero'] ?? [];
$dateISO = $hero['dateISO'] ?? date('c');

try {
    $startDt = new DateTime($dateISO);
} catch (Exception $e) {
    $startDt = new DateTime();
}
$endDt = (clone $startDt)->modify('+4 hours');

$primary = trim((string)($hero['primaryName'] ?? ''));
$connector = trim((string)($hero['connector'] ?? ''));
$secondary = trim((string)($hero['secondaryName'] ?? ''));
$names = trim(implode(' ', array_filter([$primary, $connector, $secondary])));

$rawTag = trim(str_replace(['¡', '!', '¿', '?'], '', (string)($hero['tag'] ?? '')));
$eventType = strtolower((string)($event['eventType'] ?? ''));

$eventLabel = '';
if (preg_match('/xv|quince/i', $rawTag) || $eventType === 'xv') {
    $eventLabel = 'XV Años';
} elseif (preg_match('/boda|casamos|matrimonio/i', $rawTag) || $eventType === 'wedding') {
    $eventLabel = 'Boda';
} elseif (preg_match('/bautizo/i', $rawTag) || $eventType === 'baptism') {
    $eventLabel = 'Bautizo';
} elseif (preg_match('/graduaci[oó]n/i', $rawTag) || $eventType === 'graduation') {
    $eventLabel = 'Graduación';
} elseif (preg_match('/baby/i', $rawTag) || $eventType === 'babyshower') {
    $eventLabel = 'Baby Shower';
} elseif ($rawTag !== '') {
    $eventLabel = $rawTag;
}

if ($eventLabel !== '' && $names !== '') {
    $title = $eventLabel . ' de ' . $names;
} elseif ($names !== '') {
    $title = $names;
} elseif (trim((string)($event['pageTitle'] ?? '')) !== '') {
    $title = trim((string)$event['pageTitle']);
} else {
    $title = 'Evento Especial';
}

$location = '';
$descLines = [];
if (!empty($event['quote']['enabled']) && !empty($event['quote']['text'])) {
    $descLines[] = $event['quote']['text'];
    $descLines[] = '';
}

$acts = array_values(array_filter($event['events'] ?? [], function ($ev) {
    return ($ev['enabled'] ?? true) !== false;
}));

if (!empty($acts)) {
    $first = $acts[0];
    $location = trim(($first['venue'] ?? '') . (!empty($first['address']) ? ' - ' . $first['address'] : ''));
    $descLines[] = 'ITINERARIO:';
    foreach ($acts as $act) {
        $descLines[] = '• ' . ($act['type'] ?? 'Evento') . ' (' . ($act['time'] ?? '') . '): ' . ($act['venue'] ?? '') . (!empty($act['address']) ? ' - ' . $act['address'] : '');
        if (!empty($act['mapUrl'])) {
            $descLines[] = '  Ubicación GPS: ' . $act['mapUrl'];
        }
    }
    $descLines[] = '';
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'invite.uberreyes.com';
$inviteUrl = $scheme . '://' . $host . '/' . $slug;
$descLines[] = 'Invitación digital: ' . $inviteUrl;

$escapeIcs = function ($str) {
    $s = str_replace('\', '\\', (string)$str);
    $s = str_replace(';', '\;', $s);
    $s = str_replace(',', '\,', $s);
    $s = preg_replace("/\r?\n/", '\n', $s);
    return $s;
};

$uid = $slug . '-' . $startDt->format('YmdHis') . '@invite.uberreyes.com';
$dtStamp = gmdate('Ymd\THis\Z');
$dtStart = $startDt->format('Ymd\THis');
$dtEnd   = $endDt->format('Ymd\THis');

$ics = implode("
", array_filter([
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Uber Reyes Invitaciones Digitales//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' . $uid,
    'DTSTAMP:' . $dtStamp,
    'DTSTART:' . $dtStart,
    'DTEND:' . $dtEnd,
    'SUMMARY:' . $escapeIcs($title),
    $location !== '' ? 'LOCATION:' . $escapeIcs($location) : null,
    'DESCRIPTION:' . $escapeIcs(implode("
", $descLines)),
    'URL:' . $inviteUrl,
    'END:VEVENT',
    'END:VCALENDAR',
]));

header('Content-Type: text/calendar; charset=utf-8');
header('Content-Disposition: inline; filename="' . $slug . '.ics"');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
echo $ics;
exit;
