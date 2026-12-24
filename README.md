# Vesperfall · Singleplayer

## Import świata z GameCoreTop

Wykonany eksport obejmuje potwory, kamienie i rozpoznane spoty pojedyncze
z poziomów 1–99. Dane znajdują się w `assets/data/mobs.json` i
`assets/data/maps.json`. Grupy pozostają w polu `unresolved`. Nieznane wpisy
oraz 62 wiersze o nieobsługiwanym formacie pominięto.

Ponowny eksport z lokalnej paczki

```powershell
python tools/import_game_data.py --root "C:\\Users\\Acer\\Desktop\\GameCoreTop"
```

`server/import_game_data.sql` zawiera import mobów i spotów do istniejącego
schematu. Import wykonuje się ręcznie po `server/schema.sql`. Skrypt nie łączy
się z bazą. Nie przenosi grup, tabel dropu, grafik ani receptur. Nie ustalono
stref wody. Scena idle przedstawia uproszczoną projekcję współrzędnych mapy.

## Uruchomienie głównego ekranu

W katalogu projektu wykonaj `npm install`, potem `npm start`.
Otwórz http://127.0.0.1:8766/ . Uruchamia się główny interfejs z postacią
GameCoreTop, bez ekranu logowania. Zakładki Postać, Ekwipunek, Umiejętności,
Kowal i Wyprawa idle są dostępne od razu.

## MariaDB i zapis

Skopiuj `.env.example` do `.env` i wpisz parametry swojej lokalnej bazy.
Utwórz bazę o nazwie z `DB_NAME`, a następnie wykonaj w niej kolejno
`server/schema.sql` i `server/seed.sql` w swoim narzędziu MariaDB.
Po uruchomieniu serwer zapisuje pełny stan w `player_profile.state_json`
oraz podstawowe pola i wyposażenie w tabelach. Kopia znajduje się w
`server/data/profile.json`. Gdy baza jest niedostępna, zapis trafia do JSON.
Kolejne zapisy ponawiają próbę zapisu do bazy. Przeglądarka utrzymuje dodatkową
kopię lokalną. Brak pliku `.env` pozwala działać wyłącznie z JSON.

## Wyprawa i testy

Symulacja singleplayer działa w otwartej karcie co 250 ms, a zapis co 5 sekund.
Po zamknięciu karty symulacja się zatrzymuje. Przełącz aktywność w Wyprawie idle.
W menu deweloperskim i czacie działają `/level 20`, `/item 11200 3`,
`/gold 500`, `/mode mobs|metins|fishing`, `/heal`, `/spawn 101` i `/warp 2`.
Identyfikatory celów testowych to 101, 102 i 201. Mapy to 1 i 2.
Numery katalogowe są widoczne w danych katalogu; przedmioty bez numeru
otrzymują numer 900000 + indeks w katalogu. Kopia wyposażenia w JSON zachowuje
pełny stan ulepszeń i ustawień.

Testy jednostkowe uruchamia `npm test`. Połączenia z bazą nie są w nich wykonywane.

---

## Archiwum wcześniejszej dokumentacji

# Vesperfall — Kroniki Królestw

## Lokalny demonstrator backendu idle

Uruchom `npm install`, a następnie `npm start`. Demonstrator jest dostępny pod
http://127.0.0.1:8766/. Serwer wykonuje symulację co 250 ms i przesyła stan przez
WebSocket. Postęp jednej wspólnej postaci zapisuje co 5 sekund w
`server/data/demo.json`. Przełączniki obejmują polowanie, kamienie i łowienie.

Kod symulacji znajduje się w `server/idle.js`, a widok demonstracyjny w
`server/demo.html` i `server/demo.js`. To osobny demonstrator lokalny. Nie ma
połączenia z MariaDB, kont serwerowych ani działającej administracji GM.
Dotychczasowy ekran gry nadal korzysta z lokalnego zapisu przeglądarki.

Pierwszy etap przeglądarkowego RPG. Aplikacja zawiera ekran powitalny, lokalną rejestrację i logowanie, wybór królestwa, kreator postaci oraz szkielet ekranu gry. Walka i łowienie są przewidziane na kolejny etap.

