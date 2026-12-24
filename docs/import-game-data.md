# Import GameCoreTop

Eksport działa na lokalnych plikach. Nie wymaga połączenia z MariaDB.

```powershell
python tools/import_game_data.py --root "C:\Users\Acer\Desktop\GameCoreTop"
```

Wyniki

- `assets/data/items.json` zawiera wybrane kategorie niezwiązane z bronią, surowe flagi i statystyki.
- `assets/data/refine.json` zawiera receptury powiązane z tymi kategoriami i ich materiałami.
- `assets/data/drops.json` zawiera grupy, grupy grup i wpisy dropu dla wyeksportowanych przedmiotów.
- `server/import_game_data.sql` zawiera dane mobów, spotów, przedmiotów, receptur i dropu.

Import SQL wymaga `server/schema.sql`. Kolumna `rank_level` ma wartość -1,
gdy z receptury nie wynika jednoznaczna ranga. Oryginalny identyfikator zestawu
receptur pozostaje w danych przedmiotu.

Pętla idle korzysta z grup i dropu. Interpretacja szans jest obecnie prototypowa
[`rate / (100 × max(1, killDrop))` dla każdego wpisu]. Źródłowe wartości i
dodatkowe pola pozostają w JSON. Rozkład grup jest uproszczony i nie odwzorowuje
wag. Przedmioty z dropu trafiają do listy łupów. Pełne połączenie nowych danych
z oknem wyposażenia i kowalem wymaga osobnego etapu.

## Grafiki klienta

W tej paczce `Klient/pack/root/` jest już rozpakowany. Zawiera
`item_list.txt` i dziewięć plików `.msm`. `itemdesc.txt` nie został znaleziony.

Do sprawdzenia zasobów pancerzy i ikon przydatne są pary
`item.eix`/`item.epk`, `PC.eix`/`PC.epk`, `pc1.eix`/`pc1.epk`,
`pc2.eix`/`pc2.epk`, `pc3.eix`/`pc3.epk` oraz
`locale.eix`/`locale.epk` w `Klient/pack/`. Zawartości archiwów nie
zweryfikowano. Narzędzie `EPack32.exe` znajduje się w `Klient/pack/` obok DLL.
W `Pliki/tools/` znaleziono narzędzia kompilacyjne.

Zachowaj oddzielne katalogi wynikowe dla każdego archiwum. Podczas dalszego
importu potrzebne będą rozpakowane tekstury pancerzy, ikony i metadane.
Nie potwierdzono składni wiersza poleceń EPack32 ani wykonania rozpakowania.
