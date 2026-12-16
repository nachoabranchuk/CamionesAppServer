import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ubicacion } from './ubicacion.entity';
import type { CreateUbicacionDto, UpdateUbicacionDto } from './ubicacion.dto';

@Injectable()
export class UbicacionesService {
  constructor(
    @InjectRepository(Ubicacion)
    private repo: Repository<Ubicacion>,
  ) {}

  async create(dto: CreateUbicacionDto): Promise<Ubicacion> {
    const existing = await this.repo.findOne({
      where: { nombre: dto.nombre },
      withDeleted: true,
    });
    if (existing) {
      if (existing.deletedAt) {
        await this.repo.restore(existing.id);
        await this.repo.update(existing.id, {
          activo: dto.activo ?? true,
          provincia: dto.provincia?.trim() || null,
        });
        return this.repo.findOne({ where: { id: existing.id } }) as Promise<Ubicacion>;
      }
      throw new ConflictException('Ya existe una ubicación con ese nombre');
    }
    const marca = this.repo.create({
      nombre: dto.nombre.trim(),
      provincia: dto.provincia?.trim() || null,
      activo: dto.activo ?? true,
    });
    return this.repo.save(marca);
  }

  async findAll(activoOnly = true): Promise<Ubicacion[]> {
    const qb = this.repo.createQueryBuilder('m');
    if (activoOnly) qb.andWhere('m.activo = :activo', { activo: true });
    return qb.orderBy('m.nombre').getMany();
  }

  async findOne(id: string): Promise<Ubicacion | null> {
    return this.repo.findOne({ where: { id } });
  }

  async update(id: string, dto: UpdateUbicacionDto): Promise<Ubicacion> {
    if (dto.nombre != null) {
      const other = await this.repo.findOne({
        where: { nombre: dto.nombre },
      });
      if (other && other.id !== id) {
        throw new ConflictException('Ya existe una ubicación con ese nombre');
      }
    }
    await this.repo.update(id, dto as Partial<Ubicacion>);
    return this.repo.findOne({ where: { id } }) as Promise<Ubicacion>;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
