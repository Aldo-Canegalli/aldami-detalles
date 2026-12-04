$ErrorActionPreference = 'Stop'

$outDir = Join-Path $PSScriptRoot '..\supabase'
$outFile = Join-Path $outDir 'exported-data.sql'

Write-Host "Exportando datos locales desde el contenedor Docker 'aldami-db'..." -ForegroundColor Cyan

docker exec aldami-db pg_dump `
  -U aldami `
  -d aldami_detalles `
  --data-only `
  --inserts `
  --column-inserts `
  --table=public.categories `
  --table=public.products `
  --table=public.store_settings | Out-File -FilePath $outFile -Encoding utf8

Write-Host ""
Write-Host "Exportación completada: $outFile" -ForegroundColor Green
Write-Host "Pasos para importar en Supabase:" -ForegroundColor Yellow
Write-Host "  1. Abre el SQL Editor de tu proyecto en Supabase."
Write-Host "  2. Ejecuta primero supabase/schema.sql y supabase/supabase-rls.sql."
Write-Host "  3. Pega y ejecuta el contenido de supabase/exported-data.sql."
