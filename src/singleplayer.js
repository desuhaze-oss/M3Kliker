/* Stan całej aplikacji jest przechowywany pod jednym kluczem localStorage. */
const Kingdoms = [
  { id: 'north', name: 'Królestwo Północy', description: 'Twierdze skute lodem strzegą przełęczy, przez które niegdyś przeszły pradawne bestie.', bonus: '+5% do Obrony' },
  { id: 'south', name: 'Królestwo Południa', description: 'Czerwone pustkowia i kupieckie miasta żyją rytmem karawan oraz ognistych obrzędów.', bonus: '+5% do zdobywanego Złota' },
  { id: 'west', name: 'Królestwo Zachodu', description: 'Za zachodnimi górami płoną kuźnie, a ostrza wojowników noszą znak złotej gwiazdy.', bonus: '+5% do Ataku' }
];
const Classes = [
  { id: 'warrior', name: 'Wojownik', description: 'Wytrzymały mistrz walki wręcz.', stats: { WIT: 7, INT: 3, SIŁ: 8, ZRĘ: 4 }, skills: ['Żelazna Wola','Rozłamujące Cięcie'], hp: 140, mp: 60 },
  { id: 'assassin', name: 'Ninja', description: 'Szybkie ciosy i wysoka szansa na krytyk.', stats: { WIT: 4, INT: 4, SIŁ: 5, ZRĘ: 9 }, skills: ['Cichy Krok','Podwójny Sztych'], hp: 100, mp: 80 },
  { id: 'knight', name: 'Drakan', description: 'Miecz spleciony z mroczną magią.', stats: { WIT: 6, INT: 7, SIŁ: 7, ZRĘ: 4 }, skills: ['Mroczna Klauzula','Ostrze Zmierzchu'], hp: 115, mp: 110 },
  { id: 'mystic', name: 'Mag', description: 'Zaklęcia żywiołów i wsparcie sojuszników.', stats: { WIT: 5, INT: 9, SIŁ: 3, ZRĘ: 6 }, skills: ['Szept Żywiołów','Koło Odnowy'], hp: 90, mp: 150 }
];
