import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Grupo } from './grupos.entity';
import { Formulario } from '../formulario/formulario.entity';
import { User } from '../users/users.entity';
import type {
  CreateGrupoDto,
  UpdateGrupoDto,
  GrupoResponseDto,
} from './grupos.dto';

const NOMBRE_GRUPO_ADMIN = 'admin';

function isAdminGroup(grupo: Grupo): boolean {
  return grupo.nombre?.trim().toLowerCase() === NOMBRE_GRUPO_ADMIN;
}

function isUserInAdminGroup(user: User | null): boolean {
  return (
    user?.grupos?.some(
      (g) => g.nombre?.trim().toLowerCase() === NOMBRE_GRUPO_ADMIN,
    ) ?? false
  );
}

@Injectable()
export class GruposService {
  constructor(
    @InjectRepository(Grupo)
    private grupoRepository: Repository<Grupo>,
    @InjectRepository(Formulario)
    private formularioRepository: Repository<Formulario>,
  ) {}

  private toDto(grupo: Grupo): GrupoResponseDto {
    return {
      id: grupo.id,
      nombre: grupo.nombre,
      estaActivo: grupo.estaActivo,
      formularios: grupo.formularios?.map((f) => ({ id: f.id, nombre: f.nombre })),
    };
  }

  async findAll(user?: User | null): Promise<GrupoResponseDto[]> {
    const grupos = await this.grupoRepository.find({
      relations: ['formularios'],
    });
    const dtos = grupos.map((g) => this.toDto(g));
    if (user && !isUserInAdminGroup(user)) {
      return dtos.filter(
        (g) => g.nombre?.trim().toLowerCase() !== NOMBRE_GRUPO_ADMIN,
      );
    }
    return dtos;
  }

  async findOne(id: number, user?: User | null): Promise<GrupoResponseDto> {
    const grupo = await this.grupoRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!grupo) throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    if (
      user &&
      isAdminGroup(grupo) &&
      !isUserInAdminGroup(user)
    ) {
      throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    }
    return this.toDto(grupo);
  }

  async create(dto: CreateGrupoDto): Promise<GrupoResponseDto> {
    const grupo = this.grupoRepository.create({
      nombre: dto.nombre,
      estaActivo: dto.estaActivo ?? true,
    });
    const saved = await this.grupoRepository.save(grupo);
    if (dto.formulariosIds?.length) {
      saved.formularios = await this.formularioRepository.find({
        where: { id: In(dto.formulariosIds) },
      });
      await this.grupoRepository.save(saved);
    }
    return this.findOne(saved.id);
  }

  async update(
    id: number,
    dto: UpdateGrupoDto,
    user?: User | null,
  ): Promise<GrupoResponseDto> {
    const grupo = await this.grupoRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!grupo) throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    if (isAdminGroup(grupo)) {
      throw new ForbiddenException('No se puede modificar el grupo Admin.');
    }
    grupo.nombre = dto.nombre;
    if (dto.estaActivo !== undefined) grupo.estaActivo = dto.estaActivo;
    if (dto.formulariosIds !== undefined) {
      grupo.formularios = await this.formularioRepository.find({
        where: { id: In(dto.formulariosIds) },
      });
    }
    await this.grupoRepository.save(grupo);
    return this.findOne(id, user);
  }

  async remove(id: number): Promise<void> {
    const grupo = await this.grupoRepository.findOne({
      where: { id },
      relations: ['formularios'],
    });
    if (!grupo) throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    if (isAdminGroup(grupo)) {
      throw new ForbiddenException('No se puede eliminar el grupo Admin.');
    }
    await this.grupoRepository.delete(id);
  }
}
