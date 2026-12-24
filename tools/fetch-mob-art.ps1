# Pobiera miniatury potworów z publicznego katalogu Metin2 Wiki.
# Dopasowanie jest ścisłe po nazwie. Brak dopasowania pozostaje oznaczony w UI.
$ErrorActionPreference = 'Stop'
$api = 'https://pl-wiki.metin2.gameforge.com/api.php'
$mobs = (Get-Content 'assets/data/mobs.json' -Raw | ConvertFrom-Json).mobs
function Get-NormalName([string]$name) {
  $s = $name.ToLowerInvariant().Replace('ł','l').Normalize([Text.NormalizationForm]::FormD)
  return ($s -replace '\p{Mn}','' -replace '[^a-z0-9]','')
}
$files = @()
$continuation = ''
do {
  $url = $api + '?action=query&format=json&list=categorymembers&cmtitle=Kategoria%3APotwory&cmnamespace=6&cmlimit=500'
  if ($continuation) { $url += '&cmcontinue=' + [uri]::EscapeDataString($continuation) }
  $response = Invoke-RestMethod -Uri $url -TimeoutSec 45
  $files += $response.query.categorymembers
  $continuation = $response.continue.cmcontinue
} while ($continuation)
$byName = @{}
foreach ($file in $files) {
  $title = $file.title
  $decoded = [uri]::UnescapeDataString(($title -replace '\.([0-9A-Fa-f]{2})','%$1'))
  if ($decoded -notmatch '^Plik:(.+)\.(png|jpg|jpeg|webp)$') { continue }
  $key = Get-NormalName $Matches[1]
  if (!$byName.ContainsKey($key) -or $decoded -match '\.png$') { $byName[$key] = $title }
}
$matchesFound = @()
foreach ($mob in $mobs) {
  $key = Get-NormalName $mob.name
  if ($byName.ContainsKey($key)) { $matchesFound += @{ vnum=$mob.vnum; title=$byName[$key] } }
}
$titles = @($matchesFound | ForEach-Object { $_.title } | Select-Object -Unique)
$info = @{}
for ($i=0; $i -lt $titles.Count; $i+=40) {
  $batch = $titles[$i..([Math]::Min($i+39,$titles.Count-1))] -join '|'
  $url = $api + '?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=128&titles=' + [uri]::EscapeDataString($batch)
  $response = Invoke-RestMethod -Uri $url -TimeoutSec 45
  foreach ($page in $response.query.pages.PSObject.Properties.Value) {
    if ($page.imageinfo) { $info[$page.title] = $page.imageinfo[0] }
  }
}
$jobs = foreach ($match in $matchesFound) {
  $title = [uri]::UnescapeDataString(($match.title -replace '\.([0-9A-Fa-f]{2})','%$1'))
  $title = $title.Replace('_',' ')
  $image = $info[$title]
  if ($image) { @{vnum=$match.vnum; url=($image.thumburl ?? $image.url); source=$image.descriptionurl} }
}
$dir = Join-Path (Get-Location) 'assets/mobs'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$downloaded = $jobs | ForEach-Object -Parallel {
  $job = $_
  try {
    $ext = [IO.Path]::GetExtension(([uri]$job.url).AbsolutePath)
    if ($ext -notin @('.png','.jpg','.jpeg','.webp')) { throw 'Nieobsługiwany format' }
    $name = "mob-$($job.vnum)$ext"
    Invoke-WebRequest -UseBasicParsing -Uri $job.url -OutFile (Join-Path $using:dir $name) -TimeoutSec 40
    @{vnum=$job.vnum; src="assets/mobs/$name"; source=$job.source}
  } catch { Write-Warning "Grafika $($job.vnum): $($_.Exception.Message)" }
} -ThrottleLimit 6
$manifest = @{}
foreach ($entry in $downloaded) { $manifest["$($entry.vnum)"] = @{src=$entry.src; source=$entry.source} }
$json = $manifest | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText((Join-Path (Get-Location) 'src/mob-art-data.js'), "// Grafiki Metin2 Wiki, indeksowane po vnum.`nconst MobArt = $json;`n", [Text.UTF8Encoding]::new($false))
Write-Output "Pobrano $($manifest.Count) z $($mobs.Count) grafik."
