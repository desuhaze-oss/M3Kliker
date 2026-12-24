// ShapeIndex z item_proto wskazuje wpis MSM dla klasy i płci.
const ArmorModels = (() => {
  const files = typeof ArmorModelFiles !== 'undefined' ? ArmorModelFiles :
    (typeof module !== 'undefined' && module.exports ? require('./armor-model-files.js') : {});
  let characters = null;
  function configure(data) { characters = data.characters; }
  function itemNumber(item) {
    return String(item?.number || item?.id?.match(/-(\d+)$/)?.[1] || '');
  }
  function appearance(model, id, catalog) {
    const item = catalog.find(i => i.id === id);
    if (!item || item.slot !== 'body') return null;
    const source = item.id.startsWith('m2-') || item.id.startsWith('proto-') ? item : catalog.find(i =>
      i.id.startsWith('m2-') && i.icon === item.icon && i.slot === 'body' && i.classId === item.classId);
    if (!source) return null;
    const sex = model.endsWith('_female') ? 'female' : 'male';
    const expected = {warrior:'warrior',assassin:'ninja',knight:'drakan',mystic:'mag'}[source.classId];
    if (expected && !source.classIds && model !== expected + '_' + sex) return null;
    const number = itemNumber(source);
    const character = characters?.[model];
    if (characters && !character?.items[number]) return null;
    const shape = character?.shapes[character.items[number]];
    if (shape?.file) return {...shape, epic:source.level >= 80 && source.level <= 90 && /nieb.*stal/i.test(source.name)};
    const file = files[number + '-' + sex];
    return file ? {file,material:null,target:null,source:null} : null;
  }
  function resolve(model,id,catalog) { return appearance(model,id,catalog)?.file || null; }
  return { configure, appearance, resolve };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ArmorModels;
