import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Formulario } from './formulario.entity';
import { Modulo } from '../modulo/modulo.entity';
import { Acciones } from '../acciones/acciones.entity';
import type {
  CreateFormularioDto,
  UpdateFormularioDto,
  FormularioResponseDto,
} from './formulario.dto';

@Injectable()
export class FormularioService {
  constructor(
    @InjectRepository(Formulario)
    private formularioRepository: Repository<Formulario>,
    @InjectRepository(Modulo)
    private moduloRepository: Repository<Modulo>,
    @InjectRepository(Acciones)
    private accionRepository: Repository<Acciones>,
  ) {}

  private toDto(form: Formulario): FormularioResponseDto {
    return {
      id: form.id,
      nombre: form.nombre,
      modulo: form.modulo
        ? { id: form.modulo.id, nombre: form.modulo.nombre }
        : undefined,
      acciones: form.acciones?.map((a) => ({ id: a.id, nombre: a.nombre })),
    };
  }

  async findAll(): Promise<FormularioResponseDto[]> {
    const list = await this.formularioRepository.find({
      relations: ['modulo', 'acciones'],
    });
    return list.map((f) => this.toDto(f));
  }

  async findOne(id: number): Promise<FormularioResponseDto> {
    const form = await this.formularioRepository.findOne({
      where: { id },
      relations: ['modulo', 'acciones'],
    });
    if (!form) throw new NotFoundException(`Formulario con ID ${id} no encontrado`);
    return this.toDto(form);
  }

  async create(dto: CreateFormularioDto): Promise<FormularioResponseDto> {
    const modulo = await this.moduloRepository.findOne({
      where: { id: dto.moduloId },
    });
    if (!modulo) throw new NotFoundException(`Módulo con ID ${dto.moduloId} no encontrado`);
    const form = this.formularioRepository.create({
      nombre: dto.nombre,
      modulo,
    });
    const saved = await this.formularioRepository.save(form);
    if (dto.accionesIds?.length) {
      const acciones = await this.accionRepository.find({
        where: { id: In(dto.accionesIds) },
      });
      saved.acciones = acciones;
      await this.formularioRepository.save(saved);
    }
    return this.findOne(saved.id);
  }

  async update(
    id: number,
    dto: UpdateFormularioDto,
  ): Promise<FormularioResponseDto> {
    const form = await this.formularioRepository.findOne({
      where: { id },
      relations: ['modulo', 'acciones'],
    });
    if (!form) throw new NotFoundException(`Formulario con ID ${id} no encontrado`);
    const modulo = await this.moduloRepository.findOne({
      where: { id: dto.moduloId },
    });
    if (!modulo) throw new NotFoundException(`Módulo con ID ${dto.moduloId} no encontrado`);
    form.nombre = dto.nombre;
    form.modulo = modulo;
    if (dto.accionesIds !== undefined) {
      form.acciones = await this.accionRepository.find({
        where: { id: In(dto.accionesIds) },
      });
    }
    await this.formularioRepository.save(form);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const form = await this.formularioRepository.findOne({ where: { id } });
    if (!form) throw new NotFoundException(`Formulario con ID ${id} no encontrado`);
    await this.formularioRepository.delete(id);
  }
}
