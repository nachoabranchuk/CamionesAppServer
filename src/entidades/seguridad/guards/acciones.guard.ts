import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '../users/users.entity';

export const ACCIONES_KEY = 'acciones';

/**
 * Controla en el back que el usuario logueado tenga permiso para ejecutar el endpoint.
 * El endpoint se marca con @RequiereAcciones('Accion A', 'Accion B'):
 * alcanza con que el usuario tenga AL MENOS UNA de esas acciones.
 * Los usuarios del grupo Admin pasan siempre.
 */
@Injectable()
export class AccionesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const accionesRequeridas = this.reflector.getAllAndOverride<string[]>(
      ACCIONES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!accionesRequeridas?.length) return true;

    const request = context.switchToHttp().getRequest<{ user?: User }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    if (!user.estaActivo) {
      throw new ForbiddenException('Usuario inactivo');
    }

    const tienePermiso = accionesRequeridas.some((accion) =>
      user.tieneAccion(accion),
    );

    if (!tienePermiso) {
      throw new ForbiddenException(
        `No tenés permisos suficientes. Se requiere alguna de: ${accionesRequeridas.join(', ')}`,
      );
    }

    return true;
  }
}
