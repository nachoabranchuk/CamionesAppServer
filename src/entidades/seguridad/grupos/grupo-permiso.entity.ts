import { Entity, ManyToOne, JoinColumn, PrimaryColumn } from 'typeorm';
import { Grupo } from './grupos.entity';
import { Formulario } from '../formulario/formulario.entity';
import { Acciones } from '../acciones/acciones.entity';

/**
 * Permiso puntual de un grupo: una acción de un formulario.
 * Permite dar el formulario entero (todas sus acciones) o solo algunas acciones sueltas.
 */
@Entity('grupo_permiso')
export class GrupoPermiso {
  @PrimaryColumn({ name: 'grupo_id' })
  grupoId: number;

  @PrimaryColumn({ name: 'formulario_id' })
  formularioId: number;

  @PrimaryColumn({ name: 'accion_id' })
  accionId: number;

  @ManyToOne(() => Grupo, (grupo) => grupo.permisos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'grupo_id' })
  grupo: Grupo;

  @ManyToOne(() => Formulario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'formulario_id' })
  formulario: Formulario;

  @ManyToOne(() => Acciones, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accion_id' })
  accion: Acciones;
}
