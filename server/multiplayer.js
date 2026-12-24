'use strict';
// Opt-in multiplayer API. Does not reuse singleplayer's global profile endpoint.
const express = require('express');
const mysql = require('mysql2/promise');
const {databaseConfig} = require('./database.js');
const auth = require('./multiplayer-auth.js');
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SNAPSHOT_BYTES = 256 * 1024;
function createMultiplayerRouter({pool, secureCookies = process.env.NODE_ENV === 'production'} = {}) {
  if (!pool) { const db = databaseConfig(); pool = mysql.createPool({...db.connection,database:db.name,connectionLimit:5}); }
  const router = express.Router();
  const attempts = new Map();
  router.use((req,res,next) => {
    if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      const host = req.get('host');
      if (origin) { try { if (new URL(origin).host !== host) return res.status(403).json({error:'origin'}); }
        catch { return res.status(403).json({error:'origin'}); } }
    }
    next();
  });
  function cookie(res,value,maxAge) { res.cookie('m3_session',value,{httpOnly:true,sameSite:'strict',secure:secureCookies,path:'/api/mp',maxAge}); }
  function fail(res,status=400) { return res.status(status).json({error:status===401?'unauthorized':status===409?'conflict':status===404?'not_found':'invalid_request'}); }
  function limited(req) {
    const key = req.ip || 'unknown', now = Date.now();
    if (attempts.size > 10000) attempts.clear();
    let entry = attempts.get(key);
    if (!entry || now > entry.until) entry = {count:0,until:now+15*60*1000};
    entry.count++; attempts.set(key,entry);
    return entry.count > 15;
  }
  async function issueSession(res,id) {
    const value = auth.token();
    await pool.execute('INSERT INTO mp_sessions (token_hash,account_id,expires_at) VALUES (?,?,?)',
      [auth.tokenHash(value),id,new Date(Date.now()+SESSION_MS)]);
    cookie(res,value,SESSION_MS);
  }
  async function requireAccount(req,res,next) {
    try {
      const raw = /(?:^|;\s*)m3_session=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
      if (!raw) return fail(res,401);
      const [rows] = await pool.execute('SELECT account_id FROM mp_sessions WHERE token_hash=? AND expires_at>NOW() LIMIT 1',[auth.tokenHash(raw)]);
      if (!rows.length) return fail(res,401);
      req.accountId = rows[0].account_id; req.sessionTokenHash = auth.tokenHash(raw); next();
    } catch (error) { next(error); }
  }
  router.post('/register',async(req,res,next)=>{
    try {
      if (limited(req)) return res.status(429).json({error:'rate_limited'});
      const {username,password} = req.body || {};
      if (!auth.USER_RE.test(username || '') || !auth.validPassword(password)) return fail(res);
      const {salt,hash} = await auth.hashPassword(password);
      const [result] = await pool.execute('INSERT INTO mp_accounts (username,password_salt,password_hash) VALUES (?,?,?)',[username.toLowerCase(),salt,hash]);
      await issueSession(res,result.insertId);
      res.status(201).json({account:{id:result.insertId,username:username.toLowerCase()}});
    } catch(error) { if (error.code === 'ER_DUP_ENTRY') return fail(res,409); next(error); }
  });
  router.post('/login',async(req,res,next)=>{
    try {
      if (limited(req)) return res.status(429).json({error:'rate_limited'});
      const {username,password} = req.body || {};
      if (!auth.USER_RE.test(username || '') || typeof password !== 'string') return fail(res,401);
      const [rows] = await pool.execute('SELECT id,password_salt,password_hash FROM mp_accounts WHERE username=? LIMIT 1',[username.toLowerCase()]);
      // Constant work for nonexistent usernames.
      const row = rows[0];
      const fallback = await auth.hashPassword('not-a-real-user-password');
      const ok = await auth.verifyPassword(password,row?.password_salt || fallback.salt,row?.password_hash || fallback.hash);
      if (!row || !ok) return fail(res,401);
      await issueSession(res,row.id);
      res.json({ok:true});
    } catch(error) { next(error); }
  });
  router.post('/logout',requireAccount,async(req,res,next)=>{
    try { await pool.execute('DELETE FROM mp_sessions WHERE token_hash=?',[req.sessionTokenHash]); cookie(res,'',0); res.json({ok:true}); }
    catch(error) { next(error); }
  });
  router.get('/characters',requireAccount,async(req,res,next)=>{
    try { const [rows] = await pool.execute('SELECT id,name,class_id,revision,updated_at FROM mp_characters WHERE account_id=? ORDER BY id',[req.accountId]); res.json({characters:rows}); }
    catch(error) { next(error); }
  });
  router.post('/characters',requireAccount,async(req,res,next)=>{
    try {
      const {name,classId} = req.body || {};
      if (typeof name !== 'string' || !/^[\p{L}0-9_ -]{2,64}$/u.test(name) || typeof classId !== 'string' || !/^[a-zA-Z0-9_-]{1,24}$/.test(classId)) return fail(res);
      const [count] = await pool.execute('SELECT COUNT(*) AS total FROM mp_characters WHERE account_id=?',[req.accountId]);
      if (Number(count[0].total) >= 5) return fail(res,409);
      const [result] = await pool.execute('INSERT INTO mp_characters (account_id,name,class_id) VALUES (?,?,?)',[req.accountId,name,classId]);
      res.status(201).json({id:result.insertId,revision:0});
    } catch(error) { if (error.code === 'ER_DUP_ENTRY') return fail(res,409); next(error); }
  });
  router.get('/characters/:id',requireAccount,async(req,res,next)=>{
    try {
      if (!/^[1-9][0-9]*$/.test(req.params.id)) return fail(res);
      const [rows] = await pool.execute('SELECT id,name,class_id,snapshot_json,revision FROM mp_characters WHERE id=? AND account_id=?',[req.params.id,req.accountId]);
      if (!rows.length) return fail(res,404);
      const row=rows[0]; res.json({id:row.id,name:row.name,classId:row.class_id,snapshot:row.snapshot_json?JSON.parse(row.snapshot_json):null,revision:Number(row.revision)});
    } catch(error) { next(error); }
  });
  router.put('/characters/:id/progress',requireAccount,async(req,res,next)=>{
    try {
      if (!/^[1-9][0-9]*$/.test(req.params.id)) return fail(res);
      const {snapshot,revision} = req.body || {};
      if (!Number.isSafeInteger(revision) || revision<0 || !snapshot || typeof snapshot!=='object' || Array.isArray(snapshot) || !snapshot.character || !Array.isArray(snapshot.character.bag) || !snapshot.character.stats) return fail(res);
      const json = JSON.stringify(snapshot);
      if (Buffer.byteLength(json)>MAX_SNAPSHOT_BYTES) return res.status(413).json({error:'too_large'});
      const [result] = await pool.execute('UPDATE mp_characters SET snapshot_json=?,revision=revision+1 WHERE id=? AND account_id=? AND revision=?',[json,req.params.id,req.accountId,revision]);
      if (!result.affectedRows) return fail(res,409);
      res.json({revision:revision+1,storage:'mariadb'});
    } catch(error) { next(error); }
  });
  router.use((error,req,res,next)=>{ console.error('Multiplayer API:',error.code || error.message); res.status(503).json({error:'multiplayer_unavailable'}); });
  return router;
}
module.exports = {createMultiplayerRouter};
