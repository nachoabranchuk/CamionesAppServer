import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { spawn } from 'child_process';
import { createHash } from 'crypto';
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
const NOMBRE_VALIDO = /^trucknet_\d{8}_\d{6}(_pre-restauracion|_auto)?\.sql$/;

/** Marca que mysqldump escribe al final cuando el volcado terminó bien */
const MARCA_FIN = 'Dump completed';

export interface ArchivoResguardo {
  archivo: string;
  tamanioBytes: number;
  fecha: Date;
  /** Resultado de la segunda copia (OneDrive / Google Drive), si está configurada */
  copiaExterna?: { carpeta: string; ok: boolean; error?: string } | null;
  /** Huella SHA256 guardada junto al resguardo (archivo .sha256) */
  huella?: string | null;
  /** manual (desde el sistema), automatico (tarea programada) o pre-restauracion */
  origen?: 'manual' | 'automatico' | 'pre-restauracion';
  /** Resguardos viejos eliminados por la política de retención */
  eliminadosPorRetencion?: number;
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
 *
 * Verificación: cada resguardo se controla (no vacío y con la marca final de mysqldump)
 * y se le calcula una huella SHA256 que se guarda en <archivo>.sha256. Antes de restaurar
 * se vuelve a calcular y se compara: si el archivo se dañó o se modificó, no se restaura.
 * Retención: BACKUP_RETENCION_DIAS (30 por defecto) borra los resguardos más viejos.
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
      if (existsSync(`${origen}.sha256`))
        await fs.copyFile(
          `${origen}.sha256`,
          join(carpeta, `${archivo}.sha256`),
        );
      return { carpeta, ok: true };
    } catch (e) {
      return { carpeta, ok: false, error: (e as Error).message };
    }
  }

  private get diasRetencion(): number {
    const n = Number(process.env.BACKUP_RETENCION_DIAS ?? 30);
    return Number.isFinite(n) && n > 0 ? n : 30;
  }

  /** Huella SHA256 de un archivo (se lee por partes, sirve para archivos grandes) */
  private huellaDe(ruta: string): Promise<string> {
    return new Promise((ok, mal) => {
      const hash = createHash('sha256');
      createReadStream(ruta)
        .on('data', (d) => hash.update(d))
        .on('error', mal)
        .on('end', () => ok(hash.digest('hex')));
    });
  }

  /** Huella guardada en <archivo>.sha256 (formato de sha256sum: "huella  archivo") */
  private async huellaGuardada(ruta: string): Promise<string | null> {
    try {
      const txt = await fs.readFile(`${ruta}.sha256`, 'utf8');
      const h = txt.trim().split(/\s+/)[0]?.toLowerCase();
      return /^[0-9a-f]{64}$/.test(h ?? '') ? h : null;
    } catch {
      return null;
    }
  }

  /** Controla que el archivo no esté vacío y que el volcado haya terminado */
  private async verificarCompleto(ruta: string): Promise<void> {
    const st = await fs.stat(ruta);
    if (st.size === 0) throw new Error('El resguardo quedó vacío');
    const fh = await fs.open(ruta, 'r');
    try {
      const largo = Math.min(st.size, 512);
      const buf = Buffer.alloc(largo);
      await fh.read(buf, 0, largo, st.size - largo);
      if (!buf.toString('utf8').includes(MARCA_FIN))
        throw new Error(
          'El resguardo está incompleto (falta la marca final de mysqldump)',
        );
    } finally {
      await fh.close();
    }
  }

  /** Borra de una carpeta los resguardos (y sus .sha256) más viejos que la retención */
  private async limpiarCarpeta(carpeta: string): Promise<number> {
    if (!existsSync(carpeta)) return 0;
    const limite = Date.now() - this.diasRetencion * 24 * 60 * 60 * 1000;
    let borrados = 0;
    for (const archivo of await fs.readdir(carpeta)) {
      if (!NOMBRE_VALIDO.test(archivo)) continue;
      const ruta = join(carpeta, archivo);
      const st = await fs.stat(ruta);
      if (st.mtime.getTime() < limite) {
        await fs.rm(ruta, { force: true });
        await fs.rm(`${ruta}.sha256`, { force: true });
        borrados++;
      }
    }
    return borrados;
  }

  private async aplicarRetencion(): Promise<number> {
    let total = await this.limpiarCarpeta(this.carpeta);
    const externa = this.carpetaExterna;
    if (externa) total += await this.limpiarCarpeta(externa).catch(() => 0);
    return total;
  }

  private origenDe(archivo: string): ArchivoResguardo['origen'] {
    if (archivo.includes('_pre-restauracion')) return 'pre-restauracion';
    if (archivo.includes('_auto')) return 'automatico';
    return 'manual';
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
        const ruta = join(this.carpeta, archivo);
        const st = await fs.stat(ruta);
        return {
          archivo,
          tamanioBytes: st.size,
          fecha: st.mtime,
          huella: await this.huellaGuardada(ruta),
          origen: this.origenDe(archivo),
        };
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
      // Verificación: archivo completo + huella SHA256 guardada al lado
      await this.verificarCompleto(destino);
      const huella = await this.huellaDe(destino);
      await fs.writeFile(`${destino}.sha256`, `${huella}  ${archivo}\n`);
      const st = await fs.stat(destino);
      const copiaExterna = await this.copiarExterno(destino, archivo);
      const eliminadosPorRetencion = await this.aplicarRetencion();
      await this.auditoria.registrarResguardo({
        tipo: 'RESGUARDO',
        archivo,
        tamanioBytes: String(st.size),
        exitoso: true,
        detalle: [
          `SHA256 ${huella}`,
          copiaExterna
            ? copiaExterna.ok
              ? `Copia externa en ${copiaExterna.carpeta}`
              : `Sin copia externa: ${copiaExterna.error}`
            : null,
          eliminadosPorRetencion
            ? `Retención: ${eliminadosPorRetencion} resguardo(s) de más de ${this.diasRetencion} días eliminados`
            : null,
        ]
          .filter(Boolean)
          .join(' | ')
          .slice(0, 1000),
        usuarioId: usuario?.id ?? null,
        usuarioCorreo: usuario?.correo ?? null,
      });
      return {
        archivo,
        tamanioBytes: st.size,
        fecha: st.mtime,
        copiaExterna,
        huella,
        origen: this.origenDe(archivo),
        eliminadosPorRetencion,
      };
    } catch (e) {
      await fs.rm(destino, { force: true });
      await fs.rm(`${destino}.sha256`, { force: true });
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
  ): Promise<{
    message: string;
    resguardoPrevio: string;
    huellaVerificada: boolean;
  }> {
    const ruta = this.rutaSegura(archivo);
    // Verificación previa: el archivo tiene que estar completo y sin cambios
    const guardada = await this.huellaGuardada(ruta);
    try {
      await this.verificarCompleto(ruta);
      if (guardada && (await this.huellaDe(ruta)) !== guardada)
        throw new Error(
          'La huella SHA256 no coincide: el archivo se dañó o fue modificado',
        );
    } catch (e) {
      const detalle = (e as Error).message;
      await this.auditoria.registrarResguardo({
        tipo: 'RESTAURACION',
        archivo,
        tamanioBytes: null,
        exitoso: false,
        detalle: `Verificación fallida: ${detalle}`,
        usuarioId: usuario?.id ?? null,
        usuarioCorreo: usuario?.correo ?? null,
      });
      throw new BadRequestException(`No se restauró. ${detalle}`);
    }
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
      detalle: `${guardada ? 'Huella SHA256 verificada' : 'Sin huella (resguardo anterior a la verificación)'} | Copia previa: ${previo.archivo}`,
      usuarioId: usuario?.id ?? null,
      usuarioCorreo: usuario?.correo ?? null,
    });
    return {
      message: 'Base restaurada correctamente',
      resguardoPrevio: previo.archivo,
      huellaVerificada: !!guardada,
    };
  }

  rutaDescarga(archivo: string): string {
    return this.rutaSegura(archivo);
  }
}
