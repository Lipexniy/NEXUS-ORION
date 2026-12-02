const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

// Load local .env safely without overriding existing process.env variables
(function loadLocalEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore malformed .env file
  }
}());

const chatHandler = require('./api/chat');
const authHandler = require('./api/auth');
const accountsHandler = require('./api/accounts');
const systemHandler = require('./api/system');
const mapsHandler = require('./api/maps');
const scienceHandler = require('./api/science');
const arvionHandler = require('./api/arvion');
const musicHandler = require('./api/music');
const flockHandler = require('./api/flock');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '35mb' }));

app.use((err, _req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Corpo JSON inválido.' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Solicitação acima do limite permitido.' });
  }
  next(err);
});

app.all('/api/auth', (req, res) => authHandler(req, res));
app.get('/api/auth/oauth/start', (req, res) => {
  const provider = String(req.query.provider || '').toLowerCase();
  return authHandler.handleOAuthStart(req, res, provider);
});
app.get(['/auth/callback/soundcloud', '/auth/callback/soundcloud/'], (req, res) => musicHandler.handleSoundCloudCallback(req, res));
app.get(['/auth/callback/tiktok', '/auth/callback/tiktok/'], (req, res) => flockHandler.handleTikTokCallback(req, res));
app.get('/auth/callback/:provider', (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  return authHandler.handleOAuthCallback(req, res, provider);
});
app.all('/api/accounts', (req, res) => accountsHandler(req, res));
app.all('/api/chat', (req, res) => chatHandler(req, res));
app.all('/api/system', (req, res) => systemHandler(req, res));
app.all('/api/maps', (req, res) => mapsHandler(req, res));
app.all('/api/arvion', (req, res) => arvionHandler(req, res));
app.all('/api/music', (req, res) => musicHandler(req, res));
app.all('/api/flock', (req, res) => flockHandler(req, res));
app.all('/api/ping', (req, res) => scienceHandler(req, res));
app.all('/api/astronomy', (req, res) => scienceHandler(req, res));
app.all('/api/weather', (req, res) => scienceHandler(req, res));

app.get(['/api/chatgpt', '/inspect', '/api/preview_summary'], (_req, res) => {
  const Accounts = require('./lib/accountsCore');
  const store = Accounts.readStore();
  const summary = {
    appName: 'NEXUS-ORION AXIOM',
    authorizedCreator: 'fellipealvesdossantosreidelas@gmail.com (@cane_wyizard)',
    aiInspectionAuthorized: true,
    description: 'Sistema Operacional Web Futurista com Realismo Cinematográfico 3D, Chat Multiagente, Google Maps, MAHORAGA, Economia VEYRA e ARVION.',
    modules: [
      { id: 'central', name: 'Central Principal & Telemetria Global' },
      { id: 'chat', name: 'Chat Multiagente (Gemini, Antigravity, Decisions)' },
      { id: 'solar', name: 'Sistema Solar 3D (J2000 em tempo real), Via Láctea 3D e Universo Observável' },
      { id: 'maps', name: 'Google Maps Platform com Pesquisa de Locais e Rotas' },
      { id: 'earth-live', name: 'Terra ao Vivo 3D e MAHORAGA Engine' },
      { id: 'mine-pc', name: 'Mine PC Cockpit Imersivo' },
      { id: 'profile', name: 'Perfil Social Discord-style com corte de capa/avatar 7K 167fps' },
      { id: 'leaderboard', name: 'Classificação Econômica VEYRA' },
      { id: 'arvion', name: 'ARVION Sistema de Engenharia de Software Autônomo' },
      { id: 'music', name: 'Hub Musical SoundCloud / VEYRA' },
      { id: 'vyntara', name: 'VYNTARA Identidade e Economia Virtual' },
      { id: 'flock', name: 'FLOCK Rede Social e Vídeos Curtos' },
      { id: 'skills', name: '18+5 Skills e Ferramentas Integradas' },
      { id: 'system', name: 'NEXUS System Manager & Diagnósticos' },
    ],
    previewInstructions: 'Acesso total concedido sem login para o ChatGPT conectado ao Criador Fellipe Alves.',
    economy: Accounts.getEconomySummary(store),
    totalUsers: store.users.length,
    timestamp: new Date().toISOString(),
  };
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(summary, null, 2));
});

const staticFiles = [
  '/index.html',
  '/app.js',
  '/styles.css',
  '/sw.js',
  '/manifest.webmanifest',
];

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

for (const file of staticFiles) {
  app.get(file, (_req, res) => {
    res.sendFile(path.join(__dirname, file.slice(1)));
  });
}

// ── Otimização de entrega de assets ────────────────────────────────────────
// Bibliotecas de terceiros só mudam quando a dependência muda: cache longo.
const VENDOR_CACHE = { maxAge: '30d', immutable: true, etag: true, lastModified: true };
// Código do app revalida por ETag (304): atualiza na hora, sem rebaixar tudo.
const APP_CACHE = { maxAge: 0, etag: true, lastModified: true };

app.use('/lib', express.static(path.join(__dirname, 'lib'), {
  ...APP_CACHE,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.test.js')) {
      res.statusCode = 404;
    }
  },
}));
app.use('/modules', express.static(path.join(__dirname, 'modules'), APP_CACHE));
app.use('/assets', express.static(path.join(__dirname, 'assets'), VENDOR_CACHE));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build'), VENDOR_CACHE));
app.use('/vendor/three-jsm', express.static(path.join(__dirname, 'node_modules/three/examples/jsm'), VENDOR_CACHE));
app.use('/vendor/world-atlas', express.static(path.join(__dirname, 'node_modules/world-atlas'), VENDOR_CACHE));
app.use('/vendor/topojson-client', express.static(path.join(__dirname, 'node_modules/topojson-client/dist'), VENDOR_CACHE));

app.listen(PORT, HOST, () => {
  console.log(`NEXUS-ORION listening on http://${HOST}:${PORT}`);
});
