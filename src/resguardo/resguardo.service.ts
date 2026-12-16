import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { spawn } from 'child_process';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  promises as fs,
} from 'fs';
import { join, resolve } from 'path';
import { AuditoriaService } from '../auditoria/auditoria.service';
import type { UsuarioAuditoria } from '../auditoria/usuario-auditoria';

/** Solo nombres generados por el sistema: evita leer o pisar archivos fuera de la carpeta */
const NOMBRE_VALIDO = /^trucknet_\d{8}_\d{6}(_pre-restauracion)?\.sql$/;

export interface ArchivoResguardo {
  archivo: string;
  tamanioBytes: number;
  fecha: Date;
  /** Resultado de la segunda copia (OneDrive / Google Drive), si está configurada */
  copiaExterna?: { carpeta: string; ok: boolean; error?: string } | null;
}

const TABLAS_AUDITORIA = [
  'auditoria_liquidacion',
  'auditoria_sesion',
  'auditoria_resguardo',
];

/**
 * Resguardo completo de la base con mysqldump y restauración con el cliente mysql.
 * Configuración por .env: BACKUP_DIR (carpeta local), BACKUP_DIR_EXTERNO (opcional: segunda copia,
 * por ejemplo una carpeta de OneDrive o Google Drive que se sincroniza con la nube)
 * y MYSQL_BIN_DIR (carpeta bin de MySQL).
 * Las tablas de auditoría no se incluyen, para que restaurar no borre la trazabilidad.
 */
@Injectable()
export class ResguardoService {
  constructor(private auditoria: AuditoriaService) {}

  private get carpeta(): string {
    const dir = resolve(process.env.BACKUP_DIR || './backups');
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    return dir;
  }

  /** Carpeta de la segunda copia (nube). Vacía = no se hace segunda copia */
  private get carpetaExterna(): string | null {
    const dir = process.env.BACKUP_DIR_EXTERNO?.trim();
    return dir ? resolve(dir) : null;
  }

  /** Copia el resguardo a la carpeta externa. Si falla no se pierde el resguardo local. */
  private async copiarExterno(
    origen: string,
    archivo: string,
  ): Promise<ArchivoResguardo['copiaExterna']> {
    const carpeta = this.carpetaExterna;
    if (!carpeta) return null;
    try {
      await fs.mkdir(carpeta, { recursive: true });
      await fs.copyFile(origen, join(carpeta, archivo));
      return { carpeta, ok: true };
    } catch (e) {
      return { carpeta, ok: false, error: (e as Error).message };
    }
  }

  private binario(nombre: 'mysqldump' | 'mysql'): string {
    const dir = process.env.MYSQL_BIN_DIR;
    return dir ? join(dir, nombre) : nombre;
  }

