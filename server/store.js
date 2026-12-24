// Zapis jednej postaci. Kopia JSON jest aktualizowana przed zapisem do MariaDB.
const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { databaseConfig } = require('./database.js');
const Equipment = require('../src/equipment.js');
Equipment.importArmor(require('../assets/data/items.json').items);

const file = path.join(process.env.IDLE_DATA_DIR || path.join(__dirname,'data'),'profile.json');
const database = databaseConfig();
const pool = mysql.createPool({
  ...database.connection, database:database.name,
  connectionLimit:3, connectTimeout:2500
});
let databaseReady = false;
function setDatabaseReady(ready) { databaseReady = Boolean(ready); }
let queue = Promise.resolve();
async function readFile() {
  try { return JSON.parse(await fs.readFile(file,'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') console.error('Odczyt JSON:',error.message); return null; }
}
async function load() {
  const backup = await readFile();
  if (!databaseReady) return { snapshot:backup?.snapshot || null, storage:'json' };
  try {
    const [rows] = await pool.query('SELECT state_json, saved_at, name, job, level, exp, gold, hp, max_hp, mp, max_mp, st, ht, dx, iq, map_index, x, y FROM player_profile WHERE id = 1');
    const row = rows[0];
    if (backup && (!row || backup.savedAt > Number(row.saved_at))) return { snapshot:backup.snapshot, storage:'json' };
    if (row?.state_json) return { snapshot:JSON.parse(row.state_json), storage:'mariadb' };
    if (row) return { snapshot:null, seed:row, storage:'mariadb' };
    return { snapshot:null, storage:'mariadb' };
  } catch (error) {
    console.warn('MariaDB niedostępna, używam JSON:',error.code || error.message);
    return { snapshot:backup?.snapshot || null, storage:'json' };
  }
}
function save(snapshot) {
  // Kolejka zapobiega nadpisaniu nowszego zapisu przez starsze żądanie.
  const copy = JSON.parse(JSON.stringify(snapshot));
  const job = queue.catch(() => {}).then(async () => {
    const savedAt = Date.now();
    await fs.mkdir(path.dirname(file),{recursive:true});
    await fs.writeFile(file + '.tmp',JSON.stringify({savedAt,snapshot:copy}));
    await fs.rename(file + '.tmp',file);
    if (!databaseReady) return 'json';
    const ch = copy.character;
    let connection;
    try {
      connection = await pool.getConnection();
      await connection.beginTransaction();
      await connection.query(`INSERT INTO player_profile
        (id,name,job,level,exp,gold,hp,max_hp,mp,max_mp,st,ht,dx,iq,map_index,x,y,fishing_rod_level,play_time,state_json,saved_at)
        VALUES (1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE name=VALUES(name),job=VALUES(job),level=VALUES(level),exp=VALUES(exp),
        gold=VALUES(gold),hp=VALUES(hp),max_hp=VALUES(max_hp),mp=VALUES(mp),max_mp=VALUES(max_mp),
        st=VALUES(st),ht=VALUES(ht),dx=VALUES(dx),iq=VALUES(iq),map_index=VALUES(map_index),
        x=VALUES(x),y=VALUES(y),fishing_rod_level=VALUES(fishing_rod_level),play_time=VALUES(play_time),
        state_json=VALUES(state_json),saved_at=VALUES(saved_at)`,
      [ch.nickname,ch.classId,ch.level,ch.exp,ch.gold,ch.hp,ch.maxHp,ch.mp,ch.maxMp,
       ch.stats['SIŁ'],ch.stats.WIT,ch.stats['ZRĘ'],ch.stats.INT,ch.mapIndex || (ch.city === 'M2' ? 3 : 1),
       ch.worldX ?? ch.x ?? 90,ch.worldY ?? ch.y ?? 0,ch.fishingRodLevel || 0,ch.playTime || 0,JSON.stringify(copy),savedAt]);
      await connection.query('DELETE FROM player_items WHERE owner_id = 1');
      const slots = [...Equipment.mainSlots,...Equipment.extraSlots];
      const positions = new Map(Equipment.pack(ch).placements.map(p => [p.id,p.pos]));
      for (const id of ch.bag || []) {
        const item = Equipment.byId(id);
        if (!item) continue;
        const equipped = ch.equipped?.[item.slot] === id;
        const pos = positions.get(id);
        if (!equipped && pos === undefined) continue;
        const vnum = Number(item.number) || 900000 + Equipment.catalog.indexOf(item);
        await connection.query('INSERT INTO player_items (owner_id,\`window\`,pos,count,vnum,socket0) VALUES (1,?,?,?,?,?)',
          [equipped ? 'EQUIPMENT' : 'INVENTORY',equipped ? slots.indexOf(item.slot) : pos,ch.itemCounts?.[id] || 1,vnum,ch.upgrades?.[id] || 0]);
      }
      await connection.commit();
      return 'mariadb';
    } catch (error) {
      if (connection) { try { await connection.rollback(); } catch {} }
      console.warn('Zapis MariaDB nieudany, zachowano JSON:',error.code || error.message);
      return 'json';
    } finally { connection?.release(); }
  });
  queue = job;
  return job;
}
module.exports = { load, save, setDatabaseReady };
