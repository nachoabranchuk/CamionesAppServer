-- =============================================================================
-- Seed completo: Seguridad + Operaciones (Viajes, Choferes, Camiones, Marcas, Tipos Carga)
-- Base: camiones_app (MySQL). Dropea tablas necesarias, recrea todo e inserta datos.
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- DROP tablas (orden: dependientes primero)
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS `auditoria_liquidacion`;
DROP TABLE IF EXISTS `auditoria_sesion`;
DROP TABLE IF EXISTS `auditoria_resguardo`;
DROP TABLE IF EXISTS `liquidacion_concepto`;
DROP TABLE IF EXISTS `liquidacion_viaje`;
DROP TABLE IF EXISTS `liquidacion`;
DROP TABLE IF EXISTS `concepto`;
DROP TABLE IF EXISTS `viaje`;
DROP TABLE IF EXISTS `ubicacion`;
DROP TABLE IF EXISTS `grupo_permiso`;
DROP TABLE IF EXISTS `usuario_grupo`;
DROP TABLE IF EXISTS `grupo_formulario`;
DROP TABLE IF EXISTS `grupo_jerarquia`;
DROP TABLE IF EXISTS `grupo`;
DROP TABLE IF EXISTS `accion_formulario`;
DROP TABLE IF EXISTS `accion`;
DROP TABLE IF EXISTS `formulario`;
DROP TABLE IF EXISTS `modulo`;
DROP TABLE IF EXISTS `camion`;
DROP TABLE IF EXISTS `chofer`;
DROP TABLE IF EXISTS `tipo_carga`;
DROP TABLE IF EXISTS `marca`;
DROP TABLE IF EXISTS `user`;

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- TABLAS DE SEGURIDAD (módulos, formularios, acciones, grupos)
-- =============================================================================

