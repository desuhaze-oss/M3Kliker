const assert = require('node:assert/strict');
const S = require('../src/skills.js');
for (const id of ['warrior','assassin','knight','mystic']) {
  const ch = { classId: id, level: 4, skillPoints: 4 };
  assert.equal(S.initialize(ch), true);
  assert.equal(S.initialize(ch), false);
  assert.equal(S.options(id).length, 2);
  const [first, second] = S.options(id);
  assert.equal(S.choose(ch, first.id), false);
  ch.level = 5;
  assert.equal(S.choose(ch, first.id), true);
  assert.equal(S.choose(ch, second.id), false);
  assert.equal(S.upgrade(ch, 0), true);
  assert.equal(ch.skillRanks[0], 1);
  assert.equal(ch.skillPoints, 3);
  assert.equal(S.upgrade(ch, 0), false);
  ch.level = 10;
  assert.equal(S.upgrade(ch, 0), true);
  assert.equal(S.upgrade(ch, -1), false);
}
console.log('Testy specjalizacji zakończone poprawnie.');