  private conexion() {
    return {
      args: [
        `--host=${process.env.DB_HOST || 'localhost'}`,
        `--port=${process.env.DB_PORT || '3306'}`,
        `--user=${process.env.DB_USERNAME || 'root'}`,
        '--default-character-set=utf8mb4',
      ],
      // La contraseña va por variable de entorno, no en la línea de comandos
      env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD || 'password' },
      base: process.env.DB_DATABASE || 'camiones_app',
    };
  }

  private nombreNuevo(sufijo = ''): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `trucknet_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${sufijo}.sql`;
  }

  private rutaSegura(archivo: string): string {
    if (!NOMBRE_VALIDO.test(archivo))
      throw new BadRequestException('Nombre de archivo inválido');
    const ruta = join(this.carpeta, archivo);
    if (!existsSync(ruta))
      throw new NotFoundException('El resguardo no existe');
    return ruta;
  }

  async listar(): Promise<ArchivoResguardo[]> {
    const archivos = (await fs.readdir(this.carpeta)).filter((a) =>
      NOMBRE_VALIDO.test(a),
    );
    const datos = await Promise.all(
      archivos.map(async (archivo) => {
        const st = await fs.stat(join(this.carpeta, archivo));
        return { archivo, tamanioBytes: st.size, fecha: st.mtime };
      }),
    );
    return datos.sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  }

  private ejecutarDump(destino: string): Promise<void> {
    const { args, env, base } = this.conexion();
    return new Promise((ok, mal) => {
      // Las tablas de auditoría quedan afuera del resguardo: así una restauración
      // nunca borra la trazabilidad (quién hizo qué y cuándo) ni el propio registro del resguardo.
      const ignoradas = TABLAS_AUDITORIA.map(
        (t) => `--ignore-table=${base}.${t}`,
      );
      const proc = spawn(
        this.binario('mysqldump'),
        [
          ...args,
          '--single-transaction',
          '--routines',
          '--triggers',
          '--add-drop-table',
          ...ignoradas,
          base,
        ],
        { env },
      );
      const salida = createWriteStream(destino);
      let error = '';
      proc.stdout.pipe(salida);
      proc.stderr.on('data', (d: Buffer) => (error += d.toString()));
      proc.on('error', (e) => mal(e));
      proc.on('close', (code) => {
        // Se espera a que el archivo termine de escribirse antes de seguir
        salida.end(() => {
          if (code === 0) ok();
          else mal(new Error(error || `mysqldump terminó con código ${code}`));
        });
      });
    });
  }

  async resguardar(
    usuario?: UsuarioAuditoria,
    sufijo = '',
  ): Promise<ArchivoResguardo> {
    const archivo = this.nombreNuevo(sufijo);
    const destino = join(this.carpeta, archivo);
    try {
      await this.ejecutarDump(destino);
      const st = await fs.stat(destino);
      const copiaExterna = await this.copiarExterno(destino, archivo);
      await this.auditoria.registrarResguardo({
        tipo: 'RESGUARDO',
        archivo,
        tamanioBytes: String(st.size),
        exitoso: true,
        detalle: copiaExterna
          ? copiaExterna.ok
            ? `Copia externa en ${copiaExterna.carpeta}`
            : `Sin copia externa: ${copiaExterna.error}`.slice(0, 1000)
          : null,
        usuarioId: usuario?.id ?? null,
        usuarioCorreo: usuario?.correo ?? null,
      });
      return { archivo, tamanioBytes: st.size, fecha: st.mtime, copiaExterna };
    } catch (e) {
      await fs.rm(destino, { force: true });
      const detalle = (e as Error).message.slice(0, 1000);
      await this.auditoria.registrarResguardo({
        tipo: 'RESGUARDO',
        archivo,
        tamanioBytes: null,
        exitoso: false,
        detalle,
        usuarioId: usuario?.id ?? null,
        usuarioCorreo: usuario?.correo ?? null,
      });
      throw new InternalServerErrorException(
        `No se pudo generar el resguardo. Revisá MYSQL_BIN_DIR en el .env. Detalle: ${detalle}`,
      );
    }
  }

  async restaurar(
    archivo: string,
    usuario?: UsuarioAuditoria,
  ): Promise<{ message: string; resguardoPrevio: string }> {
    const ruta = this.rutaSegura(archivo);
    // Antes de pisar la base se guarda una copia del estado actual
    const previo = await this.resguardar(usuario, '_pre-restauracion');
    const { args, env, base } = this.conexion();
    try {
      await new Promise<void>((ok, mal) => {
        const proc = spawn(this.binario('mysql'), [...args, base], { env });
        let error = '';
        proc.stderr.on('data', (d: Buffer) => (error += d.toString()));
        proc.on('error', (e) => mal(e));
        proc.on('close', (code) =>
          code === 0
            ? ok()
            : mal(new Error(error || `mysql terminó con código ${code}`)),
        );
        createReadStream(ruta).pipe(proc.stdin);
      });
    } catch (e) {
      const detalle = (e as Error).message.slice(0, 1000);
      await this.auditoria.registrarResguardo({
        tipo: 'RESTAURACION',
        archivo,
        tamanioBytes: null,
        exitoso: false,
        detalle,
        usuarioId: usuario?.id ?? null,
        usuarioCorreo: usuario?.correo ?? null,
      });
      throw new InternalServerErrorException(
        `No se pudo restaurar: ${detalle}`,
      );
    }
    await this.auditoria.registrarResguardo({
      tipo: 'RESTAURACION',
      archivo,
      tamanioBytes: null,
      exitoso: true,
      detalle: `Copia previa: ${previo.archivo}`,
      usuarioId: usuario?.id ?? null,
      usuarioCorreo: usuario?.correo ?? null,
    });
    return {
      message: 'Base restaurada correctamente',
      resguardoPrevio: previo.archivo,
    };
  }

  rutaDescarga(archivo: string): string {
    return this.rutaSegura(archivo);
  }
}
