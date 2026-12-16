-- =============================================================================
-- Migración Etapa 4 (Trabajo de Diploma) - para una base EXISTENTE.
-- Requiere haber corrido antes la 003. Correla UNA sola vez.
-- Agrega la acción "Resetear Clave" al formulario Gestionar Usuarios.
-- Los grupos que ya tenían Gestionar Usuarios completo (Admin, Supervisor) la reciben.
-- =============================================================================
SET @f_usu := (SELECT `id` FROM `formulario` WHERE `nombre` = 'Gestionar Usuarios' LIMIT 1);
SET @a_cambiar := (SELECT `id` FROM `accion` WHERE `nombre` = 'Editar Usuario' LIMIT 1);

INSERT INTO `accion` (`nombre`) VALUES ('Resetear Clave');
SET @a_reset := LAST_INSERT_ID();
INSERT INTO `accion_formulario` (`accion_id`, `formulario_id`) VALUES (@a_reset, @f_usu);

-- Quien podía editar usuarios en ese formulario, ahora también puede resetear la clave
INSERT IGNORE INTO `grupo_permiso` (`grupo_id`, `formulario_id`, `accion_id`)
SELECT gp.`grupo_id`, @f_usu, @a_reset
FROM `grupo_permiso` gp
WHERE gp.`formulario_id` = @f_usu AND gp.`accion_id` = @a_cambiar;
