import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { openChat } from '../src/database.js';
let db;
beforeEach(() => {
  db = openChat(':memory:');
  for (const name of ['Mahi', 'Noor', 'Sam']) db.run('INSERT INTO users(name) VALUES(?)', name);
  db.create('Mahi', 'studio', true);
});
afterEach(() => db.close());

test('names have one canonical spelling', () => assert.equal(db.user('MAHI'), 'Mahi'));
test('public rooms are open to registered accounts', () => {
  db.create('Mahi', 'campus', false);
  assert.equal(db.channel('Sam', '#campus').key, '#campus');
});
test('private rooms are hidden from nonmembers', () => {
  assert.deepEqual(
    db.directory('Sam').rooms.map((r) => r.name),
    ['general'],
  );
});
test('knowing a private name does not grant access', () => {
  assert.equal(db.channel('Sam', '#studio'), undefined);
});
test('owner can add an existing user', () => {
  db.invite('Mahi', '#studio', 'NOOR');
  assert.equal(db.channel('Noor', '#studio').key, '#studio');
  assert.equal(db.channel('Sam', '#studio'), undefined);
});
test('members cannot add outsiders', () => {
  db.invite('Mahi', '#studio', 'Noor');
  assert.throws(() => db.invite('Noor', '#studio', 'Sam'));
});
test('unknown users cannot receive access', () =>
  assert.throws(() => db.invite('Mahi', '#studio', 'Missing')));
test('room names are unique', () => assert.throws(() => db.create('Sam', 'studio', false)));
test('reject invalid room names', () => assert.throws(() => db.create('Sam', 'not valid!', false)));
test('direct messages are symmetric and bound to the current user', () => {
  const key = db.channel('Mahi', '@Noor').key;
  assert.equal(key, db.channel('Noor', '@Mahi').key);
  assert.notEqual(key, db.channel('Sam', '@Mahi').key);
  assert.equal(db.channel('Sam', key), undefined);
});
test('unknown and self DMs are unavailable', () => {
  assert.equal(db.channel('Mahi', '@Missing'), undefined);
  assert.equal(db.channel('Mahi', '@Mahi'), undefined);
});
test('only the recipient gets unread counts', () => {
  db.send('Mahi', db.channel('Mahi', '@Noor').key, 'Hello', true);
  assert.equal(db.directory('Noor').unread[0].total, 1);
  assert.deepEqual(db.directory('Sam').unread, []);
  assert.deepEqual(db.directory('Mahi').unread, []);
});
test('history is limited per conversation', () => {
  for (let i = 0; i < 205; i++) db.send('Mahi', '#general', String(i), false);
  assert.equal(db.one('SELECT count(*) AS n FROM messages').n, 200);
  assert.equal(db.history('#general').length, 50);
  assert.equal(db.history('#general')[0].body, '155');
  assert.deepEqual(db.history('#studio'), []);
});
