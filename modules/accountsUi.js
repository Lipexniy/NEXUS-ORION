(function (root) {
  const STATUS_LABELS = {
    online: { label: 'Online', color: '#34d399' },
    idle: { label: 'Ausente', color: '#fbbf24' },
    dnd: { label: 'Não perturbe', color: '#fb7185' },
    invisible: { label: 'Invisível', color: '#64748b' },
    hidden: { label: 'Oculto', color: '#64748b' },
  };

  const REGIONS = [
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

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  function renderEmblemPreviewSvg(emblem, size = 24) {
    if (!emblem) return '';
    const p = esc(emblem.primaryColor || '#2ac8ff');
    const s = esc(emblem.secondaryColor || '#7c3aed');
    const animClass = emblem.animation && emblem.animation !== 'none' ? `emblem-anim-${esc(emblem.animation)}` : '';
    const glowPx = Math.round(Number(emblem.glow ?? 80) * 0.14);

    let outerPath = '<polygon points="16,2 28,9 28,23 16,30 4,23 4,9" />';
    if (emblem.shape === 'shield') {
      outerPath = '<path d="M16 2 L27 6.5 V15.5 C27 22.5 22 27.5 16 30 C10 27.5 5 22.5 5 15.5 V6.5 Z" />';
    } else if (emblem.shape === 'crown') {
      outerPath = '<path d="M4 24 L6 9 L12 15 L16 5 L20 15 L26 9 L28 24 Z" />';
    } else if (emblem.shape === 'star') {
      outerPath = '<polygon points="16,2 20,11 30,12 22.5,18.5 24.5,28.5 16,23.5 7.5,28.5 9.5,18.5 2,12 12,11" />';
    } else if (emblem.shape === 'orbit') {
      outerPath = '<circle cx="16" cy="16" r="12" /><ellipse cx="16" cy="16" rx="14.5" ry="5.5" transform="rotate(-24 16 16)" fill="none" />';
    }

    let innerGlyph = '<path d="M11 21 V11 L21 21 V11" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" />';
    if (emblem.symbol === 'crown') {
      innerGlyph = '<path d="M10 20 L11.5 12 L14.5 15.5 L16 10.5 L17.5 15.5 L20.5 12 L22 20 Z" fill="#ffffff" />';
    } else if (emblem.symbol === 'spark') {
      innerGlyph = '<path d="M16 8 L18.2 13.8 L24 16 L18.2 18.2 L16 24 L13.8 18.2 L8 16 L13.8 13.8 Z" fill="#ffffff" />';
    } else if (emblem.symbol === 'bolt') {
      innerGlyph = '<path d="M17.5 8 L11 17 H16 L14.5 24 L21 15 H16 Z" fill="#ffffff" />';
    } else if (emblem.symbol === 'infinity') {
      innerGlyph = '<path d="M12.5 19 C10.3 19 9 17.5 9 16 C9 14.5 10.3 13 12.5 13 C15.2 13 16.8 19 19.5 19 C21.7 19 23 17.5 23 16 C23 14.5 21.7 13 19.5 13 C16.8 13 15.2 19 12.5 19 Z" stroke="#ffffff" stroke-width="2" fill="none" />';
    }

    const gradId = `cg_${Math.random().toString(36).slice(2, 8)}`;
    return `
      <span class="creator-emblem-badge ${animClass}" title="Emblema Exclusivo do Criador NEXUS" style="width:${size}px;height:${size}px;filter:drop-shadow(0 0 ${glowPx}px ${p})">
        <svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">
          <defs>
            <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="${p}" />
              <stop offset="100%" stop-color="${s}" />
            </linearGradient>
          </defs>
          <g fill="url(#${gradId})" stroke="${p}" stroke-width="1.4">${outerPath}</g>
          ${innerGlyph}
        </svg>
      </span>
    `;
  }

  function renderVerifiedSealSvg(size = 18) {
    return `
      <span class="verified-seal-badge" title="Conta Oficial Verificada NEXUS" style="width:${size}px;height:${size}px">
        <svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
          <path d="M12 1.8 L14.9 3.7 L18.4 3.5 L19.8 6.7 L22.5 9 L21.4 12.4 L22.5 15.8 L19.8 18.1 L18.4 21.3 L14.9 21.1 L12 23 L9.1 21.1 L5.6 21.3 L4.2 18.1 L1.5 15.8 L2.6 12.4 L1.5 9 L4.2 6.7 L5.6 3.5 L9.1 3.7 Z" fill="#0ea5e9" stroke="#9beeff" stroke-width="1.2"/>
          <path d="M8.4 12.4 L10.9 14.9 L15.8 9.6" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
    `;
  }

  function renderUserBadgesHtml(user, compact = false) {
    if (!user) return '';
    const parts = [];
    if (user.isCreator && user.creatorEmblem) {
      parts.push(renderEmblemPreviewSvg(user.creatorEmblem, compact ? 18 : 22));
      if (!compact) parts.push('<span class="role-tag role-creator">CRIADOR</span>');
    }
    if (user.verified) {
      parts.push(renderVerifiedSealSvg(compact ? 16 : 19));
      if (!compact && !user.isCreator) parts.push('<span class="role-tag role-verified">VERIFICADO</span>');
    }
    return `<span class="user-badges-inline">${parts.join('')}</span>`;
  }

  function renderAvatarHtml(user, size = 40, showStatusDot = true) {
    const initials = esc((user?.displayName || user?.username || 'NX').slice(0, 2).toUpperCase());
    const statusKey = user?.status?.state || 'online';
    const statusColor = (STATUS_LABELS[statusKey] || STATUS_LABELS.online).color;
    const dot = showStatusDot && statusKey !== 'hidden'
      ? `<i class="avatar-status-dot" style="background:${statusColor}" title="${esc((STATUS_LABELS[statusKey] || STATUS_LABELS.online).label)}"></i>`
      : '';
    const av = user?.avatar;
    const avUrl = typeof av === 'object' && av !== null ? av.url : (typeof av === 'string' ? av : '');
    const posX = typeof av === 'object' && av !== null ? (av.posX ?? 50) : 50;
    const posY = typeof av === 'object' && av !== null ? (av.posY ?? 50) : 50;
    const scale = typeof av === 'object' && av !== null ? (av.scale ?? 100) : 100;
    const isVideo = /^data:video\//.test(avUrl);
    const decoId = user?.flockCosmetics?.equipped?.avatarDecoration || '';
    const decoClass = decoId ? ` has-flock-deco flock-deco-${esc(decoId)}` : '';

    const mediaEl = isVideo
      ? `<video src="${esc(avUrl)}" autoplay muted loop playsinline style="object-position:${posX}% ${posY}%;transform:scale(${scale / 100})"></video>`
      : (avUrl ? `<img src="${esc(avUrl)}" alt="${esc(user.displayName || 'Avatar')}" style="object-position:${posX}% ${posY}%;transform:scale(${scale / 100})">` : `<span>${initials}</span>`);

    return `
      <span class="nx-avatar${decoClass}" style="width:${size}px;height:${size}px">
        ${decoId ? '<i class="flock-avatar-ring" aria-hidden="true"></i>' : ''}
        <span class="nx-avatar-inner">
          ${mediaEl}
        </span>
        ${dot}
      </span>
    `;
  }

  async function processAvatarOrBannerFile(file, maxSide = 900, options = {}) {
    const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Use imagens (PNG, JPG, WebP, GIF) ou vídeos (MP4, WebM de até 7s).');
    }
    if (file.size > 12 * 1024 * 1024) {
      throw new Error('Arquivo acima do limite de 12 MB.');
    }

    if (file.type.startsWith('video/')) {
      const videoDataUrl = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error('Falha ao ler arquivo de vídeo.'));
        r.readAsDataURL(file);
      });
      await new Promise((resolve, reject) => {
        const vid = document.createElement('video');
        vid.preload = 'metadata';
        vid.onloadedmetadata = () => {
          if (vid.duration > 7.5) {
            reject(new Error('O vídeo deve ter no máximo 7 segundos.'));
          } else {
            resolve();
          }
        };
        vid.onerror = () => reject(new Error('Arquivo de vídeo inválido.'));
        vid.src = videoDataUrl;
      });
      return videoDataUrl;
    }

    if (file.type === 'image/gif') {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(new Error('Falha ao ler arquivo GIF.'));
        r.readAsDataURL(file);
      });
    }

    const raw = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
      r.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      im.src = raw;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);

    const fmt = ['image/webp', 'image/jpeg', 'image/png'].includes(options.format)
      ? options.format
      : 'image/webp';
    const qualityNum = Math.max(0.4, Math.min(1.0, Number(options.quality ?? 0.88)));
    let encoded = fmt === 'image/png' ? c.toDataURL('image/png') : c.toDataURL(fmt, qualityNum);
    if (encoded.length > 2_600_000) {
      encoded = c.toDataURL('image/webp', Math.min(0.84, qualityNum));
    }
    return encoded;
  }

  function openMediaCropModal({ url, isVideo, isGif, mode, currentCrop, onConfirm, onCancel }) {
    if (!url) return;
    let curX = Math.max(0, Math.min(100, Math.round(Number(currentCrop?.posX ?? 50))));
    let curY = Math.max(0, Math.min(100, Math.round(Number(currentCrop?.posY ?? 50))));
    let curScale = Math.max(50, Math.min(350, Math.round(Number(currentCrop?.scale ?? 100))));

    let curRotation = 0;
    let curFormat = 'image/webp';
    let curQuality = 90;

    const modalEl = document.createElement('div');
    modalEl.className = 'crop-modal-overlay';
    modalEl.id = 'cropModalOverlay';
    modalEl.innerHTML = `
      <div class="crop-modal-card" role="dialog" aria-modal="true">
        <div class="crop-modal-header">
          <div class="crop-modal-title-row">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="crop-badge">${mode === 'avatar' ? '✂ RECORTE CIRCULAR' : '✂ RECORTE PANORÂMICO'}</span>
              <span class="crop-fps-tag" style="background:rgba(52,211,153,0.15);color:#34d399;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700">⚡ Até 277 FPS Fluido</span>
            </div>
            <h3 style="margin:4px 0 2px">${mode === 'avatar' ? 'Ajustar Foto de Perfil' : 'Ajustar Capa do Perfil'}</h3>
            <p class="crop-sub">${mode === 'avatar' ? 'Ajuste zoom, rotação, formato e qualidade antes de salvar na sua conta.' : 'Enquadramento panorâmico com escolha de formato (WebP/JPEG/PNG) e qualidade.'}</p>
          </div>
          <button class="crop-close-btn" id="cropCloseBtn" type="button" aria-label="Fechar">✕</button>
        </div>

        <div class="crop-stage-container ${mode === 'avatar' ? 'crop-mode-avatar' : 'crop-mode-banner'}">
          <div class="crop-viewport" id="cropViewport" title="Arraste para mover o enquadramento">
            ${isVideo
              ? `<video id="cropMediaEl" src="${esc(url)}" autoplay muted loop playsinline></video>`
              : `<img id="cropMediaEl" src="${esc(url)}" alt="Prévia de recorte">`}
          </div>
          <div class="crop-drag-hint"><span>⇄ Arraste com o dedo ou mouse para posicionar</span></div>
        </div>

        <div class="crop-controls-panel">
          <div class="crop-control-row">
            <span class="crop-ctrl-label">🔍 Zoom: <strong id="cropZoomVal">${curScale}%</strong></span>
            <div class="crop-slider-wrap">
              <button class="crop-step-btn" id="cropZoomMinus" type="button" title="Diminuir zoom">-</button>
              <input id="cropZoomSlider" type="range" min="50" max="350" value="${curScale}">
              <button class="crop-step-btn" id="cropZoomPlus" type="button" title="Aumentar zoom">+</button>
            </div>
          </div>

          <div class="crop-xy-grid">
            <label>Posição Horizontal (X: <b id="cropXVal">${curX}%</b>)
              <input id="cropXSlider" type="range" min="0" max="100" value="${curX}">
            </label>
            <label>Posição Vertical (Y: <b id="cropYVal">${curY}%</b>)
              <input id="cropYSlider" type="range" min="0" max="100" value="${curY}">
            </label>
          </div>

          ${!isVideo && !isGif ? `
          <div class="crop-xy-grid">
            <label>Rotação (<b id="cropRotVal">0°</b>)
              <input id="cropRotSlider" type="range" min="-180" max="180" value="0">
            </label>
            <label>Formato de Saída
              <select id="cropFormatSelect">
                <option value="image/webp" selected>WebP (Ultra Leve + Alta Nitidez)</option>
                <option value="image/jpeg">JPEG (Compatível Clássico)</option>
                <option value="image/png">PNG (Sem Perdas)</option>
              </select>
            </label>
          </div>
          <label>Qualidade da Imagem (<b id="cropQualVal">90%</b>)
            <input id="cropQualSlider" type="range" min="40" max="100" value="90">
          </label>
          ` : ''}

          <div class="crop-quick-actions" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button class="secondary-btn btn-xs" id="cropCenterBtn" type="button">◎ Centralizar</button>
            <button class="primary-btn btn-xs" id="cropUpscale7kBtn" type="button" style="background:linear-gradient(135deg,#0ea5e9,#7c3aed);color:#fff">✨ Ativar HD AI Upscale</button>
            <span class="crop-fmt-tag">${isVideo ? '🎬 Vídeo (máx 7s)' : (isGif ? '✨ GIF Animado' : '🖼️ Alta Definição')}</span>
          </div>
        </div>

        <div class="crop-modal-footer">
          <button class="secondary-btn" id="cropCancelBtn" type="button">Cancelar</button>
          <button class="primary-btn" id="cropConfirmBtn" type="button">✔ Confirmar e Salvar</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    const mediaEl = modalEl.querySelector('#cropMediaEl');
    const zoomSlider = modalEl.querySelector('#cropZoomSlider');
    const zoomVal = modalEl.querySelector('#cropZoomVal');
    const xSlider = modalEl.querySelector('#cropXSlider');
    const ySlider = modalEl.querySelector('#cropYSlider');
    const xVal = modalEl.querySelector('#cropXVal');
    const yVal = modalEl.querySelector('#cropYVal');
    const rotSlider = modalEl.querySelector('#cropRotSlider');
    const rotVal = modalEl.querySelector('#cropRotVal');
    const fmtSelect = modalEl.querySelector('#cropFormatSelect');
    const qualSlider = modalEl.querySelector('#cropQualSlider');
    const qualVal = modalEl.querySelector('#cropQualVal');
    const viewport = modalEl.querySelector('#cropViewport');

    const updatePreview = () => {
      if (mediaEl) {
        mediaEl.style.objectPosition = `${curX}% ${curY}%`;
        mediaEl.style.transform = `scale(${curScale / 100}) rotate(${curRotation}deg)`;
      }
      zoomSlider.value = curScale;
      zoomVal.textContent = `${curScale}%`;
      xSlider.value = curX;
      xVal.textContent = `${curX}%`;
      ySlider.value = curY;
      yVal.textContent = `${curY}%`;
      if (rotVal) rotVal.textContent = `${curRotation}°`;
      if (qualVal) qualVal.textContent = `${curQuality}%`;
    };
    updatePreview();

    zoomSlider.oninput = () => {
      curScale = Number(zoomSlider.value);
      updatePreview();
    };
    modalEl.querySelector('#cropZoomMinus').onclick = () => {
      curScale = Math.max(50, curScale - 15);
      updatePreview();
    };
    modalEl.querySelector('#cropZoomPlus').onclick = () => {
      curScale = Math.min(350, curScale + 15);
      updatePreview();
    };
    xSlider.oninput = () => {
      curX = Number(xSlider.value);
      updatePreview();
    };
    ySlider.oninput = () => {
      curY = Number(ySlider.value);
      updatePreview();
    };
    if (rotSlider) {
      rotSlider.oninput = () => {
        curRotation = Number(rotSlider.value);
        updatePreview();
      };
    }
    if (fmtSelect) {
      fmtSelect.onchange = () => {
        curFormat = fmtSelect.value;
      };
    }
    if (qualSlider) {
      qualSlider.oninput = () => {
        curQuality = Number(qualSlider.value);
        updatePreview();
      };
    }
    modalEl.querySelector('#cropCenterBtn').onclick = () => {
      curX = 50;
      curY = 50;
      curScale = 100;
      curRotation = 0;
      if (rotSlider) rotSlider.value = 0;
      updatePreview();
    };

    const reencodeCurrentImage = async (targetMax = 1600) => {
      if (isVideo || isGif) return url;
      const im = new Image();
      await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; });
      const scale = Math.min(1, targetMax / Math.max(im.width, im.height));
      const w = Math.max(1, Math.round(im.width * scale));
      const h = Math.max(1, Math.round(im.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (curRotation !== 0) {
        ctx.translate(w / 2, h / 2);
        ctx.rotate((curRotation * Math.PI) / 180);
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
      } else {
        ctx.drawImage(im, 0, 0, w, h);
      }
      const q = curQuality / 100;
      let out = curFormat === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL(curFormat, q);
      if (out.length > 2_500_000) {
        out = canvas.toDataURL('image/webp', Math.min(0.86, q));
      }
      return out;
    };

    const upscale7kBtn = modalEl.querySelector('#cropUpscale7kBtn');
    if (upscale7kBtn) {
      upscale7kBtn.onclick = async () => {
        upscale7kBtn.disabled = true;
        upscale7kBtn.textContent = '✨ Processando Nitidez HD…';
        try {
          if (!isVideo && !isGif) {
            const im = new Image();
            await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; });
            const canvas = document.createElement('canvas');
            const targetW = Math.min(2560, Math.max(im.width * 2, 1600));
            const targetH = Math.min(1600, Math.max(im.height * 2, Math.round((im.height / Math.max(1, im.width)) * targetW)));
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(im, 0, 0, targetW, targetH);
            url = canvas.toDataURL('image/webp', 0.92);
            if (mediaEl) mediaEl.src = url;
          }
          upscale7kBtn.textContent = '✔ Nitidez HD AI Aplicada';
        } catch {
          upscale7kBtn.disabled = false;
          upscale7kBtn.textContent = '✨ Erro ao processar';
        }
      };
    }

    let isDragging = false;
    let startClientX = 0, startClientY = 0;
    let initX = curX, initY = curY;

    const onDragStart = (e) => {
      isDragging = true;
      const pt = e.touches ? e.touches[0] : e;
      startClientX = pt.clientX;
      startClientY = pt.clientY;
      initX = curX;
      initY = curY;
      if (e.cancelable && e.type !== 'touchstart') e.preventDefault();
    };

    const onDragMove = (e) => {
      if (!isDragging) return;
      const pt = e.touches ? e.touches[0] : e;
      const dx = pt.clientX - startClientX;
      const dy = pt.clientY - startClientY;
      curX = Math.max(0, Math.min(100, Math.round(initX - (dx * 0.35))));
      curY = Math.max(0, Math.min(100, Math.round(initY - (dy * 0.35))));
      updatePreview();
    };

    const onDragEnd = () => { isDragging = false; };

    viewport.addEventListener('mousedown', onDragStart);
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);

    viewport.addEventListener('touchstart', onDragStart, { passive: true });
    window.addEventListener('touchmove', onDragMove, { passive: true });
    window.addEventListener('touchend', onDragEnd);

    const cleanup = () => {
      window.removeEventListener('mousemove', onDragMove);
      window.removeEventListener('mouseup', onDragEnd);
      window.removeEventListener('touchmove', onDragMove);
      window.removeEventListener('touchend', onDragEnd);
      modalEl.remove();
    };

    modalEl.querySelector('#cropCloseBtn').onclick = () => { cleanup(); if (onCancel) onCancel(); };
    modalEl.querySelector('#cropCancelBtn').onclick = () => { cleanup(); if (onCancel) onCancel(); };

    modalEl.querySelector('#cropConfirmBtn').onclick = async () => {
      const btn = modalEl.querySelector('#cropConfirmBtn');
      if (btn) btn.disabled = true;
      let finalUrl = url;
      try {
        if (!isVideo && !isGif && (curRotation !== 0 || curFormat !== 'image/webp' || curQuality !== 90)) {
          finalUrl = await reencodeCurrentImage(mode === 'avatar' ? 960 : 1600);
          curRotation = 0;
        }
      } catch {}
      cleanup();
      if (onConfirm) onConfirm({ url: finalUrl, posX: curX, posY: curY, scale: curScale });
    };
  }

  const CREATOR_HANDLE_HASHES = new Set([
    '01d509ba1bfd62106f6929da797704bdbe069c8ff7dcfd50b2218479238cd76f',
    '490a91c240f0ae31a05ce41d34713371d9213e7b3484637c4d6d28e451b59e2e',
    '73940b37ca9cea09373eba936a8b1fc4a9fba5c72bdf6078b69b77db0afa2b36',
  ]);

  async function isCreatorHandleClient(identifier) {
    const clean = String(identifier || '').trim().toLowerCase().replace(/^@/, '');
    if (!clean || !globalThis.crypto?.subtle?.digest || typeof TextEncoder === 'undefined') return false;
    try {
      const buf = await globalThis.crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(`nexus-handle:${clean}`),
      );
      const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      return CREATOR_HANDLE_HASHES.has(hex);
    } catch {
      return false;
    }
  }

  function buildCreator2faMarkup() {
    return `
      <details class="creator-passcode-details" id="creatorPass2faBox" open>
        <summary>Verificação de 2 Celulares (2FA · Criador)</summary>
        <label for="loginPhone1">PIN Celular 1
          <input id="loginPhone1" type="password" inputmode="numeric" maxlength="6" placeholder="PIN do dispositivo 1" autocomplete="off">
        </label>
        <label for="loginPhone2">PIN Celular 2
          <input id="loginPhone2" type="password" inputmode="numeric" maxlength="6" placeholder="PIN do dispositivo 2" autocomplete="off">
        </label>
      </details>
    `;
  }

  function renderAuthGate(container, authData, handlers) {
    if (!container) return;
    const needsAccessCode = Boolean(authData.required && !authData.authenticated);
    const providers = authData.oauthProviders || {};
    const redirectUris = authData.redirectUris || {};
    let mode = container.dataset.authMode === 'register' ? 'register' : 'login';
    let showCreator2fa = false;
    let pendingLoginDraft = { identifier: '', password: '' };
    let pendingLoginError = '';

    const draw = () => {
      if (needsAccessCode) {
        container.innerHTML = `
          <section class="auth-card auth-card-wide" role="dialog" aria-modal="true" aria-labelledby="authTitle">
            <div class="brand-mark-lg">N</div>
            <p class="eyebrow">ACESSO PRIVADO PROTEGIDO</p>
            <h1 id="authTitle">NEXUS GLOBAL</h1>
            <p class="modal-copy">Este servidor exige o código de acesso privado antes da autenticação de conta.</p>
            <form id="authAccessForm">
              <label for="authCodeInput">Código de Acesso (NEXUS_ACCESS_CODE)</label>
              <input id="authCodeInput" type="password" autocomplete="current-password" placeholder="Digite o código de acesso" required>
              <p id="authError" class="tone-err" role="alert"></p>
              <button class="primary-btn full-btn" type="submit">Desbloquear Servidor</button>
            </form>
          </section>
        `;
        container.querySelector('#authAccessForm').onsubmit = async (e) => {
          e.preventDefault();
          const code = container.querySelector('#authCodeInput').value.trim();
          const errEl = container.querySelector('#authError');
          errEl.textContent = '';
          try {
            await handlers.submitAccessCode(code);
          } catch (err) {
            errEl.textContent = err.message;
          }
        };
        return;
      }

      const oauthList = [
        { id: 'google', label: 'Google', icon: 'G' },
        { id: 'github', label: 'GitHub', icon: '⌘' },
        { id: 'discord', label: 'Discord', icon: '◈' },
      ];

      container.innerHTML = `
        <section class="auth-card auth-card-wide" role="dialog" aria-modal="true" aria-labelledby="authTitle">
          <div class="auth-head-row">
            <div class="brand-mark-lg">N</div>
            <div>
              <p class="eyebrow">NEXUS IDENTITY GATEWAY</p>
              <h1 id="authTitle">Entrar no NEXUS</h1>
            </div>
          </div>
          <p class="modal-copy">Autentique-se antes de iniciar a sequência orbital e acessar sua carteira VEYRA, Perfil e Central Global.</p>

          <div class="oauth-btn-grid">
            ${oauthList.map((p) => {
              const cfg = Boolean(providers[p.id]);
              return `
                <button class="oauth-btn ${cfg ? 'configured' : 'unconfigured'}" data-oauth-provider="${p.id}" type="button">
                  <span class="oauth-ico">${p.icon}</span>
                  <span>${esc(p.label)}</span>
                  <small>${cfg ? 'OAuth Real' : 'Config. pendente'}</small>
                </button>
              `;
            }).join('')}
          </div>
          <p class="auth-oauth-hint" id="authOauthHint" hidden></p>

          <div class="auth-tabs" role="tablist">
            <button class="seg-tab ${mode === 'login' ? 'active' : ''}" data-auth-tab="login" type="button">Entrar com E-mail / Usuário</button>
            <button class="seg-tab ${mode === 'register' ? 'active' : ''}" data-auth-tab="register" type="button">Criar Nova Conta</button>
          </div>

          ${mode === 'login' ? `
            <form id="authLoginForm">
              <label for="loginIdentifier">E-mail ou @username</label>
              <input id="loginIdentifier" type="text" autocomplete="off" value="" placeholder="ex.: nome@email.com ou @usuario" required>
              <label for="loginPassword">Senha</label>
              <input id="loginPassword" type="password" autocomplete="current-password" placeholder="Sua senha" required>
              <div id="creator2faMount">${showCreator2fa ? buildCreator2faMarkup() : ''}</div>
              <p id="authError" class="tone-err" role="alert"></p>
              <button class="primary-btn full-btn" type="submit">Autenticar e Iniciar NEXUS</button>
            </form>
          ` : `
            <form id="authRegisterForm">
              <div class="form-grid">
                <label>Nome de Exibição
                  <input id="regDisplayName" type="text" maxlength="36" placeholder="Ex.: Fellipe Alves" required>
                </label>
                <label>@username
                  <input id="regUsername" type="text" maxlength="24" placeholder="ex.: fellipe.nexus" required>
                </label>
              </div>
              <div class="form-grid">
                <label>E-mail
                  <input id="regEmail" type="email" autocomplete="email" placeholder="seu@email.com" required>
                </label>
                <label>Região (Classificação)
                  <select id="regRegion">
                    ${REGIONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
                  </select>
                </label>
              </div>
              <label for="regPassword">Senha (mínimo 6 caracteres)</label>
              <input id="regPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Crie uma senha segura" required>
              <details class="creator-passcode-details">
                <summary>Sou o Criador oficial (opcional)</summary>
                <label for="regCreatorPass">Código do Criador (NEXUS_CREATOR_PASSCODE)</label>
                <input id="regCreatorPass" type="password" autocomplete="off" placeholder="Opcional se autenticar via OAuth">
              </details>
              <p id="authError" class="tone-err" role="alert"></p>
              <button class="primary-btn full-btn" type="submit">Criar Conta e Entrar</button>
            </form>
          `}

          <div class="auth-guest-divider"><span>ou</span></div>
          <button class="secondary-btn full-btn" id="enterGuestBtn" type="button">Entrar como Convidado (Acesso Limitado)</button>
          <p class="auth-guest-note">Sem login, você pode explorar Central, Chat básico, Sistema Solar 3D, Google Maps e Terra ao Vivo. Perfil, Classificação, Mine PC, Memória, Projetos, Missões, OLHO e Skills exigem conta.</p>
        </section>
      `;

      container.querySelectorAll('[data-auth-tab]').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.authTab;
          container.dataset.authMode = mode;
          draw();
        };
      });

      const guestBtn = container.querySelector('#enterGuestBtn');
      if (guestBtn && handlers.enterGuestMode) {
        guestBtn.onclick = () => handlers.enterGuestMode();
      }

      container.querySelectorAll('[data-oauth-provider]').forEach((b) => {
        b.onclick = () => {
          const prov = b.dataset.oauthProvider;
          const hint = container.querySelector('#authOauthHint');
          if (!providers[prov]) {
            if (hint) {
              hint.hidden = false;
              hint.innerHTML = `OAuth <strong>${esc(prov.toUpperCase())}</strong> não possui Client ID/Secret configurado neste servidor. Callback esperado: <code>${esc(redirectUris[prov] || `/auth/callback/${prov}`)}</code>. Use Login/Criar Conta abaixo ou configure os secrets.`;
            }
            return;
          }
          handlers.startOAuthPopup(prov);
        };
      });

      const loginForm = container.querySelector('#authLoginForm');
      if (loginForm) {
        const idInput = container.querySelector('#loginIdentifier');
        const pwdInput = container.querySelector('#loginPassword');
        const twoFaMount = container.querySelector('#creator2faMount');
        const syncCreator2faVisibility = async (val) => {
          const match = await isCreatorHandleClient(val);
          const shouldShow = Boolean(match);
          showCreator2fa = shouldShow;
          if (!twoFaMount) return;
          const hasBox = Boolean(twoFaMount.querySelector('#creatorPass2faBox'));
          if (shouldShow && !hasBox) {
            twoFaMount.innerHTML = buildCreator2faMarkup();
          } else if (!shouldShow && hasBox) {
            twoFaMount.innerHTML = '';
          }
        };

        if (pendingLoginDraft.identifier && idInput) {
          idInput.value = pendingLoginDraft.identifier;
        }
        if (pendingLoginDraft.password && pwdInput) {
          pwdInput.value = pendingLoginDraft.password;
        }
        if (pendingLoginError) {
          const errEl = container.querySelector('#authError');
          if (errEl) errEl.textContent = pendingLoginError;
        }
        if (idInput) {
          idInput.addEventListener('input', () => {
            syncCreator2faVisibility(idInput.value);
          });
        }
        loginForm.onsubmit = async (e) => {
          e.preventDefault();
          const errEl = container.querySelector('#authError');
          errEl.textContent = '';
          const identifier = (idInput?.value || '').trim();
          const password = pwdInput?.value || '';
          try {
            await handlers.loginLocal({
              identifier,
              password,
              phoneCode1: container.querySelector('#loginPhone1')?.value || '',
              phoneCode2: container.querySelector('#loginPhone2')?.value || '',
            });
          } catch (err) {
            if (err && err.requiresCreator2fa) {
              showCreator2fa = true;
              pendingLoginDraft = { identifier, password };
              pendingLoginError = err.message || 'Confirme os PINs dos 2 celulares do Criador.';
              draw();
              return;
            }
            errEl.textContent = err.message;
          }
        };
      }

      const regForm = container.querySelector('#authRegisterForm');
      if (regForm) {
        regForm.onsubmit = async (e) => {
          e.preventDefault();
          const errEl = container.querySelector('#authError');
          errEl.textContent = '';
          try {
            await handlers.registerLocal({
              displayName: container.querySelector('#regDisplayName').value.trim(),
              username: container.querySelector('#regUsername').value.trim(),
              email: container.querySelector('#regEmail').value.trim(),
              region: container.querySelector('#regRegion').value,
              password: container.querySelector('#regPassword').value,
              creatorPasscode: container.querySelector('#regCreatorPass')?.value || '',
            });
          } catch (err) {
            errEl.textContent = err.message;
          }
        };
      }
    };

    draw();
  }

  function renderOnboardingGate(container, user, handlers) {
    if (!container || !user) return;
    let uploadedAvatar = user.avatar || '';
    container.innerHTML = `
      <section class="auth-card auth-card-wide" role="dialog" aria-modal="true" aria-labelledby="onboardTitle">
        <p class="eyebrow">CONFIGURAÇÃO INICIAL DE CONTA</p>
        <h1 id="onboardTitle">Bem-vindo, ${esc(user.displayName)}</h1>
        <p class="modal-copy">Personalize seu perfil inicial antes da abertura do NEXUS GLOBAL. Você ganha <strong>+100 VEYRA</strong> ao concluir.</p>
        <form id="onboardingForm">
          <div class="onboard-avatar-row">
            <div id="onboardAvatarPreview">${renderAvatarHtml({ ...user, avatar: uploadedAvatar }, 60, false)}</div>
            <label class="secondary-btn file-btn">Enviar Foto de Perfil
              <input id="onboardAvatarFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
            </label>
          </div>
          <div class="form-grid">
            <label>Nome de Exibição
              <input id="onboardDisplayName" type="text" maxlength="36" value="${esc(user.displayName)}" required>
            </label>
            <label>Região
              <select id="onboardRegion">
                ${REGIONS.map((r) => `<option value="${esc(r)}" ${user.region === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </label>
          </div>
          <label>Sobre Mim (Bio)
            <textarea id="onboardBio" rows="3" maxlength="400" placeholder="Conte seus projetos Roblox, stacks ou interesses…">${esc(user.bio || '')}</textarea>
          </label>
          <p id="onboardErr" class="tone-err"></p>
          <div class="panel-actions">
            <button class="primary-btn" type="submit">Concluir e Iniciar NEXUS</button>
            <button class="secondary-btn" id="onboardSkipBtn" type="button">Completar Depois</button>
          </div>
        </form>
      </section>
    `;

    container.querySelector('#onboardAvatarFile').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        uploadedAvatar = await processAvatarOrBannerFile(file, 520);
        container.querySelector('#onboardAvatarPreview').innerHTML = renderAvatarHtml({ ...user, avatar: uploadedAvatar }, 60, false);
      } catch (err) {
        container.querySelector('#onboardErr').textContent = err.message;
      }
      e.target.value = '';
    };

    const submitPayload = async (skip = false) => {
      const payload = skip
        ? {}
        : {
          displayName: container.querySelector('#onboardDisplayName').value.trim(),
          region: container.querySelector('#onboardRegion').value,
          bio: container.querySelector('#onboardBio').value.trim(),
          avatar: uploadedAvatar,
        };
      await handlers.completeOnboarding(payload);
    };

    container.querySelector('#onboardingForm').onsubmit = async (e) => {
      e.preventDefault();
      try { await submitPayload(false); } catch (err) { container.querySelector('#onboardErr').textContent = err.message; }
    };
    container.querySelector('#onboardSkipBtn').onclick = async () => {
      try { await submitPayload(true); } catch (err) { container.querySelector('#onboardErr').textContent = err.message; }
    };
  }

  function renderTopbarAccount(mountEl, user, handlers) {
    if (!mountEl) return;
    if (!user) {
      if (handlers?.guestMode) {
        mountEl.innerHTML = `
          <div class="topbar-account-wrap">
            <span class="topbar-guest-pill" id="topbarGuestPill" title="Modo Convidado com recursos limitados">Convidado</span>
            <button class="primary-btn btn-xs" id="topbarLoginOpenBtn" type="button">Entrar / Conta</button>
          </div>
        `;
      } else {
        mountEl.innerHTML = `<button class="secondary-btn btn-xs" id="topbarLoginOpenBtn" type="button">Entrar</button>`;
      }
      mountEl.querySelector('#topbarLoginOpenBtn').onclick = () => handlers.openAuth();
      return;
    }

    const veyraBal = Number(user.veyra?.balance ?? user.veyraBalance ?? 0);
    mountEl.innerHTML = `
      <div class="topbar-account-wrap">
        <button class="topbar-veyra-pill tabular-nums" id="topbarVeyraBtn" type="button" title="VEYRA (Moeda virtual interna NEXUS) · Ver Classificação">
          <span class="vyr-sym">V</span>
          <span>${veyraBal.toLocaleString('pt-BR')}</span>
        </button>
        <button class="topbar-user-btn" id="topbarAccountBtn" type="button" aria-expanded="false" title="${esc(user.displayName)} (@${esc(user.username)})">
          ${renderAvatarHtml(user, 30, true)}
          ${user.isCreator && user.creatorEmblem ? renderEmblemPreviewSvg(user.creatorEmblem, 16) : (user.verified ? renderVerifiedSealSvg(15) : '')}
        </button>
        <div class="account-dropdown" id="topbarAccountMenu" hidden>
          <div class="acc-drop-head">
            <strong>${esc(user.displayName)}</strong>
            <small>@${esc(user.username)} ${renderUserBadgesHtml(user, true)}</small>
          </div>
          <button data-acc-act="profile" type="button">◈ Meu Perfil Discord</button>
          <button data-acc-act="leaderboard" type="button">★ Classificação (VEYRA)</button>
          <button data-acc-act="settings" type="button">⚙ Configurações</button>
          <button class="tone-err" data-acc-act="logout" type="button">⎋ Sair da Conta</button>
        </div>
      </div>
    `;

    mountEl.querySelector('#topbarVeyraBtn').onclick = () => handlers.navigate('leaderboard');
    const btn = mountEl.querySelector('#topbarAccountBtn');
    const menu = mountEl.querySelector('#topbarAccountMenu');
    btn.onclick = (e) => {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    };
    document.addEventListener('click', (ev) => {
      if (!menu.hidden && !mountEl.contains(ev.target)) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    menu.querySelectorAll('[data-acc-act]').forEach((b) => {
      b.onclick = () => {
        menu.hidden = true;
        const act = b.dataset.accAct;
        if (act === 'logout') handlers.logout();
        else handlers.navigate(act);
      };
    });
  }

  async function mountProfileView(container, ctx) {
    if (!container) return;
    const { user, oauthProviders = {}, api } = ctx;
    if (!user) {
      container.innerHTML = `
        <div class="module-header">
          <div>
            <p class="eyebrow">PERFIL &amp; IDENTIDADE NEXUS</p>
            <h1>Autenticação Necessária</h1>
          </div>
        </div>
        <section class="holo-panel">
          <p>Entre ou crie sua conta para acessar perfil Discord-style, carteira VEYRA, privacidade e programa de verificação.</p>
          <button class="primary-btn" id="profileOpenAuthBtn" type="button">Abrir Tela de Login</button>
        </section>
      `;
      container.querySelector('#profileOpenAuthBtn').onclick = () => ctx.openAuth();
      return;
    }

    let verData = { verificationStatus: user.verificationStatus || 'none', queue: [], myRequests: [], verifiedAccounts: [] };
    let econData = { systemReserve: 0, totalCirculating: 0, totalPlayers: 0, history: [] };
    try {
      const reqs = [
        fetch('/api/accounts?action=verifications', { headers: api.getAuthHeaders() }),
      ];
      if (user.isCreator) {
        reqs.push(fetch('/api/accounts?action=economy_admin', { headers: api.getAuthHeaders() }));
      }
      const [rVer, rEcon] = await Promise.all(reqs);
      if (rVer && rVer.ok) verData = await rVer.json();
      if (rEcon && rEcon.ok) {
        const ej = await rEcon.json();
        if (ej.economy) econData = ej.economy;
      }
    } catch {}

    let bannerState = {
      url: user.banner?.url || '',
      posX: Number(user.banner?.posX ?? 50),
      posY: Number(user.banner?.posY ?? 50),
      scale: Number(user.banner?.scale ?? 100),
    };
    let avatarState = {
      url: typeof user.avatar === 'object' && user.avatar !== null ? (user.avatar.url || '') : (typeof user.avatar === 'string' ? user.avatar : ''),
      posX: typeof user.avatar === 'object' && user.avatar !== null ? Number(user.avatar.posX ?? 50) : 50,
      posY: typeof user.avatar === 'object' && user.avatar !== null ? Number(user.avatar.posY ?? 50) : 50,
      scale: typeof user.avatar === 'object' && user.avatar !== null ? Number(user.avatar.scale ?? 100) : 100,
    };
    let emblemDraft = user.isCreator ? { ...(user.creatorEmblem || {}) } : null;

    const stInfo = STATUS_LABELS[user.status?.state || 'online'] || STATUS_LABELS.online;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">IDENTIDADE NEXUS · PERFIL SOCIAL</p>
          <h1>Meu Perfil</h1>
          <p class="module-sub">Configure capa com enquadramento/zoom, status estilo Discord, privacidade, contas vinculadas e carteira VEYRA.</p>
        </div>
        <div class="module-actions">
          <button class="secondary-btn" data-nav-jump="leaderboard" type="button">★ Classificação</button>
          <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
        </div>
      </div>

      <!-- Discord-Style Hero Banner & Overlapping Avatar -->
      <section class="holo-panel profile-hero-card">
        <div class="profile-banner-stage" id="profileBannerStage">
          ${bannerState.url
            ? (/^data:video\//.test(bannerState.url)
                ? `<video id="profileBannerImg" src="${esc(bannerState.url)}" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;object-position:${bannerState.posX}% ${bannerState.posY}%;transform:scale(${bannerState.scale / 100})"></video>`
                : `<img id="profileBannerImg" src="${esc(bannerState.url)}" alt="Banner do perfil" style="object-position:${bannerState.posX}% ${bannerState.posY}%;transform:scale(${bannerState.scale / 100})">`)
            : '<div class="profile-banner-default"></div>'}
          <div class="profile-banner-actions">
            <label class="secondary-btn btn-xs file-btn">Alterar Capa (Foto/Vídeo/GIF)
              <input id="profileBannerInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" hidden>
            </label>
            <button class="secondary-btn btn-xs" id="profileBannerCropBtn" type="button" title="Recortar ou ajustar capa no modal">✂ Ajustar Capa</button>
            ${bannerState.url ? '<button class="secondary-btn btn-xs" id="profileBannerClearBtn" type="button">Remover</button>' : ''}
          </div>
        </div>

        <div class="profile-identity-row">
          <div class="profile-avatar-stack">
            <div id="profileHeroAvatarWrap">${renderAvatarHtml({ ...user, avatar: avatarState }, 88, true)}</div>
            <div class="avatar-action-btns">
              <label class="secondary-btn btn-xs file-btn">Foto
                <input id="profileAvatarInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" hidden>
              </label>
              <button class="secondary-btn btn-xs" id="profileAvatarCropBtn" type="button" title="Recorte redondo e zoom estilo TikTok">✂ Ajustar</button>
            </div>
          </div>
          <div class="profile-identity-meta">
            <div class="profile-name-line">
              <h2>${esc(user.displayName)}</h2>
              ${renderUserBadgesHtml(user, false)}
            </div>
            <p class="profile-handle">@${esc(user.username)} · <span class="tone-muted">${esc(user.region)}</span></p>
            <p class="profile-status-line">
              <i class="status-dot-sm" style="background:${stInfo.color}"></i>
              <span>${esc(stInfo.label)}${user.status?.text ? ` — ${esc(user.status.text)}` : ''}</span>
            </p>
          </div>
          <div class="profile-veyra-hero tabular-nums">
            <small>SALDO VEYRA</small>
            <strong><span class="vyr-sym">V</span> ${(user.veyra?.balance ?? 0).toLocaleString('pt-BR')}</strong>
            <span>Moeda virtual interna</span>
          </div>
        </div>
      </section>

      <div class="split-2">
        <!-- Edit Profile & Banner Cropper -->
        <section class="holo-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <h3 style="margin:0">Editar Perfil &amp; Capa</h3>
            <span id="pfAutoSaveNotice" class="profile-autosave-badge">● Status salvo automaticamente</span>
          </div>
          <form id="profileEditForm">
            <div class="form-grid">
              <label>Nome de Exibição
                <input id="pfDisplayName" type="text" maxlength="36" value="${esc(user.displayName)}" required>
              </label>
              <label>@username
                <input id="pfUsername" type="text" maxlength="24" value="${esc(user.username)}" required>
              </label>
            </div>
            <div class="form-grid">
              <label>Status
                <select id="pfStatusState">
                  <option value="online" ${user.status?.state === 'online' ? 'selected' : ''}>Online</option>
                  <option value="idle" ${user.status?.state === 'idle' ? 'selected' : ''}>Ausente</option>
                  <option value="dnd" ${user.status?.state === 'dnd' ? 'selected' : ''}>Não perturbe</option>
                  <option value="invisible" ${user.status?.state === 'invisible' ? 'selected' : ''}>Invisível</option>
                </select>
              </label>
              <label>Frase de Status
                <input id="pfStatusText" type="text" maxlength="60" value="${esc(user.status?.text || '')}" placeholder="Ex.: Construindo no Roblox Studio">
              </label>
            </div>
            <label>Região
              <select id="pfRegion">
                ${REGIONS.map((r) => `<option value="${esc(r)}" ${user.region === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </label>
            <label>Sobre Mim (Bio)
              <textarea id="pfBio" rows="3" maxlength="400">${esc(user.bio || '')}</textarea>
            </label>

            <div class="banner-crop-controls">
              <span class="eyebrow">AJUSTE DE BANNER (RECORTE / ZOOM)</span>
              <div class="form-grid">
                <label>Posição X (<b id="pfCropXVal">${bannerState.posX}%</b>)
                  <input id="pfCropX" type="range" min="0" max="100" value="${bannerState.posX}">
                </label>
                <label>Posição Y (<b id="pfCropYVal">${bannerState.posY}%</b>)
                  <input id="pfCropY" type="range" min="0" max="100" value="${bannerState.posY}">
                </label>
              </div>
              <label>Zoom (<b id="pfCropScaleVal">${bannerState.scale}%</b>)
                <input id="pfCropScale" type="range" min="50" max="350" value="${bannerState.scale}">
              </label>
            </div>

            <div class="banner-crop-controls" style="margin-top:12px">
              <span class="eyebrow">AJUSTE DE FOTO DE PERFIL (AVATAR)</span>
              <div class="form-grid">
                <label>Avatar Posição X (<b id="pfAvCropXVal">${avatarState.posX}%</b>)
                  <input id="pfAvCropX" type="range" min="0" max="100" value="${avatarState.posX}">
                </label>
                <label>Avatar Posição Y (<b id="pfAvCropYVal">${avatarState.posY}%</b>)
                  <input id="pfAvCropY" type="range" min="0" max="100" value="${avatarState.posY}">
                </label>
              </div>
              <label>Avatar Zoom (<b id="pfAvCropScaleVal">${avatarState.scale}%</b>)
                <input id="pfAvCropScale" type="range" min="50" max="350" value="${avatarState.scale}">
              </label>
            </div>

            <div class="panel-actions">
              <button class="primary-btn" type="submit">Salvar Alterações de Perfil</button>
            </div>
          </form>
        </section>

        <!-- Privacy & Linked Providers -->
        <section class="holo-panel">
          <h3>Privacidade &amp; Contas Vinculadas</h3>
          <div class="check-stack" id="pfPrivacyStack">
            <label><input type="checkbox" id="privPublic" ${user.privacy?.profileVisibility !== 'restricted' ? 'checked' : ''}> Perfil Público (desmarque para Restrito)</label>
            <label><input type="checkbox" id="privLeaderboard" ${user.privacy?.showInLeaderboard !== false ? 'checked' : ''}> Participar da Classificação (VEYRA)</label>
            <label><input type="checkbox" id="privRegion" ${user.privacy?.showRegion !== false ? 'checked' : ''}> Mostrar minha região publicamente</label>
            <label><input type="checkbox" id="privStatus" ${user.privacy?.showStatus !== false ? 'checked' : ''}> Exibir meu status online/personalizado</label>
            <label><input type="checkbox" id="privLinked" ${user.privacy?.showLinked !== false ? 'checked' : ''}> Exibir conexões vinculadas no perfil público</label>
          </div>
          <div class="panel-actions" style="margin-top:10px">
            <button class="secondary-btn" id="pfSavePrivacyBtn" type="button">Salvar Privacidade</button>
          </div>

          <hr style="border-color:var(--line-soft);margin:14px 0">
          <h3>Provedores OAuth Vinculados</h3>
          <div class="check-list">
            ${['google', 'github', 'discord'].map((prov) => {
              const linked = user.linkedProviders?.[prov];
              const configured = Boolean(oauthProviders[prov]);
              return `
                <div class="check-row">
                  <span><strong>${prov.toUpperCase()}</strong> · ${linked ? esc(linked.label) : 'Não vinculado'}</span>
                  ${linked
                    ? `<button class="danger-btn btn-xs" data-unlink-prov="${prov}" type="button">Desvincular</button>`
                    : `<button class="secondary-btn btn-xs" data-link-prov="${prov}" ${configured ? '' : 'title="OAuth ainda não configurado no servidor"'} type="button">${configured ? 'Vincular' : 'Indisponível'}</button>`}
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>

      <div class="split-2" style="margin-top:14px">
        <!-- VEYRA Wallet -->
        <section class="holo-panel">
          <h3>Carteira VEYRA (${esc(user.veyra?.currencyCode || 'VYR')})</h3>
          <p class="panel-note">${esc(user.veyra?.nonMonetaryNotice || 'Moeda virtual interna sem valor monetário real.')}</p>
          <div class="veyra-ledger-list">
            ${(user.veyra?.ledger || []).length === 0
              ? '<p class="empty-msg">Nenhuma movimentação registrada ainda.</p>'
              : (user.veyra?.ledger || []).slice(0, 10).map((tx) => {
                const rawAmt = Number(tx.amount || 0);
                const isAdminSet = tx.type === 'admin_set';
                const isNegative = !isAdminSet && (rawAmt < 0 || tx.type === 'transfer_out' || tx.type === 'debit');
                const toneClass = isAdminSet ? 'tone-cyan' : (isNegative ? 'tone-err' : 'tone-ok');
                const formattedAmt = isAdminSet
                  ? `= ${Number(tx.balanceAfter ?? rawAmt).toLocaleString('pt-BR')} V (${rawAmt >= 0 ? '+' : ''}${rawAmt.toLocaleString('pt-BR')})`
                  : (isNegative
                    ? `-${Math.abs(rawAmt).toLocaleString('pt-BR')} V`
                    : `+${rawAmt.toLocaleString('pt-BR')} V`);
                return `
                  <div class="check-row">
                    <span>${esc(tx.reason)}</span>
                    <strong class="${toneClass} tabular-nums">${formattedAmt}</strong>
                  </div>
                `;
              }).join('')}
          </div>
        </section>

        <!-- Verification Program -->
        <section class="holo-panel">
          <h3>Programa de Verificação Oficial</h3>
          ${user.verified ? `
            <div class="verified-status-box">
              ${renderUserBadgesHtml(user, false)}
              <p>${user.isCreator ? 'Conta exclusiva do Criador verificada com autoridade máxima no NEXUS.' : 'Sua conta possui o selo oficial de verificação aprovado pelo Criador.'}</p>
            </div>
          ` : `
            <p class="panel-note">Estado atual: <strong>${esc(verData.verificationStatus === 'pending' ? 'Em análise pelo Criador' : (verData.verificationStatus === 'rejected' ? 'Recusada anteriormente' : 'Não verificada'))}</strong></p>
            <form id="pfVerifyRequestForm">
              <label>Categoria
                <select id="pfVerCat">
                  <option>Desenvolvedor Roblox / Luau</option>
                  <option>Criador de Conteúdo</option>
                  <option>Parceiro / Comunidade</option>
                </select>
              </label>
              <label>Motivo / Portfólio
                <textarea id="pfVerReason" rows="2" placeholder="Explique por que solicita o selo oficial (mín. 10 caracteres)…"></textarea>
              </label>
              <label>Link ou Evidência (opcional)
                <input id="pfVerEvidence" type="text" placeholder="Ex.: @canal ou link do projeto">
              </label>
              <button class="primary-btn btn-xs" type="submit" ${verData.verificationStatus === 'pending' ? 'disabled' : ''}>
                ${verData.verificationStatus === 'pending' ? 'Solicitação em Análise' : 'Solicitar Selo Verificado'}
              </button>
            </form>
          `}
        </section>
      </div>

      ${user.isCreator ? `
        <div class="split-2" style="margin-top:14px">
          <!-- Creator Emblem Customizer -->
          <section class="holo-panel creator-exclusive-panel">
            <h3>✦ Estúdio do Emblema de Criador (Exclusivo)</h3>
            <p class="panel-note">Disponível apenas para a conta verificada do Criador (<strong>fellipealvesdossantosreidelas@gmail.com</strong>). Também personalizável por linguagem natural no Chat.</p>
            <div class="emblem-studio-preview" id="emblemStudioPreview">
              ${renderEmblemPreviewSvg(emblemDraft, 54)}
              <span>Prévia ao vivo do Emblema de Criador</span>
            </div>
            <div class="form-grid">
              <label>Formato
                <select id="embShape">
                  <option value="hex" ${emblemDraft.shape === 'hex' ? 'selected' : ''}>Hexágono</option>
                  <option value="shield" ${emblemDraft.shape === 'shield' ? 'selected' : ''}>Escudo</option>
                  <option value="crown" ${emblemDraft.shape === 'crown' ? 'selected' : ''}>Coroa</option>
                  <option value="star" ${emblemDraft.shape === 'star' ? 'selected' : ''}>Estrela</option>
                  <option value="orbit" ${emblemDraft.shape === 'orbit' ? 'selected' : ''}>Órbita</option>
                </select>
              </label>
              <label>Símbolo Interno
                <select id="embSymbol">
                  <option value="crown" ${emblemDraft.symbol === 'crown' ? 'selected' : ''}>Coroa</option>
                  <option value="nexus" ${emblemDraft.symbol === 'nexus' ? 'selected' : ''}>Monograma N</option>
                  <option value="spark" ${emblemDraft.symbol === 'spark' ? 'selected' : ''}>Faísca</option>
                  <option value="bolt" ${emblemDraft.symbol === 'bolt' ? 'selected' : ''}>Raio</option>
                  <option value="infinity" ${emblemDraft.symbol === 'infinity' ? 'selected' : ''}>Infinito</option>
                </select>
              </label>
              <label>Cor Primária
                <input id="embColor1" type="color" value="${esc(emblemDraft.primaryColor || '#2ac8ff')}">
              </label>
              <label>Cor Secundária
                <input id="embColor2" type="color" value="${esc(emblemDraft.secondaryColor || '#7c3aed')}">
              </label>
            </div>
            <div class="form-grid">
              <label>Animação
                <select id="embAnim">
                  <option value="pulse" ${emblemDraft.animation === 'pulse' ? 'selected' : ''}>Pulso</option>
                  <option value="orbit" ${emblemDraft.animation === 'orbit' ? 'selected' : ''}>Órbita</option>
                  <option value="shimmer" ${emblemDraft.animation === 'shimmer' ? 'selected' : ''}>Cintilar</option>
                  <option value="none" ${emblemDraft.animation === 'none' ? 'selected' : ''}>Estático</option>
                </select>
              </label>
              <label>Brilho (<b id="embGlowVal">${emblemDraft.glow ?? 85}%</b>)
                <input id="embGlow" type="range" min="0" max="100" value="${emblemDraft.glow ?? 85}">
              </label>
            </div>
            <button class="primary-btn" id="embSaveBtn" type="button">Salvar Emblema de Criador</button>
          </section>

          <!-- Creator Verification Review Queue -->
          <section class="holo-panel creator-exclusive-panel">
            <h3>✦ Central de Aprovação de Verificações</h3>
            <p class="panel-note">Aprove, recuse ou revogue selos oficiais solicitados por outros usuários.</p>
            <div class="list-stack" id="creatorVerifyQueue">
              ${(verData.queue || []).length === 0
                ? '<p class="empty-msg">Nenhuma solicitação registrada no momento.</p>'
                : (verData.queue || []).map((reqItem) => `
                  <div class="archive-item">
                    <div class="panel-head-row">
                      <strong>${esc(reqItem.displayName)} (@${esc(reqItem.username)})</strong>
                      <span class="badge-chip">${esc(reqItem.status)}</span>
                    </div>
                    <p class="panel-note">${esc(reqItem.category)} — ${esc(reqItem.reason)}</p>
                    <div class="inline-btns">
                      ${reqItem.status === 'pending' ? `
                        <button class="primary-btn btn-xs" data-ver-dec="approve" data-ver-id="${esc(reqItem.id)}" type="button">Aprovar</button>
                        <button class="danger-btn btn-xs" data-ver-dec="reject" data-ver-id="${esc(reqItem.id)}" type="button">Recusar</button>
                      ` : (reqItem.status === 'approved' ? `
                        <button class="danger-btn btn-xs" data-ver-dec="revoke" data-ver-id="${esc(reqItem.id)}" type="button">Revogar Selo</button>
                      ` : '')}
                    </div>
                  </div>
                `).join('')}
            </div>
          </section>
        </div>

        <!-- Creator Admin VEYRA Currency & Transfer Control -->
        <section class="holo-panel creator-exclusive-panel admin-veyra-panel" id="adminVeyraPanel" style="margin-top:14px">
          <div class="panel-head-row">
            <div>
              <h3>✦ Controle Administrativo de Moeda (VEYRA · VYR)</h3>
              <p class="panel-note">Defina manualmente a reserva do sistema ou saldos de jogadores na moeda oficial VEYRA e realize transferências diretas com registro em histórico. Acesso exclusivo do Criador.</p>
            </div>
          </div>

          <div class="admin-veyra-stats tabular-nums">
            <div class="veyra-stat-box">
              <small>RESERVA DO SISTEMA</small>
              <strong id="admSysReserveVal"><span class="vyr-sym">V</span> ${Number(econData.systemReserve || 0).toLocaleString('pt-BR')}</strong>
            </div>
            <div class="veyra-stat-box">
              <small>EM CIRCULAÇÃO (${Number(econData.totalPlayers || 0)})</small>
              <strong id="admCirculatingVal"><span class="vyr-sym">V</span> ${Number(econData.totalCirculating || 0).toLocaleString('pt-BR')}</strong>
            </div>
            <div class="veyra-stat-box">
              <small>SUA CARTEIRA VEYRA</small>
              <strong id="admSelfBalanceVal"><span class="vyr-sym">V</span> ${Number(user.veyra?.balance || 0).toLocaleString('pt-BR')}</strong>
            </div>
          </div>

          <div class="split-2" style="margin-top:12px">
            <!-- Manual Balance / Reserve Allocation -->
            <div class="admin-veyra-subcard">
              <h4>Definir Quantidade Manual (VEYRA)</h4>
              <form id="admSetVeyraForm">
                <label>Destino
                  <select id="admSetTarget">
                    <option value="system">Reserva do Sistema (Pool Global)</option>
                    <option value="self">Minha Carteira (@${esc(user.username)})</option>
                    <option value="player">Jogador Específico (@username ou ID)</option>
                  </select>
                </label>
                <div id="admSetPlayerWrap" hidden>
                  <label>ID ou @username do Jogador
                    <input id="admSetPlayerId" type="text" placeholder="Ex.: @usuario ou usr_...">
                  </label>
                </div>
                <label>Nova Quantidade de VEYRA (inteiro ≥ 0)
                  <input id="admSetAmount" type="number" min="0" step="1" placeholder="Ex.: 500000" required>
                </label>
                <label>Motivo (opcional)
                  <input id="admSetReason" type="text" maxlength="140" placeholder="Ex.: Reserva inicial ou ajuste de evento">
                </label>
                <div class="panel-actions">
                  <button class="primary-btn btn-xs" id="admSetReviewBtn" type="submit">Revisar Definição</button>
                </div>
              </form>
              <div class="admin-confirm-box" id="admSetConfirmBox" hidden>
                <p id="admSetConfirmText"></p>
                <div class="inline-btns">
                  <button class="primary-btn btn-xs" id="admSetConfirmBtn" type="button">✔ Confirmar Definição</button>
                  <button class="secondary-btn btn-xs" id="admSetCancelBtn" type="button">Cancelar</button>
                </div>
              </div>
            </div>

            <!-- Player Search & Direct Transfer -->
            <div class="admin-veyra-subcard">
              <h4>Enviar VEYRA para Jogador</h4>
              <div class="quick-compose" style="margin-bottom:8px">
                <input id="admPlayerSearchInput" type="search" placeholder="Pesquisar jogador por @username, nome ou ID…">
                <button class="secondary-btn btn-xs" id="admPlayerSearchBtn" type="button">Buscar</button>
              </div>
              <div class="adm-player-results" id="admPlayerResults">
                <p class="panel-note">Digite para buscar jogadores cadastrados ou clique em Buscar.</p>
              </div>
              <form id="admTransferForm" style="margin-top:10px">
                <div class="form-grid">
                  <label>Origem do Saldo
                    <select id="admTransferSource">
                      <option value="system">Reserva do Sistema</option>
                      <option value="wallet">Minha Carteira (@${esc(user.username)})</option>
                    </select>
                  </label>
                  <label>Quantidade VEYRA
                    <input id="admTransferAmount" type="number" min="1" step="1" placeholder="Ex.: 250" required>
                  </label>
                </div>
                <label>Destinatário selecionado (@username ou ID)
                  <input id="admTransferRecipient" type="text" placeholder="Selecione acima ou informe @username / ID" required>
                </label>
                <label>Nota da Transferência (opcional)
                  <input id="admTransferNote" type="text" maxlength="140" placeholder="Ex.: Premiação de torneio">
                </label>
                <div class="panel-actions">
                  <button class="primary-btn btn-xs" id="admTransferReviewBtn" type="submit">Revisar Transferência</button>
                </div>
              </form>
              <div class="admin-confirm-box" id="admTransferConfirmBox" hidden>
                <p id="admTransferConfirmText"></p>
                <div class="inline-btns">
                  <button class="primary-btn btn-xs" id="admTransferConfirmBtn" type="button">✔ Confirmar Transferência</button>
                  <button class="secondary-btn btn-xs" id="admTransferCancelBtn" type="button">Cancelar</button>
                </div>
              </div>
            </div>
          </div>

          <div style="margin-top:12px">
            <h4>Histórico Administrativo de Moeda (VEYRA)</h4>
            <div class="veyra-ledger-list" id="admEconomyHistoryList">
              ${(econData.history || []).length === 0
                ? '<p class="empty-msg">Nenhuma operação administrativa de moeda registrada ainda.</p>'
                : (econData.history || []).slice(0, 12).map((h) => `
                  <div class="check-row">
                    <span>${esc(h.type === 'transfer'
                      ? `${h.fromUsername} → @${h.toUsername}${h.note ? ` (${h.note})` : ''}`
                      : (h.reason || h.type))}</span>
                    <strong class="tone-cyan tabular-nums">${h.type === 'transfer'
                      ? `${Number(h.amount || 0).toLocaleString('pt-BR')} V`
                      : `= ${Number(h.newAmount || 0).toLocaleString('pt-BR')} V`}</strong>
                  </div>
                `).join('')}
            </div>
          </div>
        </section>
      ` : ''}

      <!-- Security Controls & Session Management -->
      <section class="holo-panel" style="margin-top:14px">
        <h3>Segurança da Conta</h3>
        <div class="split-2">
          <div>
            <h4>Alterar Senha</h4>
            <form id="pfPasswordForm">
              ${user.hasPassword ? `<label>Senha Atual <input id="pfCurPwd" type="password" required></label>` : ''}
              <label>Nova Senha <input id="pfNewPwd" type="password" minlength="6" required></label>
              <button class="secondary-btn btn-xs" type="submit">Atualizar Senha</button>
            </form>
            <div class="inline-btns" style="margin-top:14px">
              <button class="secondary-btn btn-xs" id="pfLogoutAllBtn" type="button">Encerrar Todas as Sessões</button>
            </div>
          </div>
          <div>
            <h4>Registro Recente de Segurança</h4>
            <div class="activity-feed compact">
              ${(user.securityLog || []).slice(0, 6).map((ev) => `
                <div class="feed-item">
                  <span class="tabular-nums">${new Date(ev.at).toLocaleDateString('pt-BR')}</span>
                  <span class="feed-mod">${esc(ev.action)}</span>
                  <span>${esc(ev.detail || '')}</span>
                </div>
              `).join('') || '<p class="empty-msg">Nenhum evento.</p>'}
            </div>
            <details style="margin-top:12px">
              <summary class="tone-err" style="cursor:pointer;font-size:12px">Zona de Perigo · Excluir Conta</summary>
              <form id="pfDeleteAccountForm" style="margin-top:8px">
                <label>Digite seu @username (<strong>${esc(user.username)}</strong>) para confirmar
                  <input id="pfDelUsername" type="text" placeholder="${esc(user.username)}" required>
                </label>
                ${user.hasPassword ? '<label>Confirme sua senha <input id="pfDelPwd" type="password" required></label>' : ''}
                <button class="danger-btn btn-xs" type="submit">Excluir Minha Conta Permanentemente</button>
              </form>
            </details>
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-nav-jump]').forEach((b) => { b.onclick = () => api.navigate(b.dataset.navJump); });
    container.querySelectorAll('[data-nav-back]').forEach((b) => { b.onclick = () => api.navigate('central'); });

    let autoSaveTimer = null;
    const persistProfileStateLocally = () => {
      try {
        const draft = {
          displayName: container.querySelector('#pfDisplayName')?.value?.trim() || user.displayName,
          username: container.querySelector('#pfUsername')?.value?.trim() || user.username,
          region: container.querySelector('#pfRegion')?.value || user.region,
          bio: container.querySelector('#pfBio')?.value ?? user.bio,
          status: {
            state: container.querySelector('#pfStatusState')?.value || user.status?.state || 'online',
            text: container.querySelector('#pfStatusText')?.value?.trim() ?? (user.status?.text || ''),
          },
          avatar: avatarState,
          banner: bannerState,
          updatedAt: Date.now(),
        };
        localStorage.setItem('nexus_profile_persistence', JSON.stringify(draft));
        if (user) {
          const merged = { ...user, ...draft };
          localStorage.setItem('nexus_saved_user', JSON.stringify(merged));
        }
      } catch {}
    };

    const triggerAutoSave = async (immediate = false, showFeedback = false) => {
      persistProfileStateLocally();
      if (autoSaveTimer) clearTimeout(autoSaveTimer);

      const doSave = async () => {
        const notice = container.querySelector('#pfAutoSaveNotice');
        if (notice) notice.textContent = '⟳ Salvando alterações…';
        try {
          const payload = {
            displayName: container.querySelector('#pfDisplayName')?.value?.trim() || user.displayName,
            username: container.querySelector('#pfUsername')?.value?.trim() || user.username,
            region: container.querySelector('#pfRegion')?.value || user.region,
            bio: container.querySelector('#pfBio')?.value ?? user.bio,
            status: {
              state: container.querySelector('#pfStatusState')?.value || 'online',
              text: container.querySelector('#pfStatusText')?.value?.trim() ?? '',
            },
            avatar: avatarState,
            banner: bannerState,
          };
          const res = await fetch('/api/accounts?action=update_profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Falha ao sincronizar.');
          if (data.user) {
            ctx.onUserUpdated(data.user);
            const st = STATUS_LABELS[data.user.status?.state || 'online'] || STATUS_LABELS.online;
            const line = container.querySelector('.profile-status-line');
            if (line) {
              line.innerHTML = `<i class="status-dot-sm" style="background:${st.color}"></i><span>${esc(st.label)}${data.user.status?.text ? ` — ${esc(data.user.status.text)}` : ''}</span>`;
            }
          }
          if (notice) notice.textContent = '● Status salvo automaticamente';
          if (showFeedback) api.toast?.('Perfil e enquadramentos salvos com sucesso!');
        } catch (err) {
          if (notice) notice.textContent = '⚠ Salvo localmente no dispositivo';
          if (showFeedback) api.toast?.(err.message);
        }
      };

      if (immediate) {
        await doSave();
      } else {
        autoSaveTimer = setTimeout(doSave, 600);
      }
    };

    const refreshBannerPreview = () => {
      const stage = container.querySelector('#profileBannerStage');
      if (!stage) return;
      let media = stage.querySelector('#profileBannerImg');
      const isVid = /^data:video\//.test(bannerState.url || '');
      if (bannerState.url) {
        if (!media || (isVid && media.tagName !== 'VIDEO') || (!isVid && media.tagName === 'VIDEO')) {
          media?.remove();
          stage.querySelector('.profile-banner-default')?.remove();
          media = document.createElement(isVid ? 'video' : 'img');
          media.id = 'profileBannerImg';
          if (isVid) {
            media.autoplay = true;
            media.muted = true;
            media.loop = true;
            media.playsInline = true;
            media.style.width = '100%';
            media.style.height = '100%';
            media.style.objectFit = 'cover';
          } else {
            media.alt = 'Banner do perfil';
          }
          stage.prepend(media);
        }
        media.src = bannerState.url;
        media.style.objectPosition = `${bannerState.posX}% ${bannerState.posY}%`;
        media.style.transform = `scale(${bannerState.scale / 100})`;
      } else {
        media?.remove();
        if (!stage.querySelector('.profile-banner-default')) {
          const def = document.createElement('div');
          def.className = 'profile-banner-default';
          stage.prepend(def);
        }
      }
    };

    const rx = container.querySelector('#pfCropX');
    const ry = container.querySelector('#pfCropY');
    const rs = container.querySelector('#pfCropScale');
    [rx, ry, rs].forEach((inp) => {
      if (!inp) return;
      inp.oninput = () => {
        bannerState.posX = Number(rx.value);
        bannerState.posY = Number(ry.value);
        bannerState.scale = Number(rs.value);
        container.querySelector('#pfCropXVal').textContent = `${bannerState.posX}%`;
        container.querySelector('#pfCropYVal').textContent = `${bannerState.posY}%`;
        container.querySelector('#pfCropScaleVal').textContent = `${bannerState.scale}%`;
        refreshBannerPreview();
        triggerAutoSave(false, false);
      };
    });

    const openBannerCropper = (mediaUrl) => {
      const isVid = /^data:video\//.test(mediaUrl || '');
      const isG = /^data:image\/gif/.test(mediaUrl || '');
      openMediaCropModal({
        url: mediaUrl,
        isVideo: isVid,
        isGif: isG,
        mode: 'banner',
        currentCrop: bannerState,
        onConfirm: async (crop) => {
          bannerState = {
            url: crop.url,
            posX: crop.posX,
            posY: crop.posY,
            scale: crop.scale,
          };
          if (rx) rx.value = crop.posX;
          if (ry) ry.value = crop.posY;
          if (rs) rs.value = crop.scale;
          const xLbl = container.querySelector('#pfCropXVal');
          const yLbl = container.querySelector('#pfCropYVal');
          const sLbl = container.querySelector('#pfCropScaleVal');
          if (xLbl) xLbl.textContent = `${crop.posX}%`;
          if (yLbl) yLbl.textContent = `${crop.posY}%`;
          if (sLbl) sLbl.textContent = `${crop.scale}%`;
          refreshBannerPreview();
          await triggerAutoSave(true, true);
        },
      });
    };

    const bannerInput = container.querySelector('#profileBannerInput');
    if (bannerInput) {
      bannerInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const rawUrl = await processAvatarOrBannerFile(file, 1280);
          openBannerCropper(rawUrl);
        } catch (err) {
          api.toast?.(err.message);
        }
        e.target.value = '';
      };
    }

    const banCropBtn = container.querySelector('#profileBannerCropBtn');
    if (banCropBtn) {
      banCropBtn.onclick = () => {
        if (bannerState.url) {
          openBannerCropper(bannerState.url);
        } else {
          bannerInput?.click();
        }
      };
    }

    const clearBanBtn = container.querySelector('#profileBannerClearBtn');
    if (clearBanBtn) {
      clearBanBtn.onclick = async () => {
        bannerState.url = '';
        refreshBannerPreview();
        await triggerAutoSave(true, false);
      };
    }

    const refreshAvatarPreview = () => {
      const wrap = container.querySelector('#profileHeroAvatarWrap');
      if (!wrap) return;
      wrap.innerHTML = renderAvatarHtml({ ...user, avatar: avatarState }, 88, true);
    };

    const avX = container.querySelector('#pfAvCropX');
    const avY = container.querySelector('#pfAvCropY');
    const avS = container.querySelector('#pfAvCropScale');
    [avX, avY, avS].forEach((inp) => {
      if (!inp) return;
      inp.oninput = () => {
        avatarState.posX = Number(avX.value);
        avatarState.posY = Number(avY.value);
        avatarState.scale = Number(avS.value);
        container.querySelector('#pfAvCropXVal').textContent = `${avatarState.posX}%`;
        container.querySelector('#pfAvCropYVal').textContent = `${avatarState.posY}%`;
        container.querySelector('#pfAvCropScaleVal').textContent = `${avatarState.scale}%`;
        refreshAvatarPreview();
        triggerAutoSave(false, false);
      };
    });

    const openAvatarCropper = (mediaUrl) => {
      const isVid = /^data:video\//.test(mediaUrl || '');
      const isG = /^data:image\/gif/.test(mediaUrl || '');
      openMediaCropModal({
        url: mediaUrl,
        isVideo: isVid,
        isGif: isG,
        mode: 'avatar',
        currentCrop: avatarState,
        onConfirm: async (crop) => {
          avatarState = {
            url: crop.url,
            posX: crop.posX,
            posY: crop.posY,
            scale: crop.scale,
          };
          if (avX) avX.value = crop.posX;
          if (avY) avY.value = crop.posY;
          if (avS) avS.value = crop.scale;
          const xLbl = container.querySelector('#pfAvCropXVal');
          const yLbl = container.querySelector('#pfAvCropYVal');
          const sLbl = container.querySelector('#pfAvCropScaleVal');
          if (xLbl) xLbl.textContent = `${crop.posX}%`;
          if (yLbl) yLbl.textContent = `${crop.posY}%`;
          if (sLbl) sLbl.textContent = `${crop.scale}%`;
          refreshAvatarPreview();
          await triggerAutoSave(true, true);
        },
      });
    };

    const avatarInput = container.querySelector('#profileAvatarInput');
    if (avatarInput) {
      avatarInput.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const rawUrl = await processAvatarOrBannerFile(file, 900);
          openAvatarCropper(rawUrl);
        } catch (err) {
          api.toast?.(err.message);
        }
        e.target.value = '';
      };
    }

    const avCropBtn = container.querySelector('#profileAvatarCropBtn');
    if (avCropBtn) {
      avCropBtn.onclick = () => {
        if (avatarState.url) {
          openAvatarCropper(avatarState.url);
        } else {
          avatarInput?.click();
        }
      };
    }

    const stState = container.querySelector('#pfStatusState');
    if (stState) {
      stState.onchange = () => {
        triggerAutoSave(true, false);
        refreshAvatarPreview();
      };
    }
    const stText = container.querySelector('#pfStatusText');
    if (stText) {
      stText.oninput = () => triggerAutoSave(false, false);
      stText.onblur = () => triggerAutoSave(true, false);
    }
    const bioText = container.querySelector('#pfBio');
    if (bioText) {
      bioText.oninput = () => triggerAutoSave(false, false);
      bioText.onblur = () => triggerAutoSave(true, false);
    }
    const regSelect = container.querySelector('#pfRegion');
    if (regSelect) {
      regSelect.onchange = () => triggerAutoSave(true, false);
    }

    container.querySelector('#profileEditForm').onsubmit = async (e) => {
      e.preventDefault();
      await triggerAutoSave(true, true);
    };

    container.querySelector('#pfSavePrivacyBtn').onclick = async () => {
      try {
        const res = await fetch('/api/accounts?action=update_profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
          body: JSON.stringify({
            privacy: {
              profileVisibility: container.querySelector('#privPublic').checked ? 'public' : 'restricted',
              showInLeaderboard: container.querySelector('#privLeaderboard').checked,
              showRegion: container.querySelector('#privRegion').checked,
              showStatus: container.querySelector('#privStatus').checked,
              showLinked: container.querySelector('#privLinked').checked,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro ao salvar privacidade.');
        ctx.onUserUpdated(data.user);
        api.toast?.('Preferências de privacidade salvas.');
      } catch (err) {
        api.toast?.(err.message);
      }
    };

    container.querySelectorAll('[data-link-prov]').forEach((b) => {
      b.onclick = () => {
        const prov = b.dataset.linkProv;
        if (!oauthProviders[prov]) {
          api.toast?.(`OAuth ${prov.toUpperCase()} não configurado nas variáveis do servidor.`);
          return;
        }
        ctx.startOAuthPopup(prov);
      };
    });

    container.querySelectorAll('[data-unlink-prov]').forEach((b) => {
      b.onclick = async () => {
        const res = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
          body: JSON.stringify({ action: 'unlink_provider', provider: b.dataset.unlinkProv }),
        });
        const data = await res.json();
        if (!res.ok) return api.toast?.(data.error || 'Falha ao desvincular.');
        ctx.onUserUpdated(data.user);
        mountProfileView(container, { ...ctx, user: data.user });
      };
    });

    const verForm = container.querySelector('#pfVerifyRequestForm');
    if (verForm) {
      verForm.onsubmit = async (e) => {
        e.preventDefault();
        const res = await fetch('/api/accounts?action=apply_verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
          body: JSON.stringify({
            category: container.querySelector('#pfVerCat').value,
            reason: container.querySelector('#pfVerReason').value.trim(),
            evidence: container.querySelector('#pfVerEvidence').value.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) return api.toast?.(data.error || 'Erro ao enviar solicitação.');
        ctx.onUserUpdated(data.user);
        api.toast?.('Solicitação enviada para análise do Criador!');
        mountProfileView(container, { ...ctx, user: data.user });
      };
    }

    if (user.isCreator) {
      const updateEmblemPreview = () => {
        emblemDraft = {
          shape: container.querySelector('#embShape').value,
          symbol: container.querySelector('#embSymbol').value,
          primaryColor: container.querySelector('#embColor1').value,
          secondaryColor: container.querySelector('#embColor2').value,
          animation: container.querySelector('#embAnim').value,
          glow: Number(container.querySelector('#embGlow').value),
          borderStyle: 'luminous',
        };
        container.querySelector('#embGlowVal').textContent = `${emblemDraft.glow}%`;
        container.querySelector('#emblemStudioPreview').innerHTML = `${renderEmblemPreviewSvg(emblemDraft, 54)}<span>Prévia ao vivo do Emblema de Criador</span>`;
      };
      ['#embShape', '#embSymbol', '#embColor1', '#embColor2', '#embAnim', '#embGlow'].forEach((sel) => {
        const el = container.querySelector(sel);
        if (el) el.oninput = updateEmblemPreview;
      });
      container.querySelector('#embSaveBtn').onclick = async () => {
        const res = await fetch('/api/accounts?action=update_creator_emblem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
          body: JSON.stringify({ creatorEmblem: emblemDraft }),
        });
        const data = await res.json();
        if (!res.ok) return api.toast?.(data.error || 'Erro ao atualizar emblema.');
        ctx.onUserUpdated(data.user);
        api.toast?.('Emblema de Criador atualizado!');
        mountProfileView(container, { ...ctx, user: data.user });
      };

      container.querySelectorAll('[data-ver-dec]').forEach((b) => {
        b.onclick = async () => {
          const res = await fetch('/api/accounts?action=review_verification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
            body: JSON.stringify({ requestId: b.dataset.verId, decision: b.dataset.verDec }),
          });
          const data = await res.json();
          if (!res.ok) return api.toast?.(data.error || 'Erro na revisão.');
          api.toast?.('Decisão registrada com sucesso.');
          mountProfileView(container, ctx);
        };
      });

      // Admin VEYRA Currency & Transfer Controls
      const setTargetSel = container.querySelector('#admSetTarget');
      const setPlayerWrap = container.querySelector('#admSetPlayerWrap');
      const setPlayerIdInp = container.querySelector('#admSetPlayerId');
      const setAmountInp = container.querySelector('#admSetAmount');
      const setReasonInp = container.querySelector('#admSetReason');
      const setConfirmBox = container.querySelector('#admSetConfirmBox');
      const setConfirmText = container.querySelector('#admSetConfirmText');
      let pendingSetPayload = null;

      if (setTargetSel && setPlayerWrap) {
        setTargetSel.onchange = () => {
          setPlayerWrap.hidden = setTargetSel.value !== 'player';
        };
      }

      const setForm = container.querySelector('#admSetVeyraForm');
      if (setForm) {
        setForm.onsubmit = (e) => {
          e.preventDefault();
          const tgt = setTargetSel.value;
          const amountRaw = String(setAmountInp.value || '').trim();
          const targetId = tgt === 'player' ? String(setPlayerIdInp.value || '').trim() : tgt;
          if (!/^\d+$/.test(amountRaw)) {
            return api.toast?.('Informe um número inteiro não negativo.');
          }
          if (tgt === 'player' && !targetId) {
            return api.toast?.('Informe o @username ou ID do jogador.');
          }
          pendingSetPayload = {
            target: tgt === 'player' ? targetId : tgt,
            targetUserId: tgt === 'player' ? targetId : undefined,
            amount: Number(amountRaw),
            reason: setReasonInp.value.trim(),
          };
          const tgtLabel = tgt === 'system'
            ? 'Reserva do Sistema'
            : (tgt === 'self' ? 'Sua Carteira (@' + user.username + ')' : targetId);
          setConfirmText.textContent = `Confirmar definição manual de ${Number(amountRaw).toLocaleString('pt-BR')} VEYRA para ${tgtLabel}?`;
          setConfirmBox.hidden = false;
        };
      }

      const setCancelBtn = container.querySelector('#admSetCancelBtn');
      if (setCancelBtn) {
        setCancelBtn.onclick = () => {
          pendingSetPayload = null;
          setConfirmBox.hidden = true;
        };
      }

      const setConfirmBtn = container.querySelector('#admSetConfirmBtn');
      if (setConfirmBtn) {
        setConfirmBtn.onclick = async () => {
          if (!pendingSetPayload) return;
          setConfirmBtn.disabled = true;
          try {
            const res = await fetch('/api/accounts?action=admin_set_veyra', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
              body: JSON.stringify(pendingSetPayload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Falha ao definir saldo VEYRA.');
            pendingSetPayload = null;
            setConfirmBox.hidden = true;
            if (data.user) ctx.onUserUpdated(data.user);
            api.toast?.('Quantidade de VEYRA atualizada e registrada no histórico!');
            mountProfileView(container, { ...ctx, user: data.user || ctx.user });
          } catch (err) {
            api.toast?.(err.message);
          } finally {
            setConfirmBtn.disabled = false;
          }
        };
      }

      const searchInp = container.querySelector('#admPlayerSearchInput');
      const searchBtn = container.querySelector('#admPlayerSearchBtn');
      const resultsBox = container.querySelector('#admPlayerResults');
      const transferRecipientInp = container.querySelector('#admTransferRecipient');
      let selectedPlayer = null;

      const runPlayerSearch = async () => {
        if (!resultsBox) return;
        const q = String(searchInp?.value || '').trim();
        resultsBox.innerHTML = '<p class="panel-note">Pesquisando jogadores…</p>';
        try {
          const qs = new URLSearchParams({ action: 'search_players', q, includeSelf: '1' });
          const res = await fetch(`/api/accounts?${qs.toString()}`, { headers: api.getAuthHeaders() });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Erro ao pesquisar jogadores.');
          const list = Array.isArray(data.players) ? data.players : [];
          if (list.length === 0) {
            resultsBox.innerHTML = '<p class="empty-msg">Nenhum jogador encontrado para esta pesquisa.</p>';
            return;
          }
          resultsBox.innerHTML = list.map((p) => `
            <button class="adm-player-item ${selectedPlayer?.id === p.id ? 'selected' : ''}" data-pick-player-id="${esc(p.id)}" data-pick-player-user="${esc(p.username)}" data-pick-player-name="${esc(p.displayName)}" type="button">
              <div class="adm-player-left">
                ${renderAvatarHtml(p, 28, false)}
                <div class="adm-player-meta">
                  <strong>${esc(p.displayName)} ${p.verified ? renderVerifiedSealSvg(13) : ''}</strong>
                  <small>@${esc(p.username)} · <code>${esc(p.id)}</code></small>
                </div>
              </div>
              <span class="badge-chip tone-cyan tabular-nums">${Number(p.veyraBalance || 0).toLocaleString('pt-BR')} V</span>
            </button>
          `).join('');
          resultsBox.querySelectorAll('[data-pick-player-id]').forEach((btn) => {
            btn.onclick = () => {
              selectedPlayer = {
                id: btn.dataset.pickPlayerId,
                username: btn.dataset.pickPlayerUser,
                displayName: btn.dataset.pickPlayerName,
              };
              if (transferRecipientInp) transferRecipientInp.value = selectedPlayer.id;
              if (setPlayerIdInp) setPlayerIdInp.value = selectedPlayer.id;
              resultsBox.querySelectorAll('.adm-player-item').forEach((el) => el.classList.remove('selected'));
              btn.classList.add('selected');
            };
          });
        } catch (err) {
          resultsBox.innerHTML = `<p class="tone-err">${esc(err.message)}</p>`;
        }
      };

      if (searchBtn) searchBtn.onclick = runPlayerSearch;
      if (searchInp) {
        let searchTimer = null;
        searchInp.oninput = () => {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(runPlayerSearch, 260);
        };
      }

      const transferForm = container.querySelector('#admTransferForm');
      const transferSourceSel = container.querySelector('#admTransferSource');
      const transferAmountInp = container.querySelector('#admTransferAmount');
      const transferNoteInp = container.querySelector('#admTransferNote');
      const transferConfirmBox = container.querySelector('#admTransferConfirmBox');
      const transferConfirmText = container.querySelector('#admTransferConfirmText');
      let pendingTransferPayload = null;

      if (transferForm) {
        transferForm.onsubmit = (e) => {
          e.preventDefault();
          const recipientVal = String(transferRecipientInp.value || '').trim();
          const amountRaw = String(transferAmountInp.value || '').trim();
          const source = transferSourceSel.value === 'system' ? 'system' : 'wallet';
          const note = String(transferNoteInp.value || '').trim();
          if (!recipientVal) return api.toast?.('Selecione ou informe o jogador destinatário.');
          if (!/^\d+$/.test(amountRaw) || Number(amountRaw) <= 0) {
            return api.toast?.('Informe uma quantidade inteira positiva de VEYRA.');
          }
          const amt = Number(amountRaw);
          const available = source === 'system' ? Number(econData.systemReserve || 0) : Number(user.veyra?.balance || 0);
          if (amt > available) {
            return api.toast?.(`Saldo insuficiente na origem selecionada (${available.toLocaleString('pt-BR')} V disponíveis).`);
          }
          pendingTransferPayload = { toUserId: recipientVal, amount: amt, source, note };
          const sourceLabel = source === 'system' ? 'Reserva do Sistema' : `Sua Carteira (@${user.username})`;
          const recLabel = selectedPlayer && selectedPlayer.id === recipientVal
            ? `${selectedPlayer.displayName} (@${selectedPlayer.username})`
            : recipientVal;
          transferConfirmText.textContent = `Confirmar transferência de ${amt.toLocaleString('pt-BR')} VEYRA de "${sourceLabel}" para "${recLabel}"?`;
          transferConfirmBox.hidden = false;
        };
      }

      const transferCancelBtn = container.querySelector('#admTransferCancelBtn');
      if (transferCancelBtn) {
        transferCancelBtn.onclick = () => {
          pendingTransferPayload = null;
          transferConfirmBox.hidden = true;
        };
      }

      const transferConfirmBtn = container.querySelector('#admTransferConfirmBtn');
      if (transferConfirmBtn) {
        transferConfirmBtn.onclick = async () => {
          if (!pendingTransferPayload) return;
          transferConfirmBtn.disabled = true;
          try {
            const res = await fetch('/api/accounts?action=admin_transfer_veyra', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
              body: JSON.stringify(pendingTransferPayload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Falha na transferência VEYRA.');
            pendingTransferPayload = null;
            transferConfirmBox.hidden = true;
            if (data.user) ctx.onUserUpdated(data.user);
            api.toast?.(`Transferência de VEYRA concluída para @${data.recipient?.username || 'jogador'}!`);
            mountProfileView(container, { ...ctx, user: data.user || ctx.user });
          } catch (err) {
            api.toast?.(err.message);
          } finally {
            transferConfirmBtn.disabled = false;
          }
        };
      }
    }

    container.querySelector('#pfPasswordForm').onsubmit = async (e) => {
      e.preventDefault();
      const res = await fetch('/api/accounts?action=update_password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
        body: JSON.stringify({
          currentPassword: container.querySelector('#pfCurPwd')?.value || '',
          newPassword: container.querySelector('#pfNewPwd').value,
        }),
      });
      const data = await res.json();
      if (!res.ok) return api.toast?.(data.error || 'Falha ao atualizar senha.');
      ctx.onUserUpdated(data.user);
      api.toast?.('Senha atualizada com segurança.');
    };

    container.querySelector('#pfLogoutAllBtn').onclick = async () => {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
        body: JSON.stringify({ action: 'logout_all' }),
      });
      api.toast?.('Todas as sessões foram encerradas.');
      ctx.onLoggedOut();
    };

    container.querySelector('#pfDeleteAccountForm').onsubmit = async (e) => {
      e.preventDefault();
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
        body: JSON.stringify({
          action: 'delete_account',
          confirmUsername: container.querySelector('#pfDelUsername').value.trim(),
          password: container.querySelector('#pfDelPwd')?.value || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) return api.toast?.(data.error || 'Não foi possível excluir a conta.');
      api.toast?.('Conta excluída permanentemente.');
      ctx.onLoggedOut();
    };
  }

  async function mountLeaderboardView(container, ctx) {
    if (!container) return;
    const { api } = ctx;
    let activeTab = container.dataset.lbTab || 'global';
    let activeRegion = container.dataset.lbRegion || 'Todas';

    const loadAndRender = async () => {
      container.dataset.lbTab = activeTab;
      container.dataset.lbRegion = activeRegion;
      let data = { entries: [], regions: REGIONS, currency: { name: 'VEYRA', code: 'VYR', symbol: 'V' } };
      try {
        const qs = new URLSearchParams({ action: 'leaderboard', tab: activeTab, region: activeRegion });
        const r = await fetch(`/api/accounts?${qs.toString()}`, { headers: api.getAuthHeaders() });
        if (r.ok) data = await r.json();
      } catch {}

      const entries = data.entries || [];
      const top3 = entries.slice(0, 3);

      container.innerHTML = `
        <div class="module-header">
          <div>
            <p class="eyebrow">RANKING GLOBAL &amp; REGIONAL · VEYRA (VYR)</p>
            <h1>Classificação</h1>
            <p class="module-sub">Posição baseada em <strong>VEYRA (V)</strong>, moeda virtual interna sem valor monetário real. Respeita configurações individuais de privacidade.</p>
          </div>
          <div class="module-actions">
            <button class="secondary-btn" data-nav-jump="profile" type="button">Meu Perfil</button>
            <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
          </div>
        </div>

        <section class="holo-panel">
          <div class="lb-toolbar">
            <div class="seg-tabs" role="tablist">
              <button class="seg-tab ${activeTab === 'global' ? 'active' : ''}" data-lb-tab="global" type="button">Top Global</button>
              <button class="seg-tab ${activeTab === 'regional' ? 'active' : ''}" data-lb-tab="regional" type="button">Top Regional</button>
            </div>
            <div class="lb-region-filter" ${activeTab === 'regional' ? '' : 'hidden'}>
              <select id="lbRegionSelect" aria-label="Filtrar por região">
                <option value="Todas" ${activeRegion === 'Todas' ? 'selected' : ''}>Todas as regiões</option>
                ${(data.regions || REGIONS).map((r) => `<option value="${esc(r)}" ${activeRegion === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </div>
          </div>

          ${top3.length > 0 ? `
            <div class="lb-podium-grid">
              ${top3.map((e) => `
                <article class="lb-podium-card rank-${e.rank} ${e.isSelf ? 'is-self' : ''}">
                  <div class="lb-rank-num">#${e.rank}</div>
                  ${renderAvatarHtml(e, 48, false)}
                  <div class="lb-podium-name">
                    <strong>${esc(e.displayName)}</strong>
                    ${renderUserBadgesHtml(e, true)}
                  </div>
                  <small>@${esc(e.username)} · ${esc(e.region)}</small>
                  <div class="lb-podium-veyra tabular-nums"><span class="vyr-sym">V</span> ${Number(e.veyraBalance || 0).toLocaleString('pt-BR')}</div>
                </article>
              `).join('')}
            </div>
          ` : '<p class="empty-msg">Nenhum participante visível neste filtro ainda.</p>'}

          <div class="lb-table-list">
            ${entries.map((e) => `
              <div class="lb-row ${e.isSelf ? 'is-self' : ''}">
                <span class="lb-row-rank tabular-nums">#${e.rank}</span>
                <div class="lb-row-user">
                  ${renderAvatarHtml(e, 34, false)}
                  <div>
                    <div class="lb-row-title">
                      <strong>${esc(e.displayName)}</strong>
                      ${renderUserBadgesHtml(e, true)}
                    </div>
                    <small>@${esc(e.username)} · ${esc(e.region)}</small>
                  </div>
                </div>
                <strong class="lb-row-bal tabular-nums"><span class="vyr-sym">V</span> ${Number(e.veyraBalance || 0).toLocaleString('pt-BR')}</strong>
              </div>
            `).join('')}
          </div>
        </section>
      `;

      container.querySelectorAll('[data-nav-jump]').forEach((b) => { b.onclick = () => api.navigate(b.dataset.navJump); });
      container.querySelectorAll('[data-nav-back]').forEach((b) => { b.onclick = () => api.navigate('central'); });
      container.querySelectorAll('[data-lb-tab]').forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.lbTab;
          loadAndRender();
        };
      });
      const sel = container.querySelector('#lbRegionSelect');
      if (sel) {
        sel.onchange = (e) => {
          activeRegion = e.target.value;
          loadAndRender();
        };
      }
    };

    await loadAndRender();
  }

  root.NexusAccountsUi = {
    REGIONS,
    processAvatarOrBannerFile,
    renderEmblemPreviewSvg,
    renderVerifiedSealSvg,
    renderUserBadgesHtml,
    renderAvatarHtml,
    renderAuthGate,
    renderOnboardingGate,
    renderTopbarAccount,
    mountProfileView,
    mountLeaderboardView,
  };
}(typeof window !== 'undefined' ? window : globalThis));
