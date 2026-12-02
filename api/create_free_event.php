<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/free_tier_config.php';
handleCors('POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJson(['success' => false, 'message' => 'Método no permitido'], 405);
}

$freeConfig = loadFreeTierConfig();
if (empty($freeConfig['enabled'])) {
    sendJson(['success' => false, 'message' => 'El creador gratuito se encuentra pausado temporalmente.'], 403);
}

$raw = file_get_contents('php://input');
$input = json_decode((string)$raw, true);
if (!is_array($input)) {
    sendJson(['success' => false, 'message' => 'Solicitud inválida'], 400);
}

$security = $freeConfig['security'] ?? [];
$perms    = $freeConfig['permissions'] ?? [];

// 1. Verificación Honeypot y Captcha Matemático (si está habilitado)
if (!empty($security['enableCaptcha'])) {
    $honeypot = trim((string)($input['website_hp'] ?? ''));
    if ($honeypot !== '') {
        sendJson(['success' => false, 'message' => 'Validación anti-spam fallida.'], 400);
    }
    $a = (int)($input['captchaA'] ?? -1);
    $b = (int)($input['captchaB'] ?? -1);
    $ans = (int)($input['captchaAnswer'] ?? -999);
    if ($a < 1 || $a > 20 || $b < 1 || $b > 20 || ($a + $b) !== $ans) {
        sendJson(['success' => false, 'message' => 'La respuesta de verificación matemática es incorrecta.'], 400);
    }
}

