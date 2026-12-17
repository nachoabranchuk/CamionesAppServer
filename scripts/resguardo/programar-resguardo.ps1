<#
.SYNOPSIS
    Crea (o quita) la tarea programada de Windows que hace el resguardo automático diario.

.DESCRIPTION
    Registra la tarea "TruckNet - Resguardo diario" en el Programador de tareas de Windows.
    Todos los días a la hora indicada ejecuta backup.ps1 -Automatico (archivo *_auto.sql).
    Si la PC estaba apagada a esa hora, el resguardo se hace apenas se vuelve a encender
    (opción "Ejecutar la tarea lo antes posible si se perdió un inicio programado").
    Se ejecuta con el usuario actual mientras tiene la sesión iniciada (así OneDrive sube la copia).

.PARAMETER Hora
    Hora del resguardo diario, formato HH:mm. Por defecto 03:00.

.PARAMETER Quitar
    Elimina la tarea programada.

.PARAMETER Probar
    Después de crearla, la ejecuta una vez para verificar que funciona.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\resguardo\programar-resguardo.ps1 -Hora 21:00 -Probar
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\resguardo\programar-resguardo.ps1 -Quitar
#>
param(
    [ValidatePattern('^([01]\d|2[0-3]):[0-5]\d$')]
    [string]$Hora = '03:00',
    [switch]$Quitar,
    [switch]$Probar
)

$ErrorActionPreference = 'Stop'
$nombre = 'TruckNet - Resguardo diario'

if ($Quitar) {
    if (Get-ScheduledTask -TaskName $nombre -ErrorAction SilentlyContinue) {
        Unregister-ScheduledTask -TaskName $nombre -Confirm:$false
        Write-Host "Tarea '$nombre' eliminada." -ForegroundColor Green
    } else {
        Write-Host "No existe la tarea '$nombre'." -ForegroundColor Yellow
    }
    exit 0
}

$script = Join-Path $PSScriptRoot 'backup.ps1'
$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$accion = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$script`" -Automatico" `
    -WorkingDirectory $raiz
$disparador = New-ScheduledTaskTrigger -Daily -At ([datetime]::ParseExact($Hora, 'HH:mm', $null))
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1)
$usuario = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $usuario -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $nombre -Action $accion -Trigger $disparador -Settings $opciones -Principal $principal `
    -Description 'Resguardo automático diario de la base de TruckNet (mysqldump + SHA256 + copia externa + retención).' `
    -Force | Out-Null

Write-Host "Tarea '$nombre' creada: todos los días a las $Hora." -ForegroundColor Green
Write-Host "Se puede ver en el Programador de tareas de Windows (taskschd.msc)."

if ($Probar) {
    Write-Host 'Ejecutando la tarea una vez para probarla...'
    Start-ScheduledTask -TaskName $nombre
    $limite = (Get-Date).AddMinutes(5)
    do {
        Start-Sleep -Seconds 2
        $estado = (Get-ScheduledTask -TaskName $nombre).State
    } while ($estado -eq 'Running' -and (Get-Date) -lt $limite)
    $info = Get-ScheduledTaskInfo -TaskName $nombre
    if ($info.LastTaskResult -eq 0) {
        Write-Host 'La tarea terminó bien. El resguardo *_auto.sql ya aparece en la pantalla Resguardo y Restauración.' -ForegroundColor Green
    } else {
        Write-Host "La tarea terminó con código $($info.LastTaskResult). Revisá resguardo.log en la carpeta de resguardos." -ForegroundColor Red
    }
}
