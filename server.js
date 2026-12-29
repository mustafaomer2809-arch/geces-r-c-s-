const fs = require('fs');
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT) || 10000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const publicDir = path.join(__dirname, 'public');
const indexCandidates = [
  path.join(publicDir, 'index.html'),
  path.join(__dirname, 'online', 'index.html'),
  path.join(__dirname, 'index.html')
];

function resolveIndexHtml() {
  for (const candidate of indexCandidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

app.use(express.static(publicDir));

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, port: PORT, players: Object.keys(players).length });
});

app.get('*', (req, res) => {
  const htmlPath = resolveIndexHtml();
  if (!htmlPath) return res.status(404).send('index.html bulunamadi');
  return res.sendFile(htmlPath);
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
    z: 0,
    yaw: Math.PI,
    steerAngle: 0,
    speed: 0,
    headlightsOn: true
  };

  socket.emit('init', { id: socket.id, players });
  socket.broadcast.emit('playerJoined', players[socket.id]);

  socket.on('playerProfile', (profile = {}) => {
    const p = players[socket.id];
    if (!p) return;
    if (typeof profile.name === 'string') p.name = profile.name.trim().slice(0, 18) || p.name;
    if (typeof profile.model === 'string') p.model = profile.model;
    if (typeof profile.color === 'string') p.color = profile.color;
    if (typeof profile.mode === 'string') p.mode = profile.mode;
    socket.broadcast.emit('playerUpdated', p);
  });

  socket.on('playerState', (data = {}) => {
    const p = players[socket.id];
    if (!p) return;
    if (typeof data.x === 'number' && Number.isFinite(data.x)) p.x = Math.max(-2500, Math.min(2500, data.x));
    if (typeof data.y === 'number' && Number.isFinite(data.y)) p.y = Math.max(-10, Math.min(50, data.y));
    if (typeof data.z === 'number' && Number.isFinite(data.z)) p.z = Math.max(-2500, Math.min(2500, data.z));
    if (typeof data.yaw === 'number' && Number.isFinite(data.yaw)) p.yaw = data.yaw;
    if (typeof data.steerAngle === 'number' && Number.isFinite(data.steerAngle)) p.steerAngle = data.steerAngle;
    if (typeof data.speed === 'number' && Number.isFinite(data.speed)) p.speed = data.speed;
    if (typeof data.headlightsOn === 'boolean') p.headlightsOn = data.headlightsOn;
    if (typeof data.mode === 'string') p.mode = data.mode;
    socket.broadcast.emit('playerState', p);
  });

  socket.on('disconnect', () => {
    delete players[socket.id];
    socket.broadcast.emit('playerLeft', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Eskisehir 3D Online sunucusu 0.0.0.0:${PORT} portunda aktif.`);
});
