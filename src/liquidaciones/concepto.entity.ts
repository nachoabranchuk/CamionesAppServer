import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ModoCalculo, TipoConcepto } from './liquidacion.enums';

/** Catálogo de conceptos que se pueden sumar o descontar en una liquidación */
@Entity('concepto')
export class Concepto {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  nombre: string;

  @Column({ type: 'enum', enum: TipoConcepto })
  tipo: TipoConcepto;

  @Column({ type: 'enum', enum: ModoCalculo })
  modoCalculo: ModoCalculo;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt: Date | null;
}
