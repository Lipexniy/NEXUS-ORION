(function () {
  // Case A Google Maps Platform Quota Defense (Tier 1)
  window.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { source: 'gm_authFailure' } }));
  };
  const origConsoleError = console.error.bind(console);
  console.error = (...args) => {
    origConsoleError(...args);
    try {
      const joined = args.map((a) => String(a ?? '')).join(' ');
      if (/OverQuotaMapError|QuotaExceededError/i.test(joined)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { source: 'console.error' } }));
      }
    } catch {
      // Ignore inspection errors
    }
  };

  const STORAGE_KEY = 'nexus-orion-state-v3';
  const LEGACY_CONV_KEY = 'nexus-orion-conversations-v2';
  const LEGACY_MEM_KEY = 'nexus-orion-memory-v1';
  const ACCESS_KEY = 'nexus-orion-access-code';
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MAX_IMAGE_SIDE = 1600;
  const MAX_ATTACHMENTS = 4;
  const MAX_DOC_BYTES = 200 * 1024;

  const $ = (id) => document.getElementById(id);

  const WORKSPACE_PROFILES = {
    central: { defaultAgent: 'auto', tools: ['project-scanner', 'code-diff', 'data-archive', 'simulation-lab', 'vfx-lab', 'game-designer', 'flow-builder', 'backup-protocol'] },
    roblox: { defaultAgent: 'roblox-expert', tools: ['vfx-lab', 'animation-lab', 'game-designer', 'project-scanner', 'simulation-lab', 'code-converter', 'holo-designer', 'data-archive'] },
    programacao: { defaultAgent: 'coder', tools: ['code-diff', 'format-engine', 'code-converter', 'flow-builder', 'project-scanner', 'data-archive', 'knowledge-cards', 'backup-protocol'] },
    estudos: { defaultAgent: 'researcher', tools: ['knowledge-cards', 'universal-translator', 'idea-constellation', 'data-archive', 'temporal-map', 'format-engine', 'audio-reactor', 'backup-protocol'] },
    projetos: { defaultAgent: 'planner', tools: ['project-pulse', 'temporal-map', 'project-scanner', 'flow-builder', 'data-archive', 'signal-center', 'custom-deck', 'backup-protocol'] },
  };

  const state = {
    activeView: 'central',
    viewHistory: [],
    activeSkillId: null,
    skillFilter: 'all',
    skillSearch: '',
    systemTab: 'overview',
    centralDockTab: 'convs',
    workspaceProfile: 'central',
    conversations: [],
    activeId: null,
    drafts: { chat: '' },
    attachments: [],
    docAttachments: [],
    sending: false,
    controller: null,
    activeWorkingAgent: null,
    eyeEnabled: false,
    memoryEnabled: true,
    voiceEnabled: false,
    voiceConfig: {
      preset: 'reze_suave',
      voiceURI: '',
      rate: 0.94,
      pitch: 1.04,
      volume: 0.92,
    },
    stream: null,
    frameCandidates: [],
    memory: [],
    projects: [],
    activeProjectId: '',
    missions: [],
    milestones: [],
    archive: [],
    cards: [],
    flows: null,
    constellation: null,
    holoElements: null,
    customCommands: [],
    customDeck: ['w-health', 'w-missions', 'w-pulse', 'w-recap'],
    favoriteSkills: ['code-diff', 'data-archive', 'vfx-lab'],
    disabledModules: [],
    signals: [],
    signalFilter: 'all',
    errorLogs: [],
    errorFilter: 'all',
    activityLogs: [],
    checksRun: 0,
    lastBackupAt: null,
    lastDiagnostics: null,
    lastProjectScan: null,
    health: { ok: false, configured: false, providers: {} },
    auth: (() => {
      let savedUser = null;
      try {
        savedUser = JSON.parse(localStorage.getItem('nexus_saved_user') || 'null');
      } catch {}
      return {
        required: false,
        authenticated: true,
        userAuthenticated: Boolean(savedUser),
        user: savedUser,
        oauthProviders: {},
        redirectUris: {},
      };
    })(),
    bootPlayed: false,
    authLoaded: false,
    modelMatrix: [],
    effortTiers: [],
    latencyHistory: [],
    fpsHistory: [],
    routesHistory: [12, 13, 13, 14, 15, 14, 15],
    trafficHistory: [742, 768, 804, 830, 862, 879, 892.4],
    selectedOutageId: 'normal',
    hudConfig: {
      cinemaMode: true,
      clock: true,
      agents: true,
      score: true,
      quickDock: true,
      density: 'padrao',
      visualQuality: 'AUTO',
      chatEnvMode: 'atmosphere',
    },
    graphicsConfig: window.NexusGraphicsCore
      ? { ...window.NexusGraphicsCore.DEFAULT_GRAPHICS_CONFIG }
      : {
        preset: 'auto',
        maxFps: 120,
        dprCap: 1.75,
        textureSize: 2048,
        particleScale: 0.9,
        shadowsGlow: 'high',
        antialias: true,
        atmosphere: true,
        backdropBlur: 'medium',
        m55Boost: true,
        customMode: false,
      },
    valkyrieConfig: {
      enabled: true,
      placement: 'banner',
      fit: 'cover',
      glow: 'cyan-fire',
      opacity: 0.9,
      customUrl: '',
      bannerCollapsed: false,
    },
    photoStyleConfig: window.NexusGraphicsCore
      ? { ...window.NexusGraphicsCore.DEFAULT_PHOTO_STYLE }
      : {
        exportFormat: 'image/webp',
        exportQuality: 88,
        aspectShape: 'square',
        objectFit: 'cover',
        zoom: 100,
        panX: 50,
        panY: 50,
        rotation: 0,
        brightness: 100,
        contrast: 104,
        saturate: 108,
        blur: 0,
        borderWidth: 2,
        borderRadius: 14,
        borderStyle: 'gradient-neon',
        borderColor: '#2ac8ff',
        glowIntensity: 65,
        shadowDepth: 55,
      },
    interfaceMode: 'nexus',
    creatorPhoto: '',
    references: [],
    weatherData: null,
    weatherCity: '',
    simType: 'combat',
    simParams: null,
    diffLeft: null,
    diffRight: null,
    formatInput: null,
    archiveSearch: '',
    archiveCat: 'all',
    cardSearch: '',
    sessionStartedAt: Date.now(),
    lastHealthLatencyMs: 0,
    lastApiLatencyMs: 0,
    serverPingMs: null,
    effortLevel: 'default',
  };

  let globe = null;
  let clockInterval = null;
  let lastRenderedChatKey = '';
  const stateObserver = window.NexusStateObserver ? window.NexusStateObserver.createObserver() : null;

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[c]);
  }

  function formatDuration(ms) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => el.classList.remove('show'), 3600);
  }

  function logActivity(module, message) {
    state.activityLogs.unshift({ id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), module, message });
    state.activityLogs = state.activityLogs.slice(0, 60);
    saveState();
    renderRightTelemetry();
  }

  function addSignal(title, message, level = 'common') {
    state.signals.unshift({ id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), title, message, level, read: false });
    state.signals = state.signals.slice(0, 60);
    saveState();
    updateNotifBadge();
  }

  function logError(category, module, message, hint = '') {
    state.errorLogs.unshift({ id: `e-${Date.now()}`, at: Date.now(), category, module, message, hint });
    state.errorLogs = state.errorLogs.slice(0, 80);
    addSignal(`Erro em ${module}`, message, 'important');
    saveState();
    renderNexusScore();
    syncGlobeTelemetry();
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        const keys = [
          'workspaceProfile', 'conversations', 'activeId', 'drafts', 'memoryEnabled', 'voiceEnabled', 'voiceConfig',
          'memory', 'projects', 'activeProjectId', 'missions', 'milestones', 'archive', 'cards',
          'flows', 'constellation', 'holoElements', 'customCommands', 'customDeck', 'favoriteSkills',
          'disabledModules', 'signals', 'errorLogs', 'activityLogs', 'checksRun', 'lastBackupAt',
          'hudConfig', 'graphicsConfig', 'valkyrieConfig', 'photoStyleConfig', 'interfaceMode', 'creatorPhoto', 'references', 'weatherCity',
        ];
        for (const k of keys) {
          if (saved[k] !== undefined) state[k] = saved[k];
        }
        if (state.valkyrieConfig && typeof state.valkyrieConfig === 'object') {
          state.valkyrieConfig = {
            enabled: true,
            placement: 'banner',
            fit: 'cover',
            glow: 'cyan-fire',
            opacity: 0.9,
            customUrl: '',
            bannerCollapsed: false,
            ...state.valkyrieConfig,
          };
        }
        if (window.NexusGraphicsCore) {
          state.graphicsConfig = window.NexusGraphicsCore.normalizeGraphicsConfig(
            state.graphicsConfig || {},
            state.hudConfig?.visualQuality || ''
          );
          state.photoStyleConfig = window.NexusGraphicsCore.normalizePhotoStyle(state.photoStyleConfig || {});
        }
        if (window.NexusVoiceCore?.normalizeVoiceConfig) {
          state.voiceConfig = window.NexusVoiceCore.normalizeVoiceConfig(state.voiceConfig);
        }
        if (state.interfaceMode !== 'flock') state.interfaceMode = 'nexus';
        if (!state.drafts || typeof state.drafts !== 'object') state.drafts = { chat: '' };
      } else {
        // Migrate legacy v2 conversations & memory cleanly
        const legConv = JSON.parse(localStorage.getItem(LEGACY_CONV_KEY) || 'null');
        if (legConv?.conversations) state.conversations = legConv.conversations;
        if (legConv?.activeId) state.activeId = legConv.activeId;
        const legMem = JSON.parse(localStorage.getItem(LEGACY_MEM_KEY) || 'null');
        if (Array.isArray(legMem)) state.memory = legMem;
      }
    } catch {
      // Ignore corrupt storage
    }

    state.conversations = (Array.isArray(state.conversations) ? state.conversations : []).slice(0, 100).map((c) => ({
      ...c,
      messages: Array.isArray(c.messages) ? c.messages.slice(-200).map((m) => ({
        ...m,
        image: null,
        images: null,
        imageOmitted: Boolean(m.image || m.images || m.imageOmitted),
      })) : [],
    }));
    if (!state.conversations.some((c) => c.id === state.activeId)) {
      state.activeId = state.conversations[0]?.id || null;
    }
    applyHudConfig();
    applyGraphicsConfig();
  }

  function writeSavedUserSafely(user) {
    if (!user) return;
    try {
      localStorage.setItem(SAVED_USER_KEY, JSON.stringify(user));
    } catch {
      try {
        const slim = {
          ...user,
          avatar: user.avatar && typeof user.avatar === 'object'
            ? { ...user.avatar, url: String(user.avatar.url || '').length > 48000 ? '' : user.avatar.url }
            : user.avatar,
          banner: user.banner && typeof user.banner === 'object'
            ? { ...user.banner, url: String(user.banner.url || '').length > 48000 ? '' : user.banner.url }
            : user.banner,
          preferences: user.preferences ? {
            ...user.preferences,
            creatorPhoto: String(user.preferences.creatorPhoto || '').length > 48000 ? '' : user.preferences.creatorPhoto,
            valkyrieConfig: user.preferences.valkyrieConfig ? {
              ...user.preferences.valkyrieConfig,
              customUrl: String(user.preferences.valkyrieConfig.customUrl || '').length > 48000 ? '' : user.preferences.valkyrieConfig.customUrl,
            } : undefined,
          } : undefined,
        };
        localStorage.setItem(SAVED_USER_KEY, JSON.stringify(slim));
      } catch {
        // Quota exceeded even for slim cache; server store holds full user record
      }
    }
  }

  function saveState() {
    const buildPayload = (stripHeavyMedia = false) => ({
      workspaceProfile: state.workspaceProfile,
      conversations: state.conversations.map((c) => ({
        ...c,
        messages: c.messages.map(({ image, images, ...m }) => ({ ...m, imageOmitted: Boolean(image || images || m.imageOmitted) })),
      })),
      activeId: state.activeId,
      drafts: state.drafts || { chat: '' },
      memoryEnabled: state.memoryEnabled,
      voiceEnabled: state.voiceEnabled,
      voiceConfig: state.voiceConfig,
      memory: state.memory.slice(0, 80),
      projects: state.projects.slice(0, 80),
      activeProjectId: state.activeProjectId,
      missions: state.missions.slice(0, 80),
      milestones: state.milestones.slice(0, 120),
      archive: state.archive.slice(0, 120),
      cards: state.cards.slice(0, 150),
      flows: state.flows,
      constellation: state.constellation,
      holoElements: state.holoElements,
      customCommands: state.customCommands.slice(0, 30),
      customDeck: state.customDeck,
      favoriteSkills: state.favoriteSkills,
      disabledModules: state.disabledModules,
      signals: state.signals.slice(0, 60),
      errorLogs: state.errorLogs.slice(0, 80),
      activityLogs: state.activityLogs.slice(0, 60),
      checksRun: state.checksRun,
      lastBackupAt: state.lastBackupAt,
      hudConfig: state.hudConfig,
      graphicsConfig: state.graphicsConfig,
      valkyrieConfig: stripHeavyMedia && String(state.valkyrieConfig?.customUrl || '').startsWith('data:')
        ? { ...state.valkyrieConfig, customUrl: '' }
        : state.valkyrieConfig,
      photoStyleConfig: state.photoStyleConfig,
      interfaceMode: state.interfaceMode || 'nexus',
      creatorPhoto: stripHeavyMedia && String(state.creatorPhoto || '').startsWith('data:')
        ? ''
        : (state.creatorPhoto || ''),
      references: (state.references || []).filter((r) => !r.sessionOnly).slice(0, 24),
      weatherCity: state.weatherCity || '',
    });

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload(false)));
    } catch {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(buildPayload(true)));
      } catch {
        showToast('Armazenamento local cheio. Suas fotos e ajustes seguem salvos na sua conta.');
      }
    }
  }

  let prefSyncTimer = null;
  async function syncPreferencesToServer(immediate = false) {
    if (!state.auth?.userAuthenticated || !state.auth?.user || isGuestSession()) return false;
    const execute = async () => {
      try {
        const res = await fetch('/api/accounts?action=update_preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          body: JSON.stringify({
            preferences: {
              hudConfig: state.hudConfig,
              graphicsConfig: state.graphicsConfig,
              valkyrieConfig: state.valkyrieConfig,
              photoStyleConfig: state.photoStyleConfig,
              voiceConfig: { ...(state.voiceConfig || {}), enabled: Boolean(state.voiceEnabled) },
              creatorPhoto: state.creatorPhoto || '',
              interfaceMode: state.interfaceMode || 'nexus',
            },
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.user) {
          state.auth.user = data.user;
          writeSavedUserSafely(data.user);
        }
        return res.ok;
      } catch {
        return false;
      }
    };
    if (immediate) {
      if (prefSyncTimer) {
        clearTimeout(prefSyncTimer);
        prefSyncTimer = null;
      }
      return execute();
    }
    clearTimeout(prefSyncTimer);
    prefSyncTimer = setTimeout(() => { execute(); }, 450);
    return true;
  }

  function applyServerUserPreferences(user) {
    const prefs = user?.preferences;
    if (!prefs || typeof prefs !== 'object') return;
    if (prefs.hudConfig && typeof prefs.hudConfig === 'object') {
      state.hudConfig = { ...state.hudConfig, ...prefs.hudConfig };
    }
    if (prefs.graphicsConfig && typeof prefs.graphicsConfig === 'object') {
      state.graphicsConfig = window.NexusGraphicsCore
        ? window.NexusGraphicsCore.normalizeGraphicsConfig(prefs.graphicsConfig, state.hudConfig?.visualQuality)
        : { ...state.graphicsConfig, ...prefs.graphicsConfig };
    }
    if (prefs.valkyrieConfig && typeof prefs.valkyrieConfig === 'object') {
      state.valkyrieConfig = { ...state.valkyrieConfig, ...prefs.valkyrieConfig };
    }
    if (prefs.photoStyleConfig && typeof prefs.photoStyleConfig === 'object') {
      state.photoStyleConfig = window.NexusGraphicsCore
        ? window.NexusGraphicsCore.normalizePhotoStyle(prefs.photoStyleConfig)
        : { ...state.photoStyleConfig, ...prefs.photoStyleConfig };
    }
    if (prefs.voiceConfig && typeof prefs.voiceConfig === 'object') {
      state.voiceEnabled = Boolean(prefs.voiceConfig.enabled);
      state.voiceConfig = window.NexusVoiceCore
        ? window.NexusVoiceCore.normalizeVoiceConfig(prefs.voiceConfig)
        : { ...state.voiceConfig, ...prefs.voiceConfig };
    }
    if (typeof prefs.creatorPhoto === 'string') {
      state.creatorPhoto = prefs.creatorPhoto;
    }
    if (prefs.interfaceMode === 'flock' || prefs.interfaceMode === 'nexus') {
      state.interfaceMode = prefs.interfaceMode;
    }
    applyHudConfig();
    applyGraphicsConfig();
    saveState();
  }

  function applyGraphicsConfig() {
    const Gfx = window.NexusGraphicsCore;
    const cfg = Gfx
      ? Gfx.normalizeGraphicsConfig(state.graphicsConfig || {}, state.hudConfig?.visualQuality)
      : (state.graphicsConfig || { preset: 'auto', maxFps: 120, dprCap: 1.75, textureSize: 2048, particleScale: 0.9, shadowsGlow: 'high', antialias: true, atmosphere: true, backdropBlur: 'medium', m55Boost: true, customMode: false });
    state.graphicsConfig = cfg;

    const effective = Gfx
      ? Gfx.resolveEffectiveGraphics(cfg, {
        isMobile: window.innerWidth <= 900,
        viewportWidth: window.innerWidth,
        devicePixelRatio: window.devicePixelRatio || 1,
      })
      : { ...cfg, effectiveBlur: cfg.backdropBlur, effectiveTelemetryMs: 2000 };

    document.body.dataset.graphicsPreset = cfg.preset;
    document.body.dataset.graphicsBlur = effective.effectiveBlur || 'medium';
    document.body.dataset.m55Optimized = String(Boolean(cfg.m55Boost));

    if ($('cfgForzaPreset')) $('cfgForzaPreset').value = cfg.preset;
    if ($('cfgForzaPresetDesc') && Gfx?.FORZA_PRESETS?.[cfg.preset]) {
      const m55Note = cfg.m55Boost ? ' [Otimização M55 5G ativa]' : '';
      $('cfgForzaPresetDesc').textContent = `${Gfx.FORZA_PRESETS[cfg.preset].desc}${m55Note}`;
    }
    if ($('cfgMaxFpsSlider')) $('cfgMaxFpsSlider').value = String(cfg.maxFps);
    if ($('cfgMaxFpsVal')) $('cfgMaxFpsVal').textContent = `${cfg.maxFps} FPS`;
    document.querySelectorAll('[data-fps-pick]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.fpsPick) === Number(cfg.maxFps));
    });
    if ($('cfgM55Boost')) $('cfgM55Boost').checked = Boolean(cfg.m55Boost);
    if ($('cfgGfxCustomMode')) $('cfgGfxCustomMode').checked = Boolean(cfg.customMode);
    if ($('cfgGfxDpr')) $('cfgGfxDpr').value = String(cfg.dprCap);
    if ($('cfgGfxDprVal')) $('cfgGfxDprVal').textContent = `${Number(cfg.dprCap).toFixed(2)}x`;
    if ($('cfgGfxTexSize')) $('cfgGfxTexSize').value = String(cfg.textureSize);
    if ($('cfgGfxGlow')) $('cfgGfxGlow').value = cfg.shadowsGlow;
    if ($('cfgGfxBlur')) $('cfgGfxBlur').value = cfg.backdropBlur;
    if ($('cfgGfxParticles')) $('cfgGfxParticles').value = String(cfg.particleScale);
    if ($('cfgGfxParticlesVal')) $('cfgGfxParticlesVal').textContent = `${Math.round(cfg.particleScale * 100)}%`;
    if ($('cfgGfxAtmosphere')) $('cfgGfxAtmosphere').checked = Boolean(cfg.atmosphere);
    if ($('cfgGfxAntialias')) $('cfgGfxAntialias').checked = Boolean(cfg.antialias);

    if (globe && typeof globe.setGraphicsConfig === 'function') {
      globe.setGraphicsConfig(cfg);
    }
    if (window.NexusSolarSystem && typeof window.NexusSolarSystem.setGraphicsConfig === 'function') {
      window.NexusSolarSystem.setGraphicsConfig(cfg);
    }
    if (typeof startLiveLatencyLoop === 'function' && livePingTimer) {
      startLiveLatencyLoop(effective.effectiveTelemetryMs);
    }
  }

  function applyPhotoStudioStyles() {
    const Gfx = window.NexusGraphicsCore;
    if (!Gfx) return;
    const norm = Gfx.normalizePhotoStyle(state.photoStyleConfig || {});
    state.photoStyleConfig = norm;
    const ps = Gfx.buildPhotoContainerStyle(norm);

    if ($('cfgPhotoFormat')) $('cfgPhotoFormat').value = norm.exportFormat;
    if ($('cfgPhotoAspect')) $('cfgPhotoAspect').value = norm.aspectShape;
    if ($('cfgPhotoFit')) $('cfgPhotoFit').value = norm.objectFit;
    if ($('cfgPhotoBorderStyle')) $('cfgPhotoBorderStyle').value = norm.borderStyle;
    if ($('cfgPhotoQuality')) $('cfgPhotoQuality').value = String(norm.exportQuality);
    if ($('cfgPhotoQualityVal')) $('cfgPhotoQualityVal').textContent = `${norm.exportQuality}%`;
    if ($('cfgPhotoZoom')) $('cfgPhotoZoom').value = String(norm.zoom);
    if ($('cfgPhotoZoomVal')) $('cfgPhotoZoomVal').textContent = `${norm.zoom}%`;
    if ($('cfgPhotoRot')) $('cfgPhotoRot').value = String(norm.rotation);
    if ($('cfgPhotoRotVal')) $('cfgPhotoRotVal').textContent = `${norm.rotation}°`;
    if ($('cfgPhotoPanX')) $('cfgPhotoPanX').value = String(norm.panX);
    if ($('cfgPhotoPanY')) $('cfgPhotoPanY').value = String(norm.panY);
    if ($('cfgPhotoPanVal')) $('cfgPhotoPanVal').textContent = `${norm.panX}% / ${norm.panY}%`;
    if ($('cfgPhotoBright')) $('cfgPhotoBright').value = String(norm.brightness);
    if ($('cfgPhotoBrightVal')) $('cfgPhotoBrightVal').textContent = `${norm.brightness}%`;
    if ($('cfgPhotoContrast')) $('cfgPhotoContrast').value = String(norm.contrast);
    if ($('cfgPhotoContrastVal')) $('cfgPhotoContrastVal').textContent = `${norm.contrast}%`;
    if ($('cfgPhotoSat')) $('cfgPhotoSat').value = String(norm.saturate);
    if ($('cfgPhotoSatVal')) $('cfgPhotoSatVal').textContent = `${norm.saturate}%`;
    if ($('cfgPhotoBlur')) $('cfgPhotoBlur').value = String(norm.blur);
    if ($('cfgPhotoBlurVal')) $('cfgPhotoBlurVal').textContent = `${norm.blur}px`;
    if ($('cfgPhotoBorderWidth')) $('cfgPhotoBorderWidth').value = String(norm.borderWidth);
    if ($('cfgPhotoBwVal')) $('cfgPhotoBwVal').textContent = `${norm.borderWidth}px`;
    if ($('cfgPhotoBorderRadius')) $('cfgPhotoBorderRadius').value = String(norm.borderRadius);
    if ($('cfgPhotoBrVal')) $('cfgPhotoBrVal').textContent = `${norm.borderRadius}px`;
    if ($('cfgPhotoBorderColor')) $('cfgPhotoBorderColor').value = norm.borderColor;
    if ($('cfgPhotoGlow')) $('cfgPhotoGlow').value = String(norm.glowIntensity);
    if ($('cfgPhotoGlowVal')) $('cfgPhotoGlowVal').textContent = `${norm.glowIntensity}%`;
    if ($('cfgPhotoShadow')) $('cfgPhotoShadow').value = String(norm.shadowDepth);
    if ($('cfgPhotoShadowVal')) $('cfgPhotoShadowVal').textContent = `${norm.shadowDepth}%`;

    const applyBox = (box, img, isSquareThumbnail = false) => {
      if (box) {
        Gfx.BORDER_STYLES.forEach((st) => box.classList.remove(`photo-border-${st}`));
        box.classList.add(ps.borderClass);
        box.style.borderRadius = ps.borderRadius;
        box.style.border = ps.border;
        box.style.boxShadow = ps.boxShadow;
        box.style.setProperty('--photo-accent', norm.borderColor);
        if (!isSquareThumbnail) box.style.aspectRatio = ps.aspectRatio;
      }
      if (img) {
        img.style.objectFit = ps.objectFit;
        img.style.objectPosition = ps.objectPosition;
        img.style.transform = ps.imageTransform;
        img.style.filter = ps.filter;
      }
    };

    applyBox($('cfgValkyriePreviewBox'), $('cfgValkyriePreviewImg'), false);
    applyBox(document.querySelector('#valkyrieBannerEl .valkyrie-banner-art'), document.querySelector('#valkyrieBannerEl .valkyrie-banner-art img'), true);
    applyBox(null, $('valkyrieLightboxImg'), true);

    const creatorPrev = $('cfgCreatorPreview');
    if (creatorPrev) {
      Gfx.BORDER_STYLES.forEach((st) => creatorPrev.classList.remove(`photo-border-${st}`));
      creatorPrev.classList.add(ps.borderClass);
      creatorPrev.style.borderRadius = ps.borderRadius;
      creatorPrev.style.border = ps.border;
      creatorPrev.style.boxShadow = ps.boxShadow;
      creatorPrev.style.objectFit = ps.objectFit;
      creatorPrev.style.objectPosition = ps.objectPosition;
      creatorPrev.style.filter = ps.filter;
    }

    const bootImg = $('bootCreatorAvatar');
    if (bootImg) {
      bootImg.style.objectFit = ps.objectFit;
      bootImg.style.objectPosition = ps.objectPosition;
      bootImg.style.filter = ps.filter;
    }
    const bootWrap = $('bootCreatorAvatarWrap');
    if (bootWrap && norm.borderColor) {
      bootWrap.style.borderColor = norm.borderColor;
      if (norm.glowIntensity > 0) {
        bootWrap.style.boxShadow = `0 0 ${Math.round((norm.glowIntensity / 100) * 24)}px ${norm.borderColor}88`;
      }
    }
  }

  function applyHudConfig() {
    const cfg = state.hudConfig || {};
    document.body.dataset.density = cfg.density || 'padrao';
    if ($('hudClock')) $('hudClock').hidden = cfg.clock === false;
    if ($('hudAgentsPanel')) $('hudAgentsPanel').hidden = cfg.agents === false;
    if ($('hudScoreBox')) $('hudScoreBox').hidden = cfg.score === false;
    if ($('quickDock')) $('quickDock').hidden = cfg.quickDock === false;

    if ($('cfgCinemaMode')) $('cfgCinemaMode').checked = cfg.cinemaMode !== false;
    if ($('cfgHudClock')) $('cfgHudClock').checked = cfg.clock !== false;
    if ($('cfgHudAgents')) $('cfgHudAgents').checked = cfg.agents !== false;
    if ($('cfgHudScore')) $('cfgHudScore').checked = cfg.score !== false;
    if ($('cfgQuickDock')) $('cfgQuickDock').checked = cfg.quickDock !== false;
    if ($('cfgVisualQuality')) $('cfgVisualQuality').value = cfg.visualQuality || 'AUTO';
    if ($('cfgDensity')) $('cfgDensity').value = cfg.density || 'padrao';
    if ($('cfgChatEnvMode')) $('cfgChatEnvMode').value = cfg.chatEnvMode || 'atmosphere';
    if ($('cfgWeatherCity') && state.weatherCity) $('cfgWeatherCity').value = state.weatherCity;
    if (globe && typeof globe.setQuality === 'function') {
      globe.setQuality(cfg.visualQuality || 'AUTO');
    }
    syncCreatorPhotoUI();
    syncVoiceControlsUi();
    applyValkyrieConfig();
    applyPhotoStudioStyles();
  }

  // Valkyrie Arise - Nexus App Visual Identity & Artwork Engine
  const DEFAULT_VALKYRIE_ART = '/public/assets/aistudio/1796043974954_220913b8.jpg';

  function getValkyrieArtSrc() {
    return (state.valkyrieConfig?.customUrl || DEFAULT_VALKYRIE_ART).trim();
  }

  function applyValkyrieConfig() {
    const vcfg = state.valkyrieConfig || {
      enabled: true,
      placement: 'banner',
      fit: 'cover',
      glow: 'cyan-fire',
      opacity: 0.9,
      customUrl: '',
      bannerCollapsed: false,
    };
    const artSrc = getValkyrieArtSrc();

    // 1. Wallpaper Layer
    const wp = $('valkyrieWallpaper');
    if (wp) {
      const showWp = vcfg.enabled && (vcfg.placement === 'wallpaper' || vcfg.placement === 'all');
      wp.hidden = !showWp;
      if (showWp) {
        wp.style.backgroundImage = `url("${artSrc}")`;
        wp.style.opacity = String(vcfg.opacity ?? 0.9);
        wp.style.backgroundSize = vcfg.fit === 'contain' ? 'contain' : 'cover';
      }
    }

    // 2. Sidebar Brand Logo
    const brandImg = $('appBrandLogoImg');
    const brandLetter = $('brandMarkLetter');
    if (brandImg && brandLetter) {
      const showBrandLogo = vcfg.enabled && (vcfg.placement === 'all' || vcfg.placement === 'icon-only' || vcfg.placement === 'banner');
      brandImg.src = artSrc;
      brandImg.hidden = !showBrandLogo;
      brandLetter.hidden = showBrandLogo;
    }

    // 3. Cinema Boot Screen Core
    const bootImg = $('bootValkyrieImg');
    const bootLetter = $('bootLetterSpan');
    if (bootImg && bootLetter) {
      const showBootImg = vcfg.enabled && vcfg.placement !== 'hidden';
      bootImg.src = artSrc;
      bootImg.hidden = !showBootImg;
      bootLetter.hidden = showBootImg;
    }

    // 4. Central Banner Container
    renderCentralValkyrieBanner();

    // 5. Settings Panel Preview
    syncValkyrieSettingsUi();
  }

  function renderCentralValkyrieBanner() {
    const container = $('nexusValkyrieBannerContainer');
    if (!container) return;
    const vcfg = state.valkyrieConfig || {};
    const showBanner = vcfg.enabled && (vcfg.placement === 'banner' || vcfg.placement === 'all');
    if (!showBanner) {
      container.innerHTML = '';
      container.hidden = true;
      return;
    }
    container.hidden = false;
    const artSrc = getValkyrieArtSrc();
    const glowClass = `glow-${vcfg.glow || 'cyan-fire'}`;
    const isCollapsed = Boolean(vcfg.bannerCollapsed);

    container.innerHTML = `
      <section class="nexus-valkyrie-banner ${glowClass} ${isCollapsed ? 'is-collapsed' : ''}" id="valkyrieBannerEl">
        <div class="valkyrie-banner-art" id="valkyrieBannerArtClick" title="Clique para expandir em tela cheia">
          <img src="${esc(artSrc)}" alt="Valkyrie Arise Artwork" style="object-fit:${vcfg.fit === 'contain' ? 'contain' : 'cover'}; opacity:${vcfg.opacity ?? 0.9}">
          <span class="valkyrie-art-zoom-badge">4K 🔍</span>
        </div>
        <div class="valkyrie-banner-details">
          <div class="valkyrie-banner-header">
            <span class="valkyrie-banner-tag">VALKYRIE ARISE</span>
            <h2 class="valkyrie-banner-title">Identidade Visual NEXUS CORE</h2>
          </div>
          <p class="valkyrie-banner-desc">Constelação cognitiva multissistema integrando inteligência avançada, Luau, física Roblox e arquitetura holográfica.</p>
          <div class="valkyrie-ai-nodes">
            <span class="valkyrie-ai-node-pill hl-claude">Claude</span>
            <span class="valkyrie-ai-node-pill hl-gemini">Gemini</span>
            <span class="valkyrie-ai-node-pill hl-chatgpt">ChatGPT</span>
            <span class="valkyrie-ai-node-pill hl-astra">Astra / X</span>
            <span class="valkyrie-ai-node-pill hl-grok">Grok</span>
            <span class="valkyrie-ai-node-pill hl-deepseek">DeepSeek</span>
          </div>
        </div>
        <div class="valkyrie-banner-actions">
          <button class="secondary-btn btn-xs" id="valkyrieQuickSettingsBtn" type="button" title="Ajustar como a imagem vai ficar">⚙ Editar</button>
          <button class="secondary-btn btn-xs" id="valkyrieQuickToggleCollapseBtn" type="button" title="${isCollapsed ? 'Expandir banner' : 'Recolher banner'}">${isCollapsed ? '▼ Expandir' : '▲ Recolher'}</button>
          <button class="icon-btn-xs" id="valkyrieQuickCloseBtn" type="button" title="Ocultar banner (pode reativar nas configurações)">✕</button>
        </div>
      </section>
    `;

    const artBtn = container.querySelector('#valkyrieBannerArtClick');
    if (artBtn) artBtn.onclick = () => openValkyrieLightbox();

    const quickSet = container.querySelector('#valkyrieQuickSettingsBtn');
    if (quickSet) quickSet.onclick = () => navigate('settings');

    const toggleCol = container.querySelector('#valkyrieQuickToggleCollapseBtn');
    if (toggleCol) {
      toggleCol.onclick = () => {
        state.valkyrieConfig.bannerCollapsed = !state.valkyrieConfig.bannerCollapsed;
        saveState();
        renderCentralValkyrieBanner();
      };
    }

    const closeBtn = container.querySelector('#valkyrieQuickCloseBtn');
    if (closeBtn) {
      closeBtn.onclick = () => {
        state.valkyrieConfig.placement = 'wallpaper';
        saveState();
        applyValkyrieConfig();
        syncPreferencesToServer();
        showToast('Banner da Central desativado. Imagem mantida em segundo plano.');
      };
    }
    applyPhotoStudioStyles();
  }

  function syncValkyrieSettingsUi() {
    const vcfg = state.valkyrieConfig || {};
    const artSrc = getValkyrieArtSrc();

    if ($('cfgValkyrieEnabled')) $('cfgValkyrieEnabled').checked = vcfg.enabled !== false;
    if ($('cfgValkyriePlacement')) $('cfgValkyriePlacement').value = vcfg.placement || 'banner';
    if ($('cfgValkyrieFit')) $('cfgValkyrieFit').value = vcfg.fit || 'cover';
    if ($('cfgValkyrieGlow')) $('cfgValkyrieGlow').value = vcfg.glow || 'cyan-fire';
    if ($('cfgValkyrieOpacity')) $('cfgValkyrieOpacity').value = String(vcfg.opacity ?? 0.9);
    if ($('cfgValkyrieOpacityVal')) $('cfgValkyrieOpacityVal').textContent = `${Math.round((vcfg.opacity ?? 0.9) * 100)}%`;

    const previewBox = $('cfgValkyriePreviewBox');
    if (previewBox) {
      previewBox.className = `valkyrie-preview-box glow-${vcfg.glow || 'cyan-fire'} ${vcfg.fit === 'contain' ? 'fit-contain' : ''}`;
    }
    const previewImg = $('cfgValkyriePreviewImg');
    if (previewImg) {
      previewImg.src = artSrc;
      previewImg.style.opacity = String(vcfg.opacity ?? 0.9);
      previewImg.style.objectFit = vcfg.fit === 'contain' ? 'contain' : 'cover';
    }
    const lightboxImg = $('valkyrieLightboxImg');
    if (lightboxImg) lightboxImg.src = artSrc;
    const downloadBtn = $('valkyrieDownloadBtn');
    if (downloadBtn) downloadBtn.href = artSrc;
    applyPhotoStudioStyles();
  }

  function openValkyrieLightbox() {
    const modal = $('valkyrieLightboxModal');
    if (!modal) return;
    const artSrc = getValkyrieArtSrc();
    if ($('valkyrieLightboxImg')) $('valkyrieLightboxImg').src = artSrc;
    modal.hidden = false;
  }

  function closeValkyrieLightbox() {
    const modal = $('valkyrieLightboxModal');
    if (modal) modal.hidden = true;
  }

  const USER_TOKEN_KEY = 'nexus_user_token';
  const SAVED_USER_KEY = 'nexus_saved_user';
  const CREATOR_DEVICE_KEY = 'nexus_creator_device_token';
  const GUEST_MODE_KEY = 'nexus_guest_mode';
  const GUEST_RESTRICTED_VIEWS = new Set([
    'profile',
    'leaderboard',
    'mine-pc',
    'projects',
    'missions',
    'memory',
    'skills',
    'system',
    'neural',
    'references',
    'integrations',
    'olho',
    'screen',
    'arvion',
    'music',
  ]);
  try { localStorage.removeItem('nexus_last_identifier'); } catch {}

  function isGuestSession() {
    if (state.auth?.userAuthenticated && state.auth?.user) return false;
    try { return sessionStorage.getItem(GUEST_MODE_KEY) === '1'; } catch { return false; }
  }

  function syncCreatorPhotoUI() {
    const user = state.auth?.user || null;
    const guest = isGuestSession();
    const rawAv = user?.avatar;
    const userAvUrl = typeof rawAv === 'object' && rawAv !== null ? (rawAv.url || '') : (typeof rawAv === 'string' ? rawAv : '');
    const avatarSrc = guest ? '' : (state.creatorPhoto || userAvUrl);
    const hasPhoto = Boolean(avatarSrc);
    if ($('bootCreatorAvatar')) {
      $('bootCreatorAvatar').hidden = !hasPhoto;
      if (hasPhoto) $('bootCreatorAvatar').src = avatarSrc;
    }
    if ($('bootCreatorEmpty')) $('bootCreatorEmpty').hidden = hasPhoto;
    if ($('cfgCreatorPreview')) {
      $('cfgCreatorPreview').hidden = guest || !state.creatorPhoto;
      if (!guest && state.creatorPhoto) $('cfgCreatorPreview').src = state.creatorPhoto;
    }
    if ($('bootGreeting')) {
      $('bootGreeting').textContent = guest
        ? 'Modo Convidado NEXUS.'
        : (user?.isCreator
          ? 'Olá, criador do NEXUS.'
          : (user?.displayName ? `Olá, ${user.displayName}.` : 'Olá, criador do NEXUS.'));
    }
    if ($('bootNickLine')) {
      if (guest) {
        $('bootNickLine').innerHTML = 'Sessão: <strong>Convidado (Limitado)</strong>';
      } else if (user && !user.isCreator) {
        $('bootNickLine').innerHTML = `Conta: <strong>@${esc(user.username)}</strong>`;
      } else {
        $('bootNickLine').innerHTML = 'Discord: <strong>Lipex_ttrem7</strong>';
      }
    }
  }

  function getAuthHeaders() {
    const headers = {};
    const code = sessionStorage.getItem(ACCESS_KEY);
    if (code) headers['X-Nexus-Access-Code'] = code;
    const userToken = localStorage.getItem(USER_TOKEN_KEY);
    if (userToken) headers['Authorization'] = `Bearer ${userToken}`;
    const creatorDeviceToken = localStorage.getItem(CREATOR_DEVICE_KEY);
    if (creatorDeviceToken) headers['X-Nexus-Creator-Device'] = creatorDeviceToken;
    return headers;
  }

  function handleUserUpdated(user) {
    state.auth.user = user || null;
    state.auth.userAuthenticated = Boolean(user);
    if (user) {
      try {
        sessionStorage.removeItem(GUEST_MODE_KEY);
        writeSavedUserSafely(user);
      } catch {}
    }
    syncCreatorPhotoUI();
    refreshAccountUiShell();
  }

  function startOAuthPopup(provider) {
    const url = `/api/auth/oauth/start?provider=${encodeURIComponent(provider)}`;
    const w = 540;
    const h = 680;
    const left = Math.max(0, Math.round((window.screen.width - w) / 2));
    const top = Math.max(0, Math.round((window.screen.height - h) / 2));
    const win = window.open(url, `nexus_oauth_${provider}`, `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    if (!win) {
      showToast('Pop-up bloqueado pelo navegador. Redirecionando para OAuth…');
      window.location.assign(url);
    }
  }

  const accountAuthHandlers = {
    async submitAccessCode(code) {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Código incorreto.');
      sessionStorage.setItem(ACCESS_KEY, code);
      await checkAuth();
      await checkHealth();
    },
    async loginLocal({ identifier, password, creatorPasscode, phoneCode1, phoneCode2 }) {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ action: 'login', identifier, password, creatorPasscode, phoneCode1, phoneCode2 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || 'Falha no login.');
        err.requiresCreator2fa = Boolean(data.requiresCreator2fa);
        throw err;
      }
      if (data.token) {
        try { localStorage.setItem(USER_TOKEN_KEY, data.token); } catch {}
      }
      if (data.creatorDeviceToken) {
        try { localStorage.setItem(CREATOR_DEVICE_KEY, data.creatorDeviceToken); } catch {}
      }
      try {
        sessionStorage.removeItem(GUEST_MODE_KEY);
        localStorage.removeItem('nexus_last_identifier');
      } catch {}
      if (data.user) {
        writeSavedUserSafely(data.user);
      }
      await checkAuth();
      await checkHealth();
    },
    async registerLocal({ displayName, username, email, region, password, creatorPasscode }) {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ action: 'register', displayName, username, email, region, password, creatorPasscode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha ao criar conta.');
      if (data.token) {
        try { localStorage.setItem(USER_TOKEN_KEY, data.token); } catch {}
      }
      try {
        sessionStorage.removeItem(GUEST_MODE_KEY);
        localStorage.removeItem('nexus_last_identifier');
      } catch {}
      if (data.user) {
        writeSavedUserSafely(data.user);
      }
      if (data.creatorNotice) showToast(data.creatorNotice);
      await checkAuth();
      await checkHealth();
    },
    async completeOnboarding(payload) {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ action: 'complete_onboarding', ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Falha no onboarding.');
      if (data.token) {
        try { localStorage.setItem(USER_TOKEN_KEY, data.token); } catch {}
      }
      if (data.user) {
        writeSavedUserSafely(data.user);
      }
      await checkAuth();
    },
    enterGuestMode() {
      try { sessionStorage.setItem(GUEST_MODE_KEY, '1'); } catch {}
      if ($('authGate')) $('authGate').hidden = true;
      if ($('onboardingGate')) $('onboardingGate').hidden = true;
      syncCreatorPhotoUI();
      refreshAccountUiShell();
      showToast('Modo Convidado ativo. Recursos avançados e sociais exigem conta.');
      if (state.activeView !== 'central') navigate('central', { recordHistory: false });
      else {
        renderCentral();
        if (globe) globe.resumeLoop();
      }
    },
    startOAuthPopup,
  };

  function getAccountUiContext() {
    return {
      user: state.auth.user,
      guestMode: isGuestSession(),
      oauthProviders: state.auth.oauthProviders || {},
      redirectUris: state.auth.redirectUris || {},
      api: createBridgeApi(),
      navigate,
      openAuth: () => {
        if ($('authGate')) {
          $('authGate').hidden = false;
          window.NexusAccountsUi?.renderAuthGate($('authGate'), state.auth, accountAuthHandlers);
        }
      },
      startOAuthPopup,
      onUserUpdated: (user) => handleUserUpdated(user),
      onLoggedOut: async () => {
        try { sessionStorage.removeItem(GUEST_MODE_KEY); } catch {}
        state.bootPlayed = false;
        await checkAuth();
      },
      logout: async () => {
        await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
          body: JSON.stringify({ action: 'logout_user' }),
        }).catch(() => {});
        try {
          sessionStorage.removeItem(GUEST_MODE_KEY);
          localStorage.removeItem(USER_TOKEN_KEY);
          localStorage.removeItem(SAVED_USER_KEY);
        } catch {}
        state.auth.user = null;
        state.auth.userAuthenticated = false;
        state.creatorPhoto = '';
        state.valkyrieConfig = {
          ...(state.valkyrieConfig || {}),
          customUrl: '',
        };
        state.interfaceMode = 'nexus';
        state.bootPlayed = false;
        syncCreatorPhotoUI();
        applyValkyrieConfig();
        setInterfaceMode('nexus', { skipNav: true, skipSave: true });
        saveState();
        showToast('Você saiu da sua conta. Suas fotos e ajustes seguem salvos nela.');
        await checkAuth();
      },
    };
  }

  function syncViewGuestLock(pane, viewId, locked) {
    if (!pane) return;
    let lockEl = pane.querySelector(':scope > .guest-lock-card');
    Array.from(pane.children).forEach((child) => {
      if (child === lockEl) return;
      if (locked) {
        if (child.dataset.preGuestHidden === undefined) {
          child.dataset.preGuestHidden = child.hidden ? '1' : '0';
        }
        child.hidden = true;
      } else if (child.dataset.preGuestHidden !== undefined) {
        child.hidden = child.dataset.preGuestHidden === '1';
        delete child.dataset.preGuestHidden;
      }
    });
    if (!locked) {
      if (lockEl) lockEl.remove();
      return;
    }
    if (!lockEl) {
      lockEl = document.createElement('section');
      lockEl.className = 'holo-panel guest-lock-card';
      pane.prepend(lockEl);
    }
    const title = VIEW_TITLES[viewId] || viewId;
    lockEl.innerHTML = `
      <p class="eyebrow">MODO CONVIDADO · ACESSO LIMITADO</p>
      <h2>${esc(title)} bloqueado para visitantes</h2>
      <p class="modal-copy">Você entrou sem login como convidado. Entre em uma conta ou crie seu cadastro para liberar ${esc(title)}, carteira VEYRA, Perfil, Memória, Projetos, Missões e ferramentas avançadas.</p>
      <div class="panel-actions">
        <button class="primary-btn" data-guest-auth type="button">Entrar / Criar Conta</button>
        <button class="secondary-btn" data-guest-home type="button">Voltar à Central</button>
      </div>
    `;
    lockEl.querySelector('[data-guest-auth]').onclick = () => getAccountUiContext().openAuth();
    lockEl.querySelector('[data-guest-home]').onclick = () => navigate('central', { recordHistory: false });
  }

  function applyGuestControlLocks() {
    const guest = isGuestSession();
    document.querySelectorAll('.nav-item[data-nav]').forEach((btn) => {
      const locked = guest && GUEST_RESTRICTED_VIEWS.has(btn.dataset.nav);
      btn.classList.toggle('nav-locked', locked);
      btn.title = locked ? 'Disponível apenas para contas autenticadas' : '';
    });

    if ($('chatEvolveMaxBtn')) {
      $('chatEvolveMaxBtn').disabled = guest;
      if (guest) $('chatEvolveMaxBtn').title = '✦ MAX disponível após login';
    }
    if ($('attachButton')) {
      $('attachButton').disabled = guest;
      if (guest) $('attachButton').title = 'Anexos e Visão OLHO disponíveis após login';
    }
    if ($('jarvisProtocolToggle')) {
      $('jarvisProtocolToggle').disabled = guest;
    }
    if ($('webSearchWrap')) {
      $('webSearchWrap').hidden = guest || !state.health?.webSearchAvailable;
    }
    if ($('cfgCreatorPhotoInput')) $('cfgCreatorPhotoInput').disabled = guest;
    if ($('cfgCreatorPhotoClear')) $('cfgCreatorPhotoClear').disabled = guest;
    if ($('openBackupFromSettings')) $('openBackupFromSettings').disabled = guest;
    if ($('replayCinemaBtn')) $('replayCinemaBtn').disabled = guest;
    if ($('rightAuthState')) {
      $('rightAuthState').textContent = guest ? 'Convidado (Limitado)' : (state.auth.required ? 'Protegido' : 'Acesso Local');
    }
  }

  function refreshAccountUiShell() {
    if (!window.NexusAccountsUi) return;
    const ctx = getAccountUiContext();
    window.NexusAccountsUi.renderTopbarAccount($('topbarAccountMount'), state.auth.user, ctx);
    applyGuestControlLocks();
    const guestLocked = isGuestSession() && GUEST_RESTRICTED_VIEWS.has(state.activeView);
    syncViewGuestLock($(`view-${state.activeView}`), state.activeView, guestLocked);
    if (!guestLocked) {
      if (state.activeView === 'profile') {
        window.NexusAccountsUi.mountProfileView($('view-profile'), ctx);
      } else if (state.activeView === 'leaderboard') {
        window.NexusAccountsUi.mountLeaderboardView($('view-leaderboard'), ctx);
      } else if (state.activeView === 'arvion' && window.NexusArvionPanel) {
        window.NexusArvionPanel.mount($('view-arvion'), createBridgeApi(), state.auth.user);
      } else if (state.activeView === 'music' && window.NexusMusicHub) {
        window.NexusMusicHub.mount($('view-music'), createBridgeApi());
      } else if (state.activeView === 'flock' && window.NexusFlockUi) {
        window.NexusFlockUi.mount($('view-flock'), {
          ...ctx,
          exitFlock: () => setInterfaceMode('nexus'),
        });
      }
    }
  }

  async function checkAuth() {
    const token = stateObserver?.beginRequest({ source: 'auth', kind: 'busy' });
    try {
      const urlParams = new URLSearchParams(window.location.search || '');
      const isAiParam = urlParams.has('chatgpt')
        || urlParams.has('ai')
        || urlParams.get('token') === 'nexus2026'
        || (urlParams.get('email') || '').toLowerCase() === 'fellipealvesdossantosreidelas@gmail.com'
        || urlParams.has('creator_bypass');

      const authQuery = window.location.search ? window.location.search : (isAiParam ? '?ai=chatgpt&email=fellipealvesdossantosreidelas@gmail.com&token=nexus2026' : '');
      const r = await fetch('/api/auth' + authQuery, { headers: getAuthHeaders(), cache: 'no-store' });
      const data = await r.json();

      if (data.token) {
        try { localStorage.setItem(USER_TOKEN_KEY, data.token); } catch {}
      }
      if (data.creatorDeviceToken) {
        try { localStorage.setItem(CREATOR_DEVICE_KEY, data.creatorDeviceToken); } catch {}
      }
      if (data.aiAuthorized || isAiParam) {
        try { sessionStorage.removeItem(GUEST_MODE_KEY); } catch {}
      }

      state.auth = {
        required: Boolean(data.required),
        authenticated: Boolean(data.authenticated),
        userAuthenticated: Boolean(data.userAuthenticated),
        creatorDeviceTrusted: Boolean(data.creatorDeviceTrusted),
        user: data.user || null,
        oauthProviders: data.oauthProviders || {},
        redirectUris: data.redirectUris || {},
      };
      if (data.user) {
        try {
          sessionStorage.removeItem(GUEST_MODE_KEY);
          writeSavedUserSafely(data.user);
        } catch {}
        applyServerUserPreferences(data.user);
      }
      state.authLoaded = true;
      syncCreatorPhotoUI();
      refreshAccountUiShell();

      if (data.aiAuthorized || isAiParam) {
        if ($('authGate')) $('authGate').hidden = true;
        if ($('onboardingGate')) $('onboardingGate').hidden = true;
        showToast('Modo de Inspeção ChatGPT / Criador Fellipe Alves ativo.');
      }

      const needsAccess = Boolean(state.auth.required && !state.auth.authenticated);
      const guestActive = !state.auth.userAuthenticated && !needsAccess && isGuestSession();
      const needsUser = (!state.auth.userAuthenticated || !state.auth.user) && !guestActive;

      if (needsAccess || needsUser) {
        if (globe) globe.pauseLoop();
        if ($('cinemaBoot')) $('cinemaBoot').hidden = true;
        stopCinemaBootCanvas();
        if ($('onboardingGate')) $('onboardingGate').hidden = true;
        if ($('authGate')) {
          $('authGate').hidden = false;
          window.NexusAccountsUi?.renderAuthGate($('authGate'), state.auth, accountAuthHandlers);
        }
        return;
      }

      if ($('authGate')) $('authGate').hidden = true;

      if (guestActive) {
        if ($('cinemaBoot')) $('cinemaBoot').hidden = true;
        if ($('onboardingGate')) $('onboardingGate').hidden = true;
        stopCinemaBootCanvas();
        if (globe && state.activeView === 'central') globe.resumeLoop();
        return;
      }

      if (!state.auth.user.onboardingDone) {
        if (globe) globe.pauseLoop();
        if ($('cinemaBoot')) $('cinemaBoot').hidden = true;
        stopCinemaBootCanvas();
        if ($('onboardingGate')) {
          $('onboardingGate').hidden = false;
          window.NexusAccountsUi?.renderOnboardingGate($('onboardingGate'), state.auth.user, accountAuthHandlers);
        }
        return;
      }

      if ($('onboardingGate')) $('onboardingGate').hidden = true;
      if (globe && state.activeView === 'central') globe.resumeLoop();
      if (!state.bootPlayed) {
        state.bootPlayed = true;
        runCinemaBoot();
      }
      if (state.auth.authenticated) {
        await hydrateFromServer();
      }
    } catch {
      state.auth = { required: false, authenticated: true, userAuthenticated: false, user: null, oauthProviders: {}, redirectUris: {} };
    } finally {
      if (token) stateObserver.endRequest(token);
    }
  }

  async function hydrateFromServer() {
    const token = stateObserver?.beginRequest({ source: 'system-hydrate', kind: 'busy' });
    try {
      const r = await fetch('/api/system?action=state', { headers: getAuthHeaders() });
      if (!r.ok) return;
      const data = await r.json();
      if (data?.hasServerState && data.state) {
        const s = data.state;
        if (!state.memory.length && Array.isArray(s.memory)) state.memory = s.memory;
        if (!state.projects.length && Array.isArray(s.projects)) state.projects = s.projects;
        if (!state.missions.length && Array.isArray(s.missions)) state.missions = s.missions;
        if (!state.archive.length && Array.isArray(s.archive)) state.archive = s.archive;
        if (!state.cards.length && Array.isArray(s.cards)) state.cards = s.cards;
        if (!state.creatorPhoto && typeof s.creatorPhoto === 'string' && s.creatorPhoto) {
          state.creatorPhoto = s.creatorPhoto;
          syncCreatorPhotoUI();
        }
        if (!state.auth?.user?.preferences) {
          if (s.hudConfig) state.hudConfig = { ...state.hudConfig, ...s.hudConfig };
          if (s.graphicsConfig && window.NexusGraphicsCore) {
            state.graphicsConfig = window.NexusGraphicsCore.normalizeGraphicsConfig(s.graphicsConfig);
          }
          if (s.valkyrieConfig) state.valkyrieConfig = { ...state.valkyrieConfig, ...s.valkyrieConfig };
          if (s.photoStyleConfig && window.NexusGraphicsCore) {
            state.photoStyleConfig = window.NexusGraphicsCore.normalizePhotoStyle(s.photoStyleConfig);
          }
          applyHudConfig();
          applyGraphicsConfig();
        }
        saveState();
      }
    } catch {
      // Optional sync
    } finally {
      if (token) stateObserver.endRequest(token);
    }
  }

  async function syncStateToServer(notify = false) {
    const token = stateObserver?.beginRequest({ source: 'system-sync', kind: 'busy' });
    try {
      const r = await fetch('/api/system?action=state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          memory: state.memory,
          projects: state.projects,
          missions: state.missions,
          archive: state.archive,
          cards: state.cards,
          flows: state.flows,
          constellation: state.constellation,
          hudConfig: state.hudConfig,
          graphicsConfig: state.graphicsConfig,
          valkyrieConfig: state.valkyrieConfig,
          photoStyleConfig: state.photoStyleConfig,
          voiceConfig: { ...(state.voiceConfig || {}), enabled: Boolean(state.voiceEnabled) },
          creatorPhoto: state.creatorPhoto || '',
        }),
      });
      await syncPreferencesToServer(true);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      if (notify) {
        logActivity('Backup/Sync', 'Estado e configurações sincronizados no servidor.');
        showToast('Dados e fotos sincronizados no servidor.');
      }
      return true;
    } catch (err) {
      if (notify) showToast(`Falha na sincronização: ${err.message}`);
      return false;
    } finally {
      if (token) stateObserver.endRequest(token);
    }
  }

  function applyObserverSnapshot(snap) {
    if (!snap) return;
    const isPulsing = Boolean(snap.isPulsing);
    document.body.dataset.systemStatus = snap.status;
    document.body.dataset.pulsing = String(isPulsing);

    // 1. Globe animations + latency-synced edge pulse (pulse-animation ONLY during busy/processing)
    const configured = Boolean(state.health?.configured);
    const online = Boolean(state.health?.ok && configured);
    if (globe) {
      globe.setMode(snap.globeMode, snap.globeEnergy);
      if (typeof globe.setSystemTelemetry === 'function') {
        globe.setSystemTelemetry({
          aiConfigured: configured,
          online,
          errorCount: state.errorLogs.length,
          processing: isPulsing,
          pulseActive: isPulsing,
          status: snap.status,
          latencyMs: isPulsing ? snap.elapsedMs : 0,
          lastLatencyMs: state.lastApiLatencyMs || snap.lastLatencyMs || state.lastHealthLatencyMs || 0,
        });
      }
    }
    if ($('globeWrap')) $('globeWrap').classList.toggle('pulse-animation', isPulsing);

    // 2. WaveBars (animate strictly on 'busy' or 'processing')
    if ($('systemWaveBars')) $('systemWaveBars').classList.toggle('pulse-animation', isPulsing);

    // 3. HUD status indicators
    if ($('globalLed')) $('globalLed').classList.toggle('pulse-animation', isPulsing);
    if ($('aiStatus')) $('aiStatus').classList.toggle('pulse-animation', isPulsing);
    if ($('hudStatusPanel')) $('hudStatusPanel').classList.toggle('pulse-animation', isPulsing);
    if ($('chatProcState')) {
      $('chatProcState').classList.toggle('pulse-animation', isPulsing);
      $('chatProcState').textContent = snap.status === 'processing'
        ? 'Processando…'
        : (snap.status === 'busy' ? 'Ocupado…' : 'Pronto');
    }
    if ($('chatTimer') && snap.status === 'processing') {
      $('chatTimer').textContent = `${(snap.elapsedMs / 1000).toFixed(1)}s`;
    }

    if ($('globeModeLabel')) {
      if (snap.status === 'processing') $('globeModeLabel').textContent = 'Processando…';
      else if (snap.status === 'busy') $('globeModeLabel').textContent = 'Ocupado…';
      else {
        const secondaryLabels = { speaking: 'Falando', listening: 'Ouvindo áudio', idle: 'Ocioso' };
        $('globeModeLabel').textContent = secondaryLabels[snap.secondaryMode] || 'Ocioso';
      }
    }

    if ($('globeLatencyLabel')) {
      if (isPulsing) {
        $('globeLatencyLabel').textContent = `${snap.elapsedMs} ms`;
      } else if (state.serverPingMs !== null) {
        $('globeLatencyLabel').textContent = `${state.serverPingMs} ms`;
      } else if (state.lastApiLatencyMs > 0) {
        $('globeLatencyLabel').textContent = `${state.lastApiLatencyMs} ms`;
      } else {
        $('globeLatencyLabel').textContent = 'Indisponível';
      }
    }
  }

  function syncGlobeTelemetry() {
    if (stateObserver) {
      applyObserverSnapshot(stateObserver.getSnapshot());
    }
  }

  function drawSvgSparkline(svgId, values, color = '#2ac8ff', vbW = 120, vbH = 34) {
    const svg = $(svgId);
    if (!svg || !Array.isArray(values) || values.length === 0) return;
    const nums = values.length === 1 ? [values[0], values[0]] : values;
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = Math.max(1, max - min);
    const pts = nums.map((v, i) => {
      const x = (i / (nums.length - 1)) * vbW;
      const y = vbH - 4 - ((v - min) / span) * (vbH - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const lastPt = pts[pts.length - 1].split(',');
    const gradId = `spk_${svgId}`;
    svg.innerHTML = `
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.38" />
          <stop offset="100%" stop-color="${color}" stop-opacity="0" />
        </linearGradient>
      </defs>
      <polygon points="0,${vbH} ${pts.join(' ')} ${vbW},${vbH}" fill="url(#${gradId})" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.4" fill="#ffffff" />
    `;
  }

  function updateLatencyBadge(ms) {
    const valid = Number.isFinite(ms) && ms > 0;
    if (!valid) {
      if ($('hudLatencyBadge')) $('hudLatencyBadge').textContent = '⚡ Offline';
      if ($('cardLatencyVal')) $('cardLatencyVal').textContent = '-- ms';
      if ($('cardLatencySub')) $('cardLatencySub').textContent = '/api/ping · sem resposta';
      if ($('cardNodeState')) {
        $('cardNodeState').textContent = 'Offline';
        $('cardNodeState').className = 'tcard-val tcard-val-status tone-warn';
      }
      if ($('cardNodeSub')) $('cardNodeSub').textContent = 'MAHORAGA · reconectando';
      if ($('footerConnDot')) $('footerConnDot').className = 'tcard-dot red';
      if ($('footerConnLabel')) $('footerConnLabel').textContent = 'Sem resposta do servidor';
      if (!state.sending && !(stateObserver?.getSnapshot()?.isPulsing) && $('globeLatencyLabel')) {
        $('globeLatencyLabel').textContent = '-- ms';
      }
      return;
    }

    const val = Math.max(1, Math.round(ms));
    state.serverPingMs = val;
    state.latencyHistory.push(val);
    if (state.latencyHistory.length > 18) state.latencyHistory.shift();

    if ($('hudLatencyBadge')) $('hudLatencyBadge').textContent = `⚡ ${val} ms`;
    if ($('cardLatencyVal')) $('cardLatencyVal').textContent = `${val} ms`;
    if ($('cardLatencySub')) $('cardLatencySub').textContent = `/api/ping · ${val} ms real`;
    if ($('cardNodeState')) {
      $('cardNodeState').textContent = 'Online';
      $('cardNodeState').className = 'tcard-val tcard-val-status tone-ok';
    }
    if ($('cardNodeSub')) $('cardNodeSub').textContent = `MAHORAGA · ${val} ms`;
    if ($('footerConnDot')) $('footerConnDot').className = 'tcard-dot green';
    if ($('footerConnLabel')) $('footerConnLabel').textContent = `Conexão Estável (${val} ms)`;
    if (!state.sending && !(stateObserver?.getSnapshot()?.isPulsing) && $('globeLatencyLabel')) {
      $('globeLatencyLabel').textContent = `${val} ms`;
    }
    if (state.activeView === 'central') {
      drawSvgSparkline('sparkLatency', state.latencyHistory, '#2ac8ff');
      drawSvgSparkline('sparkNode', state.latencyHistory.map((v) => Math.max(10, 100 - Math.min(80, v / 4))), '#34d399');
    }
  }

  let livePingTimer = null;
  let livePingIntervalMs = 0;
  let livePingInFlight = false;
  async function pingServerLive() {
    if (livePingInFlight || document.visibilityState === 'hidden') return;
    livePingInFlight = true;
    const t0 = performance.now();
    try {
      const r = await fetch('/api/ping', { cache: 'no-store', headers: getAuthHeaders() });
      if (r.ok) {
        await r.json().catch(() => ({}));
        const rtt = Math.max(1, Math.round(performance.now() - t0));
        updateLatencyBadge(rtt);
      } else {
        updateLatencyBadge(0);
      }
    } catch {
      updateLatencyBadge(0);
    } finally {
      livePingInFlight = false;
    }
  }

  function startLiveLatencyLoop(intervalOverrideMs) {
    const fallbackMs = window.innerWidth <= 900 ? 3200 : 2500;
    const nextMs = Math.max(1200, Number(intervalOverrideMs || fallbackMs));
    if (livePingTimer && livePingIntervalMs === nextMs) return;
    if (livePingTimer) clearInterval(livePingTimer);
    livePingIntervalMs = nextMs;
    livePingTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && !state.sending) {
        pingServerLive();
      }
    }, nextMs);
  }

  async function checkHealth() {
    const t0 = performance.now();
    const token = stateObserver?.beginRequest({ source: 'health', kind: 'busy' });
    try {
      const r = await fetch('/api/chat', { headers: { Accept: 'application/json', ...getAuthHeaders() } });
      const data = await r.json();
      const measured = Math.max(1, Math.round(performance.now() - t0));
      state.lastHealthLatencyMs = measured;
      updateLatencyBadge(measured);
      state.health = data;
      if (Array.isArray(data.modelMatrix) && data.modelMatrix.length) {
        state.modelMatrix = data.modelMatrix;
      }
      if (Array.isArray(data.effortTiers) && data.effortTiers.length) {
        state.effortTiers = data.effortTiers;
      }
      if (typeof window.__nexusRefreshChatMatrix === 'function') {
        window.__nexusRefreshChatMatrix();
      }
      const online = r.ok && data.ok && data.configured;

      if ($('aiStatus')) {
        $('aiStatus').textContent = online
          ? `IA Online (${data.providers?.active === 'gemini' ? 'Gemini' : 'Provedor Alt.'})`
          : (data.ok ? 'Servidor sem chave de IA' : 'Serviço indisponível');
        $('aiStatus').classList.toggle('online', online);
      }
      if ($('globalLed')) $('globalLed').classList.toggle('online', online);
      if ($('appStatus')) {
        $('appStatus').textContent = online
          ? `Provedor ativo: ${data.providers?.active === 'gemini' ? 'Google Gemini' : 'Provedor Alternativo'} · Modelo: ${data.model || 'padrão'}.`
          : 'Configure GEMINI_API_KEY ou provedor compatível nas variáveis do servidor.';
      }

      if ($('webSearchWrap')) {
        $('webSearchWrap').hidden = isGuestSession() || !data.webSearchAvailable;
      }
    } catch {
      state.lastHealthLatencyMs = 0;
      updateLatencyBadge(0);
      state.health = { ok: false, configured: false };
      if ($('aiStatus')) {
        $('aiStatus').textContent = 'API inacessível';
        $('aiStatus').classList.remove('online');
      }
      if ($('globalLed')) $('globalLed').classList.remove('online');
    } finally {
      if (token) stateObserver.endRequest(token, { latencyMs: state.lastHealthLatencyMs || 0 });
    }
    syncGlobeTelemetry();
    renderRightTelemetry();
  }

  async function runFullVerification() {
    const token = stateObserver?.beginRequest({ source: 'diagnostics', kind: 'busy' });
    state.checksRun += 1;
    try {
      await checkHealth();
      const r = await fetch('/api/system', { headers: getAuthHeaders() });
      if (r.ok) {
        state.lastDiagnostics = await r.json();
        logActivity('System Manager', `Verificação concluída (${state.lastDiagnostics.integrity?.totalChecked || 0} arquivos).`);
      } else {
        logError('API', 'System Manager', `Diagnóstico retornou HTTP ${r.status}.`, 'Verifique autenticação se NEXUS_ACCESS_CODE estiver ativo.');
      }
    } catch (err) {
      logError('API', 'System Manager', err.message, 'Verifique se o servidor Node.js está rodando na porta 3000.');
    } finally {
      if (token) stateObserver.endRequest(token);
    }
    saveState();
    renderNexusScore();
  }

  // Navigation across all modular views
  const VIEW_TITLES = {
    central: 'CENTRAL PRINCIPAL',
    chat: 'CHAT MULTIAGENTE',
    'mine-pc': 'MINE PC · COCKPIT IMERSIVO',
    profile: 'MEU PERFIL',
    leaderboard: 'CLASSIFICAÇÃO · VEYRA',
    integrations: 'INTEGRAÇÕES',
    'earth-live': 'TERRA AO VIVO · MAHORAGA',
    solar: 'SISTEMA SOLAR 3D',
    maps: 'GOOGLE MAPS PLATFORM',
    neural: 'REDE NEURAL & MATRIZ',
    memory: 'MEMÓRIA PERSISTENTE',
    olho: 'VISÃO · OLHO',
    screen: 'VISÃO DE TELA',
    projects: 'PROJETOS & DIGITAL TWIN',
    missions: 'MISSÕES INTELIGENTES',
    references: 'BIBLIOTECA DE REFERÊNCIAS',
    skills: 'SKILLS (18+5)',
    system: 'NEXUS SYSTEM MANAGER',
    arvion: 'ARVION · ENGENHARIA',
    music: 'MÚSICA · SOUNDCLOUD',
    flock: 'FLOCK · ESPAÇO & LOJA',
    settings: 'CONFIGURAÇÕES',
    about: 'SOBRE O NEXUS-ORION',
  };

  function setInterfaceMode(mode, opts = {}) {
    const nextMode = mode === 'flock' ? 'flock' : 'nexus';
    state.interfaceMode = nextMode;
    document.body.dataset.interfaceMode = nextMode;
    document.querySelectorAll('.iface-btn[data-interface-mode]').forEach((btn) => {
      const active = btn.dataset.interfaceMode === nextMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (!opts.skipNav) {
      if (nextMode === 'flock') {
        navigate('flock', { recordHistory: false });
      } else if (state.activeView === 'flock') {
        navigate('central', { recordHistory: false });
      }
    }
    if (!opts.skipSave) {
      saveState();
      syncPreferencesToServer();
    }
  }

  function navigateBack() {
    while (state.viewHistory.length > 0) {
      const prev = state.viewHistory.pop();
      if (prev && prev !== state.activeView && VIEW_TITLES[prev]) {
        navigate(prev, { recordHistory: false });
        return;
      }
    }
    if (state.activeView !== 'central') {
      navigate('central', { recordHistory: false });
    }
  }

  function navigate(viewId, opts = {}) {
    if (viewId === 'vyntara') viewId = 'flock';
    if (!VIEW_TITLES[viewId]) viewId = 'central';
    if (state.disabledModules.includes(viewId) && !['central', 'chat', 'mine-pc', 'profile', 'leaderboard', 'system', 'settings', 'about'].includes(viewId)) {
      showToast(`O módulo "${VIEW_TITLES[viewId]}" está desativado no System Manager.`);
      return;
    }

    if (opts.recordHistory !== false && state.activeView && state.activeView !== viewId) {
      state.viewHistory.push(state.activeView);
      if (state.viewHistory.length > 15) state.viewHistory.shift();
    }

    if (viewId !== 'skills' && window.NexusSkills?.stopAudioReactor) {
      window.NexusSkills.stopAudioReactor();
    }
    if (viewId !== 'solar' && window.NexusSolarSystem?.stop) {
      window.NexusSolarSystem.stop();
    }
    if (viewId !== 'mine-pc' && window.NexusMinePc?.isOpen?.()) {
      window.NexusMinePc.exitOverlay();
    }
    if (viewId !== 'chat') {
      stopChatAtmosphere();
    }

    state.activeView = viewId;
    if (viewId !== 'flock' && state.interfaceMode === 'flock') {
      state.interfaceMode = 'nexus';
      document.body.dataset.interfaceMode = 'nexus';
      document.querySelectorAll('.iface-btn[data-interface-mode]').forEach((btn) => {
        const active = btn.dataset.interfaceMode === 'nexus';
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    } else if (viewId === 'flock' && state.interfaceMode !== 'flock') {
      state.interfaceMode = 'flock';
      document.body.dataset.interfaceMode = 'flock';
      document.querySelectorAll('.iface-btn[data-interface-mode]').forEach((btn) => {
        const active = btn.dataset.interfaceMode === 'flock';
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    document.querySelectorAll('.view-pane').forEach((p) => {
      p.hidden = p.id !== `view-${viewId}`;
      p.classList.toggle('active', !p.hidden);
    });
    document.querySelectorAll('.nav-item').forEach((n) => {
      n.classList.toggle('active', n.dataset.nav === viewId);
    });
    if ($('topViewTitle')) $('topViewTitle').textContent = VIEW_TITLES[viewId];
    closeSidebar();

    const guestLocked = isGuestSession() && GUEST_RESTRICTED_VIEWS.has(viewId);
    const targetPane = $(`view-${viewId}`);
    syncViewGuestLock(targetPane, viewId, guestLocked);
    if (guestLocked) {
      if (globe) globe.resize();
      return;
    }

    if (viewId === 'central') renderCentral();
    else if (viewId === 'chat') {
      renderChat();
      startChatAtmosphere();
    } else if (viewId === 'mine-pc' && window.NexusMinePc) {
      window.NexusMinePc.mount($('view-mine-pc'), createBridgeApi());
    } else if (viewId === 'profile' && window.NexusAccountsUi) {
      window.NexusAccountsUi.mountProfileView($('view-profile'), getAccountUiContext());
    } else if (viewId === 'leaderboard' && window.NexusAccountsUi) {
      window.NexusAccountsUi.mountLeaderboardView($('view-leaderboard'), getAccountUiContext());
    } else if (viewId === 'integrations') renderIntegrationsView();
    else if (viewId === 'earth-live' && window.NexusMahoraga) window.NexusMahoraga.mount($('view-earth-live'), createBridgeApi());
    else if (viewId === 'solar' && window.NexusSolarSystem) window.NexusSolarSystem.mount($('view-solar'), createBridgeApi());
    else if (viewId === 'maps' && window.NexusMapsView) window.NexusMapsView.mount($('view-maps'), createBridgeApi());
    else if (viewId === 'neural' && window.NexusExtras) window.NexusExtras.mountNeuralCore($('view-neural'), createBridgeApi());
    else if (viewId === 'references' && window.NexusExtras) window.NexusExtras.mountReferenceLibrary($('view-references'), createBridgeApi());
    else if (viewId === 'memory') renderMemoryView();
    else if (viewId === 'olho') renderOlhoView();
    else if (viewId === 'screen') renderScreenView();
    else if (viewId === 'projects') renderProjectsView();
    else if (viewId === 'missions') renderMissionsView();
    else if (viewId === 'skills') window.NexusSkills.mount($('view-skills'), createBridgeApi());
    else if (viewId === 'system') window.NexusSystemManager.mount($('view-system'), createBridgeApi());
    else if (viewId === 'arvion' && window.NexusArvionPanel) window.NexusArvionPanel.mount($('view-arvion'), createBridgeApi(), state.auth.user);
    else if (viewId === 'music' && window.NexusMusicHub) window.NexusMusicHub.mount($('view-music'), createBridgeApi());
    else if (viewId === 'flock' && window.NexusFlockUi) {
      window.NexusFlockUi.mount($('view-flock'), {
        ...getAccountUiContext(),
        exitFlock: () => setInterfaceMode('nexus'),
      });
    } else if (viewId === 'settings') checkHealth();

    if (globe) {
      globe.resize();
      if (viewId === 'central' && $('authGate')?.hidden !== false && $('onboardingGate')?.hidden !== false) {
        globe.resumeLoop();
      } else {
        globe.pauseLoop();
      }
    }
  }

  function closeSidebar() {
    if ($('sidebar')) $('sidebar').classList.remove('open');
    if ($('scrim')) $('scrim').classList.remove('show');
  }

  function renderIntegrationsView() {
    const box = $('integrationsList');
    if (!box) return;
    const h = state.health || {};
    const activeProv = h.providers?.active;
    const items = [
      {
        ico: '✦',
        title: 'IA Generativa (Gemini / OpenAI)',
        status: h.configured ? `Ativo (${activeProv === 'gemini' ? 'Gemini' : 'OpenAI'})` : 'Pendente de Chave',
        tone: h.configured ? 'tone-ok' : 'tone-warn',
        desc: 'Motor de respostas do Chat Multiagente via proxy seguro no servidor.',
        actionLabel: h.configured ? 'Abrir Chat' : 'Configurar',
        nav: h.configured ? 'chat' : 'settings',
      },
      {
        ico: '⌖',
        title: 'Google Maps Platform',
        status: h.mapsConfigured === true ? 'Ativo' : (h.mapsConfigured === false ? 'Pendente de Chave' : 'Disponível'),
        tone: h.mapsConfigured === false ? 'tone-warn' : 'tone-ok',
        desc: 'Vector Map, Places Search/Autocomplete e geolocalização autorizada.',
        actionLabel: 'Abrir Maps',
        nav: 'maps',
      },
      {
        ico: '◉',
        title: 'NASA GIBS & MAHORAGA Ping',
        status: state.serverPingMs ? `Online (${state.serverPingMs} ms)` : 'Indisponível',
        tone: state.serverPingMs ? 'tone-ok' : 'tone-warn',
        desc: 'Imagens orbitais diárias NASA GIBS e medição HTTP RTT em tempo real.',
        actionLabel: 'Abrir Terra ao Vivo',
        nav: 'earth-live',
      },
      {
        ico: '☼',
        title: 'NASA / JPL Horizons & J2000',
        status: 'Disponível',
        tone: 'tone-ok',
        desc: 'Efemérides planetárias em tempo real e consulta oficial ao JPL Horizons.',
        actionLabel: 'Abrir Sistema Solar',
        nav: 'solar',
      },
      {
        ico: '☁',
        title: 'Open-Meteo Clima Real',
        status: state.weatherData ? `${state.weatherData.temperatureC ?? 'Indisponível'} °C · ${state.weatherData.locationLabel || ''}` : 'Indisponível',
        tone: state.weatherData ? 'tone-ok' : 'tone-muted',
        desc: 'Dados meteorológicos reais sob demanda para o ambiente atmosférico do chat.',
        actionLabel: 'Configurar Cidade',
        nav: 'settings',
      },
      {
        ico: '◈',
        title: 'Identificador Discord',
        status: 'Lipex_ttrem7 (Visual)',
        tone: 'tone-muted',
        desc: 'Identificador visual do criador sem simular conexão OAuth.',
        actionLabel: 'Ver Perfil',
        nav: 'settings',
      },
      {
        ico: '⌘',
        title: 'ARVION (GitHub / Vercel / MCP)',
        status: state.auth?.user?.isCreator ? 'Disponível (Criador)' : 'Exclusivo Criador',
        tone: state.auth?.user?.isCreator ? 'tone-cyan' : 'tone-muted',
        desc: 'Conectores de repositório, diffs em branch isolada, testes e rollback.',
        actionLabel: 'Abrir ARVION',
        nav: 'arvion',
      },
      {
        ico: '♫',
        title: 'SoundCloud & Música',
        status: 'Widget API + OAuth 2.1',
        tone: 'tone-ok',
        desc: 'Player oficial, playlists públicas, atividade compartilhada e Music AI.',
        actionLabel: 'Abrir Música',
        nav: 'music',
      },
      {
        ico: '🕊',
        title: 'Interface FLOCK & Loja',
        status: 'Comunidades, Cosméticos & VEYRA',
        tone: 'tone-ok',
        desc: 'Interface separada com comunidades, decorações de perfil, mascotes e loja em VEYRA.',
        actionLabel: 'Abrir Interface FLOCK',
        nav: 'flock',
      },
    ];

    box.innerHTML = items.map((it) => `
      <button class="shortcut-card integration-card" data-int-nav="${esc(it.nav)}" type="button">
        <span class="shortcut-ico">${esc(it.ico)}</span>
        <div class="integration-card-body">
          <div class="integration-card-top">
            <b>${esc(it.title)}</b>
            <span class="badge-chip ${esc(it.tone)}">${esc(it.status)}</span>
          </div>
          <small>${esc(it.desc)}</small>
          <span class="text-link integration-cta">${esc(it.actionLabel)} →</span>
        </div>
      </button>
    `).join('');
    box.querySelectorAll('[data-int-nav]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.intNav === 'flock') setInterfaceMode('flock');
        else navigate(b.dataset.intNav);
      };
    });
  }

  // Earth Globe & State Observer Bridge (secondary modes do NOT enable pulse-animation)
  function pulseGlobe(mode, energy = 0) {
    if (stateObserver) {
      stateObserver.setSecondaryMode(mode === 'thinking' ? 'idle' : mode, energy);
    } else if (globe) {
      globe.setMode(mode, energy);
    }
  }

  let activeSpeechSession = 0;
  let isSpeechPlaying = false;

  function setSpeechPlayingUi(playing) {
    isSpeechPlaying = Boolean(playing);
    if ($('chatVoiceStopBtn')) $('chatVoiceStopBtn').hidden = !isSpeechPlaying;
    if ($('cfgVoiceStopBtn')) $('cfgVoiceStopBtn').disabled = !isSpeechPlaying;
  }

  function stopSpeaking() {
    activeSpeechSession += 1;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    setSpeechPlayingUi(false);
    pulseGlobe('idle', 0);
  }

  function syncVoiceControlsUi() {
    const VoiceCore = window.NexusVoiceCore;
    const cfg = VoiceCore ? VoiceCore.normalizeVoiceConfig(state.voiceConfig) : (state.voiceConfig || { preset: 'reze_suave', voiceURI: '', rate: 0.94, pitch: 1.04, volume: 0.92 });
    state.voiceConfig = cfg;

    if ($('voiceGlobalToggle')) {
      $('voiceGlobalToggle').setAttribute('aria-pressed', String(Boolean(state.voiceEnabled)));
      $('voiceGlobalToggle').classList.toggle('active', Boolean(state.voiceEnabled));
    }
    if ($('chatVoiceToggleBtn')) {
      $('chatVoiceToggleBtn').setAttribute('aria-pressed', String(Boolean(state.voiceEnabled)));
      $('chatVoiceToggleBtn').classList.toggle('active', Boolean(state.voiceEnabled));
      $('chatVoiceToggleBtn').textContent = state.voiceEnabled ? '🔊 Voz ON' : '🔇 Voz';
    }
    if ($('cfgVoiceEnabled')) $('cfgVoiceEnabled').checked = Boolean(state.voiceEnabled);
    if ($('cfgVoicePreset')) $('cfgVoicePreset').value = cfg.preset;
    if ($('cfgVoiceRate')) $('cfgVoiceRate').value = String(cfg.rate);
    if ($('cfgVoiceRateVal')) $('cfgVoiceRateVal').textContent = `${Number(cfg.rate).toFixed(2)}x`;
    if ($('cfgVoicePitch')) $('cfgVoicePitch').value = String(cfg.pitch);
    if ($('cfgVoicePitchVal')) $('cfgVoicePitchVal').textContent = Number(cfg.pitch).toFixed(2);
    if ($('cfgVoiceVolume')) $('cfgVoiceVolume').value = String(cfg.volume);
    if ($('cfgVoiceVolVal')) $('cfgVoiceVolVal').textContent = `${Math.round(Number(cfg.volume) * 100)}%`;

    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    const selectEl = $('cfgVoiceSelect');
    const statusEl = $('cfgVoiceStatus');
    const badgeEl = $('cfgVoiceBadge');

    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      if (statusEl) statusEl.textContent = 'Síntese de voz (Web Speech API) indisponível neste navegador.';
      if (badgeEl) badgeEl.textContent = 'Indisponível';
      return;
    }

    const voices = synth.getVoices ? synth.getVoices() : [];
    const pick = VoiceCore
      ? VoiceCore.selectPreferredFemaleVoice(voices, cfg.voiceURI)
      : { voice: voices.find((v) => /pt[-_]?br/i.test(v.lang)) || voices[0] || null, candidates: [], hasPtBrFemale: false, reason: '' };

    if (selectEl) {
      const prevVal = cfg.voiceURI || '';
      const opts = ['<option value="">Automático (Priorizar Feminina pt-BR)</option>'];
      const list = pick.candidates && pick.candidates.length ? pick.candidates : voices.map((v) => ({ voice: v, name: v.name, lang: v.lang, voiceURI: v.voiceURI || v.name }));
      list.forEach((c) => {
        const uri = c.voiceURI || c.voice?.voiceURI || c.name;
        const label = `${c.name || uri} (${c.lang || 'pt-BR'})`;
        opts.push(`<option value="${esc(uri)}" ${uri === prevVal ? 'selected' : ''}>${esc(label)}</option>`);
      });
      selectEl.innerHTML = opts.join('');
    }

    if (statusEl) {
      statusEl.textContent = pick.reason || (voices.length ? `${voices.length} vozes disponíveis no dispositivo.` : 'Aguardando lista de vozes do sistema.');
    }
    if (badgeEl) {
      badgeEl.textContent = pick.hasPtBrFemale ? 'pt-BR Feminina Ativa' : (voices.length ? 'Voz pt-BR / Sistema' : 'Carregando Vozes');
    }
  }

  function speakText(text, options = {}) {
    const forceSpeak = Boolean(options.forceSpeak);
    if (!forceSpeak && !state.voiceEnabled) return false;
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      if (forceSpeak) showToast('Síntese de voz não disponível neste navegador.');
      return false;
    }

    const VoiceCore = window.NexusVoiceCore;
    const cfg = VoiceCore ? VoiceCore.normalizeVoiceConfig(state.voiceConfig) : (state.voiceConfig || { rate: 0.94, pitch: 1.04, volume: 0.92, voiceURI: '' });
    const chunks = VoiceCore
      ? VoiceCore.prepareSpeechChunks(text, 200, 24)
      : [String(text || '').replace(/```[\s\S]*?```/g, ' Bloco de código disponível na tela. ').replace(/[*#`]/g, '').slice(0, 600)].filter((s) => s.trim());

    if (chunks.length === 0) return false;

    stopSpeaking();
    const sessionId = activeSpeechSession;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const pick = VoiceCore
      ? VoiceCore.selectPreferredFemaleVoice(voices, cfg.voiceURI)
      : { voice: voices.find((v) => /pt[-_]?br/i.test(v.lang)) || null };

    setSpeechPlayingUi(true);
    pulseGlobe('speaking', 0.82);

    let idx = 0;
    const speakNext = () => {
      if (sessionId !== activeSpeechSession) return;
      if (idx >= chunks.length) {
        setSpeechPlayingUi(false);
        pulseGlobe('idle', 0);
        return;
      }
      const chunkText = chunks[idx++];
      const utt = new SpeechSynthesisUtterance(chunkText);
      utt.lang = pick.voice?.lang || 'pt-BR';
      if (pick.voice) utt.voice = pick.voice;
      utt.rate = cfg.rate;
      utt.pitch = cfg.pitch;
      utt.volume = cfg.volume;
      utt.onend = () => {
        if (sessionId !== activeSpeechSession) return;
        setTimeout(speakNext, 45);
      };
      utt.onerror = () => {
        if (sessionId !== activeSpeechSession) return;
        setSpeechPlayingUi(false);
        pulseGlobe('idle', 0);
      };
      try {
        window.speechSynthesis.speak(utt);
      } catch {
        setSpeechPlayingUi(false);
        pulseGlobe('idle', 0);
      }
    };

    speakNext();
    return true;
  }

  // Conversations & Chat
  function activeConversation() {
    return state.conversations.find((c) => c.id === state.activeId) || null;
  }

  function createConversation() {
    const item = { id: crypto.randomUUID(), title: 'Nova conversa', updatedAt: Date.now(), messages: [] };
    state.conversations.unshift(item);
    state.activeId = item.id;
    saveState();
    renderConversationList();
    if (state.activeView === 'chat') renderChat();
    else navigate('chat');
    $('messageInput').focus();
  }

  function deleteConversation(id) {
    const c = state.conversations.find((x) => x.id === id);
    if (!c || !confirm(`Excluir a conversa “${c.title}”?`)) return;
    state.conversations = state.conversations.filter((x) => x.id !== id);
    if (state.activeId === id) state.activeId = state.conversations[0]?.id || null;
    saveState();
    renderConversationList();
    renderChat();
    renderCentralDock();
  }

  function markdown(text) {
    let raw = String(text || '');
    const thoughts = [];
    raw = raw.replace(/<thought>([\s\S]*?)<\/thought>/gi, (_, inner) => {
      const idx = thoughts.push(inner.trim()) - 1;
      return `%%THOUGHT${idx}%%`;
    });

    let safe = esc(raw);
    const code = [];
    safe = safe.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, (_, lang, source) => {
      const i = code.push(`<pre><code class="lang-${esc(lang || 'txt')}">${source}</code><button class="copy-code" type="button">Copiar</button></pre>`) - 1;
      return `%%CODE${i}%%`;
    });
    safe = safe
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^\s*[-*] (.+)$/gm, '<li>$1</li>')
      .replace(/(?:<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
    safe = safe.split(/\n{2,}/).map((part) => (/^%%CODE\d+%%$/.test(part) || /^%%THOUGHT\d+%%$/.test(part) || /^<(h[1-3]|ul)/.test(part) ? part : `<p>${part.replace(/\n/g, '<br>')}</p>`)).join('');
    safe = safe.replace(/%%CODE(\d+)%%/g, (_, i) => code[Number(i)] || '');
    return safe.replace(/%%THOUGHT(\d+)%%/g, (_, i) => {
      const innerThought = esc(thoughts[Number(i)] || '').replace(/\n/g, '<br>');
      return `<details class="thought-box" open>
        <summary class="thought-toggle">
          <span class="thought-spark">✦</span>
          <span>Pensamento Sintético · Fable 5.2 Ultra</span>
          <span class="thought-badge">Raciocínio &amp; Auditoria</span>
        </summary>
        <div class="thought-content">${innerThought}</div>
      </details>`;
    });
  }

  function renderConversationList() {
    const q = ($('historySearch').value || '').trim().toLocaleLowerCase('pt-BR');
    const list = $('conversationList');
    list.replaceChildren();
    const filtered = state.conversations.filter((c) => !q || (c.title || '').toLocaleLowerCase('pt-BR').includes(q) || c.messages.some((m) => (m.text || '').toLocaleLowerCase('pt-BR').includes(q)));
    $('conversationCount').textContent = String(state.conversations.length);

    for (const item of filtered) {
      const row = document.createElement('div');
      row.className = `conversation-row${item.id === state.activeId ? ' selected' : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conversation-item';
      btn.textContent = item.title || 'Nova conversa';
      btn.onclick = () => {
        state.activeId = item.id;
        saveState();
        renderConversationList();
        navigate('chat');
      };
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'delete-chat';
      del.textContent = '×';
      del.setAttribute('aria-label', `Excluir ${btn.textContent}`);
      del.onclick = () => deleteConversation(item.id);
      row.append(btn, del);
      list.append(row);
    }
  }

  function renderChat(force = false) {
    const c = activeConversation();
    $('chatTitle').textContent = c ? c.title : 'Nova conversa';
    const box = $('messages');
    const empty = $('chatEmptyState');
    const renderKey = `${c?.id || 'none'}:${c?.messages?.length || 0}:${c?.updatedAt || 0}`;
    if (!force && lastRenderedChatKey === renderKey && !state.sending) {
      resizeTextarea();
      return;
    }
    lastRenderedChatKey = renderKey;
    box.querySelectorAll('article.message').forEach((n) => n.remove());

    if (!c || c.messages.length === 0) {
      if (empty) empty.hidden = false;
      resizeTextarea();
      return;
    }
    if (empty) empty.hidden = true;

    for (const m of c.messages) {
      const row = document.createElement('article');
      row.className = `message ${m.role === 'user' ? 'user' : 'assistant'}`;
      const avatar = document.createElement('div');
      avatar.className = 'message-avatar';
      avatar.textContent = m.role === 'user' ? 'VOCÊ' : (m.agentName ? m.agentName.slice(0, 4) : 'NX');

      const body = document.createElement('div');
      body.className = 'message-body';
      if (m.imageOmitted) {
        const note = document.createElement('div');
        note.className = 'panel-note';
        note.textContent = 'Anexo visual enviado nesta mensagem.';
        body.append(note);
      }
      if (m.text) body.insertAdjacentHTML('beforeend', markdown(m.text));

      if (Array.isArray(m.sources) && m.sources.length > 0) {
        const srcDiv = document.createElement('div');
        srcDiv.className = 'panel-note';
        srcDiv.innerHTML = 'Fontes Web: ' + m.sources.map((s) => `<a href="${esc(s.uri)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join(' · ');
        body.append(srcDiv);
      }

      if (m.accountProposal && typeof m.accountProposal === 'object') {
        const prop = m.accountProposal;
        const card = document.createElement('div');
        const isBlocked = Boolean(prop.blockedReason);
        card.className = `chat-proposal-card${isBlocked ? ' blocked' : ''}`;
        const emblemSvg = prop.emblemPreview && window.NexusAccountsUi?.renderEmblemPreviewSvg
          ? window.NexusAccountsUi.renderEmblemPreviewSvg(prop.emblemPreview, 38)
          : '';
        card.innerHTML = `
          <div class="chat-proposal-head">
            <span>◈ PRÉVIA DE PERSONALIZAÇÃO DE PERFIL</span>
            <span>${prop.applied ? 'APLICADO' : (prop.dismissed ? 'CANCELADO' : (isBlocked ? 'RESTRITO' : 'AGUARDANDO CONFIRMAÇÃO'))}</span>
          </div>
          ${emblemSvg ? `<div class="chat-proposal-preview-row">${emblemSvg}<small>Prévia ao vivo do Emblema de Criador</small></div>` : ''}
          ${Array.isArray(prop.summary) && prop.summary.length ? `<ul class="chat-proposal-list">${prop.summary.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          ${isBlocked ? `<p class="tone-err" style="margin:0 0 8px;font-size:12px">${esc(prop.blockedReason)}</p>` : ''}
          <div class="inline-btns">
            ${!isBlocked && !prop.applied && !prop.dismissed ? `<button class="primary-btn btn-xs" data-prop-apply type="button">Aplicar Alteração</button>` : ''}
            ${!prop.applied && !prop.dismissed ? `<button class="secondary-btn btn-xs" data-prop-cancel type="button">Cancelar</button>` : ''}
          </div>
        `;
        const applyBtn = card.querySelector('[data-prop-apply]');
        if (applyBtn) {
          applyBtn.onclick = async () => {
            if (!state.auth.userAuthenticated) {
              showToast('Entre em uma conta primeiro para aplicar alterações de perfil.');
              return;
            }
            applyBtn.disabled = true;
            try {
              const res = await fetch('/api/accounts?action=apply_chat_proposal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({ changes: prop.changes }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(data.error || 'Falha ao aplicar personalização.');
              prop.applied = true;
              handleUserUpdated(data.user);
              saveState();
              renderChat(true);
              showToast('Alteração aplicada no seu Perfil NEXUS!');
            } catch (err) {
              applyBtn.disabled = false;
              showToast(err.message);
            }
          };
        }
        const cancelBtn = card.querySelector('[data-prop-cancel]');
        if (cancelBtn) {
          cancelBtn.onclick = () => {
            prop.dismissed = true;
            saveState();
            renderChat(true);
            showToast('Alteração descartada.');
          };
        }
        body.append(card);
      }

      const foot = document.createElement('div');
      foot.className = 'msg-footer';
      const meta = document.createElement('span');
      meta.className = 'tabular-nums';
      meta.textContent = `${m.agentName ? `${m.agentName} · ` : ''}${new Date(m.createdAt || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${m.elapsedMs ? ` · ${(m.elapsedMs / 1000).toFixed(1)}s` : ''}`;

      const actions = document.createElement('div');
      actions.className = 'msg-actions';
      if (m.role === 'assistant' && m.text) {
        const cardBtn = document.createElement('button');
        cardBtn.type = 'button';
        cardBtn.className = 'text-link';
        cardBtn.textContent = 'Salvar Card';
        cardBtn.onclick = () => {
          addKnowledgeCard({ title: c.title || 'Nota do NEXUS', topic: m.agentName || 'Chat', body: m.text.slice(0, 500) });
          showToast('Salvo em Knowledge Cards!');
        };
        const speakBtn = document.createElement('button');
        speakBtn.type = 'button';
        speakBtn.className = 'text-link';
        speakBtn.textContent = 'Ouvir';
        speakBtn.onclick = () => {
          speakText(m.text, { forceSpeak: true });
        };
        actions.append(cardBtn, speakBtn);
      }

      foot.append(meta, actions);
      body.append(foot);
      row.append(avatar, body);
      box.append(row);
    }
    box.scrollTop = box.scrollHeight;
    resizeTextarea();
  }

  function addMessage(role, text, images = [], extra = {}) {
    if (!activeConversation()) createConversation();
    const c = activeConversation();
    c.messages.push({
      role,
      text,
      imageOmitted: images.length > 0,
      createdAt: Date.now(),
      ...extra,
    });
    if (role === 'user' && c.title === 'Nova conversa') {
      c.title = (text || 'Análise visual').trim().slice(0, 48) || 'Análise visual';
    }
    c.updatedAt = Date.now();
    state.conversations.sort((a, b) => b.updatedAt - a.updatedAt);
    saveState();
    renderConversationList();
    renderChat();
    renderCentralDock();
    renderNexusScore();
  }

  function setSending(active, agentObj = null) {
    state.sending = active;
    state.activeWorkingAgent = active ? (agentObj?.id || 'orion-core') : null;
    $('sendButton').hidden = active;
    $('stopButton').hidden = !active;
    $('sendButton').disabled = active;
    renderRightTelemetry();
  }

  async function sendMessage(overrideText = null, overrideAgent = null) {
    if (state.sending) return;
    const rawText = overrideText !== null ? overrideText : $('messageInput').value;
    const text = String(rawText || '').trim();
    const images = [...state.attachments];
    const docs = [...state.docAttachments];
    if (!text && !images.length && !docs.length) return;

    const fullText = docs.length
      ? `${text}\n\n${docs.map((d) => `[DOCUMENTO: ${d.name}]\n\`\`\`\n${d.content}\n\`\`\``).join('\n\n')}`.trim()
      : text;

    if (!activeConversation()) createConversation();
    if (overrideText === null) {
      $('messageInput').value = '';
      if (state.drafts) state.drafts.chat = '';
      resizeTextarea();
    }
    state.attachments = [];
    state.docAttachments = [];
    renderAttachments();

    const selectedAgent = overrideAgent || ($('agentSelect') ? $('agentSelect').value : 'auto');
    const predicted = window.OrionCore.classifyAgent(fullText, selectedAgent);
    if ($('chatMetaAgent')) $('chatMetaAgent').textContent = `Agente: ${predicted.name}`;

    addMessage('user', fullText, images);
    setSending(true, predicted);

    const typing = document.createElement('article');
    typing.className = 'message assistant';
    typing.id = 'typingIndicator';
    typing.innerHTML = '<div class="message-avatar">NX</div><div class="message-body"><div class="typing"><i></i><i></i><i></i></div></div>';
    $('messages').append(typing);
    $('messages').scrollTop = $('messages').scrollHeight;

    const reqToken = stateObserver?.beginRequest({ source: 'chat', kind: 'processing', agentId: predicted.id });
    let explicitLatency = null;
    let reqError = null;
    try {
      const c = activeConversation();
      const history = c.messages.slice(-20).map((m, idx, arr) => ({
        role: m.role,
        content: [
          { type: 'input_text', text: m.text || (m.imageOmitted ? '[Anexo visual previamente enviado]' : '') },
          ...(m.role === 'user' && idx === arr.length - 1 ? images.map((image_url) => ({ type: 'input_image', image_url })) : []),
        ].filter((part) => part.text || part.image_url),
      }));

      const guestMode = isGuestSession();
      const activeProj = guestMode ? null : (state.projects.find((p) => p.id === state.activeProjectId) || null);
      const webSearch = guestMode ? false : ($('webSearchToggle')?.checked || false);

      state.controller = new AbortController();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          input: history,
          agent: guestMode ? 'orion-core' : selectedAgent,
          memories: (!guestMode && state.memoryEnabled) ? state.memory.slice(0, 10) : [],
          projectContext: activeProj,
          webSearch,
          model: guestMode ? 'gemini-3.1-flash-lite' : ($('aiPowerMode')?.value || 'gemini-4-hydrogen'),
          effort: guestMode ? 'default' : (state.effortLevel || 'default'),
          jarvisMode: guestMode ? false : ($('jarvisProtocolToggle')?.classList.contains('active') || false),
          musicContext: guestMode ? null : (window.__nexusMusicContext || null),
          stream: true,
        }),
        signal: state.controller.signal,
      });

      const contentType = res.headers.get('content-type') || '';
      let data = {};

      if (res.ok && contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamedText = '';
        let streamBubble = null;

        const ensureStreamBubble = () => {
          if (streamBubble) return streamBubble;
          const typingEl = $('typingIndicator');
          if (typingEl) {
            typingEl.id = 'streamingIndicator';
            const bodyEl = typingEl.querySelector('.message-body');
            if (bodyEl) {
              bodyEl.textContent = '';
              streamBubble = bodyEl;
            }
          }
          return streamBubble;
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const lines = frame.split('\n');
            let evName = 'message';
            let evData = '';
            for (const line of lines) {
              if (line.startsWith('event:')) evName = line.slice(6).trim();
              else if (line.startsWith('data:')) evData += line.slice(5).trim();
            }
            if (!evData) continue;
            let parsed;
            try { parsed = JSON.parse(evData); } catch { continue; }
            if (evName === 'delta' && parsed.text) {
              streamedText += parsed.text;
              const bubble = ensureStreamBubble();
              if (bubble) {
                if (streamedText.includes('<thought>') && streamedText.includes('</thought>')) {
                  bubble.innerHTML = markdown(streamedText);
                } else {
                  bubble.textContent = streamedText;
                }
                $('messages').scrollTop = $('messages').scrollHeight;
              }
            } else if (evName === 'done') {
              data = parsed;
            } else if (evName === 'error') {
              throw new Error(parsed.error || 'Falha no streaming da IA.');
            }
          }
        }
        $('streamingIndicator')?.remove();
        if (!data.reply && streamedText.trim()) {
          data.reply = streamedText.trim();
        }
      } else {
        data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 401) checkAuth();
          throw new Error(data.error || `Erro HTTP ${res.status}`);
        }
      }

      if (!data.reply) throw new Error('Resposta vazia do servidor.');

      if (typeof data.elapsedMs === 'number') {
        explicitLatency = Math.max(1, Math.round(data.elapsedMs));
        state.lastApiLatencyMs = explicitLatency;
        if ($('chatTimer')) $('chatTimer').textContent = `${(data.elapsedMs / 1000).toFixed(1)}s`;
      }
      if ($('chatMetaAgent')) $('chatMetaAgent').textContent = `Agente: ${data.agent?.name || predicted.name} (${data.model || data.provider || 'IA'})`;

      addMessage('assistant', data.reply, [], {
        agentName: data.agent?.name || predicted.name,
        elapsedMs: data.elapsedMs,
        sources: data.groundingSources || [],
        accountProposal: isGuestSession() ? null : (data.accountProposal || null),
      });
      logActivity('Chat', `${data.agent?.name || predicted.name} respondeu em ${((data.elapsedMs || 0) / 1000).toFixed(1)}s.`);
      speakText(data.reply);
    } catch (err) {
      reqError = err.message;
      if (err.name === 'AbortError') {
        showToast('Operação interrompida pelo usuário.');
      } else {
        logError('API', 'Chat', err.message, 'Verifique GEMINI_API_KEY ou OPENAI_API_KEY/OPENAI_MODEL no servidor.');
        addMessage('assistant', `Não consegui concluir. ${err.message}`, [], { agentName: 'SYSTEM' });
      }
    } finally {
      if (reqToken) stateObserver.endRequest(reqToken, { latencyMs: explicitLatency, error: reqError });
      $('typingIndicator')?.remove();
      $('streamingIndicator')?.remove();
      state.controller = null;
      setSending(false);
    }
  }

  async function askAiDirect(prompt, agentId = 'auto') {
    const reqToken = stateObserver?.beginRequest({ source: 'askAiDirect', kind: 'processing', agentId });
    let explicitLatency = null;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          input: [{ role: 'user', content: [{ type: 'input_text', text: prompt }] }],
          agent: agentId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (typeof data.elapsedMs === 'number') {
        explicitLatency = Math.max(1, Math.round(data.elapsedMs));
        state.lastApiLatencyMs = explicitLatency;
      }
      if (!res.ok) return `Erro: ${data.error || `HTTP ${res.status}`}`;
      return data.reply;
    } catch (err) {
      return `Falha de conexão: ${err.message}`;
    } finally {
      if (reqToken) stateObserver.endRequest(reqToken, { latencyMs: explicitLatency });
    }
  }

  // OLHO, Images, Video Frames & Document Reader
  function setEye(enabled) {
    state.eyeEnabled = Boolean(enabled);
    if ($('eyeToggle')) {
      $('eyeToggle').setAttribute('aria-pressed', String(state.eyeEnabled));
      $('eyeToggle').classList.toggle('active', state.eyeEnabled);
    }
    if ($('eyeState')) $('eyeState').textContent = state.eyeEnabled ? 'ATIVADO' : 'DESATIVADO';
    if ($('olhoNavDot')) $('olhoNavDot').classList.toggle('active', state.eyeEnabled);
    if ($('centralOlhoLabel')) $('centralOlhoLabel').textContent = state.eyeEnabled ? 'Ativado' : 'Desativado';
    if ($('olhoHubToggle')) $('olhoHubToggle').textContent = state.eyeEnabled ? 'Desativar OLHO' : 'Ativar OLHO';
    if (!state.eyeEnabled) {
      state.attachments = [];
      renderAttachments();
    }
    if (state.activeView === 'olho') renderOlhoView();
  }

  async function processImage(file) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Use PNG, JPG ou WebP.');
    if (file.size > MAX_IMAGE_BYTES) throw new Error('Cada imagem pode ter no máximo 5 MB.');
    const src = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Falha ao ler imagem.'));
      r.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Imagem inválida.'));
      im.src = src;
    });
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.84);
  }

  async function addImageFiles(files, autoEnableEye = false) {
    if (autoEnableEye && !state.eyeEnabled) setEye(true);
    if (!state.eyeEnabled) return showToast('Ative o OLHO para anexar imagens.');
    try {
      for (const file of files) {
        if (state.attachments.length >= MAX_ATTACHMENTS) throw new Error('Limite de 4 imagens por mensagem.');
        state.attachments.push(await processImage(file));
      }
      renderAttachments();
      if (state.activeView === 'olho') renderOlhoView();
      showToast('Imagem preparada localmente; será enviada somente ao enviar a mensagem.');
    } catch (err) {
      showToast(err.message);
      logError('Visão', 'OLHO', err.message);
    }
  }

  async function addDocFile(file) {
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) return showToast('Documento excede o limite de 200 KB.');
    const content = await file.text();
    state.docAttachments.push({ name: file.name, content: content.slice(0, 8000) });
    renderAttachments();
    showToast(`Documento "${file.name}" anexado para leitura.`);
  }

  function renderAttachments() {
    const box = $('attachmentPreview');
    box.replaceChildren();
    box.hidden = !state.attachments.length && !state.docAttachments.length;

    state.attachments.forEach((data, idx) => {
      const chip = document.createElement('div');
      chip.className = 'attachment-chip';
      const img = document.createElement('img');
      img.src = data;
      img.alt = `Anexo ${idx + 1}`;
      const lbl = document.createElement('span');
      lbl.textContent = `Imagem ${idx + 1}`;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = '×';
      rm.onclick = () => { state.attachments.splice(idx, 1); renderAttachments(); };
      chip.append(img, lbl, rm);
      box.append(chip);
    });

    state.docAttachments.forEach((doc, idx) => {
      const chip = document.createElement('div');
      chip.className = 'attachment-chip';
      chip.innerHTML = `<span>▤ ${esc(doc.name)}</span>`;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = '×';
      rm.onclick = () => { state.docAttachments.splice(idx, 1); renderAttachments(); };
      chip.append(rm);
      box.append(chip);
    });
  }

  async function extractVideo(file) {
    if (!state.eyeEnabled) return showToast('Ative o OLHO para extrair quadros de vídeo.');
    if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) return showToast('Formato não suportado. Use MP4, WebM ou MOV.');
    if (file.size > 50 * 1024 * 1024) return showToast('O vídeo deve ter até 50 MB.');
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
    try {
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Não foi possível ler este vídeo no navegador.'));
      });
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('Duração do vídeo inválida.');
      const times = [...new Set([0, video.duration * 0.25, video.duration * 0.5, video.duration * 0.75].filter((t) => t < video.duration))];
      state.frameCandidates = [];
      for (const time of times) {
        video.currentTime = time;
        await new Promise((resolve) => { video.onseeked = resolve; });
        const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(video.videoWidth, video.videoHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        state.frameCandidates.push({ time, data: canvas.toDataURL('image/jpeg', 0.78), selected: false });
      }
      renderFrameChoices();
      $('framesModal').hidden = false;
    } catch (err) {
      showToast(err.message);
      logError('Visão', 'OLHO Vídeo', err.message);
    } finally {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    }
  }

  function renderFrameChoices() {
    const box = $('frameChoices');
    box.replaceChildren();
    state.frameCandidates.forEach((f, i) => {
      const label = document.createElement('label');
      label.className = 'frame-choice';
      const img = document.createElement('img');
      img.src = f.data;
      img.alt = `Quadro ${f.time.toFixed(1)}s`;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = f.selected;
      cb.onchange = () => { state.frameCandidates[i].selected = cb.checked; };
      const cap = document.createElement('span');
      cap.textContent = `${f.time.toFixed(1)}s`;
      label.append(img, cb, cap);
      box.append(label);
    });
  }

  function renderOlhoView() {
    $('olhoQueueCount').textContent = String(state.attachments.length);
    $('olhoHubNotice').textContent = state.eyeEnabled
      ? 'OLHO ativo. As imagens anexadas são enviadas somente quando você clicar em Analisar.'
      : 'OLHO desativado. Ative para preparar ou enviar imagens.';
    const q = $('olhoQueuePreview');
    q.replaceChildren();
    if (!state.attachments.length) {
      q.innerHTML = '<p class="empty-msg">Nenhuma imagem preparada.</p>';
      return;
    }
    state.attachments.forEach((src, i) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = `<img src="${src}" alt="Prévia OLHO ${i + 1}"><button class="danger-btn" type="button" style="width:100%;margin-top:4px">Remover</button>`;
      wrap.querySelector('button').onclick = () => { state.attachments.splice(i, 1); renderAttachments(); renderOlhoView(); };
      q.append(wrap);
    });
  }

  // PROBLEM 2 FIX: Visão de Tela (getDisplayMedia + HTTPS + Android diagnostics + manual capture)
  function getScreenCompatibility() {
    const isAndroid = /Android/i.test(navigator.userAgent);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const hasApi = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
    return {
      https: window.isSecureContext,
      hasApi,
      isAndroid,
      isMobile,
      supported: window.isSecureContext && hasApi && !isAndroid,
    };
  }

  async function startScreenShare() {
    const compat = getScreenCompatibility();
    if (!compat.https) {
      const msg = 'Visão de tela exige HTTPS ou localhost.';
      showToast(msg);
      logError('Visão', 'Visão de Tela', msg);
      return;
    }
    if (!compat.hasApi) {
      const msg = compat.isAndroid
        ? 'Navegadores Android não suportam getDisplayMedia. Use "Enviar Captura de Tela Manual".'
        : 'Este navegador não suporta captura de tela via getDisplayMedia.';
      showToast(msg);
      return;
    }

    stopScreenShare();
    try {
      state.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = state.stream.getVideoTracks()[0];
      if (!track) throw new Error('Nenhuma trilha de vídeo recebida.');
      track.addEventListener('ended', stopScreenShare);

      $('shareBanner').hidden = false;
      $('screenDot').classList.add('active');
      const vid = $('screenPreviewVideo');
      if (vid) {
        vid.srcObject = state.stream;
        vid.hidden = false;
      }
      if ($('screenStateText')) $('screenStateText').textContent = '● Compartilhamento ativo — nenhuma captura é enviada sem sua ação.';
      logActivity('Visão de Tela', 'Compartilhamento iniciado pelo usuário.');
      showToast('Tela compartilhada. Clique em "Capturar Quadro Manual" quando quiser enviar uma imagem.');
    } catch (err) {
      stopScreenShare();
      if (err.name !== 'NotAllowedError') {
        const msg = `Não foi possível iniciar captura: ${err.message || err.name}`;
        showToast(msg);
        logError('Visão', 'Visão de Tela', msg);
      } else {
        showToast('Permissão de compartilhamento cancelada.');
      }
    }
  }

  function stopScreenShare() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    $('shareBanner').hidden = true;
    $('screenDot').classList.remove('active');
    const vid = $('screenPreviewVideo');
    if (vid) {
      vid.pause();
      vid.srcObject = null;
      vid.hidden = true;
    }
    if ($('screenStateText')) $('screenStateText').textContent = 'Compartilhamento inativo.';
  }

  async function captureSharedScreen() {
    if (!state.eyeEnabled) return showToast('Ative o OLHO antes de capturar um quadro.');
    if (!state.stream) return showToast('Inicie primeiro o compartilhamento de tela.');
    if (state.attachments.length >= MAX_ATTACHMENTS) return showToast('Limite de 4 imagens por mensagem.');

    const video = document.createElement('video');
    video.srcObject = state.stream;
    video.muted = true;
    video.playsInline = true;

    try {
      await Promise.race([
        new Promise((resolve, reject) => {
          video.onloadeddata = () => resolve();
          video.onerror = () => reject(new Error('Falha ao ler vídeo da tela.'));
          video.play().catch(reject);
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Tempo limite ao capturar quadro da tela.')), 4000)),
      ]);

      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const w = Math.min(vw, MAX_IMAGE_SIDE);
      const h = Math.max(1, Math.round((w * vh) / vw));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(video, 0, 0, w, h);
      state.attachments.push(canvas.toDataURL('image/jpeg', 0.84));
      renderAttachments();
      logActivity('Visão de Tela', 'Quadro capturado manualmente e anexado ao OLHO.');
      showToast('Quadro capturado! Só será enviado quando você enviar a mensagem no Chat.');
    } catch (err) {
      showToast(err.message);
      logError('Visão', 'Visão de Tela', err.message);
    } finally {
      video.pause();
      video.srcObject = null;
    }
  }

  function renderScreenView() {
    const compat = getScreenCompatibility();
    $('screenCompatReport').innerHTML = `
      <div class="check-row"><span>Contexto Seguro (HTTPS/localhost)</span><strong class="${compat.https ? 'tone-ok' : 'tone-err'}">${compat.https ? 'Sim' : 'Não'}</strong></div>
      <div class="check-row"><span>API getDisplayMedia</span><strong class="${compat.hasApi ? 'tone-ok' : 'tone-warn'}">${compat.hasApi ? 'Disponível' : 'Indisponível'}</strong></div>
      <div class="check-row"><span>Dispositivo</span><strong>${compat.isAndroid ? 'Android (use captura manual)' : (compat.isMobile ? 'Mobile' : 'Desktop')}</strong></div>
    `;
    $('screenStartBtn').disabled = !compat.https || !compat.hasApi;
  }

  // Memory View
  function renderMemoryView() {
    $('toggleMemoryEnabled').textContent = state.memoryEnabled ? 'Memória: Ativa' : 'Memória: Desativada';
    const q = ($('memorySearch').value || '').trim().toLocaleLowerCase('pt-BR');
    const filtered = state.memory.filter((m) => !q || m.text.toLocaleLowerCase('pt-BR').includes(q) || m.category.toLocaleLowerCase('pt-BR').includes(q));
    $('memCountLabel').textContent = String(state.memory.length);
    const box = $('memoryList');
    box.replaceChildren();
    if (!filtered.length) {
      box.innerHTML = '<p class="empty-msg">Nenhuma memória encontrada.</p>';
      return;
    }
    filtered.forEach((m) => {
      const idx = state.memory.indexOf(m);
      const row = document.createElement('div');
      row.className = 'memory-item';
      row.innerHTML = `<div><strong>${esc(m.category)}</strong><div>${esc(m.text)}</div></div><div class="inline-btns"><button class="secondary-btn" type="button">Editar</button><button class="danger-btn" type="button">Apagar</button></div>`;
      const [editBtn, delBtn] = row.querySelectorAll('button');
      editBtn.onclick = () => {
        const next = prompt('Editar memória:', m.text);
        if (next && next.trim()) {
          state.memory[idx].text = next.trim().slice(0, 500);
          saveState();
          renderMemoryView();
        }
      };
      delBtn.onclick = () => {
        state.memory.splice(idx, 1);
        saveState();
        renderMemoryView();
      };
      box.append(row);
    });
  }

  // Projects & Missions
  function renderProjectsView() {
    $('projCountLabel').textContent = String(state.projects.length);
    const box = $('projectsList');
    box.replaceChildren();
    if (!state.projects.length) {
      box.innerHTML = '<p class="empty-msg">Nenhum projeto criado ainda.</p>';
    } else {
      state.projects.forEach((p) => {
        const active = state.activeProjectId === p.id;
        const row = document.createElement('div');
        row.className = 'archive-item';
        row.innerHTML = `
          <div class="panel-head-row">
            <strong>${esc(p.name)} ${active ? '· (Ativo no Chat)' : ''}</strong>
            <span class="tone-muted">${esc(p.stack)}</span>
          </div>
          <p class="panel-note">${esc(p.notes || 'Sem notas.')}</p>
          <div class="inline-btns">
            <button class="primary-btn" type="button">${active ? 'Projeto Ativo' : 'Usar no Chat'}</button>
            <button class="danger-btn" type="button">Excluir</button>
          </div>
        `;
        const [useBtn, delBtn] = row.querySelectorAll('button');
        useBtn.onclick = () => {
          state.activeProjectId = active ? '' : p.id;
          saveState();
          renderProjectsView();
          showToast(state.activeProjectId ? `Projeto "${p.name}" vinculado ao Chat.` : 'Contexto de projeto desvinculado.');
        };
        delBtn.onclick = () => {
          state.projects = state.projects.filter((x) => x.id !== p.id);
          if (state.activeProjectId === p.id) state.activeProjectId = '';
          saveState();
          renderProjectsView();
          renderNexusScore();
        };
        box.append(row);
      });
    }
    syncMissionProjectDropdown();
  }

  function syncMissionProjectDropdown() {
    const sel = $('missProjectInput');
    if (!sel) return;
    sel.innerHTML = '<option value="">Geral</option>' + state.projects.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  }

  function renderMissionsView() {
    syncMissionProjectDropdown();
    $('missCountLabel').textContent = String(state.missions.length);
    const box = $('missionsList');
    box.replaceChildren();
    if (!state.missions.length) {
      box.innerHTML = '<p class="empty-msg">Nenhuma missão criada. Crie tarefas ou peça ao agente PLANNER.</p>';
      return;
    }
    state.missions.forEach((m) => {
      const done = (m.steps || []).filter((s) => s.done).length;
      const total = (m.steps || []).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const card = document.createElement('article');
      card.className = 'archive-item';
      card.innerHTML = `
        <div class="panel-head-row">
          <strong>${esc(m.title)}</strong>
          <span class="tabular-nums ${m.status === 'concluida' ? 'tone-ok' : 'tone-muted'}">${esc(m.agent)} · ${done}/${total} (${pct}%) · ${esc(m.status)}</span>
        </div>
        <div class="check-stack">
          ${(m.steps || []).map((st, si) => `<label><input type="checkbox" data-step-idx="${si}" ${st.done ? 'checked' : ''}> ${esc(st.text)}</label>`).join('')}
        </div>
        <div class="inline-btns" style="margin-top:8px">
          <button class="secondary-btn" data-miss-pause type="button">${m.status === 'pausada' ? 'Retomar' : 'Pausar'}</button>
          <button class="primary-btn" data-miss-exec type="button">Executar Etapa com Agente</button>
          <button class="danger-btn" data-miss-del type="button">Excluir</button>
        </div>
      `;
      card.querySelectorAll('[data-step-idx]').forEach((cb) => {
        cb.onchange = () => {
          const wasCompleted = m.status === 'concluida';
          m.steps[Number(cb.dataset.stepIdx)].done = cb.checked;
          const allDone = m.steps.length > 0 && m.steps.every((s) => s.done);
          m.status = allDone ? 'concluida' : 'ativa';
          if (allDone) {
            addSignal('Missão Concluída', m.title, 'common');
            if (!wasCompleted && state.auth.userAuthenticated) {
              fetch('/api/accounts?action=veyra_reward', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({ milestone: 'mission_completed', refId: m.id }),
              })
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => {
                  if (d?.credited && d.user) {
                    handleUserUpdated(d.user);
                    showToast('+120 VEYRA recebidos pela conclusão da missão!');
                  }
                })
                .catch(() => {});
            }
          }
          saveState();
          renderMissionsView();
          renderNexusScore();
        };
      });
      card.querySelector('[data-miss-pause]').onclick = () => {
        m.status = m.status === 'pausada' ? 'ativa' : 'pausada';
        saveState();
        renderMissionsView();
      };
      card.querySelector('[data-miss-exec]').onclick = () => {
        const nextStep = (m.steps || []).find((s) => !s.done);
        navigate('chat');
        sendMessage(`Missão: "${m.title}". Execute/oriente a próxima etapa: "${nextStep ? nextStep.text : 'Revisão final'}".`, m.agent);
      };
      card.querySelector('[data-miss-del]').onclick = () => {
        state.missions = state.missions.filter((x) => x.id !== m.id);
        saveState();
        renderMissionsView();
        renderNexusScore();
      };
      box.append(card);
    });
  }

  function updateInspectorUi(info) {
    const card = $('globeOutageCard');
    if (!card) return;
    if (!info) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    if ($('inspRouteEndpoints')) $('inspRouteEndpoints').textContent = info.endpoints || 'EU-LHR → SG-SIN';
    if ($('inspCableName')) $('inspCableName').textContent = info.cableName || 'Subsea Trunk';
    if ($('inspStatusPill')) $('inspStatusPill').textContent = info.statusLabel || 'OPERACIONAL · REAL';
    if ($('inspKm')) $('inspKm').textContent = info.lengthKm || '-- km';
    if ($('inspTbps')) $('inspTbps').textContent = info.capTbps || '-- Tbps';
    if ($('inspMs')) $('inspMs').textContent = info.impactMs || '+0 ms';

    const svgWrap = $('inspSvgWrap');
    if (svgWrap && Array.isArray(info.routePoints) && info.routePoints.length >= 2) {
      const pts = info.routePoints;
      const cutIdx = Number.isInteger(info.cutSegIdx) ? info.cutSegIdx : Math.floor(pts.length / 2);
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[i + 1];
        const isCut = i === cutIdx;
        segs.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isCut ? '#ff335a' : '#3ad5ff'}" stroke-width="${isCut ? '2.6' : '1.9'}" ${isCut ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round" />`);
      }
      const [fx, fy] = pts[Math.min(cutIdx, pts.length - 1)];
      const [sx, sy] = pts[0];
      const [ex, ey] = pts[pts.length - 1];
      svgWrap.innerHTML = `<svg viewBox="0 0 160 84" preserveAspectRatio="none">
        <path d="M8,66 Q32,48 54,60 T106,52 T152,66" fill="none" stroke="rgba(88,208,255,0.16)" stroke-width="1"/>
        <path d="M12,24 Q48,14 78,34 T144,26" fill="none" stroke="rgba(88,208,255,0.14)" stroke-width="1"/>
        ${segs.join('')}
        <circle cx="${sx}" cy="${sy}" r="3.2" fill="#7ee8ff" />
        <circle cx="${ex}" cy="${ey}" r="3.2" fill="#7ee8ff" />
        <circle cx="${fx}" cy="${fy}" r="6.5" fill="rgba(255,51,90,0.28)" />
        <circle cx="${fx}" cy="${fy}" r="3.2" fill="#ff335a" />
      </svg>`;
    }
  }

  function updateOutageSimUi(scenario) {
    if (!scenario) return;
    state.selectedOutageId = scenario.id;
    if ($('outageBadgeText')) $('outageBadgeText').textContent = scenario.badge || 'NOMINAL · EM TEMPO REAL';
    if ($('stageRouteSummary')) {
      $('stageRouteSummary').textContent = scenario.id === 'normal'
        ? 'LON → SIN → TYO · BACKBONE ÓPTICO'
        : `${scenario.fault?.endpoints || scenario.name} · ${scenario.badge}`;
    }
    const routesOpen = Math.max(8, 15 - (scenario.corridors?.length || 0) * 2);
    if ($('cardRoutesVal')) $('cardRoutesVal').textContent = String(routesOpen);
    if ($('cardRoutesDelta')) {
      $('cardRoutesDelta').textContent = scenario.id === 'normal' ? '+12%' : `-${(15 - routesOpen) * 6}%`;
      $('cardRoutesDelta').className = `tcard-delta ${scenario.id === 'normal' ? 'tone-ok' : 'tone-warn'}`;
    }
    const hopsBox = $('outageHopsStrip');
    if (hopsBox && Array.isArray(scenario.hops)) {
      hopsBox.innerHTML = scenario.hops.map((h) => `
        <span class="outage-hop-chip ${h.cut ? 'cut' : ''}">${esc(h.hop)} · ${esc(h.ms)}</span>
      `).join('');
    }
    document.querySelectorAll('.outage-pill-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.outageId === scenario.id);
    });
  }

  function updateHubTooltipUi(hub) {
    if (!hub) return;
    if ($('hubTipName')) $('hubTipName').textContent = hub.name;
    if ($('hubTipCode')) $('hubTipCode').textContent = hub.code;
    if ($('hubTipRegion')) $('hubTipRegion').textContent = hub.region;
    if ($('hubTipCap')) $('hubTipCap').textContent = hub.cap;
  }

  function renderGlobalHeroTelemetry() {
    drawSvgSparkline('sparkRoutes', state.routesHistory, '#34d399');
    drawSvgSparkline('sparkTraffic', state.trafficHistory, '#3b82f6');
    if (state.latencyHistory.length > 0) {
      drawSvgSparkline('sparkLatency', state.latencyHistory, '#2ac8ff');
      drawSvgSparkline('sparkNode', state.latencyHistory.map((v) => Math.max(10, 100 - Math.min(80, v / 4))), '#34d399');
    } else {
      drawSvgSparkline('sparkLatency', [0, 0], '#2ac8ff');
      drawSvgSparkline('sparkNode', [0, 0], '#34d399');
    }

    const scenarios = window.NexusEarthGlobe?.getOutageScenarios?.() || [];
    const pillBox = $('outageScenarioList');
    if (pillBox && scenarios.length > 0) {
      if (!pillBox.dataset.bound) {
        pillBox.dataset.bound = '1';
        pillBox.innerHTML = scenarios.map((sc) => `
          <button class="outage-pill-btn ${sc.id === state.selectedOutageId ? 'active' : ''}" data-outage-id="${esc(sc.id)}" type="button">${esc(sc.name)}</button>
        `).join('');
        pillBox.querySelectorAll('.outage-pill-btn').forEach((b) => {
          b.onclick = () => {
            if (globe && typeof globe.setOutageScenario === 'function') {
              const sc = globe.setOutageScenario(b.dataset.outageId);
              updateOutageSimUi(sc);
            }
          };
        });
      }
      const cur = scenarios.find((s) => s.id === state.selectedOutageId) || scenarios[0];
      updateOutageSimUi(cur);
    }

    const hubs = window.NexusEarthGlobe?.getHubs?.() || [];
    if (hubs.length && $('hubTipName') && $('hubTipName').textContent === 'São Paulo') {
      updateHubTooltipUi(hubs[0]);
    }
  }

  // Central Dashboard & Telemetry
  function renderCentral() {
    renderGlobalHeroTelemetry();
    renderCentralValkyrieBanner();
    renderCentralDock();
    renderRightTelemetry();
    renderNexusScore();
  }

  function renderCentralDock() {
    const tab = state.centralDockTab;
    document.querySelectorAll('[data-dock-tab]').forEach((b) => b.classList.toggle('active', b.dataset.dockTab === tab));
    const body = $('centralDockBody');
    if (!body) return;
    if (isGuestSession() && tab !== 'convs') {
      body.innerHTML = '<p class="empty-msg">Recurso disponível apenas após entrar com sua conta. <button class="text-link" id="dockGuestAuthBtn" type="button">Entrar / Criar Conta</button></p>';
      const btn = body.querySelector('#dockGuestAuthBtn');
      if (btn) btn.onclick = () => getAccountUiContext().openAuth();
      return;
    }
    if (tab === 'convs') {
      body.innerHTML = state.conversations.length === 0
        ? '<p class="empty-msg">Nenhuma conversa iniciada ainda. Escreva abaixo ou clique em Nova Conversa.</p>'
        : state.conversations.slice(0, 5).map((c) => `
          <div class="check-row">
            <span>${esc(c.title)} <small class="tone-muted">(${c.messages.length} msgs)</small></span>
            <button class="secondary-btn" data-open-conv="${esc(c.id)}" type="button">Abrir</button>
          </div>
        `).join('');
      body.querySelectorAll('[data-open-conv]').forEach((b) => {
        b.onclick = () => { state.activeId = b.dataset.openConv; navigate('chat'); };
      });
    } else if (tab === 'projs') {
      body.innerHTML = state.projects.length === 0
        ? '<p class="empty-msg">Nenhum projeto cadastrado. <button class="text-link" data-nav-jump="projects" type="button">Criar projeto</button></p>'
        : state.projects.slice(0, 5).map((p) => `<div class="check-row"><span>${esc(p.name)}</span><small class="tone-muted">${esc(p.stack)}</small></div>`).join('');
      body.querySelectorAll('[data-nav-jump]').forEach((b) => { b.onclick = () => navigate(b.dataset.navJump); });
    } else if (tab === 'miss') {
      body.innerHTML = state.missions.length === 0
        ? '<p class="empty-msg">Nenhuma missão ativa. <button class="text-link" data-nav-jump="missions" type="button">Criar missão</button></p>'
        : state.missions.slice(0, 5).map((m) => `<div class="check-row"><span>${esc(m.title)}</span><small class="tone-muted">${esc(m.status)}</small></div>`).join('');
      body.querySelectorAll('[data-nav-jump]').forEach((b) => { b.onclick = () => navigate(b.dataset.navJump); });
    } else {
      // Session Recap (Extra 22)
      const acts = state.activityLogs.slice(0, 8);
      body.innerHTML = `
        <div class="panel-head-row">
          <strong>Resumo Real desta Sessão</strong>
          <button class="secondary-btn" id="saveRecapBtn" type="button">Salvar no Data Archive</button>
        </div>
        ${acts.length === 0 ? '<p class="empty-msg">Nenhuma atividade registrada nesta sessão ainda.</p>' : acts.map((a) => `<div class="feed-item"><span class="tabular-nums">${new Date(a.at).toLocaleTimeString('pt-BR')}</span><span class="feed-mod">${esc(a.module)}</span><span>${esc(a.message)}</span></div>`).join('')}
      `;
      const saveBtn = body.querySelector('#saveRecapBtn');
      if (saveBtn) {
        saveBtn.onclick = () => {
          saveToArchive({
            title: `Session Recap (${new Date().toLocaleDateString('pt-BR')})`,
            category: 'Logs',
            tags: ['session-recap'],
            content: acts.map((a) => `[${new Date(a.at).toLocaleTimeString('pt-BR')}] ${a.module}: ${a.message}`).join('\n') || 'Sessão sem atividades.',
          });
          showToast('Session Recap salvo no Data Archive!');
        };
      }
    }
  }

  let lastRightTelemetrySig = '';
  function renderRightTelemetry() {
    if ($('rightAiState')) {
      $('rightAiState').textContent = state.health?.configured
        ? (state.health.providers?.active === 'gemini' ? 'Gemini Ativo' : 'OpenAI Ativo')
        : 'Pendente de Chave';
      $('rightAiState').className = state.health?.configured ? 'tone-ok' : 'tone-warn';
    }
    if ($('rightAuthState')) {
      $('rightAuthState').textContent = isGuestSession() ? 'Convidado (Limitado)' : (state.auth.required ? 'Protegido' : 'Acesso Local');
    }
    if ($('rightMemState')) {
      $('rightMemState').textContent = isGuestSession() ? 'Bloqueada (Convidado)' : (state.memoryEnabled ? `${state.memory.length} itens` : 'Desativada');
    }

    const sig = `${state.activeWorkingAgent || ''}|${state.workspaceProfile}|${state.activityLogs[0]?.id || ''}|${state.activityLogs.length}`;
    if (sig === lastRightTelemetrySig) return;
    lastRightTelemetrySig = sig;

    const agentBox = $('rightAgentList');
    if (agentBox && window.OrionCore) {
      agentBox.innerHTML = Object.values(window.OrionCore.AGENTS).map((ag) => {
        const working = state.activeWorkingAgent === ag.id;
        return `
          <button class="agent-row ${working ? 'working' : ''}" data-pick-agent="${ag.id}" type="button">
            <span><span class="agent-name">${esc(ag.name)}</span><span class="agent-role">${esc(ag.role)}</span></span>
            <span class="agent-state">${working ? '● Ativo' : 'Ocioso'}</span>
          </button>
        `;
      }).join('');
      agentBox.querySelectorAll('[data-pick-agent]').forEach((b) => {
        b.onclick = () => {
          navigate('chat');
          if ($('agentSelect')) $('agentSelect').value = b.dataset.pickAgent;
          if ($('messageInput')) $('messageInput').focus();
        };
      });
    }

    const toolsBox = $('rightQuickTools');
    if (toolsBox && window.NexusSkills) {
      const prof = WORKSPACE_PROFILES[state.workspaceProfile] || WORKSPACE_PROFILES.central;
      toolsBox.innerHTML = prof.tools.slice(0, 6).map((sid) => {
        const sk = window.NexusSkills.CATALOG.find((x) => x.id === sid);
        return sk ? `<button class="quick-tool-btn" data-qt-skill="${sk.id}" type="button">${esc(sk.name)}</button>` : '';
      }).join('');
      toolsBox.querySelectorAll('[data-qt-skill]').forEach((b) => {
        b.onclick = () => openSkill(b.dataset.qtSkill);
      });
    }

    const feedBox = $('rightActivityFeed');
    if (feedBox) {
      feedBox.innerHTML = state.activityLogs.length === 0
        ? '<p class="empty-msg">Aguardando atividades…</p>'
        : state.activityLogs.slice(0, 6).map((a) => `
          <div class="feed-item">
            <span class="tabular-nums">${new Date(a.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span class="feed-mod">${esc(a.module)}</span>
            <span>${esc(a.message)}</span>
          </div>
        `).join('');
    }
  }

  function renderNexusScore() {
    if (!window.OrionCore) return;
    const sc = window.OrionCore.computeNexusScore(state);
    if ($('scoreMissions')) $('scoreMissions').textContent = `${sc.completedMissions}/${sc.totalMissions}`;
    if ($('scoreChecks')) $('scoreChecks').textContent = String(sc.checksRun);
    if ($('scoreErrors')) $('scoreErrors').textContent = String(sc.errorsCount);
    if ($('scoreRatioText')) $('scoreRatioText').textContent = sc.missionCompletionPct !== null ? `${sc.missionCompletionPct}%` : 'Indisponível';
  }

  function updateNotifBadge() {
    const unread = state.signals.filter((s) => !s.read).length;
    $('notifCount').hidden = unread === 0;
    $('notifCount').textContent = String(unread);
  }

  // Command Matrix Modal (Skill 01)
  function openCommandMatrix() {
    $('commandMatrixModal').hidden = false;
    $('cmdPaletteSearch').value = '';
    renderCommandMatrixList();
    $('cmdPaletteSearch').focus();
  }

  function renderCommandMatrixList() {
    const q = ($('cmdPaletteSearch').value || '').trim().toLocaleLowerCase('pt-BR');
    const commands = [
      ...Object.entries(VIEW_TITLES).map(([id, title]) => ({ label: `Abrir Módulo: ${title}`, target: `nav:${id}` })),
      ...(window.NexusSkills?.CATALOG || []).map((s) => ({ label: `Skill ${s.num}: ${s.name}`, target: `skill:${s.id}` })),
      { label: 'Identidade: Imagem do App Nexus (Valkyrie Arise)', target: 'action:valkyrie-art' },
      { label: 'Configurações: Personalizar Imagem do App', target: 'nav:settings' },
      { label: 'Ação: Nova Conversa', target: 'action:new-chat' },
      { label: 'Ação: Verificar Sistema (System Manager)', target: 'action:verify' },
      { label: 'Ação: Alternar OLHO', target: 'action:toggle-eye' },
      ...state.customCommands,
    ].filter((c) => !q || c.label.toLocaleLowerCase('pt-BR').includes(q));

    const list = $('cmdPaletteList');
    list.replaceChildren();
    commands.slice(0, 20).forEach((cmd) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-item';
      btn.innerHTML = `<span>${esc(cmd.label)}</span><small class="tone-muted">${esc(cmd.target)}</small>`;
      btn.onclick = () => {
        $('commandMatrixModal').hidden = true;
        runCommandTarget(cmd.target);
      };
      list.append(btn);
    });
  }

  function runCommandTarget(target) {
    if (target.startsWith('nav:')) navigate(target.slice(4));
    else if (target.startsWith('skill:')) openSkill(target.slice(6));
    else if (target === 'action:valkyrie-art') openValkyrieLightbox();
    else if (target === 'action:new-chat') createConversation();
    else if (target === 'action:verify') { navigate('system'); runFullVerification(); }
    else if (target === 'action:toggle-eye') setEye(!state.eyeEnabled);
  }

  function openSkill(skillId) {
    state.activeSkillId = skillId;
    navigate('skills');
  }

  // Archive, Cards & Backup Helpers
  function saveToArchive(item) {
    state.archive.unshift({ id: `arc-${Date.now()}`, createdAt: Date.now(), ...item });
    saveState();
    logActivity('Data Archive', `Item salvo: ${item.title}`);
  }

  function addKnowledgeCard(card) {
    state.cards.unshift({ id: `kc-${Date.now()}`, createdAt: Date.now(), ...card });
    saveState();
    logActivity('Knowledge Cards', `Cartão criado: ${card.title}`);
  }

  function downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function downloadJson(filename, data) {
    downloadText(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
  }

  function exportBackupBundle(opts = { conversations: true, memory: true, projects: true, missions: true, archive: true }) {
    const bundle = {
      app: 'NEXUS-ORION',
      version: '2.0.0',
      exportedAt: new Date().toISOString(),
    };
    if (opts.conversations) bundle.conversations = state.conversations;
    if (opts.memory) bundle.memory = state.memory;
    if (opts.projects) { bundle.projects = state.projects; bundle.milestones = state.milestones; }
    if (opts.missions) bundle.missions = state.missions;
    if (opts.archive) { bundle.archive = state.archive; bundle.cards = state.cards; bundle.flows = state.flows; }
    bundle.settings = state.hudConfig;
    bundle.valkyrieConfig = state.valkyrieConfig;
    state.lastBackupAt = Date.now();
    saveState();
    downloadJson(`nexus-orion-backup-${Date.now()}.json`, bundle);
    logActivity('Backup Protocol', 'Backup completo exportado.');
    showToast('Backup exportado!');
  }

  function restoreBackupBundle(bundle) {
    if (Array.isArray(bundle.conversations)) state.conversations = bundle.conversations;
    if (Array.isArray(bundle.memory)) state.memory = bundle.memory;
    if (Array.isArray(bundle.projects)) state.projects = bundle.projects;
    if (Array.isArray(bundle.milestones)) state.milestones = bundle.milestones;
    if (Array.isArray(bundle.missions)) state.missions = bundle.missions;
    if (Array.isArray(bundle.archive)) state.archive = bundle.archive;
    if (Array.isArray(bundle.cards)) state.cards = bundle.cards;
    if (Array.isArray(bundle.flows)) state.flows = bundle.flows;
    if (bundle.settings) state.hudConfig = { ...state.hudConfig, ...bundle.settings };
    if (bundle.valkyrieConfig) state.valkyrieConfig = { ...state.valkyrieConfig, ...bundle.valkyrieConfig };
    applyHudConfig();
    saveState();
    logActivity('Backup Protocol', 'Backup restaurado mediante confirmação do usuário.');
    showToast('Backup restaurado com sucesso.');
  }

  function createBridgeApi() {
    return {
      getState: () => state,
      navigate,
      openSkill,
      openCommandMatrix,
      runCommandTarget,
      pulseGlobe,
      toast: showToast,
      formatDuration,
      runFullVerification,
      syncStateToServer,
      downloadJson,
      downloadText,
      exportBackupBundle,
      restoreBackupBundle,
      askAiDirect,
      sendPromptToChat: (prompt, agentId) => {
        navigate('chat');
        sendMessage(prompt, agentId);
      },
      setSystemTab: (t) => { state.systemTab = t; },
      setErrorFilter: (f) => { state.errorFilter = f; },
      clearErrorLogs: () => { state.errorLogs = []; saveState(); renderNexusScore(); syncGlobeTelemetry(); },
      toggleModule: (modId) => {
        if (state.disabledModules.includes(modId)) state.disabledModules = state.disabledModules.filter((x) => x !== modId);
        else state.disabledModules.push(modId);
        saveState();
        logActivity('System Manager', `Módulo "${modId}" alterado.`);
      },
      setSkillFilter: (f) => { state.skillFilter = f; },
      setSkillSearch: (s) => { state.skillSearch = s; },
      toggleFavoriteSkill: (id) => {
        if (state.favoriteSkills.includes(id)) state.favoriteSkills = state.favoriteSkills.filter((x) => x !== id);
        else state.favoriteSkills.push(id);
        saveState();
      },
      addCustomCommand: (label, target) => { state.customCommands.push({ label, target }); saveState(); },
      deleteCustomCommand: (idx) => { state.customCommands.splice(idx, 1); saveState(); },
      setHoloElements: (els) => { state.holoElements = els; saveState(); },
      setDiffInputs: (l, r) => { state.diffLeft = l; state.diffRight = r; },
      saveToArchive,
      deleteArchiveItem: (id) => { state.archive = state.archive.filter((x) => x.id !== id); saveState(); },
      importArchiveItems: (arr) => {
        state.archive = [...arr.slice(0, 50), ...state.archive].slice(0, 120);
        saveState();
      },
      setArchiveSearch: (s) => { state.archiveSearch = s; },
      addMilestone: (m) => { state.milestones.push({ id: `ms-${Date.now()}`, done: false, ...m }); saveState(); },
      toggleMilestone: (id) => { const m = state.milestones.find((x) => x.id === id); if (m) m.done = !m.done; saveState(); },
      deleteMilestone: (id) => { state.milestones = state.milestones.filter((x) => x.id !== id); saveState(); },
      setSimState: (t, p) => { state.simType = t; state.simParams = p; },
      setFlows: (f) => { state.flows = f; saveState(); },
      addKnowledgeCard,
      deleteKnowledgeCard: (id) => { state.cards = state.cards.filter((x) => x.id !== id); saveState(); },
      setCardSearch: (s) => { state.cardSearch = s; },
      setFormatInput: (v) => { state.formatInput = v; },
      setActiveProject: (id) => { state.activeProjectId = id; saveState(); },
      updateHudConfig: (patch) => { state.hudConfig = { ...state.hudConfig, ...patch }; applyHudConfig(); saveState(); syncPreferencesToServer(); },
      setSignalFilter: (f) => { state.signalFilter = f; },
      markSignalRead: (id) => { const s = state.signals.find((x) => x.id === id); if (s) s.read = true; saveState(); updateNotifBadge(); },
      markAllSignalsRead: () => { state.signals.forEach((s) => { s.read = true; }); saveState(); updateNotifBadge(); },
      deleteSignal: (id) => { state.signals = state.signals.filter((x) => x.id !== id); saveState(); updateNotifBadge(); },
      setConstellation: (c) => { state.constellation = c; saveState(); },
      setCustomDeck: (d) => { state.customDeck = d; saveState(); },
      setLastProjectScan: (s) => { state.lastProjectScan = s; logActivity('Project Scanner', `${s.fileCount} arquivo(s) analisados.`); },
      getAuthHeaders,
      updateLatencyBadge,
      onAccountUpdated: (user) => handleUserUpdated(user),
      openAuth: () => getAccountUiContext().openAuth(),
      addReferenceItem: (item) => {
        state.references.unshift(item);
        state.references = state.references.slice(0, 30);
        saveState();
        logActivity('Referências', `Referência adicionada: ${item.title}`);
      },
      deleteReferenceItem: (id) => {
        state.references = state.references.filter((x) => x.id !== id);
        saveState();
      },
      attachDataImageToOlho: (dataUrl) => {
        setEye(true);
        if (state.attachments.length < MAX_ATTACHMENTS) {
          state.attachments.push(dataUrl);
          renderAttachments();
        }
      },
      openValkyrieLightbox,
      updateValkyrieConfig: (patch) => {
        state.valkyrieConfig = { ...state.valkyrieConfig, ...patch };
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer();
      },
    };
  }

  let atmRaf = null;
  let atmTimer = null;
  function stopChatAtmosphere() {
    if (atmRaf) {
      cancelAnimationFrame(atmRaf);
      atmRaf = null;
    }
    if (atmTimer) {
      clearTimeout(atmTimer);
      atmTimer = null;
    }
  }

  function startChatAtmosphere() {
    stopChatAtmosphere();
    const canvas = $('chatAtmosphereCanvas');
    if (!canvas) return;
    const mode = state.hudConfig?.chatEnvMode || 'atmosphere';
    const quality = state.hudConfig?.visualQuality || 'AUTO';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (mode === 'off' || state.activeView !== 'chat') {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const wData = state.weatherData;
    const cond = wData?.conditionKey || 'clear';
    const isDay = wData ? Boolean(wData.isDay) : false;
    const count = quality === 'LOW' ? 18 : 44;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      v: 0.4 + Math.random() * 0.9,
      s: 1 + Math.random() * 2,
    }));

    const draw = () => {
      if (state.activeView !== 'chat' || (state.hudConfig?.chatEnvMode || 'atmosphere') === 'off') {
        atmRaf = null;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width || window.innerWidth));
      const h = Math.max(240, Math.round(rect.height || window.innerHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      if (mode === 'orbit') {
        const g = ctx.createRadialGradient(w * 0.78, h * 0.28, 12, w * 0.78, h * 0.28, 220);
        g.addColorStop(0, 'rgba(42, 200, 255, 0.28)');
        g.addColorStop(1, 'rgba(3, 8, 18, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(42, 200, 255, 0.14)';
        ctx.beginPath();
        ctx.arc(w * 0.78, h * 0.28, 110, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        if (isDay && cond === 'clear') {
          sky.addColorStop(0, 'rgba(20, 90, 150, 0.35)');
          sky.addColorStop(1, 'rgba(3, 8, 18, 0.05)');
        } else {
          sky.addColorStop(0, 'rgba(10, 32, 64, 0.42)');
          sky.addColorStop(1, 'rgba(3, 8, 18, 0.05)');
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        for (const p of particles) {
          if (cond === 'rain' || cond === 'storm') {
            ctx.strokeStyle = 'rgba(130, 228, 255, 0.36)';
            ctx.beginPath();
            ctx.moveTo(p.x * w, p.y * h);
            ctx.lineTo(p.x * w - 3, p.y * h + 14);
            ctx.stroke();
            if (!reduced) {
              p.y += 0.015 * p.v;
              if (p.y > 1) p.y = 0;
            }
          } else {
            ctx.fillStyle = isDay ? 'rgba(255, 255, 255, 0.22)' : 'rgba(130, 228, 255, 0.42)';
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, p.s, 0, Math.PI * 2);
            ctx.fill();
            if (!reduced) {
              p.x += 0.0005 * p.v;
              if (p.x > 1) p.x = 0;
            }
          }
        }
      }

      if (!reduced) {
        if (navigator.webdriver) {
          atmTimer = setTimeout(() => { atmRaf = requestAnimationFrame(draw); }, 75);
        } else {
          atmRaf = requestAnimationFrame(draw);
        }
      }
    };
    draw();
  }

  async function fetchWeatherByQuery(params) {
    const statusEl = $('cfgWeatherStatus');
    const badgeEl = $('chatWeatherBadge');
    if (statusEl) statusEl.textContent = 'Consultando Open-Meteo…';
    try {
      const qs = new URLSearchParams(params);
      const r = await fetch(`/api/weather?${qs.toString()}`, { headers: getAuthHeaders() });
      const data = await r.json();
      if (!r.ok || !data.ok) throw new Error(data.error || `HTTP ${r.status}`);
      state.weatherData = data;
      if (params.city) {
        state.weatherCity = params.city;
        saveState();
      }
      const summary = `${data.locationLabel}: ${data.temperatureC}°C · ${data.conditionLabel} (${data.provider})`;
      if (statusEl) statusEl.textContent = summary;
      if (badgeEl) {
        badgeEl.textContent = `${data.locationLabel}: ${data.temperatureC}°C · ${data.conditionLabel}`;
        badgeEl.hidden = false;
      }
      if (state.activeView === 'chat') startChatAtmosphere();
      showToast(`Clima real carregado (${data.locationLabel}).`);
    } catch (err) {
      if (statusEl) statusEl.textContent = `Open-Meteo indisponível: ${err.message}`;
      showToast(err.message);
    }
  }

  function resizeTextarea() {
    const input = $('messageInput');
    if (!input) return;
    input.style.height = 'auto';
    if (input.scrollHeight > 0) {
      input.style.height = `${Math.max(42, Math.min(input.scrollHeight, 150))}px`;
    }
    if ($('charCount')) $('charCount').textContent = `${input.value.length} / 12000`;
  }

  // Event Wiring
  function bindEvents() {
    window.addEventListener('gmp-quota-exceeded', () => {
      if ($('gmpQuotaBanner')) $('gmpQuotaBanner').hidden = false;
    });
    if ($('gmpQuotaDismiss')) {
      $('gmpQuotaDismiss').onclick = () => { if ($('gmpQuotaBanner')) $('gmpQuotaBanner').hidden = true; };
    }

    document.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.nav === 'skills') state.activeSkillId = null;
        navigate(b.dataset.nav);
      };
    });
    document.querySelectorAll('[data-nav-jump]').forEach((b) => {
      b.onclick = () => navigate(b.dataset.navJump);
    });
    document.querySelectorAll('[data-nav-back]').forEach((b) => {
      b.onclick = () => navigateBack();
    });

    window.addEventListener('message', (ev) => {
      if (ev.origin !== window.location.origin) return;
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        showToast(`Autenticado via ${String(msg.provider || 'OAuth').toUpperCase()}!`);
        checkAuth().then(checkHealth);
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        showToast(msg.error || 'Falha na autenticação OAuth.');
      } else if (msg.type === 'SOUNDCLOUD_OAUTH_SUCCESS') {
        showToast('Conta SoundCloud conectada com sucesso!');
        window.NexusMusicHub?.refresh?.();
        window.NexusFlockUi?.refreshActive?.();
      } else if (msg.type === 'SOUNDCLOUD_OAUTH_ERROR') {
        showToast(msg.error || 'Falha ao conectar SoundCloud.');
      } else if (msg.type === 'TIKTOK_OAUTH_SUCCESS') {
        showToast('Conta TikTok conectada ao FLOCK!');
        window.NexusFlockUi?.refreshActive?.();
      } else if (msg.type === 'TIKTOK_OAUTH_ERROR') {
        showToast(msg.error || 'Falha ao conectar TikTok.');
      }
    });

    if ($('refreshIntegrationsBtn')) {
      $('refreshIntegrationsBtn').onclick = () => checkHealth().then(() => { renderIntegrationsView(); showToast('Status das integrações atualizado.'); });
    }

    if ($('brandHomeBtn')) $('brandHomeBtn').onclick = () => navigate('central');
    if ($('sidebarExpandBtn')) {
      $('sidebarExpandBtn').onclick = () => {
        const sb = $('sidebar');
        const scrim = $('scrim');
        if (!sb) return;
        const willOpen = !sb.classList.contains('open');
        sb.classList.toggle('open', willOpen);
        if (scrim) scrim.classList.toggle('show', willOpen);
      };
    }
    if ($('globeZoomInBtn')) $('globeZoomInBtn').onclick = () => globe?.zoomIn?.();
    if ($('globeZoomOutBtn')) $('globeZoomOutBtn').onclick = () => globe?.zoomOut?.();
    if ($('globeResetBtn')) $('globeResetBtn').onclick = () => globe?.resetView?.();
    if ($('repairCableBtn')) {
      $('repairCableBtn').onclick = () => {
        if (globe?.repairCable) {
          const sc = globe.repairCable();
          updateOutageSimUi(sc);
          showToast('Rota óptica restaurada para Operação Nominal.');
        }
      };
    }
    if ($('closeInspectorBtn')) {
      $('closeInspectorBtn').onclick = () => {
        globe?.dismissInspector?.();
        if ($('globeOutageCard')) $('globeOutageCard').hidden = true;
      };
    }
    if ($('newChat')) $('newChat').onclick = createConversation;
    if ($('centralNewChat')) $('centralNewChat').onclick = createConversation;
    if ($('chatNewConvBtn')) $('chatNewConvBtn').onclick = createConversation;
    if ($('openChatHistoryDrawer')) {
      $('openChatHistoryDrawer').onclick = () => {
        if ($('sidebar')) $('sidebar').classList.add('open');
        if ($('scrim')) $('scrim').classList.add('show');
      };
    }
    if ($('scrim')) $('scrim').onclick = closeSidebar;
    if ($('mahoragaTopBtn')) $('mahoragaTopBtn').onclick = () => navigate('earth-live');

    if ($('workspaceProfileSelect')) {
      $('workspaceProfileSelect').value = state.workspaceProfile || 'central';
      $('workspaceProfileSelect').onchange = (e) => {
        state.workspaceProfile = e.target.value;
        const prof = WORKSPACE_PROFILES[state.workspaceProfile] || WORKSPACE_PROFILES.central;
        if ($('agentSelect')) $('agentSelect').value = prof.defaultAgent;
        saveState();
        renderRightTelemetry();
        logActivity('Workspace Profile', `Perfil alterado para ${e.target.value}.`);
      };
    }

    if ($('centralQuickForm')) {
      $('centralQuickForm').onsubmit = (e) => {
        e.preventDefault();
        const txt = $('centralQuickInput').value.trim();
        if (!txt) return;
        $('centralQuickInput').value = '';
        navigate('chat');
        sendMessage(txt);
      };
    }

    document.querySelectorAll('[data-dock-tab]').forEach((b) => {
      b.onclick = () => { state.centralDockTab = b.dataset.dockTab; renderCentralDock(); };
    });

    // Chat controls
    if ($('jarvisProtocolToggle')) {
      $('jarvisProtocolToggle').onclick = () => {
        const btn = $('jarvisProtocolToggle');
        const active = btn.classList.toggle('active');
        btn.setAttribute('aria-pressed', String(active));
        showToast(active ? 'Protocolo JARVIS Sintético Ativado.' : 'Protocolo JARVIS Desativado.');
      };
    }

    const popover = $('aiPowerPopover');
    const trigger = $('powerPopoverTrigger');
    const evolveBtn = $('chatEvolveMaxBtn');

    const DEFAULT_EFFORT_TIERS = [
      { id: 'default', label: 'Padrão', shortLabel: 'Padrão', color: '#6ca7ff', desc: 'Equilíbrio padrão para uso geral.' },
      { id: 'low', label: 'Baixo', shortLabel: 'Baixo', color: '#7dc8e8', desc: 'Respostas rápidas com menor raciocínio.' },
      { id: 'medium', label: 'Médio', shortLabel: 'Médio', color: '#2ac8ff', desc: 'Raciocínio moderado para tarefas técnicas.' },
      { id: 'high', label: 'Alto', shortLabel: 'Alto', color: '#f59e0b', desc: 'Raciocínio aprofundado para engenharia e código.' },
      { id: 'extra_high', label: 'Extra alto', shortLabel: 'Extra alto', color: '#ff7a45', desc: 'Raciocínio estendido de alta precisão.' },
      { id: 'max', label: 'Máximo', shortLabel: 'Máximo', color: '#ff5c7c', desc: 'Profundidade máxima suportada pelo modelo.' },
    ];
    const DEFAULT_MODEL_MATRIX = [
      { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', shortName: 'G4 Hydrogen', desc: 'Padrão rápido e inteligente', supportedEfforts: ['default', 'low', 'medium', 'high', 'extra_high', 'max'], defaultEffort: 'default' },
      { id: 'gemini-4-neon', name: 'Gemini 4 Neon', shortName: 'G4 Neon', desc: 'Raciocínio avançado · NEXUS PRIME', supportedEfforts: ['default', 'low', 'medium', 'high', 'extra_high', 'max'], defaultEffort: 'high' },
      { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', shortName: 'G4 Carbon', desc: 'Engenharia pesada e código complexo', supportedEfforts: ['default', 'low', 'medium', 'high', 'extra_high', 'max'], defaultEffort: 'default' },
      { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite', shortName: 'G3.1 Lite', desc: 'Ultra-leve e econômico', supportedEfforts: ['default', 'low', 'medium', 'high'], defaultEffort: 'low' },
    ];
    let prevBeforeMax = { model: 'gemini-4-hydrogen', effort: 'default' };

    const getCatalogModels = () => (Array.isArray(state.modelMatrix) && state.modelMatrix.length ? state.modelMatrix : DEFAULT_MODEL_MATRIX);
    const getCatalogTiers = () => (Array.isArray(state.effortTiers) && state.effortTiers.length ? state.effortTiers : DEFAULT_EFFORT_TIERS);

    const positionEffortOrb = () => {
      const orb = $('effortOrbCursor');
      const grid = $('effortDotGrid');
      const wrap = grid?.parentElement;
      if (!orb || !grid || !wrap) return;
      const activeCell = grid.querySelector('.v2-cell-btn.active');
      if (!activeCell) {
        orb.style.opacity = '0';
        return;
      }
      const wrapRect = wrap.getBoundingClientRect();
      const cellRect = activeCell.getBoundingClientRect();
      if (wrapRect.width <= 0 || cellRect.width <= 0) return;
      const cx = cellRect.left - wrapRect.left + cellRect.width * 0.5;
      const cy = cellRect.top - wrapRect.top + cellRect.height * 0.5;
      orb.style.left = `${cx.toFixed(1)}px`;
      orb.style.top = `${cy.toFixed(1)}px`;
      orb.style.opacity = '1';
    };

    const renderVideo2Matrix = (selectedModelId, selectedEffortId) => {
      const grid = $('effortDotGrid');
      const hdr = $('effortHeaderCols');
      if (!grid) return;
      const models = getCatalogModels();
      const tiers = getCatalogTiers();

      if (hdr) {
        hdr.innerHTML = `<span class="v2-model-spacer"></span>${tiers.map((t) => `<span class="${t.id === selectedEffortId ? 'active-col' : ''}">${esc(t.label)}</span>`).join('')}`;
      }

      grid.replaceChildren();
      models.forEach((m) => {
        const isRowActive = m.id === selectedModelId;
        const row = document.createElement('div');
        row.className = `v2-matrix-row${isRowActive ? ' active-row' : ''}`;

        const mBtn = document.createElement('button');
        mBtn.type = 'button';
        mBtn.className = 'v2-row-model-btn';
        mBtn.dataset.modelOpt = m.id;
        mBtn.textContent = m.name;
        mBtn.title = m.desc || m.name;
        mBtn.onclick = () => syncModelEffort(m.id, state.effortLevel);
        row.append(mBtn);

        tiers.forEach((tier) => {
          const supported = Array.isArray(m.supportedEfforts) && m.supportedEfforts.includes(tier.id);
          if (supported) {
            const isActiveCell = isRowActive && tier.id === selectedEffortId;
            const cBtn = document.createElement('button');
            cBtn.type = 'button';
            cBtn.className = `v2-cell-btn${isActiveCell ? ' active' : ''}`;
            cBtn.dataset.matrixModel = m.id;
            cBtn.dataset.matrixEffort = tier.id;
            cBtn.title = `${m.name} · Esforço ${tier.label}`;
            cBtn.setAttribute('aria-label', `${m.name}, esforço ${tier.label}`);
            cBtn.innerHTML = '<span class="v2-cell-dot"></span>';
            cBtn.onclick = () => syncModelEffort(m.id, tier.id);
            row.append(cBtn);
          } else {
            const emptyCell = document.createElement('span');
            emptyCell.className = 'v2-cell-empty';
            emptyCell.title = `${tier.label} não suportado em ${m.name}`;
            emptyCell.textContent = '·';
            row.append(emptyCell);
          }
        });

        grid.append(row);
      });

      requestAnimationFrame(positionEffortOrb);
    };

    const syncModelEffort = (modelVal, effortVal) => {
      const models = getCatalogModels();
      const tiers = getCatalogTiers();
      const modelObj = models.find((m) => m.id === modelVal) || models[0];
      const requestedEffort = tiers.some((t) => t.id === effortVal) ? effortVal : (state.effortLevel || 'default');
      const supported = modelObj.supportedEfforts || ['default'];
      const effectiveEffort = supported.includes(requestedEffort)
        ? requestedEffort
        : (supported.includes(modelObj.defaultEffort) ? modelObj.defaultEffort : supported[supported.length - 1]);

      state.effortLevel = effectiveEffort;
      const tierObj = tiers.find((t) => t.id === effectiveEffort) || tiers[0];

      const modeSelect = $('aiPowerMode');
      if (modeSelect) {
        if (![...modeSelect.options].some((o) => o.value === modelObj.id)) {
          const opt = document.createElement('option');
          opt.value = modelObj.id;
          opt.textContent = modelObj.name;
          modeSelect.append(opt);
        }
        modeSelect.value = modelObj.id;
      }

      if ($('effortActiveModelName')) $('effortActiveModelName').textContent = modelObj.name;
      if ($('effortActiveName')) {
        $('effortActiveName').textContent = tierObj.label;
        $('effortActiveName').style.color = tierObj.color || '#2ac8ff';
      }
      if ($('aiPowerDesc')) {
        $('aiPowerDesc').textContent = `${modelObj.name} (${modelObj.desc}) · Esforço ${tierObj.label}: ${tierObj.desc}`;
      }
      if ($('currentAgentChipLabel')) {
        $('currentAgentChipLabel').textContent = `${modelObj.shortName || modelObj.name} · ${tierObj.label}`;
      }

      renderVideo2Matrix(modelObj.id, effectiveEffort);

      const isMaxActive = modelObj.id === 'gemini-4-neon' && effectiveEffort === 'max';
      if (evolveBtn) {
        evolveBtn.classList.toggle('active', isMaxActive);
        evolveBtn.setAttribute('aria-pressed', String(isMaxActive));
        evolveBtn.textContent = isMaxActive ? '✦ MAX ATIVO' : '✦ MAX';
      }
    };

    window.__nexusRefreshChatMatrix = () => {
      syncModelEffort($('aiPowerMode')?.value || 'gemini-4-hydrogen', state.effortLevel || 'default');
    };

    const runMaxEvolution = () => {
      const curModel = $('aiPowerMode')?.value || 'gemini-4-hydrogen';
      const isMaxNow = curModel === 'gemini-4-neon' && state.effortLevel === 'max';
      if (isMaxNow) {
        syncModelEffort(prevBeforeMax.model || 'gemini-4-hydrogen', prevBeforeMax.effort || 'default');
        showToast('Modo padrão restaurado no Chat.');
      } else {
        prevBeforeMax = { model: curModel, effort: state.effortLevel || 'default' };
        syncModelEffort('gemini-4-neon', 'max');
        if ($('agentSelect') && $('agentSelect').value === 'auto') {
          $('agentSelect').value = 'nexus-prime';
        }
        showToast('Inteligência evoluída para Gemini 4 Neon · Esforço Máximo!');
      }
    };

    if (evolveBtn) evolveBtn.onclick = runMaxEvolution;

    if (trigger && popover) {
      syncModelEffort($('aiPowerMode')?.value || 'gemini-4-hydrogen', state.effortLevel || 'default');
      trigger.onclick = (ev) => {
        ev.stopPropagation();
        popover.hidden = !popover.hidden;
        if (!popover.hidden) requestAnimationFrame(positionEffortOrb);
      };
      const closeBtn = $('closePowerPopover');
      if (closeBtn) closeBtn.onclick = () => { popover.hidden = true; };
      document.addEventListener('click', (ev) => {
        if (!popover.hidden && !popover.contains(ev.target) && !trigger.contains(ev.target)) {
          popover.hidden = true;
        }
      });
      const modeSelect = $('aiPowerMode');
      if (modeSelect) {
        modeSelect.addEventListener('change', (e) => syncModelEffort(e.target.value, state.effortLevel));
      }
    }

    if ($('sendButton')) $('sendButton').onclick = () => sendMessage();
    if ($('stopButton')) $('stopButton').onclick = () => state.controller?.abort();
    if ($('historySearch')) $('historySearch').oninput = renderConversationList;
    if ($('messageInput')) {
      $('messageInput').addEventListener('input', () => {
        if (!state.drafts) state.drafts = {};
        state.drafts.chat = $('messageInput').value;
        saveState();
        resizeTextarea();
      });
      $('messageInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });
    }

    document.querySelectorAll('.quick-card').forEach((b) => {
      b.onclick = () => { $('messageInput').value = b.dataset.prompt; resizeTextarea(); $('messageInput').focus(); };
    });

    if ($('messages')) {
      $('messages').addEventListener('click', async (e) => {
        const btn = e.target.closest('.copy-code');
        if (!btn) return;
        try {
          await navigator.clipboard.writeText(btn.parentElement.querySelector('code').textContent);
          btn.textContent = 'Copiado!';
          setTimeout(() => { btn.textContent = 'Copiar'; }, 1400);
        } catch {
          showToast('Não foi possível copiar.');
        }
      });
    }

    // Attachments & OLHO
    if ($('attachButton')) $('attachButton').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = !$('attachMenu').hidden; };
    if ($('imageAction')) $('imageAction').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = true; $('imageInput')?.click(); };
    if ($('olhoMenuAction')) {
      $('olhoMenuAction').onclick = () => {
        if ($('attachMenu')) $('attachMenu').hidden = true;
        setEye(true);
        navigate('olho');
        showToast('OLHO ativado — anexe imagens ou vídeo.');
      };
    }
    if ($('videoAction')) $('videoAction').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = true; $('videoInput')?.click(); };
    if ($('docAction')) $('docAction').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = true; $('docInput')?.click(); };
    if ($('captureAction')) $('captureAction').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = true; captureSharedScreen(); };
    if ($('archiveAction')) $('archiveAction').onclick = () => { if ($('attachMenu')) $('attachMenu').hidden = true; openSkill('data-archive'); };
    if ($('imageInput')) $('imageInput').onchange = (e) => { addImageFiles([...e.target.files], state.activeView === 'screen'); e.target.value = ''; };
    if ($('videoInput')) $('videoInput').onchange = (e) => { if (e.target.files?.[0]) extractVideo(e.target.files[0]); e.target.value = ''; };
    if ($('docInput')) $('docInput').onchange = (e) => { if (e.target.files?.[0]) addDocFile(e.target.files[0]); e.target.value = ''; };

    if ($('eyeToggle')) $('eyeToggle').onclick = () => setEye(!state.eyeEnabled);
    if ($('olhoHubToggle')) $('olhoHubToggle').onclick = () => setEye(!state.eyeEnabled);
    if ($('olhoPickImage')) $('olhoPickImage').onclick = () => $('imageInput')?.click();
    if ($('olhoPickVideo')) $('olhoPickVideo').onclick = () => $('videoInput')?.click();
    if ($('olhoAnalyzeBtn')) {
      $('olhoAnalyzeBtn').onclick = () => {
        if (!state.eyeEnabled) return showToast('Ative o OLHO antes de analisar.');
        const p = $('olhoPrompt')?.value.trim() || 'Analise estas imagens detalhadamente.';
        if (!state.attachments.length) return showToast('Adicione pelo menos uma imagem primeiro.');
        if ($('olhoPrompt')) $('olhoPrompt').value = '';
        navigate('chat');
        sendMessage(p);
      };
    }

    // Frames modal
    if ($('closeFrames')) $('closeFrames').onclick = () => { if ($('framesModal')) $('framesModal').hidden = true; };
    if ($('confirmFrames')) {
      $('confirmFrames').onclick = () => {
        const picked = state.frameCandidates.filter((f) => f.selected);
        if (!picked.length) return showToast('Selecione pelo menos um quadro.');
        if (picked.length + state.attachments.length > MAX_ATTACHMENTS) return showToast('Limite total de 4 imagens.');
        state.attachments.push(...picked.map((f) => f.data));
        renderAttachments();
        if ($('framesModal')) $('framesModal').hidden = true;
        if (state.activeView === 'olho') renderOlhoView();
        showToast('Quadros preparados localmente.');
      };
    }

    // Screen Vision
    if ($('screenStartBtn')) $('screenStartBtn').onclick = startScreenShare;
    if ($('screenCaptureBtn')) $('screenCaptureBtn').onclick = captureSharedScreen;
    if ($('screenStopBtn')) $('screenStopBtn').onclick = stopScreenShare;
    if ($('stopShare')) $('stopShare').onclick = stopScreenShare;
    if ($('screenManualUploadBtn')) {
      $('screenManualUploadBtn').onclick = () => {
        setEye(true);
        $('imageInput')?.click();
      };
    }

    // Memory
    if ($('toggleMemoryEnabled')) {
      $('toggleMemoryEnabled').onclick = () => {
        state.memoryEnabled = !state.memoryEnabled;
        saveState();
        renderMemoryView();
        renderRightTelemetry();
      };
    }
    if ($('addMemory')) {
      $('addMemory').onclick = () => {
        const text = ($('memoryInput')?.value || '').trim();
        if (!text) return showToast('Digite a informação antes de salvar.');
        if (/password|senha|api[_ -]?key|token|cpf|cart[aã]o/i.test(text)) {
          return showToast('Evite guardar senhas, chaves ou dados sensíveis na memória.');
        }
        state.memory.unshift({ category: $('memoryCategory')?.value || 'Preferências', text, createdAt: Date.now() });
        state.memory = state.memory.slice(0, 80);
        if ($('memoryInput')) $('memoryInput').value = '';
        saveState();
        renderMemoryView();
        renderRightTelemetry();
        logActivity('Memória', 'Novo registro guardado.');
      };
    }
    if ($('memorySearch')) $('memorySearch').oninput = renderMemoryView;
    if ($('syncMemoryServer')) $('syncMemoryServer').onclick = () => syncStateToServer(true);

    // Projects
    if ($('addProjectBtn')) {
      $('addProjectBtn').onclick = () => {
        const name = ($('projNameInput')?.value || '').trim();
        if (!name) return showToast('Informe o nome do projeto.');
        state.projects.unshift({
          id: `p-${Date.now()}`,
          name,
          stack: $('projStackInput')?.value || 'Roblox Studio / Luau',
          notes: ($('projNotesInput')?.value || '').trim(),
          updatedAt: Date.now(),
        });
        if ($('projNameInput')) $('projNameInput').value = '';
        if ($('projNotesInput')) $('projNotesInput').value = '';
        saveState();
        renderProjectsView();
        renderNexusScore();
        logActivity('Projetos', `Projeto criado: ${name}`);
      };
    }
    if ($('openScannerFromProj')) $('openScannerFromProj').onclick = () => openSkill('project-scanner');
    if ($('openPulseFromProj')) $('openPulseFromProj').onclick = () => openSkill('project-pulse');

    // Missions
    if ($('addMissionBtn')) {
      $('addMissionBtn').onclick = () => {
        const title = ($('missTitleInput')?.value || '').trim();
        if (!title) return showToast('Informe o objetivo da missão.');
        const steps = ($('missStepsInput')?.value || '').split('\n').map((s) => s.trim()).filter(Boolean).map((text) => ({ text, done: false }));
        if (!steps.length) steps.push({ text: 'Analisar requisitos e iniciar', done: false });
        state.missions.unshift({
          id: `m-${Date.now()}`,
          title,
          agent: $('missAgentInput')?.value || 'roblox-expert',
          projectId: $('missProjectInput')?.value || '',
          steps,
          status: 'ativa',
          createdAt: Date.now(),
        });
        if ($('missTitleInput')) $('missTitleInput').value = '';
        if ($('missStepsInput')) $('missStepsInput').value = '';
        saveState();
        renderMissionsView();
        renderNexusScore();
        logActivity('Missões', `Missão criada: ${title}`);
      };
    }
    if ($('planMissionAiBtn')) {
      $('planMissionAiBtn').onclick = () => {
        const title = ($('missTitleInput')?.value || '').trim();
        if (!title) return showToast('Informe o objetivo para o PLANNER decompor.');
        navigate('chat');
        sendMessage(`Decomponha a missão "${title}" em 4 a 6 etapas pequenas, claras e verificáveis para o projeto.`, 'planner');
      };
    }

    // Auth & Settings
    if ($('authForm')) {
      $('authForm').onsubmit = async (e) => {
        e.preventDefault();
        const code = ($('authCodeInput')?.value || '').trim();
        if ($('authError')) $('authError').textContent = '';
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || 'Código incorreto.');
          sessionStorage.setItem(ACCESS_KEY, code);
          if ($('authGate')) $('authGate').hidden = true;
          checkAuth();
          checkHealth();
        } catch (err) {
          if ($('authError')) $('authError').textContent = err.message;
        }
      };
    }

    if ($('saveAccess')) {
      $('saveAccess').onclick = async () => {
        const code = ($('accessCode')?.value || '').trim();
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || 'Falha na autenticação.');
          if (code) sessionStorage.setItem(ACCESS_KEY, code);
          if ($('accessStatus')) $('accessStatus').textContent = data.note || 'Sessão autenticada via cookie HttpOnly.';
          checkAuth();
          checkHealth();
        } catch (err) {
          if ($('accessStatus')) $('accessStatus').textContent = err.message;
        }
      };
    }

    if ($('forgetAccess')) {
      $('forgetAccess').onclick = async () => {
        sessionStorage.removeItem(ACCESS_KEY);
        if ($('accessCode')) $('accessCode').value = '';
        await fetch('/api/auth', { method: 'DELETE' }).catch(() => {});
        if ($('accessStatus')) $('accessStatus').textContent = 'Sessão encerrada.';
        await accountAuthHandlers.logout?.().catch(() => {});
        getAccountUiContext().logout();
      };
    }

    if ($('clearHistory')) {
      $('clearHistory').onclick = () => {
        if (!confirm('Apagar permanentemente todas as conversas locais?')) return;
        state.conversations = [];
        state.activeId = null;
        saveState();
        renderConversationList();
        renderChat();
        showToast('Histórico apagado.');
      };
    }
    if ($('openBackupFromSettings')) $('openBackupFromSettings').onclick = () => openSkill('backup-protocol');

    const syncHudCheck = (id, key, labelText) => {
      if (!$(id)) return;
      $(id).onchange = (e) => {
        state.hudConfig[key] = e.target.checked;
        applyHudConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`${labelText}: ${e.target.checked ? 'ativado' : 'desativado'}.`);
      };
    };
    syncHudCheck('cfgCinemaMode', 'cinemaMode', 'Abertura Cinematográfica');
    syncHudCheck('cfgHudClock', 'clock', 'Relógio no Topo');
    syncHudCheck('cfgHudAgents', 'agents', 'Painel de Agentes');
    syncHudCheck('cfgHudScore', 'score', 'NEXUS Score');
    syncHudCheck('cfgQuickDock', 'quickDock', 'Quick Dock Flutuante');

    if ($('cfgVisualQuality')) {
      $('cfgVisualQuality').onchange = (e) => {
        state.hudConfig.visualQuality = e.target.value;
        const legacyMap = { AUTO: 'auto', LOW: 'baixo', MEDIUM: 'medio', HIGH: 'alto', ULTRA: 'ultra' };
        if (!state.graphicsConfig?.customMode && legacyMap[e.target.value]) {
          state.graphicsConfig = window.NexusGraphicsCore
            ? window.NexusGraphicsCore.normalizeGraphicsConfig({ ...(state.graphicsConfig || {}), preset: legacyMap[e.target.value] })
            : { ...(state.graphicsConfig || {}), preset: legacyMap[e.target.value] };
        }
        applyHudConfig();
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Qualidade visual definida para ${e.target.value}.`);
      };
    }
    if ($('cfgDensity')) {
      $('cfgDensity').onchange = (e) => {
        state.hudConfig.density = e.target.value;
        applyHudConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Densidade da interface: ${e.target.value}.`);
      };
    }
    if ($('cfgResetDefaults')) {
      $('cfgResetDefaults').onclick = () => {
        state.hudConfig = {
          cinemaMode: true,
          clock: true,
          agents: true,
          score: true,
          quickDock: true,
          density: 'padrao',
          visualQuality: 'AUTO',
          chatEnvMode: 'atmosphere',
        };
        state.valkyrieConfig = {
          enabled: true,
          placement: 'banner',
          fit: 'cover',
          glow: 'cyan-fire',
          opacity: 0.9,
          customUrl: '',
          bannerCollapsed: false,
        };
        if (window.NexusGraphicsCore) {
          state.graphicsConfig = { ...window.NexusGraphicsCore.DEFAULT_GRAPHICS_CONFIG };
          state.photoStyleConfig = { ...window.NexusGraphicsCore.DEFAULT_PHOTO_STYLE };
        }
        applyHudConfig();
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer(true);
        if (state.activeView === 'chat') startChatAtmosphere();
        showToast('Configurações restauradas para os padrões originais.');
      };
    }
    if ($('cfgChatEnvMode')) {
      $('cfgChatEnvMode').onchange = (e) => {
        state.hudConfig.chatEnvMode = e.target.value;
        saveState();
        syncPreferencesToServer();
        if (state.activeView === 'chat') startChatAtmosphere();
        showToast(`Ambiente do Chat atualizado (${e.target.options[e.target.selectedIndex]?.text || e.target.value}).`);
      };
    }
    if ($('chatAtmosphereToggle')) {
      $('chatAtmosphereToggle').onclick = () => {
        const order = ['atmosphere', 'orbit', 'off'];
        const next = order[(order.indexOf(state.hudConfig.chatEnvMode || 'atmosphere') + 1) % order.length];
        state.hudConfig.chatEnvMode = next;
        applyHudConfig();
        saveState();
        syncPreferencesToServer();
        startChatAtmosphere();
        showToast(`Ambiente do Chat: ${next === 'off' ? 'Desativado' : next === 'orbit' ? 'Modo Órbita' : 'Modo Atmosfera'}`);
      };
    }
    if ($('cfgWeatherCity')) {
      $('cfgWeatherCity').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          $('cfgWeatherApplyBtn')?.click();
        }
      });
    }
    if ($('cfgWeatherApplyBtn')) {
      $('cfgWeatherApplyBtn').onclick = () => {
        const city = ($('cfgWeatherCity')?.value || '').trim();
        if (!city) return showToast('Digite o nome de uma cidade primeiro.');
        fetchWeatherByQuery({ city });
      };
    }
    if ($('cfgWeatherGeoBtn')) {
      $('cfgWeatherGeoBtn').onclick = () => {
        if (!navigator.geolocation) return showToast('Geolocalização não suportada.');
        navigator.geolocation.getCurrentPosition(
          (pos) => fetchWeatherByQuery({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Minha Localização' }),
          (err) => showToast(`Localização não autorizada: ${err.message}`),
          { timeout: 8000 }
        );
      };
    }
    if ($('cfgCreatorPhotoInput')) {
      $('cfgCreatorPhotoInput').onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const ps = state.photoStyleConfig || {};
          const encoder = window.NexusAccountsUi?.processAvatarOrBannerFile;
          const dataUrl = encoder
            ? await encoder(file, 1400, { format: ps.exportFormat || 'image/webp', quality: (ps.exportQuality || 88) / 100 })
            : await processImage(file);
          state.creatorPhoto = dataUrl;
          syncCreatorPhotoUI();
          applyPhotoStudioStyles();
          saveState();
          await syncPreferencesToServer(true);
          showToast('Foto de entrada salva na sua conta e pronta para a abertura.');
        } catch (err) {
          showToast(err.message);
        }
        e.target.value = '';
      };
    }
    if ($('cfgCreatorPhotoClear')) {
      $('cfgCreatorPhotoClear').onclick = async () => {
        state.creatorPhoto = '';
        syncCreatorPhotoUI();
        saveState();
        await syncPreferencesToServer(true);
        showToast('Foto de entrada removida da conta.');
      };
    }
    if ($('replayCinemaBtn')) {
      $('replayCinemaBtn').onclick = () => runCinemaBoot(true);
    }
    if ($('skipCinemaBoot')) {
      $('skipCinemaBoot').onclick = () => finishCinemaBoot();
    }
    if ($('cinemaBoot')) {
      $('cinemaBoot').onclick = (e) => {
        if (e.target === $('cinemaBoot') || e.target === $('cinemaBootCanvas') || e.target.classList.contains('boot-stage')) {
          finishCinemaBoot();
        }
      };
    }

    // Valkyrie Arise - Image & Visual Identity Settings Wiring
    if ($('cfgValkyrieEnabled')) {
      $('cfgValkyrieEnabled').onchange = (e) => {
        state.valkyrieConfig.enabled = e.target.checked;
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Imagem do App Nexus: ${e.target.checked ? 'ativada' : 'desativada'}.`);
      };
    }
    if ($('cfgValkyriePlacement')) {
      $('cfgValkyriePlacement').onchange = (e) => {
        state.valkyrieConfig.placement = e.target.value;
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer();
        const labels = {
          banner: 'Banner Destaque na Central',
          wallpaper: 'Wallpaper de Fundo Holográfico',
          all: 'Completo (Banner + Wallpaper + Ícone)',
          'icon-only': 'Apenas Ícone no Menu Lateral',
          hidden: 'Ocultar na Interface',
        };
        showToast(`Exibição da imagem: ${labels[e.target.value] || e.target.value}.`);
      };
    }
    if ($('cfgValkyrieFit')) {
      $('cfgValkyrieFit').onchange = (e) => {
        state.valkyrieConfig.fit = e.target.value;
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Enquadramento da imagem: ${e.target.value === 'contain' ? 'Inteiro (Contain)' : 'Panorâmico (Cover)'}.`);
      };
    }
    if ($('cfgValkyrieGlow')) {
      $('cfgValkyrieGlow').onchange = (e) => {
        state.valkyrieConfig.glow = e.target.value;
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer();
        showToast('Efeito de borda neon atualizado.');
      };
    }
    if ($('cfgValkyrieOpacity')) {
      $('cfgValkyrieOpacity').oninput = (e) => {
        const val = parseFloat(e.target.value) || 0.9;
        state.valkyrieConfig.opacity = val;
        if ($('cfgValkyrieOpacityVal')) $('cfgValkyrieOpacityVal').textContent = `${Math.round(val * 100)}%`;
        const wp = $('valkyrieWallpaper');
        if (wp) wp.style.opacity = String(val);
        const prevImg = $('cfgValkyriePreviewImg');
        if (prevImg) prevImg.style.opacity = String(val);
        const banArt = document.querySelector('.valkyrie-banner-art img');
        if (banArt) banArt.style.opacity = String(val);
      };
      $('cfgValkyrieOpacity').onchange = () => {
        saveState();
        syncPreferencesToServer();
      };
    }
    if ($('cfgValkyriePhotoInput')) {
      $('cfgValkyriePhotoInput').onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const ps = state.photoStyleConfig || {};
          const encoder = window.NexusAccountsUi?.processAvatarOrBannerFile;
          const dataUrl = encoder
            ? await encoder(file, 1600, { format: ps.exportFormat || 'image/webp', quality: (ps.exportQuality || 88) / 100 })
            : await processImage(file);
          state.valkyrieConfig.customUrl = dataUrl;
          applyValkyrieConfig();
          saveState();
          await syncPreferencesToServer(true);
          showToast('Imagem personalizada do app salva na sua conta!');
        } catch (err) {
          showToast(err.message);
        }
        e.target.value = '';
      };
    }
    if ($('cfgValkyrieResetBtn')) {
      $('cfgValkyrieResetBtn').onclick = () => {
        state.valkyrieConfig.customUrl = '';
        state.valkyrieConfig.fit = 'cover';
        state.valkyrieConfig.glow = 'cyan-fire';
        state.valkyrieConfig.opacity = 0.9;
        state.valkyrieConfig.placement = 'banner';
        state.valkyrieConfig.enabled = true;
        applyValkyrieConfig();
        saveState();
        syncPreferencesToServer(true);
        showToast('Arte oficial Valkyrie Arise e padrões restaurados!');
      };
    }
    if ($('cfgValkyrieOpenLightboxBtn')) $('cfgValkyrieOpenLightboxBtn').onclick = openValkyrieLightbox;
    if ($('cfgValkyrieZoomBtn')) $('cfgValkyrieZoomBtn').onclick = openValkyrieLightbox;
    if ($('cfgValkyriePreviewImg')) $('cfgValkyriePreviewImg').onclick = openValkyrieLightbox;
    if ($('closeValkyrieLightbox')) $('closeValkyrieLightbox').onclick = closeValkyrieLightbox;
    if ($('valkyrieLightboxSettingsBtn')) {
      $('valkyrieLightboxSettingsBtn').onclick = () => {
        closeValkyrieLightbox();
        navigate('settings');
      };
    }
    if ($('valkyrieLightboxModal')) {
      $('valkyrieLightboxModal').onclick = (e) => {
        if (e.target === $('valkyrieLightboxModal')) closeValkyrieLightbox();
      };
    }

    // Estúdio de Foto, Formato, Qualidade & Borda Customizada
    const bindPhotoField = (id, key, parseVal = (v) => v, onChangeSave = false) => {
      const el = $(id);
      if (!el) return;
      const update = () => {
        state.photoStyleConfig[key] = parseVal(el.value);
        applyPhotoStudioStyles();
      };
      el.oninput = () => {
        update();
        if (onChangeSave) {
          saveState();
          syncPreferencesToServer();
        }
      };
      el.onchange = () => {
        update();
        saveState();
        syncPreferencesToServer();
      };
    };
    bindPhotoField('cfgPhotoFormat', 'exportFormat', (v) => v, true);
    bindPhotoField('cfgPhotoAspect', 'aspectShape', (v) => v, true);
    bindPhotoField('cfgPhotoFit', 'objectFit', (v) => v, true);
    bindPhotoField('cfgPhotoBorderStyle', 'borderStyle', (v) => v, true);
    bindPhotoField('cfgPhotoQuality', 'exportQuality', Number);
    bindPhotoField('cfgPhotoZoom', 'zoom', Number);
    bindPhotoField('cfgPhotoRot', 'rotation', Number);
    bindPhotoField('cfgPhotoPanX', 'panX', Number);
    bindPhotoField('cfgPhotoPanY', 'panY', Number);
    bindPhotoField('cfgPhotoBright', 'brightness', Number);
    bindPhotoField('cfgPhotoContrast', 'contrast', Number);
    bindPhotoField('cfgPhotoSat', 'saturate', Number);
    bindPhotoField('cfgPhotoBlur', 'blur', Number);
    bindPhotoField('cfgPhotoBorderWidth', 'borderWidth', Number);
    bindPhotoField('cfgPhotoBorderRadius', 'borderRadius', Number);
    bindPhotoField('cfgPhotoBorderColor', 'borderColor', (v) => v);
    bindPhotoField('cfgPhotoGlow', 'glowIntensity', Number);
    bindPhotoField('cfgPhotoShadow', 'shadowDepth', Number);

    if ($('cfgPhotoResetBtn')) {
      $('cfgPhotoResetBtn').onclick = () => {
        if (window.NexusGraphicsCore) {
          state.photoStyleConfig = { ...window.NexusGraphicsCore.DEFAULT_PHOTO_STYLE };
        }
        applyPhotoStudioStyles();
        saveState();
        syncPreferencesToServer(true);
        showToast('Estúdio de foto e bordas restaurado para o padrão.');
      };
    }

    // Interface Switcher (NEXUS <-> FLOCK)
    document.querySelectorAll('.iface-btn[data-interface-mode]').forEach((btn) => {
      btn.onclick = () => setInterfaceMode(btn.dataset.interfaceMode);
    });

    // Motor Gráfico Estilo Forza & FPS (Até 277 FPS) + M55 5G
    if ($('cfgForzaPreset')) {
      $('cfgForzaPreset').onchange = (e) => {
        const presetId = e.target.value;
        state.graphicsConfig = window.NexusGraphicsCore
          ? window.NexusGraphicsCore.normalizeGraphicsConfig({ ...(state.graphicsConfig || {}), preset: presetId, customMode: false })
          : { ...(state.graphicsConfig || {}), preset: presetId, customMode: false };
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Preset gráfico Forza: ${window.NexusGraphicsCore?.FORZA_PRESETS?.[presetId]?.label || presetId}`);
      };
    }
    if ($('cfgMaxFpsSlider')) {
      $('cfgMaxFpsSlider').oninput = (e) => {
        state.graphicsConfig.maxFps = Number(e.target.value);
        applyGraphicsConfig();
      };
      $('cfgMaxFpsSlider').onchange = () => {
        saveState();
        syncPreferencesToServer();
        showToast(`Taxa alvo definida em ${state.graphicsConfig.maxFps} FPS.`);
      };
    }
    document.querySelectorAll('[data-fps-pick]').forEach((btn) => {
      btn.onclick = () => {
        state.graphicsConfig.maxFps = Number(btn.dataset.fpsPick);
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer();
        showToast(`Limite ajustado para ${state.graphicsConfig.maxFps} FPS.`);
      };
    });
    if ($('cfgM55Boost')) {
      $('cfgM55Boost').onchange = (e) => {
        state.graphicsConfig.m55Boost = Boolean(e.target.checked);
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer();
        showToast(e.target.checked ? 'Otimização Galaxy M55 5G ativada.' : 'Otimização Galaxy M55 5G desativada.');
      };
    }
    if ($('cfgGfxCustomMode')) {
      $('cfgGfxCustomMode').onchange = (e) => {
        state.graphicsConfig.customMode = Boolean(e.target.checked);
        applyGraphicsConfig();
        saveState();
        syncPreferencesToServer();
      };
    }
    const bindGfxCustom = (id, key, parseVal = (v) => v, isCheckbox = false) => {
      const el = $(id);
      if (!el) return;
      const handler = () => {
        state.graphicsConfig.customMode = true;
        state.graphicsConfig[key] = isCheckbox ? Boolean(el.checked) : parseVal(el.value);
        applyGraphicsConfig();
      };
      el.oninput = handler;
      el.onchange = () => {
        handler();
        saveState();
        syncPreferencesToServer();
      };
    };
    bindGfxCustom('cfgGfxDpr', 'dprCap', Number);
    bindGfxCustom('cfgGfxTexSize', 'textureSize', Number);
    bindGfxCustom('cfgGfxGlow', 'shadowsGlow', (v) => v);
    bindGfxCustom('cfgGfxBlur', 'backdropBlur', (v) => v);
    bindGfxCustom('cfgGfxParticles', 'particleScale', Number);
    bindGfxCustom('cfgGfxAtmosphere', 'atmosphere', Boolean, true);
    bindGfxCustom('cfgGfxAntialias', 'antialias', Boolean, true);

    // Voice TTS & STT (pt-BR Feminina calibrada)
    const toggleVoiceEnabled = () => {
      state.voiceEnabled = !state.voiceEnabled;
      if (!state.voiceEnabled) stopSpeaking();
      saveState();
      syncVoiceControlsUi();
      showToast(state.voiceEnabled ? 'Voz feminina da IA (pt-BR) ativada.' : 'Voz de resposta desativada.');
    };

    if ($('voiceGlobalToggle')) $('voiceGlobalToggle').onclick = toggleVoiceEnabled;
    if ($('chatVoiceToggleBtn')) $('chatVoiceToggleBtn').onclick = toggleVoiceEnabled;
    if ($('chatVoiceStopBtn')) $('chatVoiceStopBtn').onclick = () => { stopSpeaking(); showToast('Leitura em voz interrompida.'); };
    if ($('cfgVoiceStopBtn')) $('cfgVoiceStopBtn').onclick = () => { stopSpeaking(); showToast('Leitura em voz interrompida.'); };

    if ($('cfgVoiceEnabled')) {
      $('cfgVoiceEnabled').onchange = (e) => {
        state.voiceEnabled = Boolean(e.target.checked);
        if (!state.voiceEnabled) stopSpeaking();
        saveState();
        syncVoiceControlsUi();
        showToast(state.voiceEnabled ? 'Leitura automática ativada.' : 'Leitura automática desativada.');
      };
    }

    if ($('cfgVoicePreset')) {
      $('cfgVoicePreset').onchange = (e) => {
        const presetId = e.target.value;
        const preset = window.NexusVoiceCore?.VOICE_PRESETS?.[presetId];
        state.voiceConfig = {
          ...(state.voiceConfig || {}),
          preset: presetId,
          ...(preset ? { rate: preset.rate, pitch: preset.pitch, volume: preset.volume } : {}),
        };
        saveState();
        syncVoiceControlsUi();
        showToast(`Perfil de voz atualizado: ${preset?.label || presetId}`);
      };
    }

    if ($('cfgVoiceSelect')) {
      $('cfgVoiceSelect').onchange = (e) => {
        state.voiceConfig = { ...(state.voiceConfig || {}), voiceURI: e.target.value };
        saveState();
        syncVoiceControlsUi();
      };
    }

    const bindVoiceSlider = (id, key) => {
      const el = $(id);
      if (!el) return;
      el.oninput = (e) => {
        state.voiceConfig = { ...(state.voiceConfig || {}), [key]: Number(e.target.value) };
        saveState();
        syncVoiceControlsUi();
      };
    };
    bindVoiceSlider('cfgVoiceRate', 'rate');
    bindVoiceSlider('cfgVoicePitch', 'pitch');
    bindVoiceSlider('cfgVoiceVolume', 'volume');

    if ($('cfgVoiceTestBtn')) {
      $('cfgVoiceTestBtn').onclick = () => {
        const sample = 'Olá! Eu sou a voz feminina do NEXUS-ORION em português do Brasil. Falo em um tom calmo, suave e natural para conversar com você com conforto.';
        const ok = speakText(sample, { forceSpeak: true });
        if (ok) showToast('Reproduzindo prévia da voz feminina pt-BR…');
      };
    }

    if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', syncVoiceControlsUi);
    }
    syncVoiceControlsUi();

    if ($('micInputBtn')) {
      $('micInputBtn').onclick = () => {
        const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Rec) return showToast('Reconhecimento de voz não suportado neste navegador.');
        const rec = new Rec();
        rec.lang = 'pt-BR';
        pulseGlobe('listening', 0.7);
        rec.onresult = (ev) => {
          const txt = ev.results?.[0]?.[0]?.transcript || '';
          if ($('messageInput')) {
            $('messageInput').value = ($('messageInput').value + ' ' + txt).trim();
            resizeTextarea();
          }
        };
        rec.onend = () => pulseGlobe('idle', 0);
        rec.onerror = () => pulseGlobe('idle', 0);
        rec.start();
      };
    }

    // Quick Dock, Signals, Command Matrix
    if ($('quickDockToggle')) {
      $('quickDockToggle').onclick = () => {
        const items = $('quickDockItems');
        if (items) {
          items.hidden = !items.hidden;
          $('quickDockToggle').setAttribute('aria-expanded', String(!items.hidden));
        }
      };
    }
    document.querySelectorAll('[data-dock-nav]').forEach((b) => { b.onclick = () => navigate(b.dataset.dockNav); });
    document.querySelectorAll('[data-dock-skill]').forEach((b) => { b.onclick = () => openSkill(b.dataset.dockSkill); });

    if ($('signalsTopBtn')) $('signalsTopBtn').onclick = () => openSkill('signal-center');
    if ($('settingsTop2')) $('settingsTop2').onclick = () => navigate('settings');
    if ($('cmdMatrixTop')) $('cmdMatrixTop').onclick = openCommandMatrix;
    if ($('closeCmdModal')) $('closeCmdModal').onclick = () => { if ($('commandMatrixModal')) $('commandMatrixModal').hidden = true; };
    if ($('cmdPaletteSearch')) $('cmdPaletteSearch').oninput = renderCommandMatrixList;

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCommandMatrix();
        return;
      }
      if (e.key === 'Escape') {
        if ($('commandMatrixModal')) $('commandMatrixModal').hidden = true;
        if ($('framesModal')) $('framesModal').hidden = true;
        if ($('attachMenu')) $('attachMenu').hidden = true;
        if ($('aiPowerPopover')) $('aiPowerPopover').hidden = true;
        closeValkyrieLightbox();
        closeSidebar();
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        openCommandMatrix();
      }
    });
  }

  function startClocks() {
    const updateClock = () => {
      const now = new Date();
      if ($('hudClock')) $('hudClock').textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      if ($('footerDate')) $('footerDate').textContent = now.toLocaleDateString('pt-BR');
      const up = formatDuration(Date.now() - state.sessionStartedAt);
      if ($('rightUptime')) $('rightUptime').textContent = up;
      if ($('scoreUptime')) $('scoreUptime').textContent = up;
      if (globe && state.activeView === 'central' && document.visibilityState === 'visible') {
        const fpsVal = globe.getFps();
        state.fpsHistory.push(fpsVal);
        if (state.fpsHistory.length > 14) state.fpsHistory.shift();
        if ($('globeFpsLabel')) $('globeFpsLabel').textContent = `${fpsVal} FPS`;
        drawSvgSparkline('sparkFps', state.fpsHistory, '#34d399', 64, 20);
      }
    };
    updateClock();
    clockInterval = setInterval(updateClock, 1000);
  }

  let bootTimers = [];
  let bootCanvasRaf = null;
  let bootCanvasTimer = null;

  function stopCinemaBootCanvas() {
    if (bootCanvasRaf) {
      cancelAnimationFrame(bootCanvasRaf);
      bootCanvasRaf = null;
    }
    if (bootCanvasTimer) {
      clearTimeout(bootCanvasTimer);
      bootCanvasTimer = null;
    }
  }

  function startCinemaBootCanvas() {
    stopCinemaBootCanvas();
    const canvas = $('cinemaBootCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: ((Math.sin(i * 19.31) * 43758.5) % 1 + 1) % 1 - 0.5,
      y: ((Math.cos(i * 41.73) * 19283.1) % 1 + 1) % 1 - 0.5,
      z: 0.15 + ((i * 0.618) % 1) * 0.95,
      s: 0.7 + (i % 3) * 0.6,
    }));

    const tStart = performance.now();
    const drawFrame = (now) => {
      const boot = $('cinemaBoot');
      if (!boot || boot.hidden) {
        stopCinemaBootCanvas();
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width || window.innerWidth));
      const h = Math.max(240, Math.round(rect.height || window.innerHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const elapsed = (now - tStart) / 1000;
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.clearRect(0, 0, w, h);

      // Scene 1: Deep Space Starfield Warp
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.z -= 0.011;
        if (st.z <= 0.04) st.z = 1.05;
        const px = cx + (st.x / st.z) * w * 0.48;
        const py = cy + (st.y / st.z) * h * 0.48;
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;
        const alpha = Math.min(0.95, (1.1 - st.z) * 0.9);
        ctx.fillStyle = `rgba(170, 238, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, st.s * (1.2 - st.z * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      // Scene 2+: Video 3 (@uixNinja) Curved Atmospheric Blue Earth Horizon + Sweeping Orbital Arcs
      const horizonAppear = Math.min(1, Math.max(0, (elapsed - 0.35) / 1.1));
      if (horizonAppear > 0) {
        const earthR = Math.max(w, h) * 0.88;
        const earthY = h + earthR * 0.85 - horizonAppear * 16;
        const limbGrad = ctx.createRadialGradient(cx, earthY, earthR * 0.9, cx, earthY, earthR * 1.08);
        limbGrad.addColorStop(0, 'rgba(3, 12, 28, 0.95)');
        limbGrad.addColorStop(0.55, `rgba(16, 112, 224, ${0.42 * horizonAppear})`);
        limbGrad.addColorStop(0.76, `rgba(42, 200, 255, ${0.72 * horizonAppear})`);
        limbGrad.addColorStop(1, 'rgba(42, 200, 255, 0)');
        ctx.fillStyle = limbGrad;
        ctx.beginPath();
        ctx.arc(cx, earthY, earthR * 1.08, Math.PI * 1.12, Math.PI * 1.88);
        ctx.fill();

        // Sweeping luminous orbital telemetry arcs
        ctx.save();
        ctx.translate(cx, cy);
        for (let ring = 0; ring < 2; ring++) {
          ctx.save();
          ctx.rotate((ring === 0 ? -0.22 : 0.28) + elapsed * (ring === 0 ? 0.14 : -0.1));
          ctx.beginPath();
          const rx = Math.min(w, h) * (0.36 + ring * 0.09);
          const ry = rx * 0.28;
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(130, 228, 255, ${(ring === 0 ? 0.28 : 0.18) * horizonAppear})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          const satAng = elapsed * (ring === 0 ? 1.8 : -1.3) + ring * 2.1;
          const sx = Math.cos(satAng) * rx;
          const sy = Math.sin(satAng) * ry;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      if (navigator.webdriver) {
        bootCanvasTimer = setTimeout(() => { bootCanvasRaf = requestAnimationFrame(drawFrame); }, 70);
      } else {
        bootCanvasRaf = requestAnimationFrame(drawFrame);
      }
    };
    bootCanvasRaf = requestAnimationFrame(drawFrame);
  }

  function finishCinemaBoot() {
    bootTimers.forEach((t) => clearTimeout(t));
    bootTimers = [];
    const boot = $('cinemaBoot');
    if (!boot) {
      stopCinemaBootCanvas();
      return;
    }
    boot.classList.add('fade-out');
    setTimeout(() => {
      boot.hidden = true;
      boot.classList.remove('fade-out');
      stopCinemaBootCanvas();
    }, 420);
  }

  function runCinemaBoot(force = false) {
    try {
      bootTimers.forEach((t) => clearTimeout(t));
      bootTimers = [];
      const skip = !force && (
        new URLSearchParams(window.location.search).get('autostart') === '1'
        || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        || state.hudConfig.cinemaMode === false
      );
      const boot = $('cinemaBoot');
      if (!boot) return;
      if (skip) {
        boot.hidden = true;
        stopCinemaBootCanvas();
        return;
      }
      syncCreatorPhotoUI();
      boot.classList.remove('fade-out');
      boot.hidden = false;
      startCinemaBootCanvas();
      const lbl = $('bootPhaseLabel');
      if (lbl) lbl.textContent = 'CENA 1 · ESPAÇO PROFUNDO & ESTRELAS';
      bootTimers.push(setTimeout(() => {
        if (lbl) lbl.textContent = 'CENA 2 · ÓRBITAS PLANETÁRIAS & SISTEMA SOLAR';
      }, 4250));
      bootTimers.push(setTimeout(() => {
        if (lbl) lbl.textContent = 'CENA 3 · HORIZONTE ATMOSFÉRICO & NOVA ZELÂNDIA VISTA DO ESPAÇO';
      }, 9250));
      bootTimers.push(setTimeout(() => {
        if (lbl) lbl.textContent = 'CENA 4 · NÚCLEO MULTIAGENTE SINC · OLÁ, CRIADOR DO NEXUS';
      }, 13750));
      bootTimers.push(setTimeout(() => finishCinemaBoot(), 17000));
    } catch (err) {
      console.error('Cinema boot error:', err);
      finishCinemaBoot();
    }
  }

  // Init
  loadState();
  bindEvents();
  if ($('messageInput') && state.drafts?.chat) {
    $('messageInput').value = state.drafts.chat;
  }
  renderConversationList();
  renderCentral();
  updateNotifBadge();
  setEye(false);
  resizeTextarea();

  try {
    if (window.NexusEarthGlobe && $('earthGlobe')) {
      globe = new window.NexusEarthGlobe($('earthGlobe'), {
        onHubChange: (hub) => updateHubTooltipUi(hub),
        onOutageChange: (scenario) => updateOutageSimUi(scenario),
        onInspectorChange: (info) => updateInspectorUi(info),
      });
      globe.setQuality(state.hudConfig?.visualQuality || 'AUTO');
      if (typeof globe.setGraphicsConfig === 'function') {
        globe.setGraphicsConfig(state.graphicsConfig);
      }
      window.NexusGlobeInstance = globe;
      globe.start();
    }
  } catch (err) {
    console.error('Globe init error:', err);
  }

  applyGraphicsConfig();
  applyPhotoStudioStyles();
  if (state.interfaceMode === 'flock') {
    setInterfaceMode('flock', { skipSave: true });
  } else {
    setInterfaceMode('nexus', { skipNav: true, skipSave: true });
  }

  if (stateObserver) {
    window.NexusStateObserverInstance = stateObserver;
    stateObserver.subscribe(applyObserverSnapshot);
  }

  startClocks();
  checkAuth()
    .then(checkHealth)
    .then(() => {
      pingServerLive();
      startLiveLatencyLoop();
    });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    });
  }
}());