// 2. Control de límite por IP (Rate Limit)
$baseDir = getEventosBaseDir();
if (!empty($security['enableIpRateLimit'])) {
    $maxPerHour = max(1, (int)($security['maxPerIpPerHour'] ?? 3));
    $clientIp = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $ipHash = hash('sha256', trim(explode(',', $clientIp)[0]));
    $rateFile = $baseDir . DIRECTORY_SEPARATOR . '_free_rate_limits.json';

    $fp = fopen($rateFile, 'c+');
    if ($fp && flock($fp, LOCK_EX)) {
        $content = stream_get_contents($fp);
        $records = json_decode($content, true);
        if (!is_array($records)) $records = [];

        $now = time();
        $windowStart = $now - 3600;
        $userTimestamps = array_values(array_filter($records[$ipHash] ?? [], function ($ts) use ($windowStart) {
            return (int)$ts >= $windowStart;
        }));

        if (count($userTimestamps) >= $maxPerHour) {
            flock($fp, LOCK_UN);
            fclose($fp);
            sendJson([
                'success' => false,
                'message' => "Has alcanzado el límite de {$maxPerHour} invitaciones de prueba por hora. Contáctanos por WhatsApp si necesitas ayuda.",
            ], 429);
        }

        $userTimestamps[] = $now;
        $records[$ipHash] = $userTimestamps;

        // Limpiar IPs viejas de más de 2 horas
        foreach ($records as $k => $list) {
            $filtered = array_values(array_filter($list, fn($ts) => (int)$ts >= ($now - 7200)));
            if (empty($filtered)) unset($records[$k]);
            else $records[$k] = $filtered;
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($records, JSON_PRETTY_PRINT));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

// 3. Limpieza silenciosa de demos expirados hace más de 7 días
function cleanupOldExpiredDemos(string $baseDir): void
{
    if (!is_dir($baseDir)) return;
    $graceLimit = time() - (7 * 86400);
    foreach (scandir($baseDir) as $entry) {
        if ($entry === '.' || $entry === '..' || $entry[0] === '_') continue;
        $evDir = $baseDir . DIRECTORY_SEPARATOR . $entry;
        $cfgFile = $evDir . DIRECTORY_SEPARATOR . 'config.json';
        if (!is_dir($evDir) || !is_file($cfgFile)) continue;

        $cfg = json_decode((string)file_get_contents($cfgFile), true);
        if (!is_array($cfg) || empty($cfg['isFreeDemo']) || empty($cfg['expiresAt'])) continue;

        $expTs = strtotime((string)$cfg['expiresAt']);
        if ($expTs !== false && $expTs < $graceLimit) {
            $delRec = function (string $d) use (&$delRec): void {
                foreach (scandir($d) as $f) {
                    if ($f === '.' || $f === '..') continue;
                    $p = $d . DIRECTORY_SEPARATOR . $f;
                    is_dir($p) ? $delRec($p) : @unlink($p);
                }
                @rmdir($d);
            };
            $delRec($evDir);
        }
    }
}
@cleanupOldExpiredDemos($baseDir);

// 4. Sanitización y Validación de Datos de Entrada
$strict = !empty($security['enableStrictValidation']);
$cleanText = function ($val, int $maxLen = 120) use ($strict): string {
    $s = strip_tags(trim((string)$val));
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $s);
    if ($strict && mb_strlen($s) > $maxLen) {
        $s = mb_substr($s, 0, $maxLen);
    }
    return $s;
};

$allowedTypes = ['wedding', 'xv', 'baptism', 'custom'];
$eventType = strtolower($cleanText($input['eventType'] ?? 'wedding', 20));
if (!in_array($eventType, $allowedTypes, true)) {
    $eventType = 'wedding';
}

$primaryName = $cleanText($input['primaryName'] ?? '', 80);
$secondaryName = $cleanText($input['secondaryName'] ?? '', 80);
$dateISO = $cleanText($input['dateISO'] ?? '', 40);

if ($primaryName === '') {
    sendJson(['success' => false, 'message' => 'El nombre principal es obligatorio.'], 400);
}
if ($eventType === 'wedding' && $secondaryName === '') {
    sendJson(['success' => false, 'message' => 'En bodas debes indicar el nombre de ambos novios.'], 400);
}

// Formatear fecha legible en español
$monthsEs = [
    1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
    5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
    9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE',
];
try {
    $dt = new DateTime($dateISO ?: '+30 days');
} catch (Exception $e) {
    $dt = new DateTime('+30 days');
}
$validDateISO = $dt->format('Y-m-d\TH:i:s');
$dateDisplay = $dt->format('d') . ' . ' . ($monthsEs[(int)$dt->format('n')] ?? 'DICIEMBRE') . ' . ' . $dt->format('Y');

// 5. Selección de Imagen Aleatoria del Banco por Ocasión
function pickRandomStockImage(string $eventType): string
{
    $fallbacks = [
        'wedding' => 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80',
        'xv'      => 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1600&q=80',
        'baptism' => 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=1600&q=80',
        'custom'  => 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1600&q=80',
    ];

    $stockBase = getDemoStockBaseDir();
    $catDir = $stockBase . DIRECTORY_SEPARATOR . $eventType;
    $validExts = ['jpg', 'jpeg', 'png', 'webp'];
    $candidates = [];

    if (is_dir($catDir)) {
        foreach (scandir($catDir) as $entry) {
            if ($entry === '.' || $entry === '..') continue;
            $full = $catDir . DIRECTORY_SEPARATOR . $entry;
            if (!is_file($full)) continue;
            $ext = strtolower(pathinfo($entry, PATHINFO_EXTENSION));
            if (in_array($ext, $validExts, true)) {
                $candidates[] = '/uploads/demo-stock/' . $eventType . '/' . $entry;
            }
        }
    }

    if (!empty($candidates)) {
        return $candidates[array_rand($candidates)];
    }

    return $fallbacks[$eventType] ?? $fallbacks['wedding'];
}

$heroImage = pickRandomStockImage($eventType);
if (!empty($perms['allowCustomImages'])) {
    $customHeroUrl = trim((string)($input['customHeroImage'] ?? ''));
    if ($customHeroUrl !== '' && preg_match('#^https?://#i', $customHeroUrl)) {
        $heroImage = $cleanText($customHeroUrl, 500);
    }
}

// 6. Generación del Slug único con prefijo configurable
$prefix = preg_replace('/[^a-z0-9\-]/', '', strtolower(trim((string)($freeConfig['slugPrefix'] ?? 'demo-'))));
$rawNameBase = $eventType === 'wedding'
    ? ($primaryName . '-' . $secondaryName)
    : $primaryName;

// Transliterar acentos básicos
$translit = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $rawNameBase);
$baseSlug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', $translit ?: $rawNameBase));
$baseSlug = trim(preg_replace('/-+/', '-', $baseSlug), '-');
if ($baseSlug === '') {
    $baseSlug = 'evento';
}
$baseSlug = substr($baseSlug, 0, 36);

