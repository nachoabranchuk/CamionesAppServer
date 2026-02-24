import { SetMetadata } from '@nestjs/common';
import { ACCIONES_KEY } from '../guards/acciones.guard';

export const RequiereAcciones = (...acciones: string[]) =>
  SetMetadata(ACCIONES_KEY, acciones);
