const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { isAuthorized, getAccessCode } = require('./auth');

const ROOT_DIR = path.resolve(__dirname, '..');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), 'nexus-orion-data') : path.join(ROOT_DIR, '.data');
const STATE_FILE = path.join(DATA_DIR, 'nexus-state.json');

const ESSENTIAL_FILES = [
  'index.html',
  'styles.css',
  'app.js',
  'server.js',
  'api/chat.js',
  'api/auth.js',
  'api/accounts.js',
  'api/system.js',
  'api/maps.js',
  'api/science.js',
  'api/arvion.js',
  'api/music.js',
  'api/flock.js',
  'lib/orionCore.js',
  'lib/stateObserver.js',
  'lib/nexusTelemetry.js',
  'lib/accountsCore.js',
  'lib/graphicsCore.js',
  'lib/voiceCore.js',
  'lib/arvionCore.js',
  'lib/musicCore.js',
  'lib/flockCore.js',
  'modules/earthGlobe.js',
  'modules/minePc.js',
  'modules/accountsUi.js',
  'modules/skills.js',
  'modules/systemManager.js',
  'modules/mapsView.js',
  'modules/solarSystem.js',
  'modules/mahoraga.js',
  'modules/nexusExtras.js',
  'modules/arvionPanel.js',
  'modules/musicHub.js',
  'modules/flockUi.js',
  'manifest.webmanifest',
  'sw.js',
];

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function checkIntegrity() {
  const files = ESSENTIAL_FILES.map((rel) => {
    const full = path.join(ROOT_DIR, rel);
    const exists = fs.existsSync(full);
    let size = 0;
    if (exists) {
      try {
        size = fs.statSync(full).size;
      } catch {
        size = 0;
      }
    }
    return { file: rel, exists, size };
  });

  const missing = files.filter((f) => !f.exists).map((f) => f.file);
  return {
    ok: missing.length === 0,
    totalChecked: files.length,
    missing,
    files,
  };
}

function readPersistedState() {
  try {
    if (!fs.existsSync(STATE_FILE)) return null;
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writePersistedState(payload) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(payload, null, 2), 'utf8');
}

function isUsableSecret(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length < 10) return false;
  if (/^(MY_GEMINI_API_KEY|YOUR_|TODO|PLACEHOLDER|REPLACE_ME)/i.test(trimmed)) return false;
  return true;
}

module.exports = async function handler(req, res) {
  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'Autenticação necessária para acessar diagnósticos e armazenamento do servidor.' });
  }

  const url = new URL(req.url, 'http://localhost');
  const action = url.searchParams.get('action') || 'diagnostics';

  if (req.method === 'GET' && action === 'state') {
    const saved = readPersistedState();
    return sendJson(res, 200, {
      ok: true,
      hasServerState: Boolean(saved),
      storageMode: IS_SERVERLESS ? 'ephemeral-tmp' : 'persistent-disk',
      state: saved,
    });
  }

  if (req.method === 'POST' && action === 'state') {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return sendJson(res, 400, { error: 'JSON inválido.' });
      }
    }
    if (!body || typeof body !== 'object') {
      return sendJson(res, 400, { error: 'Payload inválido.' });
    }
    try {
      const sanitized = {
        updatedAt: Date.now(),
        memory: Array.isArray(body.memory) ? body.memory.slice(0, 100) : [],
        projects: Array.isArray(body.projects) ? body.projects.slice(0, 100) : [],
        missions: Array.isArray(body.missions) ? body.missions.slice(0, 100) : [],
        archive: Array.isArray(body.archive) ? body.archive.slice(0, 150) : [],
        cards: Array.isArray(body.cards) ? body.cards.slice(0, 200) : [],
        flows: Array.isArray(body.flows) ? body.flows.slice(0, 40) : [],
        constellation: body.constellation || null,
        hudConfig: body.hudConfig || null,
        graphicsConfig: body.graphicsConfig || null,
        valkyrieConfig: body.valkyrieConfig || null,
        photoStyleConfig: body.photoStyleConfig || null,
        voiceConfig: body.voiceConfig || null,
        creatorPhoto: typeof body.creatorPhoto === 'string' && body.creatorPhoto.length < 4_500_000 ? body.creatorPhoto : '',
      };
      writePersistedState(sanitized);
      return sendJson(res, 200, {
        ok: true,
        updatedAt: sanitized.updatedAt,
        storageMode: IS_SERVERLESS ? 'ephemeral-tmp' : 'persistent-disk',
      });
    } catch {
      return sendJson(res, 500, { error: 'Não foi possível salvar estado no armazenamento do servidor.' });
    }
  }

  if (req.method === 'GET') {
    const integrity = checkIntegrity();
    const geminiConfigured = ['GEMINI_API_KEY', 'GOOGLE_API_KEY', 'API_KEY'].some((k) => isUsableSecret(process.env[k]));
    const openaiConfigured = isUsableSecret(process.env.OPENAI_API_KEY) && Boolean(process.env.OPENAI_MODEL && process.env.OPENAI_MODEL.trim());
    const activeModel = geminiConfigured
      ? (process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen')
      : (openaiConfigured ? process.env.OPENAI_MODEL.trim() : null);

    return sendJson(res, 200, {
      ok: true,
      version: '2.3.0',
      engine: 'NEXUS-ORION Core',
      checkedAt: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
      authConfigured: Boolean(getAccessCode()),
      providers: {
        gemini: geminiConfigured,
        openai: openaiConfigured,
        anyConfigured: geminiConfigured || openaiConfigured,
        activeModel,
      },
      storageMode: IS_SERVERLESS ? 'ephemeral-tmp' : 'persistent-disk',
      serverStorageAvailable: true,
      hasPersistedState: fs.existsSync(STATE_FILE),
      integrity,
    });
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Método não permitido.' });
};
