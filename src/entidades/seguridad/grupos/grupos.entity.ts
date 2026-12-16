import { User } from 'src/entidades/seguridad/users/users.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  JoinTable,
  OneToMany,
} from 'typeorm';
import { GrupoPermiso } from './grupo-permiso.entity';

@Entity()
export class Grupo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @Column({ name: 'estaActivo', default: true })
  estaActivo: boolean;

  @ManyToMany(() => User, (usuario) => usuario.grupos)
  usuarios: User[];

  /** Acciones puntuales (formulario + acción) que tiene el grupo */
  @OneToMany(() => GrupoPermiso, (permiso) => permiso.grupo, {
    cascade: true,
  })
  permisos: GrupoPermiso[];

  // Composite: un grupo puede contener otros grupos y hereda sus permisos
  @ManyToMany(() => Grupo, (grupo) => grupo.gruposPadres)
  @JoinTable({
    name: 'grupo_jerarquia',
    joinColumn: { name: 'grupo_padre_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'grupo_hijo_id', referencedColumnName: 'id' },
  })
  gruposHijos: Grupo[];

  @ManyToMany(() => Grupo, (grupo) => grupo.gruposHijos)
  gruposPadres: Grupo[];

  esAdmin(): boolean {
    return this.nombre?.trim().toLowerCase() === 'admin';
  }

  tieneAccion(nombreAccion: string): boolean {
    if (!this.estaActivo) return false;
    const buscada = nombreAccion.toLowerCase();
    for (const p of this.permisos ?? []) {
      const nombre = p.accion?.nombre?.toLowerCase();
      if (!nombre) continue;
      const moduloNombre = (p.formulario?.modulo?.nombre ?? '').toLowerCase();
      if (
        nombre === buscada ||
        `${moduloNombre}.${nombre}` === buscada ||
        buscada.endsWith(`.${nombre}`)
      ) {
        return true;
      }
    }
    if (!this.gruposPadres?.length) return false;
    return this.gruposPadres.some((g) => g.tieneAccion(nombreAccion));
  }

  obtenerAcciones(): string[] {
    const acciones = new Set<string>();
    if (!this.estaActivo) return [];
    for (const p of this.permisos ?? []) {
      const moduloNombre =
        p.formulario?.modulo?.nombre ?? p.formulario?.nombre ?? '';
      if (p.accion?.nombre) acciones.add(`${moduloNombre}.${p.accion.nombre}`);
    }
    this.gruposPadres?.forEach((grupo) => {
      grupo.obtenerAcciones().forEach((a) => acciones.add(a));
    });
    return Array.from(acciones);
  }

  obtenerModulos(): string[] {
    const modulos = new Set<string>();
    if (!this.estaActivo) return [];
    for (const p of this.permisos ?? []) {
      if (p.formulario?.modulo?.nombre) modulos.add(p.formulario.modulo.nombre);
    }
    this.gruposPadres?.forEach((grupo) => {
      grupo.obtenerModulos().forEach((m) => modulos.add(m));
    });
    return Array.from(modulos);
  }
}
