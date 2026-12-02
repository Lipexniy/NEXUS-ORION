const test = require('node:test');
const assert = require('node:assert/strict');
const Settings = require('./settingsCore');

test('settings: normaliza entrada inválida para padrões seguros', () => {
  const out = Settings.normalizeSettings({ voice: 'nope', chat: 42, ui: null });
  assert.equal(out.version, Settings.SETTINGS_VERSION);
  assert.equal(out.chat.agentId, 'nexus-prime');
  assert.equal(out.voice.enabled, true);
  assert.equal(out.ui.theme, 'dark');
  assert.equal(out.ui.accent, '#5eead4');
});

test('settings: rejeita acento e tema fora da lista', () => {
  const out = Settings.normalizeSettings({
    ui: { theme: 'hacker', accent: 'red' },
    flock: { theme: 'skynet' },
  });
  assert.equal(out.ui.theme, 'dark');
  assert.equal(out.ui.accent, '#5eead4');
  assert.equal(out.flock.theme, 'nexus');
});

test('settings: preserva voz por agente com limites de prosódia', () => {
  const out = Settings.normalizeSettings({
    voice: {
      perAgent: {
        'nexus-prime': { preset: 'orion_grave', rate: 9, pitch: 0.5, volume: 2, gender: 'male' },
        veyra: { preset: 'reze_suave', rate: 0.9, pitch: 1.1, gender: 'female' },
        intruso: { preset: 'x' },
      },
    },
  });
  assert.equal(out.voice.perAgent['nexus-prime'].preset, 'orion_grave');
  assert.equal(out.voice.perAgent['nexus-prime'].rate, 1.25);
  assert.equal(out.voice.perAgent['nexus-prime'].pitch, 0.72);
  assert.equal(out.voice.perAgent['nexus-prime'].volume, 1);
  assert.equal(out.voice.perAgent.veyra.preset, 'reze_suave');
  assert.equal(out.voice.perAgent.intruso, undefined);
});

test('settings: merge incrementa revisão e mantém campos não enviados', () => {
  const base = Settings.normalizeSettings({ ui: { theme: 'aurora' }, voice: { enabled: false } });
  const merged = Settings.mergeSettings(base, { flock: { theme: 'midnight' } });
  assert.equal(merged.revision, base.revision + 1);
  assert.ok(merged.updatedAt > 0);
  assert.equal(merged.ui.theme, 'aurora');
  assert.equal(merged.voice.enabled, false);
  assert.equal(merged.flock.theme, 'midnight');
});

test('settings: snapshot de dispositivo guarda perfil e configurações', () => {
  const snap = Settings.buildDeviceSnapshot({
    user: {
      username: 'criador',
      displayName: 'Fellipe',
      bio: 'Arquiteto NEXUS',
      avatar: { url: 'data:image/png;base64,AAA', posX: 12, posY: 8, scale: 1.2 },
      banner: { url: '' },
      status: { state: 'online', text: 'codando' },
    },
    settings: { ui: { theme: 'aurora' } },
    savedAt: 123,
  });
  assert.equal(snap.savedAt, 123);
  assert.equal(snap.profile.displayName, 'Fellipe');
  assert.equal(snap.profile.avatar.url, 'data:image/png;base64,AAA');
  assert.equal(snap.settings.ui.theme, 'aurora');
  assert.equal(Settings.hasProfileMedia(snap.profile), true);
  assert.equal(Settings.hasProfileMedia({ avatar: { url: '' }, banner: { url: '' } }), false);
});

test('settings: limite de tamanho evita payload abusivo', () => {
  const huge = Settings.normalizeSettings({});
  huge.flock.decorations = Array.from({ length: 40 }, () => 'x'.repeat(40));
  assert.equal(Settings.isWithinSizeLimit(huge), true);
  const blob = { ...huge, extra: 'y'.repeat(Settings.MAX_SETTINGS_BYTES + 10) };
  assert.equal(Settings.isWithinSizeLimit(blob), false);
});
