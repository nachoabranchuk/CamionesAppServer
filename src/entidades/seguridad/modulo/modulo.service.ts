import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Modulo } from './modulo.entity';
import type { ModuloResponseDto } from './modulo.dto';

@Injectable()
export class ModuloService {
  constructor(
    @InjectRepository(Modulo)
    private moduloRepository: Repository<Modulo>,
  ) {}

  private toDto(modulo: Modulo): ModuloResponseDto {
    return {
      id: modulo.id,
      nombre: modulo.nombre,
      formularios: modulo.formularios?.map((f) => ({ id: f.id, nombre: f.nombre })),
    };
  }

  async findAll(): Promise<ModuloResponseDto[]> {
    const modulos = await this.moduloRepository.find({
      relations: ['formularios'],
    });
    return modulos.map((m) => this.toDto(m));
  }

  async findOne(id: number): Promise<ModuloResponseDto> {
    const modulo = await this.moduloRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!modulo) throw new NotFoundException(`Módulo con ID ${id} no encontrado`);
    return this.toDto(modulo);
  }
}
