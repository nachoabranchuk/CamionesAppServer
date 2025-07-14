import { Entity, PrimaryGeneratedColumn, Column} from 'typeorm';



@Entity()
export class Producto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @Column()
  tipo: string;

  @Column()
  precio: number;

  @Column({default: false})
  estaEliminado: boolean;
}