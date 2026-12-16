import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Chofer } from '../choferes/chofer.entity';
import { EstadoLiquidacion } from './liquidacion.enums';
import { LiquidacionViaje } from './liquidacion-viaje.entity';
import { LiquidacionConcepto } from './liquidacion-concepto.entity';

const decimal = {
  type: 'decimal' as const,
  precision: 14,
  scale: 2,
  transformer: {
    to: (v: number) => v,
    from: (v: string | null) => (v == null ? 0 : Number(v)),
  },
};

/** Liquidación mensual del sueldo de un chofer */
@Entity('liquidacion')
export class Liquidacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Chofer, { eager: false })
  @JoinColumn({ name: 'choferId' })
  chofer: Chofer;

  @Column({ type: 'int' })
  anio: number;

  @Column({ type: 'int' })
  mes: number;

  /** % de comisión del chofer al momento de liquidar (queda fijo aunque después cambie) */
  @Column({ ...decimal, precision: 5 })
  porcentajeComision: number;

  /** Suma del valor total de los viajes finalizados del mes */
  @Column(decimal)
  totalViajes: number;

  @Column(decimal)
  bruto: number;

  @Column(decimal)
  totalAdicionales: number;

  @Column(decimal)
  totalDescuentos: number;

  @Column(decimal)
  neto: number;

  @Column({
    type: 'enum',
    enum: EstadoLiquidacion,
    default: EstadoLiquidacion.BORRADOR,
  })
  estado: EstadoLiquidacion;

  @Column({ type: 'datetime', nullable: true })
  fechaConfirmacion: Date | null;

  @Column({ type: 'datetime', nullable: true })
  fechaPago: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  motivoAnulacion: string | null;

  @OneToMany(() => LiquidacionViaje, (d) => d.liquidacion, { cascade: true })
  viajes: LiquidacionViaje[];

  @OneToMany(() => LiquidacionConcepto, (c) => c.liquidacion, { cascade: true })
  conceptos: LiquidacionConcepto[];

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
