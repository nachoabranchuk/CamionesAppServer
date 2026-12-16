import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { MailerService } from '@nestjs-modules/mailer';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { User } from './users.entity';
import { Grupo } from '../grupos/grupos.entity';
import type {
  CreateUserDto,
  UpdateUserDto,
  UserResponseDto,
} from './users.dto';

const NOMBRE_GRUPO_ADMIN = 'admin';

function isAdminGroup(grupo: Grupo): boolean {
  return grupo.nombre?.trim().toLowerCase() === NOMBRE_GRUPO_ADMIN;
}

function userHasAdminGroup(user: User): boolean {
  return user.grupos?.some((g) => isAdminGroup(g)) ?? false;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Grupo)
    private grupoRepository: Repository<Grupo>,
    private mailerService: MailerService,
  ) {}

  private toDto(user: User): UserResponseDto {
    return {
      id: user.id,
      nombre: user.nombre,
      apellido: user.apellido,
      correo: user.correo,
      telefono: user.telefono,
      estaActivo: user.estaActivo,
      grupos: user.grupos?.map((g) => ({
        id: g.id,
        nombre: g.nombre,
        estado: g.estaActivo,
      })),
    };
  }

  async findAll(): Promise<UserResponseDto[]> {
    const users = await this.usersRepository.find({
      relations: ['grupos'],
    });
    return users.map((u) => this.toDto(u));
  }

  async findOne(id: number): Promise<UserResponseDto> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['grupos'],
    });
    if (!user) throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    return this.toDto(user);
  }

  findByEmail(correo: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ correo });
  }

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const existing = await this.usersRepository.findOne({
      where: { correo: dto.correo },
    });
    if (existing) throw new BadRequestException('El correo ya está registrado');
    const hashed = await bcrypt.hash(dto.contrasena, 10);
    const user = this.usersRepository.create({
      nombre: dto.nombre,
      apellido: dto.apellido,
      correo: dto.correo,
      contraseña: hashed,
      telefono: dto.telefono,
      estaActivo: dto.estaActivo ?? true,
    });
    const saved = await this.usersRepository.save(user);
    if (dto.gruposIds?.length) {
      const grupos = await this.grupoRepository.findBy({
        id: In(dto.gruposIds),
      });
      const gruposSinAdmin = grupos.filter((g) => !isAdminGroup(g));
      saved.grupos = gruposSinAdmin;
      await this.usersRepository.save(saved);
    }
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateUserDto): Promise<UserResponseDto> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['grupos'],
    });
    if (!user) throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    user.nombre = dto.nombre;
    user.apellido = dto.apellido;
    user.correo = dto.correo;
    user.telefono = dto.telefono;
    if (dto.estaActivo !== undefined) user.estaActivo = dto.estaActivo;
    if (dto.gruposIds !== undefined) {
      const grupos = await this.grupoRepository.findBy({
        id: In(dto.gruposIds),
      });
      const gruposFiltrados = grupos.filter((g) => !isAdminGroup(g));
      const tieneAdmin = userHasAdminGroup(user);
      if (tieneAdmin) {
        const adminGrupo = user.grupos?.find((g) => isAdminGroup(g));
        user.grupos = adminGrupo
          ? [...gruposFiltrados, adminGrupo]
          : gruposFiltrados;
      } else {
        user.grupos = gruposFiltrados;
      }
    }
    await this.usersRepository.save(user);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['grupos'],
    });
    if (!user) throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    if (userHasAdminGroup(user)) {
      throw new ForbiddenException(
        'No se puede eliminar al usuario que pertenece al grupo Admin.',
      );
    }
    await this.usersRepository.delete(id);
  }

  async requestPasswordReset(
    correo: string,
  ): Promise<{ token: string; message: string }> {
    const user = await this.findByEmail(correo);
    if (!user) {
      return {
        token: '',
        message: 'Si el correo existe, recibirás instrucciones para restablecer la contraseña.',
      };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date();
    expires.setHours(expires.getHours() + 1);

    user.resetPasswordToken = token;
    user.resetPasswordExpires = expires;
    await this.usersRepository.save(user);

    const frontendUrl =
      process.env.FRONTEND_URL?.replace(/\/+$/, '') ||
      'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    await this.mailerService.sendMail({
      to: user.correo,
      subject: 'Instrucciones para restablecer tu contraseña',
      text: `Has solicitado restablecer tu contraseña en Camiones System.\n\nSigue este enlace para continuar:\n${resetLink}\n\nSi no solicitaste este cambio, puedes ignorar este correo.`,
      html: `<p>Has solicitado restablecer tu contraseña en <strong>Camiones System</strong>.</p>
<p>Sigue este enlace para continuar (vigente por 1 hora):</p>
<p><a href="${resetLink}" target="_blank" rel="noopener noreferrer">${resetLink}</a></p>
<p>Si no solicitaste este cambio, puedes ignorar este correo.</p>`,
    });

    return {
      token,
      message:
        'Si el correo existe, recibirás instrucciones para restablecer la contraseña.',
    };
  }

  /** Reglas mínimas de una contraseña nueva */
  private validarClaveNueva(clave: string | undefined): string {
    if (typeof clave !== 'string' || clave.length < 8)
      throw new BadRequestException(
        'La contraseña nueva debe tener al menos 8 caracteres',
      );
    if (clave.length > 72)
      throw new BadRequestException(
        'La contraseña nueva no puede superar los 72 caracteres',
      );
    return clave;
  }

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const nueva = this.validarClaveNueva(newPassword);
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    const valid = await bcrypt.compare(currentPassword ?? '', user.contraseña);
    // 400 y no 401: un 401 haría que el front intente renovar la sesión o la cierre
    if (!valid) throw new BadRequestException('La contraseña actual es incorrecta');
    if (await bcrypt.compare(nueva, user.contraseña))
      throw new BadRequestException(
        'La contraseña nueva tiene que ser distinta de la actual',
      );
    user.contraseña = await bcrypt.hash(nueva, 10);
    await this.usersRepository.save(user);
  }

  /** El administrador le asigna una contraseña nueva a un usuario (Resetear Clave) */
  async resetearClave(id: number, nuevaContrasena: string): Promise<void> {
    const nueva = this.validarClaveNueva(nuevaContrasena);
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    user.contraseña = await bcrypt.hash(nueva, 10);
    // Si tenía un link de recuperación pendiente, deja de servir
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await this.usersRepository.save(user);
  }

  async resetPassword(token: string, nuevaContraseña: string): Promise<void> {
    const user = await this.usersRepository.findOne({
      where: { resetPasswordToken: token },
    });

    if (!user) {
      throw new NotFoundException('Token de reseteo inválido o expirado.');
    }

    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      throw new BadRequestException('El token de reseteo ha expirado.');
    }

    user.contraseña = await bcrypt.hash(nuevaContraseña, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await this.usersRepository.save(user);
  }
}