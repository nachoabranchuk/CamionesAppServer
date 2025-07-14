import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Acciones } from 'src/entidades/seguridad/acciones/acciones.entity';
import { Modulo } from 'src/entidades/seguridad/modulo/modulo.entity';

@Entity()
export class Formulario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @OneToMany(() => Acciones, accion => accion.formulario)
  acciones: Acciones[];

  @ManyToOne(() => Modulo, modulo => modulo.formulario)
    @JoinColumn({ name: 'formulario_id' }) // FK explícita
    modulo: Modulo;
}