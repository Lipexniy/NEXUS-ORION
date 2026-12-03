const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const Graphics = require('./graphicsCore');

const CREATOR_EMAIL = 'fellipealvesdossantosreidelas@gmail.com';
const CURRENCY_NAME = 'VEYRA';
const CURRENCY_CODE = 'VYR';
const CURRENCY_SYMBOL = 'V';

const DEFAULT_HUD_CONFIG = {
  preset: 'NEXUS',
  accentColor: '#2ac8ff',
  density: 'conforto',
  glassBlur: true,
  fxEnabled: true,
  pulseBars: true,
};

const DEFAULT_VALKYRIE_CONFIG = {
  enabled: true,
  customUrl: '',
  shape: 'square',
  fit: 'cover',
  scale: 100,
  brightness: 100,
  glow: true,
  borderRadius: 14,
};

const DEFAULT_VOICE_CONFIG = {
  voiceEnabled: false,
  rate: 1.0,
  pitch: 1.0,
};

const DEFAULT_USER_PREFERENCES = {
  creatorPhoto: '',
  interfaceMode: 'nexus',
  hudConfig: { ...DEFAULT_HUD_CONFIG },
  graphicsConfig: { ...Graphics.DEFAULT_GRAPHICS_CONFIG },
  valkyrieConfig: { ...DEFAULT_VALKYRIE_CONFIG },
  photoStyleConfig: { ...Graphics.DEFAULT_PHOTO_STYLE },
  voiceConfig: { ...DEFAULT_VOICE_CONFIG },
};

const DEFAULT_FLOCK_COSMETICS = {
  owned: [],
  equipped: {
    avatarDecoration: null,
    profileFrame: null,
    profileEffect: null,
    animatedBanner: null,
    nameplate: null,
    profileTheme: null,
    mascot: null,
    serverDecoration: null,
    badge: null,
    reactionEffect: null,
  },
  favorites: [],
  animationMode: 'all',
};

const ALLOWED_STATUSES = ['online', 'idle', 'dnd', 'invisible'];
const ALLOWED_REGIONS = [
  'BR-Sudeste',
  'BR-Sul',
  'BR-Nordeste',
  'BR-Centro-Oeste',
  'BR-Norte',
  'América do Sul',
  'América do Norte',
  'Europa',
  'Ásia',
  'Oceania',
  'Global',
];
const EMBLEM_SHAPES = ['hex', 'shield', 'crown', 'star', 'orbit'];
const EMBLEM_SYMBOLS = ['nexus', 'crown', 'spark', 'bolt', 'infinity'];
const EMBLEM_ANIMATIONS = ['pulse', 'orbit', 'shimmer', 'none'];

const DEFAULT_CREATOR_EMBLEM = {
  shape: 'hex',
  symbol: 'crown',
  primaryColor: '#2ac8ff',
  secondaryColor: '#7c3aed',
  glow: 85,
  borderStyle: 'luminous',
  animation: 'pulse',
};

function getDataFilePath() {
  if (process.env.NEXUS_ACCOUNTS_FILE) {
    return process.env.NEXUS_ACCOUNTS_FILE;
  }
  const rootDir = path.resolve(__dirname, '..');
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const dataDir = isServerless ? path.join(os.tmpdir(), 'nexus-orion-data') : path.join(rootDir, '.data');
  return path.join(dataDir, 'nexus-accounts.json');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  const e = normalizeEmail(email);
  return e.length >= 5 && e.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 24);
}

function isValidUsername(username) {
  return /^[a-z0-9][a-z0-9._-]{2,23}$/.test(String(username || ''));
}

