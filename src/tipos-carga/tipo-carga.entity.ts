import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

export enum UnidadMedida {
  KG = 'KG',
  TONELADAS = 'TONELADAS',
  LITROS = 'LITROS',
  METROS_CUBICOS = 'METROS_CUBICOS',
  METROS_CUADRADOS = 'METROS_CUADRADOS',
  UNIDADES = 'UNIDADES',
  CONTENEDOR = 'CONTENEDOR',
  OTRO = 'OTRO',
}

@Entity('tipo_carga')
export class TipoCarga {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  nombre: string;

  @Column({
    type: 'enum',
    enum: UnidadMedida,
  })
  unidadMedida: UnidadMedida;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt: Date | null;
}
