import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Liquidacion } from './liquidacion.entity';
import { Viaje } from '../viajes/viaje.entity';

const decimal = {
  type: 'decimal' as const,
  precision: 14,
  scale: 2,
  transformer: {
    to: (v: number) => v,
    from: (v: string | null) => Number(v ?? 0),
  },
};

/** Viaje incluido en una liquidación y la comisión que generó */
@Entity('liquidacion_viaje')
export class LiquidacionViaje {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Liquidacion, (l) => l.viajes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'liquidacionId' })
  liquidacion: Liquidacion;

  @ManyToOne(() => Viaje, { eager: false })
  @JoinColumn({ name: 'viajeId' })
  viaje: Viaje;

  @Column(decimal)
  valorViaje: number;

  @Column(decimal)
  comision: number;
}
