const { isAuthorized } = require('./auth');
const Telemetry = require('../lib/nexusTelemetry');

const CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map();

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function getCached(key) {
  const entry = responseCache.get(key);
  if (entry && Date.now() - entry.at < CACHE_TTL_MS) {
    return entry.data;
  }
  return null;
}

function setCached(key, data) {
  responseCache.set(key, { at: Date.now(), data });
  if (responseCache.size > 64) {
    const oldest = responseCache.keys().next().value;
    if (oldest) responseCache.delete(oldest);
  }
}

async function handlePing(req, res) {
  return sendJson(res, 200, {
    ok: true,
    serverTime: Date.now(),
    iso: new Date().toISOString(),
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
  });
}

async function handleAstronomy(req, res, url) {
  const planetId = String(url.searchParams.get('target') || 'earth').toLowerCase();
  const planet = Telemetry.SOLAR_PLANETS.find((p) => p.id === planetId || p.horizonsId === planetId);
  if (!planet) {
    return sendJson(res, 400, { ok: false, error: 'Corpo celeste desconhecido.' });
  }

  const cacheKey = `horizons:${planet.id}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return sendJson(res, 200, { ...cached, cached: true });
  }

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const startStr = now.toISOString().slice(0, 10);
  const stopStr = tomorrow.toISOString().slice(0, 10);

  const horizonsUrl = `https://ssd-api.jpl.nasa.gov/api/horizons.api?format=json&COMMAND='${encodeURIComponent(planet.horizonsId)}'&OBJ_DATA='YES'&MAKE_EPHEM='YES'&EPHEM_TYPE='VECTORS'&CENTER='500@10'&START_TIME='${startStr}'&STOP_TIME='${stopStr}'&STEP_SIZE='1d'`;

  try {
    const upstream = await fetch(horizonsUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!upstream.ok) {
      throw new Error(`NASA/JPL Horizons retornou HTTP ${upstream.status}`);
    }
    const json = await upstream.json();
    const parsed = Telemetry.normalizeHorizonsSummary(planet.id, json?.result || '');
    const payload = {
      ok: true,
      live: true,
      planet,
      ephemeris: parsed,
      referenceUrl: 'https://ssd-api.jpl.nasa.gov/doc/horizons.html',
    };
    setCached(cacheKey, payload);
    return sendJson(res, 200, payload);
  } catch (err) {
    return sendJson(res, 200, {
      ok: true,
      live: false,
      planet,
      ephemeris: {
        planetId: planet.id,
        targetBody: planet.name,
        hasEphemeris: false,
        ephemerisExcerpt: null,
        source: 'Catálogo físico IAU/NASA local (JPL Horizons inacessível no momento)',
        checkedAt: new Date().toISOString(),
        error: err.message,
      },
      referenceUrl: 'https://ssd-api.jpl.nasa.gov/doc/horizons.html',
    });
  }
}

async function handleWeather(req, res, url) {
  const city = (url.searchParams.get('city') || '').trim();
  let lat = Number(url.searchParams.get('lat'));
  let lon = Number(url.searchParams.get('lon'));
  let locationLabel = (url.searchParams.get('label') || '').trim();

  if (city && (!Number.isFinite(lat) || !Number.isFinite(lon))) {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`;
      const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(6000) });
      if (!geoRes.ok) throw new Error(`Geocoding HTTP ${geoRes.status}`);
      const geoJson = await geoRes.json();
      const first = geoJson?.results?.[0];
      if (!first) {
        return sendJson(res, 404, { ok: false, error: `Cidade "${city}" não encontrada no Open-Meteo.` });
      }
      lat = Number(first.latitude);
      lon = Number(first.longitude);
      locationLabel = [first.name, first.admin1, first.country_code].filter(Boolean).join(', ');
    } catch (err) {
      return sendJson(res, 502, { ok: false, error: `Falha ao localizar cidade: ${err.message}` });
    }
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return sendJson(res, 400, { ok: false, error: 'Informe uma cidade ou coordenadas válidas (lat/lon).' });
  }

  const cacheKey = `weather:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return sendJson(res, 200, { ...cached, cached: true });
  }

  try {
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m&timezone=auto`;
    const upstream = await fetch(forecastUrl, { signal: AbortSignal.timeout(6000) });
    if (!upstream.ok) throw new Error(`Open-Meteo HTTP ${upstream.status}`);
    const json = await upstream.json();
    const normalized = Telemetry.normalizeOpenMeteoWeather(json, locationLabel || `${lat.toFixed(2)}, ${lon.toFixed(2)}`);
    if (!normalized.ok) {
      return sendJson(res, 200, { ...normalized, live: false });
    }
    const payload = {
      ...normalized,
      live: true,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      timezone: json.timezone || null,
    };
    setCached(cacheKey, payload);
    return sendJson(res, 200, payload);
  } catch (err) {
    return sendJson(res, 200, {
      ok: false,
      live: false,
      error: `Open-Meteo indisponível no momento: ${err.message}`,
    });
  }
}

module.exports = async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname;

  if (route === '/api/ping') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Método não permitido.' });
    }
    return handlePing(req, res);
  }

  if (!isAuthorized(req)) {
    return sendJson(res, 401, { error: 'Autenticação necessária.' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  if (route === '/api/astronomy') {
    return handleAstronomy(req, res, url);
  }
  if (route === '/api/weather') {
    return handleWeather(req, res, url);
  }

  return sendJson(res, 404, { error: 'Rota científica não encontrada.' });
};
