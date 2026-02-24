import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entidades/seguridad/users/users.entity';
import { SeguridadService } from '../entidades/seguridad/seguridad.service';
import type { LoginDto, RegisterDto, AuthResponseDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private seguridadService: SeguridadService,
  ) {}

  async validateUser(correo: string, contrasena: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { correo },
      relations: ['grupos'],
    });
    if (!user || !user.estaActivo) return null;
    const isMatch = await bcrypt.compare(contrasena, user.contraseña);
    if (!isMatch) return null;
    return user;
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.validateUser(loginDto.correo, loginDto.contrasena);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const modulosAccesibles =
      await this.seguridadService.obtenerModulosAccesibles(user.id);
    const payload = { sub: user.id, correo: user.correo };
    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        correo: user.correo,
        telefono: user.telefono,
        estaActivo: user.estaActivo,
        modulosAccesibles,
      },
    };
  }

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.userRepository.findOne({
      where: { correo: registerDto.correo },
    });
    if (existing) {
      throw new UnauthorizedException('El correo ya está registrado');
    }
    const hashed = await bcrypt.hash(registerDto.contrasena, 10);
    const user = this.userRepository.create({
      nombre: registerDto.nombre,
      apellido: registerDto.apellido,
      correo: registerDto.correo,
      contraseña: hashed,
      telefono: registerDto.telefono,
      estaActivo: true,
    });
    const saved = await this.userRepository.save(user);
    const modulosAccesibles =
      await this.seguridadService.obtenerModulosAccesibles(saved.id);
    const payload = { sub: saved.id, correo: saved.correo };
    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '7d' });
    return {
      accessToken,
      refreshToken,
      user: {
        id: saved.id,
        nombre: saved.nombre,
        apellido: saved.apellido,
        correo: saved.correo,
        telefono: saved.telefono,
        estaActivo: saved.estaActivo,
        modulosAccesibles,
      },
    };
  }
}
