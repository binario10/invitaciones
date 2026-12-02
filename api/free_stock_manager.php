<?php
require_once __DIR__ . '/config.php';
handleCors('GET, POST, DELETE, OPTIONS');

$allowedCategories = ['wedding', 'xv', 'baptism', 'custom'];
$stockBase = getDemoStockBaseDir();

function listStockImagesByCategory(string $stockBase, string $category): array
{
    $catDir = $stockBase . DIRECTORY_SEPARATOR . $category;
    if (!is_dir($catDir)) {
        return [];
    }
    $validExts = ['jpg', 'jpeg', 'png', 'webp'];
    $items = [];
    foreach (scandir($catDir) as $entry) {
        if ($entry === '.' || $entry === '..') continue;
        $fullPath = $catDir . DIRECTORY_SEPARATOR . $entry;
        if (!is_file($fullPath)) continue;
        $ext = strtolower(pathinfo($entry, PATHINFO_EXTENSION));
        if (!in_array($ext, $validExts, true)) continue;
        $items[] = [
            'filename' => $entry,
            'url'      => '/uploads/demo-stock/' . $category . '/' . $entry,
        ];
    }
    return $items;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $result = [];
    foreach ($allowedCategories as $cat) {
        $result[$cat] = listStockImagesByCategory($stockBase, $cat);
    }
    sendJson(['success' => true, 'stock' => $result]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    requireAdminAuth();

    $category = strtolower(trim((string)($_POST['category'] ?? '')));
    if (!in_array($category, $allowedCategories, true)) {
        sendJson(['success' => false, 'message' => 'Categoría inválida (wedding, xv, baptism, custom)'], 400);
    }

    if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
        sendJson(['success' => false, 'message' => 'No se recibió una imagen válida'], 400);
    }

    $finfo = class_exists('finfo') ? new finfo(FILEINFO_MIME_TYPE) : null;
    $mime = $finfo ? strtolower((string)$finfo->file($_FILES['image']['tmp_name'])) : '';
    $extMap = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];
    $origExt = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
    $ext = $extMap[$mime] ?? (in_array($origExt, ['jpg', 'jpeg', 'png', 'webp'], true) ? ($origExt === 'jpeg' ? 'jpg' : $origExt) : null);

    if (!$ext) {
        sendJson(['success' => false, 'message' => 'Solo se permiten imágenes JPG, PNG o WEBP'], 400);
    }

    $catDir = $stockBase . DIRECTORY_SEPARATOR . $category;
    if (!is_dir($catDir)) {
        mkdir($catDir, 0755, true);
    }

    $baseId = str_replace('.', '_', uniqid('stock_', true));
    $tmpPath = $_FILES['image']['tmp_name'];

    // Optimizar a WebP si GD está disponible
    $savedFilename = null;
    if (extension_loaded('gd') && function_exists('imagewebp')) {
        @ini_set('memory_limit', '256M');
        $src = null;
        if ($ext === 'jpg') $src = @imagecreatefromjpeg($tmpPath);
        elseif ($ext === 'png') $src = @imagecreatefrompng($tmpPath);
        elseif ($ext === 'webp') $src = @imagecreatefromwebp($tmpPath);

        if ($src) {
            if (function_exists('imagepalettetotruecolor') && !imageistruecolor($src)) {
                @imagepalettetotruecolor($src);
            }
            $w = imagesx($src);
            $h = imagesy($src);
            $maxDim = 1800;
            if ($w > $maxDim || $h > $maxDim) {
                if ($w >= $h) {
                    $nw = $maxDim;
                    $nh = (int)round(($h * $maxDim) / $w);
                } else {
                    $nh = $maxDim;
                    $nw = (int)round(($w * $maxDim) / $h);
                }
                $dst = imagecreatetruecolor($nw, $nh);
                imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);
                imagedestroy($src);
                $src = $dst;
            }
            $webpName = $baseId . '.webp';
            if (@imagewebp($src, $catDir . DIRECTORY_SEPARATOR . $webpName, 82)) {
                $savedFilename = $webpName;
            }
            imagedestroy($src);
        }
    }

    if ($savedFilename === null) {
        $savedFilename = $baseId . '.' . $ext;
        if (!move_uploaded_file($tmpPath, $catDir . DIRECTORY_SEPARATOR . $savedFilename)) {
            sendJson(['success' => false, 'message' => 'No se pudo guardar la imagen en demo-stock'], 500);
        }
    }

    sendJson([
        'success' => true,
        'item'    => [
            'filename' => $savedFilename,
            'url'      => '/uploads/demo-stock/' . $category . '/' . $savedFilename,
        ],
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    requireAdminAuth();
    $input = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $category = strtolower(trim((string)($_GET['category'] ?? $input['category'] ?? '')));
    $filename = basename((string)($_GET['filename'] ?? $input['filename'] ?? ''));

    if (!in_array($category, $allowedCategories, true) || $filename === '') {
        sendJson(['success' => false, 'message' => 'Parámetros inválidos'], 400);
    }

    $target = $stockBase . DIRECTORY_SEPARATOR . $category . DIRECTORY_SEPARATOR . $filename;
    if (is_file($target)) {
        @unlink($target);
    }

    sendJson(['success' => true]);
}

sendJson(['success' => false, 'message' => 'Método no permitido'], 405);
