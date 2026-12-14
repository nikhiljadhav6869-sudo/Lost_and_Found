import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {checkPublicFiles} from '../scripts/check-public-files.mjs';

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lost-found-test-'));
try {
  const key = randomBytes(24).toString('hex');
  const target = path.join(temp, 'bundle.js');
  fs.writeFileSync(target, 'console.log("hello")');
  checkPublicFiles(temp, {});
  fs.writeFileSync(target, key);
  assert.throws(() => checkPublicFiles(temp, {BREVO_API_KEY:key}),
    error => /credential/.test(error.message) && !error.message.includes(key));
  fs.writeFileSync(target, 'sb_secret_' + key);
  assert.throws(() => checkPublicFiles(temp, {}), /credential/);
  fs.writeFileSync(target, '');
  fs.mkdirSync(path.join(temp, 'nested'));
  fs.writeFileSync(path.join(temp, 'nested', '.env.local'), '');
  assert.throws(() => checkPublicFiles(temp, {}), /Private file/);
} finally {
  fs.rmSync(temp, {recursive:true,force:true});
}
console.log('PASS public build blocks private files and server keys without printing them');
