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
app.get('/auth/callback/:provider', (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  return authHandler.handleOAuthCallback(req, res, provider);
});
app.all('/api/accounts', (req, res) => accountsHandler(req, res));
app.all('/api/chat', (req, res) => chatHandler(req, res));
app.all('/api/system', (req, res) => systemHandler(req, res));
app.all('/api/maps', (req, res) => mapsHandler(req, res));
app.all('/api/ping', (req, res) => scienceHandler(req, res));
app.all('/api/astronomy', (req, res) => scienceHandler(req, res));
app.all('/api/weather', (req, res) => scienceHandler(req, res));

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

app.use('/lib', express.static(path.join(__dirname, 'lib'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.test.js')) {
      res.statusCode = 404;
    }
  },
}));
app.use('/modules', express.static(path.join(__dirname, 'modules')));
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build')));
app.use('/vendor/three-jsm', express.static(path.join(__dirname, 'node_modules/three/examples/jsm')));
app.use('/vendor/world-atlas', express.static(path.join(__dirname, 'node_modules/world-atlas')));
app.use('/vendor/topojson-client', express.static(path.join(__dirname, 'node_modules/topojson-client/dist')));

app.listen(PORT, HOST, () => {
  console.log(`NEXUS-ORION listening on http://${HOST}:${PORT}`);
});
