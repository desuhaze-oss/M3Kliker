const assert = require('node:assert/strict');
const path = require('node:path');
const {initializeDatabase, databaseConfig} = require('../server/database.js');

async function run(exists, fail = false) {
  const queries = [], files = [];
  let closed = false, options;
  const db = {
    async query(sql,args) {
      queries.push([sql,args]);
      if (sql.startsWith('SELECT')) return [exists ? [{one:1}] : []];
      if (fail && sql === 'schema contents') throw new Error('schema failed');
      return [];
    },
    async end() { closed = true; }
  };
  const task = initializeDatabase({
    env:{DB_HOST:'db.local',DB_PORT:'3308',DB_USER:'tester',DB_NAME:'m3kliker'},
    connect:async opts => { options = opts; return db; },
    readFile:async file => { files.push(path.basename(file)); return path.basename(file).startsWith('schema') ? 'schema contents' : 'seed contents'; }
  });
  if (fail) await assert.rejects(task,/schema failed/);
  else assert.deepEqual(await task,{created:!exists,name:'m3kliker'});
  assert.equal(options.host,'db.local');
  assert.equal(options.port,3308);
  assert.equal(options.multipleStatements,true);
  assert.equal(Object.hasOwn(options,'database'),false);
  assert.match(queries[0][0],/^CREATE DATABASE IF NOT EXISTS `m3kliker`/);
  assert.equal(queries[1][0],'USE `m3kliker`');
  assert.deepEqual(files,exists ? [] : fail ? ['schema.sql'] : ['schema.sql','seed.sql']);
  assert.equal(closed,true);
}
assert.equal(databaseConfig({}).name,'m3kliker');
(async () => {
  await run(false);
  await run(true);
  await run(false,true);
  console.log('Inicjalizacja bazy: OK (atrapa połączenia)');
})().catch(error => { console.error(error); process.exitCode = 1; });
