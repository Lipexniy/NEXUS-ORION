(function (root) {
  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  let flockState = {
    overview: null,
    filter: 'all',
    search: '',
    mediaType: 'none',
    mountedKind: null,
    mountedContainer: null,
    mountedCtx: null,
  };

  async function apiJson(url, opts = {}, ctx) {
    const headers = {
      ...(ctx?.api?.getAuthHeaders ? ctx.api.getAuthHeaders() : {}),
      ...(opts.headers || {}),
    };
    const res = await fetch(url, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function renderAvatarAndBadges(author, size = 34) {
    const AccountsUi = window.NexusAccountsUi;
    const avatar = AccountsUi?.renderAvatarHtml ? AccountsUi.renderAvatarHtml(author, size, true) : '';
    const badges = AccountsUi?.renderUserBadgesHtml ? AccountsUi.renderUserBadgesHtml(author, true) : '';
    return { avatar, badges };
  }

  function renderVyntara(container, ctx) {
    const ov = flockState.overview;
    const vy = ov?.vyntara || {};
    const user = vy.user || ctx.user || {};
    const cur = vy.currency || { name: 'VEYRA', code: 'VYR', symbol: 'V' };
    const { avatar, badges } = renderAvatarAndBadges(user, 56);
    const ledger = Array.isArray(user.veyraLedger) ? user.veyraLedger.slice(0, 8) : [];
    const scConn = vy.connections?.soundcloud || {};
    const ttConn = vy.connections?.tiktok || {};
    const extCount = (user.connectedProviders?.length || 0) + (scConn.connected ? 1 : 0) + (ttConn.connected ? 1 : 0);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">VYNTARA · IDENTIDADE &amp; ECONOMIA UNIFICADA</p>
          <h1>VYNTARA Hub</h1>
          <p class="module-sub">Centro de identidade social e carteira única <strong>${esc(cur.name)} (${esc(cur.code)})</strong> conectando Perfil, FLOCK e Música.</p>
        </div>
        <div class="module-actions">
          <button class="primary-btn" id="vyGoFlockBtn" type="button">Abrir FLOCK Social</button>
          <button class="secondary-btn" id="vyGoMusicBtn" type="button">Abrir Música</button>
          <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
        </div>
      </div>

      <section class="holo-panel vyntara-hero-panel">
        <div class="vyntara-id-row">
          ${avatar}
          <div class="vyntara-id-meta">
            <div class="profile-name-line">
              <h2>${esc(user.displayName || 'Usuário NEXUS')}</h2>
              ${badges}
            </div>
            <p class="profile-handle">@${esc(user.username || 'usuario')} · ${esc(user.region || 'Global')}</p>
            <p class="panel-note">${esc(user.bio || 'Sem bio cadastrada.')}</p>
          </div>
          <div class="profile-veyra-hero tabular-nums">
            <small>SALDO UNIFICADO (${esc(cur.code)})</small>
            <strong><span class="vyr-sym">${esc(cur.symbol)}</span> ${Number(user.veyraBalance || 0).toLocaleString('pt-BR')}</strong>
            <span>Moeda única do ecossistema</span>
          </div>
        </div>
        <div class="vyntara-kpi-grid tabular-nums">
          <div class="veyra-stat-box"><small>SEGUIDORES FLOCK</small><strong>${Number(vy.followersCount || 0)}</strong></div>
          <div class="veyra-stat-box"><small>SEGUINDO</small><strong>${Number(vy.followingCount || 0)}</strong></div>
          <div class="veyra-stat-box"><small>CONEXÕES ATIVAS</small><strong>${extCount}</strong></div>
          <div class="veyra-stat-box"><small>SOUNDCLOUD / TIKTOK</small><strong>${scConn.connected ? 'SC OK' : 'SC —'} · ${ttConn.connected ? 'TT OK' : 'TT —'}</strong></div>
        </div>
      </section>

      <div class="split-2">
        <section class="holo-panel">
          <div class="panel-head-row">
            <h3>Conexões do Ecossistema</h3>
            <button class="text-link" id="vyGoProfileBtn" type="button">Gerenciar Perfil →</button>
          </div>
          <div class="list-stack">
            <div class="archive-item">
              <div class="panel-head-row">
                <strong>SoundCloud</strong>
                <span class="badge-chip ${scConn.connected ? 'tone-ok' : 'tone-muted'}">${scConn.connected ? `@${esc(scConn.username)}` : 'Não conectado'}</span>
              </div>
              <button class="secondary-btn btn-xs" id="vyConnScBtn" type="button">Gerenciar em Música</button>
            </div>
            <div class="archive-item">
              <div class="panel-head-row">
                <strong>TikTok</strong>
                <span class="badge-chip ${ttConn.connected ? 'tone-ok' : 'tone-muted'}">${ttConn.connected ? esc(ttConn.displayName) : 'Não conectado'}</span>
              </div>
              <button class="secondary-btn btn-xs" id="vyConnTtBtn" type="button">Gerenciar no FLOCK</button>
            </div>
            <div class="archive-item">
              <div class="panel-head-row">
                <strong>Login OAuth NEXUS (Google / GitHub / Discord)</strong>
                <span class="badge-chip tone-cyan">${(user.connectedProviders || []).length} ativo(s)</span>
              </div>
              <p class="panel-note">${(user.connectedProviders || []).join(', ') || 'Autenticação local ativa'}</p>
            </div>
          </div>
        </section>

        <section class="holo-panel">
          <div class="panel-head-row">
            <h3>Extrato VEYRA (${esc(cur.code)})</h3>
            <button class="text-link" id="vyGoLeaderboardBtn" type="button">Classificação →</button>
          </div>
          <div class="list-stack tabular-nums">
            ${ledger.map((tx) => `
              <div class="lb-row">
                <div>
                  <strong>${esc(tx.reason || 'Movimentação')}</strong>
                  <small class="tone-muted" style="display:block">${new Date(tx.at).toLocaleString('pt-BR')}</small>
                </div>
                <strong class="${Number(tx.delta) >= 0 ? 'tone-ok' : 'tone-err'}">${Number(tx.delta) >= 0 ? '+' : ''}${Number(tx.delta)} ${esc(cur.code)}</strong>
              </div>
            `).join('') || '<p class="empty-msg">Nenhuma movimentação VEYRA recente.</p>'}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-nav-back]').forEach((b) => { b.onclick = () => ctx.navigate('central'); });
    container.querySelector('#vyGoFlockBtn')?.addEventListener('click', () => ctx.navigate('flock'));
    container.querySelector('#vyGoMusicBtn')?.addEventListener('click', () => ctx.navigate('music'));
    container.querySelector('#vyConnScBtn')?.addEventListener('click', () => ctx.navigate('music'));
    container.querySelector('#vyConnTtBtn')?.addEventListener('click', () => ctx.navigate('flock'));
    container.querySelector('#vyGoProfileBtn')?.addEventListener('click', () => ctx.navigate('profile'));
    container.querySelector('#vyGoLeaderboardBtn')?.addEventListener('click', () => ctx.navigate('leaderboard'));
  }

  function renderPostMedia(post) {
    const mediaTitle = post.mediaMeta?.title || post.mediaTitle || '';
    const mediaAuthor = post.mediaMeta?.author || post.mediaAuthor || '';
    if (post.mediaType === 'soundcloud' && post.mediaUrl) {
      return `
        <div class="flock-media-box">
          <iframe
            class="music-sc-iframe"
            title="${esc(mediaTitle || 'SoundCloud')}"
            allow="autoplay"
            src="https://w.soundcloud.com/player/?url=${encodeURIComponent(post.mediaUrl)}&color=%232ac8ff&auto_play=false&show_teaser=false">
          </iframe>
        </div>
      `;
    }
    if (post.mediaType === 'tiktok' && post.mediaUrl) {
      const m = String(post.mediaUrl).match(/\/video\/(\d+)/);
      const vid = m ? m[1] : '';
      return `
        <div class="flock-media-box flock-tiktok-box">
          ${vid ? `<iframe class="flock-tt-iframe" title="${esc(mediaTitle || 'TikTok')}" src="https://www.tiktok.com/embed/v2/${esc(vid)}" allowfullscreen></iframe>` : ''}
          <div class="panel-head-row" style="margin-top:6px">
            <div>
              <strong>${esc(mediaTitle || 'Vídeo TikTok')}</strong>
              ${mediaAuthor ? `<small class="tone-muted"> · @${esc(mediaAuthor)}</small>` : ''}
            </div>
            <a class="text-link" href="${esc(post.mediaUrl)}" target="_blank" rel="noopener noreferrer">Abrir no TikTok ↗</a>
          </div>
        </div>
      `;
    }
    return '';
  }

  function renderFlock(container, ctx) {
    const ov = flockState.overview || {
      tiktok: { oauthConfigured: false, connected: false, redirectUri: '' },
      feed: [],
      sharedActivity: [],
      reports: [],
    };
    const tt = ov.tiktok || {};
    const isCreator = Boolean(ctx.user?.isCreator && ctx.user?.verified);

    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">FLOCK · FEED SOCIAL, MÚSICA &amp; TIKTOK</p>
          <h1>FLOCK Social</h1>
          <p class="module-sub">Compartilhe atualizações, faixas do SoundCloud e vídeos oficiais do TikTok com a comunidade NEXUS.</p>
        </div>
        <div class="module-actions">
          <button class="secondary-btn" id="flGoVyntaraBtn" type="button">Abrir VYNTARA Hub</button>
          <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
        </div>
      </div>

      <div class="split-2">
        <section class="holo-panel">
          <h3>Nova Publicação no FLOCK</h3>
          <textarea id="flPostText" rows="3" maxlength="1000" placeholder="O que você está criando, programando ou ouvindo agora?"></textarea>
          <div class="form-grid" style="margin-top:8px">
            <label>Mídia Oficial Opcional
              <select id="flMediaType">
                <option value="none" ${flockState.mediaType === 'none' ? 'selected' : ''}>Somente texto</option>
                <option value="soundcloud" ${flockState.mediaType === 'soundcloud' ? 'selected' : ''}>Faixa / Playlist SoundCloud</option>
                <option value="tiktok" ${flockState.mediaType === 'tiktok' ? 'selected' : ''}>Vídeo oficial TikTok</option>
              </select>
            </label>
            <label>URL Oficial (SoundCloud ou TikTok)
              <input id="flMediaUrl" type="url" placeholder="https://..." ${flockState.mediaType === 'none' ? 'disabled' : ''}>
            </label>
          </div>
          <div class="panel-actions">
            <button class="primary-btn" id="flPublishBtn" type="button">Publicar no FLOCK</button>
          </div>
        </section>

        <section class="holo-panel">
          <div class="panel-head-row">
            <h3>Conexão TikTok OAuth v2</h3>
            <span class="badge-chip ${tt.connected ? 'tone-ok' : (tt.oauthConfigured ? 'tone-cyan' : 'tone-warn')}">
              ${tt.connected ? 'Conectado' : (tt.oauthConfigured ? 'OAuth Pronto' : 'OAuth Pendente')}
            </span>
          </div>
          <p class="panel-note">
            ${tt.connected
              ? `Conta conectada: <strong>${esc(tt.profile?.displayName || 'TikTok')}</strong>.`
              : 'Incorporação pública de vídeos TikTok funciona com URLs oficiais tiktok.com. Login de conta depende de TIKTOK_CLIENT_KEY/SECRET.'}
          </p>
          ${!tt.oauthConfigured && tt.redirectUri ? `<p class="panel-note">Callback OAuth: <code>${esc(tt.redirectUri)}</code></p>` : ''}
          <div class="panel-actions">
            ${tt.connected
              ? `<button class="danger-btn btn-xs" id="flDisconnectTtBtn" type="button">Desconectar TikTok</button>`
              : `<button class="primary-btn btn-xs" id="flConnectTtBtn" type="button">Conectar TikTok</button>`}
            <button class="secondary-btn btn-xs" id="flRefreshBtn" type="button">Atualizar Feed</button>
          </div>
          ${(ov.sharedActivity || []).length ? `
            <div style="margin-top:10px;border-top:1px solid var(--line-soft);padding-top:8px">
              <small class="tone-cyan">♫ Ouvindo agora na comunidade:</small>
              <div class="panel-note">${ov.sharedActivity.slice(0, 3).map((a) => {
                const trk = a.currentTrack || a.track || {};
                return `${esc(a.displayName)}: ${esc(trk.title || 'Faixa SoundCloud')}`;
              }).join(' · ')}</div>
            </div>
          ` : ''}
        </section>
      </div>

      <section class="holo-panel" style="margin-top:14px">
        <div class="flock-toolbar">
          <div class="seg-tabs" role="tablist">
            <button class="seg-tab ${flockState.filter === 'all' ? 'active' : ''}" data-fl-filter="all" type="button">Todos</button>
            <button class="seg-tab ${flockState.filter === 'following' ? 'active' : ''}" data-fl-filter="following" type="button">Seguindo</button>
            <button class="seg-tab ${flockState.filter === 'music' ? 'active' : ''}" data-fl-filter="music" type="button">Música</button>
            <button class="seg-tab ${flockState.filter === 'tiktok' ? 'active' : ''}" data-fl-filter="tiktok" type="button">TikTok</button>
            ${isCreator ? `<button class="seg-tab ${flockState.filter === 'moderation' ? 'active' : ''}" data-fl-filter="moderation" type="button">Moderação (${(ov.reports || []).length})</button>` : ''}
          </div>
          <input id="flSearchInput" type="search" value="${esc(flockState.search)}" placeholder="Buscar no FLOCK…">
        </div>

        ${flockState.filter === 'moderation' && isCreator ? `
          <div class="list-stack">
            ${(ov.reports || []).map((rep) => `
              <div class="archive-item">
                <div class="panel-head-row">
                  <strong>Denúncia (${esc(rep.status)}) · Post ${esc(rep.postId)}</strong>
                  <span class="tabular-nums tone-muted">${new Date(rep.createdAt).toLocaleString('pt-BR')}</span>
                </div>
                <p class="panel-note">Motivo: ${esc(rep.reason || 'Não informado')}</p>
                <div class="inline-btns">
                  <button class="secondary-btn btn-xs" data-mod-dismiss="${esc(rep.postId)}" type="button">Ignorar Denúncia</button>
                  <button class="danger-btn btn-xs" data-mod-remove="${esc(rep.postId)}" type="button">Remover Publicação</button>
                </div>
              </div>
            `).join('') || '<p class="empty-msg">Nenhuma denúncia pendente.</p>'}
          </div>
        ` : `
          <div class="flock-feed-list">
            ${(ov.feed || []).map((post) => {
              const { avatar, badges } = renderAvatarAndBadges(post.author, 36);
              const isSelf = post.authorId === ctx.user?.id;
              return `
                <article class="flock-post-card">
                  <div class="flock-post-head">
                    <div class="flock-author-wrap">
                      ${avatar}
                      <div>
                        <div class="lb-row-title">
                          <strong>${esc(post.author?.displayName || 'Usuário')}</strong>
                          ${badges}
                        </div>
                        <small class="tone-muted tabular-nums">@${esc(post.author?.username || 'usuario')} · ${new Date(post.createdAt).toLocaleString('pt-BR')}</small>
                      </div>
                    </div>
                    <div class="inline-btns">
                      ${!isSelf ? `<button class="secondary-btn btn-xs" data-fl-follow="${esc(post.authorId)}" type="button">${post.author?.following ? 'Seguindo' : '＋ Seguir'}</button>` : ''}
                      ${!isSelf ? `<button class="secondary-btn btn-xs" data-fl-block="${esc(post.authorId)}" type="button">Bloquear</button>` : ''}
                    </div>
                  </div>
                  ${post.text ? `<p class="flock-post-text">${esc(post.text).replace(/\n/g, '<br>')}</p>` : ''}
                  ${renderPostMedia(post)}
                  <div class="flock-post-actions tabular-nums">
                    <button class="secondary-btn btn-xs ${post.likedByMe ? 'active' : ''}" data-fl-like="${esc(post.id)}" type="button">♥ ${Number(post.likesCount || 0)}</button>
                    <span class="tone-muted">${(post.comments || []).length} comentário(s)</span>
                    ${!isSelf ? `<button class="text-link" data-fl-report="${esc(post.id)}" type="button">Denunciar</button>` : ''}
                    ${(isSelf || isCreator) ? `<button class="text-link tone-err" data-fl-del="${esc(post.id)}" type="button">Excluir</button>` : ''}
                  </div>
                  <div class="flock-comments-box">
                    ${(post.comments || []).map((c) => `
                      <div class="flock-comment-row">
                        <strong>@${esc(c.authorUsername || c.author?.username || 'usuario')}</strong>
                        <span>${esc(c.text)}</span>
                      </div>
                    `).join('')}
                    <form class="flock-comment-form" data-fl-cform="${esc(post.id)}">
                      <input type="text" maxlength="400" placeholder="Escrever comentário…" aria-label="Comentar publicação">
                      <button class="secondary-btn btn-xs" type="submit">Comentar</button>
                    </form>
                  </div>
                </article>
              `;
            }).join('') || '<p class="empty-msg">Nenhuma publicação encontrada neste filtro. Seja o primeiro a publicar!</p>'}
          </div>
        `}
      </section>
    `;

    container.querySelectorAll('[data-nav-back]').forEach((b) => { b.onclick = () => ctx.navigate('central'); });
    container.querySelector('#flGoVyntaraBtn')?.addEventListener('click', () => ctx.navigate('vyntara'));
    container.querySelector('#flRefreshBtn')?.addEventListener('click', () => loadAndRender('flock', container, ctx));

    const mediaSel = container.querySelector('#flMediaType');
    const mediaInput = container.querySelector('#flMediaUrl');
    if (mediaSel && mediaInput) {
      mediaSel.onchange = () => {
        flockState.mediaType = mediaSel.value;
        mediaInput.disabled = mediaSel.value === 'none';
      };
    }

    container.querySelector('#flPublishBtn')?.addEventListener('click', async () => {
      const text = container.querySelector('#flPostText')?.value.trim();
      const mediaType = container.querySelector('#flMediaType')?.value || 'none';
      const mediaUrl = container.querySelector('#flMediaUrl')?.value.trim() || '';
      if (!text && mediaType === 'none') return ctx.api.toast('Escreva algo ou anexe um link oficial.');
      try {
        await apiJson('/api/flock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create_post', text, mediaType, mediaUrl }),
        }, ctx);
        flockState.mediaType = 'none';
        ctx.api.toast('Publicação enviada ao FLOCK!');
        loadAndRender('flock', container, ctx);
      } catch (err) {
        ctx.api.toast(err.message);
      }
    });

    container.querySelector('#flConnectTtBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/flock?action=tiktok_oauth_url', {}, ctx);
        const win = window.open(data.url, 'nexus_tt_oauth', 'width=540,height=680,resizable=yes,scrollbars=yes');
        if (!win) window.location.assign(data.url);
      } catch (err) {
        ctx.api.toast(err.message);
      }
    });

    container.querySelector('#flDisconnectTtBtn')?.addEventListener('click', async () => {
      try {
        await apiJson('/api/flock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'disconnect_tiktok' }),
        }, ctx);
        ctx.api.toast('TikTok desconectado.');
        loadAndRender('flock', container, ctx);
      } catch (err) {
        ctx.api.toast(err.message);
      }
    });

    container.querySelectorAll('[data-fl-filter]').forEach((b) => {
      b.onclick = () => {
        flockState.filter = b.dataset.flFilter;
        loadAndRender('flock', container, ctx);
      };
    });

    const searchInput = container.querySelector('#flSearchInput');
    if (searchInput) {
      searchInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          flockState.search = searchInput.value;
          loadAndRender('flock', container, ctx);
        }
      };
    }

    container.querySelectorAll('[data-fl-like]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle_like', postId: b.dataset.flLike }),
          }, ctx);
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-fl-follow]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle_follow', targetUserId: b.dataset.flFollow }),
          }, ctx);
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-fl-block]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle_block', blockedId: b.dataset.flBlock }),
          }, ctx);
          ctx.api.toast('Usuário bloqueado no FLOCK.');
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-fl-report]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'report_post', postId: b.dataset.flReport, reason: 'Conteúdo impróprio' }),
          }, ctx);
          ctx.api.toast('Denúncia registrada para moderação.');
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-fl-del]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'delete_post', postId: b.dataset.flDel }),
          }, ctx);
          ctx.api.toast('Publicação removida.');
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-fl-cform]').forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const inp = form.querySelector('input');
        const text = inp?.value.trim();
        if (!text) return;
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'add_comment', postId: form.dataset.flCform, text }),
          }, ctx);
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-mod-dismiss]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'moderate_post', postId: b.dataset.modDismiss, decision: 'dismiss' }),
          }, ctx);
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-mod-remove]').forEach((b) => {
      b.onclick = async () => {
        try {
          await apiJson('/api/flock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'moderate_post', postId: b.dataset.modRemove, decision: 'remove' }),
          }, ctx);
          loadAndRender('flock', container, ctx);
        } catch (err) {
          ctx.api.toast(err.message);
        }
      };
    });
  }

  async function loadAndRender(kind, container, ctx) {
    try {
      const qs = new URLSearchParams({
        action: 'overview',
        filter: flockState.filter === 'moderation' ? 'all' : flockState.filter,
        q: flockState.search || '',
      });
      const data = await apiJson(`/api/flock?${qs.toString()}`, {}, ctx);
      flockState.overview = data;
      if (kind === 'vyntara') renderVyntara(container, ctx);
      else renderFlock(container, ctx);
    } catch (err) {
      ctx?.api?.toast?.(err.message);
    }
  }

  function mountVyntaraView(container, ctx) {
    if (!container) return;
    flockState.mountedKind = 'vyntara';
    flockState.mountedContainer = container;
    flockState.mountedCtx = ctx;
    renderVyntara(container, ctx);
    loadAndRender('vyntara', container, ctx);
  }

  function mountFlockView(container, ctx) {
    if (!container) return;
    flockState.mountedKind = 'flock';
    flockState.mountedContainer = container;
    flockState.mountedCtx = ctx;
    renderFlock(container, ctx);
    loadAndRender('flock', container, ctx);
  }

  function refreshActive() {
    if (flockState.mountedContainer && flockState.mountedCtx && flockState.mountedKind) {
      loadAndRender(flockState.mountedKind, flockState.mountedContainer, flockState.mountedCtx);
    }
  }

  root.NexusFlockUi = { mountVyntaraView, mountFlockView, refreshActive };
}(typeof window !== 'undefined' ? window : this));
