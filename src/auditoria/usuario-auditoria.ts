import { EntityManager } from 'typeorm';

export interface UsuarioAuditoria {
  id: number;
  correo: string;
}

/**
 * Guarda el usuario logueado en variables de sesión de MySQL para que
 * los triggers de auditoría sepan quién hizo el cambio.
 * Tiene que llamarse dentro de la misma transacción que la escritura.
 */
export async function setUsuarioAuditoria(
  manager: EntityManager,
  usuario: UsuarioAuditoria | null | undefined,
): Promise<void> {
  await manager.query(
    'SET @auditoria_usuario_id = ?, @auditoria_usuario_correo = ?',
    [usuario?.id ?? null, usuario?.correo ?? null],
  );
}

/**
 * Ejecuta las escrituras en una transacción con el usuario cargado para la auditoría.
 * Al terminar limpia las variables, porque la conexión vuelve al pool y se reutiliza.
 */
export async function conAuditoria<T>(
  manager: EntityManager,
  usuario: UsuarioAuditoria | null | undefined,
  trabajo: (manager: EntityManager) => Promise<T>,
): Promise<T> {
  return manager.transaction(async (tx) => {
    await setUsuarioAuditoria(tx, usuario);
    try {
      return await trabajo(tx);
    } finally {
      await setUsuarioAuditoria(tx, null);
    }
  });
}
