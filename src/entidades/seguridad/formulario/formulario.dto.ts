export interface CreateFormularioDto {
  nombre: string;
  moduloId: number;
  accionesIds?: number[];
}

export interface UpdateFormularioDto {
  nombre: string;
  moduloId: number;
  accionesIds?: number[];
}

export interface FormularioResponseDto {
  id: number;
  nombre: string;
  modulo?: { id: number; nombre: string };
  acciones?: Array<{ id: number; nombre: string }>;
}
