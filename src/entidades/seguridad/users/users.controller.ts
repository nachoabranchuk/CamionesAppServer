import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { UsersService } from './users.service';
import {
  CreateUserDto,
  UpdateUserDto,
  UserResponseDto,
} from './users.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../decorators/acciones.decorator';

@Controller('users')
@Protegido()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @RequiereAcciones('Ver Usuarios', 'Crear Usuario', 'Editar Usuario', 'Eliminar Usuario')
  @Get()
  async findAll(): Promise<UserResponseDto[]> {
    return this.usersService.findAll();
  }

  @RequiereAcciones('Ver Usuarios', 'Crear Usuario', 'Editar Usuario', 'Eliminar Usuario')
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<UserResponseDto> {
    return this.usersService.findOne(id);
  }

  @RequiereAcciones('Crear Usuario')
  @Post()
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return this.usersService.create(createUserDto);
  }

  @RequiereAcciones('Editar Usuario')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.update(id, updateUserDto);
  }

  @RequiereAcciones('Resetear Clave')
  @Put(':id/resetear-clave')
  async resetearClave(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { nuevaContrasena: string },
  ): Promise<{ message: string }> {
    await this.usersService.resetearClave(id, body?.nuevaContrasena);
    return { message: 'Contraseña reseteada correctamente.' };
  }

  @RequiereAcciones('Eliminar Usuario')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usersService.remove(id);
  }
}
