-- =============================================================================
-- Migración Etapa 2 (Trabajo de Diploma) - para una base EXISTENTE con datos.
-- Requiere haber corrido antes 002_etapa1_permisos_y_ubicaciones.sql.
-- Si preferís empezar de cero, corré seed.sql en su lugar (borra todo).
--  1) Calcular sueldos: % de comisión por chofer, conceptos y liquidaciones
--  2) Auditoría: trazabilidad de liquidaciones (triggers), sesiones y resguardos
--  3) Seguridad: formularios y acciones nuevas (Admin los recibe completos)
-- Correla UNA sola vez.
-- =============================================================================

ALTER TABLE `chofer` ADD COLUMN `porcentajeComision` decimal(5,2) NOT NULL DEFAULT 15.00 AFTER `email`;

-- =============================================================================
-- CALCULAR SUELDOS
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

-- =============================================================================
-- SEGURIDAD: módulo Sueldos, formularios y acciones nuevas
-- =============================================================================
INSERT INTO `modulo` (`nombre`) VALUES ('Sueldos');
SET @mod_sueldos := LAST_INSERT_ID();
SET @mod_seg := (SELECT `id` FROM `modulo` WHERE `nombre` = 'Seguridad' LIMIT 1);

INSERT INTO `formulario` (`nombre`, `modulo_id`) VALUES ('Calcular Sueldos', @mod_sueldos);           SET @f_liq := LAST_INSERT_ID();
INSERT INTO `formulario` (`nombre`, `modulo_id`) VALUES ('Conceptos de Liquidacion', @mod_sueldos);   SET @f_con := LAST_INSERT_ID();
INSERT INTO `formulario` (`nombre`, `modulo_id`) VALUES ('Auditoria', @mod_seg);                      SET @f_aud := LAST_INSERT_ID();
INSERT INTO `formulario` (`nombre`, `modulo_id`) VALUES ('Resguardo y Restauracion', @mod_seg);       SET @f_res := LAST_INSERT_ID();

INSERT INTO `accion` (`nombre`) VALUES ('Ver Liquidaciones');     SET @a1 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Calcular Sueldos');      SET @a2 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Confirmar Liquidacion'); SET @a3 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Pagar Liquidacion');     SET @a4 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Anular Liquidacion');    SET @a5 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Ver Conceptos');         SET @a6 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Crear Concepto');        SET @a7 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Editar Concepto');       SET @a8 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Eliminar Concepto');     SET @a9 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Ver Auditoria');         SET @a10 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Realizar Resguardo');    SET @a11 := LAST_INSERT_ID();
INSERT INTO `accion` (`nombre`) VALUES ('Restaurar Resguardo');   SET @a12 := LAST_INSERT_ID();

INSERT INTO `accion_formulario` (`accion_id`, `formulario_id`) VALUES
(@a1, @f_liq), (@a2, @f_liq), (@a3, @f_liq), (@a4, @f_liq), (@a5, @f_liq),
(@a6, @f_con), (@a7, @f_con), (@a8, @f_con), (@a9, @f_con),
(@a10, @f_aud),
(@a11, @f_res), (@a12, @f_res);

-- El grupo Admin recibe los 4 formularios completos
INSERT INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT g.`id`, af.`formulario_id`, af.`accion_id`
FROM `grupo` g JOIN `accion_formulario` af ON af.`formulario_id` IN (@f_liq, @f_con, @f_aud, @f_res)
WHERE LOWER(TRIM(g.`nombre`)) = 'admin';
