import { BadRequestException } from '@nestjs/common';
import {
  EstrategiaCalculo,
  ParametrosConcepto,
  redondear,
} from './estrategia-calculo.interface';

/** Combustible excedente: litros gastados de más (paradas o recorridos innecesarios) × precio por litro */
export class CombustibleStrategy implements EstrategiaCalculo {
  validar(p: ParametrosConcepto): void {
    if (p.litros == null || Number(p.litros) <= 0) {
      throw new BadRequestException(
        'Los litros excedentes deben ser mayores a 0',
      );
    }
    if (p.precioLitro == null || Number(p.precioLitro) <= 0) {
      throw new BadRequestException('El precio por litro debe ser mayor a 0');
    }
  }

  calcular(p: ParametrosConcepto): number {
    return redondear(Number(p.litros) * Number(p.precioLitro));
  }
}
