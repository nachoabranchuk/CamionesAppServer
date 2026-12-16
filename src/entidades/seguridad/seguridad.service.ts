import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users/users.entity';

const RELACIONES_PERMISOS = [
  'grupos',
  'grupos.permisos',
  'grupos.permisos.accion',
  'grupos.permisos.formulario',
  'grupos.permisos.formulario.modulo',
  'grupos.gruposPadres',
  'grupos.gruposPadres.permisos',
  'grupos.gruposPadres.permisos.accion',
  'grupos.gruposPadres.permisos.formulario',
  'grupos.gruposPadres.permisos.formulario.modulo',
];

@Injectable()
export class SeguridadService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  async obtenerUsuario(userId: number): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id: userId },
      relations: RELACIONES_PERMISOS,
    });
  }

  async usuarioPuedeHacer(userId: number, accion: string): Promise<boolean> {
    const usuario = await this.obtenerUsuario(userId);
    return usuario?.tieneAccion(accion) ?? false;
  }

  async usuarioPuedeAccederModulo(
    userId: number,
    moduloNombre: string,
  ): Promise<boolean> {
    const modulos = await this.obtenerModulosAccesibles(userId);
    return modulos.some(
      (m) => m.toLowerCase() === moduloNombre.toLowerCase(),
    );
  }

  async obtenerModulosAccesibles(userId: number): Promise<string[]> {
    const usuario = await this.obtenerUsuario(userId);
    return usuario?.obtenerModulos() ?? [];
  }

  async obtenerAccionesAccesibles(userId: number): Promise<string[]> {
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario) return [];
    return usuario.obtenerAcciones();
  }

  async debugUserPermissions(userId: number) {
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario) {
      return {
        userId,
        grupos: [],
        modulosAccesibles: [],
        accionesAccesibles: [],
      };
    }
    return {
      userId,
      grupos: (usuario.grupos ?? []).map((grupo) => ({
        id: grupo.id,
        nombre: grupo.nombre,
        permisosCount: grupo.permisos?.length ?? 0,
        acciones: grupo.obtenerAcciones(),
      })),
      modulosAccesibles: usuario.obtenerModulos(),
      accionesAccesibles: usuario.obtenerAcciones(),
    };
  }
}
