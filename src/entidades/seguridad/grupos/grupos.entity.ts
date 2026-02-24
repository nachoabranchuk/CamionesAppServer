import { Formulario } from 'src/entidades/seguridad/formulario/formulario.entity';
import { User } from 'src/entidades/seguridad/users/users.entity';
import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable } from 'typeorm';

@Entity()
export class Grupo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @Column({ name: 'estaActivo', default: true })
  estaActivo: boolean;

  @ManyToMany(() => User, usuario => usuario.grupos)
  usuarios: User[];

  @ManyToMany(() => Formulario, formulario => formulario.grupos)
  @JoinTable({
    name: 'grupo_formulario',
    joinColumn: { name: 'grupo_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'formulario_id', referencedColumnName: 'id' },
  })
  formularios: Formulario[];

  @ManyToMany(() => Grupo, grupo => grupo.gruposHijos)
  @JoinTable({
    name: 'grupo_jerarquia',
    joinColumn: { name: 'grupo_padre_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'grupo_hijo_id', referencedColumnName: 'id' },
  })
  gruposHijos: Grupo[];

  @ManyToMany(() => Grupo, grupo => grupo.gruposPadres)
  gruposPadres: Grupo[];

  tieneAccion(nombreAccion: string): boolean {
    for (const form of this.formularios ?? []) {
      for (const a of form.acciones ?? []) {
        const moduloNombre = form.modulo?.nombre ?? form.nombre;
        const accionCompleta = `${moduloNombre}.${a.nombre}`;
        if (
          accionCompleta.toLowerCase() === nombreAccion.toLowerCase() ||
          a.nombre.toLowerCase() === nombreAccion.toLowerCase() ||
          nombreAccion.toLowerCase().endsWith(`.${a.nombre.toLowerCase()}`)
        ) {
          return true;
        }
      }
    }
    if (!this.gruposPadres?.length) return false;
    return this.gruposPadres.some((g) => g.tieneAccion(nombreAccion));
  }

  obtenerAcciones(): string[] {
    const acciones = new Set<string>();
    for (const form of this.formularios ?? []) {
      const moduloNombre = form.modulo?.nombre ?? form.nombre;
      for (const a of form.acciones ?? []) {
        acciones.add(`${moduloNombre}.${a.nombre}`);
      }
    }
    this.gruposPadres?.forEach((grupo) => {
      grupo.obtenerAcciones().forEach((a) => acciones.add(a));
    });
    return Array.from(acciones);
  }
}