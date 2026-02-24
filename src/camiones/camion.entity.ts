import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Marca } from '../marcas/marca.entity';

@Entity('camion')
export class Camion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  patente: string;

  @Column({ type: 'int' })
  anio: number;

  @Column({ type: 'varchar', length: 255 })
  modelo: string;

  @ManyToOne(() => Marca, { eager: false })
  @JoinColumn({ name: 'marcaId' })
  marca: Marca;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt: Date | null;
}
