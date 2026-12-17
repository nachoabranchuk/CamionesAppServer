<#
.SYNOPSIS
    Restauración de la base de TruckNet desde un resguardo, por terminal.

.DESCRIPTION
    1. Muestra los resguardos disponibles (BACKUP_DIR) y pide elegir uno, o usa -Archivo / -Ruta.
    2. Verifica el archivo: completo (marca "Dump completed") y huella SHA256 igual a la guardada.
       Si no pasa la verificación, NO restaura.
    3. Pide confirmar escribiendo RESTAURAR (salvo -Si).
    4. Hace un resguardo previo del estado actual (_pre-restauracion), para poder volver atrás.
    5. Restaura con el cliente mysql y muestra la cantidad de registros de las tablas principales.
    6. Lo registra en la auditoría de resguardos y en BACKUP_DIR\resguardo.log.
    Las tablas de auditoría no se tocan: los resguardos no las incluyen.

.PARAMETER Archivo
    Nombre de un resguardo de BACKUP_DIR (ej. trucknet_20261217_030000_auto.sql).

.PARAMETER Ruta
    Ruta completa a un resguardo en otra carpeta (ej. la copia de OneDrive si se perdió la local).

.PARAMETER Si
    No pide confirmación.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\resguardo\restore.ps1
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\resguardo\restore.ps1 -Ruta "C:\Users\yo\OneDrive\TruckNet-backups\trucknet_20261217_030000_auto.sql"
#>
param(
    [string]$Archivo,
    [string]$Ruta,
    [switch]$Si
)

. (Join-Path $PSScriptRoot 'comun.ps1')

$cfg = Obtener-Config
$quien = Quien $false

# 1. Elegir el resguardo
if ($Ruta) {
    if (-not (Test-Path $Ruta)) { Write-Host "No existe el archivo $Ruta" -ForegroundColor Red; exit 1 }
    $elegido = (Resolve-Path $Ruta).Path
} elseif ($Archivo) {
    if ($Archivo -notmatch $Script:NombreValido) { Write-Host 'Nombre de archivo inválido' -ForegroundColor Red; exit 1 }
    $elegido = Join-Path $cfg.Carpeta $Archivo
    if (-not (Test-Path $elegido)) { Write-Host "No existe $elegido" -ForegroundColor Red; exit 1 }
} else {
    $lista = @(Get-ChildItem -Path $cfg.Carpeta -File | Where-Object { $_.Name -match $Script:NombreValido } | Sort-Object LastWriteTime -Descending)
    if ($lista.Count -eq 0) { Write-Host "No hay resguardos en $($cfg.Carpeta)" -ForegroundColor Yellow; exit 1 }
    Write-Host ''
    Write-Host "Resguardos en $($cfg.Carpeta):" -ForegroundColor Cyan
    for ($i = 0; $i -lt $lista.Count; $i++) {
        $f = $lista[$i]
        $marca = '         '
        if (Test-Path "$($f.FullName).sha256") { $marca = '[SHA256] ' }
        Write-Host ('  {0,3}) {1}{2}  {3:dd/MM/yyyy HH:mm}  {4,10:N1} KB' -f ($i + 1), $marca, $f.Name, $f.LastWriteTime, ($f.Length / 1KB))
    }
    Write-Host ''
    $sel = Read-Host 'Número del resguardo a restaurar (Enter para cancelar)'
    $n = 0
    if (-not [int]::TryParse($sel, [ref]$n) -or $n -lt 1 -or $n -gt $lista.Count) { Write-Host 'Cancelado.'; exit 1 }
    $elegido = $lista[$n - 1].FullName
}
$nombre = Split-Path -Leaf $elegido

# 2. Verificación
Escribir-Log $cfg "Verificando $elegido"
$guardada = Huella-Guardada $elegido
try {
    Verificar-Completo $elegido
    if ($guardada) {
        $actual = Huella-De $elegido
        if ($actual -ne $guardada) { throw 'La huella SHA256 no coincide: el archivo se dañó o fue modificado' }
        Escribir-Log $cfg "Huella SHA256 verificada ($actual)" 'OK'
    } else {
        Escribir-Log $cfg 'El resguardo no tiene archivo .sha256 (es anterior a la verificación): solo se controló que esté completo' 'AVISO'
    }
} catch {
    $msg = $_.Exception.Message
    Escribir-Log $cfg "No se restauró. $msg" 'ERROR'
    Registrar-Auditoria $cfg 'RESTAURACION' $nombre $null $false "Verificación fallida: $msg" $quien
    exit 1
}

# 3. Confirmación
if (-not $Si) {
    Write-Host ''
    Write-Host "ATENCIÓN: se va a reemplazar la base '$($cfg.Base)' con el contenido de $nombre." -ForegroundColor Yellow
    Write-Host 'Antes se guarda una copia del estado actual (_pre-restauracion).' -ForegroundColor Yellow
    $conf = Read-Host 'Escribí RESTAURAR para continuar'
    if ($conf -cne 'RESTAURAR') { Write-Host 'Cancelado. No se modificó nada.'; exit 1 }
}

# 4. Resguardo previo
$previo = & (Join-Path $PSScriptRoot 'backup.ps1') -Sufijo '_pre-restauracion'
if ($LASTEXITCODE -ne 0 -or -not $previo) {
    Escribir-Log $cfg 'No se restauró: no se pudo hacer el resguardo previo' 'ERROR'
    Registrar-Auditoria $cfg 'RESTAURACION' $nombre $null $false 'No se pudo hacer el resguardo previo' $quien
    exit 1
}
$previo = Split-Path -Leaf ([string]($previo | Select-Object -Last 1))

# 5. Restauración
Escribir-Log $cfg "Restaurando $nombre en la base '$($cfg.Base)'..."
$r = Ejecutar-MySql $cfg 'mysql' @($cfg.Base) $elegido
if ($r.Codigo -ne 0) {
    $msg = $r.Errores
    if (-not $msg) { $msg = "mysql terminó con código $($r.Codigo)" }
    Escribir-Log $cfg "Falló la restauración: $msg. La copia previa es $previo" 'ERROR'
    Registrar-Auditoria $cfg 'RESTAURACION' $nombre $null $false $msg $quien
    exit 1
}

$verif = 'Sin huella (resguardo anterior a la verificación)'
if ($guardada) { $verif = 'Huella SHA256 verificada' }
Registrar-Auditoria $cfg 'RESTAURACION' $nombre $null $true "$verif | Copia previa: $previo | Por terminal" $quien
Escribir-Log $cfg "Base restaurada correctamente desde $nombre (copia previa: $previo)" 'OK'

# Control rápido: registros por tabla
$tablas = @('user', 'chofer', 'camion', 'ubicacion', 'viaje', 'liquidacion', 'concepto')
$sql = ($tablas | ForEach-Object { "SELECT '$_', COUNT(*) FROM ``$_``" }) -join ' UNION ALL '
$c = Ejecutar-MySql $cfg 'mysql' @('-N', '-B', '-e', $sql, $cfg.Base)
if ($c.Codigo -eq 0 -and $c.Salida) {
    Write-Host ''
    Write-Host 'Registros después de restaurar:' -ForegroundColor Cyan
    foreach ($linea in ($c.Salida -split "`r?`n" | Where-Object { $_ })) {
        $p = $linea -split "`t"
        Write-Host ('  {0,-12} {1,6}' -f $p[0], $p[1])
    }
}
exit 0
