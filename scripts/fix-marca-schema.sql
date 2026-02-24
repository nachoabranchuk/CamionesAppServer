-- =============================================================================
-- Asegura que marca (y camion) tengan el schema correcto.
-- Ejecutar si ves "Unknown column 'marca.id'" u otro id.
-- ADVERTENCIA: Borra tabla camion (y sus viajes fallan FK). Si tenés viajes,
-- mejor ejecutá el seed completo: mysql -u root -p camiones_app < seed.sql
-- Uso: mysql -u root -p camiones_app < scripts/fix-marca-schema.sql
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `viaje`;
DROP TABLE IF EXISTS `camion`;
DROP TABLE IF EXISTS `marca`;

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

INSERT INTO `marca` (`id`, `nombre`, `activo`) VALUES
('a1000001-0001-4000-8000-000000000001', 'Scania', 1),
('a1000001-0001-4000-8000-000000000002', 'Mercedes-Benz', 1),
('a1000001-0001-4000-8000-000000000003', 'Volvo', 1);

INSERT INTO `camion` (`id`, `patente`, `anio`, `modelo`, `marcaId`, `activo`) VALUES
('d4000004-0004-4000-8000-000000000001', 'AA100BB', 2022, 'R450', 'a1000001-0001-4000-8000-000000000001', 1),
('d4000004-0004-4000-8000-000000000002', 'AB200CD', 2021, 'Actros', 'a1000001-0001-4000-8000-000000000002', 1);

SET FOREIGN_KEY_CHECKS = 1;