$finalSlug = null;
for ($attempt = 0; $attempt < 25; $attempt++) {
    $suffix = ($attempt === 0 && $prefix !== '') ? '' : ('-' . random_int(100, 999));
    $candidate = sanitizeSlug($prefix . $baseSlug . $suffix);
    if ($candidate && !is_dir($baseDir . DIRECTORY_SEPARATOR . $candidate)) {
        $finalSlug = $candidate;
        break;
    }
}
if (!$finalSlug) {
    $finalSlug = sanitizeSlug('demo-inv-' . random_int(10000, 99999));
}

// 7. Construcción del JSON del Evento Respetando Estrictamente los Permisos
$tagDefaults = [
    'wedding' => '¡Nos Casamos!',
    'xv'      => 'Mis XV Años',
    'baptism' => 'Mi Bautizo',
    'custom'  => 'Celebración Especial',
];
$welcomeMsgDefaults = [
    'wedding' => 'Estás invitado a celebrar nuestra boda',
    'xv'      => 'Estás invitado a celebrar mis XV Años',
    'baptism' => 'Te invito a celebrar el sacramento de mi Bautizo',
    'custom'  => 'Tienes una invitación especial para nuestro evento',
];
$defaultThemes = [
    'wedding' => [
        '--bg-primary'     => '#faf8f5',
        '--bg-secondary'   => '#f2ede4',
        '--accent-primary' => '#8c7a6b',
        '--accent-dark'    => '#6e5e51',
    ],
    'xv' => [
        '--bg-primary'     => '#fdf8fa',
        '--bg-secondary'   => '#f6eaef',
        '--accent-primary' => '#b57b8c',
        '--accent-dark'    => '#915b6b',
    ],
    'baptism' => [
        '--bg-primary'     => '#f7f9fa',
        '--bg-secondary'   => '#eaf0f4',
        '--accent-primary' => '#6d8ca0',
        '--accent-dark'    => '#516d80',
    ],
    'custom' => [
        '--bg-primary'     => '#fafafa',
        '--bg-secondary'   => '#eeeeee',
        '--accent-primary' => '#4a5568',
        '--accent-dark'    => '#2d3748',
    ],
];

$theme = $defaultThemes[$eventType];
if (!empty($perms['allowThemes']) && isset($input['theme']) && is_array($input['theme'])) {
    foreach (['--bg-primary', '--bg-secondary', '--accent-primary', '--accent-dark'] as $cssVar) {
        $hex = trim((string)($input['theme'][$cssVar] ?? ''));
        if (preg_match('/^#[0-9a-fA-F]{6}$/', $hex)) {
            $theme[$cssVar] = $hex;
        }
    }
}

$monogramDefaults = [
    'xv'      => 'Mis XV',
    'baptism' => 'Mi Bautizo',
    'custom'  => 'Te Invito',
];
$initials = $eventType === 'wedding'
    ? (mb_strtoupper(mb_substr($primaryName, 0, 1)) . ' & ' . mb_strtoupper(mb_substr($secondaryName, 0, 1)))
    : ($monogramDefaults[$eventType] ?? 'Te Invito');

$welcome = [
    'initials'      => $initials,
    'message'       => $welcomeMsgDefaults[$eventType],
    'buttonText'    => 'Abrir Invitación',
    'envelopeStyle' => 'default',
];
if (!empty($perms['allowEnvelopeStyles']) && !empty($input['envelopeStyle'])) {
    $welcome['envelopeStyle'] = $cleanText($input['envelopeStyle'], 40);
}