CREATE TABLE `modulo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `formulario` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `modulo_id` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_formulario_modulo` (`modulo_id`),
  CONSTRAINT `FK_formulario_modulo` FOREIGN KEY (`modulo_id`) REFERENCES `modulo` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `accion` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `accion_formulario` (
  `accion_id` int NOT NULL,
  `formulario_id` int NOT NULL,
  PRIMARY KEY (`accion_id`, `formulario_id`),
  KEY `FK_accion_formulario_formulario` (`formulario_id`),
  CONSTRAINT `FK_accion_formulario_accion` FOREIGN KEY (`accion_id`) REFERENCES `accion` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_accion_formulario_formulario` FOREIGN KEY (`formulario_id`) REFERENCES `formulario` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `grupo` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `estaActivo` tinyint NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Permisos de un grupo: acciones puntuales de cada formulario.
-- Permite asignar el formulario completo (todas sus acciones) o acciones sueltas.
CREATE TABLE `grupo_permiso` (
  `grupo_id` int NOT NULL,
  `formulario_id` int NOT NULL,
  `accion_id` int NOT NULL,
  PRIMARY KEY (`grupo_id`, `formulario_id`, `accion_id`),
  KEY `FK_grupo_permiso_formulario` (`formulario_id`),
  KEY `FK_grupo_permiso_accion` (`accion_id`),
  CONSTRAINT `FK_grupo_permiso_grupo` FOREIGN KEY (`grupo_id`) REFERENCES `grupo` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_grupo_permiso_formulario` FOREIGN KEY (`formulario_id`) REFERENCES `formulario` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_grupo_permiso_accion` FOREIGN KEY (`accion_id`) REFERENCES `accion` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `grupo_jerarquia` (
  `grupo_padre_id` int NOT NULL,
  `grupo_hijo_id` int NOT NULL,
  PRIMARY KEY (`grupo_padre_id`, `grupo_hijo_id`),
  KEY `FK_grupo_jerarquia_hijo` (`grupo_hijo_id`),
  CONSTRAINT `FK_grupo_jerarquia_padre` FOREIGN KEY (`grupo_padre_id`) REFERENCES `grupo` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_grupo_jerarquia_hijo` FOREIGN KEY (`grupo_hijo_id`) REFERENCES `grupo` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `usuario_grupo` (
  `usuario_id` int NOT NULL,
  `grupo_id` int NOT NULL,
  PRIMARY KEY (`usuario_id`, `grupo_id`),
  KEY `FK_usuario_grupo_grupo` (`grupo_id`),
  CONSTRAINT `FK_usuario_grupo_grupo` FOREIGN KEY (`grupo_id`) REFERENCES `grupo` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =============================================================================
-- MÓDULOS Y FORMULARIOS
-- Seguridad: 1 | Operaciones: 2
-- =============================================================================

INSERT INTO `modulo` (`id`, `nombre`) VALUES
(1, 'Seguridad'),
(2, 'Operaciones'),
(3, 'Reportes'),
(4, 'Sueldos');

-- Formularios: Seguridad 1-5, Operaciones 6-10
INSERT INTO `formulario` (`id`, `nombre`, `modulo_id`) VALUES
(1, 'Gestionar Usuarios', 1),
(2, 'Gestionar Grupos', 1),
(3, 'Gestionar Modulos', 1),
(4, 'Gestionar Formularios', 1),
(5, 'Ver Acciones', 1),
(6, 'Gestionar Viajes', 2),
(7, 'Gestionar Choferes', 2),
(8, 'Gestionar Camiones', 2),
(9, 'Gestionar Marcas', 2),
(10, 'Gestionar Tipos de Carga', 2),
(11, 'Ver Reportes', 3),
(12, 'Gestionar Ubicaciones', 2),
(13, 'Calcular Sueldos', 4),
(14, 'Conceptos de Liquidacion', 4),
(15, 'Auditoria', 1),
(16, 'Resguardo y Restauracion', 1);

-- Acciones: Seguridad 1-17, Operaciones 18+
-- Viajes: Ver Viajes, Registrar Viaje, Editar Viaje, Finalizar Viaje, Eliminar Viaje
-- Choferes/Camiones/Marcas/Tipos: Ver, Crear, Editar, Eliminar
INSERT INTO `accion` (`id`, `nombre`) VALUES
(1, 'Crear Usuario'),
(2, 'Editar Usuario'),
(3, 'Eliminar Usuario'),
(4, 'Ver Usuarios'),
(5, 'Crear Grupo'),
(6, 'Editar Grupo'),
(7, 'Eliminar Grupo'),
(8, 'Ver Grupos'),
(9, 'Crear Modulo'),
(10, 'Editar Modulo'),
(11, 'Eliminar Modulo'),
(12, 'Ver Modulos'),
(13, 'Crear Formulario'),
(14, 'Editar Formulario'),
(15, 'Eliminar Formulario'),
(16, 'Ver Formularios'),
(17, 'Ver Acciones'),
(18, 'Ver Viajes'),
(19, 'Registrar Viaje'),
(20, 'Editar Viaje'),
(21, 'Finalizar Viaje'),
(22, 'Eliminar Viaje'),
(23, 'Ver Choferes'),
(24, 'Crear Chofer'),
(25, 'Editar Chofer'),
(26, 'Eliminar Chofer'),
(27, 'Ver Camiones'),
(28, 'Crear Camion'),
(29, 'Editar Camion'),
(30, 'Eliminar Camion'),
(31, 'Ver Marcas'),
(32, 'Crear Marca'),
(33, 'Editar Marca'),
(34, 'Eliminar Marca'),
(35, 'Ver Tipos de Carga'),
(36, 'Crear Tipo de Carga'),
(37, 'Editar Tipo de Carga'),
(38, 'Eliminar Tipo de Carga'),
(39, 'Ver Reportes'),
(40, 'Ver Ubicaciones'),
(41, 'Crear Ubicacion'),
(42, 'Editar Ubicacion'),
(43, 'Eliminar Ubicacion'),
(44, 'Ver Liquidaciones'),
(45, 'Calcular Sueldos'),
(46, 'Confirmar Liquidacion'),
(47, 'Pagar Liquidacion'),
(48, 'Anular Liquidacion'),
(49, 'Ver Conceptos'),
(50, 'Crear Concepto'),
(51, 'Editar Concepto'),
(52, 'Eliminar Concepto'),
(53, 'Ver Auditoria'),
(54, 'Realizar Resguardo'),
(55, 'Restaurar Resguardo'),
(56, 'Resetear Clave');

-- Enlazar accion_formulario
-- Seguridad (igual que antes)
INSERT INTO `accion_formulario` (`accion_id`, `formulario_id`) VALUES
(1, 1), (2, 1), (3, 1), (4, 1),
(5, 2), (6, 2), (7, 2), (8, 2),
(9, 3), (10, 3), (11, 3), (12, 3),
(13, 4), (14, 4), (15, 4), (16, 4),
(17, 5),
-- Operaciones: Viajes (form 6), Choferes (7), Camiones (8), Marcas (9), Tipos Carga (10)
(18, 6), (19, 6), (20, 6), (21, 6), (22, 6),
(23, 7), (24, 7), (25, 7), (26, 7),
(27, 8), (28, 8), (29, 8), (30, 8),
(31, 9), (32, 9), (33, 9), (34, 9),
(35, 10), (36, 10), (37, 10), (38, 10),
-- Reportes: Ver Reportes (form 11)
(39, 11),
-- Ubicaciones (form 12)
(40, 12), (41, 12), (42, 12), (43, 12),
-- Sueldos: Calcular Sueldos (13), Conceptos (14)
(44, 13), (45, 13), (46, 13), (47, 13), (48, 13),
(49, 14), (50, 14), (51, 14), (52, 14),
-- Seguridad: Auditoria (15), Resguardo y Restauracion (16)
(53, 15),
(54, 16), (55, 16),
-- Resetear Clave dentro de Gestionar Usuarios (form 1)
(56, 1);

-- Grupos
INSERT INTO `grupo` (`id`, `nombre`, `estaActivo`) VALUES
(1, 'Operador', 1),
(2, 'Supervisor', 1),
(3, 'Admin', 1);

-- Admin: todas las acciones de todos los formularios
INSERT INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT 3, `formulario_id`, `accion_id` FROM `accion_formulario`;

-- Supervisor: Gestionar Usuarios y Gestionar Grupos completos
INSERT INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT 2, `formulario_id`, `accion_id` FROM `accion_formulario` WHERE `formulario_id` IN (1, 2);

-- Operador: ejemplo de acciones sueltas. Viajes sin "Eliminar Viaje" y solo "Ver" en choferes, camiones y ubicaciones
INSERT INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`) VALUES
(1, 6, 18), (1, 6, 19), (1, 6, 20), (1, 6, 21),
(1, 7, 23), (1, 8, 27), (1, 12, 40);

-- =============================================================================
-- TABLA USER
-- =============================================================================

CREATE TABLE `user` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `correo` varchar(255) NOT NULL,
  `contraseña` varchar(255) NOT NULL,
  `telefono` varchar(255) NOT NULL,
  `estaActivo` tinyint NOT NULL DEFAULT 1,
  `resetPasswordToken` varchar(255) DEFAULT NULL,
  `resetPasswordExpires` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_user_correo` (`correo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `usuario_grupo`
  ADD CONSTRAINT `FK_usuario_grupo_user` FOREIGN KEY (`usuario_id`) REFERENCES `user` (`id`) ON DELETE CASCADE;

-- Usuario admin (correo: admin@test.com, contraseña: password1234)
INSERT INTO `user` (`nombre`, `apellido`, `correo`, `contraseña`, `telefono`, `estaActivo`) VALUES
('Admin', 'Test', 'admin@test.com', '$2b$10$kfLSRWvHjyzLiZvmNRlYr.fG2jmApBq4UMbEHJD7fgfwu/lm1BokS', '0000000000', 1);

INSERT INTO `usuario_grupo` (`usuario_id`, `grupo_id`) VALUES
(1, 3);

-- =============================================================================
-- TABLAS OPERACIONES (UUID, soft delete)
-- =============================================================================

CREATE TABLE `marca` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_marca_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `tipo_carga` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `unidadMedida` enum('KG','TONELADAS','LITROS','METROS_CUBICOS','METROS_CUADRADOS','UNIDADES','CONTENEDOR','OTRO') NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `chofer` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `dni` varchar(20) NOT NULL,
  `telefono` varchar(50) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `porcentajeComision` decimal(5,2) NOT NULL DEFAULT 15.00,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_chofer_dni` (`dni`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `camion` (
  `id` char(36) NOT NULL,
  `patente` varchar(20) NOT NULL,
  `anio` int NOT NULL,
  `modelo` varchar(255) NOT NULL,
  `marcaId` char(36) NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_camion_patente` (`patente`),
  KEY `FK_camion_marca` (`marcaId`),
  CONSTRAINT `FK_camion_marca` FOREIGN KEY (`marcaId`) REFERENCES `marca` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `ubicacion` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `provincia` varchar(255) DEFAULT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_ubicacion_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `viaje` (
  `id` char(36) NOT NULL,
  `fecha` date NOT NULL,
  `origenId` char(36) NOT NULL,
  `destinoId` char(36) NOT NULL,
  `choferId` char(36) NOT NULL,
  `camionId` char(36) NOT NULL,
  `tipoCargaId` char(36) NOT NULL,
  `kilometrosEstimados` decimal(12,2) NOT NULL,
  `pesoEstimado` decimal(12,2) NOT NULL,
  `pesoFinal` decimal(12,2) DEFAULT NULL,
  `valor` decimal(12,2) NOT NULL,
  `valorTotal` decimal(12,2) NOT NULL,
  `estado` enum('PENDIENTE','EN_CURSO','FINALIZADO','CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_viaje_chofer` (`choferId`),
  KEY `FK_viaje_camion` (`camionId`),
  KEY `FK_viaje_tipoCarga` (`tipoCargaId`),
  KEY `FK_viaje_origen` (`origenId`),
  KEY `FK_viaje_destino` (`destinoId`),
  CONSTRAINT `FK_viaje_chofer` FOREIGN KEY (`choferId`) REFERENCES `chofer` (`id`),
  CONSTRAINT `FK_viaje_camion` FOREIGN KEY (`camionId`) REFERENCES `camion` (`id`),
  CONSTRAINT `FK_viaje_tipoCarga` FOREIGN KEY (`tipoCargaId`) REFERENCES `tipo_carga` (`id`),
  CONSTRAINT `FK_viaje_origen` FOREIGN KEY (`origenId`) REFERENCES `ubicacion` (`id`),
  CONSTRAINT `FK_viaje_destino` FOREIGN KEY (`destinoId`) REFERENCES `ubicacion` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =============================================================================
-- DATA INICIAL OPERACIONES (UUIDs fijos para referencia)
-- =============================================================================

INSERT INTO `marca` (`id`, `nombre`, `activo`) VALUES
('a1000001-0001-4000-8000-000000000001', 'Scania', 1),
('a1000001-0001-4000-8000-000000000002', 'Mercedes-Benz', 1),
('a1000001-0001-4000-8000-000000000003', 'Volvo', 1);

INSERT INTO `tipo_carga` (`id`, `nombre`, `unidadMedida`, `activo`) VALUES
('b2000002-0002-4000-8000-000000000001', 'Granos', 'TONELADAS', 1),
('b2000002-0002-4000-8000-000000000002', 'Líquidos', 'LITROS', 1),
('b2000002-0002-4000-8000-000000000003', 'Carga general', 'METROS_CUBICOS', 1);

INSERT INTO `chofer` (`id`, `nombre`, `apellido`, `dni`, `telefono`, `email`, `activo`) VALUES
('c3000003-0003-4000-8000-000000000001', 'Juan', 'Pérez', '30111222', '1155667788', 'juan.perez@test.com', 1),
('c3000003-0003-4000-8000-000000000002', 'María', 'González', '30222333', '1199887766', NULL, 1);

INSERT INTO `camion` (`id`, `patente`, `anio`, `modelo`, `marcaId`, `activo`) VALUES
('d4000004-0004-4000-8000-000000000001', 'AA100BB', 2022, 'R450', 'a1000001-0001-4000-8000-000000000001', 1),
('d4000004-0004-4000-8000-000000000002', 'AB200CD', 2021, 'Actros', 'a1000001-0001-4000-8000-000000000002', 1);

INSERT INTO `ubicacion` (`id`, `nombre`, `provincia`, `activo`) VALUES
('e5000005-0005-4000-8000-000000000001', 'Buenos Aires', 'Buenos Aires', 1),
('e5000005-0005-4000-8000-000000000002', 'Córdoba', 'Córdoba', 1),
('e5000005-0005-4000-8000-000000000003', 'Rosario', 'Santa Fe', 1),
('e5000005-0005-4000-8000-000000000004', 'Zavalla', 'Santa Fe', 1),
('e5000005-0005-4000-8000-000000000005', 'Puerto San Martín', 'Santa Fe', 1);

-- Un viaje de ejemplo (PENDIENTE)
INSERT INTO `viaje` (`id`, `fecha`, `origenId`, `destinoId`, `choferId`, `camionId`, `tipoCargaId`, `kilometrosEstimados`, `pesoEstimado`, `pesoFinal`, `valor`, `valorTotal`, `estado`) VALUES
(UUID(), CURDATE(), 'e5000005-0005-4000-8000-000000000001', 'e5000005-0005-4000-8000-000000000002', 'c3000003-0003-4000-8000-000000000001', 'd4000004-0004-4000-8000-000000000001', 'b2000002-0002-4000-8000-000000000001', 700.00, 20.00, NULL, 7500.00, 150000.00, 'PENDIENTE');

-- =============================================================================
-- Migración compatibilidad: columna valorTotal en viaje
-- (por si se corre este seed sobre una base vieja sin dropear viaje)
-- =============================================================================
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'viaje'
    AND COLUMN_NAME = 'valorTotal'
);

SET @ddl := IF(
  @col_exists = 0,
  'ALTER TABLE `viaje` ADD COLUMN `valorTotal` decimal(12,2) NOT NULL DEFAULT 0;',
  'SELECT 1;'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Desactivar safe updates solo para este UPDATE, por compatibilidad con MySQL Workbench
SET @old_sql_safe_updates := @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

UPDATE `viaje`
SET `valorTotal` = `valor` * COALESCE(`pesoFinal`, `pesoEstimado`);

SET SQL_SAFE_UPDATES = @old_sql_safe_updates;

-- =============================================================================
-- TRABAJO DE DIPLOMA: CALCULAR SUELDOS
-- =============================================================================
CREATE TABLE `concepto` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `tipo` enum('ADICIONAL','DESCUENTO') NOT NULL,
  `modoCalculo` enum('MONTO_FIJO','PORCENTAJE_BRUTO','COMBUSTIBLE') NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_concepto_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `liquidacion` (
  `id` char(36) NOT NULL,
  `choferId` char(36) NOT NULL,
  `anio` int NOT NULL,
  `mes` int NOT NULL,
  `porcentajeComision` decimal(5,2) NOT NULL,
  `totalViajes` decimal(14,2) NOT NULL,
  `bruto` decimal(14,2) NOT NULL,
  `totalAdicionales` decimal(14,2) NOT NULL,
  `totalDescuentos` decimal(14,2) NOT NULL,
  `neto` decimal(14,2) NOT NULL,
  `estado` enum('BORRADOR','CONFIRMADA','PAGADA','ANULADA') NOT NULL DEFAULT 'BORRADOR',
  `fechaConfirmacion` datetime DEFAULT NULL,
  `fechaPago` datetime DEFAULT NULL,
  `motivoAnulacion` varchar(500) DEFAULT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `IX_liquidacion_periodo` (`anio`, `mes`),
  KEY `FK_liquidacion_chofer` (`choferId`),
  CONSTRAINT `FK_liquidacion_chofer` FOREIGN KEY (`choferId`) REFERENCES `chofer` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `liquidacion_viaje` (
  `id` int NOT NULL AUTO_INCREMENT,
  `liquidacionId` char(36) NOT NULL,
  `viajeId` char(36) NOT NULL,
  `valorViaje` decimal(14,2) NOT NULL,
  `comision` decimal(14,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_liqviaje_liquidacion` (`liquidacionId`),
  KEY `FK_liqviaje_viaje` (`viajeId`),
  CONSTRAINT `FK_liqviaje_liquidacion` FOREIGN KEY (`liquidacionId`) REFERENCES `liquidacion` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_liqviaje_viaje` FOREIGN KEY (`viajeId`) REFERENCES `viaje` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `liquidacion_concepto` (
  `id` int NOT NULL AUTO_INCREMENT,
  `liquidacionId` char(36) NOT NULL,
  `conceptoId` char(36) NOT NULL,
  `tipo` enum('ADICIONAL','DESCUENTO') NOT NULL,
  `modoCalculo` enum('MONTO_FIJO','PORCENTAJE_BRUTO','COMBUSTIBLE') NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `valor` decimal(14,2) DEFAULT NULL,
  `litros` decimal(14,2) DEFAULT NULL,
  `precioLitro` decimal(14,2) DEFAULT NULL,
  `monto` decimal(14,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_liqconcepto_liquidacion` (`liquidacionId`),
  KEY `FK_liqconcepto_concepto` (`conceptoId`),
  CONSTRAINT `FK_liqconcepto_liquidacion` FOREIGN KEY (`liquidacionId`) REFERENCES `liquidacion` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_liqconcepto_concepto` FOREIGN KEY (`conceptoId`) REFERENCES `concepto` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `concepto` (`id`, `nombre`, `tipo`, `modoCalculo`) VALUES
('f6000006-0006-4000-8000-000000000001', 'Adelanto de sueldo', 'DESCUENTO', 'MONTO_FIJO'),
('f6000006-0006-4000-8000-000000000002', 'Combustible excedente', 'DESCUENTO', 'COMBUSTIBLE'),
('f6000006-0006-4000-8000-000000000003', 'Daño de mercadería', 'DESCUENTO', 'PORCENTAJE_BRUTO'),
('f6000006-0006-4000-8000-000000000004', 'Multa de tránsito', 'DESCUENTO', 'MONTO_FIJO'),
('f6000006-0006-4000-8000-000000000005', 'Viáticos', 'ADICIONAL', 'MONTO_FIJO'),
('f6000006-0006-4000-8000-000000000006', 'Premio por desempeño', 'ADICIONAL', 'PORCENTAJE_BRUTO');

-- =============================================================================
-- AUDITORÍA
-- =============================================================================
CREATE TABLE `auditoria_liquidacion` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `liquidacionId` char(36) NOT NULL,
  `accion` enum('INSERT','UPDATE','DELETE') NOT NULL,
  `valoresAnteriores` json DEFAULT NULL,
  `valoresNuevos` json DEFAULT NULL,
  `usuarioId` int DEFAULT NULL,
  `usuarioCorreo` varchar(255) DEFAULT NULL,
  `fecha` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `IX_audliq_liquidacion` (`liquidacionId`),
  KEY `IX_audliq_fecha` (`fecha`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `auditoria_sesion` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `usuarioId` int DEFAULT NULL,
  `correo` varchar(255) NOT NULL,
  `tipo` enum('LOGIN','LOGOUT','LOGIN_FALLIDO') NOT NULL,
  `ip` varchar(64) DEFAULT NULL,
  `userAgent` varchar(255) DEFAULT NULL,
  `fecha` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `IX_audses_fecha` (`fecha`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `auditoria_resguardo` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `tipo` enum('RESGUARDO','RESTAURACION') NOT NULL,
  `archivo` varchar(255) NOT NULL,
  `tamanioBytes` bigint DEFAULT NULL,
  `exitoso` tinyint NOT NULL,
  `detalle` varchar(1000) DEFAULT NULL,
  `usuarioId` int DEFAULT NULL,
  `usuarioCorreo` varchar(255) DEFAULT NULL,
  `fecha` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Triggers de trazabilidad: guardan los valores anteriores y nuevos de cada cambio.
-- El usuario lo informa el back en @auditoria_usuario_id / @auditoria_usuario_correo.
DROP TRIGGER IF EXISTS `trg_liquidacion_ai`;
DROP TRIGGER IF EXISTS `trg_liquidacion_au`;
DROP TRIGGER IF EXISTS `trg_liquidacion_ad`;

DELIMITER $$
CREATE TRIGGER `trg_liquidacion_ai` AFTER INSERT ON `liquidacion` FOR EACH ROW
BEGIN
  INSERT INTO `auditoria_liquidacion` (`liquidacionId`, `accion`, `valoresAnteriores`, `valoresNuevos`, `usuarioId`, `usuarioCorreo`)
  VALUES (NEW.id, 'INSERT', NULL,
    JSON_OBJECT('choferId', NEW.choferId, 'anio', NEW.anio, 'mes', NEW.mes,
      'porcentajeComision', NEW.porcentajeComision, 'totalViajes', NEW.totalViajes, 'bruto', NEW.bruto,
      'totalAdicionales', NEW.totalAdicionales, 'totalDescuentos', NEW.totalDescuentos, 'neto', NEW.neto,
      'estado', NEW.estado, 'motivoAnulacion', NEW.motivoAnulacion),
    @auditoria_usuario_id, @auditoria_usuario_correo);
END$$

CREATE TRIGGER `trg_liquidacion_au` AFTER UPDATE ON `liquidacion` FOR EACH ROW
BEGIN
  INSERT INTO `auditoria_liquidacion` (`liquidacionId`, `accion`, `valoresAnteriores`, `valoresNuevos`, `usuarioId`, `usuarioCorreo`)
  VALUES (NEW.id, 'UPDATE',
    JSON_OBJECT('choferId', OLD.choferId, 'anio', OLD.anio, 'mes', OLD.mes,
      'porcentajeComision', OLD.porcentajeComision, 'totalViajes', OLD.totalViajes, 'bruto', OLD.bruto,
      'totalAdicionales', OLD.totalAdicionales, 'totalDescuentos', OLD.totalDescuentos, 'neto', OLD.neto,
      'estado', OLD.estado, 'motivoAnulacion', OLD.motivoAnulacion),
    JSON_OBJECT('choferId', NEW.choferId, 'anio', NEW.anio, 'mes', NEW.mes,
      'porcentajeComision', NEW.porcentajeComision, 'totalViajes', NEW.totalViajes, 'bruto', NEW.bruto,
      'totalAdicionales', NEW.totalAdicionales, 'totalDescuentos', NEW.totalDescuentos, 'neto', NEW.neto,
      'estado', NEW.estado, 'motivoAnulacion', NEW.motivoAnulacion),
    @auditoria_usuario_id, @auditoria_usuario_correo);
END$$

CREATE TRIGGER `trg_liquidacion_ad` AFTER DELETE ON `liquidacion` FOR EACH ROW
BEGIN
  INSERT INTO `auditoria_liquidacion` (`liquidacionId`, `accion`, `valoresAnteriores`, `valoresNuevos`, `usuarioId`, `usuarioCorreo`)
  VALUES (OLD.id, 'DELETE',
    JSON_OBJECT('choferId', OLD.choferId, 'anio', OLD.anio, 'mes', OLD.mes,
      'porcentajeComision', OLD.porcentajeComision, 'totalViajes', OLD.totalViajes, 'bruto', OLD.bruto,
      'totalAdicionales', OLD.totalAdicionales, 'totalDescuentos', OLD.totalDescuentos, 'neto', OLD.neto,
      'estado', OLD.estado, 'motivoAnulacion', OLD.motivoAnulacion),
    NULL, @auditoria_usuario_id, @auditoria_usuario_correo);
END$$
DELIMITER ;
