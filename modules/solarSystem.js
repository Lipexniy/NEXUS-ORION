(function (root) {
  let rafId = null;
  let running = false;
  let liveRealtime = true;
  let simMs = Date.now();
  let lastFrameTs = 0;
  let warpDaysPerSec = 0; // 0 = real-time real life
  let scaleMode = 'cinematic'; // 'cinematic' | 'orbital'
  let selectedId = 'earth';
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let resizeObserver = null;
  let followTarget = false;
  let planetMeshes = {};
  let orbitLines = {};
  let labelEls = {};
  let moonMesh = null;
  let THREE_LIB = null;

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[c]);
  }

  function getPlanets() {
    return (root.NexusTelemetry && root.NexusTelemetry.SOLAR_PLANETS) || [];
  }

  // Maps real AU position onto visible 3D scene radius (log/compressed so inner & outer planets are all clearly visible!)
  function mapAuToScene(posAu, mode) {
    if (!posAu) return { x: 0, y: 0, z: 0 };
    const r = Math.hypot(posAu.xAu, posAu.yAu, posAu.zAu);
    if (r < 1e-6) return { x: 0, y: 0, z: 0 };
    // Smooth logarithmic-power scale keeping real angular & elliptical shape intact while remaining clearly visible
    const mappedR = mode === 'orbital'
      ? 14 + Math.pow(r, 0.56) * 20
      : 16 + Math.log1p(r * 2.15) * 32;
    const s = mappedR / r;
    return {
      x: posAu.xAu * s,
      y: posAu.yAu * s * 1.4,
      z: posAu.zAu * s,
    };
  }

  function createPlanetTexture(THREE, id) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (id === 'sun') {
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#ffae2b');
      g.addColorStop(0.5, '#ff7714');
      g.addColorStop(1, '#ffd966');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,180,0.22)' : 'rgba(180,45,0,0.22)';
        ctx.beginPath();
        ctx.arc(Math.random() * 512, Math.random() * 256, 4 + Math.random() * 18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'earth') {
      const sea = ctx.createLinearGradient(0, 0, 0, 256);
      sea.addColorStop(0, '#0f3c78');
      sea.addColorStop(0.5, '#0b529c');
      sea.addColorStop(1, '#0d3970');
      ctx.fillStyle = sea;
      ctx.fillRect(0, 0, 512, 256);
      // Continents
      const patches = [
        [120, 75, 42, 30], [140, 155, 28, 44], [260, 68, 52, 26],
        [275, 130, 38, 46], [350, 74, 72, 34], [410, 168, 32, 22],
      ];
      for (const [x, y, rx, ry] of patches) {
        ctx.fillStyle = '#2e8b57';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6da34d';
        ctx.beginPath();
        ctx.ellipse(x + 6, y - 4, rx * 0.55, ry * 0.55, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Polar caps & cloud wisps
      ctx.fillStyle = 'rgba(235, 248, 255, 0.85)';
      ctx.fillRect(0, 0, 512, 16);
      ctx.fillRect(0, 240, 512, 16);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * 512, 24 + Math.random() * 208, 14 + Math.random() * 38, 4 + Math.random() * 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'mars') {
      ctx.fillStyle = '#b84a2a';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92,28,14,0.34)' : 'rgba(229,128,84,0.26)';
        ctx.beginPath();
        ctx.ellipse(Math.random() * 512, Math.random() * 256, 8 + Math.random() * 28, 5 + Math.random() * 14, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(244, 248, 255, 0.8)';
      ctx.fillRect(0, 0, 512, 12);
      ctx.fillRect(0, 244, 512, 12);
    } else if (id === 'jupiter') {
      const bands = ['#d8b994', '#b97c4c', '#e6d3b3', '#9d5b36', '#d8b489', '#c28454', '#e8d7be', '#a66842'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, (i / bands.length) * 256, 512, 256 / bands.length + 2);
      });
      // Great Red Spot
      ctx.fillStyle = '#c84b31';
      ctx.beginPath();
      ctx.ellipse(320, 152, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'saturn') {
      const bands = ['#e7d6a7', '#cdb47b', '#efe1b9', '#bfa268', '#e2ce98', '#cbb178'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, (i / bands.length) * 256, 512, 256 / bands.length + 2);
      });
    } else if (id === 'venus') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#d8aa68');
      g.addColorStop(0.5, '#f0cd8c');
      g.addColorStop(1, '#c9934c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = 'rgba(255,244,210,0.22)';
        ctx.fillRect(0, Math.random() * 256, 512, 5 + Math.random() * 12);
      }
    } else if (id === 'mercury') {
      ctx.fillStyle = '#8b939e';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(48,54,62,0.42)' : 'rgba(190,198,210,0.25)';
        ctx.beginPath();
        ctx.arc(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'uranus') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#6bd3df');
      g.addColorStop(0.5, '#92ebf2');
      g.addColorStop(1, '#58bac9');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2247a8');
      g.addColorStop(0.5, '#3b74eb');
      g.addColorStop(1, '#1d3b8f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(130, 200, 255, 0.22)';
        ctx.fillRect(0, Math.random() * 256, 512, 4 + Math.random() * 9);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSaturnRingTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, 'rgba(210, 185, 130, 0)');
    g.addColorStop(0.18, 'rgba(225, 204, 155, 0.65)');
    g.addColorStop(0.42, 'rgba(244, 228, 185, 0.92)');
    g.addColorStop(0.54, 'rgba(30, 24, 18, 0.12)'); // Cassini division
    g.addColorStop(0.62, 'rgba(232, 210, 162, 0.85)');
    g.addColorStop(0.88, 'rgba(195, 175, 130, 0.45)');
    g.addColorStop(1, 'rgba(195, 175, 130, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createRadialGlowTexture(THREE, innerCol, midCol) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    g.addColorStop(0, innerCol);
    g.addColorStop(0.32, midCol);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function stopSolarSystem() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (controls) {
      controls.dispose();
      controls = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    scene = null;
    camera = null;
    planetMeshes = {};
    orbitLines = {};
    labelEls = {};
    moonMesh = null;
  }

  async function mountSolarSystem(container, api) {
    if (!container) return;
    stopSolarSystem();

    const state = api.getState();
    const quality = state.hudConfig?.visualQuality || 'AUTO';
    const planets = getPlanets();
    const todayIso = new Date().toISOString().slice(0, 10);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">ASTRONOMIA 3D WEBGL · J2000 EM TEMPO REAL &amp; NASA/JPL HORIZONS</p>
          <h1>Sistema Solar 3D Interativo</h1>
          <p class="module-sub">Posições planetárias heliocêntricas calculadas em tempo real pela época J2000, iluminação solar realista, órbitas elípticas e consulta NASA/JPL Horizons.</p>
        </div>
        <div class="module-actions">
          <button class="primary-btn" id="solarRealtimeBtn" type="button">⏱ Tempo Real: ATIVO</button>
          <button class="secondary-btn" id="solarScaleBtn" type="button">Escala: Cinemática</button>
          <button class="secondary-btn" id="solarFocusBtn" type="button">Focar Planeta</button>
          <button class="secondary-btn" id="solarResetCamBtn" type="button">Visão Geral</button>
          <button class="secondary-btn" data-nav="central" type="button">Voltar</button>
        </div>
      </div>

      <div class="solar-layout">
        <section class="holo-panel solar-stage-panel">
          <div class="solar-controls-bar">
            <label class="inline-select">Modo Temporal
              <select id="solarSpeedSelect">
                <option value="0" selected>Tempo Real (1x Vida Real)</option>
                <option value="1">Simulação: 1 dia/s</option>
                <option value="10">Simulação: 10 dias/s</option>
                <option value="60">Simulação: 60 dias/s</option>
                <option value="180">Simulação: 180 dias/s</option>
              </select>
            </label>
            <label class="inline-select">Época
              <input id="solarDateInput" type="date" value="${todayIso}">
            </label>
            <div class="solar-planet-pills" id="solarPlanetPills">
              ${planets.map((p) => `<button class="seg-tab ${p.id === selectedId ? 'active' : ''}" data-planet-pick="${p.id}" type="button">${esc(p.name)}</button>`).join('')}
            </div>
          </div>

          <div class="solar-canvas-wrap solar-3d-stage" id="solarStageWrap">
            <canvas id="solarCanvas" data-testid="solar-system-canvas" class="solar-canvas" aria-label="Sistema Solar 3D WebGL Interativo"></canvas>
            <div class="solar-labels-layer" id="solarLabelsLayer"></div>
            <div class="solar-overlay-hint tabular-nums" id="solarHudHint">Tempo Real J2000 · Arraste para girar · Scroll para zoom · Clique em qualquer planeta</div>
          </div>
        </section>

        <aside class="holo-panel solar-inspector">
          <div id="solarInspectorBody"></div>
        </aside>
      </div>
    `;

    container.querySelector('[data-nav="central"]').onclick = () => api.navigate('central');
    const stageWrap = container.querySelector('#solarStageWrap');
    const canvas = container.querySelector('#solarCanvas');
    const labelsLayer = container.querySelector('#solarLabelsLayer');
    const realtimeBtn = container.querySelector('#solarRealtimeBtn');
    const scaleBtn = container.querySelector('#solarScaleBtn');
    const focusBtn = container.querySelector('#solarFocusBtn');
    const speedSel = container.querySelector('#solarSpeedSelect');
    const dateInput = container.querySelector('#solarDateInput');
    const hudHint = container.querySelector('#solarHudHint');

    liveRealtime = true;
    warpDaysPerSec = 0;
    simMs = Date.now();
    followTarget = false;

    const updatePills = () => {
      container.querySelectorAll('[data-planet-pick]').forEach((b) => {
        b.classList.toggle('active', b.dataset.planetPick === selectedId);
      });
    };

    const renderInspector = () => {
      const p = planets.find((x) => x.id === selectedId) || planets[3] || planets[0];
      if (!p) return;
      const posNow = root.NexusTelemetry?.computePlanetaryPosition?.(p.id, liveRealtime ? Date.now() : simMs);
      const body = container.querySelector('#solarInspectorBody');
      body.innerHTML = `
        <div class="panel-head-row">
          <div>
            <p class="eyebrow">TELEMETRIA PLANETÁRIA J2000</p>
            <h2 style="margin:0;color:${esc(p.color)}">${esc(p.name)}</h2>
          </div>
          <span class="badge-chip">${esc(p.type)}</span>
        </div>
        <p class="panel-note">${esc(p.summary)}</p>
        <div class="check-list compact tabular-nums">
          <div class="check-row"><span>Distância Real Agora</span><strong id="insDistNow">${posNow ? `${posNow.distanceAu} UA` : `${p.distanceAu} UA`}</strong></div>
          <div class="check-row"><span>Longitude Heliocêntrica</span><strong id="insLonNow">${posNow ? `${posNow.longitudeDeg}°` : '0°'}</strong></div>
          <div class="check-row"><span>Período Orbital</span><strong>${p.orbitalDays ? `${p.orbitalDays} dias` : 'Estrela Central'}</strong></div>
          <div class="check-row"><span>Raio Médio</span><strong>${p.radiusKm.toLocaleString('pt-BR')} km</strong></div>
          <div class="check-row"><span>Excentricidade</span><strong>${p.eccentricity}</strong></div>
          <div class="check-row"><span>Luas Conhecidas</span><strong>${p.moons}</strong></div>
        </div>
        <p class="panel-note" style="margin-top:10px;font-size:11px">
          Posições calculadas continuamente pelas equações keplerianas J2000 da NASA/JPL Standish.
        </p>
        <div class="panel-actions" style="margin-top:10px">
          <button class="primary-btn" id="solarFetchHorizonsBtn" type="button">Consultar NASA/JPL Horizons</button>
          <button class="secondary-btn" id="solarAskAiBtn" type="button">Perguntar ao NEXUS</button>
        </div>
        <div id="solarHorizonsBox" class="mini-pre" style="margin-top:12px;font-size:11px;max-height:190px;overflow:auto">Clique em "Consultar NASA/JPL Horizons" para conferir o vetor real oficial da NASA para ${esc(p.name)}.</div>
      `;

      body.querySelector('#solarAskAiBtn').onclick = () => {
        api.sendPromptToChat(`Explique os dados físicos e a posição orbital de ${p.name} (${p.type}, distância atual ${posNow?.distanceAu || p.distanceAu} UA do Sol, longitude ${posNow?.longitudeDeg || 0}°).`, 'researcher');
      };

      body.querySelector('#solarFetchHorizonsBtn').onclick = async () => {
        const out = body.querySelector('#solarHorizonsBox');
        out.textContent = 'Consultando API NASA/JPL Horizons via servidor…';
        try {
          const headers = api.getAuthHeaders ? api.getAuthHeaders() : {};
          const r = await fetch(`/api/astronomy?target=${encodeURIComponent(p.id)}`, { headers });
          const data = await r.json();
          if (!r.ok || !data.ok) throw new Error(data.error || `HTTP ${r.status}`);
          const eph = data.ephemeris || {};
          if (data.live && eph.hasEphemeris) {
            out.textContent = `Fonte: ${eph.source}\nAlvo: ${eph.targetBody}\nConsultado em: ${new Date(eph.checkedAt).toLocaleString('pt-BR')}\n\n${eph.ephemerisExcerpt}`;
          } else {
            out.textContent = `Fonte: ${eph.source}\nNota: ${eph.error || 'Efemérides ao vivo indisponíveis nesta rede; exibindo parâmetros J2000 locais.'}`;
          }
        } catch (err) {
          out.textContent = `Não foi possível consultar NASA/JPL Horizons: ${err.message}`;
        }
      };
    };

    renderInspector();

    try {
      const [THREE, controlsMod] = await Promise.all([
        import('/vendor/three/three.module.js'),
        import('/vendor/three-jsm/controls/OrbitControls.js'),
      ]);
      const { OrbitControls } = controlsMod;

      const width = Math.max(320, stageWrap.clientWidth || 760);
      const height = Math.max(460, stageWrap.clientHeight || 560);

      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'LOW' ? 1 : 2));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#020712');

      camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 2200);
      camera.position.set(0, 95, 168);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 12;
      controls.maxDistance = 560;
      controls.target.set(0, 0, 0);

      // Lighting: realistic central Solar PointLight + subtle galactic ambient
      scene.add(new THREE.AmbientLight('#4d6b94', 0.36));
      const sunLight = new THREE.PointLight('#fff4de', 3.4, 0, 0.25);
      sunLight.position.set(0, 0, 0);
      scene.add(sunLight);

      // Deep Starfield + Milky Way Band
      const starCount = quality === 'LOW' ? 500 : (quality === 'ULTRA' ? 2000 : 1100);
      const starPos = new Float32Array(starCount * 3);
      const starCol = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const rad = 420 + Math.random() * 680;
        const theta = Math.random() * Math.PI * 2;
        const phi = i < starCount * 0.45
          ? (Math.PI / 2) + (Math.random() - 0.5) * 0.38 // Galactic plane
          : Math.acos(2 * Math.random() - 1);
        starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = rad * Math.cos(phi);
        starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
        const tint = Math.random();
        starCol[i * 3] = tint > 0.7 ? 0.75 : 0.95;
        starCol[i * 3 + 1] = 0.88 + Math.random() * 0.12;
        starCol[i * 3 + 2] = 1.0;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
      scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.4, vertexColors: true, transparent: true, opacity: 0.9 })));

      // Asteroid Belt (between Mars and Jupiter)
      const beltCount = quality === 'LOW' ? 220 : 480;
      const beltPos = new Float32Array(beltCount * 3);
      for (let i = 0; i < beltCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rAu = 2.15 + Math.random() * 1.15;
        const mapped = mapAuToScene({ xAu: Math.cos(ang) * rAu, yAu: (Math.random() - 0.5) * 0.12, zAu: Math.sin(ang) * rAu }, scaleMode);
        beltPos[i * 3] = mapped.x;
        beltPos[i * 3 + 1] = mapped.y;
        beltPos[i * 3 + 2] = mapped.z;
      }
      const beltGeo = new THREE.BufferGeometry();
      beltGeo.setAttribute('position', new THREE.BufferAttribute(beltPos, 3));
      scene.add(new THREE.Points(beltGeo, new THREE.PointsMaterial({ size: 0.7, color: '#9ab4cf', transparent: true, opacity: 0.55 })));

      // Build Sun + Planets + Orbits + Labels
      const radScaleMap = {
        sun: 9.4,
        mercury: 1.5,
        venus: 2.3,
        earth: 2.6,
        mars: 1.9,
        jupiter: 5.2,
        saturn: 4.5,
        uranus: 3.3,
        neptune: 3.2,
      };

      const buildOrbitGeometry = (planetId, mode) => {
        const pts = [];
        const pDef = planets.find((x) => x.id === planetId);
        const periodDays = pDef?.orbitalDays || 365.25;
        const steps = 96;
        for (let s = 0; s <= steps; s++) {
          const t = Date.now() + (s / steps) * periodDays * 86400000;
          const posAu = root.NexusTelemetry.computePlanetaryPosition(planetId, t);
          const v = mapAuToScene(posAu, mode);
          pts.push(new THREE.Vector3(v.x, v.y, v.z));
        }
        return new THREE.BufferGeometry().setFromPoints(pts);
      };

      labelsLayer.replaceChildren();
      planets.forEach((p) => {
        const rScene = radScaleMap[p.id] || 2.5;
        const tex = createPlanetTexture(THREE, p.id);
        let mesh;

        if (p.id === 'sun') {
          const mat = new THREE.MeshBasicMaterial({ map: tex });
          mesh = new THREE.Mesh(new THREE.SphereGeometry(rScene, 32, 22), mat);
          const spriteMat = new THREE.SpriteMaterial({
            map: createRadialGlowTexture(THREE, 'rgba(255,220,130,0.95)', 'rgba(255,120,24,0.38)'),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const corona = new THREE.Sprite(spriteMat);
          corona.scale.set(rScene * 4.4, rScene * 4.4, 1);
          mesh.add(corona);
        } else {
          const mat = new THREE.MeshStandardMaterial({
            map: tex,
            roughness: p.id === 'earth' ? 0.55 : 0.78,
            metalness: 0.06,
          });
          mesh = new THREE.Mesh(new THREE.SphereGeometry(rScene, 28, 18), mat);

          if (p.id === 'earth') {
            // Subtle atmospheric rim & orbiting Moon
            const atmo = new THREE.Mesh(
              new THREE.SphereGeometry(rScene * 1.12, 32, 20),
              new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.18, side: THREE.BackSide })
            );
            mesh.add(atmo);
            moonMesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.68, 18, 12),
              new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.9 })
            );
            mesh.add(moonMesh);
          }

          if (p.id === 'saturn') {
            const ringGeo = new THREE.RingGeometry(rScene * 1.35, rScene * 2.45, 72);
            // Adjust UV radially so gradient maps ring bands cleanly
            const posAttr = ringGeo.attributes.position;
            const uvAttr = ringGeo.attributes.uv;
            for (let i = 0; i < posAttr.count; i++) {
              const vx = posAttr.getX(i);
              const vy = posAttr.getY(i);
              const dist = Math.hypot(vx, vy);
              const u = (dist - rScene * 1.35) / (rScene * 1.1);
              uvAttr.setXY(i, u, 0.5);
            }
            const ringMat = new THREE.MeshStandardMaterial({
              map: createSaturnRingTexture(THREE),
              side: THREE.DoubleSide,
              transparent: true,
              roughness: 0.75,
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = Math.PI / 2 - 0.42;
            mesh.add(ring);
          }

          if (p.id === 'uranus') {
            mesh.rotation.z = 97.8 * (Math.PI / 180);
            const uRing = new THREE.Mesh(
              new THREE.RingGeometry(rScene * 1.4, rScene * 1.75, 48),
              new THREE.MeshBasicMaterial({ color: '#8ee8f2', side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
            );
            uRing.rotation.x = Math.PI / 2;
            mesh.add(uRing);
          }

          const orbitGeo = buildOrbitGeometry(p.id, scaleMode);
          const orbitMat = new THREE.LineBasicMaterial({
            color: p.id === selectedId ? '#38bdf8' : '#2a6f97',
            transparent: true,
            opacity: p.id === selectedId ? 0.78 : 0.34,
          });
          const orbitLine = new THREE.Line(orbitGeo, orbitMat);
          scene.add(orbitLine);
          orbitLines[p.id] = orbitLine;
        }

        mesh.userData = { planetId: p.id };
        scene.add(mesh);
        planetMeshes[p.id] = mesh;

        const lbl = document.createElement('button');
        lbl.type = 'button';
        lbl.className = `solar-3d-label${p.id === selectedId ? ' active' : ''}`;
        lbl.textContent = p.name;
        lbl.onclick = () => {
          selectedId = p.id;
          followTarget = true;
          updatePills();
          renderInspector();
          Object.entries(orbitLines).forEach(([id, line]) => {
            line.material.color.set(id === selectedId ? '#38bdf8' : '#2a6f97');
            line.material.opacity = id === selectedId ? 0.85 : 0.32;
          });
        };
        labelsLayer.appendChild(lbl);
        labelEls[p.id] = lbl;
      });

      const raycaster = new THREE.Raycaster();
      const ptr = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      canvas.onpointerdown = (e) => { downPos = { x: e.clientX, y: e.clientY }; };
      canvas.onpointerup = (e) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const rect = canvas.getBoundingClientRect();
        ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ptr, camera);
        const hits = raycaster.intersectObjects(Object.values(planetMeshes), false);
        if (hits.length > 0 && hits[0].object?.userData?.planetId) {
          selectedId = hits[0].object.userData.planetId;
          followTarget = true;
          updatePills();
          renderInspector();
        }
      };

      const rebuildAllOrbits = () => {
        Object.entries(orbitLines).forEach(([id, line]) => {
          line.geometry.dispose();
          line.geometry = buildOrbitGeometry(id, scaleMode);
        });
      };

      realtimeBtn.onclick = () => {
        liveRealtime = !liveRealtime;
        if (liveRealtime) {
          warpDaysPerSec = 0;
          speedSel.value = '0';
          simMs = Date.now();
          dateInput.value = new Date(simMs).toISOString().slice(0, 10);
          realtimeBtn.textContent = '⏱ Tempo Real: ATIVO';
        } else {
          warpDaysPerSec = Number(speedSel.value || 1) || 10;
          if (speedSel.value === '0') speedSel.value = '10';
          realtimeBtn.textContent = '⏩ Simulação Ativa';
        }
      };

      speedSel.onchange = () => {
        const val = Number(speedSel.value || 0);
        if (val === 0) {
          liveRealtime = true;
          warpDaysPerSec = 0;
          simMs = Date.now();
          realtimeBtn.textContent = '⏱ Tempo Real: ATIVO';
        } else {
          liveRealtime = false;
          warpDaysPerSec = val;
          realtimeBtn.textContent = '⏩ Simulação Ativa';
        }
      };

      dateInput.onchange = () => {
        const ts = Date.parse(`${dateInput.value}T12:00:00Z`);
        if (Number.isFinite(ts)) {
          liveRealtime = false;
          simMs = ts;
          if (warpDaysPerSec === 0) {
            warpDaysPerSec = 1;
            speedSel.value = '1';
          }
          realtimeBtn.textContent = '⏩ Época Manual';
          renderInspector();
        }
      };

      scaleBtn.onclick = () => {
        scaleMode = scaleMode === 'cinematic' ? 'orbital' : 'cinematic';
        scaleBtn.textContent = scaleMode === 'cinematic' ? 'Escala: Cinemática' : 'Escala: Orbital Relativa';
        rebuildAllOrbits();
      };

      focusBtn.onclick = () => {
        followTarget = true;
        const m = planetMeshes[selectedId];
        if (m) {
          controls.target.copy(m.position);
          camera.position.set(m.position.x + 18, m.position.y + 11, m.position.z + 24);
        }
      };

      container.querySelector('#solarResetCamBtn').onclick = () => {
        followTarget = false;
        controls.target.set(0, 0, 0);
        camera.position.set(0, 95, 168);
      };

      container.querySelectorAll('[data-planet-pick]').forEach((b) => {
        b.onclick = () => {
          selectedId = b.dataset.planetPick;
          followTarget = true;
          updatePills();
          renderInspector();
          Object.entries(orbitLines).forEach(([id, line]) => {
            line.material.color.set(id === selectedId ? '#38bdf8' : '#2a6f97');
            line.material.opacity = id === selectedId ? 0.85 : 0.32;
          });
        };
      });

      const handleResize = () => {
        if (!renderer || !camera) return;
        const w = Math.max(320, stageWrap.clientWidth || 760);
        const h = Math.max(460, stageWrap.clientHeight || 560);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(stageWrap);
      }

      running = true;
      lastFrameTs = performance.now();
      let lastHudUpdate = 0;

      const tick = (now) => {
        if (!running || !renderer) return;
        const dt = Math.min(0.1, (now - lastFrameTs) / 1000);
        lastFrameTs = now;

        if (liveRealtime) {
          simMs = Date.now();
        } else {
          simMs += dt * warpDaysPerSec * 86400000;
        }

        if (followTarget && planetMeshes[selectedId]) {
          controls.target.lerp(planetMeshes[selectedId].position, 0.08);
        }
        controls.update();
        camera.updateMatrixWorld();

        const positions = root.NexusTelemetry.computeAllPlanetaryPositions(simMs);
        const w = stageWrap.clientWidth || 760;
        const h = stageWrap.clientHeight || 560;
        const projVec = new THREE.Vector3();

        for (const p of planets) {
          const mesh = planetMeshes[p.id];
          if (!mesh) continue;
          const posAu = positions[p.id];
          const mapped = mapAuToScene(posAu, scaleMode);
          mesh.position.set(mapped.x, mapped.y, mapped.z);
          mesh.rotation.y += dt * (p.id === 'sun' ? 0.14 : 0.35);

          if (p.id === 'earth' && moonMesh) {
            const moonAng = (simMs / (27.32 * 86400000)) * Math.PI * 2;
            moonMesh.position.set(Math.cos(moonAng) * 5.2, 0.35, Math.sin(moonAng) * 5.2);
          }

          const lbl = labelEls[p.id];
          if (lbl) {
            projVec.copy(mesh.position);
            projVec.y += (radScaleMap[p.id] || 2.5) + 1.4;
            projVec.project(camera);
            const visible = projVec.z < 1 && projVec.x > -1.05 && projVec.x < 1.05 && projVec.y > -1.05 && projVec.y < 1.05;
            lbl.style.display = visible ? 'block' : 'none';
            if (visible) {
              const sx = (projVec.x * 0.5 + 0.5) * w;
              const sy = (-projVec.y * 0.5 + 0.5) * h;
              lbl.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
              lbl.classList.toggle('active', p.id === selectedId);
            }
          }
        }

        const rStart = performance.now();
        renderer.render(scene, camera);
        const rCost = performance.now() - rStart;

        if (now - lastHudUpdate > 350) {
          lastHudUpdate = now;
          const dStr = new Date(simMs).toLocaleString('pt-BR');
          hudHint.textContent = `${liveRealtime ? 'TEMPO REAL J2000' : 'SIMULAÇÃO'} · ${dStr} · Arraste para girar · Scroll para zoom`;
          const selPos = positions[selectedId];
          const distEl = container.querySelector('#insDistNow');
          const lonEl = container.querySelector('#insLonNow');
          if (selPos && distEl && lonEl) {
            distEl.textContent = `${selPos.distanceAu} UA`;
            lonEl.textContent = `${selPos.longitudeDeg}°`;
          }
        }

        if (rCost > 40 || quality === 'LOW') {
          setTimeout(() => {
            if (running) rafId = requestAnimationFrame(tick);
          }, 40);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };

      rafId = requestAnimationFrame(tick);
    } catch (err) {
      labelsLayer.innerHTML = `<div class="warn-box" style="margin:14px">WebGL Three.js indisponível neste navegador (${esc(err.message)}).</div>`;
    }
  }

  root.NexusSolarSystem = {
    mount: mountSolarSystem,
    stop: stopSolarSystem,
  };
}(typeof self !== 'undefined' ? self : this));
