import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Camion } from './camion.entity';
import { Marca } from '../marcas/marca.entity';
import type { CreateCamionDto, UpdateCamionDto } from './camion.dto';

@Injectable()
export class CamionesService {
  constructor(
    @InjectRepository(Camion)
    private repo: Repository<Camion>,
  ) {}

  async create(dto: CreateCamionDto): Promise<Camion> {
    const existing = await this.repo.findOne({
      where: { patente: dto.patente },
      withDeleted: true,
    });
    if (existing) {
      if (existing.deletedAt) {
        await this.repo.restore(existing.id);
        await this.repo.update(existing.id, {
          anio: dto.anio,
          modelo: dto.modelo,
          marca: { id: dto.marcaId } as Marca,
          activo: dto.activo ?? true,
        });
        return this.repo.findOne({ where: { id: existing.id }, relations: ['marca'] }) as Promise<Camion>;
      }
      throw new ConflictException('Ya existe un camión con esa patente');
    }
    const camion = this.repo.create({
      patente: dto.patente,
      anio: dto.anio,
      modelo: dto.modelo,
      marca: { id: dto.marcaId } as Marca,
      activo: dto.activo ?? true,
    });
    return this.repo.save(camion);
  }

  async findAll(activoOnly = true): Promise<Camion[]> {
    const qb = this.repo.createQueryBuilder('c').leftJoinAndSelect('c.marca', 'marca');
    if (activoOnly) qb.andWhere('c.activo = :activo', { activo: true });
    return qb.orderBy('c.patente').getMany();
  }

  async findOne(id: string): Promise<Camion | null> {
    return this.repo.findOne({ where: { id }, relations: ['marca'] });
  }

  async update(id: string, dto: UpdateCamionDto): Promise<Camion> {
    if (dto.patente != null) {
      const other = await this.repo.findOne({ where: { patente: dto.patente } });
      if (other && other.id !== id) {
        throw new ConflictException('Ya existe un camión con esa patente');
      }
    }
    const camion = await this.repo.findOne({ where: { id } });
    if (!camion) return null as unknown as Camion;
    if (dto.patente != null) camion.patente = dto.patente;
    if (dto.anio != null) camion.anio = dto.anio;
    if (dto.modelo != null) camion.modelo = dto.modelo;
    if (dto.activo != null) camion.activo = dto.activo;
    if (dto.marcaId != null) camion.marca = { id: dto.marcaId } as Marca;
    await this.repo.save(camion);
    return this.repo.findOne({ where: { id }, relations: ['marca'] }) as Promise<Camion>;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
