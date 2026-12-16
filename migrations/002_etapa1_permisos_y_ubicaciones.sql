-- =============================================================================
-- Migración Etapa 1 (Trabajo de Diploma) - para una base EXISTENTE con datos.
-- Si preferís empezar de cero, corré seed.sql en su lugar (borra todo).
--  1) Permisos por acción: grupo_formulario -> grupo_permiso
--  2) ABM de Ubicaciones: viaje.origen/destino (texto) -> origenId/destinoId
-- =============================================================================

-- 1) PERMISOS POR ACCIÓN ------------------------------------------------------
CREATE TABLE IF NOT EXISTS `grupo_permiso` (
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

-- Cada formulario que tenía el grupo pasa a ser "todas sus acciones"
INSERT IGNORE INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT gf.`grupo_id`, gf.`formulario_id`, af.`accion_id`
FROM `grupo_formulario` gf
JOIN `accion_formulario` af ON af.`formulario_id` = gf.`formulario_id`;

DROP TABLE IF EXISTS `grupo_formulario`;

-- Formulario y acciones de Ubicaciones
INSERT INTO `formulario` (`nombre`, `modulo_id`) VALUES ('Gestionar Ubicaciones', 2);
SET @form_ubic := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Ver Ubicaciones');   SET @a1 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Crear Ubicacion');   SET @a2 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Editar Ubicacion');  SET @a3 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Eliminar Ubicacion'); SET @a4 := LAST_INSERT_ID();
INSERT INTO `accion_formulario` (`accion_id`, `formulario_id`) VALUES
(@a1, @form_ubic), (@a2, @form_ubic), (@a3, @form_ubic), (@a4, @form_ubic);
-- El grupo Admin recibe el formulario nuevo completo
INSERT INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT g.`id`, @form_ubic, af.`accion_id`
FROM `grupo` g JOIN `accion_formulario` af ON af.`formulario_id` = @form_ubic
WHERE LOWER(TRIM(g.`nombre`)) = 'admin';

-- 2) UBICACIONES ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ubicacion` (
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

-- Crear una ubicación por cada origen/destino distinto que ya exista en los viajes
INSERT IGNORE INTO `ubicacion` (`id`, `nombre`)
SELECT UUID(), t.nombre FROM (
  SELECT DISTINCT TRIM(`origen`) AS nombre FROM `viaje` WHERE TRIM(`origen`) <> ''
  UNION
  SELECT DISTINCT TRIM(`destino`) FROM `viaje` WHERE TRIM(`destino`) <> ''
) t;

ALTER TABLE `viaje`
  ADD COLUMN `origenId` char(36) NULL AFTER `fecha`,
  ADD COLUMN `destinoId` char(36) NULL AFTER `origenId`;

SET @old_sql_safe_updates := @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;
UPDATE `viaje` v JOIN `ubicacion` u ON u.`nombre` = TRIM(v.`origen`) SET v.`origenId` = u.`id`;
UPDATE `viaje` v JOIN `ubicacion` u ON u.`nombre` = TRIM(v.`destino`) SET v.`destinoId` = u.`id`;
SET SQL_SAFE_UPDATES = @old_sql_safe_updates;

ALTER TABLE `viaje`
  MODIFY `origenId` char(36) NOT NULL,
  MODIFY `destinoId` char(36) NOT NULL,
  DROP COLUMN `origen`,
  DROP COLUMN `destino`,
  ADD KEY `FK_viaje_origen` (`origenId`),
  ADD KEY `FK_viaje_destino` (`destinoId`),
  ADD CONSTRAINT `FK_viaje_origen` FOREIGN KEY (`origenId`) REFERENCES `ubicacion` (`id`),
  ADD CONSTRAINT `FK_viaje_destino` FOREIGN KEY (`destinoId`) REFERENCES `ubicacion` (`id`);
