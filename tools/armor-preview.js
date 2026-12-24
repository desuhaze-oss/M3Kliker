document.addEventListener('DOMContentLoaded', async () => {
  try {
    const response = await fetch('../assets/data/armor-shapes.json');
    if (response.ok) ArmorModels.configure(await response.json());
  } catch (error) { console.warn('Brak indeksu pancerzy.',error); }
  const select = document.querySelector('#armor-select');
  const gender = document.querySelector('#gender-select');
  const rank = document.querySelector('#rank-select');
  const view = document.querySelector('#armor-preview');
  const info = document.querySelector('#armor-info');
  const classes = { warrior:'Wojownik', assassin:'Ninja', knight:'Drakan', mystic:'Mag' };
  const models = { warrior:'warrior', assassin:'ninja', knight:'drakan', mystic:'mag' };
  const items = Equipment.catalog.filter(i => i.id.startsWith('m2-') && i.slot === 'body' && i.classId);
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = classes[item.classId] + ' · ' + item.name + ' · ' + item.level;
    select.append(option);
  }
  function show() {
    const item = Equipment.byId(select.value);
    if (!item) return;
    const model = models[item.classId] + '_' + gender.value;
    const file = ArmorModels.resolve(model,item.id,Equipment.catalog);
    view.replaceChildren();
    const viewer = document.createElement('character-viewer');
    viewer.setAttribute('model',model);
    viewer.setAttribute('gear',JSON.stringify({body:item.id,armorRank:Number(rank.value)}));
    view.append(viewer);
    const appearance = ArmorModels.appearance(model,item.id,Equipment.catalog);
    info.textContent = file ? 'Podgląd · +' + rank.value + (appearance?.approximate ? ' · Zasób zastępczy' : '') : 'Brak danych pancerza.';
  }
  select.onchange = show;
  gender.onchange = show;
  rank.onchange = show;
  show();
});
