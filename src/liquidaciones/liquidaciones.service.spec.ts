import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { LiquidacionesService } from './liquidaciones.service';
import { CalculadoraConceptos } from './estrategias/calculadora-conceptos';
import { ModoCalculo, TipoConcepto } from './liquidacion.enums';
import type { Liquidacion } from './liquidacion.entity';
import type { Concepto } from './concepto.entity';
import type { Viaje } from '../viajes/viaje.entity';

/**
 * Pruebas de unidad de LiquidacionesService.calcular (requerimiento core "Calcular sueldos").
 * La base de datos se reemplaza por dobles de prueba (mocks): se prueban solo las reglas de negocio.
 */
describe('LiquidacionesService.calcular', () => {
  const CHOFER_ID = 'c3000003-0003-4000-8000-000000000001';
  const chofer = { id: CHOFER_ID, porcentajeComision: 15 };

  const conceptos: Partial<Concepto>[] = [
    {
      id: 'adelanto',
      nombre: 'Adelanto',
      tipo: TipoConcepto.DESCUENTO,
      modoCalculo: ModoCalculo.MONTO_FIJO,
      activo: true,
    },
    {
      id: 'combustible',
      nombre: 'Combustible',
      tipo: TipoConcepto.DESCUENTO,
      modoCalculo: ModoCalculo.COMBUSTIBLE,
      activo: true,
    },
    {
      id: 'viaticos',
      nombre: 'Viáticos',
      tipo: TipoConcepto.ADICIONAL,
      modoCalculo: ModoCalculo.MONTO_FIJO,
      activo: true,
    },
    {
      id: 'inactivo',
      nombre: 'Viejo',
      tipo: TipoConcepto.DESCUENTO,
      modoCalculo: ModoCalculo.MONTO_FIJO,
      activo: false,
    },
  ];

  const viajes = [
    { id: 'v1', valorTotal: 300000 },
    { id: 'v2', valorTotal: 200000 },
  ] as unknown as Viaje[];

  let choferRepo: { findOne: jest.Mock };
  let service: LiquidacionesService;
  let viajesSpy: jest.SpyInstance;

  // Período pasado fijo para que la prueba no dependa de la fecha de hoy
  const periodo = { choferId: CHOFER_ID, anio: 2025, mes: 11 };

  beforeEach(() => {
    choferRepo = { findOne: jest.fn().mockResolvedValue({ ...chofer }) };
    const repo = {
      manager: { getRepository: jest.fn().mockReturnValue(choferRepo) },
    } as unknown as Repository<Liquidacion>;
    const conceptoRepo = {
      find: jest.fn().mockResolvedValue(conceptos),
    } as unknown as Repository<Concepto>;
    service = new LiquidacionesService(
      repo,
      conceptoRepo,
      new CalculadoraConceptos(),
    );
    viajesSpy = jest
      .spyOn(service, 'viajesLiquidables')
      .mockResolvedValue(viajes);
  });

  it('calcula bruto = suma de viajes × % de comisión y neto = bruto sin conceptos', async () => {
    const r = await service.calcular(periodo);
    expect(r.totalViajes).toBe(500000);
    expect(r.bruto).toBe(75000);
    expect(r.viajes.map((v) => v.comision)).toEqual([45000, 30000]);
    expect(r.neto).toBe(75000);
  });

  it('suma adicionales y resta descuentos (cada uno con su estrategia)', async () => {
    const r = await service.calcular({
      ...periodo,
      conceptos: [
        { conceptoId: 'combustible', litros: 5, precioLitro: 1200 },
        { conceptoId: 'adelanto', valor: 8000 },
        { conceptoId: 'viaticos', valor: 5000 },
      ],
    });
    expect(r.totalDescuentos).toBe(14000);
    expect(r.totalAdicionales).toBe(5000);
    expect(r.neto).toBe(66000);
  });

  it('acepta descuentos justo en el tope del 20% del bruto (valor límite)', async () => {
    const r = await service.calcular({
      ...periodo,
      conceptos: [{ conceptoId: 'adelanto', valor: 15000 }],
    });
    expect(r.neto).toBe(60000);
  });

  it('rechaza descuentos que superan el 20% del bruto por 1 centavo (valor límite)', async () => {
    await expect(
      service.calcular({
        ...periodo,
        conceptos: [{ conceptoId: 'adelanto', valor: 15000.01 }],
      }),
    ).rejects.toThrow('superan el tope del 20% del bruto');
  });

  it('rechaza un mes futuro', async () => {
    const hoy = new Date();
    await expect(
      service.calcular({
        choferId: CHOFER_ID,
        anio: hoy.getFullYear() + 1,
        mes: 1,
      }),
    ).rejects.toThrow('No se puede liquidar un mes futuro');
    expect(viajesSpy).not.toHaveBeenCalled();
  });

  it('rechaza un chofer inexistente', async () => {
    choferRepo.findOne.mockResolvedValue(null);
    await expect(service.calcular(periodo)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rechaza un chofer sin % de comisión válido', async () => {
    choferRepo.findOne.mockResolvedValue({ ...chofer, porcentajeComision: 0 });
    await expect(service.calcular(periodo)).rejects.toThrow(
      'El chofer no tiene un porcentaje de comisión válido',
    );
  });

  it('rechaza si el chofer no tiene viajes finalizados sin liquidar', async () => {
    viajesSpy.mockResolvedValue([]);
    await expect(service.calcular(periodo)).rejects.toThrow(
      'El chofer no tiene viajes finalizados sin liquidar en ese mes',
    );
  });

  it('rechaza un concepto inactivo', async () => {
    await expect(
      service.calcular({
        ...periodo,
        conceptos: [{ conceptoId: 'inactivo', valor: 100 }],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
