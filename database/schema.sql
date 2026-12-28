-- =============================================================================
-- BASE DE DATOS: 3B DECORACIONES - GESTIÓN INTEGRAL DE EVENTOS DE LUJO
-- Compatible con: MySQL 5.7+, MySQL 8.0+, MariaDB 10.3+, Laragon phpMyAdmin
-- Creado para ejecutar localmente o subir a cualquier hosting web (cPanel, VPS, Cloud)
-- =============================================================================

-- Nota para cPanel / Shared Hosting (Spaceship):
-- Crea la base de datos desde cPanel > MySQL Databases, selecciónala en phpMyAdmin
-- y luego importa este archivo. Si estás en local (Laragon), puedes descomentar las 2 líneas siguientes:
-- CREATE DATABASE IF NOT EXISTS `3b_decoraciones` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE `3b_decoraciones`;

SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. TABLA: clientes
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `clientes`;
CREATE TABLE `clientes` (
  `id` VARCHAR(32) NOT NULL,
  `nombre` VARCHAR(120) NOT NULL,
  `empresa` VARCHAR(120) DEFAULT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `tipo` ENUM('Persona', 'Empresa') NOT NULL DEFAULT 'Persona',
  `direccion` VARCHAR(255) DEFAULT NULL,
  `ciudad` VARCHAR(80) DEFAULT NULL,
  `interes_evento` VARCHAR(80) NOT NULL DEFAULT 'Boda',
  `presupuesto_estimado` DECIMAL(12,2) DEFAULT 0.00,
  `notas` TEXT DEFAULT NULL,
  `estado` ENUM('Activo', 'Prospecto', 'Inactivo') NOT NULL DEFAULT 'Activo',
  `creado_en` DATE NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cliente_email` (`email`),
  KEY `idx_cliente_estado` (`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. TABLA: empleados (Staff & Proveedores directos)
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `empleados`;
CREATE TABLE `empleados` (
  `id` VARCHAR(32) NOT NULL,
  `nombre` VARCHAR(120) NOT NULL,
  `cargo` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `salario` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `departamento` VARCHAR(60) NOT NULL DEFAULT 'Operaciones',
  `estado` ENUM('Activo', 'Inactivo') NOT NULL DEFAULT 'Activo',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. TABLA: cotizaciones
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `cotizaciones`;
CREATE TABLE `cotizaciones` (
  `id` VARCHAR(32) NOT NULL,
  `cliente_id` VARCHAR(32) DEFAULT NULL,
  `cliente_nombre` VARCHAR(120) NOT NULL,
  `cliente_email` VARCHAR(120) NOT NULL,
  `cliente_telefono` VARCHAR(30) DEFAULT NULL,
  `fecha_evento` DATE DEFAULT NULL,
  `tipo_evento` VARCHAR(80) NOT NULL,
  `items_json` LONGTEXT NOT NULL,
  `total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `estado` ENUM('Draft', 'Sent', 'Accepted', 'Approved', 'Cancelled') NOT NULL DEFAULT 'Draft',
  `creado_en` DATE NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_cotizacion_cliente` (`cliente_id`),
  CONSTRAINT `fk_cotizaciones_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. TABLA: eventos
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `eventos`;
CREATE TABLE `eventos` (
  `id` VARCHAR(32) NOT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `cliente_id` VARCHAR(32) DEFAULT NULL,
  `cliente_nombre` VARCHAR(120) NOT NULL,
  `cliente_email` VARCHAR(120) NOT NULL,
  `cliente_telefono` VARCHAR(30) DEFAULT NULL,
  `fecha` DATE NOT NULL,
  `locacion` VARCHAR(150) NOT NULL,
  `tema` VARCHAR(100) NOT NULL,
  `invitados` INT DEFAULT 100,
  `presupuesto` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `estado` ENUM('Pending', 'Confirmed', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  `equipo_asignado_json` TEXT DEFAULT NULL,
  `notas` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_evento_fecha` (`fecha`),
  KEY `idx_evento_cliente` (`cliente_id`),
  CONSTRAINT `fk_eventos_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. TABLA: facturas
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `facturas`;
CREATE TABLE `facturas` (
  `id` VARCHAR(32) NOT NULL,
  `numero_factura` VARCHAR(60) NOT NULL UNIQUE,
  `cotizacion_id` VARCHAR(32) DEFAULT NULL,
  `cliente_id` VARCHAR(32) DEFAULT NULL,
  `cliente_nombre` VARCHAR(120) NOT NULL,
  `cliente_email` VARCHAR(120) NOT NULL,
  `fecha_emision` DATE NOT NULL,
  `fecha_vencimiento` DATE NOT NULL,
  `total` DECIMAL(12,2) NOT NULL,
  `estado_pago` ENUM('Pending', 'Paid', 'Overdue') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (`id`),
  KEY `idx_factura_cotizacion` (`cotizacion_id`),
  CONSTRAINT `fk_facturas_cotizacion` FOREIGN KEY (`cotizacion_id`) REFERENCES `cotizaciones` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. TABLA: pagos_gastos
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `pagos_gastos`;
CREATE TABLE `pagos_gastos` (
  `id` VARCHAR(32) NOT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `monto` DECIMAL(12,2) NOT NULL,
  `fecha` DATE NOT NULL,
  `tipo` ENUM('Supplier', 'Employee', 'Operational') NOT NULL DEFAULT 'Operational',
  `destinatario` VARCHAR(120) NOT NULL,
  `categoria` VARCHAR(80) DEFAULT NULL,
  `estado` ENUM('Pending', 'Paid') NOT NULL DEFAULT 'Paid',
  PRIMARY KEY (`id`),
  KEY `idx_pago_fecha` (`fecha`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- DATOS INICIALES (SEMILLA)
-- -----------------------------------------------------------------------------
INSERT INTO `clientes` VALUES
('CLI-001', 'Valeria Montes de Oca', 'Montes de Oca Holdings', '+58 412 876 5432', 'valeria.montes@holding.com', 'Persona', 'Altamira Norte, Res. Mirador Penthouse', 'Caracas', 'Boda', 285000.00, 'Boda imperial blanco y oro con candelabros de cristal y senderos de velas aromáticas.', 'Activo', '2026-08-15'),
('CLI-002', 'Carlos Eduardo Mendoza', 'Grupo Inmobiliario Nexus', '+58 414 123 4567', 'carlos.mendoza@nexuscorp.com', 'Empresa', 'Av. Bolívar Norte, Torre Nexus Empresarial', 'Valencia', 'Corporativo', 350000.00, 'Gala anual corporativa con iluminación perimetral y backing de prensa volumétrico.', 'Activo', '2026-08-20'),
('CLI-003', 'Mariana Silveira', 'Familia Silveira', '+58 424 987 6543', 'mariana.silveira@gmail.com', 'Persona', 'Urb. La Soledad, Quinta Las Rosas', 'Maracay', 'XV Años', 195000.00, 'Temática de bosque encantado con cerezos en flor, micro-leds colgantes y vals en las nubes.', 'Activo', '2026-09-02'),
('CLI-004', 'Dr. Andrés Rivas', 'Clínica San Rafael', '+58 416 333 7788', 'andres.rivas@sanrafael.com', 'Persona', 'Valle Arriba, Calle Los Laureles', 'Caracas', 'Aniversario', 140000.00, 'Celebración de 25 años de matrimonio. Mesa imperial con cristalería tallada y flower runners.', 'Activo', '2026-09-10'),
('CLI-005', 'Sofía Benítez', 'Moda & Estilo Boutique', '+58 412 555 9911', 'sofia@modayestilo.com', 'Empresa', 'Las Mercedes, Calle París', 'Caracas', 'Corporativo', 180000.00, 'Pasarela y lanzamiento de temporada. Requiere tarima acrílica espejada e iluminación blanca fría.', 'Prospecto', '2026-10-01'),
('CLI-006', 'Fernando Castillo', '', '+58 414 444 2200', 'fernando.castillo@outlook.com', 'Persona', 'El Hatillo, Conjunto Los Robles', 'Caracas', 'Boda', 220000.00, 'Boda campestre al atardecer bajo carpa transparente con 10,000 micro-bombillos.', 'Activo', '2026-10-05');

INSERT INTO `empleados` VALUES
('EMP-01', 'Elena Rostova', 'Directora Creativa & Florista Master', 'elena@3bdecoraciones.com', '+58 412 111 2233', 35000.00, 'Diseño', 'Activo'),
('EMP-02', 'Marcos Silva', 'Jefe de Montaje y Estructuras', 'marcos@3bdecoraciones.com', '+58 414 222 3344', 26000.00, 'Operaciones', 'Activo'),
('EMP-03', 'Roberto Gómez', 'Ingeniero de Iluminación & Efectos', 'roberto@3bdecoraciones.com', '+58 424 333 4455', 28000.00, 'Técnica', 'Activo'),
('EMP-04', 'Patricia Mora', 'Coordinadora de Eventos & Protocolo', 'patricia@3bdecoraciones.com', '+58 416 444 5566', 24000.00, 'Operaciones', 'Activo'),
('EMP-05', 'Gabriel Soto', 'Diseñador Escenográfico 3D', 'gabriel@3bdecoraciones.com', '+58 412 555 6677', 25000.00, 'Diseño', 'Activo');

INSERT INTO `eventos` VALUES
('EV-101', 'Boda Imperial Valeria & Alejandro', 'CLI-001', 'Valeria Montes de Oca', 'valeria.montes@holding.com', '+58 412 876 5432', '2026-10-28', 'Salón Real Las Nubes', 'Imperial Blanco & Oro', 220, 285000.00, 'Confirmed', '["Elena Rostova","Marcos Silva","Gabriel Soto"]', 'Montaje 3D con candelabros de cristal y senderos florales.'),
('EV-102', 'Gala Anual de Fin de Año Nexus Corp', 'CLI-002', 'Carlos Eduardo Mendoza', 'carlos.mendoza@nexuscorp.com', '+58 414 123 4567', '2026-11-15', 'Centro Internacional de Convenciones', 'Midnight Velvet & Gold', 350, 350000.00, 'Confirmed', '["Elena Rostova","Roberto Gómez","Patricia Mora"]', 'Iluminación robótica y mobiliario lounge en terciopelo.'),
('EV-103', 'XV Años Mariana - Bosque Encantado', 'CLI-003', 'Mariana Silveira', 'mariana.silveira@gmail.com', '+58 424 987 6543', '2026-11-02', 'Quinta Esmeralda', 'Fantasía de Cerezo & Hadas', 180, 195000.00, 'Confirmed', '["Elena Rostova","Marcos Silva"]', 'Pista LED, niebla de hielo seco y chisperos fríos.'),
('EV-104', 'Bodas de Plata Dr. Andrés Rivas', 'CLI-004', 'Dr. Andrés Rivas', 'andres.rivas@sanrafael.com', '+58 416 333 7788', '2026-10-24', 'Country Club Metropolitano', 'Cristal Austriaco & Rosa Inglesa', 90, 140000.00, 'Confirmed', '["Gabriel Soto","Patricia Mora"]', 'Cena de etiqueta, flower runners y vajilla con filo de oro.'),
('EV-105', 'Pasarela Moda & Estilo Runway', 'CLI-005', 'Sofía Benítez', 'sofia@modayestilo.com', '+58 412 555 9911', '2026-11-20', 'Terraza Magnolia', 'Minimalista Oro & Negro', 120, 180000.00, 'Pending', '["Roberto Gómez"]', 'Fondo de prensa de autor y tarima iluminada.'),
('EV-106', 'Boda Campestre Fernando & Daniela', 'CLI-006', 'Fernando Castillo', 'fernando.castillo@outlook.com', '+58 414 444 2200', '2026-12-05', 'Hacienda San José', 'Boho Chic & Micro-Leds', 160, 220000.00, 'Pending', '["Marcos Silva"]', 'Techo panorámico bajo carpa transparente.');

INSERT INTO `pagos_gastos` VALUES
('PAY-01', 'Nómina Staff de Montaje & Logística', 45000.00, '2026-10-15', 'Employee', 'Staff de Montaje', 'Nómina', 'Paid'),
('PAY-02', 'Honorarios Florista Master Elena Rostova', 35000.00, '2026-10-15', 'Employee', 'Elena Rostova', 'Honorarios', 'Paid'),
('PAY-03', 'Proveedor Flores Casa Real - Rosas & Orquídeas', 48000.00, '2026-10-10', 'Supplier', 'Casa Flores SC', 'Flores', 'Paid'),
('PAY-04', 'Alquiler Estructuras & Truss de Iluminación', 32000.00, '2026-10-12', 'Supplier', 'Estructuras Andamios Pro', 'Estructuras', 'Paid'),
('PAY-05', 'Pirotecnia Fría & Hielo Seco para Vals', 16500.00, '2026-10-18', 'Supplier', 'Efectos Especiales FX', 'Efectos', 'Paid'),
('PAY-06', 'Importación Cristalería Tallada & Candelabros', 28000.00, '2026-10-05', 'Supplier', 'Bohemia Crystal Import', 'Mobiliario', 'Paid'),
('PAY-07', 'Nómina Operaciones & Iluminación Roberto Gómez', 28000.00, '2026-10-15', 'Employee', 'Roberto Gómez', 'Nómina', 'Paid'),
('PAY-08', 'Combustible & Mantenimiento Flota de Camiones', 12500.00, '2026-10-14', 'Operational', 'Logística 3B', 'Transporte', 'Paid');

-- -----------------------------------------------------------------------------
-- 7. TABLA: app_kv_store (Sincronización completa de colecciones de la app)
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `app_kv_store`;
CREATE TABLE `app_kv_store` (
  `storage_key` VARCHAR(64) NOT NULL,
  `payload_json` LONGTEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`storage_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
