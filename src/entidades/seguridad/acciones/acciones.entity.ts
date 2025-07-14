import { Formulario } from "src/entidades/seguridad/formulario/formulario.entity";
import { Grupo } from "src/entidades/seguridad/grupos/grupos.entity";   
import { ManyToMany, PrimaryGeneratedColumn, Column, Entity, JoinColumn, ManyToOne } from "typeorm";

@Entity() 
export class Acciones {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;


  @ManyToMany(() => Grupo, grupo => grupo.acciones)
  usuarios: Grupo[];

  @ManyToOne(() => Formulario, formulario => formulario.acciones)
  @JoinColumn({ name: 'formulario_id' }) // FK explícita
  formulario: Formulario;
}