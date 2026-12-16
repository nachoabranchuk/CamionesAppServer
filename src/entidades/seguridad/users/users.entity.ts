import { Grupo } from 'src/entidades/seguridad/grupos/grupos.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToMany, JoinTable } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nombre: string;

  @Column()
  apellido: string;

  @Column()
  correo: string;

  @Column()
  contraseña: string;

  @Column()
  telefono: string;

  @Column({ default: true })
  estaActivo: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  resetPasswordToken: string | null;

  @Column({ type: 'datetime', nullable: true })
  resetPasswordExpires: Date | null;

  @ManyToMany(() => Grupo, grupo => grupo.usuarios)
  @JoinTable({
    name: 'usuario_grupo',
    joinColumn: {
      name: 'usuario_id',
      referencedColumnName: 'id',
    },
    inverseJoinColumn: {
      name: 'grupo_id',
      referencedColumnName: 'id',
    },
  })
  grupos: Grupo[];

  tieneAccion(nombreAccion: string): boolean {
    if (!this.grupos?.length) return false;
    if (this.esAdmin()) return true;
    return this.grupos.some((grupo) => grupo.tieneAccion(nombreAccion));
  }

  esAdmin(): boolean {
    return this.grupos?.some((g) => g.esAdmin() && g.estaActivo) ?? false;
  }

  obtenerModulos(): string[] {
    if (!this.grupos?.length) return [];
    const modulos = new Set<string>();
    this.grupos.forEach((g) => g.obtenerModulos().forEach((m) => modulos.add(m)));
    return Array.from(modulos);
  }

  obtenerAcciones(): string[] {
    if (!this.grupos?.length) return [];
    const acciones = new Set<string>();
    this.grupos.forEach((grupo) => {
      grupo.obtenerAcciones().forEach((a) => acciones.add(a));
    });
    return Array.from(acciones);
  }
}