# Obszary M1

Konfiguracja znajduje się w `src/exp-areas.js`. Mapy królestw wskazują
indeksy 1, 21 i 41 z `assets/data/maps.json`. Każdy obszar ma nazwę,
zakres współrzędnych `[xMin, yMin, xMax, yMax]` oraz listę VNUM mobów.
Zakres obejmuje dolną granicę i pomija górną.

Podgląd i polowanie korzystają z tych samych punktów odradzania źródłowej
mapy. Lista w interfejsie pokazuje moby faktycznie obecne w zakresie.
Dodanie VNUM bez spawnu w danym zakresie nie tworzy nowego spawnu.
Rysunek mapy jest schematyczny, a ramki przedstawiają zakresy współrzędnych.

Po zmianie konfiguracji uruchom `npm.cmd test`. Test sprawdza między
innymi, czy każdy obszar ma spawny i więcej niż jeden rodzaj moba.
