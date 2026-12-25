import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import fs from 'node:fs';
import { openChat } from './database.js';
import { accounts } from './auth.js';
import { attachChat } from './socketHandlers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const host = process.env.HOST || '127.0.0.1';
const origins = new Set(
  (process.env.CORS_ORIGIN || `http://localhost:${PORT},http://127.0.0.1:${PORT}`)
    .split(',')
    .map((value) => new URL(value.trim()).origin),
);
const hosts = new Set([...origins].map((origin) => new URL(origin).host));
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  if (!hosts.has(req.headers.host)) return res.sendStatus(403);
  res.set({
    'Content-Security-Policy':
      "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  next();
});
app.use(express.static(path.join(here, '..', 'public')));

const data = process.env.HIVE_DATA || path.join(os.homedir(), '.hive-chat');
fs.mkdirSync(data, { recursive: true, mode: 0o700 });
const db = openChat(path.join(data, 'hive.sqlite'));

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  maxHttpBufferSize: 10_000, // refuse huge payloads
  cors: { origin: [...origins] },
  allowRequest(req, done) {
    // Same-origin HTTP polling may omit Origin. Browser WebSockets send it.
    const { origin, host, upgrade } = req.headers;
    const allowed = origin
      ? origins.has(origin)
      : !upgrade && req.headers['sec-fetch-site'] !== 'cross-site';
    done(null, hosts.has(host) && allowed);
  },
});
const lookup = accounts(app, io, db, origins);
attachChat(io, db, lookup);

httpServer.listen(PORT, host, () => console.log(`Chat running at http://${host}:${PORT}`));
