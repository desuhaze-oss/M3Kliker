$root = 'C:\metin2 serwer\metin2 postacie z animacjami'
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
foreach ($name in @('warrior_male','warrior_female','assasin_male','assasin_female','sura_male','sura_female','shaman_male','shaman_female')) {
  & $blender -b "$root\$name\$name.blend" -P tools/export-armor.py *> "tools/armor-reports/$name-export.log"
  Write-Output "Finished $name"
}
