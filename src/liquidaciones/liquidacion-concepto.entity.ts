import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Liquidacion } from './liquidacion.entity';
import { Concepto } from './concepto.entity';
import { ModoCalculo, TipoConcepto } from './liquidacion.enums';

const decimal = {
  type: 'decimal' as const,
  precision: 14,
  scale: 2,
  nullable: true,
  transformer: {
    to: (v: number | null) => v,
    from: (v: string | null) => (v == null ? null : Number(v)),
  },
};

/** Adicional o descuento aplicado a una liquidación */
@Entity('liquidacion_concepto')
export class LiquidacionConcepto {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Liquidacion, (l) => l.conceptos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'liquidacionId' })
  liquidacion: Liquidacion;

  @ManyToOne(() => Concepto, { eager: true })
  @JoinColumn({ name: 'conceptoId' })
  concepto: Concepto;

  @Column({ type: 'enum', enum: TipoConcepto })
  tipo: TipoConcepto;

  @Column({ type: 'enum', enum: ModoCalculo })
  modoCalculo: ModoCalculo;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  /** Monto fijo o porcentaje, según el modo de cálculo */
  @Column(decimal)
  valor: number | null;

  @Column(decimal)
  litros: number | null;

  @Column(decimal)
  precioLitro: number | null;

  @Column({ ...decimal, nullable: false })
  monto: number;
}
