import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users/users.entity';
import { Grupo } from './grupos/grupos.entity';

@Injectable()
export class SeguridadService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Grupo)
    private grupoRepo: Repository<Grupo>,
  ) {}

  async obtenerUsuario(userId: number): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id: userId },
      relations: [
        'grupos',
        'grupos.formularios',
        'grupos.formularios.acciones',
        'grupos.formularios.modulo',
      ],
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
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario?.grupos?.length) return false;

    for (const grupo of usuario.grupos) {
      if (grupo.formularios) {
        for (const form of grupo.formularios) {
          if (
            form.modulo?.nombre?.toLowerCase() === moduloNombre.toLowerCase()
          ) {
            return true;
          }
        }
      }
      if (grupo.gruposPadres) {
        for (const grupoPadre of grupo.gruposPadres) {
          if (grupoPadre.formularios) {
            for (const form of grupoPadre.formularios) {
              if (
                form.modulo?.nombre?.toLowerCase() ===
                moduloNombre.toLowerCase()
              ) {
                return true;
              }
            }
          }
        }
      }
    }
    return false;
  }

  async obtenerModulosAccesibles(userId: number): Promise<string[]> {
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario?.grupos?.length) return [];

    const modulosSet = new Set<string>();
    for (const grupo of usuario.grupos) {
      if (grupo.formularios) {
        for (const form of grupo.formularios) {
          if (form.modulo?.nombre) modulosSet.add(form.modulo.nombre);
        }
      }
      if (grupo.gruposPadres) {
        for (const grupoPadre of grupo.gruposPadres) {
          if (grupoPadre.formularios) {
            for (const form of grupoPadre.formularios) {
              if (form.modulo?.nombre) modulosSet.add(form.modulo.nombre);
            }
          }
        }
      }
    }
    return Array.from(modulosSet);
  }

  async obtenerAccionesAccesibles(userId: number): Promise<string[]> {
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario) return [];
    return usuario.obtenerAcciones();
  }

  async debugUserPermissions(userId: number): Promise<{
    userId: number;
    grupos: Array<{
      id: number;
      nombre: string;
      formulariosCount: number;
      formularios: Array<{
        id: number;
        nombre: string;
        modulo: string | null;
        accionesCount: number;
      }>;
    }>;
    modulosAccesibles: string[];
    accionesAccesibles: string[];
  }> {
    const usuario = await this.obtenerUsuario(userId);
    if (!usuario) {
      return {
        userId,
        grupos: [],
        modulosAccesibles: [],
        accionesAccesibles: [],
      };
    }

    const modulosAccesibles = await this.obtenerModulosAccesibles(userId);
    const accionesAccesibles = await this.obtenerAccionesAccesibles(userId);
    const grupos =
      usuario.grupos?.map((grupo) => ({
        id: grupo.id,
        nombre: grupo.nombre,
        formulariosCount: grupo.formularios?.length ?? 0,
        formularios: (grupo.formularios ?? []).map((form) => ({
          id: form.id,
          nombre: form.nombre,
          modulo: form.modulo?.nombre ?? null,
          accionesCount: form.acciones?.length ?? 0,
        })),
      })) ?? [];

    return {
      userId,
      grupos,
      modulosAccesibles,
      accionesAccesibles,
    };
  }
}
