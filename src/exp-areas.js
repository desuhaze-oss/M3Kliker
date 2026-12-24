// Obszary M1 korzystają ze współrzędnych regen z map źródłowych.
// Prostokąty mają postać [xMin, yMin, xMax, yMax]. Lista mobów ogranicza spot.
const ExpAreas = (() => {
  const bounds = {
    gate:[400,400,800,800], west:[0,400,400,800], north:[400,0,800,400],
    grove:[0,0,400,400], south:[400,800,800,1200], ridge:[0,800,400,1200],
    east:[800,400,1200,800]
  };
  const make = (id,name,mobs) => ({id,name,bounds:bounds[id],mobs});
  const kingdoms = {
    north:{name:'Północ',mapIndex:1,theme:'north',areas:[
      make('gate','Przedmieścia Shinsho',[101,102,103]),
      make('west','Zachodni Szlak',[103,104,106,108]),
      make('north','Wilcza Przełęcz',[102,103,104,105,106]),
      make('grove','Niedźwiedzi Gaj',[108,109,110]),
      make('south','Szara Polana',[103,104,105,106]),
      make('ridge','Grzbiet Alfa',[105,106,107,109]),
      make('east','Wschodni Brzeg',[102,103,104])
    ]},
    south:{name:'Południe',mapIndex:21,theme:'south',areas:[
      make('gate','Przedmieścia Chunjo',[101,102,103]),
      make('west','Zarośla Niebieskiego Wilka',[104,105,106]),
      make('north','Czerwone Uroczysko',[104,105,108,109]),
      make('grove','Gaj Niedźwiedzia',[108,109,110]),
      make('south','Wilczy Trakt',[102,103,104,105]),
      make('ridge','Srebrne Wzgórza',[105,106,107]),
      make('east','Wschodnie Błonia',[101,104,105])
    ]},
    west:{name:'Zachód',mapIndex:41,theme:'west',areas:[
      make('gate','Błonia Jinno',[101,102,103,104]),
      make('west','Zachodnie Zarośla',[102,104]),
      make('north','Dolina Czerwonego Dzika',[105,108,109,110]),
      make('grove','Północny Las',[103,104,105,106]),
      make('south','Szara Kotlina',[103,104,105,106,107]),
      make('ridge','Przełęcz Alfa',[104,105,106,107])
    ]}
  };
  const byMap = index => Object.values(kingdoms).find(k => k.mapIndex === index) || null;
  const byId = (index,id) => byMap(index)?.areas.find(a => a.id === id) || null;
  function contains(area,x,y) {
    const [x0,y0,x1,y1] = area.bounds;
    return x >= x0 && x < x1 && y >= y0 && y < y1;
  }
  return {kingdoms,byMap,byId,contains};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ExpAreas;