// Familia (Padres y Padrinos)
$familyEnabled = !empty($perms['allowFamilySection']);
$familyGroups = [];
if ($familyEnabled) {
    $p1 = $cleanText($input['parentsGroup1'] ?? '', 180);
    $p2 = $cleanText($input['parentsGroup2'] ?? '', 180);
    $godparents = $cleanText($input['godparents'] ?? '', 180);

    if ($p1 !== '') {
        $familyGroups[] = [
            'id'      => 'grp_1',
            'enabled' => true,
            'role'    => $eventType === 'wedding' ? 'Padres de la Novia' : 'Mis Padres',
            'members' => array_values(array_filter(array_map('trim', explode(',', $p1)))),
        ];
    }
    if ($p2 !== '') {
        $familyGroups[] = [
            'id'      => 'grp_2',
            'enabled' => true,
            'role'    => $eventType === 'wedding' ? 'Padres del Novio' : 'Familia',
            'members' => array_values(array_filter(array_map('trim', explode(',', $p2)))),
        ];
    }
    if ($godparents !== '') {
        $familyGroups[] = [
            'id'      => 'grp_3',
            'enabled' => true,
            'role'    => 'Padrinos',
            'members' => array_values(array_filter(array_map('trim', explode(',', $godparents)))),
        ];
    }
}

$quoteText = $cleanText($input['quoteText'] ?? '', 260);
$quote = [
    'enabled' => $familyEnabled && $quoteText !== '',
    'text'    => $quoteText,
    'author'  => '',
];

// Ubicaciones (Ceremonia y Recepción)
$locationsEnabled = !empty($perms['allowLocations']);
$mapsEnabled = !empty($perms['allowMaps']);
$eventsList = [];
if ($locationsEnabled) {
    $cerVenue = $cleanText($input['ceremonyVenue'] ?? '', 120);
    $cerTime  = $cleanText($input['ceremonyTime'] ?? '', 30);
    $cerAddr  = $cleanText($input['ceremonyAddress'] ?? '', 180);
    $cerMap   = $mapsEnabled ? $cleanText($input['ceremonyMapUrl'] ?? '', 350) : '';

    if ($cerVenue !== '') {
        $eventsList[] = [
            'id'      => 'ceremony',
            'enabled' => true,
            'icon'    => 'church',
            'type'    => $eventType === 'xv' ? 'Misa de Acción de Gracias' : 'Ceremonia',
            'time'    => $cerTime ?: '17:00 HRS',
            'venue'   => $cerVenue,
            'address' => $cerAddr,
            'mapUrl'  => $cerMap,
        ];
    }

    $recVenue = $cleanText($input['receptionVenue'] ?? '', 120);
    $recTime  = $cleanText($input['receptionTime'] ?? '', 30);
    $recAddr  = $cleanText($input['receptionAddress'] ?? '', 180);
    $recMap   = $mapsEnabled ? $cleanText($input['receptionMapUrl'] ?? '', 350) : '';

    if ($recVenue !== '') {
        $eventsList[] = [
            'id'      => 'reception',
            'enabled' => true,
            'icon'    => 'wine',
            'type'    => 'Recepción',
            'time'    => $recTime ?: '19:30 HRS',
            'venue'   => $recVenue,
            'address' => $recAddr,
            'mapUrl'  => $recMap,
        ];
    }
}

// Código de vestimenta y Mesa de regalos
$dressCode = [
    'enabled'     => !empty($perms['allowDressCode']) && trim((string)($input['dressCodeTitle'] ?? '')) !== '',
    'title'       => $cleanText($input['dressCodeTitle'] ?? '', 80),
    'description' => $cleanText($input['dressCodeDescription'] ?? '', 240),
];

