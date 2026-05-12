<?php
// backend/get_dashboard_stats.php
header('Content-Type: application/json');
require_once 'db_config.php';

try {
    // Total Canchas
    $stmt = $pdo->query("SELECT COUNT(*) FROM canchas");
    $total_canchas = $stmt->fetchColumn();

    // Total Tickets
    $stmt = $pdo->query("SELECT COUNT(*) FROM reservas");
    $total_tickets = $stmt->fetchColumn();

    // Today's Income (only confirmed/played)
    $today = date('Y-m-d');
    $stmt = $pdo->prepare("SELECT SUM(total) FROM reservas WHERE estado IN ('Confirmada', 'Jugada') AND date(fecha) = ?");
    $stmt->execute([$today]);
    $total_income = $stmt->fetchColumn() ?: 0;

    // Recent Tickets
    $stmt = $pdo->query("SELECT r.codigo_reserva as id, u.nombre as user, c.nombre as assetName, r.estado 
                         FROM reservas r 
                         JOIN usuarios u ON r.usuario_id = u.id 
                         JOIN canchas c ON r.cancha_id = c.id 
                         ORDER BY r.id DESC LIMIT 5");
    $recent_tickets = $stmt->fetchAll();

    // Weekly Reservations (Last 7 days)
    $weekly_stats = [];
    $days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    for ($i = 6; $i >= 0; $i--) {
        $date = date('Y-m-d', strtotime("-$i days"));
        $dayName = $days[date('w', strtotime($date))];
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM reservas WHERE date(fecha) = ?");
        $stmt->execute([$date]);
        $count = $stmt->fetchColumn();
        $weekly_stats[] = ['day' => $dayName, 'count' => (int)$count];
    }

    echo json_encode([
        'success' => true,
        'stats' => [
            'total_courts' => $total_canchas,
            'total_tickets' => $total_tickets,
            'total_income' => $total_income,
            'weekly_data' => $weekly_stats
        ],
        'recent_tickets' => $recent_tickets
    ]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
