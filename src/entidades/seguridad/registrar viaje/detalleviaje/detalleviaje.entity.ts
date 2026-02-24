import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { Producto } from '../producto/producto.entity';
import { Viaje } from '../viaje/viaje.entity';

@Entity()
export class Detalleviaje {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  cantidadToneladas: number;

  @Column()
  destino: string;

  @Column()
  distanciaKm: number;

  @Column({ type: 'datetime'})
  fecha: Date;
  
  @Column()
  estado: string;

  @OneToOne(() => Producto, producto => producto.id)
  @JoinColumn({ name: "productoId"})
  producto: Producto;
}