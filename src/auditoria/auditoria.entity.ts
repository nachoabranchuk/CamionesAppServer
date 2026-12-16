import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Trazabilidad de las liquidaciones. La llenan los triggers de MySQL
 * (trg_liquidacion_ai / _au / _ad) con los valores anteriores y nuevos.
 */
@Entity('auditoria_liquidacion')
export class AuditoriaLiquidacion {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'char', length: 36 })
  liquidacionId: string;

  @Column({ type: 'enum', enum: ['INSERT', 'UPDATE', 'DELETE'] })
  accion: 'INSERT' | 'UPDATE' | 'DELETE';

  @Column({ type: 'json', nullable: true })
  valoresAnteriores: Record<string, unknown> | null;

  @Column({ type: 'json', nullable: true })
  valoresNuevos: Record<string, unknown> | null;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  usuarioCorreo: string | null;

  @Column({ type: 'datetime' })
  fecha: Date;
}

export type TipoEventoSesion = 'LOGIN' | 'LOGOUT' | 'LOGIN_FALLIDO';

/** Inicios y cierres de sesión */
@Entity('auditoria_sesion')
export class AuditoriaSesion {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @Column({ type: 'varchar', length: 255 })
  correo: string;

  @Column({ type: 'enum', enum: ['LOGIN', 'LOGOUT', 'LOGIN_FALLIDO'] })
  tipo: TipoEventoSesion;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ip: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;

  @Column({ type: 'datetime' })
  fecha: Date;
}

/** Registro de cada resguardo o restauración realizada */
@Entity('auditoria_resguardo')
export class AuditoriaResguardo {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'enum', enum: ['RESGUARDO', 'RESTAURACION'] })
  tipo: 'RESGUARDO' | 'RESTAURACION';

  @Column({ type: 'varchar', length: 255 })
  archivo: string;

  @Column({ type: 'bigint', nullable: true })
  tamanioBytes: string | null;

  @Column({ type: 'boolean' })
  exitoso: boolean;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  detalle: string | null;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  usuarioCorreo: string | null;

  @Column({ type: 'datetime' })
  fecha: Date;
}
