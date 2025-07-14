import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn} from 'typeorm';
import { User } from '../../users/users.entity';



@Entity()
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

  @OneToOne(()=> User, camionero=> camionero.camion)
  @JoinColumn()
  camionero: User;

}