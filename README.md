# Realtime Chat (Socket.IO)

Multi-room chat with live messages, online-user lists, typing indicators and message history, built on **Node.js**, **Express** and **Socket.IO**. The chat rules (usernames, rooms, spam protection) are kept separate from the socket code, so they are unit tested on their own.

![Live Demo](https://hive-production-d1da5d58.up.railway.app)

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)

## Features

- **Rooms:** join any room by name; switching rooms leaves the previous one automatically
- **Live presence:** everyone sees who is online in the room, updated as people join, leave or disconnect
- **Typing indicators:** "Ada is typing..." shown to the others in the room
- **Message history:** newcomers receive the last 50 messages, and history **survives server restarts** (saved as JSON Lines)
- **Spam protection:** each connection is limited to 5 messages per 3 seconds
- **Input validation:** usernames, room names and message length are checked on the server, because socket payloads can never be trusted
- **XSS-safe client:** messages are rendered with `textContent`, never `innerHTML`
- **Browser UI included:** a simple responsive page served from `public/`

## Quick start

**Requirements:** Node.js 20.12 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # runs the chat-rule tests
```

Open **http://localhost:3000** in two browser tabs, join the same room with different usernames, and start chatting.

| Script | What it does |
|--------|--------------|
| `npm start` | Start the server |
| `npm run dev` | Start with auto-restart on file changes |
| `npm test` | Run the tests |

Set `PORT` to change the port (default `3000`).

## How it works

```
Browser  <--- WebSocket --->  socketHandlers.js  --->  ChatManager  --->  messageStore
 (public/index.html)          (events in / out)        (all the rules)      (memory or JSONL file)
```

| File | Responsibility |
|------|----------------|
| `src/server.js` | Express + HTTP server, attaches Socket.IO, serves the UI |
| `src/socketHandlers.js` | Translates Socket.IO events into calls on `ChatManager` and broadcasts the results |
| `src/ChatManager.js` | **All the chat rules**: join/leave, unique usernames per room, validation, rate limiting, history. Knows nothing about sockets |
| `src/messageStore.js` | Stores messages: in memory, or in a `.jsonl` file so history survives restarts |
| `public/index.html` | The chat interface |
| `tests/chat.test.js` | Tests for the rules and the message store |

### Socket events

**Client to server** (each uses an acknowledgement callback to report success or an error code):

| Event | Payload | Result |
|-------|---------|--------|
| `join` | `{ room, username }` | `{ ok, room, users, history }` or `{ ok: false, code, message }` |
| `message` | `{ text }` | Delivered to everyone in the room, including the sender |
| `typing` | `{ isTyping }` | Others in the room receive `typing` |
| `leave` | | Others receive `presence` and `system` |

**Server to client:** `message`, `presence` (`{ room, users }`), `typing`, `system`.

**HTTP:** `GET /api/rooms` returns the active rooms and how many users are in each.

### Validation rules

| Field | Rule |
|-------|------|
| Username | 2-20 characters: letters, numbers, underscore. Unique within a room (case-insensitive) |
| Room | 1-30 characters: lowercase letters, numbers, hyphen |
| Message | 1-500 characters after trimming |
| Rate | 5 messages per 3 seconds per connection |

Error codes returned to the client: `BAD_USERNAME`, `BAD_ROOM`, `USERNAME_TAKEN`, `NOT_JOINED`, `EMPTY`, `TOO_LONG`, `RATE_LIMIT`.

## Design decisions

- **Rules separated from transport.** `ChatManager` has no Socket.IO code, so behaviour such as "a username can't be reused in the same room" or "the 6th message in 3 seconds is rejected" is tested with plain unit tests and a fake clock.
- **Never trust the client.** Every field is type-checked, so a payload like `{ username: { "$ne": 1 } }` is rejected instead of crashing the server. Socket.IO's `maxHttpBufferSize` also rejects oversized payloads.
- **Cheap persistence.** Messages are appended as one JSON object per line. Appending is fast, and a crash can only damage the last line, which is skipped when loading.
- **Clean disconnect handling.** Closing a tab or losing Wi-Fi triggers `disconnect`, which removes the user and updates everyone's presence list.

## Project structure

```
.
├── public/
│   └── index.html
├── src/
│   ├── server.js
│   ├── socketHandlers.js
│   ├── ChatManager.js
│   └── messageStore.js
├── tests/
│   └── chat.test.js
├── data/                 # created at runtime: messages.jsonl (git-ignored)
└── package.json
```

## What I practised

- Real-time communication with WebSockets and Socket.IO rooms, broadcasts and acknowledgements
- Tracking presence and handling disconnects
- Validating untrusted input and rate limiting per connection
- Separating business rules from the transport layer to keep them testable
- Persisting data with an append-only JSON Lines file
- Preventing XSS when rendering user-generated content
