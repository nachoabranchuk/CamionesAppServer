# Funciones compartidas por backup.ps1, restore.ps1 y programar-resguardo.ps1.
# Usan la misma configuración (.env) y el mismo formato de archivos que el sistema,
# así los resguardos hechos por terminal aparecen en la pantalla Resguardo y Restauración.
# Compatible con Windows PowerShell 5.1 y PowerShell 7.

$ErrorActionPreference = 'Stop'

# Carpeta raíz del back (CamionesAppServer): dos niveles arriba de este archivo
$Script:Raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

# Mismos nombres que acepta el sistema
$Script:NombreValido = '^trucknet_\d{8}_\d{6}(_pre-restauracion|_auto)?\.sql$'
$Script:MarcaFin = 'Dump completed'
$Script:TablasAuditoria = @('auditoria_liquidacion', 'auditoria_sesion', 'auditoria_resguardo')
$Script:Utf8SinBom = New-Object System.Text.UTF8Encoding($false)

function Leer-Env {
    $ruta = Join-Path $Script:Raiz '.env'
    $cfg = @{}
    if (-not (Test-Path $ruta)) { throw "No se encontró el archivo .env en $Script:Raiz" }
    foreach ($linea in Get-Content -Path $ruta -Encoding UTF8) {
        $l = $linea.Trim()
        if ($l -eq '' -or $l.StartsWith('#')) { continue }
        $i = $l.IndexOf('=')
        if ($i -lt 1) { continue }
        $clave = $l.Substring(0, $i).Trim()
        $valor = $l.Substring($i + 1).Trim()
        if ($valor.Length -ge 2 -and (($valor.StartsWith('"') -and $valor.EndsWith('"')) -or ($valor.StartsWith("'") -and $valor.EndsWith("'")))) {
            $valor = $valor.Substring(1, $valor.Length - 2)
        }
        $cfg[$clave] = $valor
    }
    return $cfg
}

function Valor($cfg, $clave, $porDefecto) {
    if ($cfg.ContainsKey($clave) -and $cfg[$clave] -ne '') { return $cfg[$clave] }
    return $porDefecto
}

# Una ruta relativa del .env (ej. ./backups) se toma desde la raíz del back, igual que el sistema
function Ruta-Absoluta($ruta) {
    if ([System.IO.Path]::IsPathRooted($ruta)) { return [System.IO.Path]::GetFullPath($ruta) }
    return [System.IO.Path]::GetFullPath((Join-Path $Script:Raiz $ruta))
}

function Obtener-Config {
    $cfg = Leer-Env
    $externa = Valor $cfg 'BACKUP_DIR_EXTERNO' ''
    $dias = 30
    $n = 0
    if ([int]::TryParse((Valor $cfg 'BACKUP_RETENCION_DIAS' '30'), [ref]$n) -and $n -gt 0) { $dias = $n }
    $c = [pscustomobject]@{
        Host      = Valor $cfg 'DB_HOST' 'localhost'
        Puerto    = Valor $cfg 'DB_PORT' '3306'
        Usuario   = Valor $cfg 'DB_USERNAME' 'root'
        Clave     = Valor $cfg 'DB_PASSWORD' 'password'
        Base      = Valor $cfg 'DB_DATABASE' 'camiones_app'
        Carpeta   = Ruta-Absoluta (Valor $cfg 'BACKUP_DIR' './backups')
        Externa   = $(if ($externa) { Ruta-Absoluta $externa } else { $null })
        BinDir    = Valor $cfg 'MYSQL_BIN_DIR' ''
        Retencion = $dias
    }
    if (-not (Test-Path $c.Carpeta)) { New-Item -ItemType Directory -Path $c.Carpeta | Out-Null }
    return $c
}

function Escribir-Log($cfg, $mensaje, $nivel = 'INFO') {
    $linea = '{0} [{1}] {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $nivel, $mensaje
    [System.IO.File]::AppendAllText((Join-Path $cfg.Carpeta 'resguardo.log'), $linea + [Environment]::NewLine, $Script:Utf8SinBom)
    $color = 'Gray'
    if ($nivel -eq 'OK') { $color = 'Green' } elseif ($nivel -eq 'ERROR') { $color = 'Red' } elseif ($nivel -eq 'AVISO') { $color = 'Yellow' }
    Write-Host $linea -ForegroundColor $color
}

function Binario($cfg, $nombre) {
    if ($cfg.BinDir) {
        $exe = Join-Path $cfg.BinDir "$nombre.exe"
        if (Test-Path $exe) { return $exe }
        return (Join-Path $cfg.BinDir $nombre)
    }
    return $nombre
}

function Comillas($texto) { return '"' + $texto + '"' }

