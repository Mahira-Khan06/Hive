export function attachChat(io, db, lookup) {
  const online = new Map();
  function refresh(only) {
    for (const s of io.sockets.sockets.values()) {
      const name = s.data.name;
      if (only && only !== name) continue;
      const list = db.directory(name);
      for (const u of list.people) u.online = online.has(u.name);
      s.emit('directory', list);
    }
  }
  io.on('connection', (socket) => {
    const me = socket.data.name;
    online.set(me, (online.get(me) || 0) + 1);
    db.run('UPDATE users SET seen=? WHERE name=?', Date.now(), me);
    let current;
    const budgets = new Map();
    function handle(event, max, action) {
      socket.on(event, (payload, ack) => {
        if (lookup(socket.request) !== me) return socket.disconnect(true);
        const reply = (result) => {
          if (typeof ack === 'function') ack(result);
        };
        const now = Date.now();
        const recent = (budgets.get(event) || []).filter((t) => now - t < 3000);
        if (recent.length >= max) return reply({ error: 'Please slow down.' });
        budgets.set(event, [...recent, now]);
        try {
          reply({ ok: true, ...action(payload || {}) });
        } catch (err) {
          reply({ error: err.code ? 'Unable to complete request.' : err.message });
        }
      });
    }
    function leave() {
      if (!current) return;
      socket.to(current.key).emit('typing', { name: me, active: false });
      if (!current.peer) socket.to(current.key).emit('notice', me + ' left');
      socket.leave(current.key);
      current = socket.data.current = null;
    }
    handle('create', 4, ({ name, private: priv }) => {
      db.create(me, name, priv);
      refresh(priv ? me : undefined);
    });
    handle('invite', 8, ({ room, name }) => {
      refresh(db.invite(me, room, name));
    });
    handle('open', 15, ({ target }) => {
      const next = db.channel(me, target);
      if (!next) throw new Error('Conversation unavailable.');
      if (current?.key !== next.key) {
        leave();
        current = socket.data.current = next;
        socket.join(next.key);
        if (!next.peer) socket.to(next.key).emit('notice', me + ' joined');
      }
      if (next.peer) {
        db.run('UPDATE messages SET unread=0 WHERE channel=? AND sender=?', next.key, next.peer);
        refresh(me);
      }
      return { target: next.title, history: db.history(next.key) };
    });
    handle('message', 5, ({ text, target }) => {
      if (!current || current.title !== target) throw new Error('Open this conversation first.');
      if (typeof text !== 'string' || !text.trim() || text.length > 500)
        throw new Error('Send between 1 and 500 characters.');
      const { peer, key } = current;
      const unread =
        peer &&
        ![...io.sockets.sockets.values()].some(
          (s) => s.data.name === peer && s.data.current?.key === key,
        );
      io.to(key).emit('message', db.send(me, key, text.trim(), !!unread));
      if (unread) refresh(peer);
    });
    handle('typing', 24, ({ active, target }) => {
      if (current && target === current.title)
        socket.to(current.key).emit('typing', { name: me, active: active === true });
    });
    socket.on('disconnect', () => {
      if (current && !current.peer) io.to(current.key).emit('notice', me + ' left');
      if (online.get(me) > 1) online.set(me, online.get(me) - 1);
      else {
        online.delete(me);
        db.run('UPDATE users SET seen=? WHERE name=?', Date.now(), me);
      }
      refresh();
    });
    refresh();
  });
  // A recent timestamp is available even if the process terminates abruptly.
  setInterval(() => {
    for (const name of online.keys()) db.run('UPDATE users SET seen=? WHERE name=?', Date.now(), name);
  }, 60000).unref();
}
