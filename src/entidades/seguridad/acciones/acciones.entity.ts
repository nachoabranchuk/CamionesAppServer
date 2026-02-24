import { Formulario } from 'src/entidades/seguridad/formulario/formulario.entity';
import { ManyToMany, PrimaryGeneratedColumn, Column, Entity } from 'typeorm';

@Entity('accion')
export class Acciones {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @ManyToMany(() => Formulario, formulario => formulario.acciones)
  formularios: Formulario[];
}