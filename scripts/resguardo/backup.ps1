<#
.SYNOPSIS
    Resguardo (backup) completo de la base de TruckNet desde la terminal.

.DESCRIPTION
    Hace lo mismo que el botón "Generar resguardo" del sistema, sin necesidad de tener el back levantado:
      1. mysqldump de la base (sin las tablas de auditoría) a BACKUP_DIR.
      2. Verifica que el archivo esté completo (marca "Dump completed").
      3. Calcula la huella SHA256 y la guarda en <archivo>.sha256.
      4. Copia ambos archivos a BACKUP_DIR_EXTERNO (OneDrive), si está configurado.
      5. Borra los resguardos con más de BACKUP_RETENCION_DIAS días (30 por defecto).
      6. Lo registra en la auditoría de resguardos y en BACKUP_DIR\resguardo.log.
    Lee la configuración del .env del back.

.PARAMETER Automatico
    Lo usa la tarea programada: el archivo termina en _auto y la auditoría dice "tarea programada".

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\resguardo\backup.ps1
#>
param(
    [switch]$Automatico,
    # Uso interno de restore.ps1 (copia previa a una restauración)
    [ValidateSet('', '_pre-restauracion')]
    [string]$Sufijo = ''
)

. (Join-Path $PSScriptRoot 'comun.ps1')

$cfg = Obtener-Config
$sufijoFinal = $Sufijo
if ($Automatico) { $sufijoFinal = '_auto' }
$quien = Quien $Automatico
$archivo = 'trucknet_{0}{1}.sql' -f (Get-Date -Format 'yyyyMMdd_HHmmss'), $sufijoFinal
$destino = Join-Path $cfg.Carpeta $archivo

Escribir-Log $cfg "Iniciando resguardo de la base '$($cfg.Base)' en $destino"
try {
    $argumentos = @('--single-transaction', '--routines', '--triggers', '--add-drop-table', "--result-file=$destino")
    foreach ($t in $Script:TablasAuditoria) { $argumentos += "--ignore-table=$($cfg.Base).$t" }
    $argumentos += $cfg.Base
    $r = Ejecutar-MySql $cfg 'mysqldump' $argumentos
    if ($r.Codigo -ne 0) {
        $msg = $r.Errores
        if (-not $msg) { $msg = "mysqldump terminó con código $($r.Codigo)" }
        throw $msg
    }

    # Verificación + huella
    Verificar-Completo $destino
    $huella = Huella-De $destino
    Guardar-Huella $destino $huella
    $tamanio = (Get-Item $destino).Length
    Escribir-Log $cfg ("Resguardo verificado: {0} ({1:N1} KB) SHA256 {2}" -f $archivo, ($tamanio / 1KB), $huella) 'OK'

    $detalle = @("SHA256 $huella")

    # Segunda copia (OneDrive / Google Drive)
    if ($cfg.Externa) {
        try {
            if (-not (Test-Path $cfg.Externa)) { New-Item -ItemType Directory -Path $cfg.Externa | Out-Null }
            Copy-Item $destino -Destination $cfg.Externa -Force
            Copy-Item "$destino.sha256" -Destination $cfg.Externa -Force
            $detalle += "Copia externa en $($cfg.Externa)"
            Escribir-Log $cfg "Copia externa en $($cfg.Externa)" 'OK'
        } catch {
            $detalle += "Sin copia externa: $($_.Exception.Message)"
            Escribir-Log $cfg "No se pudo hacer la copia externa: $($_.Exception.Message)" 'AVISO'
        }
    }

    # Retención
    $borrados = Limpiar-Carpeta $cfg.Carpeta $cfg.Retencion
    if ($cfg.Externa) { $borrados += Limpiar-Carpeta $cfg.Externa $cfg.Retencion }
    if ($borrados -gt 0) {
        $detalle += "Retención: $borrados resguardo(s) de más de $($cfg.Retencion) días eliminados"
        Escribir-Log $cfg "Retención: se eliminaron $borrados resguardo(s) de más de $($cfg.Retencion) días"
    }

    Registrar-Auditoria $cfg 'RESGUARDO' $archivo $tamanio $true ($detalle -join ' | ') $quien
    Write-Output $destino
    exit 0
} catch {
    $msg = $_.Exception.Message
    Remove-Item $destino, "$destino.sha256" -Force -ErrorAction SilentlyContinue
    Escribir-Log $cfg "Falló el resguardo: $msg" 'ERROR'
    Registrar-Auditoria $cfg 'RESGUARDO' $archivo $null $false $msg $quien
    exit 1
}
