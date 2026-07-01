// server/index.js
require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const crypto = require('crypto');

const app = express();
app.use(cors());

// Render needs a health endpoint so it knows the service is alive.
app.get('/health', (req, res) => res.json({ ok: true }));

// Socket.io must attach to the raw http server, not the express app.
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// --- In-memory state (fine for this brief; swap for lowdb later if time allows) ---
const MAX_HISTORY = 100;
const MAX_MSG_LEN = 500;
const messages = [];          // [{ id, user, text, ts }]
const users = new Map();      // socket.id -> username

io.on('connection', (socket) => {
  // 1) User joins with a username
  socket.on('join', (username) => {
    const name = String(username || '').trim().slice(0, 24);
    if (!name) return;                         // validation: never trust the client
    users.set(socket.id, name);

    socket.emit('history', messages);          // send past messages to just this user
    io.emit('users', users.size);              // update online count for everyone
    socket.broadcast.emit('system', `${name} joined`);
  });

  // 2) User sends a message
  socket.on('message', (payload) => {
    const user = users.get(socket.id);
    if (!user) return;                         // must have joined first
    const text = String(payload?.text || '').trim().slice(0, MAX_MSG_LEN);
    if (!text) return;                         // reject empty/whitespace

    const msg = { id: crypto.randomUUID(), user, text, ts: Date.now() };
    messages.push(msg);
    if (messages.length > MAX_HISTORY) messages.shift();
    io.emit('message', msg);                   // broadcast to EVERYONE incl. sender
  });

  // 3) Typing indicators (broadcast = everyone except sender)
  socket.on('typing', () => {
    const user = users.get(socket.id);
    if (user) socket.broadcast.emit('typing', user);
  });
  socket.on('stopTyping', () => socket.broadcast.emit('stopTyping'));

  // 4) Cleanup on disconnect
  socket.on('disconnect', () => {
    const name = users.get(socket.id);
    if (name) {
      users.delete(socket.id);
      io.emit('users', users.size);
      socket.broadcast.emit('system', `${name} left`);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server on :${PORT}`));
