<?php
/**
 * Conexión PDO a MySQL para 3B Decoraciones.
 */
function getDbConnection(): PDO
{
    $configPath = __DIR__ . '/config.php';
    if (!file_exists($configPath)) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'ok' => false,
            'error' => 'Falta api/config.php. Configura las credenciales de MySQL.'
        ]);
        exit;
    }

    $config = require $configPath;
    $host = $config['host'] ?? 'localhost';
    $dbname = $config['dbname'] ?? '';
    $username = $config['username'] ?? '';
    $password = $config['password'] ?? '';
    $charset = $config['charset'] ?? 'utf8mb4';

    $dsn = "mysql:host={$host};dbname={$dbname};charset={$charset}";
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, $username, $password, $options);

    // Garantiza que la tabla de sincronización exista incluso antes de importar schema.sql
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `app_kv_store` (
            `storage_key` VARCHAR(64) NOT NULL,
            `payload_json` LONGTEXT NOT NULL,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`storage_key`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ");

    return $pdo;
}
