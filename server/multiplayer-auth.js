'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const USER_RE = /^[a-zA-Z0-9_]{3,40}$/;
function validPassword(value) { return typeof value === 'string' && Buffer.byteLength(value,'utf8') >= 12 && Buffer.byteLength(value,'utf8') <= 256; }
async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  if (!validPassword(password)) throw new Error('INVALID_PASSWORD');
  const hash = await scrypt(password, Buffer.from(salt,'hex'), 64, {N:16384,r:8,p:1,maxmem:64*1024*1024});
  return {salt,hash:hash.toString('hex')};
}
async function verifyPassword(password, salt, hash) {
  if (typeof password !== 'string' || Buffer.byteLength(password,'utf8') > 256 || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(hash)) return false;
  const candidate = await scrypt(password,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1,maxmem:64*1024*1024});
  return crypto.timingSafeEqual(candidate,Buffer.from(hash,'hex'));
}
const token = () => crypto.randomBytes(32).toString('hex');
const tokenHash = value => crypto.createHash('sha256').update(value).digest('hex');
module.exports = {USER_RE,validPassword,hashPassword,verifyPassword,token,tokenHash};
