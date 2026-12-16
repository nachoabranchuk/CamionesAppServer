import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Param,
  HttpCode,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { SeguridadService } from '../entidades/seguridad/seguridad.service';
import { UsersService } from '../entidades/seguridad/users/users.service';
import {
  LoginDto,
  ChangePasswordDto,
  ResetPasswordRequestDto,
  ResetPasswordDto,
  RefreshTokenDto,
} from './auth.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private seguridadService: SeguridadService,
    private usersService: UsersService,
  ) {}

  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Request()
    req: { ip?: string; headers: Record<string, string | undefined> },
  ) {
    return this.authService.login(loginDto, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(AuthGuard('jwt'))
  async logout(
    @Request()
    req: {
      user: { id: number; correo: string };
      ip?: string;
      headers: Record<string, string | undefined>;
    },
  ) {
    return this.authService.logout(req.user, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post('change-password')
  @UseGuards(AuthGuard('jwt'))
  async changePassword(
    @Request() req: Request & { user: { id: number } },
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call -- UsersService is correctly typed; type-aware lint mis-infers Nest DI
    await this.usersService.changePassword(
      req.user.id,
      changePasswordDto.currentPassword,
      changePasswordDto.newPassword,
    );
    return { message: 'Contraseña actualizada correctamente.' };
  }

  @Post('request-password-reset')
  async requestPasswordReset(
    @Body() resetPasswordRequestDto: ResetPasswordRequestDto,
  ) {
    return this.usersService.requestPasswordReset(
      resetPasswordRequestDto.correo,
    );
  }

  @Post('reset-password')
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    await this.usersService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
    );
    return { message: 'Contraseña actualizada correctamente.' };
  }

  @Post('refresh-token')
  refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    return { accessToken: refreshTokenDto.refreshToken };
  }

  @Get('modulos-accesibles')
  @UseGuards(AuthGuard('jwt'))
  async getModulosAccesibles(
    @Request() req: Request & { user: { id: number } },
  ) {
    return this.seguridadService.obtenerModulosAccesibles(req.user.id);
  }

  @Get('puede-acceder/:moduloNombre')
  @UseGuards(AuthGuard('jwt'))
  async puedeAccederModulo(
    @Request() req: Request & { user: { id: number } },
    @Param('moduloNombre') moduloNombre: string,
  ) {
    const puedeAcceder = await this.seguridadService.usuarioPuedeAccederModulo(
      req.user.id,
      moduloNombre,
    );
    return { puedeAcceder };
  }

  @Get('acciones-accesibles')
  @UseGuards(AuthGuard('jwt'))
  async getAccionesAccesibles(
    @Request() req: Request & { user: { id: number } },
  ) {
    return this.seguridadService.obtenerAccionesAccesibles(req.user.id);
  }

  @Get('debug-permissions')
  @UseGuards(AuthGuard('jwt'))
  async debugPermissions(@Request() req: Request & { user: { id: number } }) {
    return this.seguridadService.debugUserPermissions(req.user.id);
  }

  @Get('user-grupos')
  @UseGuards(AuthGuard('jwt'))
  async getUserGrupos(@Request() req: Request & { user: { id: number } }) {
    const usuario = await this.seguridadService.obtenerUsuario(req.user.id);
    if (!usuario?.grupos?.length) return [];
    return usuario.grupos.map((grupo) => ({
      id: grupo.id,
      nombre: grupo.nombre,
      estaActivo: grupo.estaActivo,
      permisosCount: grupo.permisos?.length ?? 0,
    }));
  }
}
