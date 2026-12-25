import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { connect, one } from '../server/db.js';

test('local database survives a close and reopen under a new parent folder', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'stockstart-db-test-'));
  const directory = join(temp, 'fresh', 'postgres');
  let db;
  try {
    db = await connect({directory});
    const {id} = await one(db, 'INSERT INTO accounts(email,password_hash) VALUES($1,$2) RETURNING id', ['fixture@example.invalid','unusable']);
    await db.query('INSERT INTO watchlist(account_id,symbol) VALUES($1,$2)',[id,'MSFT']);
    await db.close();
    db = null;
    db = await connect({directory});
    const row = await one(db,'SELECT symbol FROM watchlist WHERE account_id=$1',[id]);
    assert.equal(row.symbol,'MSFT');
  } finally {
    await db?.close();
    await rm(temp,{recursive:true,force:true});
  }
});
