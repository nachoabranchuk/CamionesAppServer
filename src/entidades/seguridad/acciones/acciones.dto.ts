export interface UpdateAccionDto {
  nombre?: string;
  formulariosIds?: number[];
}

export interface AccionResponseDto {
  id: number;
  nombre: string;
  formularios?: Array<{ id: number; nombre: string }>;
}
