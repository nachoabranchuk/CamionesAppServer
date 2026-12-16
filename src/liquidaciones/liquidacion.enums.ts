export enum EstadoLiquidacion {
  BORRADOR = 'BORRADOR',
  CONFIRMADA = 'CONFIRMADA',
  PAGADA = 'PAGADA',
  ANULADA = 'ANULADA',
}

export enum TipoConcepto {
  ADICIONAL = 'ADICIONAL',
  DESCUENTO = 'DESCUENTO',
}

/** Forma de calcular el monto de un concepto: cada una es una estrategia (patrón Strategy) */
export enum ModoCalculo {
  MONTO_FIJO = 'MONTO_FIJO',
  PORCENTAJE_BRUTO = 'PORCENTAJE_BRUTO',
  COMBUSTIBLE = 'COMBUSTIBLE',
}

/** Tope legal de descuentos sobre el bruto (LCT art. 133: 20%) */
export const TOPE_DESCUENTOS = 0.2;
