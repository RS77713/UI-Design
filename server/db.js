import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export async function connect({ url, directory = resolve('data/postgres') } = {}) {
  let db;
  if (url) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: url, max: 6, connectionTimeoutMillis: 6000 });
    pool.on('error', () => console.error('Database connection interrupted'));
    db = {
      query: (sql, params) => pool.query(sql, params),
      async transaction(work) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await work(client);
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end()
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    if (directory !== 'memory://') await mkdir(directory, { recursive:true, mode:0o700 });
    db = new PGlite(directory);
    await db.waitReady;
  }
  const ddl = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  if (url) await db.query(ddl);
  else await db.exec(ddl);
  return db;
}
export async function one(db, sql, params) {
  return (await db.query(sql, params)).rows[0];
}
