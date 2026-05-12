<?php
require 'backend/db_config.php';
try {
    @$pdo->exec("ALTER TABLE usuarios ADD COLUMN telefono TEXT");
    @$pdo->exec("ALTER TABLE usuarios ADD COLUMN imagen TEXT");
    echo "Columnas añadidas correctamente (o ya existían).\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
