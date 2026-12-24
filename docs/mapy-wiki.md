# Mapy atlasu

Atlas korzysta z lokalnych kopii map opublikowanych w polskiej i angielskiej Metin2 Wiki. Adresy stron plików zapisano w `src/location-art-data.js` i udostępniono w szczegółach lokacji.

Przypisania do indeksów gry znajdują się w `tools/fetch-wiki-maps.ps1`. Skrypt pobiera wskazane pliki i odtwarza manifest. Wymaga PowerShell 7 i dostępu do internetu. Uruchom go w katalogu projektu poleceniem `pwsh -File tools/fetch-wiki-maps.ps1`.

Mapy lochów mogą być schematami przejść. Niektóre grafiki wiki zawierają oznaczenia potworów lub punktów odrodzenia. Dla map specjalnych bez przypisanej grafiki atlas wyświetla symbol zastępczy.

Grafiki Metin2 mogą podlegać prawom właścicieli gry i autorów plików wiki. Przed publicznym rozpowszechnianiem projektu sprawdź warunki użycia poszczególnych plików.
