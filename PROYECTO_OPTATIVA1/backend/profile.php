<?php
// backend/profile.php
header('Content-Type: application/json');
require_once 'db_config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Sesión no iniciada']);
    exit;
}

try {
    switch ($method) {
        case 'GET':
            $stmt = $pdo->prepare("SELECT nombre, email, rol, telefono, imagen FROM usuarios WHERE id = ?");
            $stmt->execute([$_SESSION['user_id']]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode(['success' => true, 'data' => $user]);
            break;

        case 'POST':
            // Support both JSON and multipart/form-data
            $nombre = $_POST['nombre'] ?? '';
            $email = $_POST['email'] ?? '';
            $telefono = $_POST['telefono'] ?? '';
            
            // If it's a JSON request (backward compatibility or AJAX)
            if (empty($nombre) && empty($email)) {
                $json = json_decode(file_get_contents('php://input'), true);
                $nombre = $json['nombre'] ?? '';
                $email = $json['email'] ?? '';
                $telefono = $json['telefono'] ?? '';
            }

            if (empty($nombre) || empty($email)) {
                echo json_encode(['success' => false, 'message' => 'Nombre y email son obligatorios']);
                exit;
            }

            // Handle Image Upload
            $imagenPath = null;
            if (isset($_FILES['imagen']) && $_FILES['imagen']['error'] === UPLOAD_ERR_OK) {
                $uploadDir = '../uploads/profiles/';
                if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
                
                $fileExtension = pathinfo($_FILES['imagen']['name'], PATHINFO_EXTENSION);
                $fileName = 'profile_' . $_SESSION['user_id'] . '_' . time() . '.' . $fileExtension;
                $targetFile = $uploadDir . $fileName;
                
                if (move_uploaded_file($_FILES['imagen']['tmp_name'], $targetFile)) {
                    $imagenPath = 'uploads/profiles/' . $fileName;
                }
            }

            if ($imagenPath) {
                $stmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, email = ?, telefono = ?, imagen = ? WHERE id = ?");
                $stmt->execute([$nombre, $email, $telefono, $imagenPath, $_SESSION['user_id']]);
            } else {
                $stmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, email = ?, telefono = ? WHERE id = ?");
                $stmt->execute([$nombre, $email, $telefono, $_SESSION['user_id']]);
            }
            
            $_SESSION['user_nombre'] = $nombre; // Update session name
            
            echo json_encode(['success' => true, 'message' => 'Perfil actualizado correctamente']);
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Método no soportado']);
            break;
    }
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
