/**
 * SETTINGS CORE — configurações de conta persistidas e versionadas.
 *
 * O problema que isto resolve: o usuário refazia foto de perfil, tema e voz a
 * cada atualização do app ou depois de sair e entrar de novo. Aqui as
 * preferências têm forma estável, sanitização e revisão, então o servidor e o
 * espelho local do dispositivo falam exatamente o mesmo formato.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NexusSettingsCore = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const SETTINGS_VERSION = 2;
  const MAX_SETTINGS_BYTES = 64 * 1024;

  const DEFAULT_SETTINGS = {
    version: SETTINGS_VERSION,
    revision: 0,
    updatedAt: 0,
    voice: {
      enabled: true,
      perAgent: {},
      rate: 0.94,
      volume: 0.96,
    },
    chat: {
      agentId: 'nexus-prime',
      model: '',
      effort: 'default',
      deepThinking: false,
      webSearch: false,
    },
    flock: {
      theme: 'nexus',
      decorations: [],
      mutedServers: [],
      compactMode: false,
    },
    ui: {
      theme: 'dark',
      accent: '#5eead4',
      reducedMotion: false,
      compact: false,
    },
    privacy: {
      sharePresence: true,
    },
  };

  const AGENT_IDS = ['nexus-prime', 'nexus', 'coder', 'arvion', 'veyra'];
  const THEMES = ['dark', 'midnight', 'aurora', 'nexus'];

  function isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function clampNumber(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.round(Math.min(max, Math.max(min, num)) * 100) / 100;
  }

  function cleanString(value, maxLen = 60) {
    return String(value ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function normalizeVoiceEntry(raw) {
    if (!isPlainObject(raw)) return null;
    const preset = cleanString(raw.preset, 40);
    if (!preset) return null;
    const entry = {
      preset,
      rate: clampNumber(raw.rate, 0.72, 1.25, 0.94),
      pitch: clampNumber(raw.pitch, 0.72, 1.25, 1.0),
      volume: clampNumber(raw.volume, 0.1, 1, 0.96),
      voiceURI: cleanString(raw.voiceURI, 220),
      gender: raw.gender === 'male' ? 'male' : 'female',
    };
    return entry;
  }

  function normalizeSettings(raw) {
    const src = isPlainObject(raw) ? raw : {};
    const out = {
      version: SETTINGS_VERSION,
      revision: Number.isFinite(Number(src.revision)) ? Math.max(0, Math.round(Number(src.revision))) : 0,
      updatedAt: Number.isFinite(Number(src.updatedAt)) ? Math.max(0, Math.round(Number(src.updatedAt))) : 0,
      voice: { ...DEFAULT_SETTINGS.voice, perAgent: {} },
      chat: { ...DEFAULT_SETTINGS.chat },
      flock: { ...DEFAULT_SETTINGS.flock, decorations: [], mutedServers: [] },
      ui: { ...DEFAULT_SETTINGS.ui },
      privacy: { ...DEFAULT_SETTINGS.privacy },
    };

    if (isPlainObject(src.voice)) {
      out.voice.enabled = src.voice.enabled !== false;
      out.voice.rate = clampNumber(src.voice.rate, 0.72, 1.25, DEFAULT_SETTINGS.voice.rate);
      out.voice.volume = clampNumber(src.voice.volume, 0.1, 1, DEFAULT_SETTINGS.voice.volume);
      if (isPlainObject(src.voice.perAgent)) {
        for (const agentId of AGENT_IDS) {
          const entry = normalizeVoiceEntry(src.voice.perAgent[agentId]);
          if (entry) out.voice.perAgent[agentId] = entry;
        }
      }
    }

    if (isPlainObject(src.chat)) {
      const agentId = cleanString(src.chat.agentId, 32);
      out.chat.agentId = AGENT_IDS.includes(agentId) ? agentId : DEFAULT_SETTINGS.chat.agentId;
      out.chat.model = cleanString(src.chat.model, 64);
      const effort = cleanString(src.chat.effort, 20);
      out.chat.effort = ['default', 'low', 'medium', 'high', 'extra_high', 'max'].includes(effort) ? effort : 'default';
      out.chat.deepThinking = Boolean(src.chat.deepThinking);
      out.chat.webSearch = Boolean(src.chat.webSearch);
    }

    if (isPlainObject(src.flock)) {
      const theme = cleanString(src.flock.theme, 24);
      out.flock.theme = THEMES.includes(theme) ? theme : 'nexus';
      out.flock.compactMode = Boolean(src.flock.compactMode);
      out.flock.decorations = Array.isArray(src.flock.decorations)
        ? src.flock.decorations.map((d) => cleanString(d, 40)).filter(Boolean).slice(0, 40)
        : [];
      out.flock.mutedServers = Array.isArray(src.flock.mutedServers)
        ? src.flock.mutedServers.map((d) => cleanString(d, 40)).filter(Boolean).slice(0, 60)
        : [];
    }

    if (isPlainObject(src.ui)) {
      const theme = cleanString(src.ui.theme, 24);
      out.ui.theme = THEMES.includes(theme) ? theme : 'dark';
      const accent = cleanString(src.ui.accent, 9);
      out.ui.accent = /^#[0-9a-fA-F]{6}$/.test(accent) ? accent.toLowerCase() : DEFAULT_SETTINGS.ui.accent;
      out.ui.reducedMotion = Boolean(src.ui.reducedMotion);
      out.ui.compact = Boolean(src.ui.compact);
    }

    if (isPlainObject(src.privacy)) {
      out.privacy.sharePresence = src.privacy.sharePresence !== false;
    }

    return out;
  }

  /**
   * Mescla um patch parcial nas configurações atuais, preservando o que não veio.
   */
  function mergeSettings(current, patch) {
    const base = normalizeSettings(current);
    const next = isPlainObject(patch) ? patch : {};
    const merged = {
      ...base,
      voice: {
        ...base.voice,
        ...(isPlainObject(next.voice) ? { ...next.voice, perAgent: { ...base.voice.perAgent, ...(isPlainObject(next.voice.perAgent) ? next.voice.perAgent : {}) } } : {}),
      },
      chat: { ...base.chat, ...(isPlainObject(next.chat) ? next.chat : {}) },
      flock: { ...base.flock, ...(isPlainObject(next.flock) ? next.flock : {}) },
      ui: { ...base.ui, ...(isPlainObject(next.ui) ? next.ui : {}) },
      privacy: { ...base.privacy, ...(isPlainObject(next.privacy) ? next.privacy : {}) },
    };
    const normalized = normalizeSettings(merged);
    normalized.revision = base.revision + 1;
    normalized.updatedAt = Date.now();
    return normalized;
  }

  function isWithinSizeLimit(settings) {
    try {
      return Buffer.byteLength(JSON.stringify(settings), 'utf8') <= MAX_SETTINGS_BYTES;
    } catch {
      return false;
    }
  }

  /**
   * Espelho local do dispositivo: o cliente guarda apenas o necessário para
   * restaurar perfil e preferências quando o servidor for recriado.
   */
  function buildDeviceSnapshot({ user, settings, savedAt } = {}) {
    const u = isPlainObject(user) ? user : {};
    const avatar = isPlainObject(u.avatar) ? u.avatar : { url: typeof u.avatar === 'string' ? u.avatar : '' };
    const banner = isPlainObject(u.banner) ? u.banner : { url: '' };
    return {
      version: SETTINGS_VERSION,
      savedAt: Number(savedAt) || Date.now(),
      profile: {
        displayName: cleanString(u.displayName, 36),
        bio: String(u.bio ?? '').slice(0, 400),
        username: cleanString(u.username, 24),
        region: cleanString(u.region, 32),
        status: isPlainObject(u.status) ? { state: cleanString(u.status.state, 12), text: cleanString(u.status.text, 60) } : null,
        avatar: { url: String(avatar.url || ''), posX: avatar.posX, posY: avatar.posY, scale: avatar.scale },
        banner: { url: String(banner.url || ''), posX: banner.posX, posY: banner.posY, scale: banner.scale },
        privacy: isPlainObject(u.privacy) ? u.privacy : null,
      },
      settings: normalizeSettings(settings),
    };
  }

  function hasProfileMedia(profile) {
    if (!isPlainObject(profile)) return false;
    const avatarUrl = isPlainObject(profile.avatar) ? profile.avatar.url : profile.avatar;
    const bannerUrl = isPlainObject(profile.banner) ? profile.banner.url : profile.banner;
    return Boolean(avatarUrl) || Boolean(bannerUrl);
  }

  return {
    SETTINGS_VERSION,
    MAX_SETTINGS_BYTES,
    DEFAULT_SETTINGS,
    AGENT_IDS,
    THEMES,
    normalizeSettings,
    normalizeVoiceEntry,
    mergeSettings,
    isWithinSizeLimit,
    buildDeviceSnapshot,
    hasProfileMedia,
  };
}));
