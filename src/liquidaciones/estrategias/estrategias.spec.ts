import { BadRequestException } from '@nestjs/common';
import { ModoCalculo } from '../liquidacion.enums';
import { CalculadoraConceptos } from './calculadora-conceptos';
import { CombustibleStrategy } from './combustible.strategy';
import { MontoFijoStrategy } from './monto-fijo.strategy';
import { PorcentajeBrutoStrategy } from './porcentaje-bruto.strategy';

/**
 * Pruebas de unidad del patrón Strategy (caja negra).
 * Se usan particiones de equivalencia (valores válidos / inválidos)
 * y análisis de valores límite (0, mínimo válido, 100, apenas más de 100).
 */
describe('Estrategias de cálculo de conceptos', () => {
  const BRUTO = 75000;

  describe('MontoFijoStrategy', () => {
    const s = new MontoFijoStrategy();

    it('devuelve el monto cargado', () => {
      s.validar({ valor: 5000 });
      expect(s.calcular({ valor: 5000 })).toBe(5000);
    });

    it('redondea a 2 decimales', () => {
      expect(s.calcular({ valor: 10.456 })).toBe(10.46);
    });

    it.each([
      ['sin valor', undefined],
      ['cero (límite)', 0],
      ['negativo', -1],
      ['no numérico', Number.NaN],
    ])('rechaza un monto %s', (_caso, valor) => {
      expect(() => s.validar({ valor })).toThrow(BadRequestException);
    });

    it('acepta el mínimo válido (0,01)', () => {
      expect(() => s.validar({ valor: 0.01 })).not.toThrow();
    });
  });

  describe('PorcentajeBrutoStrategy', () => {
    const s = new PorcentajeBrutoStrategy();

    it('calcula el % sobre el bruto', () => {
      expect(s.calcular({ valor: 10 }, BRUTO)).toBe(7500);
    });

    it.each([
      ['0,01% (mínimo)', 0.01],
      ['100% (máximo)', 100],
    ])('acepta el límite %s', (_caso, valor) => {
      expect(() => s.validar({ valor })).not.toThrow();
    });

    it.each([
      ['0%', 0],
      ['100,01%', 100.01],
      ['negativo', -5],
      ['sin valor', null],
    ])('rechaza %s', (_caso, valor) => {
      expect(() => s.validar({ valor })).toThrow(BadRequestException);
    });
  });

  describe('CombustibleStrategy', () => {
    const s = new CombustibleStrategy();

    it('multiplica litros por precio', () => {
      expect(s.calcular({ litros: 5, precioLitro: 1200 })).toBe(6000);
    });

    it('rechaza litros en cero', () => {
      expect(() => s.validar({ litros: 0, precioLitro: 1200 })).toThrow(
        'Los litros excedentes deben ser mayores a 0',
      );
    });

    it('rechaza precio faltante', () => {
      expect(() => s.validar({ litros: 5 })).toThrow(
        'El precio por litro debe ser mayor a 0',
      );
    });
  });

  describe('CalculadoraConceptos (contexto)', () => {
    const calc = new CalculadoraConceptos();

    it('elige la estrategia según el modo de cálculo', () => {
      expect(
        calc.calcular(ModoCalculo.MONTO_FIJO, { valor: 8000 }, BRUTO),
      ).toBe(8000);
      expect(
        calc.calcular(ModoCalculo.PORCENTAJE_BRUTO, { valor: 10 }, BRUTO),
      ).toBe(7500);
      expect(
        calc.calcular(
          ModoCalculo.COMBUSTIBLE,
          { litros: 5, precioLitro: 1200 },
          BRUTO,
        ),
      ).toBe(6000);
    });

    it('valida antes de calcular', () => {
      expect(() =>
        calc.calcular(ModoCalculo.COMBUSTIBLE, { litros: 5 }, BRUTO),
      ).toThrow(BadRequestException);
    });

    it('falla con un modo desconocido', () => {
      expect(() =>
        calc.calcular('OTRO' as ModoCalculo, { valor: 1 }, BRUTO),
      ).toThrow('Modo de cálculo no soportado');
    });
  });
});
