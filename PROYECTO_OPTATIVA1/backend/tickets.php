<?php
// backend/tickets.php - Full CRUD for reservas
header('Content-Type: application/json');
require_once 'db_config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Sesión no iniciada']);
    exit;
}

$user_id = $_SESSION['user_id'];
$user_rol = $_SESSION['user_rol'];

try {
    // GET - List all tickets (with optional filter)
    if ($method === 'GET') {
        $filter = $_GET['estado'] ?? null;
        
        $sql = "SELECT r.id, r.codigo_reserva, u.nombre as user, c.nombre as assetName, 
                       r.fecha, r.total, r.estado, u.email as user_email
                FROM reservas r 
                JOIN usuarios u ON r.usuario_id = u.id 
                JOIN canchas c ON r.cancha_id = c.id";
        
        $where_clauses = [];
        $params = [];

        // If not admin, only show own tickets
        if ($user_rol !== 'admin') {
            $where_clauses[] = "r.usuario_id = :user_id";
            $params[':user_id'] = $user_id;
        }

        if ($filter && $filter !== 'Todos') {
            $where_clauses[] = "r.estado = :estado";
            $params[':estado'] = $filter;
        }

        if (count($where_clauses) > 0) {
            $sql .= " WHERE " . implode(" AND ", $where_clauses);
        }
        
        $sql .= " ORDER BY r.id DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        $tickets = $stmt->fetchAll();
        
        // Get counts per status
        $count_sql = "SELECT estado, COUNT(*) as total FROM reservas";
        if ($user_rol !== 'admin') {
            $count_sql .= " WHERE usuario_id = " . (int)$user_id;
        }
        $count_sql .= " GROUP BY estado";
        
        $counts = $pdo->query($count_sql)->fetchAll(PDO::FETCH_KEY_PAIR);
        $total = count($tickets);
        
        echo json_encode([
            'success' => true, 
            'data' => $tickets,
            'counts' => $counts,
            'total' => (int)$total
        ]);
        exit;
    }

    // POST - Create a new ticket
    if ($method === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        
        $final_user_id = $data['usuario_id'] ?? $user_id; // Use session ID if not provided (for users)
        
        $codigo = 'RES-' . str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        $stmt = $pdo->prepare("INSERT INTO reservas (codigo_reserva, usuario_id, cancha_id, fecha, estado, total) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([
            $codigo,
            $final_user_id,
            $data['cancha_id'],
            $data['fecha'],
            $data['estado'] ?? 'Pendiente',
            $data['total']
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Reserva creada', 'codigo' => $codigo]);
        exit;
    }

    // PUT - Update ticket status
    if ($method === 'PUT') {
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $data['id'] ?? null;
        $estado = $data['estado'] ?? null;
        
        if (!$id || !$estado) {
            echo json_encode(['success' => false, 'message' => 'ID y estado requeridos']);
            exit;
        }
        
        $stmt = $pdo->prepare("UPDATE reservas SET estado = ? WHERE id = ?");
        $stmt->execute([$estado, $id]);
        
        echo json_encode(['success' => true, 'message' => 'Estado actualizado a: ' . $estado]);
        exit;
    }

    // DELETE - Remove a ticket
    if ($method === 'DELETE') {
        $id = $_GET['id'] ?? null;
        if ($id) {
            $stmt = $pdo->prepare("DELETE FROM reservas WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true, 'message' => 'Reserva eliminada']);
        } else {
            echo json_encode(['success' => false, 'message' => 'ID no proporcionado']);
        }
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Método no soportado']);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
}
?>
