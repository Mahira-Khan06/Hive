import { DatabaseSync } from 'node:sqlite';

export function openChat(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(
      name TEXT PRIMARY KEY COLLATE NOCASE, salt TEXT, hash TEXT, seen INTEGER
    );
    CREATE TABLE IF NOT EXISTS rooms(
      name TEXT PRIMARY KEY, owner TEXT REFERENCES users(name), private INTEGER
    );
    CREATE TABLE IF NOT EXISTS members(
      room TEXT REFERENCES rooms(name), name TEXT REFERENCES users(name), PRIMARY KEY(room,name)
    );
    CREATE TABLE IF NOT EXISTS messages(
      id INTEGER PRIMARY KEY, channel TEXT, sender TEXT REFERENCES users(name),
      body TEXT, at INTEGER, unread INTEGER
    );
    CREATE INDEX IF NOT EXISTS conversation ON messages(channel,id);
    INSERT OR IGNORE INTO rooms VALUES('general',NULL,0);
  `);
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const user = (name) => one('SELECT name FROM users WHERE name=?', name)?.name;
  const room = (name) => one('SELECT * FROM rooms WHERE name=?', name);
  const access = (r, me) =>
    r &&
    (!r.private || r.owner === me || one('SELECT 1 FROM members WHERE room=? AND name=?', r.name, me));
  function channel(me, target) {
    if (typeof target !== 'string' || target.length > 31) return;
    if (target.startsWith('#')) {
      const r = room(target.slice(1));
      if (access(r, me)) return { key: target, title: target };
    } else if (target.startsWith('@')) {
      const peer = user(target.slice(1));
      if (peer && peer !== me) return { key: [me, peer].sort().join(':'), peer, title: '@' + peer };
    }
  }
  function directory(me) {
    const rooms = all(
      `SELECT name,owner,private FROM rooms WHERE private=0 OR owner=?
      OR name IN (SELECT room FROM members WHERE name=?) ORDER BY name`,
      me,
      me,
    );
    const people = all('SELECT name,seen FROM users WHERE name<>? ORDER BY name', me);
    const unread = all(
      `SELECT sender, count(*) AS total FROM messages
      WHERE unread=1 AND sender<>? AND (channel LIKE '%:%')
      AND (substr(channel,1,instr(channel,':')-1)=? OR substr(channel,instr(channel,':')+1)=?)
      GROUP BY sender`,
      me,
      me,
      me,
    );
    return { me, rooms, people, unread };
  }
  function create(me, name, priv) {
    if (typeof name !== 'string' || !/^[a-z0-9-]{1,30}$/.test(name) || typeof priv !== 'boolean')
      throw new Error('Use 1–30 lowercase letters, numbers or hyphens.');
    if (room(name)) throw new Error('Room name unavailable.');
    if (one('SELECT count(*) AS n FROM rooms WHERE owner=?', me).n >= 20)
      throw new Error('You can create up to 20 rooms.');
    run('INSERT INTO rooms VALUES(?,?,?)', name, me, Number(priv));
  }
  function invite(me, target, name) {
    const r = typeof target === 'string' && target.startsWith('#') && room(target.slice(1));
    if (!r?.private || r.owner !== me) throw new Error('Only the private room owner can add people.');
    const peer = typeof name === 'string' && user(name);
    if (!peer || peer === me) throw new Error('Choose another registered user.');
    run('INSERT OR IGNORE INTO members VALUES(?,?)', r.name, peer);
    return peer;
  }
  function history(key) {
    return all(
      'SELECT sender,body,at FROM messages WHERE channel=? ORDER BY id DESC LIMIT 50',
      key,
    ).reverse();
  }
  function send(me, key, body, unread) {
    const at = Date.now();
    run(
      'INSERT INTO messages(channel,sender,body,at,unread) VALUES(?,?,?,?,?)',
      key,
      me,
      body,
      at,
      Number(unread),
    );
    run(
      `DELETE FROM messages WHERE channel=? AND id <=
      (SELECT id FROM messages WHERE channel=? ORDER BY id DESC LIMIT 1 OFFSET 200)`,
      key,
      key,
    );
    return { sender: me, body, at };
  }
  return { one, run, user, channel, directory, create, invite, history, send, close: () => db.close() };
}
