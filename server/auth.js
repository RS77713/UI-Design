import { argon2, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { parse } from 'cookie';
import { one } from './db.js';
import { rateLimit } from 'express-rate-limit';

const derive = promisify(argon2);
const digest = value => createHash('sha256').update(value).digest('hex');
const hash = (password, salt) => derive('argon2id', {
  message: Buffer.from(password), nonce: Buffer.from(salt, 'base64url'),
  memory: 32768, passes: 3, parallelism: 1, tagLength: 32
});

export function problem(status, message) {
  return Object.assign(new Error(message), { publicStatus: status });
}
export function requireAccount(req, res, next) {
  if (!req.account) throw problem(401, 'Please sign in again to continue.');
  next();
}
export function authentication(app, db, { secure, sessionMinutes }) {
  const name = secure ? '__Host-stockstart' : 'stockstart';
  const options = { httpOnly: true, secure, sameSite: 'lax', path: '/' };
  const maxAge = sessionMinutes * 60000;
  const limit = rateLimit({
    windowMs: 15 * 60000, limit: 15, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' }
  });
  app.use(async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const token = req.get('Authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1] || parse(req.headers.cookie || '')[name];
    if (token) {
      req.digest = digest(token);
      req.account = await one(db, `SELECT a.id,a.email,a.cash FROM accounts a JOIN sessions s
        ON a.id=s.account_id WHERE s.token_hash=$1 AND s.expires_at>now()`, [req.digest]);
    }
    next();
  });
  app.post(['/api/register','/api/login'], limit, async (req, res) => {
    const { email, password } = req.body;
    const address = typeof email === 'string' ? email.toLowerCase().trim() : '';
    if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
      throw problem(400, 'Enter a valid email address.');
    if (typeof password !== 'string' || password.length < 12 || password.length > 128 || !password.trim())
      throw problem(400, 'Use a password of 12 to 128 characters.');
    const registering = req.path === '/api/register';
    const account = registering ? null : await one(db,'SELECT id,password_hash FROM accounts WHERE email=$1',[address]);
    const [salt, stored] = account ? account.password_hash.split('.') : [randomBytes(16).toString('base64url')];
    const derived = await hash(password, salt);
    if (!registering && (!account || !timingSafeEqual(derived, Buffer.from(stored, 'base64url'))))
      throw problem(401, 'Email or password is incorrect.');
    const token = randomBytes(32).toString('base64url');
    await db.transaction(async tx => {
      const row = account || await one(tx, `INSERT INTO accounts(email,password_hash)
        VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id`,[address,salt+'.'+derived.toString('base64url')]);
      if (!row) throw problem(409, 'Unable to create account. Try signing in instead.');
      await tx.query('DELETE FROM sessions WHERE expires_at<=now() OR token_hash=$1',[req.digest || '']);
      await tx.query('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)',
        [digest(token),row.id,new Date(Date.now()+maxAge)]);
    });
    if (req.get('X-StockStart') === 'native' && !req.get('Origin')) return res.json({ token });
    res.cookie(name, token, { ...options, maxAge }).json({ ok: true });
  });
  app.post('/api/logout', async (req, res) => {
    if (req.digest) await db.query('DELETE FROM sessions WHERE token_hash=$1',[req.digest]);
    res.clearCookie(name,options).json({ ok: true });
  });
}
