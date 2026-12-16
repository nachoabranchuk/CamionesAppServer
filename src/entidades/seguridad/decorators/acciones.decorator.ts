import { SetMetadata, UseGuards, applyDecorators } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ACCIONES_KEY, AccionesGuard } from '../guards/acciones.guard';

/** El endpoint requiere al menos una de las acciones indicadas. */
export const RequiereAcciones = (...acciones: string[]) =>
  SetMetadata(ACCIONES_KEY, acciones);

/**
 * Protege un controlador completo: exige token JWT válido y
 * activa el control de permisos por acción (@RequiereAcciones).
 */
export const Protegido = () =>
  applyDecorators(UseGuards(AuthGuard('jwt'), AccionesGuard));
