import { BadRequestException } from '@nestjs/common';
import {
  EstrategiaCalculo,
  ParametrosConcepto,
  redondear,
} from './estrategia-calculo.interface';

/** Ej.: adelanto de $50.000, viático de $20.000 */
export class MontoFijoStrategy implements EstrategiaCalculo {
  validar(p: ParametrosConcepto): void {
    if (
      p.valor == null ||
      Number.isNaN(Number(p.valor)) ||
      Number(p.valor) <= 0
    ) {
      throw new BadRequestException('El monto fijo debe ser mayor a 0');
    }
  }

  calcular(p: ParametrosConcepto): number {
    return redondear(Number(p.valor));
  }
}