$giftsEnabled = !empty($perms['allowGifts']);
$bankClabe = $cleanText($input['giftsClabe'] ?? '', 40);
$storeUrl  = $cleanText($input['giftsStoreUrl'] ?? '', 300);
$gifts = [
    'enabled'  => $giftsEnabled && ($bankClabe !== '' || $storeUrl !== ''),
    'subtitle' => 'Mesa de Regalos',
    'message'  => $cleanText($input['giftsMessage'] ?? 'Tu presencia es nuestro mejor regalo.', 220),
    'bank'     => [
        'enabled'  => $giftsEnabled && $bankClabe !== '',
        'bankName' => $cleanText($input['giftsBankName'] ?? 'Transferencia', 60),
        'holder'   => $cleanText($input['giftsHolder'] ?? $primaryName, 90),
        'clabe'    => $bankClabe,
    ],
    'storeRegistry' => [
        'enabled'     => $giftsEnabled && $storeUrl !== '',
        'storeName'   => $cleanText($input['giftsStoreName'] ?? 'Mesa de Regalos', 60),
        'eventNumber' => $cleanText($input['giftsEventNumber'] ?? '', 40),
        'url'         => $storeUrl,
    ],
];

// Música
$musicAllowed = !empty($perms['allowMusic']);
$musicUrl = $musicAllowed ? $cleanText($input['musicUrl'] ?? '', 400) : '';

// Galería
$galleryAllowed = !empty($perms['allowGallery']);
$galleryPhotos = [];
if ($galleryAllowed && isset($input['galleryUrls']) && is_array($input['galleryUrls'])) {
    foreach (array_slice($input['galleryUrls'], 0, 6) as $idx => $gUrl) {
        $cleanG = trim((string)$gUrl);
        if ($cleanG !== '' && preg_match('#^https?://#i', $cleanG)) {
            $galleryPhotos[] = [
                'id'   => 'gal_' . ($idx + 1),
                'type' => 'image',
                'url'  => $cleanText($cleanG, 400),
                'alt'  => 'Foto ' . ($idx + 1),
            ];
        }
    }
}

// Custom Heroes
$customHeroes = [];
if (!empty($perms['allowCustomHeroes']) && !empty($input['customHeroTitle'])) {
    $customHeroes[] = [
        'id'              => 'custom_hero_1',
        'enabled'         => true,
        'eyebrow'         => $cleanText($input['customHeroEyebrow'] ?? 'Momento Especial', 60),
        'title'           => $cleanText($input['customHeroTitle'] ?? '', 100),
        'bodyText'        => $cleanText($input['customHeroBody'] ?? '', 260),
        'backgroundImage' => $heroImage,
        'overlayOpacity'  => 50,
        'alignment'       => 'center',
        'buttonText'      => '',
        'buttonUrl'       => '',
    ];
}

// RSVP (siempre objeto estructurado para compatibilidad total con el editor de invitaciones)
$rsvpAllowed = !empty($perms['allowRsvp']);
$waPhone = preg_replace('/\D/', '', (string)($input['whatsappPhone'] ?? ''));
$rsvp = [
    'enabled'               => (bool)($rsvpAllowed && strlen($waPhone) >= 10),
    'whatsappPhone'         => $waPhone,
    'buttonText'            => 'Confirmar por WhatsApp',
    'subtitle'              => 'Será un honor contar contigo',
    'title'                 => 'Confirma tu Asistencia',
    'description'           => 'Por favor confírmanos tu asistencia a través de nuestro formulario directo a WhatsApp.',
    'deadlineText'          => 'Por favor confírmanos tu asistencia.',
    'whatsappIntro'         => '¡Hola! Confirmo mi asistencia al evento.',
    'showNameField'         => true,
    'showAttendanceField'   => true,
    'showGuestsField'       => true,
    'showMessageField'      => true,
    'directWhatsappMessage' => '¡Hola! Confirmo mi asistencia al evento.',
];

// Orden de secciones
$defaultOrder = ['countdown', 'familyQuote', 'locations', 'dressCodeGifts', 'gallery', 'album', 'rsvp'];
if (!empty($customHeroes)) {
    $defaultOrder[] = 'custom_hero_1';
}
$sectionOrder = $defaultOrder;
if (!empty($perms['allowSectionOrder']) && isset($input['sectionOrder']) && is_array($input['sectionOrder'])) {
    $validSet = array_flip($defaultOrder);
    $customOrder = [];
    foreach ($input['sectionOrder'] as $k) {
        if (isset($validSet[$k]) && !in_array($k, $customOrder, true)) {
            $customOrder[] = $k;
        }
    }
    foreach ($defaultOrder as $k) {
        if (!in_array($k, $customOrder, true)) {
            $customOrder[] = $k;
        }
    }
    $sectionOrder = $customOrder;
}