function sanitizeText(val, maxLen = 120) {
  return String(val ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultilineText(val, maxLen = 400) {
  return String(val ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isSafeImageDataUrl(url, maxChars = 12_000_000) {
  if (!url) return true;
  if (typeof url === 'object' && url !== null) {
    return isSafeImageDataUrl(url.url, maxChars);
  }
  if (typeof url !== 'string' || url.length > maxChars) return false;
  return /^data:(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime));base64,[A-Za-z0-9+/]+={0,2}$/.test(url);
}

function hashPassword(password) {
  const pwd = String(password || '');
  if (pwd.length < 6 || pwd.length > 128) {
    throw new Error('A senha deve ter entre 6 e 128 caracteres.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pwd, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.startsWith('scrypt:')) return false;
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(String(password || ''), salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function ensureEconomy(store) {
  if (!store || typeof store !== 'object') return { systemReserve: 0, history: [], updatedAt: null, updatedBy: null };
  if (!store.economy || typeof store.economy !== 'object') {
    store.economy = { systemReserve: 0, history: [], updatedAt: null, updatedBy: null };
  }
  const reserveRaw = Number(store.economy.systemReserve ?? 0);
  store.economy.systemReserve = Number.isFinite(reserveRaw) && reserveRaw >= 0
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(reserveRaw))
    : 0;
  if (!Array.isArray(store.economy.history)) store.economy.history = [];
  return store.economy;
}

function readStore(filePath = getDataFilePath()) {
  try {
    if (!fs.existsSync(filePath)) {
      return {
        users: [],
        verificationRequests: [],
        economy: { systemReserve: 0, history: [], updatedAt: null, updatedBy: null },
      };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    const store = {
      users: Array.isArray(parsed?.users) ? parsed.users : [],
      verificationRequests: Array.isArray(parsed?.verificationRequests) ? parsed.verificationRequests : [],
      economy: parsed?.economy && typeof parsed.economy === 'object' ? parsed.economy : { systemReserve: 0, history: [], updatedAt: null, updatedBy: null },
    };
    ensureEconomy(store);
    return store;
  } catch {
    return {
      users: [],
      verificationRequests: [],
      economy: { systemReserve: 0, history: [], updatedAt: null, updatedBy: null },
    };
  }
}

function writeStore(store, filePath = getDataFilePath()) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function isVerifiedCreatorUser(user) {
  if (!user) return false;
  return (
    user.role === 'creator'
    && normalizeEmail(user.email) === CREATOR_EMAIL
    && user.emailVerified === true
  );
}

function enforceRoleIntegrity(user) {
  const copy = { ...user };
  const verifiedCreator = normalizeEmail(copy.email) === CREATOR_EMAIL && copy.emailVerified === true;
  if (verifiedCreator) {
    copy.role = 'creator';
    copy.verified = true;
    if (!Array.isArray(copy.badges)) copy.badges = [];
    if (!copy.badges.includes('criador')) copy.badges.unshift('criador');
    if (!copy.badges.includes('verified')) copy.badges.push('verified');
    if (!copy.creatorEmblem || typeof copy.creatorEmblem !== 'object') {
      copy.creatorEmblem = { ...DEFAULT_CREATOR_EMBLEM };
    }
  } else {
    if (copy.role === 'creator') copy.role = 'member';
    if (Array.isArray(copy.badges)) {
      copy.badges = copy.badges.filter((b) => b !== 'criador');
    } else {
      copy.badges = [];
    }
    copy.creatorEmblem = null;
    if (!copy.verified && copy.badges.includes('verified')) {
      copy.badges = copy.badges.filter((b) => b !== 'verified');
    }
  }
  return copy;
}

function sanitizeColorHex(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function sanitizeCreatorEmblem(patch, current = DEFAULT_CREATOR_EMBLEM) {
  const cur = { ...DEFAULT_CREATOR_EMBLEM, ...(current || {}) };
  const shape = EMBLEM_SHAPES.includes(patch?.shape) ? patch.shape : cur.shape;
  const symbol = EMBLEM_SYMBOLS.includes(patch?.symbol) ? patch.symbol : cur.symbol;
  const animation = EMBLEM_ANIMATIONS.includes(patch?.animation) ? patch.animation : cur.animation;
  const borderStyle = ['luminous', 'chrome', 'neon', 'obsidian'].includes(patch?.borderStyle)
    ? patch.borderStyle
    : cur.borderStyle;
  const glowRaw = Number(patch?.glow ?? cur.glow);
  const glow = Number.isFinite(glowRaw) ? Math.max(0, Math.min(100, Math.round(glowRaw))) : cur.glow;

  return {
    shape,
    symbol,
    primaryColor: sanitizeColorHex(patch?.primaryColor, cur.primaryColor),
    secondaryColor: sanitizeColorHex(patch?.secondaryColor, cur.secondaryColor),
    glow,
    borderStyle,
    animation,
  };
}

function sanitizeHudConfig(patch = {}, current = DEFAULT_HUD_CONFIG) {
  const cur = { ...DEFAULT_HUD_CONFIG, ...(current && typeof current === 'object' ? current : {}) };
  const p = patch && typeof patch === 'object' ? patch : {};
  const preset = ['NEXUS', 'ORION', 'STEALTH', 'SOLAR', 'CUSTOM'].includes(String(p.preset || '').toUpperCase())
    ? String(p.preset).toUpperCase()
    : cur.preset;
  const density = ['compacto', 'conforto'].includes(p.density) ? p.density : cur.density;
  return {
    preset,
    accentColor: sanitizeColorHex(p.accentColor, cur.accentColor),
    density,
    glassBlur: p.glassBlur !== undefined ? Boolean(p.glassBlur) : cur.glassBlur !== false,
    fxEnabled: p.fxEnabled !== undefined ? Boolean(p.fxEnabled) : cur.fxEnabled !== false,
    pulseBars: p.pulseBars !== undefined ? Boolean(p.pulseBars) : cur.pulseBars !== false,
  };
}

function sanitizeValkyrieConfig(patch = {}, current = DEFAULT_VALKYRIE_CONFIG) {
  const cur = { ...DEFAULT_VALKYRIE_CONFIG, ...(current && typeof current === 'object' ? current : {}) };
  const p = patch && typeof patch === 'object' ? patch : {};
  let customUrl = cur.customUrl || '';
  if (p.customUrl !== undefined) {
    if (p.customUrl === '' || p.customUrl === null) customUrl = '';
    else if (typeof p.customUrl === 'string' && (p.customUrl.startsWith('/public/') || isSafeImageDataUrl(p.customUrl))) {
      customUrl = p.customUrl;
    }
  }
  const shape = ['square', 'circle', 'banner', 'portrait'].includes(p.shape) ? p.shape : cur.shape;
  const fit = ['cover', 'contain', 'fill'].includes(p.fit) ? p.fit : cur.fit;
  const scaleRaw = Number(p.scale ?? cur.scale);
  const scale = Number.isFinite(scaleRaw) ? Math.max(50, Math.min(260, Math.round(scaleRaw))) : cur.scale;
  const brightRaw = Number(p.brightness ?? cur.brightness);
  const brightness = Number.isFinite(brightRaw) ? Math.max(50, Math.min(180, Math.round(brightRaw))) : cur.brightness;
  const radiusRaw = Number(p.borderRadius ?? cur.borderRadius);
  const borderRadius = Number.isFinite(radiusRaw) ? Math.max(0, Math.min(50, Math.round(radiusRaw))) : cur.borderRadius;
  return {
    enabled: p.enabled !== undefined ? Boolean(p.enabled) : cur.enabled !== false,
    customUrl,
    shape,
    fit,
    scale,
    brightness,
    glow: p.glow !== undefined ? Boolean(p.glow) : cur.glow !== false,
    borderRadius,
  };
}

function sanitizeVoiceConfig(patch = {}, current = DEFAULT_VOICE_CONFIG) {
  const cur = { ...DEFAULT_VOICE_CONFIG, ...(current && typeof current === 'object' ? current : {}) };
  const p = patch && typeof patch === 'object' ? patch : {};
  const rateRaw = Number(p.rate ?? cur.rate);
  const pitchRaw = Number(p.pitch ?? cur.pitch);
  return {
    voiceEnabled: p.voiceEnabled !== undefined ? Boolean(p.voiceEnabled) : Boolean(cur.voiceEnabled),
    rate: Number.isFinite(rateRaw) ? Number(Math.max(0.6, Math.min(1.8, rateRaw)).toFixed(2)) : cur.rate,
    pitch: Number.isFinite(pitchRaw) ? Number(Math.max(0.6, Math.min(1.6, pitchRaw)).toFixed(2)) : cur.pitch,
  };
}

function sanitizePreferences(patch = {}, current = DEFAULT_USER_PREFERENCES) {
  const cur = current && typeof current === 'object' ? current : DEFAULT_USER_PREFERENCES;
  const p = patch && typeof patch === 'object' ? patch : {};
  let creatorPhoto = typeof cur.creatorPhoto === 'string' ? cur.creatorPhoto : '';
  if (p.creatorPhoto !== undefined) {
    if (p.creatorPhoto === '' || p.creatorPhoto === null) creatorPhoto = '';
    else if (typeof p.creatorPhoto === 'string' && (p.creatorPhoto.startsWith('/public/') || isSafeImageDataUrl(p.creatorPhoto))) {
      creatorPhoto = p.creatorPhoto;
    }
  }
  const interfaceMode = p.interfaceMode === 'flock'
    ? 'flock'
    : (p.interfaceMode === 'nexus' ? 'nexus' : (cur.interfaceMode === 'flock' ? 'flock' : 'nexus'));

  return {
    creatorPhoto,
    interfaceMode,
    hudConfig: sanitizeHudConfig(p.hudConfig, cur.hudConfig),
    graphicsConfig: Graphics.normalizeGraphicsConfig({ ...(cur.graphicsConfig || {}), ...(p.graphicsConfig || {}) }),
    valkyrieConfig: sanitizeValkyrieConfig(p.valkyrieConfig, cur.valkyrieConfig),
    photoStyleConfig: Graphics.normalizePhotoStyle({ ...(cur.photoStyleConfig || {}), ...(p.photoStyleConfig || {}) }),
    voiceConfig: sanitizeVoiceConfig(p.voiceConfig, cur.voiceConfig),
  };
}

function sanitizeFlockCosmetics(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const owned = Array.isArray(src.owned)
    ? [...new Set(src.owned.map((id) => sanitizeText(id, 64)).filter(Boolean))]
    : [];
  const favorites = Array.isArray(src.favorites)
    ? [...new Set(src.favorites.map((id) => sanitizeText(id, 64)).filter(Boolean))]
    : [];
  const eq = src.equipped && typeof src.equipped === 'object' ? src.equipped : {};
  const slots = Object.keys(DEFAULT_FLOCK_COSMETICS.equipped);
  const equipped = {};
  for (const slot of slots) {
    const val = eq[slot] ? sanitizeText(eq[slot], 64) : null;
    equipped[slot] = val && (owned.length === 0 || owned.includes(val)) ? val : null;
  }
  const animationMode = ['all', 'reduced', 'off'].includes(src.animationMode) ? src.animationMode : 'all';
  return { owned, equipped, favorites, animationMode };
}

function ensureUserVeyra(user) {
  if (!user.veyra || typeof user.veyra !== 'object') {
    user.veyra = { balance: 0, ledger: [] };
  }
  const bal = Number(user.veyra.balance ?? 0);
  user.veyra.balance = Number.isFinite(bal) && bal >= 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(bal)) : 0;
  if (!Array.isArray(user.veyra.ledger)) user.veyra.ledger = [];
  return user.veyra;
}

function parseExactIntegerAmount(rawValue, { allowZero = false } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return { ok: false, error: 'Informe uma quantidade válida de VEYRA.' };
  }
  const str = String(rawValue).trim();
  if (!/^\d+$/.test(str)) {
    return { ok: false, error: 'Use apenas números inteiros não negativos para a quantidade de VEYRA.' };
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || (!allowZero && num <= 0) || num < 0) {
    return {
      ok: false,
      error: allowZero
        ? `Quantidade de VEYRA inválida (use um inteiro entre 0 e ${Number.MAX_SAFE_INTEGER.toLocaleString('pt-BR')}).`
        : `Quantidade de VEYRA inválida (use um inteiro positivo até ${Number.MAX_SAFE_INTEGER.toLocaleString('pt-BR')}).`,
    };
  }
  return { ok: true, value: num };
}

function creditVeyra(user, amount, reason, idempotencyKey) {
  const numericAmount = Math.round(Number(amount || 0));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 50_000) {
    return { credited: false, reason: 'Quantidade de VEYRA inválida.' };
  }
  const veyra = ensureUserVeyra(user);
  if (idempotencyKey && veyra.ledger.some((tx) => tx.idempotencyKey === idempotencyKey)) {
    return { credited: false, duplicate: true, balance: veyra.balance };
  }
  veyra.balance = Math.max(0, Number(veyra.balance || 0) + numericAmount);
  veyra.ledger.unshift({
    id: `tx_${crypto.randomBytes(6).toString('hex')}`,
    type: 'credit',
    amount: numericAmount,
    balanceAfter: veyra.balance,
    currency: CURRENCY_CODE,
    reason: sanitizeText(reason, 140),
    idempotencyKey: idempotencyKey || null,
    at: Date.now(),
  });
  veyra.ledger = veyra.ledger.slice(0, 60);
  return { credited: true, balance: veyra.balance };
}

function spendVeyra(user, amount, reason, idempotencyKey) {
  const numericAmount = Math.round(Number(amount || 0));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { success: false, reason: 'Quantidade de VEYRA inválida.' };
  }
  const veyra = ensureUserVeyra(user);
  if (veyra.balance < numericAmount) {
    return { success: false, reason: 'Saldo insuficiente de VEYRA.' };
  }
  if (idempotencyKey && veyra.ledger.some((tx) => tx.idempotencyKey === idempotencyKey)) {
    return { success: false, duplicate: true, balance: veyra.balance };
  }
  veyra.balance = Math.max(0, Number(veyra.balance || 0) - numericAmount);
  veyra.ledger.unshift({
    id: `tx_${crypto.randomBytes(6).toString('hex')}`,
    type: 'debit',
    amount: -numericAmount,
    balanceAfter: veyra.balance,
    currency: CURRENCY_CODE,
    reason: sanitizeText(reason, 140),
    idempotencyKey: idempotencyKey || null,
    at: Date.now(),
  });
  veyra.ledger = veyra.ledger.slice(0, 60);
  return { success: true, balance: veyra.balance };
}

function getEconomySummary(store) {
  const economy = ensureEconomy(store);
  const users = Array.isArray(store?.users) ? store.users : [];
  let totalCirculating = 0;
  for (const u of users) {
    totalCirculating += Math.max(0, Math.round(Number(u?.veyra?.balance || 0)));
  }
  return {
    currencyName: CURRENCY_NAME,
    currencyCode: CURRENCY_CODE,
    currencySymbol: CURRENCY_SYMBOL,
    systemReserve: economy.systemReserve,
    totalCirculating,
    totalPlayers: users.length,
    updatedAt: economy.updatedAt || null,
    updatedBy: economy.updatedBy || null,
    history: economy.history.slice(0, 40),
  };
}

function findUserByIdentifier(store, identifier) {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  const users = Array.isArray(store?.users) ? store.users : [];
  const exactId = users.find((u) => u.id === raw);
  if (exactId) return exactId;
  const cleanHandle = normalizeUsername(raw.replace(/^@/, ''));
  if (!cleanHandle) return null;
  return users.find((u) => u.username === cleanHandle) || null;
}

function searchPlayers(store, query = '', options = {}) {
  const users = Array.isArray(store?.users) ? store.users : [];
  const qRaw = String(query || '').trim().toLowerCase();
  const qNoAt = qRaw.replace(/^@/, '');
  const limit = Math.max(1, Math.min(50, Number(options.limit || 20)));
  const excludeUserId = options.excludeUserId || null;

  const filtered = users
    .map((u) => enforceRoleIntegrity(u))
    .filter((u) => !excludeUserId || u.id !== excludeUserId)
    .filter((u) => {
      if (!qRaw) return true;
      const idMatch = String(u.id || '').toLowerCase().includes(qRaw);
      const userMatch = String(u.username || '').toLowerCase().includes(qNoAt);
      const nameMatch = String(u.displayName || '').toLowerCase().includes(qRaw);
      return idMatch || userMatch || nameMatch;
    })
    .sort((a, b) => {
      if (qNoAt) {
        const aExact = a.username === qNoAt || a.id === qRaw ? 1 : 0;
        const bExact = b.username === qNoAt || b.id === qRaw ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
      }
      return (b.veyra?.balance || 0) - (a.veyra?.balance || 0);
    })
    .slice(0, limit);

  return filtered.map((u) => {
    const pub = toPublicProfile(u);
    return {
      id: pub.id,
      username: pub.username,
      displayName: pub.displayName,
      avatar: pub.avatar,
      role: pub.role,
      isCreator: pub.isCreator,
      verified: pub.verified,
      veyraBalance: pub.veyraBalance,
    };
  });
}

function adminSetVeyraBalance(store, adminUser, payload = {}) {
  if (!isVerifiedCreatorUser(adminUser)) {
    throw new Error('Acesso negado: somente administradores autorizados (Criador verificado) podem gerenciar reservas e saldos VEYRA.');
  }
  const economy = ensureEconomy(store);
  const parsedAmount = parseExactIntegerAmount(payload.amount, { allowZero: true });
  if (!parsedAmount.ok) {
    throw new Error(parsedAmount.error);
  }
  const targetAmount = parsedAmount.value;
  const reason = sanitizeText(payload.reason || '', 140);
  const targetType = String(payload.target || 'system').trim();
  const now = Date.now();

  if (targetType === 'system') {
    const prevReserve = economy.systemReserve;
    economy.systemReserve = targetAmount;
    economy.updatedAt = now;
    economy.updatedBy = adminUser.username;
    const entry = {
      id: `eco_${crypto.randomBytes(6).toString('hex')}`,
      type: 'system_reserve_set',
      currency: CURRENCY_CODE,
      previousAmount: prevReserve,
      newAmount: targetAmount,
      delta: targetAmount - prevReserve,
      actorId: adminUser.id,
      actorUsername: adminUser.username,
      reason: reason || `Reserva do sistema definida manualmente para ${targetAmount.toLocaleString('pt-BR')} V`,
      at: now,
    };
    economy.history.unshift(entry);
    economy.history = economy.history.slice(0, 80);

    const adminInStore = store.users.find((u) => u.id === adminUser.id);
    if (adminInStore) {
      appendSecurityEvent(adminInStore, 'Reserva VEYRA ajustada', `${prevReserve.toLocaleString('pt-BR')} → ${targetAmount.toLocaleString('pt-BR')} V`);
      adminInStore.updatedAt = now;
    }

    return {
      target: 'system',
      entry,
      economy: getEconomySummary(store),
      targetProfile: null,
    };
  }

  const targetIdentifier = targetType === 'self' ? adminUser.id : (payload.targetUserId || targetType);
  const targetUser = findUserByIdentifier(store, targetIdentifier);
  if (!targetUser) {
    throw new Error('Jogador alvo não encontrado.');
  }

  const veyra = ensureUserVeyra(targetUser);
  const prevBalance = veyra.balance;
  const delta = targetAmount - prevBalance;
  veyra.balance = targetAmount;
  veyra.ledger.unshift({
    id: `tx_${crypto.randomBytes(6).toString('hex')}`,
    type: 'admin_set',
    amount: delta,
    balanceAfter: targetAmount,
    currency: CURRENCY_CODE,
    reason: reason || `Definição administrativa de saldo (${prevBalance.toLocaleString('pt-BR')} → ${targetAmount.toLocaleString('pt-BR')} V)`,
    actorId: adminUser.id,
    actorUsername: adminUser.username,
    at: now,
  });
  veyra.ledger = veyra.ledger.slice(0, 60);
  targetUser.updatedAt = now;
  appendSecurityEvent(targetUser, 'Saldo VEYRA definido pelo Admin', `${prevBalance.toLocaleString('pt-BR')} → ${targetAmount.toLocaleString('pt-BR')} V`);

  const entry = {
    id: `eco_${crypto.randomBytes(6).toString('hex')}`,
    type: 'player_balance_set',
    currency: CURRENCY_CODE,
    targetUserId: targetUser.id,
    targetUsername: targetUser.username,
    previousAmount: prevBalance,
    newAmount: targetAmount,
    delta,
    actorId: adminUser.id,
    actorUsername: adminUser.username,
    reason: reason || `Saldo de @${targetUser.username} definido para ${targetAmount.toLocaleString('pt-BR')} V`,
    at: now,
  };
  economy.history.unshift(entry);
  economy.history = economy.history.slice(0, 80);
  economy.updatedAt = now;
  economy.updatedBy = adminUser.username;

  return {
    target: 'player',
    entry,
    economy: getEconomySummary(store),
    targetProfile: toPublicProfile(targetUser),
  };
}

function transferVeyra(store, actorUser, payload = {}) {
  if (!isVerifiedCreatorUser(actorUser)) {
    throw new Error('Acesso negado: somente administradores autorizados (Criador verificado) podem realizar transferências administrativas de VEYRA.');
  }
  const economy = ensureEconomy(store);
  const parsedAmount = parseExactIntegerAmount(payload.amount, { allowZero: false });
  if (!parsedAmount.ok) {
    throw new Error(parsedAmount.error);
  }
  const amount = parsedAmount.value;
  const source = payload.source === 'system' ? 'system' : 'wallet';
  const note = sanitizeText(payload.note || '', 140);
  const recipientQuery = payload.toUserId || payload.recipient || '';
  const recipient = findUserByIdentifier(store, recipientQuery);
  if (!recipient) {
    throw new Error('Jogador destinatário não encontrado.');
  }

  const sender = store.users.find((u) => u.id === actorUser.id);
  if (!sender) {
    throw new Error('Conta remetente não encontrada.');
  }

  const now = Date.now();
  const recipientVeyra = ensureUserVeyra(recipient);

  if (source === 'wallet') {
    if (sender.id === recipient.id) {
      throw new Error('Não é possível transferir VEYRA para sua própria carteira pela mesma origem.');
    }
    const senderVeyra = ensureUserVeyra(sender);
    if (senderVeyra.balance < amount) {
      throw new Error(`Saldo VEYRA insuficiente na carteira (${senderVeyra.balance.toLocaleString('pt-BR')} V disponíveis).`);
    }
    const nextSenderBal = senderVeyra.balance - amount;
    const nextRecipientBal = recipientVeyra.balance + amount;
    if (!Number.isSafeInteger(nextRecipientBal)) {
      throw new Error('O saldo do destinatário excederia o limite inteiro seguro.');
    }
    senderVeyra.balance = nextSenderBal;
    recipientVeyra.balance = nextRecipientBal;

    senderVeyra.ledger.unshift({
      id: `tx_${crypto.randomBytes(6).toString('hex')}`,
      type: 'transfer_out',
      amount: -amount,
      balanceAfter: nextSenderBal,
      currency: CURRENCY_CODE,
      counterpartyId: recipient.id,
      counterpartyUsername: recipient.username,
      reason: note
        ? `Envio para @${recipient.username}: ${note}`
        : `Transferência VEYRA para @${recipient.username}`,
      at: now,
    });
    senderVeyra.ledger = senderVeyra.ledger.slice(0, 60);

    recipientVeyra.ledger.unshift({
      id: `tx_${crypto.randomBytes(6).toString('hex')}`,
      type: 'transfer_in',
      amount,
      balanceAfter: nextRecipientBal,
      currency: CURRENCY_CODE,
      counterpartyId: sender.id,
      counterpartyUsername: sender.username,
      reason: note
        ? `Recebido de @${sender.username}: ${note}`
        : `Transferência VEYRA recebida de @${sender.username}`,
      at: now,
    });
    recipientVeyra.ledger = recipientVeyra.ledger.slice(0, 60);

    sender.updatedAt = now;
    recipient.updatedAt = now;
    appendSecurityEvent(sender, 'Transferência VEYRA enviada', `${amount.toLocaleString('pt-BR')} V → @${recipient.username}`);
    appendSecurityEvent(recipient, 'Transferência VEYRA recebida', `${amount.toLocaleString('pt-BR')} V ← @${sender.username}`);
  } else {
    if (economy.systemReserve < amount) {
      throw new Error(`Reserva do sistema insuficiente (${economy.systemReserve.toLocaleString('pt-BR')} V disponíveis). Defina mais VEYRA na reserva antes de enviar.`);
    }
    const nextRecipientBal = recipientVeyra.balance + amount;
    if (!Number.isSafeInteger(nextRecipientBal)) {
      throw new Error('O saldo do destinatário excederia o limite inteiro seguro.');
    }
    economy.systemReserve -= amount;
    recipientVeyra.balance = nextRecipientBal;

    recipientVeyra.ledger.unshift({
      id: `tx_${crypto.randomBytes(6).toString('hex')}`,
      type: 'transfer_in',
      amount,
      balanceAfter: nextRecipientBal,
      currency: CURRENCY_CODE,
      counterpartyId: 'system',
      counterpartyUsername: 'sistema',
      reason: note
        ? `Atribuição da Reserva do Sistema: ${note}`
        : 'Atribuição direta da Reserva do Sistema (Admin)',
      at: now,
    });
    recipientVeyra.ledger = recipientVeyra.ledger.slice(0, 60);
    recipient.updatedAt = now;
    appendSecurityEvent(sender, 'Distribuição da Reserva VEYRA', `${amount.toLocaleString('pt-BR')} V → @${recipient.username}`);
    appendSecurityEvent(recipient, 'VEYRA atribuído pelo Sistema', `+${amount.toLocaleString('pt-BR')} V`);
  }

  const entry = {
    id: `eco_${crypto.randomBytes(6).toString('hex')}`,
    type: 'transfer',
    source,
    currency: CURRENCY_CODE,
    fromUserId: source === 'system' ? 'system' : sender.id,
    fromUsername: source === 'system' ? 'Reserva do Sistema' : sender.username,
    toUserId: recipient.id,
    toUsername: recipient.username,
    amount,
    note,
    actorId: sender.id,
    actorUsername: sender.username,
    at: now,
  };
  economy.history.unshift(entry);
  economy.history = economy.history.slice(0, 80);
  economy.updatedAt = now;
  economy.updatedBy = sender.username;

  return {
    entry,
    economy: getEconomySummary(store),
    sender: toPrivateProfile(sender),
    recipient: toPublicProfile(recipient),
  };
}

function toPublicProfile(user) {
  const clean = enforceRoleIntegrity(user);
  const priv = clean.privacy || {};
  const isCreator = isVerifiedCreatorUser(clean);
  const showStatus = priv.showStatus !== false;
  const showRegion = priv.showRegion !== false;
  const showLinked = priv.showLinked !== false;

  const linkedList = showLinked && clean.linkedProviders
    ? Object.keys(clean.linkedProviders).filter((k) => Boolean(clean.linkedProviders[k]))
    : [];

  const avatarObj = typeof clean.avatar === 'object' && clean.avatar !== null
    ? {
        url: clean.avatar.url || '',
        posX: Number(clean.avatar.posX ?? 50),
        posY: Number(clean.avatar.posY ?? 50),
        scale: Number(clean.avatar.scale ?? 100),
      }
    : {
        url: typeof clean.avatar === 'string' ? clean.avatar : '',
        posX: 50,
        posY: 50,
        scale: 100,
      };

  const bannerObj = typeof clean.banner === 'object' && clean.banner !== null
    ? {
        url: clean.banner.url || '',
        posX: Number(clean.banner.posX ?? 50),
        posY: Number(clean.banner.posY ?? 50),
        scale: Number(clean.banner.scale ?? 100),
      }
    : {
        url: typeof clean.banner === 'string' ? clean.banner : '',
        posX: 50,
        posY: 50,
        scale: 100,
      };

  return {
    id: clean.id,
    username: clean.username,
    displayName: clean.displayName,
    avatar: avatarObj,
    banner: bannerObj,
    bio: clean.bio || '',
    role: clean.role,
    isCreator,
    verified: Boolean(clean.verified),
    badges: clean.badges || [],
    creatorEmblem: isCreator ? clean.creatorEmblem : null,
    status: showStatus ? (clean.status || { state: 'online', text: '' }) : { state: 'hidden', text: '' },
    region: showRegion ? (clean.region || 'Global') : 'Privado',
    linkedProviders: linkedList,
    veyraBalance: Math.max(0, Number(clean.veyra?.balance || 0)),
    profileVisibility: priv.profileVisibility || 'public',
    flockCosmetics: sanitizeFlockCosmetics(clean.flockCosmetics),
    createdAt: clean.createdAt,
  };
}

function toPrivateProfile(user) {
  const clean = enforceRoleIntegrity(user);
  return {
    ...toPublicProfile(clean),
    email: clean.email || '',
    emailVerified: Boolean(clean.emailVerified),
    hasPassword: Boolean(clean.passwordHash),
    onboardingDone: Boolean(clean.onboardingDone),
    privacy: {
      profileVisibility: clean.privacy?.profileVisibility || 'public',
      showRegion: clean.privacy?.showRegion !== false,
      showInLeaderboard: clean.privacy?.showInLeaderboard !== false,
      showStatus: clean.privacy?.showStatus !== false,
      showLinked: clean.privacy?.showLinked !== false,
    },
    region: clean.region || 'BR-Sudeste',
    status: clean.status || { state: 'online', text: '' },
    linkedProviders: {
      google: clean.linkedProviders?.google ? { id: clean.linkedProviders.google.id, label: clean.linkedProviders.google.label || 'Google' } : null,
      github: clean.linkedProviders?.github ? { id: clean.linkedProviders.github.id, label: clean.linkedProviders.github.label || 'GitHub' } : null,
      discord: clean.linkedProviders?.discord ? { id: clean.linkedProviders.discord.id, label: clean.linkedProviders.discord.label || 'Discord' } : null,
    },
    veyra: {
      balance: Math.max(0, Number(clean.veyra?.balance || 0)),
      currencyName: CURRENCY_NAME,
      currencyCode: CURRENCY_CODE,
      currencySymbol: CURRENCY_SYMBOL,
      nonMonetaryNotice: 'Moeda virtual interna da plataforma (sem valor monetário real).',
      ledger: Array.isArray(clean.veyra?.ledger) ? clean.veyra.ledger.slice(0, 40) : [],
    },
    preferences: sanitizePreferences(clean.preferences || {}, DEFAULT_USER_PREFERENCES),
    flockCosmetics: sanitizeFlockCosmetics(clean.flockCosmetics),
    verificationStatus: clean.verificationStatus || (clean.verified ? 'approved' : 'none'),
    securityLog: Array.isArray(clean.securityLog) ? clean.securityLog.slice(0, 20) : [],
  };
}

function appendSecurityEvent(user, action, detail = '') {
  if (!Array.isArray(user.securityLog)) user.securityLog = [];
  user.securityLog.unshift({
    id: `sec_${crypto.randomBytes(5).toString('hex')}`,
    action: sanitizeText(action, 60),
    detail: sanitizeText(detail, 140),
    at: Date.now(),
  });
  user.securityLog = user.securityLog.slice(0, 25);
}

function createUniqueUsername(base, store) {
  let clean = normalizeUsername(base);
  if (clean.length < 3) clean = `nexus${Math.floor(100 + Math.random() * 900)}`;
  let candidate = clean.slice(0, 20);
  let suffix = 1;
  while (store.users.some((u) => u.username === candidate)) {
    candidate = `${clean.slice(0, 18)}${suffix}`;
    suffix++;
  }
  return candidate;
}

function createUserRecord({
  username,
  displayName,
  email,
  emailVerified = false,
  password = null,
  avatar = '',
  region = 'BR-Sudeste',
  providerLink = null,
  creatorPasscodeOk = false,
}, store) {
  const normEmail = normalizeEmail(email);
  const uname = createUniqueUsername(username || (normEmail ? normEmail.split('@')[0] : 'nexususer'), store);
  const isCreatorVerified = Boolean(normEmail === CREATOR_EMAIL && (emailVerified || creatorPasscodeOk));

  const user = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    username: uname,
    displayName: sanitizeText(displayName || uname, 36) || uname,
    email: normEmail,
    emailVerified: Boolean(emailVerified || isCreatorVerified),
    passwordHash: password ? hashPassword(password) : null,
    avatar: isSafeImageDataUrl(avatar) ? { url: avatar, posX: 50, posY: 50, scale: 100 } : { url: '', posX: 50, posY: 50, scale: 100 },
    banner: { url: '', posX: 50, posY: 50, scale: 100 },
    bio: isCreatorVerified ? 'Criador e arquiteto do NEXUS-ORION.' : '',
    role: isCreatorVerified ? 'creator' : 'member',
    verified: isCreatorVerified,
    verificationStatus: isCreatorVerified ? 'approved' : 'none',
    badges: isCreatorVerified ? ['criador', 'verified', 'developer'] : ['early_member'],
    creatorEmblem: isCreatorVerified ? { ...DEFAULT_CREATOR_EMBLEM } : null,
    status: { state: 'online', text: isCreatorVerified ? 'Arquiteto NEXUS' : '' },
    region: ALLOWED_REGIONS.includes(region) ? region : 'BR-Sudeste',
    privacy: {
      profileVisibility: 'restricted',
      showRegion: false,
      showInLeaderboard: true,
      showStatus: false,
      showLinked: false,
    },
    linkedProviders: providerLink ? { [providerLink.provider]: { id: providerLink.id, label: providerLink.label } } : {},
    veyra: { balance: 0, ledger: [] },
    preferences: sanitizePreferences({}, DEFAULT_USER_PREFERENCES),
    flockCosmetics: sanitizeFlockCosmetics(DEFAULT_FLOCK_COSMETICS),
    onboardingDone: false,
    sessionVersion: 1,
    securityLog: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  if (isCreatorVerified) {
    creditVeyra(user, 2450, 'Saldo inicial de Criador NEXUS (VEYRA)', `creator-init:${user.id}`);
    appendSecurityEvent(user, 'Conta Criador vinculada', `Verificado por ${providerLink ? providerLink.provider : 'passcode'}`);
  } else {
    creditVeyra(user, 250, 'Bônus inicial de boas-vindas NEXUS', `welcome:${user.id}`);
    appendSecurityEvent(user, 'Conta criada', providerLink ? `Via ${providerLink.provider}` : 'Registro local');
  }

  return enforceRoleIntegrity(user);
}

function getLeaderboard(store, options = {}) {
  const tab = options.tab === 'regional' ? 'regional' : 'global';
  const regionFilter = sanitizeText(options.region || '', 40);
  const viewerId = options.viewerId || null;

  const eligible = (store.users || [])
    .map((u) => enforceRoleIntegrity(u))
    .filter((u) => {
      const priv = u.privacy || {};
      if (priv.showInLeaderboard === false && u.id !== viewerId) return false;
      if (tab === 'regional') {
        if (priv.showRegion === false && u.id !== viewerId) return false;
        if (regionFilter && regionFilter !== 'Todas' && u.region !== regionFilter) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const balDiff = (b.veyra?.balance || 0) - (a.veyra?.balance || 0);
      if (balDiff !== 0) return balDiff;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

  return eligible.slice(0, 50).map((u, idx) => {
    const pub = toPublicProfile(u);
    return {
      rank: idx + 1,
      id: pub.id,
      username: pub.username,
      displayName: pub.displayName,
      avatar: pub.avatar,
      role: pub.role,
      isCreator: pub.isCreator,
      verified: pub.verified,
      badges: pub.badges,
      creatorEmblem: pub.creatorEmblem,
      region: pub.region,
      veyraBalance: pub.veyraBalance,
      isSelf: viewerId ? pub.id === viewerId : false,
    };
  });
}

function submitVerificationRequest(store, userId, payload = {}) {
  const user = store.users.find((u) => u.id === userId);
  if (!user) throw new Error('Conta não encontrada.');
  if (user.verified) throw new Error('Esta conta já possui o selo oficial de verificação.');

  const pending = store.verificationRequests.find((r) => r.userId === userId && r.status === 'pending');
  if (pending) throw new Error('Já existe uma solicitação de verificação em análise.');

  const category = sanitizeText(payload.category || 'Criador de Conteúdo / Dev', 60);
  const reason = sanitizeMultilineText(payload.reason || '', 360);
  const evidence = sanitizeText(payload.evidence || '', 180);
  if (reason.length < 10) {
    throw new Error('Descreva o motivo da verificação com pelo menos 10 caracteres.');
  }

  const reqObj = {
    id: `ver_${crypto.randomBytes(6).toString('hex')}`,
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    category,
    reason,
    evidence,
    status: 'pending',
    createdAt: Date.now(),
    reviewedAt: null,
    reviewedBy: null,
    reviewNote: '',
  };
  store.verificationRequests.unshift(reqObj);
  user.verificationStatus = 'pending';
  user.updatedAt = Date.now();
  appendSecurityEvent(user, 'Solicitação de verificação enviada', category);
  return reqObj;
}

function reviewVerificationRequest(store, reviewerUser, payload = {}) {
  if (!isVerifiedCreatorUser(reviewerUser)) {
    throw new Error('Acesso negado: somente a conta exclusiva do Criador verificada pode aprovar ou revogar verificações.');
  }
  const decision = String(payload.decision || '').toLowerCase();
  if (!['approve', 'reject', 'revoke'].includes(decision)) {
    throw new Error('Decisão inválida. Use approve, reject ou revoke.');
  }

  const targetUserId = payload.userId;
  const reqId = payload.requestId;
  let verReq = reqId ? store.verificationRequests.find((r) => r.id === reqId) : null;
  const user = store.users.find((u) => u.id === (verReq ? verReq.userId : targetUserId));
  if (!user) throw new Error('Usuário alvo não encontrado.');

  const note = sanitizeText(payload.note || '', 160);
  if (decision === 'approve') {
    user.verified = true;
    user.verificationStatus = 'approved';
    if (!Array.isArray(user.badges)) user.badges = [];
    if (!user.badges.includes('verified')) user.badges.push('verified');
    if (verReq) {
      verReq.status = 'approved';
      verReq.reviewedAt = Date.now();
      verReq.reviewedBy = reviewerUser.id;
      verReq.reviewNote = note;
    }
    creditVeyra(user, 500, 'Recompensa por aprovação no Programa de Verificação NEXUS', `verified-bonus:${user.id}`);
    appendSecurityEvent(user, 'Verificação oficial aprovada', note || 'Aprovado pelo Criador');
  } else if (decision === 'reject') {
    user.verified = false;
    user.verificationStatus = 'rejected';
    if (verReq) {
      verReq.status = 'rejected';
      verReq.reviewedAt = Date.now();
      verReq.reviewedBy = reviewerUser.id;
      verReq.reviewNote = note;
    }
    appendSecurityEvent(user, 'Solicitação de verificação recusada', note);
  } else if (decision === 'revoke') {
    if (isVerifiedCreatorUser(user)) {
      throw new Error('Não é possível revogar o selo permanente da conta exclusiva do Criador.');
    }
    user.verified = false;
    user.verificationStatus = 'revoked';
    user.badges = (user.badges || []).filter((b) => b !== 'verified');
    if (verReq) {
      verReq.status = 'revoked';
      verReq.reviewedAt = Date.now();
      verReq.reviewedBy = reviewerUser.id;
      verReq.reviewNote = note;
    }
    appendSecurityEvent(user, 'Selo de verificação revogado', note || 'Revogado pelo Criador');
  }
  user.updatedAt = Date.now();
  return { user: toPublicProfile(user), request: verReq || null };
}

function extractColorFromPrompt(text) {
  const lower = String(text || '').toLowerCase();
  const hexMatch = /#([0-9a-f]{6})\b/i.exec(text);
  if (hexMatch) return `#${hexMatch[1].toLowerCase()}`;
  const map = [
    [/ciano|cyan|azul[- ]?claro|ice/, '#2ac8ff'],
    [/azul|cobalt|safira/, '#3b82f6'],
    [/dourad|ouro|gold|âmbar|ambar/, '#f59e0b'],
    [/vermelh|rubi|crimson|fogo/, '#ef4444'],
    [/verde|esmeralda|emerald/, '#10b981'],
    [/roxo|violeta|purple|neon/, '#a855f7'],
    [/rosa|pink|magenta/, '#ec4899'],
    [/prata|silver|branco|gelo/, '#e2e8f0'],
  ];
  for (const [rx, hex] of map) {
    if (rx.test(lower)) return hex;
  }
  return null;
}

function parseChatCustomizationIntent(rawText, user) {
  const text = String(rawText || '').trim();
  const lower = text.toLocaleLowerCase('pt-BR');
  if (!text) return null;

  const mentionsProfileOrEmblem = /(perfil|bio|sobre mim|nome de exibi|apelido|nick|status|privacidade|regi[aã]o|ranking|classifica|emblema|ins[ií]gnia|selo|avatar|banner|criador)/i.test(lower);
  const hasEditVerb = /(mud[ae]|mudar|alter[ae]|alterar|atualiz[ae]|atualizar|troc[ao]|trocar|troque|defin[ae]|definir|coloc[ao]|colocar|coloque|personaliz[ae]|personalizar|edit[ae]|editar|ocult[ae]|ocultar|escond[ae]|esconder|mostr[ae]|mostrar|ativ[ae]|ativar|deix[ae]|deixar)/i.test(lower);
  if (!mentionsProfileOrEmblem || !hasEditVerb) return null;

  const changes = {};
  const summaryLines = [];
  let blockedReason = null;
  let requiresCreatorRole = false;

  // Bio / Sobre mim
  const bioMatch = /(?:bio|sobre mim)\s*(?:para|como|:|=)\s*["“]?([^"”\n]{3,300})["”]?/i.exec(text);
  if (bioMatch) {
    changes.bio = sanitizeMultilineText(bioMatch[1], 400);
    summaryLines.push(`Bio ("Sobre mim") → "${changes.bio}"`);
  }

  // Display name / nick
  const nameMatch = /(?:nome de exibi[cç][aã]o|display\s*name|apelido|nick)\s*(?:para|como|:|=)\s*["“]?([^"”\n]{2,36})["”]?/i.exec(text);
  if (nameMatch) {
    changes.displayName = sanitizeText(nameMatch[1], 36);
    summaryLines.push(`Nome de exibição → "${changes.displayName}"`);
  }

  // Status
  if (/status/i.test(lower)) {
    if (/ocupad|n[aã]o perturbe|dnd/i.test(lower)) {
      changes.status = { ...(changes.status || {}), state: 'dnd' };
      summaryLines.push('Status → Não perturbe (Ocupado)');
    } else if (/ausent|idle|inativo/i.test(lower)) {
      changes.status = { ...(changes.status || {}), state: 'idle' };
      summaryLines.push('Status → Ausente');
    } else if (/invis[ií]vel|offline/i.test(lower)) {
      changes.status = { ...(changes.status || {}), state: 'invisible' };
      summaryLines.push('Status → Invisível');
    } else if (/online|dispon[ií]vel/i.test(lower)) {
      changes.status = { ...(changes.status || {}), state: 'online' };
      summaryLines.push('Status → Online');
    }
    const statusTextMatch = /status(?:\s+personalizado)?\s*(?:para|como|:|=)\s*["“]?([^"”\n]{2,60})["”]?/i.exec(text);
    if (statusTextMatch && !/^(online|ocupado|ausente|invisivel|invisível)$/i.test(statusTextMatch[1].trim())) {
      changes.status = { ...(changes.status || { state: user?.status?.state || 'online' }), text: sanitizeText(statusTextMatch[1], 60) };
      summaryLines.push(`Frase de status → "${changes.status.text}"`);
    }
  }

  // Privacy & Region
  if (/privacidade|ranking|classifica|regi[aã]o/i.test(lower)) {
    if (/restrit|privad/i.test(lower) && /perfil|privacidade/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), profileVisibility: 'restricted' };
      summaryLines.push('Visibilidade do perfil → Restrita');
    } else if (/p[uú]blic/i.test(lower) && /perfil|privacidade/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), profileVisibility: 'public' };
      summaryLines.push('Visibilidade do perfil → Pública');
    }
    if (/(oculta|esconde).*(regi[aã]o)/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), showRegion: false };
      summaryLines.push('Região pública → Oculta');
    } else if (/(mostra|exibe).*(regi[aã]o)/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), showRegion: true };
      summaryLines.push('Região pública → Visível');
    }
    if (/(oculta|sai|tirar).*(ranking|classifica)/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), showInLeaderboard: false };
      summaryLines.push('Exibição na Classificação → Oculta');
    } else if (/(mostra|entra|ativa).*(ranking|classifica)/i.test(lower)) {
      changes.privacy = { ...(changes.privacy || {}), showInLeaderboard: true };
      summaryLines.push('Exibição na Classificação → Ativa');
    }
  }

  // Creator Emblem customization
  if (/(emblema|ins[ií]gnia)/i.test(lower)) {
    requiresCreatorRole = true;
    const emblemPatch = {};
    const primaryColor = extractColorFromPrompt(text);
    if (primaryColor) emblemPatch.primaryColor = primaryColor;
    if (/escudo|shield/i.test(lower)) emblemPatch.shape = 'shield';
    else if (/coroa|crown/i.test(lower)) emblemPatch.shape = 'crown';
    else if (/estrela|star/i.test(lower)) emblemPatch.shape = 'star';
    else if (/hex|hex[aá]gono/i.test(lower)) emblemPatch.shape = 'hex';
    else if (/orbita|[oó]rbita/i.test(lower)) emblemPatch.shape = 'orbit';

    if (/raio|bolt/i.test(lower)) emblemPatch.symbol = 'bolt';
    else if (/fa[ií]sca|spark|estrela/i.test(lower)) emblemPatch.symbol = 'spark';
    else if (/infinito|infinity/i.test(lower)) emblemPatch.symbol = 'infinity';
    else if (/nexus|n\b/i.test(lower)) emblemPatch.symbol = 'nexus';
    else if (/coroa|crown/i.test(lower)) emblemPatch.symbol = 'crown';

    if (/brilho|glow|intenso|neon/i.test(lower)) emblemPatch.glow = 95;
    if (/cintila|shimmer/i.test(lower)) emblemPatch.animation = 'shimmer';
    else if (/pulso|pulse/i.test(lower)) emblemPatch.animation = 'pulse';
    else if (/gir|orbita|[oó]rbita/i.test(lower)) emblemPatch.animation = 'orbit';

    if (!isVerifiedCreatorUser(user)) {
      blockedReason = 'Apenas a conta exclusiva do Criador verificada (fellipealvesdossantosreidelas@gmail.com) pode personalizar ou ativar o Emblema de Criador.';
    } else {
      changes.creatorEmblem = sanitizeCreatorEmblem(emblemPatch, user?.creatorEmblem);
      summaryLines.push(`Emblema de Criador → formato ${changes.creatorEmblem.shape}, ícone ${changes.creatorEmblem.symbol}, cor ${changes.creatorEmblem.primaryColor}`);
    }
  }

  if (/selo\s+verificad/i.test(lower) && !isVerifiedCreatorUser(user)) {
    blockedReason = 'O selo oficial de Conta Verificada não pode ser ativado por comando de usuário; envie uma solicitação no Programa de Verificação.';
  }

  if (Object.keys(changes).length === 0 && !blockedReason) {
    return null;
  }

  return {
    id: `prop_${crypto.randomBytes(5).toString('hex')}`,
    requiresCreatorRole,
    blockedReason,
    summary: summaryLines,
    changes,
    createdAt: Date.now(),
  };
}

