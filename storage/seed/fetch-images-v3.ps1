# Downloads additional v3 demo imagery (business, sports, tech, entertainment)
$ErrorActionPreference = "SilentlyContinue"
$dir = "C:\Users\ramad\buzzroom\storage\seed\articles"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$imgs = @{
  "cover-finance.jpg"   = "photo-1554224155-6726b3ff858f"
  "cover-analytics.jpg" = "photo-1460925895917-afdab827c52f"
  "cover-savings.jpg"   = "photo-1579621970563-ebec7560ff3e"
  "cover-track.jpg"     = "photo-1461896836934-ffe607ba8211"
  "cover-gym.jpg"       = "photo-1571019613454-1cb2f99b2d8b"
  "cover-circuit.jpg"   = "photo-1518770660439-4636190af475"
  "cover-matrix.jpg"    = "photo-1526374965328-7f61d4dc18c5"
  "cover-popcorn.jpg"   = "photo-1574267432553-4b4628081c31"
  "cover-meeting.jpg"   = "photo-1517245386807-bb43f82c33c4"
  "cover-stadium.jpg"   = "photo-1489944440615-453fc2b6a9a9"
}

foreach ($k in $imgs.Keys) {
  $out = Join-Path $dir $k
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 20000)) { Write-Output "skip $k"; continue }
  $url = "https://images.unsplash.com/$($imgs[$k])`?auto=format&fit=crop&w=1600&h=1067&q=80&fm=jpg"
  Invoke-WebRequest -Uri $url -OutFile $out -TimeoutSec 30
  $ok = (Test-Path $out) -and ((Get-Item $out).Length -gt 10000)
  if (-not $ok) {
    $seed = [System.IO.Path]::GetFileNameWithoutExtension($k)
    Invoke-WebRequest -Uri "https://picsum.photos/seed/bzr3-$seed/1600/1067" -OutFile $out -TimeoutSec 30
  }
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 10000)) { Write-Output "ok   $k $((Get-Item $out).Length)" } else { Write-Output "FAIL $k" }
}
Write-Output "DONE"
