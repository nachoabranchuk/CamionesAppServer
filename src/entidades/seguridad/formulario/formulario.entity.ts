import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { Acciones } from 'src/entidades/seguridad/acciones/acciones.entity';
import { Modulo } from 'src/entidades/seguridad/modulo/modulo.entity';
import { Grupo } from 'src/entidades/seguridad/grupos/grupos.entity';

@Entity()
export class Formulario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @ManyToOne(() => Modulo, modulo => modulo.formularios)
  @JoinColumn({
    name: 'modulo_id',
    foreignKeyConstraintName: 'FK_formulario_modulo',
  })
  modulo: Modulo;

  @ManyToMany(() => Acciones, accion => accion.formularios)
  @JoinTable({
    name: 'accion_formulario',
    joinColumn: { name: 'formulario_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'accion_id', referencedColumnName: 'id' },
  })
  acciones: Acciones[];

  @ManyToMany(() => Grupo, grupo => grupo.formularios)
  grupos: Grupo[];
}