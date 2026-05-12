<?php
// backend/get_tickets.php
header('Content-Type: application/json');
require_once 'db_config.php';

try {
    $stmt = $pdo->query("SELECT r.id, r.codigo_reserva, u.nombre as user, c.nombre as assetName, r.fecha, r.total, r.estado 
                         FROM reservas r 
                         JOIN usuarios u ON r.usuario_id = u.id 
                         JOIN canchas c ON r.cancha_id = c.id 
                         ORDER BY r.id DESC");
    $tickets = $stmt->fetchAll();
    echo json_encode(['success' => true, 'data' => $tickets]);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
