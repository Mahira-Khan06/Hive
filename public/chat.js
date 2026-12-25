const $ = (id) => document.getElementById(id);
const socket = io({ autoConnect: false });
let register = false,
  list,
  target = '#general',
  ready = false;
const writers = new Map();
const drafts = new Map();
const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const status = (u) =>
  u.online
    ? 'Online'
    : 'Last seen ' +
      new Date(u.seen).toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ', ' +
      time(u.seen);

async function auth(path, body) {
  const response = await fetch(
    '/auth/' + path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
$('mode').onclick = () => {
  register = !register;
  $('heading').textContent = register ? 'Create account' : 'Welcome back';
  $('intro').textContent = register
    ? 'Use letters, numbers or underscores for your username.'
    : 'Sign in to your rooms and messages.';
  $('enter').textContent = register ? 'Create account' : 'Sign in';
  $('mode').textContent = register ? 'Already registered? Sign in' : 'New here? Create account';
  $('password').autocomplete = register ? 'new-password' : 'current-password';
  $('error').textContent = '';
};
$('entry').onsubmit = async (e) => {
  e.preventDefault();
  $('enter').disabled = true;
  $('error').textContent = '';
  try {
    await auth(register ? 'register' : 'login', {
      name: $('username').value,
      password: $('password').value,
    });
    $('password').value = '';
    if (register) $('mode').click();
    socket.connect();
  } catch (err) {
    $('error').textContent = err.message;
  } finally {
    $('enter').disabled = false;
  }
};
$('leave').onclick = async () => {
  try {
    await auth('logout', {});
    location.reload();
  } catch {
    notice('Could not sign out. Check your connection and retry.');
  }
};
function clearTyping() {
  for (const timer of writers.values()) clearTimeout(timer);
  writers.clear();
  $('typing').textContent = '';
}
function reset() {
  $('dialog').close();
  $('chat').hidden = true;
  $('join').hidden = false;
  for (const id of ['messages', 'users', 'rooms', 'title', 'detail', 'identity'])
    $(id).replaceChildren();
  $('text').value = '';
  drafts.clear();
  clearTyping();
  target = '#general';
  list = null;
  ready = false;
  menu(false);
}
socket.on('disconnect', (reason) => {
  ready = false;
  if (reason === 'io server disconnect') reset();
  else $('detail').textContent = 'Reconnecting…';
});
socket.on('connect_error', (err) => {
  if (!socket.active) reset();
  $('error').textContent = err.message;
});
function menu(open) {
  $('members').setAttribute('aria-expanded', open);
  $('people').classList.toggle('open', open);
}
$('members').onclick = () => menu(!$('people').classList.contains('open'));
function item(id, label, note, online = false) {
  const b = document.createElement('button');
  b.textContent = label;
  b.classList.toggle('selected', target === id);
  if (note) {
    const sub = document.createElement('span');
    sub.textContent = note;
    sub.classList.toggle('online', online);
    b.append(sub);
  }
  b.onclick = () => openChat(id);
  return b;
}
function render() {
  const { me, rooms, people, unread } = list;
  $('identity').textContent = '@' + me;
  $('rooms').replaceChildren(
    ...rooms.map((r) => item('#' + r.name, '# ' + r.name, r.private ? 'Private' : 'Public')),
  );
  const counts = new Map(unread.map((u) => [u.sender, u.total]));
  people.sort((a, b) => (counts.get(b.name) || 0) - (counts.get(a.name) || 0) || b.online - a.online);
  $('users').replaceChildren(
    ...people.map((u) =>
      item(
        '@' + u.name,
        u.name + (counts.has(u.name) ? ' · ' + counts.get(u.name) + ' new' : ''),
        status(u),
        u.online,
      ),
    ),
  );
  if (!people.length) $('users').textContent = 'Other accounts will appear here.';
  $('members').textContent = unread.length ? 'Chats •' : 'Chats';
  const room = rooms.find((r) => '#' + r.name === target);
  const peer = people.find((u) => '@' + u.name === target);
  $('actions').hidden = !(room?.private && room.owner === me);
  $('title').textContent = target;
  $('detail').textContent = peer
    ? status(peer)
    : room?.private
      ? 'Private · owner @' + room.owner
      : 'Public room';
}
socket.on('directory', (data) => {
  const first = !list;
  if (list && list.me !== data.me) reset();
  list = data;
  $('join').hidden = true;
  $('chat').hidden = false;
  render();
  if (first || (!ready && !opening)) openChat(target);
});
function line(cls, parts) {
  const row = document.createElement('div');
  row.className = cls;
  for (const [name, text] of parts) {
    const span = document.createElement('span');
    span.className = name;
    span.textContent = text;
    row.append(span);
  }
  const log = $('messages');
  log.append(row);
  if (log.childElementCount > 300) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function message(m) {
  if (list)
    line(m.sender === list.me ? 'msg me' : 'msg', [
      ['who', m.sender],
      ['time', time(m.at)],
      ['body', m.body],
    ]);
}
function notice(text) {
  line('sys', [['', text]]);
}
socket.on('message', message);
socket.on('notice', notice);
let opening = false;
async function request(event, data) {
  if (!socket.connected) throw new Error('Reconnecting…');
  const reply = await socket.timeout(6000).emitWithAck(event, data);
  if (reply.error) throw new Error(reply.error);
  return reply;
}
async function openChat(id) {
  if (opening) return;
  opening = true;
  menu(false);
  try {
    const result = await request('open', { target: id });
    drafts.set(target, $('text').value);
    target = result.target;
    $('text').value = drafts.get(target) || '';
    clearTyping();
    $('messages').replaceChildren();
    result.history.forEach(message);
    ready = true;
    render();
  } catch (err) {
    notice(err.message);
  } finally {
    opening = false;
  }
}
$('send').onsubmit = async (e) => {
  e.preventDefault();
  const text = $('text').value,
    id = target;
  if (!ready || opening || !text.trim()) return;
  $('text').value = '';
  socket.emit('typing', { target, active: false });
  try {
    await request('message', { target, text });
  } catch (err) {
    if (id === target && list) {
      notice(err.message);
      if (!$('text').value) $('text').value = text;
    }
  }
  $('text').focus();
};
let lastTyped = 0;
$('text').oninput = () => {
  if (ready && Date.now() - lastTyped > 500) {
    lastTyped = Date.now();
    socket.emit('typing', { target, active: true });
  }
};
socket.on('typing', ({ name, active }) => {
  const update = () =>
    ($('typing').textContent = writers.size ? [...writers.keys()].join(', ') + ' typing…' : '');
  clearTimeout(writers.get(name));
  if (active)
    writers.set(
      name,
      setTimeout(() => {
        writers.delete(name);
        update();
      }, 1800),
    );
  else writers.delete(name);
  update();
});
let inviting = false;
function manage(add) {
  inviting = add;
  $('manage').reset();
  $('prompt').textContent = add ? 'Add member' : 'New room';
  $('field').textContent = add ? 'Registered username' : 'Room name';
  $('lock').hidden = add;
  $('hint').textContent = add
    ? 'This account will see recent messages in ' + target + '.'
    : 'Public rooms are open to every registered user.';
  $('save').textContent = add ? 'Add' : 'Create';
  $('problem').textContent = '';
  $('dialog').showModal();
}
$('newRoom').onclick = () => manage(false);
$('invite').onclick = () => manage(true);
$('cancel').onclick = () => $('dialog').close();
$('manage').onsubmit = async (e) => {
  e.preventDefault();
  const name = $('room').value.trim();
  $('save').disabled = true;
  try {
    if (inviting) {
      await request('invite', { room: target, name });
      notice('@' + name + ' has access to this room.');
    } else {
      await request('create', { name: name.toLowerCase(), private: $('private').checked });
      await openChat('#' + name.toLowerCase());
    }
    $('dialog').close();
  } catch (err) {
    $('problem').textContent = err.message;
  } finally {
    $('save').disabled = false;
  }
};
auth('me')
  .then((data) => {
    if (data.name) socket.connect();
  })
  .catch(() => {
    $('error').textContent = 'Could not reach Hive.';
  });