## Uruchomienie

W katalogu projektu uruchom w PowerShell

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Otwórz http://127.0.0.1:8765 w przeglądarce. Zatrzymanie serwera odbywa się przez Ctrl+C. Wystarczy Python 3 i współczesna przeglądarka. Nie trzeba instalować pakietów ani kupować zasobów. Adres localhost zapewnia kontekst wymagany przez mechanizm tworzenia skrótów haseł.

## Przebieg

1. Wybierz Rejestrację i wpisz login oraz dwa razy hasło (minimum 8 znaków).
2. Wybierz jedno z trzech królestw i zatwierdź.
3. Wybierz klasę, wpisz nick i rozpocznij przygodę.
4. Po wylogowaniu zaloguj się ponownie, aby wrócić do postaci. Niedokończony kreator również wznawia się z zapisu.

Login ma 3–24 znaki, a nick 3–20 znaków. Dozwolone są litery, cyfry, podkreślenie i łącznik.

## Pliki

- `index.html` — szkielet strony.
- `src/style.css` — responsywny wygląd.
- `src/art.js` — autorskie ilustracje SVG generowane lokalnie.
- `src/app.js` — dane królestw i klas, widoki, formularze i zapis.

## Zapis

Dane znajdują się w jednym obiekcie JSON pod kluczem `vesperfall.save.v1` w localStorage. Zapis jest przypisany do adresu i portu przeglądarki. Używaj tego samego adresu przy kolejnych uruchomieniach. Hasła są przechowywane jako skróty PBKDF2 z losową solą. Jest to lokalny prototyp. Dane można zmienić lub usunąć w ustawieniach przeglądarki i nie są synchronizowane między urządzeniami. Publiczna gra wieloosobowa będzie wymagała serwera i trwałej bazy danych.


## Widok świata

Po utworzeniu postaci otwiera się interfejs miasta z górnym paskiem postaci i boczną nawigacją. W zakładce Lokacje można przełączać M1 i M2. Wybrana lokacja jest zapisywana przy postaci. Lista NPC czeka na uzupełnienie.

Klasy w kreatorze to Wojownik, Ninja, Drakan i Mag. Dotychczasowe postacie zachowują swoje identyfikatory klas.

Czat świata otwiera się przy dolnej krawędzi widoku. Wiadomości są przechowywane lokalnie w zapisie przeglądarki. Komenda `/help` pokazuje listę komend, a `/gm` otwiera podgląd menu GM. Profil H4Z3 jest przykładową kartą wizualną.

Konto administracyjne nie zostało utworzone. Menu pokazuje planowane funkcje Ban, Kick i Mute, które nie wykonują działań. Prototyp nie ma serwera ani wspólnego czatu sieciowego.

## Statystyki i progresja

Zakładka Postać zawiera atrybuty, statystyki pochodne, wolne punkty i blokadę EXP. Cztery kule pod HP/MP pokazują postęp w bieżącym poziomie. Każde przekroczone 25% daje jeden punkt statusu. Przy 100% postać awansuje i otrzymuje także punkt umiejętności. Limit wynosi 120 poziomów. Po awansie HP i MP są odnawiane.

Wymagania EXP są interpolowane między progami inspirowanymi Metin2. Pełne progi i wzory statystyk znajdują się w `src/progression.js`. Szybkość ruchu bazowo wynosi 100 dla każdej klasy. Przycisk Test progresji w zakładce Postać pozwala sprawdzić awanse przed dodaniem walki. Postępy są zapisywane lokalnie.

Źródła inspiracji

- https://pl-wiki.metin2.gameforge.com/index.php/EXP
- https://gameforge.com/en-GB/games/metin2-faq-beginner.html

Testy logiki progresji można uruchomić poleceniem `node tests/progression.test.js`.

## Specjalizacje

Na poziomie 5 w zakładce Umiejętności można wybrać jedną stałą specjalizację.

