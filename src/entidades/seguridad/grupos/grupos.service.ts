import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Grupo } from './grupos.entity';
import { GrupoPermiso } from './grupo-permiso.entity';
import { Formulario } from '../formulario/formulario.entity';
import { User } from '../users/users.entity';
import type {
  CreateGrupoDto,
  UpdateGrupoDto,
  GrupoResponseDto,
  PermisoDto,
} from './grupos.dto';

const RELACIONES = ['permisos', 'permisos.formulario', 'permisos.accion'];

@Injectable()
export class GruposService {
  constructor(
    @InjectRepository(Grupo)
    private grupoRepository: Repository<Grupo>,
    @InjectRepository(Formulario)
    private formularioRepository: Repository<Formulario>,
    private dataSource: DataSource,
  ) {}

  private async toDto(grupo: Grupo): Promise<GrupoResponseDto> {
    const permisos = grupo.permisos ?? [];
    const formIds = [...new Set(permisos.map((p) => p.formularioId))];
    const forms = formIds.length
      ? await this.formularioRepository.find({
          where: { id: In(formIds) },
          relations: ['acciones'],
        })
      : [];
    return {
      id: grupo.id,
      nombre: grupo.nombre,
      estaActivo: grupo.estaActivo,
      formularios: forms.map((f) => {
        const asignadas = permisos.filter((p) => p.formularioId === f.id).length;
        return {
          id: f.id,
          nombre: f.nombre,
          completo: asignadas === (f.acciones?.length ?? 0),
        };
      }),
      permisos: permisos.map((p) => ({
        formularioId: p.formularioId,
        formulario: p.formulario?.nombre ?? '',
        accionId: p.accionId,
        accion: p.accion?.nombre ?? '',
      })),
    };
  }

  async findAll(user?: User | null): Promise<GrupoResponseDto[]> {
    const grupos = await this.grupoRepository.find({ relations: RELACIONES });
    const visibles =
      user && !user.esAdmin() ? grupos.filter((g) => !g.esAdmin()) : grupos;
    return Promise.all(visibles.map((g) => this.toDto(g)));
  }

  async findOne(id: number, user?: User | null): Promise<GrupoResponseDto> {
    const grupo = await this.grupoRepository.findOne({
      where: { id },
      relations: RELACIONES,
    });
    if (!grupo || (user && grupo.esAdmin() && !user.esAdmin())) {
      throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    }
    return this.toDto(grupo);
  }

  /** Valida que cada acción pertenezca realmente al formulario indicado */
  private async validarPermisos(permisos: PermisoDto[]): Promise<PermisoDto[]> {
    const unicos = new Map<string, PermisoDto>();
    permisos.forEach((p) => unicos.set(`${p.formularioId}-${p.accionId}`, p));
    const lista = [...unicos.values()];
    if (!lista.length) return [];
    const formIds = [...new Set(lista.map((p) => p.formularioId))];
    const forms = await this.formularioRepository.find({
      where: { id: In(formIds) },
      relations: ['acciones'],
    });
    for (const p of lista) {
      const form = forms.find((f) => f.id === p.formularioId);
      if (!form) {
        throw new BadRequestException(
          `El formulario ${p.formularioId} no existe`,
        );
      }
      if (!form.acciones?.some((a) => a.id === p.accionId)) {
        throw new BadRequestException(
          `La acción ${p.accionId} no pertenece al formulario "${form.nombre}"`,
        );
      }
    }
    return lista;
  }

  private async guardarPermisos(grupoId: number, permisos: PermisoDto[]) {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(GrupoPermiso, { grupoId });
      if (permisos.length) {
        await manager.insert(
          GrupoPermiso,
          permisos.map((p) => ({
            grupoId,
            formularioId: p.formularioId,
            accionId: p.accionId,
          })),
        );
      }
    });
  }

  async create(dto: CreateGrupoDto): Promise<GrupoResponseDto> {
    const permisos = await this.validarPermisos(dto.permisos ?? []);
    const existente = await this.grupoRepository.findOne({
      where: { nombre: dto.nombre.trim() },
    });
    if (existente) {
      throw new BadRequestException('Ya existe un grupo con ese nombre');
    }
    const saved = await this.grupoRepository.save(
      this.grupoRepository.create({
        nombre: dto.nombre.trim(),
        estaActivo: dto.estaActivo ?? true,
      }),
    );
    await this.guardarPermisos(saved.id, permisos);
    return this.findOne(saved.id);
  }

  async update(
    id: number,
    dto: UpdateGrupoDto,
    user?: User | null,
  ): Promise<GrupoResponseDto> {
    const grupo = await this.grupoRepository.findOne({ where: { id } });
    if (!grupo) throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    if (grupo.esAdmin()) {
      throw new ForbiddenException('No se puede modificar el grupo Admin.');
    }
    grupo.nombre = dto.nombre.trim();
    if (dto.estaActivo !== undefined) grupo.estaActivo = dto.estaActivo;
    await this.grupoRepository.save(grupo);
    if (dto.permisos !== undefined) {
      await this.guardarPermisos(id, await this.validarPermisos(dto.permisos));
    }
    return this.findOne(id, user);
  }

  async remove(id: number): Promise<void> {
    const grupo = await this.grupoRepository.findOne({
      where: { id },
      relations: ['usuarios'],
    });
    if (!grupo) throw new NotFoundException(`Grupo con ID ${id} no encontrado`);
    if (grupo.esAdmin()) {
      throw new ForbiddenException('No se puede eliminar el grupo Admin.');
    }
    if (grupo.usuarios?.length) {
      throw new BadRequestException(
        'No se puede eliminar un grupo que tiene usuarios asignados',
      );
    }
    await this.grupoRepository.delete(id);
  }
}
