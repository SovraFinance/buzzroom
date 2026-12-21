# Downloads curated demo photography into storage/seed (falls back to picsum on failure)
$ErrorActionPreference = "SilentlyContinue"
$art = "C:\Users\ramad\buzzroom\storage\seed\articles"
$av  = "C:\Users\ramad\buzzroom\storage\seed\avatars"
New-Item -ItemType Directory -Force -Path $art, $av | Out-Null

$covers = @{
  "hero-festival.jpg"   = "photo-1492684223066-81342ee5ff30"
  "cover-crowd.jpg"     = "photo-1501281668745-f7f57925c3b4"
  "cover-ai.jpg"        = "photo-1620712943543-bcc4688e7485"
  "cover-servers.jpg"   = "photo-1558494949-ef010cbdcc31"
  "cover-code.jpg"      = "photo-1555066931-4365d14bab8c"
  "cover-gaming.jpg"    = "photo-1542751371-adc38448a05e"
  "cover-founder.jpg"   = "photo-1521737711867-e3b97375f902"
  "cover-office.jpg"    = "photo-1497366216548-37526070297c"
  "cover-womanwork.jpg" = "photo-1573496359142-b8d87734a5a2"
  "cover-creator.jpg"   = "photo-1598550476439-6847785fcea6"
  "cover-cinema.jpg"    = "photo-1489599849927-2ee91cede3ba"
  "cover-vinyl.jpg"     = "photo-1514320291840-2e0a9bf2a9ae"
  "cover-fashion.jpg"   = "photo-1529139574466-a303027c1d8b"
  "cover-shopping.jpg"  = "photo-1483985988355-763728e1935b"
  "cover-skate.jpg"     = "photo-1547447134-cd3f5c716030"
  "cover-skate2.jpg"    = "photo-1520045892732-304bc3ac5d8e"
  "cover-interior.jpg"  = "photo-1493809842364-78817add7ffb"
  "cover-apartment.jpg" = "photo-1522708323590-d24dbb6b0267"
  "cover-coffee.jpg"    = "photo-1495474472287-4d71bcdd2085"
  "cover-cafe.jpg"      = "photo-1554118811-1e0d58224f24"
  "cover-basketball.jpg"= "photo-1519861531473-9200262188e2"
  "cover-court.jpg"     = "photo-1546519638-68e5492f85ff"
  "cover-running.jpg"   = "photo-1552674605-db6ffd4facb5"
  "cover-city.jpg"      = "photo-1477959858617-67f85cf4f1df"
  "cover-nightcity.jpg" = "photo-1519501025264-65ba15a82390"
  "cover-march.jpg"     = "photo-1595457975271-6e72df40a712"
  "cover-sneakers.jpg"  = "photo-1542291026-7eec264c27ff"
  "cover-sneakers2.jpg" = "photo-1600185365483-26d7a4cc7519"
}
$avatars = @{
  "author-1.jpg" = "photo-1494790108377-be9c29b29330"
  "author-2.jpg" = "photo-1507003211169-0a1dd7228f2d"
  "author-3.jpg" = "photo-1534528741775-53994a69daeb"
  "author-4.jpg" = "photo-1500648767791-00dcc994a43e"
  "author-5.jpg" = "photo-1544005313-94ddf0286df2"
  "author-6.jpg" = "photo-1506794778202-cad84cf45f1d"
}

function Get-Image($name, $dir, $unsplashId, $w, $h) {
  $out = Join-Path $dir $name
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 20000)) { Write-Output "skip $name"; return }
  $url = "https://images.unsplash.com/$unsplashId`?auto=format&fit=crop&w=$w&h=$h&q=80&fm=jpg"
  Invoke-WebRequest -Uri $url -OutFile $out -TimeoutSec 30
  $ok = (Test-Path $out) -and ((Get-Item $out).Length -gt 10000)
  if (-not $ok) {
    $seed = [System.IO.Path]::GetFileNameWithoutExtension($name)
    Invoke-WebRequest -Uri "https://picsum.photos/seed/bzr-$seed/$w/$h" -OutFile $out -TimeoutSec 30
  }
  if ((Test-Path $out) -and ((Get-Item $out).Length -gt 10000)) { Write-Output "ok   $name $((Get-Item $out).Length)" } else { Write-Output "FAIL $name" }
}

foreach ($k in $covers.Keys) { Get-Image $k $art $covers[$k] 1600 1067 }
foreach ($k in $avatars.Keys) { Get-Image $k $av $avatars[$k] 400 400 }
Write-Output "DONE"