| Klasa | Ścieżki |
| --- | --- |
| Wojownik | Ciało, Umysł |
| Ninja | Sztylety, Łucznik |
| Drakan | Ostrze, BM |
| Mag | Smok, Leczenie |

Każda ścieżka ma trzy przykładowe umiejętności. Rozwinięcie rangi kosztuje jeden punkt umiejętności. Kolejne rangi wymagają co 5 poziomów, do rangi 10. Opisy przedstawiają planowane efekty. Mechanika walki i wykonanie efektów czekają na kolejny etap.

Definicje znajdują się w `src/skills.js`. Testy uruchomisz przez `node tests/skills.test.js`.

## Modele postaci 3D

W projekcie są modele GLB dla czterech klas i obu płci. Kreator oraz panel Postać wybierają model automatycznie. Podgląd Three.js odtwarza animację bezczynności i pozwala obracać postać myszą.

Modele wyeksportowano z dostarczonych plików BLEND. Wybrano bazową fryzurę, twarz i domyślny strój novice. Dodatkowe kostiumy pominięto. Strój novice jest częścią siatki postaci. Nie odtworzono ciała ukrytego pod tym strojem. Oryginalne pliki BLEND pozostały bez zmian. Model Wojownika mężczyzny pochodzi z wcześniejszego eksportu.

### Uruchomienie

Po świeżym skopiowaniu projektu zainstaluj zależności

```powershell
npm.cmd ci
python -m http.server 8765 --bind 127.0.0.1
```

Otwórz http://127.0.0.1:8765. Wymagane są Node.js z npm i Python 3. Zależność Three.js jest przypięta w `package-lock.json`.

Przegląd wszystkich modeli jest dostępny pod adresem http://127.0.0.1:8765/tools/model-preview.html. Podgląd nie zmienia zapisu gry. Testy uruchomisz przez `npm.cmd test`.

### Eksport

`tools/export_character.py` wybiera bazowe elementy i eksportuje GLB w Blenderze. `tools/export_all.py` uruchamia eksport pozostałych modeli kolejno. Ścieżki do Blendera i folderu źródłowego są zapisane w tym skrypcie. Eksport zapisuje pliki do `assets/models` i może zastąpić istniejące modele. Przed ponownym eksportem zachowaj własne zmiany modeli.

Mapowanie klas znajduje się w `src/models.js`. Renderer znajduje się w `src/model-viewer.js`. Podgląd zbroi korzysta z osobnych modeli GLB opisanych w sekcji poniżej.


## Ekwipunek

Zakładka Ekwipunek zawiera czterostronicową torbę, osiem podstawowych slotów, cztery dodatkowe sloty i katalog testowy 75 autorskich przedmiotów. Przedmioty można zakładać i zdejmować. Poziom i klasa ograniczają dostępność. Bonusy wpływają na statystyki postaci, a stan jest zapisywany w localStorage.

Katalog znajduje się w `src/equipment.js`, interfejs w `src/equipment-ui.js`, a zastępcze elementy 3D w `src/gear-visuals.js`. Modele klienta KowalMT2 nie zostały zaimportowane. W udostępnionym folderze znaleziono kontenery ZARC i nie znaleziono osobnych modeli pancerzy. Do podglądu docelowych pancerzy potrzebne będą osobne modele 3D z teksturami i zgodnym szkieletem. Bazowy strój novice jest częścią siatki postaci, więc zastępcze elementy mogą się z nim przenikać.

Dodatkowe sloty obejmują rękawicę złodzieja, pierścień doświadczenia, talizman i pierścień szczęścia. Pierścień doświadczenia zwiększa zdobywany EXP. Bonus do łupu będzie wykorzystany po wdrożeniu systemu łupów.


### Ikony i nazwy z katalogu

Wykorzystano 134 ikony wyposażenia z lokalnej paczki metin2-icons-2.0.0. Polskie nazwy i poziomy wymagane odczytano z https://m2icondb.com/cd.php. Zapis nazw znajduje się w `src/icon-names.txt`, a powiązania w `src/icon-catalog.js`. Bonusy statystyk są autorskimi wartościami Vesperfall. Pozostałe ikony pominięto, gdy nie udało się potwierdzić nazwy. Dodatkowe sloty zachowują autorskie nazwy.

