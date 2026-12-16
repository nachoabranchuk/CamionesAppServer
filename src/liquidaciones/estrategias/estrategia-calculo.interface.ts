/** Datos que el usuario carga para un concepto de la liquidación */
export interface ParametrosConcepto {
  valor?: number | null;
  litros?: number | null;
  precioLitro?: number | null;
}

/**
 * Patrón Strategy (comportamiento).
 * Cada forma de calcular un adicional o descuento es una estrategia intercambiable.
 * La liquidación no sabe cómo se calcula cada concepto: se lo pide a la estrategia.
 */
export interface EstrategiaCalculo {
  /** Lanza un error si faltan datos o son inválidos */
  validar(parametros: ParametrosConcepto): void;
  /** Devuelve el monto del concepto (siempre positivo) */
  calcular(parametros: ParametrosConcepto, bruto: number): number;
}

export const redondear = (n: number) => Math.round(n * 100) / 100;
