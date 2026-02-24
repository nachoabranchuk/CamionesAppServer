import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '../users/users.entity';

export const ACCIONES_KEY = 'acciones';

@Injectable()
export class AccionesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const accionesRequeridas = this.reflector.getAllAndOverride<string[]>(
      ACCIONES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!accionesRequeridas?.length) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user as User | undefined;

    if (!user) {
      throw new ForbiddenException('Usuario no autenticado');
    }

    if (
      user.grupos?.some(
        (g) => g.nombre?.trim().toLowerCase() === 'admin',
      )
    ) {
      return true;
    }

    const tienePermisos = accionesRequeridas.every((accion) =>
      user.tieneAccion(accion),
    );

    if (!tienePermisos) {
      throw new ForbiddenException(
        `No tienes permisos suficientes. Se requieren: ${accionesRequeridas.join(', ')}`,
      );
    }

    return true;
  }
}
