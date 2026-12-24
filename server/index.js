// Główna strona singleplayer i zapis postaci.
require('dotenv').config();
const express = require('express');
const path = require('node:path');
const store = require('./store.js');
const { initializeDatabase } = require('./database.js');
const app = express();
const root = path.resolve(__dirname,'..');
app.use(express.json({limit:'4mb'}));
app.get('/api/profile', async (req,res,next) => {
  try { res.json(await store.load()); } catch (error) { next(error); }
});
app.put('/api/profile', async (req,res,next) => {
  try {
    const snapshot = req.body;
    if (!snapshot?.character?.stats || !Array.isArray(snapshot.character.bag))
      return res.status(400).json({error:'Niekompletny zapis postaci.'});
    res.json({storage:await store.save(snapshot)});
  } catch (error) { next(error); }
});
// Multiplayer remains disabled unless explicitly enabled after applying migration.
if (process.env.MULTIPLAYER_ENABLED === 'true') {
  const {createMultiplayerRouter} = require('./multiplayer.js');
  app.use('/api/mp',createMultiplayerRouter());
}
app.use('/src',express.static(path.join(root,'src')));
app.use('/assets',express.static(path.join(root,'assets')));
app.use('/node_modules/three',express.static(path.join(root,'node_modules','three')));
app.get('/', (req,res) => res.sendFile(path.join(root,'index.html')));
app.use((error,req,res,next) => {
  console.error(error.message);
  res.status(500).json({error:'Nie udało się zapisać postępu.'});
});
async function start() {
  try {
    const result = await initializeDatabase();
    store.setDatabaseReady(true);
    console.log(result.created ? 'MariaDB: utworzono tabele i dane początkowe.'
      : 'MariaDB: baza jest gotowa.');
  } catch (error) {
    console.warn('Nie udało się zainicjalizować MariaDB. Zapis JSON pozostaje dostępny:',
      error.code || error.message);
  }
  app.listen(Number(process.env.PORT || 8766),'127.0.0.1',() =>
    console.log('Vesperfall: http://127.0.0.1:' + (process.env.PORT || 8766)));
}
start();
