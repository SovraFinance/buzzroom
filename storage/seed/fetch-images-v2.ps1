# Downloads curated demo photography for v2 content (falls back to picsum on failure)
$ErrorActionPreference = "SilentlyContinue"
$dir = "C:\Users\ramad\buzzroom\storage\seed\experience"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$imgs = @{
  "micro-phone.jpg"      = "photo-1511707171634-5f897ff02aa9"
  "micro-stage.jpg"      = "photo-1459749411175-04bf5292ceea"
  "micro-arcade.jpg"     = "photo-1511882150382-421056c89033"
  "micro-festival.jpg"   = "photo-1533174072545-7a4b6ad7a6c3"
  "micro-camera.jpg"     = "photo-1492691527719-9d1e07e534b4"
  "event-arena.jpg"      = "photo-1470229722913-7c0e2dbbafd3"
  "event-flags.jpg"      = "photo-1506157786151-b8491531f063"
  "event-lights.jpg"     = "photo-1516450360452-9312f5e86fc7"
  "event-guitar.jpg"     = "photo-1510915361894-db8b60106cb1"
  "event-headphones.jpg" = "photo-1484704849700-f032a568e944"
  "watch-lights.jpg"     = "photo-1514525253161-7a46d19cd819"
  "watch-neon.jpg"       = "photo-1550745165-9bc0b252726f"
}

foreach ($k in $imgs.Keys) {
  $out = Join-Path $dir $k
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 20000)) { Write-Output "skip $k"; continue }
  $url = "https://images.unsplash.com/$($imgs[$k])`?auto=format&fit=crop&w=1400&h=933&q=80&fm=jpg"
  Invoke-WebRequest -Uri $url -OutFile $out -TimeoutSec 30
  $ok = (Test-Path $out) -and ((Get-Item $out).Length -gt 10000)
  if (-not $ok) {
    $seed = [System.IO.Path]::GetFileNameWithoutExtension($k)
    Invoke-WebRequest -Uri "https://picsum.photos/seed/bzr2-$seed/1400/933" -OutFile $out -TimeoutSec 30
  }
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 10000)) { Write-Output "ok   $k $((Get-Item $out).Length)" } else { Write-Output "FAIL $k" }
}
Write-Output "DONE"
