import { Injectable } from '@nestjs/common';
import { ModoCalculo } from '../liquidacion.enums';
import {
  EstrategiaCalculo,
  ParametrosConcepto,
} from './estrategia-calculo.interface';
import { MontoFijoStrategy } from './monto-fijo.strategy';
import { PorcentajeBrutoStrategy } from './porcentaje-bruto.strategy';
import { CombustibleStrategy } from './combustible.strategy';

/**
 * Contexto del patrón Strategy: elige la estrategia según el modo de cálculo del concepto.
 * Para agregar una forma de cálculo nueva alcanza con crear otra clase y registrarla acá.
 */
@Injectable()
export class CalculadoraConceptos {
  private readonly estrategias = new Map<ModoCalculo, EstrategiaCalculo>([
    [ModoCalculo.MONTO_FIJO, new MontoFijoStrategy()],
    [ModoCalculo.PORCENTAJE_BRUTO, new PorcentajeBrutoStrategy()],
    [ModoCalculo.COMBUSTIBLE, new CombustibleStrategy()],
  ]);

  calcular(
    modo: ModoCalculo,
    parametros: ParametrosConcepto,
    bruto: number,
  ): number {
    const estrategia = this.estrategias.get(modo);
    if (!estrategia) throw new Error(`Modo de cálculo no soportado: ${modo}`);
    estrategia.validar(parametros);
    return estrategia.calcular(parametros, bruto);
  }
}