# Ejecuta mysqldump / mysql. La contraseña va por variable de entorno (MYSQL_PWD),
# nunca en la línea de comandos. Devuelve código de salida, salida y errores.
function Ejecutar-MySql($cfg, $programa, [string[]]$argumentos, $entrada = $null) {
    $tmpOut = [System.IO.Path]::GetTempFileName()
    $tmpErr = [System.IO.Path]::GetTempFileName()
    $base = @("--host=$($cfg.Host)", "--port=$($cfg.Puerto)", "--user=$($cfg.Usuario)", '--default-character-set=utf8mb4')
    $todos = ($base + $argumentos) | ForEach-Object { if ($_ -match '\s') { Comillas $_ } else { $_ } }
    $anterior = $env:MYSQL_PWD
    $env:MYSQL_PWD = $cfg.Clave
    try {
        $params = @{
            FilePath               = (Binario $cfg $programa)
            ArgumentList           = ($todos -join ' ')
            NoNewWindow            = $true
            Wait                   = $true
            PassThru               = $true
            RedirectStandardOutput = $tmpOut
            RedirectStandardError  = $tmpErr
        }
        if ($entrada) { $params['RedirectStandardInput'] = $entrada }
        try {
            $proc = Start-Process @params
        } catch {
            throw "No se pudo ejecutar $programa. Revisá MYSQL_BIN_DIR en el .env. Detalle: $($_.Exception.Message)"
        }
        $errores = (Get-Content -Raw -Path $tmpErr -ErrorAction SilentlyContinue)
        if ($errores) {
            # Se descarta el aviso estándar de MySQL sobre contraseñas
            $errores = (($errores -split "`r?`n") | Where-Object { $_ -and $_ -notmatch 'Using a password|MYSQL_PWD' }) -join ' '
        }
        return [pscustomobject]@{
            Codigo  = $proc.ExitCode
            Salida  = (Get-Content -Raw -Path $tmpOut -ErrorAction SilentlyContinue)
            Errores = $errores
        }
    } finally {
        $env:MYSQL_PWD = $anterior
        Remove-Item $tmpOut, $tmpErr -Force -ErrorAction SilentlyContinue
    }
}

function Huella-De($ruta) {
    return (Get-FileHash -Algorithm SHA256 -Path $ruta).Hash.ToLower()
}

# Huella guardada en <archivo>.sha256 (formato de sha256sum: "huella  archivo")
function Huella-Guardada($ruta) {
    $f = "$ruta.sha256"
    if (-not (Test-Path $f)) { return $null }
    $h = ((Get-Content -Raw -Path $f).Trim() -split '\s+')[0].ToLower()
    if ($h -match '^[0-9a-f]{64}$') { return $h }
    return $null
}

function Guardar-Huella($ruta, $huella) {
    $nombre = Split-Path -Leaf $ruta
    [System.IO.File]::WriteAllText("$ruta.sha256", "$huella  $nombre`n", $Script:Utf8SinBom)
}

# El archivo no tiene que estar vacío y tiene que terminar con la marca de mysqldump
function Verificar-Completo($ruta) {
    $info = Get-Item $ruta
    if ($info.Length -eq 0) { throw 'El resguardo quedó vacío' }
    $largo = [int][Math]::Min($info.Length, 512)
    $buf = New-Object byte[] $largo
    $fs = [System.IO.File]::OpenRead($ruta)
    try {
        [void]$fs.Seek(-$largo, [System.IO.SeekOrigin]::End)
        [void]$fs.Read($buf, 0, $largo)
    } finally { $fs.Close() }
    if (-not [System.Text.Encoding]::UTF8.GetString($buf).Contains($Script:MarcaFin)) {
        throw 'El resguardo está incompleto (falta la marca final de mysqldump)'
    }
}

function Limpiar-Carpeta($carpeta, $dias) {
    if (-not $carpeta -or -not (Test-Path $carpeta)) { return 0 }
    $limite = (Get-Date).AddDays(-$dias)
    $borrados = 0
    Get-ChildItem -Path $carpeta -File | Where-Object { $_.Name -match $Script:NombreValido -and $_.LastWriteTime -lt $limite } | ForEach-Object {
        Remove-Item $_.FullName -Force
        Remove-Item "$($_.FullName).sha256" -Force -ErrorAction SilentlyContinue
        $borrados++
    }
    return $borrados
}

function Texto-Sql($valor) {
    if ($null -eq $valor) { return 'NULL' }
    return "'" + ($valor -replace '\\', '\\' -replace "'", "''") + "'"
}

# Deja el registro en auditoria_resguardo, igual que cuando se hace desde el sistema.
# Si falla, no se corta el resguardo: solo se avisa en el log.
function Registrar-Auditoria($cfg, $tipo, $archivo, $tamanio, [bool]$exitoso, $detalle, $quien) {
    if ($detalle -and $detalle.Length -gt 1000) { $detalle = $detalle.Substring(0, 1000) }
    $tam = 'NULL'
    if ($null -ne $tamanio) { $tam = [string]$tamanio }
    $sql = "INSERT INTO auditoria_resguardo (tipo, archivo, tamanioBytes, exitoso, detalle, usuarioId, usuarioCorreo, fecha) VALUES ({0}, {1}, {2}, {3}, {4}, NULL, {5}, NOW());" -f `
        (Texto-Sql $tipo), (Texto-Sql $archivo), $tam, ([int]$exitoso), (Texto-Sql $detalle), (Texto-Sql $quien)
    $tmp = [System.IO.Path]::GetTempFileName()
    try {
        [System.IO.File]::WriteAllText($tmp, $sql, $Script:Utf8SinBom)
        $r = Ejecutar-MySql $cfg 'mysql' @($cfg.Base) $tmp
        if ($r.Codigo -ne 0) { Escribir-Log $cfg "No se pudo registrar en auditoría: $($r.Errores)" 'AVISO' }
    } catch {
        Escribir-Log $cfg "No se pudo registrar en auditoría: $($_.Exception.Message)" 'AVISO'
    } finally {
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    }
}

function Quien($automatico) {
    if ($automatico) { return 'tarea programada' }
    return "terminal ($env:USERNAME)"
}
