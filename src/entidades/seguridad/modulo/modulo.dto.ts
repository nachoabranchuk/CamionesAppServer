export interface ModuloResponseDto {
  id: number;
  nombre: string;
  formularios?: Array<{ id: number; nombre: string }>;
}
