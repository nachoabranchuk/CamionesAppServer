import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { SeguridadService } from '../entidades/seguridad/seguridad.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private seguridadService: SeguridadService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        process.env.JWT_SECRET ||
        'camiones-app-secret-key-change-in-production',
    });
  }

  async validate(payload: { sub: number; correo: string }) {
    return this.seguridadService.obtenerUsuario(payload.sub);
  }
}
