import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

/**
 * @deprecated Usar entidad en src/camiones/camion.entity.ts (nuevo módulo de camiones).
 * Esta entidad se mantiene solo por compatibilidad con código legacy.
 */
@Entity('camion_legacy')
export class Camion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  patente: string;

  @Column()
  marca: string;

  @Column()
  modelo: string;

  @Column()
  anio: number;
}