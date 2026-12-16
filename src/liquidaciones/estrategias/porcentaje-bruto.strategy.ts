import { BadRequestException } from '@nestjs/common';
import {
  EstrategiaCalculo,
  ParametrosConcepto,
  redondear,
} from './estrategia-calculo.interface';

/** Ej.: 5% del bruto por daño de mercadería */
export class PorcentajeBrutoStrategy implements EstrategiaCalculo {
  validar(p: ParametrosConcepto): void {
    const v = Number(p.valor);
    if (p.valor == null || Number.isNaN(v) || v <= 0 || v > 100) {
      throw new BadRequestException('El porcentaje debe estar entre 0 y 100');
    }
  }

  calcular(p: ParametrosConcepto, bruto: number): number {
    return redondear((bruto * Number(p.valor)) / 100);
  }
}
