# Podgląd pancerzy

Indeks `assets/data/armor-shapes.json` łączy numer przedmiotu z ShapeIndex
i wpisem MSM odpowiednim dla klasy i płci. Wpis wskazuje siatkę GLB,
materiał oraz teksturę PNG w `assets/textures/armor/`.
Zbroja Hwang (11971) korzysta z tekstury `warrior_king01.png`.
Zmiany materiałów są lokalne dla podglądu.

Indeks obejmuje 1096 przypisań pancerz–model postaci. Dla 58 przypisań
brakuje dokładnej siatki w dostępnych źródłach. Podgląd używa wtedy
najbliższej dostępnej siatki i zastępczego odcienia. Takie wpisy mają
`approximate: true` i wymagają dostarczenia właściwej siatki lub tekstury.
Indeks zawiera również źródłowe wpisy spoza poziomów 1–99, potrzebne przy
odtwarzaniu mapowania.

## Aktualizacja zasobów

Indeks buduje `tools/build-armor-manifest.py --root <GameCoreTop>`.
Skrypt korzysta z raportów w `tools/armor-reports/` i planu eksportu
siatek z lokalnych plików Blender. Eksport dodatkowych GLB wykonuje
`tools/export-armor-bases.py` w Blenderze dla odpowiednich plików BLEND.
Tekstury z rozpakowanego katalogu można dodać poleceniem
`python tools/import-armor-textures.py --root <katalog_tekstur>`.
Na końcu uruchom `python tools/finalize-armor-textures.py`.
Konwersja PNG/DDS/TGA wymaga Pillow.

## Ulepszanie

Kowal korzysta z `refine_set` oraz `refined_vnum` zapisanych w danych
przedmiotów. Koszt, szansa i materiały pochodzą z `refine.json`.
Przedmioty bez wskazanej receptury nie mogą być ulepszane. W danych
źródłowych nie znaleziono powiązań receptur epickiej przemiany +9;
ta przemiana wymaga osobnej tabeli powiązań. Reguły niepowodzenia
dla zwoju i kamienia pozostają regułami prototypu.

Testy lokalne uruchamia `npm.cmd test`. Sprawdzają między innymi obecność
plików GLB, materiałów i PNG oraz podstawową próbę ulepszenia.
Weryfikacja wyglądu i kompilacji shaderów na GPU wymaga uruchomienia gry
w przeglądarce.

## Diagnostyka UV

`python tools/audit-armor-uv.py --pack <GameCoreTop/Klient/pack>` zapisuje
raport siatek, materiałów, obecności UV0 i liczby stawów w
`tools/armor-reports/uv-audit.json`. Raport nie potwierdza zgodności
geometrii GLB z oryginalnym GR2.

`python tools/measure-armor-uv.py 11290-male.glb warrior_4_1 warrior_4_1.png`
próbkuje teksturę Czarnej Stali po UV0. Wynik porównuje orientacje i liczy
bardzo ciemne oraz jasne próbki. Ciemne piksele same w sobie nie świadczą
o błędzie mapowania.

Podgląd zachowuje atlas i UV z GLB. Dla odmiennych tekstur klienta
wylicza przybliżony odcień z palety docelowej. Pozwala to zachować
szczegóły bazowej siatki bez nakładania niedopasowanego atlasu.
Materiały ciała i pancerza są nieprzezroczyste. Materiał włosów pozostaje
bez zmian. Starsze eksporty z niepoprawnym parametrem roughness=20
otrzymują poprawione parametry materiału.

Po zmianie modeli lub tekstur uruchom
`python tools/build-armor-surface-policy.py`. Eksport
`tools/export-armor-bases.py` wybiera wszystkie części pancerza,
w tym obiekty z końcówkami `.001` i `.002`.