$expHours = (int)($freeConfig['expirationHours'] ?? 48);
$nowIso = date('c');
$expiresAt = $expHours > 0 ? date('c', time() + ($expHours * 3600)) : null;

$fullTitle = $eventType === 'wedding'
    ? "{$primaryName} & {$secondaryName}"
    : $primaryName;

$eventPayload = [
    'slug'          => $finalSlug,
    'eventType'     => $eventType,
    'pageTitle'     => $fullTitle . ' | Invitación Digital',
    'isFreeDemo'    => true,
    'createdAt'     => $nowIso,
    'expiresAt'     => $expiresAt,
    'theme'         => $theme,
    'welcome'       => $welcome,
    'hero'          => [
        'tag'                => $tagDefaults[$eventType],
        'primaryName'        => $primaryName,
        'connector'          => $eventType === 'wedding' ? '&' : '',
        'secondaryName'      => $eventType === 'wedding' ? $secondaryName : '',
        'dateISO'            => !empty($perms['allowCountdown']) ? $validDateISO : '',
        'dateDisplay'        => $dateDisplay,
        'heroImage'          => $heroImage,
        'musicEnabled'       => $musicAllowed && $musicUrl !== '',
        'musicUrl'           => $musicUrl,
        'musicVolume'        => 0.35,
        'showCalendarButton' => !empty($perms['allowCalendarButton']),
    ],
    'quote'         => $quote,
    'familySection' => [
        'enabled'  => $familyEnabled && !empty($familyGroups),
        'subtitle' => 'Con la bendición de nuestra familia',
        'groups'   => $familyGroups,
    ],
    'events'        => $eventsList,
    'dressCode'     => $dressCode,
    'gifts'         => $gifts,
    'gallery'       => [
        'enabled'     => $galleryAllowed && !empty($galleryPhotos),
        'subtitle'    => 'Nuestros Momentos',
        'title'       => 'Galería',
        'aspectRatio' => 'auto',
        'fitMode'     => 'cover',
        'photos'      => $galleryPhotos,
    ],
    'album'         => [
        'enabled'            => !empty($perms['allowAlbum']),
        'sectionSubtitle'    => 'Recuerdos Compartidos',
        'sectionTitle'       => 'Álbum de Invitados',
        'sectionDescription' => 'Escanea el código QR o da clic para compartir tus fotos del evento.',
        'buttonText'         => 'Subir y Ver Fotos',
        'avatarImage'        => $heroImage,
        'pageHeading'        => $fullTitle,
        'pageSubtitle'       => 'Comparte tus mejores recuerdos de este día especial.',
    ],
    'rsvp'          => $rsvp,
    'customHeroes'  => $customHeroes,
    'sectionOrder'  => $sectionOrder,
    'footer'        => [
        'enabled'     => !empty($perms['allowFooter']),
        'monogram'    => $initials,
        'closingText' => '¡Te esperamos!',
        'showDate'    => true,
        'subText'     => '',
    ],
    'updatedAt'     => $nowIso,
];

$eventDir = $baseDir . DIRECTORY_SEPARATOR . $finalSlug;
mkdir($eventDir . DIRECTORY_SEPARATOR . 'media', 0755, true);
mkdir($eventDir . DIRECTORY_SEPARATOR . 'uploads', 0755, true);

$cfgFile = $eventDir . DIRECTORY_SEPARATOR . 'config.json';
$encoded = json_encode($eventPayload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

if (file_put_contents($cfgFile, $encoded) === false) {
    sendJson(['success' => false, 'message' => 'No se pudo generar la invitación.'], 500);
}

sendJson([
    'success'   => true,
    'slug'      => $finalSlug,
    'expiresAt' => $expiresAt,
]);
