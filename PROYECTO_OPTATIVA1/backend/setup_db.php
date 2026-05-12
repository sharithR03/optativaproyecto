<?php
// backend/setup_db.php
require_once 'db_config.php';

try {
    // Create users table
    $pdo->exec("CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        rol TEXT NOT NULL CHECK (rol IN ('admin', 'usuario'))
    )");

    // Create canchas table
    $pdo->exec("CREATE TABLE IF NOT EXISTS canchas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo TEXT UNIQUE NOT NULL,
        nombre TEXT NOT NULL,
        categoria TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'Disponible',
        precio REAL NOT NULL,
        ubicacion TEXT NOT NULL,
        imagen TEXT
    )");

    // Create reservas table
    $pdo->exec("CREATE TABLE IF NOT EXISTS reservas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        codigo_reserva TEXT UNIQUE NOT NULL,
        usuario_id INTEGER,
        cancha_id INTEGER,
        fecha TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'Pendiente',
        total REAL NOT NULL,
        FOREIGN KEY(usuario_id) REFERENCES usuarios(id),
        FOREIGN KEY(cancha_id) REFERENCES canchas(id)
    )");

    // Insert default users (if they don't exist)
    $users = [
        [
            'nombre' => 'Administrador',
            'email' => 'admin@canchalibre.com',
            'password' => password_hash('admin123', PASSWORD_DEFAULT),
            'rol' => 'admin'
        ],
        [
            'nombre' => 'Juan Doe',
            'email' => 'demo@correo.com',
            'password' => password_hash('password', PASSWORD_DEFAULT),
            'rol' => 'usuario'
        ]
    ];

    $stmt = $pdo->prepare("INSERT OR IGNORE INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)");
    foreach ($users as $user) {
        $stmt->execute([$user['nombre'], $user['email'], $user['password'], $user['rol']]);
    }

    // Seed canchas
    $canchas = [
        ['ACT-001', 'Fútbol 5 - Sintética A', 'Canchas', 'Disponible', 50000, 'Bloque Central', 'assets/soccer.png'],
        ['ACT-002', 'Fútbol 8 - Sintética B', 'Canchas', 'Mantenimiento', 80000, 'Bloque Norte', 'assets/soccer.png'],
        ['ACT-003', 'Cancha de Tenis 1', 'Canchas', 'Disponible', 45000, 'Bloque Este', 'assets/tennis.png'],
        ['ACT-004', 'Coliseo Principal - Baloncesto', 'Canchas', 'Disponible', 60000, 'Pabellón Cubierto', 'assets/basketball.png'],
        ['ACT-005', 'Voleibol Playa - Arena Fina', 'Canchas', 'Disponible', 30000, 'Zona Sur', 'assets/volleyball.png'],
        ['ACT-006', 'Cancha de Pádel Frontal', 'Canchas', 'Disponible', 40000, 'Bloque Oeste', 'assets/tennis.png']
    ];

    $stmt = $pdo->prepare("INSERT OR IGNORE INTO canchas (codigo, nombre, categoria, estado, precio, ubicacion, imagen) VALUES (?, ?, ?, ?, ?, ?, ?)");
    foreach ($canchas as $cancha) {
        $stmt->execute($cancha);
    }

    // Seed reservas
    $reservas = [
        ['RES-8942', 2, 1, '2023-10-12 18:00', 'Confirmada', 50000],
        ['RES-8901', 2, 3, '2023-10-05 09:00', 'Jugada', 45000],
        ['RES-8855', 2, 4, '2023-09-15 20:00', 'Pendiente', 60000]
    ];

    $stmt = $pdo->prepare("INSERT OR IGNORE INTO reservas (codigo_reserva, usuario_id, cancha_id, fecha, estado, total) VALUES (?, ?, ?, ?, ?, ?)");
    foreach ($reservas as $reserva) {
        $stmt->execute($reserva);
    }

    // Create settings table
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings (
        clave TEXT PRIMARY KEY,
        valor TEXT
    )");

    // Seed settings
    $settings = [
        ['complex_name', 'Complejo Deportivo Norte'],
        ['opening_time', '06:00'],
        ['closing_time', '23:00'],
        ['auto_accept', '1']
    ];

    $stmt = $pdo->prepare("INSERT OR IGNORE INTO settings (clave, valor) VALUES (?, ?)");
    foreach ($settings as $setting) {
        $stmt->execute($setting);
    }

    echo "Base de datos inicializada correctamente.\n";

} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
