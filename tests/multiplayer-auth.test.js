'use strict';
const assert = require('node:assert/strict');
const auth = require('../server/multiplayer-auth.js');
(async()=>{
  assert.equal(auth.USER_RE.test('user_123'),true);
  assert.equal(auth.USER_RE.test('bad name'),false);
  assert.equal(auth.validPassword('short'),false);
  const first = await auth.hashPassword('strong-password-123');
  const second = await auth.hashPassword('strong-password-123');
  assert.notEqual(first.hash,second.hash);
  assert.equal(await auth.verifyPassword('strong-password-123',first.salt,first.hash),true);
  assert.equal(await auth.verifyPassword('wrong-password',first.salt,first.hash),false);
  assert.equal(await auth.verifyPassword('anything','bad','bad'),false);
  assert.notEqual(auth.token(),auth.token());
  assert.equal(auth.tokenHash('abc').length,64);
  console.log('Multiplayer auth: OK');
})().catch(error=>{console.error(error);process.exitCode=1;});
