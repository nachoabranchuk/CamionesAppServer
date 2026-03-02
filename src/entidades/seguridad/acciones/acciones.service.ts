import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Acciones } from './acciones.entity';
import { Formulario } from '../formulario/formulario.entity';
import { Grupo } from '../grupos/grupos.entity';
import type { AccionResponseDto, UpdateAccionDto } from './acciones.dto';

@Injectable()
export class AccionesService {
  constructor(
    @InjectRepository(Acciones)
    private accionRepository: Repository<Acciones>,
    @InjectRepository(Formulario)
    private formularioRepository: Repository<Formulario>,
    @InjectRepository(Grupo)
    private grupoRepository: Repository<Grupo>,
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

  /**
   * Obtiene el nombre de módulo a partir del nombre del formulario.
   * Para este proyecto tenemos solo dos módulos: Seguridad y Operaciones.
   */
  private getModuloNameForFormulario(formularioNombre: string): string {
    const mapa: Record<string, string> = {
      // Formularios de Seguridad
      'Gestionar Usuarios': 'Seguridad',
      'Gestionar Grupos': 'Seguridad',
      'Gestionar Modulos': 'Seguridad',
      'Gestionar Formularios': 'Seguridad',
      'Ver Acciones': 'Seguridad',
      // Formularios de Operaciones
      'Gestionar Viajes': 'Operaciones',
      'Gestionar Choferes': 'Operaciones',
      'Gestionar Camiones': 'Operaciones',
      'Gestionar Marcas': 'Operaciones',
      'Gestionar Tipos de Carga': 'Operaciones',
    };
    return mapa[formularioNombre] ?? 'Seguridad';
  }

  /**
   * Sincroniza acciones predefinidas: hoy sólo se asegura de que cada formulario tenga su módulo correcto.
   * Los datos base (modulos, formularios, acciones, accion_formulario) vienen del seed.sql.
   */
  async synchronizePredefinedActions(): Promise<void> {
    // En CamionesApp las acciones, formularios y módulos se definen íntegramente en seed.sql.
    // No necesitamos hacer ningún ajuste en runtime, dejamos este método como no-op
    // para compatibilidad con AppService.onModuleInit.
    return;
  }

  /**
   * Acciones predefinidas: se leen desde la base (seed.sql)
   * Devuelve una lista simple de claves \"Modulo.Accion\" para usar en el front.
   */
  async getPredefinedActions(): Promise<Array<{ key: string; label: string }>> {
    const acciones = await this.accionRepository.find({
      relations: ['formularios'],
    });

    const result: Array<{ key: string; label: string }> = [];

    for (const accion of acciones) {
      const forms = accion.formularios ?? [];
      if (forms.length === 0) {
        result.push({
          key: `unknown.${accion.nombre}`,
          label: accion.nombre,
        });
      } else {
        for (const form of forms) {
          const moduloNombre = this.getModuloNameForFormulario(form.nombre);
          result.push({
            key: `${moduloNombre}.${accion.nombre}`,
            label: accion.nombre,
          });
        }
      }
    }

    return result;
  }

  /**
   * Devuelve todas las acciones con sus formularios y la clave calculada
   * para verificar que la base está sincronizada con las predefinidas.
   */
  async verifyAccionesMatch(): Promise<{
    totalInDb: number;
    acciones: Array<{
      id: number;
      nombre: string;
      formularios: string[];
      key: string;
    }>;
  }> {
    const acciones = await this.accionRepository.find({
      relations: ['formularios'],
    });

    const mapped = acciones.map((accion) => {
      const forms = accion.formularios ?? [];
      const formulariosNames = forms.map((f) => f.nombre);
      const firstForm = forms[0];
      const moduloNombre = firstForm
        ? this.getModuloNameForFormulario(firstForm.nombre)
        : 'unknown';
      const key =
        forms.length > 0 ? `${moduloNombre}.${accion.nombre}` : `unknown.${accion.nombre}`;

      return {
        id: accion.id,
        nombre: accion.nombre,
        formularios: formulariosNames.length > 0 ? formulariosNames : ['N/A'],
        key,
      };
    });

    return {
      totalInDb: acciones.length,
      acciones: mapped,
    };
  }

  /**
   * Acciones predefinidas con sus formularios y grupos asociados.
   * Se construye completamente desde la base de datos.
   */
  async getPredefinedActionsWithGrupos(): Promise<
    Array<{
      key: string;
      label: string;
      formulario: string;
      accionNombre: string;
      accionId: number;
      formularios: Array<{ id: number; nombre: string }>;
      grupos: Array<{ id: number; nombre: string }>;
      existsInDb: boolean;
      dbId?: number;
    }>
  > {
    const [acciones, grupos] = await Promise.all([
      this.accionRepository.find({
        relations: ['formularios'],
      }),
      this.grupoRepository.find({
        relations: ['formularios', 'formularios.acciones'],
      }),
    ]);

    const result: Array<{
      key: string;
      label: string;
      formulario: string;
      accionNombre: string;
      accionId: number;
      formularios: Array<{ id: number; nombre: string }>;
      grupos: Array<{ id: number; nombre: string }>;
      existsInDb: boolean;
      dbId?: number;
    }> = [];

    for (const accion of acciones) {
      const forms = accion.formularios ?? [];

      if (forms.length === 0) {
        result.push({
          key: `unknown.${accion.nombre}`,
          label: accion.nombre,
          formulario: 'unknown',
          accionNombre: accion.nombre,
          accionId: accion.id,
          formularios: [],
          grupos: [],
          existsInDb: true,
          dbId: accion.id,
        });
        continue;
      }

      for (const form of forms) {
        const moduloNombre = form.modulo?.nombre ?? form.nombre;
        const key = `${moduloNombre}.${accion.nombre}`;

        const gruposQueTienenAccion = grupos.filter((grupo) =>
          (grupo.formularios ?? []).some((f) =>
            (f.acciones ?? []).some((a) => a.id === accion.id),
          ),
        );

        result.push({
          key,
          label: accion.nombre,
          formulario: moduloNombre,
          accionNombre: accion.nombre,
          accionId: accion.id,
          formularios: forms.map((f) => ({ id: f.id, nombre: f.nombre })),
          grupos: gruposQueTienenAccion.map((g) => ({ id: g.id, nombre: g.nombre })),
          existsInDb: true,
          dbId: accion.id,
        });
      }
    }

    return result;
  }
}
