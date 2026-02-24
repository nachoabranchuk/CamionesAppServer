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
import { EstadoViaje } from './estado-viaje.enum';
import { Chofer } from '../choferes/chofer.entity';
import { Camion } from '../camiones/camion.entity';
import { TipoCarga } from '../tipos-carga/tipo-carga.entity';

@Entity('viaje')
export class Viaje {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'date' })
  fecha: Date;

  @Column({ type: 'varchar', length: 255 })
  origen: string;

  @Column({ type: 'varchar', length: 255 })
  destino: string;

  @ManyToOne(() => Chofer, { eager: false })
  @JoinColumn({ name: 'choferId' })
  chofer: Chofer;

  @ManyToOne(() => Camion, { eager: false })
  @JoinColumn({ name: 'camionId' })
  camion: Camion;

  @ManyToOne(() => TipoCarga, { eager: false })
  @JoinColumn({ name: 'tipoCargaId' })
  tipoCarga: TipoCarga;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  kilometrosEstimados: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  pesoEstimado: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  pesoFinal: number | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  valor: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  valorTotal: number;

  @Column({
    type: 'enum',
    enum: EstadoViaje,
    default: EstadoViaje.PENDIENTE,
  })
  estado: EstadoViaje;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt: Date | null;
}
