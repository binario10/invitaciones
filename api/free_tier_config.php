<?php
require_once __DIR__ . '/config.php';
handleCors('GET, POST, OPTIONS');

function getDefaultFreeTierConfig(): array
{
    return [
        'enabled'         => true,
        'slugPrefix'      => 'demo-',
        'expirationHours' => 48,
        'security'        => [
            'enableIpRateLimit'      => true,
            'maxPerIpPerHour'        => 3,
            'enableCaptcha'          => true,
            'enableStrictValidation' => true,
        ],
        'permissions'     => [
            'allowCountdown'          => true,
            'allowFamilySection'      => true,
            'allowLocations'          => true,
            'allowFooter'             => true,
            'allowCalendarButton'     => false,
            'allowMaps'               => false,
            'allowDressCode'          => false,
            'allowGifts'              => false,
            'allowRsvp'               => false,
            'allowCustomImages'       => false,
            'allowSectionBackgrounds' => false,
            'allowMusic'              => false,
            'allowGallery'            => false,
            'allowCustomHeroes'       => false,
            'allowAlbum'              => false,
            'allowSectionOrder'       => false,
            'allowThemes'             => false,
            'allowEnvelopeStyles'     => false,
        ],
    ];
}

function loadFreeTierConfig(): array
{
    $baseDir = getEventosBaseDir();
    $filePath = $baseDir . DIRECTORY_SEPARATOR . '_free_tier_config.json';
    $defaults = getDefaultFreeTierConfig();

    if (is_file($filePath)) {
        $saved = json_decode((string)file_get_contents($filePath), true);
        if (is_array($saved)) {
            $merged = array_replace_recursive($defaults, $saved);
            $merged['enabled'] = (bool)($saved['enabled'] ?? $defaults['enabled']);
            $merged['slugPrefix'] = preg_replace('/[^a-z0-9\-]/', '', strtolower(trim((string)($saved['slugPrefix'] ?? $defaults['slugPrefix']))));
            $merged['expirationHours'] = max(0, min(8760, (int)($saved['expirationHours'] ?? $defaults['expirationHours'])));

            if (isset($saved['security']) && is_array($saved['security'])) {
                $merged['security']['enableIpRateLimit'] = (bool)($saved['security']['enableIpRateLimit'] ?? true);
                $merged['security']['maxPerIpPerHour'] = max(1, min(100, (int)($saved['security']['maxPerIpPerHour'] ?? 3)));
                $merged['security']['enableCaptcha'] = (bool)($saved['security']['enableCaptcha'] ?? true);
                $merged['security']['enableStrictValidation'] = (bool)($saved['security']['enableStrictValidation'] ?? true);
            }

            if (isset($saved['permissions']) && is_array($saved['permissions'])) {
                foreach ($saved['permissions'] as $k => $v) {
                    $cleanKey = preg_replace('/[^a-zA-Z0-9_]/', '', (string)$k);
                    if ($cleanKey !== '') {
                        $merged['permissions'][$cleanKey] = (bool)$v;
                    }
                }
            }
            return $merged;
        }
    }
    return $defaults;
}

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'free_tier_config.php') {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $cfg = loadFreeTierConfig();
        sendJson([
            'success'  => true,
            'freeTier' => $cfg,
        ]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        requireAdminAuth();
        $raw = file_get_contents('php://input');
        $payload = json_decode((string)$raw, true);

        if (!is_array($payload)) {
            sendJson(['success' => false, 'message' => 'JSON inválido'], 400);
        }

        $defaults = getDefaultFreeTierConfig();
        $clean = [
            'enabled'         => (bool)($payload['enabled'] ?? true),
            'slugPrefix'      => preg_replace('/[^a-z0-9\-]/', '', strtolower(trim((string)($payload['slugPrefix'] ?? 'demo-')))),
            'expirationHours' => max(0, min(8760, (int)($payload['expirationHours'] ?? 48))),
            'security'        => [
                'enableIpRateLimit'      => (bool)($payload['security']['enableIpRateLimit'] ?? true),
                'maxPerIpPerHour'        => max(1, min(100, (int)($payload['security']['maxPerIpPerHour'] ?? 3))),
                'enableCaptcha'          => (bool)($payload['security']['enableCaptcha'] ?? true),
                'enableStrictValidation' => (bool)($payload['security']['enableStrictValidation'] ?? true),
            ],
            'permissions'     => $defaults['permissions'],
        ];

        if (isset($payload['permissions']) && is_array($payload['permissions'])) {
            foreach ($payload['permissions'] as $k => $v) {
                $cleanKey = preg_replace('/[^a-zA-Z0-9_]/', '', (string)$k);
                if ($cleanKey !== '') {
                    $clean['permissions'][$cleanKey] = (bool)$v;
                }
            }
        }

        $baseDir = getEventosBaseDir();
        $filePath = $baseDir . DIRECTORY_SEPARATOR . '_free_tier_config.json';
        $encoded = json_encode($clean, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        if (file_put_contents($filePath, $encoded) !== false) {
            sendJson(['success' => true, 'freeTier' => $clean]);
        }

        sendJson(['success' => false, 'message' => 'No se pudo guardar la configuración Freemium'], 500);
    }

    sendJson(['success' => false, 'message' => 'Método no permitido'], 405);
}
