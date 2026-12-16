import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '../users/users.entity';

/** Inyecta el usuario logueado (cargado por la estrategia JWT) */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User | undefined =>
    ctx.switchToHttp().getRequest<{ user?: User }>().user,
);
