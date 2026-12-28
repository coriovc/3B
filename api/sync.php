<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/db.php';

try {
    $pdo = getDbConnection();

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['health'])) {
            echo json_encode(['ok' => true, 'status' => 'connected']);
            exit;
        }

        $stmt = $pdo->query('SELECT storage_key, payload_json FROM app_kv_store');
        $rows = $stmt->fetchAll();

        $data = [];
        foreach ($rows as $row) {
            $decoded = json_decode($row['payload_json'], true);
            $data[$row['storage_key']] = (json_last_error() === JSON_ERROR_NONE) ? $decoded : $row['payload_json'];
        }

        echo json_encode([
            'ok' => true,
            'data' => $data,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $body = json_decode($raw, true);

        if (!is_array($body)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'JSON inválido']);
            exit;
        }

        $upsertStmt = $pdo->prepare('
            INSERT INTO app_kv_store (storage_key, payload_json)
            VALUES (:storage_key, :payload_json)
            ON DUPLICATE KEY UPDATE payload_json = VALUES(payload_json)
        ');

        if (isset($body['items']) && is_array($body['items'])) {
            $pdo->beginTransaction();
            foreach ($body['items'] as $key => $value) {
                if (!is_string($key) || $key === '') {
                    continue;
                }
                $upsertStmt->execute([
                    ':storage_key' => $key,
                    ':payload_json' => json_encode($value, JSON_UNESCAPED_UNICODE),
                ]);
            }
            $pdo->commit();
        } elseif (isset($body['key']) && is_string($body['key']) && $body['key'] !== '') {
            $upsertStmt->execute([
                ':storage_key' => $body['key'],
                ':payload_json' => json_encode($body['value'] ?? null, JSON_UNESCAPED_UNICODE),
            ]);
        } else {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Se requiere key/value o items']);
            exit;
        }

        echo json_encode(['ok' => true]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Método no permitido']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
}
