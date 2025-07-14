import { Grupo } from 'src/entidades/seguridad/grupos/grupos.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToMany, ManyToOne, JoinColumn, JoinTable, OneToOne } from 'typeorm';
import { Camion } from '../registrar viaje/camion/camion.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  Nombre: string;

  @Column()
  Apellido: string;

  @Column()
  Correo: string;

  @Column()
  Contraseña: string;

  @Column()
  Telefono: string;


  @Column({ default: true })
  EstaActivo: boolean;

  @OneToOne(() => Camion, (camion) => camion.camionero)
  camion: Camion;

  @ManyToMany(() => Grupo, grupo => grupo.usuarios)
  @JoinTable({
    name: 'usuario_grupo',         // Nombre de la tabla intermedia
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
}