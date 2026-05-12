<?php
// backend/login.php
header('Content-Type: application/json');
require_once 'db_config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $email = $data['email'] ?? '';
    $password = $data['password'] ?? '';
    $requested_rol = $data['rol'] ?? ''; // Added to distinguish between user and admin login buttons if needed

    if (empty($email) || empty($password)) {
        echo json_encode(['success' => false, 'message' => 'Email y contraseña son obligatorios']);
        exit;
    }

    try {
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password'])) {
            // Check if user has the correct role if specific role was requested
            if (!empty($requested_rol) && $user['rol'] !== $requested_rol) {
                echo json_encode(['success' => false, 'message' => 'No tienes permisos para acceder como ' . $requested_rol]);
                exit;
            }

            // In a real app, you would start a session here
            session_start();
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['user_nombre'] = $user['nombre'];
            $_SESSION['user_rol'] = $user['rol'];

            echo json_encode([
                'success' => true, 
                'message' => 'Login exitoso',
                'user' => [
                    'nombre' => $user['nombre'],
                    'rol' => $user['rol']
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Credenciales inválidas']);
        }
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'message' => 'Error en el servidor: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
}
?>