Paczka wskazuje Webzen Games i Ymir Games jako właścicieli oryginalnych ikon. Licencja MIT paczki nie obejmuje automatycznie praw do tych grafik. Przed publicznym wydaniem sprawdź prawa do ich wykorzystania.


## Zbroje 3D

Podgląd wykorzystuje 40 postaci GLB wyeksportowanych z dostarczonych plików BLEND. Po założeniu zbroi model postaci jest wymieniany na odpowiadający jej wariant klasy i płci. Pozostałe przedmioty nie zmieniają wyglądu modelu. Jeśli wariantu brakuje, podgląd pokazuje strój bazowy i komunikat.

Podgląd bez zmiany zapisu jest dostępny pod adresem http://127.0.0.1:8765/tools/armor-preview.html.

Lista wariantów znajduje się w `docs/armor-models-needed.csv`. Wiersze „Potrzebny” wskazują brakujące modele. Dla każdego wariantu potrzebny jest kompletny model postaci w GLB ze zbroją, twarzą, włosami, szkieletem, osadzonymi teksturami i animacją bezczynności. Można też dostarczyć BLEND z tymi elementami.

Pliki GLB nazwij według schematu `ID-male.glb` lub `ID-female.glb` i umieść w `assets/armor-characters`. Następnie uruchom `python tools/compile-armor-models.py`. Skrypt aktualizuje indeks i tabelę. Eksport istniejących plików BLEND opisuje `tools/export-armor.py`.

Katalog pokazuje przedmioty także powyżej bieżącego poziomu postaci. W użytej paczce nie ma potwierdzonych nazw zbroi na poziomy 100–120. Do ich dodania potrzebna jest lista przedmiotów i odpowiednie modele.

## Ulepszanie wyposażenia

W menu NPC wybierz **Kowal**. Możesz ulepszać przedmioty z torby i założone wyposażenie do +9. Poziom ulepszenia zapisuje się przy przedmiocie w localStorage. Bonusy statystyk rosną wraz z ulepszeniem.

| Metoda dla zbroi | Koszt prototypowy | Niepowodzenie |
| --- | --- | --- |
| Kowal | Złoto, od próby +4 → +5 także fragmenty zbroi | Przedmiot zostaje zniszczony |
| Zwój błogosławieństwa | 1 zwój | Spadek o 1, minimum +0 |
| Magiczny kamień | 1 kamień | Poziom pozostaje bez zmian |

Szanse kolejnych prób od +0 do +9 wynoszą 100%, 95%, 85%, 75%, 65%, 55%, 45%, 35% i 25%. Koszty i szanse są wartościami prototypowymi. Receptury konkretnego przedmiotu można później zdefiniować w `src/refinement.js`. Przycisk zasobów testowych pozwala sprawdzić mechanikę.

Poświata zbroi w podglądzie 3D pojawia się na +7. Na +7 błyski są małe, na +8 średnie, a na +9 duże. Rośnie też intensywność ruchomego odbicia światła. Poziomy +0–+6 nie mają poświaty. Podgląd wszystkich poziomów zbroi jest dostępny w tools/armor-preview.html. Efekt jest przybliżeniem opartym na shaderze, bez oryginalnych plików efektów. Pozostałe przedmioty mają oznaczenie i poświatę w siatce ekwipunku. Efekt 3D wymaga dostępnego modelu zbroi.

Reguły znajdują się w `src/refinement.js`, interfejs w `src/refinement-ui.js`, a efekt 3D w `src/armor-glow.js`. Podgląd poziomów jest dostępny na http://127.0.0.1:8765/tools/armor-preview.html.

Inspiracje stanowią opisy [Kowala](https://pl-wiki.metin2.gameforge.com/index.php/Kowal), [Magicznego Kamienia](https://en-wiki.metin2.gameforge.com/index.php/Magic_Stone) i [podglądu zbroi M2IconDB](https://m2icondb.com/Instructions).
