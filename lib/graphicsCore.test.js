const test = require('node:test');
const assert = require('node:assert/strict');
const Graphics = require('./graphicsCore');

test('clampFps clamps strictly between 24 and 277 max FPS', () => {
  assert.equal(Graphics.MAX_FPS, 277);
  assert.equal(Graphics.clampFps(277), 277);
  assert.equal(Graphics.clampFps(500), 277);
  assert.equal(Graphics.clampFps(10), 24);
  assert.equal(Graphics.clampFps('invalid'), 120);
  assert.ok(Graphics.FPS_OPTIONS.includes(277));
});

test('Forza presets normalize and expose granular capabilities', () => {
  const ultra = Graphics.normalizeGraphicsConfig({ preset: 'ultra', maxFps: 277 });
  assert.equal(ultra.preset, 'ultra');
  assert.equal(ultra.maxFps, 277);
  assert.equal(ultra.textureSize, 4096);
  assert.equal(ultra.backdropBlur, 'high');

  const low = Graphics.normalizeGraphicsConfig({ preset: 'muito-baixo', maxFps: 60 });
  assert.equal(low.textureSize, 512);
  assert.equal(low.shadowsGlow, 'off');
  assert.equal(low.backdropBlur, 'off');
});

test('Galaxy M55 5G mobile boost optimizes DPR & blur without removing graphics', () => {
  const res = Graphics.resolveEffectiveGraphics(
    { preset: 'auto', maxFps: 120, m55Boost: true },
    { isMobile: true, viewportWidth: 412, devicePixelRatio: 3 },
  );
  assert.equal(res.atmosphere, true);
  assert.ok(res.effectiveDpr <= 1.55);
  assert.equal(res.effectiveBlur, 'low');
  assert.ok(Math.abs(res.frameIntervalMs - 1000 / 120) < 0.01);
});

test('normalizePhotoStyle and buildPhotoContainerStyle handle format, quality, and border styling', () => {
  const style = Graphics.normalizePhotoStyle({
    exportFormat: 'image/png',
    exportQuality: 96,
    aspectShape: 'circle',
    borderWidth: 5,
    borderStyle: 'holographic',
    borderColor: '#A855F7',
    zoom: 140,
    rotation: 15,
    brightness: 115,
  });
  assert.equal(style.exportFormat, 'image/png');
  assert.equal(style.exportQuality, 96);
  assert.equal(style.borderColor, '#a855f7');

  const built = Graphics.buildPhotoContainerStyle(style);
  assert.equal(built.borderRadius, '50%');
  assert.equal(built.borderClass, 'photo-border-holographic');
  assert.equal(built.isAnimatedBorder, true);
  assert.match(built.imageTransform, /scale\(1\.40\) rotate\(15deg\)/);
  assert.match(built.filter, /brightness\(1\.15\)/);
});
