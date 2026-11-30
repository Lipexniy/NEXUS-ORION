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
    return `
      <span class="nx-avatar" style="width:${size}px;height:${size}px">
        ${user?.avatar ? `<img src="${esc(user.avatar)}" alt="${esc(user.displayName || 'Avatar')}">` : `<span>${initials}</span>`}
        ${dot}
      </span>
    `;
  }

  async function processAvatarOrBannerFile(file, maxSide = 900) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      throw new Error('Use imagens PNG, JPG ou WebP.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Imagem acima do limite de 5 MB.');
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
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }

  function renderAuthGate(container, authData, handlers) {
    if (!container) return;
    const needsAccessCode = Boolean(authData.required && !authData.authenticated);
    const providers = authData.oauthProviders || {};
    const redirectUris = authData.redirectUris || {};
    let mode = container.dataset.authMode === 'register' ? 'register' : 'login';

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
              <input id="loginIdentifier" type="text" autocomplete="username" placeholder="ex.: nome@email.com ou @usuario" required>
              <label for="loginPassword">Senha</label>
              <input id="loginPassword" type="password" autocomplete="current-password" placeholder="Sua senha" required>
              <details class="creator-passcode-details" open>
                <summary>Verificação de 2 Celulares (2FA)</summary>
                <label for="loginPhone1">PIN Celular 1
                  <input id="loginPhone1" type="password" maxlength="6" placeholder="PIN do dispositivo 1">
                </label>
                <label for="loginPhone2">PIN Celular 2
                  <input id="loginPhone2" type="password" maxlength="6" placeholder="PIN do dispositivo 2">
                </label>
              </details>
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
        </section>
      `;

      container.querySelectorAll('[data-auth-tab]').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.authTab;
          container.dataset.authMode = mode;
          draw();
        };
      });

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
        loginForm.onsubmit = async (e) => {
          e.preventDefault();
          const errEl = container.querySelector('#authError');
          errEl.textContent = '';
          try {
            await handlers.loginLocal({
              identifier: container.querySelector('#loginIdentifier').value.trim(),
              password: container.querySelector('#loginPassword').value,
              phoneCode1: container.querySelector('#loginPhone1')?.value || '',
              phoneCode2: container.querySelector('#loginPhone2')?.value || '',
            });
          } catch (err) {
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
      mountEl.innerHTML = `<button class="secondary-btn btn-xs" id="topbarLoginOpenBtn" type="button">Entrar</button>`;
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
    try {
      const r = await fetch('/api/accounts?action=verifications', { headers: api.getAuthHeaders() });
      if (r.ok) verData = await r.json();
    } catch {}

    let bannerState = {
      url: user.banner?.url || '',
      posX: Number(user.banner?.posX ?? 50),
      posY: Number(user.banner?.posY ?? 50),
      scale: Number(user.banner?.scale ?? 100),
    };
    let avatarData = user.avatar || '';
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
            ? `<img id="profileBannerImg" src="${esc(bannerState.url)}" alt="Banner do perfil" style="object-position:${bannerState.posX}% ${bannerState.posY}%;transform:scale(${bannerState.scale / 100})">`
            : '<div class="profile-banner-default"></div>'}
          <div class="profile-banner-actions">
            <label class="secondary-btn btn-xs file-btn">Alterar Capa
              <input id="profileBannerInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
            </label>
            ${bannerState.url ? '<button class="secondary-btn btn-xs" id="profileBannerClearBtn" type="button">Remover</button>' : ''}
          </div>
        </div>

        <div class="profile-identity-row">
          <div class="profile-avatar-stack">
            <div id="profileHeroAvatarWrap">${renderAvatarHtml({ ...user, avatar: avatarData }, 88, true)}</div>
            <label class="secondary-btn btn-xs file-btn">Foto
              <input id="profileAvatarInput" type="file" accept="image/png,image/jpeg,image/webp" hidden>
            </label>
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
          <h3>Editar Perfil &amp; Enquadramento de Capa</h3>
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
                <input id="pfCropScale" type="range" min="100" max="220" value="${bannerState.scale}">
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
              : (user.veyra?.ledger || []).slice(0, 8).map((tx) => `
                <div class="check-row">
                  <span>${esc(tx.reason)}</span>
                  <strong class="tone-ok tabular-nums">+${tx.amount} V</strong>
                </div>
              `).join('')}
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

    const refreshBannerPreview = () => {
      const stage = container.querySelector('#profileBannerStage');
      if (!stage) return;
      let img = stage.querySelector('#profileBannerImg');
      if (bannerState.url) {
        if (!img) {
          stage.querySelector('.profile-banner-default')?.remove();
          img = document.createElement('img');
          img.id = 'profileBannerImg';
          img.alt = 'Banner do perfil';
          stage.prepend(img);
        }
        img.src = bannerState.url;
        img.style.objectPosition = `${bannerState.posX}% ${bannerState.posY}%`;
        img.style.transform = `scale(${bannerState.scale / 100})`;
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
      };
    });

    container.querySelector('#profileBannerInput').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        bannerState.url = await processAvatarOrBannerFile(file, 1280);
        refreshBannerPreview();
        api.toast?.('Capa carregada. Clique em "Salvar Alterações de Perfil" para gravar.');
      } catch (err) {
        api.toast?.(err.message);
      }
      e.target.value = '';
    };
    const clearBanBtn = container.querySelector('#profileBannerClearBtn');
    if (clearBanBtn) {
      clearBanBtn.onclick = () => {
        bannerState.url = '';
        container.querySelector('#profileBannerImg')?.remove();
      };
    }

    container.querySelector('#profileAvatarInput').onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        avatarData = await processAvatarOrBannerFile(file, 520);
        container.querySelector('#profileHeroAvatarWrap').innerHTML = renderAvatarHtml({ ...user, avatar: avatarData }, 88, true);
        api.toast?.('Foto preparada. Clique em "Salvar Alterações de Perfil" para aplicar.');
      } catch (err) {
        api.toast?.(err.message);
      }
      e.target.value = '';
    };

    container.querySelector('#profileEditForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/accounts?action=update_profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...api.getAuthHeaders() },
          body: JSON.stringify({
            displayName: container.querySelector('#pfDisplayName').value.trim(),
            username: container.querySelector('#pfUsername').value.trim(),
            region: container.querySelector('#pfRegion').value,
            bio: container.querySelector('#pfBio').value,
            status: {
              state: container.querySelector('#pfStatusState').value,
              text: container.querySelector('#pfStatusText').value.trim(),
            },
            avatar: avatarData,
            banner: bannerState,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Falha ao salvar perfil.');
        ctx.onUserUpdated(data.user);
        api.toast?.('Perfil atualizado com sucesso!');
        mountProfileView(container, { ...ctx, user: data.user });
      } catch (err) {
        api.toast?.(err.message);
      }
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
