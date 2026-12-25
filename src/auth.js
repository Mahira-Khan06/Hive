import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';

const derive = promisify(scrypt);
const random = () => randomBytes(32).toString('hex');
const lifetime = 12 * 60 * 60 * 1000;
export function accounts(app, io, db, origins) {
  const sessions = new Map(),
    attempts = new Map();
  const cookie = 'hive_session';
  const token = (req) => req.headers.cookie?.match(/(?:^|; *)hive_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const options = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.SECURE_COOKIE === '1',
    path: '/',
  };
  function expire(id) {
    if (!sessions.delete(id)) return;
    for (const socket of io.sockets.sockets.values())
      if (socket.data.session === id) socket.disconnect(true);
  }
  function lookup(req) {
    const id = token(req),
      session = sessions.get(id);
    if (session && session.until > Date.now()) return session.name;
  }
  setInterval(() => {
    for (const [id, s] of sessions) if (s.until <= Date.now()) expire(id);
    for (const [ip, bucket] of attempts) if (bucket.until <= Date.now()) attempts.delete(ip);
  }, 15000).unref();

  app.use(
    '/auth',
    (req, res, next) => {
      if (req.method !== 'GET' && (!origins.has(req.headers.origin) || !req.is('application/json')))
        return res.sendStatus(403);
      next();
    },
    express.json({ limit: '2kb' }),
  );
  app.get('/auth/me', (req, res) => res.json({ name: lookup(req) || null }));
  app.post('/auth/logout', (req, res) => {
    expire(token(req));
    res.clearCookie(cookie, options).json({ ok: true });
  });
  let busy = 0;
  app.post(['/auth/register', '/auth/login'], async (req, res) => {
    const fail = (status, error) => res.status(status).json({ error });
    let bucket = attempts.get(req.ip);
    if (!bucket || bucket.until <= Date.now()) {
      bucket = { count: 0, until: Date.now() + 60000 };
      attempts.set(req.ip, bucket);
    }
    if (++bucket.count > 15 || busy >= 2) return fail(429, 'Please wait a minute and try again.');
    const { name, password } = req.body || {};
    if (
      typeof name !== 'string' ||
      !/^[a-zA-Z0-9_]{2,20}$/.test(name) ||
      typeof password !== 'string' ||
      password.length < 12 ||
      password.length > 128
    )
      return fail(400, 'Use a 2–20 character username and a 12–128 character password.');
    const register = req.path === '/auth/register';
    const existing = db.one('SELECT * FROM users WHERE name=?', name);
    const salt = existing?.salt || random();
    busy++;
    try {
      const hash = await derive(password, salt, 64, {
        N: 131072,
        r: 8,
        p: 1,
        maxmem: 192 * 1024 * 1024,
      });
      if (register) {
        if (db.user(name)) return fail(409, 'Username unavailable.');
        db.run('INSERT INTO users VALUES(?,?,?,?)', name, salt, hash.toString('hex'), Date.now());
      } else if (!existing || !timingSafeEqual(hash, Buffer.from(existing.hash, 'hex'))) {
        return fail(401, 'Incorrect username or password.');
      }
      expire(token(req));
      const id = random(),
        canonical = existing?.name || name;
      sessions.set(id, { name: canonical, until: Date.now() + lifetime });
      res.cookie(cookie, id, { ...options, maxAge: lifetime }).json({ name: canonical });
    } catch {
      fail(500, 'Unable to complete sign-in.');
    } finally {
      busy--;
    }
  });
  io.use((socket, next) => {
    const name = lookup(socket.request);
    if (!name) return next(new Error('Sign in again.'));
    socket.data = { name, session: token(socket.request) };
    next();
  });
  return lookup;
}
