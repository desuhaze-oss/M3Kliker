/* Progresja Vesperfall. Wartości pomiędzy progami są interpolowane geometrycznie.
   Progi określają EXP potrzebny z danego poziomu na następny poziom. */
const Progression = (() => {
  const maxLevel = 120;
  const attributes = ['WIT', 'INT', 'SIŁ', 'ZRĘ'];
  const anchors = [
    [1,300],[2,800],[3,1500],[4,2500],[5,4300],[6,7200],[7,11000],[8,17000],[9,24000],[10,33000],
    [15,130000],[20,472000],[25,1077000],[30,2122000],[40,6837000],[50,15340000],
    [60,32780000],[70,85040000],[75,137000000],[80,286780000],[90,743730000],
    [95,1524450000],[100,2150000000],[110,2410000000],[119,2500000000]
  ];
  function required(level) {
    if (level >= maxLevel) return 0;
    const l = Math.max(1, Math.floor(level));
    const exact = anchors.find(a => a[0] === l);
    if (exact) return exact[1];
    const upper = anchors.findIndex(a => a[0] > l);
    const [lo, a] = anchors[upper - 1], [hi, b] = anchors[upper];
    const value = a * Math.pow(b / a, (l - lo) / (hi - lo));
    const unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(value)) - 2));
    return Math.round(value / unit) * unit;
  }
  function derived(ch) {
    const { WIT, INT, SIŁ, ZRĘ } = ch.stats;
    const level = ch.level - 1;
    const bonus = ch.equipmentBonuses || {};
    const extra = key => Number.isFinite(bonus[key]) ? bonus[key] : 0;
    return {
      maxHp: 100 + WIT * 5 + level * 12 + extra('maxHp'),
      maxMp: 40 + INT * 5 + level * 5 + extra('maxMp'),
      attackMin: 8 + SIŁ * 2 + level * 2,
      attackMax: 12 + SIŁ * 2 + level * 2,
      defense: WIT * 2 + ch.level + extra('defense'),
      magicMin: 6 + INT * 2 + level,
      magicMax: 10 + INT * 2 + level,
      magicDefense: INT + WIT + extra('magicDefense'),
      moveSpeed: 100 + extra('moveSpeed'),
      attackSpeed: 100 + ZRĘ * 2 + extra('attackSpeed'),
      castSpeed: 100 + INT * 2,
      evasion: ZRĘ,
      crit: 3 + Math.floor(ZRĘ / 2) + extra('crit')
    };
  }
  function refreshVitals(ch, refill = false) {
    const d = derived(ch);
    const oldHp = ch.maxHp || d.maxHp, oldMp = ch.maxMp || d.maxMp;
    ch.maxHp = d.maxHp;
    ch.maxMp = d.maxMp;
    ch.hp = refill ? d.maxHp : Math.max(0, Math.min(d.maxHp, (ch.hp ?? oldHp) + d.maxHp - oldHp));
    ch.mp = refill ? d.maxMp : Math.max(0, Math.min(d.maxMp, (ch.mp ?? oldMp) + d.maxMp - oldMp));
  }
  function initialize(ch, baseStats) {
    if (ch.progressionVersion === 1) return false;
    // Stare postacie bez postępu otrzymują nowe wartości startowe.
    const old = {
      warrior: [12,5,15,8], assassin: [8,6,9,17],
      knight: [10,13,12,5], mystic: [8,18,5,9]
    }[ch.classId];
    if (baseStats && old && (ch.level || 1) === 1 && !ch.exp &&
        attributes.every((key, i) => ch.stats[key] === old[i])) {
      ch.stats = { ...baseStats };
    }
    ch.level = Math.max(1, Math.min(maxLevel, Math.floor(ch.level || 1)));
    ch.exp = Math.max(0, Math.floor(ch.exp || 0));
    ch.statusPoints = ch.statusPoints || 0;
    ch.skillPoints = ch.skillPoints || 0;
    ch.expLocked = Boolean(ch.expLocked);
    ch.progressionVersion = 1;
    refreshVitals(ch, true);
    return true;
  }
  function orbs(ch) {
    const need = required(ch.level);
    if (!need) return [1,1,1,1];
    const progress = Math.min(1, Math.max(0, ch.exp / need)) * 4;
    return Array.from({length: 4}, (_, i) => Math.max(0, Math.min(1, progress - i)));
  }
  function gain(ch, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0 || ch.expLocked || ch.level >= maxLevel) return false;
    // Premia pierścienia zwiększa zdobywane doświadczenie.
    const expRate = Math.max(0, Math.min(100, ch.equipmentBonuses?.expRate || 0));
    amount = Math.floor(amount * (1 + expRate / 100));
    if (!Number.isSafeInteger(amount)) return false;
    while (amount > 0 && ch.level < maxLevel) {
      const need = required(ch.level);
      const before = Math.min(3, Math.floor(ch.exp * 4 / need));
      const added = Math.min(amount, need - ch.exp);
      ch.exp += added;
      amount -= added;
      const after = Math.min(4, Math.floor(ch.exp * 4 / need));
      ch.statusPoints += after - before;
      if (ch.exp >= need) {
        ch.level++;
        ch.skillPoints++;
        ch.exp = 0;
        refreshVitals(ch, true);
      }
    }
    return true;
  }
  function spend(ch, stat) {
    if (!attributes.includes(stat) || ch.statusPoints < 1) return false;
    ch.statusPoints--;
    ch.stats[stat]++;
    refreshVitals(ch);
    return true;
  }
  return { maxLevel, attributes, required, derived, initialize, orbs, gain, spend, refreshVitals };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Progression;
