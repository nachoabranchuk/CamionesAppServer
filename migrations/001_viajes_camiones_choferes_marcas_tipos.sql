-- =============================================================================
-- Migración: Tablas para módulos Viajes, Camiones, Choferes, Marcas, Tipos de Carga
-- Base: camiones_app (MySQL). Ejecutar después del seed de seguridad.
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- Marca
CREATE TABLE IF NOT EXISTS `marca` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_marca_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Tipo Carga
CREATE TABLE IF NOT EXISTS `tipo_carga` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `unidadMedida` enum('KG','TONELADAS','LITROS','METROS_CUBICOS','METROS_CUADRADOS','UNIDADES','CONTENEDOR','OTRO') NOT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Chofer
CREATE TABLE IF NOT EXISTS `chofer` (
  `id` char(36) NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `dni` varchar(20) NOT NULL,
  `telefono` varchar(50) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `activo` tinyint NOT NULL DEFAULT 1,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deletedAt` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_chofer_dni` (`dni`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Camion (nuevo; si existe tabla camion anterior, renombrar a camion_legacy)
CREATE TABLE IF NOT EXISTS `camion` (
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

-- Viaje
CREATE TABLE IF NOT EXISTS `viaje` (
  `id` char(36) NOT NULL,
  `fecha` date NOT NULL,
  `origen` varchar(255) NOT NULL,
  `destino` varchar(255) NOT NULL,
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
  CONSTRAINT `FK_viaje_chofer` FOREIGN KEY (`choferId`) REFERENCES `chofer` (`id`),
  CONSTRAINT `FK_viaje_camion` FOREIGN KEY (`camionId`) REFERENCES `camion` (`id`),
  CONSTRAINT `FK_viaje_tipoCarga` FOREIGN KEY (`tipoCargaId`) REFERENCES `tipo_carga` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
