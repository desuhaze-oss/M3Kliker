/* Specjalizacje i umiejętności. Opisy są projektem efektów do przyszłego systemu walki. */
const SkillTree = (() => {
  const paths = {
    warrior: [
      { id:'body', name:'Ciało', description:'Szybkie tempo i ofensywny styl walki.', skills:[
        ['Rytm Burzy','Chwilowo zwiększa tempo działania.'], ['Fala Natarcia','Zadaje obrażenia przeciwnikom w pobliżu.'], ['Impuls Siły','Wzmacnia atak na krótki czas.']
      ]},
      { id:'mental', name:'Umysł', description:'Wytrzymałość i stabilna obrona.', skills:[
        ['Kamienna Wola','Tymczasowo zwiększa obronę.'], ['Ostoja','Zmniejsza otrzymywane obrażenia.'], ['Hart Ducha','Przywraca część zdrowia.']
      ]}
    ],
    assassin: [
      { id:'shadow', name:'Sztylety', description:'Szybkie działania, uniki i trafienia krytyczne.', skills:[
        ['Krok Cienia','Na krótko zwiększa uniki.'], ['Mroczny Impuls','Wzmacnia następne trafienie.'], ['Zasłona Nocy','Ogranicza zagrożenie ze strony przeciwników.']
      ]},
      { id:'wind', name:'Łucznik', description:'Precyzja i działania na dystans.', skills:[
        ['Skupienie','Tymczasowo zwiększa precyzję.'], ['Krąg Wiatru','Wywołuje efekt obszarowy.'], ['Sokole Oko','Wzmacnia szansę na krytyk.']
      ]}
    ],
    knight: [
      { id:'abyss', name:'Ostrze', description:'Ofensywna ścieżka Drakana, łącząca siłę z magią.', skills:[
        ['Szept Otchłani','Wzmacnia obrażenia magiczne.'], ['Czarna Fala','Wywołuje magiczny efekt obszarowy.'], ['Znak Zmierzchu','Nakłada osłabienie na cel.']
      ]},
      { id:'runes', name:'BM', description:'Mroczna magia, osłabienia i wzmocnienia.', skills:[
        ['Mroczna Pieczęć','Nakłada osłabienie.'], ['Rytm Magii','Zwiększa szybkość magii.'], ['Osłona Cienia','Wzmacnia obronę magiczną.']
      ]}
    ],
    mystic: [
      { id:'elements', name:'Smok', description:'Magia smoka i ofensywne zaklęcia.', skills:[
        ['Smocza Iskra','Przywołuje magiczny impuls.'], ['Smocza Fala','Wywołuje efekt obszarowy.'], ['Serce Smoka','Wzmacnia moc zaklęć.']
      ]},
      { id:'healing', name:'Leczenie', description:'Wsparcie i przywracanie sił.', skills:[
        ['Szept Odnowy','Przywraca zdrowie.'], ['Aura Spokoju','Wzmacnia obronę sojuszników.'], ['Przypływ Mocy','Wspiera regenerację many.']
      ]}
    ]
  };
  const maxRank = 10;
  const unlockLevel = 5;
  function options(classId) { return paths[classId] || []; }
  function selected(ch) { return options(ch.classId).find(p => p.id === ch.specialization); }
  function initialize(ch) {
    if (ch.skillTreeVersion === 1) return false;
    ch.specialization = null;
    ch.skillRanks = {};
    ch.skillTreeVersion = 1;
    return true;
  }
  function choose(ch, id) {
    const path = options(ch.classId).find(p => p.id === id);
    if (ch.level < unlockLevel || ch.specialization || !path) return false;
    ch.specialization = path.id;
    ch.skillRanks = {};
    ch.skills = path.skills.map(([name]) => name);
    return true;
  }
  function requiredLevel(nextRank) { return unlockLevel * nextRank; }
  function upgrade(ch, index) {
    const path = selected(ch);
    if (!path || !Number.isInteger(index) || !path.skills[index] || ch.skillPoints < 1) return false;
    const rank = ch.skillRanks[index] || 0;
    if (rank >= maxRank || ch.level < requiredLevel(rank + 1)) return false;
    ch.skillRanks[index] = rank + 1;
    ch.skillPoints--;
    return true;
  }
  return { options, selected, initialize, choose, upgrade, requiredLevel, maxRank, unlockLevel };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SkillTree;

