/* Wspólne przypisanie klas do modeli bazowych. */
const CharacterModels = (() => {
  const classes = { warrior: 'warrior', assassin: 'ninja', knight: 'drakan', mystic: 'mag' };
  const genders = ['male', 'female'];
  function get(classId, gender = 'male') {
    const prefix = classes[classId];
    return prefix && genders.includes(gender) ? prefix + '_' + gender : null;
  }
  function valid(id) {
    return Object.keys(classes).some(key => genders.some(gender => get(key, gender) === id));
  }
  return { get, valid };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CharacterModels;
