import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Formulario } from 'src/entidades/seguridad/formulario/formulario.entity';

@Entity()
export class Modulo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @OneToMany(() => Formulario, formulario => formulario.modulo)
  formularios: Formulario[];

}