module.exports = {
  CREATOR_EMAIL,
  CURRENCY_NAME,
  CURRENCY_CODE,
  CURRENCY_SYMBOL,
  ALLOWED_STATUSES,
  ALLOWED_REGIONS,
  EMBLEM_SHAPES,
  EMBLEM_SYMBOLS,
  EMBLEM_ANIMATIONS,
  DEFAULT_CREATOR_EMBLEM,
  DEFAULT_HUD_CONFIG,
  DEFAULT_VALKYRIE_CONFIG,
  DEFAULT_VOICE_CONFIG,
  DEFAULT_USER_PREFERENCES,
  DEFAULT_FLOCK_COSMETICS,
  getDataFilePath,
  normalizeEmail,
  isValidEmail,
  normalizeUsername,
  isValidUsername,
  sanitizeText,
  sanitizeMultilineText,
  isSafeImageDataUrl,
  hashPassword,
  verifyPassword,
  readStore,
  writeStore,
  ensureEconomy,
  ensureUserVeyra,
  isVerifiedCreatorUser,
  enforceRoleIntegrity,
  sanitizeCreatorEmblem,
  sanitizeHudConfig,
  sanitizeValkyrieConfig,
  sanitizeVoiceConfig,
  sanitizePreferences,
  sanitizeFlockCosmetics,
  creditVeyra,
  spendVeyra,
  getEconomySummary,
  findUserByIdentifier,
  searchPlayers,
  adminSetVeyraBalance,
  transferVeyra,
  toPublicProfile,
  toPrivateProfile,
  appendSecurityEvent,
  createUniqueUsername,
  createUserRecord,
  getLeaderboard,
  submitVerificationRequest,
  reviewVerificationRequest,
  parseChatCustomizationIntent,
};
