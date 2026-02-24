import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Acciones } from './acciones.entity';
import { Formulario } from '../formulario/formulario.entity';
import type { AccionResponseDto, UpdateAccionDto } from './acciones.dto';

@Injectable()
export class AccionesService {
  constructor(
    @InjectRepository(Acciones)
    private accionRepository: Repository<Acciones>,
    @InjectRepository(Formulario)
    private formularioRepository: Repository<Formulario>,
  ) {}

  private toDto(accion: Acciones): AccionResponseDto {
    return {
      id: accion.id,
      nombre: accion.nombre,
      formularios: accion.formularios?.map((f) => ({ id: f.id, nombre: f.nombre })),
    };
  }

  async findAll(): Promise<AccionResponseDto[]> {
    const list = await this.accionRepository.find({
      relations: ['formularios'],
    });
    return list.map((a) => this.toDto(a));
  }

  async findOne(id: number): Promise<AccionResponseDto> {
    const accion = await this.accionRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!accion) throw new NotFoundException(`Acción con ID ${id} no encontrada`);
    return this.toDto(accion);
  }

  async update(id: number, dto: UpdateAccionDto): Promise<AccionResponseDto> {
    const accion = await this.accionRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!accion) throw new NotFoundException(`Acción con ID ${id} no encontrada`);
    if (dto.nombre !== undefined) accion.nombre = dto.nombre;
    if (dto.formulariosIds !== undefined) {
      accion.formularios = await this.formularioRepository.find({
        where: { id: In(dto.formulariosIds) },
      });
    }
    await this.accionRepository.save(accion);
    return this.findOne(id);
  }
}
