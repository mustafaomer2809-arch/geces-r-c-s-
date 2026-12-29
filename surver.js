const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT) || 10000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, players: Object.keys(players).length });
});

const players = {};

io.on('connection', (socket) => {
  players[socket.id] = {
    id: socket.id,
    name: `Sürücü-${socket.id.slice(0, 4)}`,
    model: 'sedan',
    color: '#38bdf8',
    mode: 'free',
    x: 0,
    y: 0,
    z: 35,
    yaw: Math.PI,
    steerAngle: 0,
    speed: 0,
    headlightsOn: true,
    updatedAt: Date.now()
  };

  socket.emit('init', {
    id: socket.id,
    players
  });

  socket.broadcast.emit('playerJoined', players[socket.id]);

  socket.on('playerProfile', (profile = {}) => {
    const p = players[socket.id];
    if (!p) return;
    if (typeof profile.name === 'string') {
      p.name = profile.name.trim().slice(0, 18) || p.name;
    }
    if (typeof profile.model === 'string') {
      p.model = profile.model;
    }
    if (typeof profile.color === 'string') {
      p.color = profile.color;
    }
    if (typeof profile.mode === 'string') {
      p.mode = profile.mode;
    }
    socket.broadcast.emit('playerUpdated', p);
  });

  socket.on('playerState', (data = {}) => {
    const p = players[socket.id];
    if (!p) return;

    if (typeof data.x === 'number' && Number.isFinite(data.x)) {
      p.x = Math.max(-95, Math.min(95, data.x));
    }
    if (typeof data.y === 'number' && Number.isFinite(data.y)) {
      p.y = Math.max(-5, Math.min(20, data.y));
    }
    if (typeof data.z === 'number' && Number.isFinite(data.z)) {
      p.z = Math.max(-410, Math.min(130, data.z));
    }
    if (typeof data.yaw === 'number' && Number.isFinite(data.yaw)) {
      p.yaw = data.yaw;
    }
    if (typeof data.steerAngle === 'number' && Number.isFinite(data.steerAngle)) {
      p.steerAngle = data.steerAngle;
    }
    if (typeof data.speed === 'number' && Number.isFinite(data.speed)) {
      p.speed = data.speed;
    }
    if (typeof data.headlightsOn === 'boolean') {
      p.headlightsOn = data.headlightsOn;
    }
    if (typeof data.mode === 'string') {
      p.mode = data.mode;
    }
    p.updatedAt = Date.now();

    socket.broadcast.emit('playerState', p);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    socket.broadcast.emit('playerLeft', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Gece Surucusu 3D Online sunucusu http://0.0.0.0:${PORT} adresinde calisiyor.`);
});
