import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Param,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { SeguridadService } from '../entidades/seguridad/seguridad.service';
import { UsersService } from '../entidades/seguridad/users/users.service';
import {
  LoginDto,
  RegisterDto,
  ChangePasswordDto,
  ResetPasswordRequestDto,
  ResetPasswordDto,
  RefreshTokenDto,
  AuthResponseDto,
} from './auth.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private seguridadService: SeguridadService,
    private usersService: UsersService,
  ) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('register')
  async register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
    // Type-aware lint can mis-infer Nest-injected service type as error
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call -- AuthService.register is correctly typed
    return this.authService.register(registerDto) as Promise<AuthResponseDto>;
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
      formulariosCount: grupo.formularios?.length ?? 0,
    }));
  }
}
