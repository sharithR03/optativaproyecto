<?php
// backend/inventory.php
header('Content-Type: application/json');
require_once 'db_config.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT * FROM canchas ORDER BY id DESC");
        $canchas = $stmt->fetchAll();
        echo json_encode(['success' => true, 'data' => $canchas]);
        exit;
    }

    if ($method === 'DELETE') {
        $id = $_GET['id'] ?? null;
        if ($id) {
            $stmt = $pdo->prepare("DELETE FROM canchas WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(['success' => true, 'message' => 'Cancha eliminada']);
        } else {
            echo json_encode(['success' => false, 'message' => 'ID no proporcionado']);
        }
        exit;
    }

    // Handle POST (Add or Update)
    if ($method === 'POST') {
        $id = $_POST['id'] ?? null;
        $codigo = $_POST['codigo'] ?? '';
        $nombre = $_POST['nombre'] ?? '';
        $categoria = $_POST['categoria'] ?? '';
        $precio = $_POST['precio'] ?? 0;
        $ubicacion = $_POST['ubicacion'] ?? '';
        $estado = $_POST['estado'] ?? 'Disponible';
        
        $imagen_path = $_POST['current_image'] ?? 'assets/soccer.png';

        // Handle File Upload
        if (isset($_FILES['imagen']) && $_FILES['imagen']['error'] === UPLOAD_ERR_OK) {
            $upload_dir = '../uploads/';
            if (!is_dir($upload_dir)) mkdir($upload_dir, 0777, true);
            
            $file_ext = pathinfo($_FILES['imagen']['name'], PATHINFO_EXTENSION);
            $file_name = uniqid('img_', true) . '.' . $file_ext;
            $target_file = $upload_dir . $file_name;

            if (move_uploaded_file($_FILES['imagen']['tmp_name'], $target_file)) {
                $imagen_path = 'uploads/' . $file_name;
            }
        }

        if ($id) {
            // Update
            $stmt = $pdo->prepare("UPDATE canchas SET nombre=?, categoria=?, precio=?, ubicacion=?, estado=?, imagen=? WHERE id=?");
            $stmt->execute([$nombre, $categoria, $precio, $ubicacion, $estado, $imagen_path, $id]);
            echo json_encode(['success' => true, 'message' => 'Cancha actualizada', 'path' => $imagen_path]);
        } else {
            // Add
            $stmt = $pdo->prepare("INSERT INTO canchas (codigo, nombre, categoria, precio, ubicacion, imagen, estado) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$codigo, $nombre, $categoria, $precio, $ubicacion, $imagen_path, $estado]);
            echo json_encode(['success' => true, 'message' => 'Cancha añadida', 'path' => $imagen_path]);
        }
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Método no soportado']);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Error de BD: ' . $e->getMessage()]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
}
?>
