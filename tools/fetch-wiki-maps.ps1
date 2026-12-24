# Pobiera wskazane mapy wiki Metin2 oraz zapisuje źródła i rozmiary.
# Po zmianie przypisań uruchom z katalogu projektu.
$ErrorActionPreference = 'Stop'
$base = 'https://pl-wiki.metin2.gameforge.com'
$files = [ordered]@{
  1='Joan mapa.png'; 3='Bokjung.png'; 21='Yongan-mapa.png'; 23='Jayang-Mapa.png'
  41='Pyungmoo-mapa.png'; 43='Bakra.png'
  5='en:Hasun Dong Way.png'; 25='en:Hasun Dong Way.png'; 45='en:Hasun Dong Way.png'
  108='Sredniloch.jpg'; 109='Trudnyloch.jpg'
  61='Mapa Góra Sohan.png'; 62='Występowanie Metinów - Piekło.jpg'
  63='Pustynia Yongbi mapa.png'; 64='Dolina Seungryong mapa.png'
  65='Św Hwang.png'; 66='en:Demon Tower Map.jpg'; 67='Lungsam Mapa.png'
  68='Mapa Czerwony Las.jpg'; 69='Wężowe Pole Mapa.png'
  70='en:Land of Giants Interactive Map.png'
  10='Kuahklo Dong mapa.png'; 71='2 loch pająków mapa.png'
  202='Grota Wygnańców.jpg'; 73='Grota Wygnańców 2.jpg'
  74='Grota 2 BOSS.jpg'; 208='Piekielne Katakumby-1.jpg'
}
$dir = Join-Path (Get-Location) 'assets/maps/regions'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$manifest = [ordered]@{}
foreach ($entry in $files.GetEnumerator()) {
  $hostBase = $base
  $title = "Plik:$($entry.Value)"
  if ($entry.Value.StartsWith('en:')) {
    $hostBase = 'https://en-wiki.metin2.gameforge.com'
    $title = 'File:' + $entry.Value.Substring(3)
  }
  $query = $hostBase + '/api.php?action=query&prop=imageinfo&iiprop=url%7Csize&format=json&titles=' + [uri]::EscapeDataString($title)
  $response = Invoke-RestMethod -Uri $query -TimeoutSec 30
  $info = @($response.query.pages.PSObject.Properties)[0].Value.imageinfo[0]
  if (!$info) { Write-Warning "Brak: $title"; continue }
  $ext = [IO.Path]::GetExtension(([uri]$info.url).AbsolutePath).ToLowerInvariant()
  $filename = "map-$($entry.Key)$ext"
  Invoke-WebRequest -UseBasicParsing -Uri $info.url -OutFile (Join-Path $dir $filename) -TimeoutSec 60
  $manifest["$($entry.Key)"] = @{
    src="assets/maps/regions/$filename"; source=$info.descriptionurl
    title=($entry.Value -replace '^en:',''); width=$info.width; height=$info.height
  }
  Write-Output "$($entry.Key): $($entry.Value) $($info.width)x$($info.height)"
}
$json = $manifest | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText((Join-Path (Get-Location) 'src/location-art-data.js'), "// Źródła grafik wiki Metin2. Generowane przez tools/fetch-wiki-maps.ps1.`nconst LocationArt = $json;`n", [Text.UTF8Encoding]::new($false))
