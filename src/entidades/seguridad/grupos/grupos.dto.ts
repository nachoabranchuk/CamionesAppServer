export interface CreateGrupoDto {
  nombre: string;
  estaActivo?: boolean;
  formulariosIds?: number[];
}

export interface UpdateGrupoDto {
  nombre: string;
  estaActivo?: boolean;
  formulariosIds?: number[];
}

export interface GrupoResponseDto {
  id: number;
  nombre: string;
  estaActivo: boolean;
  formularios?: Array<{ id: number; nombre: string }>;
}
