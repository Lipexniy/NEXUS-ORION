/**
 * FLOCK DISCORD UI — servidores, canais, chat, membros e loja de decorações.
 * Substitui a antiga FLOCK Social (feed/TikTok) mantendo a mesma entrada de menu.
 */
(function () {
  const STYLE_ID = 'flockDiscordStyles';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fd-wrap{display:grid;grid-template-columns:76px 220px 1fr 200px;height:calc(100vh - 190px);min-height:520px;border:1px solid var(--line,#243046);border-radius:16px;overflow:hidden;background:#0b1018}
      .fd-rail{background:#070b12;display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px 8px;overflow-y:auto}
      .fd-guild{width:48px;height:48px;border-radius:14px;border:1px solid #1e2a3d;background:#111a26;color:#dbe7ff;font-size:20px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:.15s}
      .fd-guild:hover{transform:translateY(-1px);border-color:#3b82f6}
      .fd-guild.active{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.28)}
      .fd-add{width:48px;height:48px;border-radius:14px;border:1px dashed #2b3a52;background:transparent;color:#7dd3fc;font-size:22px;cursor:pointer}
      .fd-cols{background:#0d1420;border-right:1px solid #1b2536;display:flex;flex-direction:column;min-width:0}
      .fd-head{padding:12px 14px;border-bottom:1px solid #1b2536;font-weight:600;font-size:13px;color:#e6f0ff;display:flex;align-items:center;justify-content:space-between;gap:8px}
      .fd-channels{overflow-y:auto;padding:8px;flex:1}
      .fd-chan{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;color:#a9bad4;cursor:pointer;font-size:13px;border:0;background:transparent;width:100%;text-align:left}
      .fd-chan:hover{background:#16202f;color:#e6f0ff}
      .fd-chan.active{background:#1b2a3f;color:#fff}
      .fd-main{display:flex;flex-direction:column;min-width:0;background:#0b1018}
      .fd-topic{padding:10px 16px;border-bottom:1px solid #1b2536;color:#8ea3c0;font-size:12px}
      .fd-msgs{flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
      .fd-msg{display:flex;gap:10px}
      .fd-av{width:34px;height:34px;border-radius:50%;background:#1f2c40;display:flex;align-items:center;justify-content:center;font-size:13px;color:#9ec5ff;flex:0 0 auto;overflow:hidden}
      .fd-av img{width:100%;height:100%;object-fit:cover}
      .fd-body{min-width:0}
      .fd-author{font-size:12.5px;color:#e6f0ff;font-weight:600;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
      .fd-tag{font-size:9.5px;padding:1px 5px;border-radius:4px;background:#1e3a8a;color:#bfdbfe}
      .fd-time{font-size:10.5px;color:#5f718a;font-weight:400}
      .fd-text{font-size:13.5px;color:#c7d6ea;white-space:pre-wrap;word-break:break-word;margin-top:2px}
      .fd-react{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
      .fd-pill{border:1px solid #24344a;background:#111a26;color:#9fb4d0;border-radius:999px;padding:2px 8px;font-size:11px;cursor:pointer}
      .fd-pill.mine{border-color:#38bdf8;color:#e0f2fe;background:#0c2740}
      .fd-composer{display:flex;gap:8px;padding:12px;border-top:1px solid #1b2536}
      .fd-composer input{flex:1;background:#111a26;border:1px solid #24344a;border-radius:10px;padding:11px 12px;color:#e6f0ff;font-size:13.5px}
      .fd-send{background:#2563eb;color:#fff;border:0;border-radius:10px;padding:0 16px;font-weight:600;cursor:pointer}
      .fd-members{background:#0d1420;border-left:1px solid #1b2536;overflow-y:auto;padding:12px}
      .fd-mtitle{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6d829f;margin:4px 0 10px}
      .fd-member{display:flex;align-items:center;gap:8px;padding:6px 4px;font-size:12.5px;color:#b8c9de}
      .fd-dot{width:8px;height:8px;border-radius:50%;background:#22c55e}
      .fd-shopbtn{margin-top:10px;width:100%;background:#a855f7;border:0;color:#fff;border-radius:10px;padding:9px;font-weight:600;cursor:pointer}
      .fd-modal{position:fixed;inset:0;background:rgba(3,7,14,.78);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}
      .fd-card{background:#0d1420;border:1px solid #24344a;border-radius:16px;max-width:760px;width:100%;max-height:82vh;overflow:auto;padding:18px}
      .fd-shopgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-top:12px}
      .fd-item{border:1px solid #24344a;border-radius:12px;padding:12px;background:#111a26}
      .fd-swatch{height:38px;border-radius:8px;margin-bottom:8px}
      .fd-buy{width:100%;margin-top:8px;border:0;border-radius:8px;padding:8px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer}
      .fd-buy[disabled]{background:#1f2b3d;color:#6d829f;cursor:default}
      .fd-empty{color:#6d829f;font-size:13px;text-align:center;padding:26px}
      @media (max-width:900px){.fd-wrap{grid-template-columns:64px 1fr;height:auto}.fd-members{display:none}.fd-cols{display:none}.fd-wrap.mobile-channels .fd-cols{display:flex}}
    `;
    document.head.appendChild(style);
  }

  function api(container, ctx) {
    const base = '/api/flock-guilds';
    const auth = ctx && ctx.api && ctx.api.getAuthHeaders ? ctx.api.getAuthHeaders() : {};
    return {
      get: async (params) => {
        const qs = new URLSearchParams(params).toString();
        const res = await fetch(`${base}?${qs}`, { credentials: 'same-origin', headers: auth });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Falha ao carregar a FLOCK.');
        return data;
      },
      post: async (body) => {
        const res = await fetch(base, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', ...auth },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Falha na operação.');
        return data;
      },
    };
  }

  function mountFlockView(container, ctx = {}) {
    if (!container) return;
    injectStyles();
    const client = api(container, ctx);
    const state = { overview: null, guildId: '', channelId: '', data: null, loading: true, error: '' };
    const toast = (m) => (ctx.api && ctx.api.toast ? ctx.api.toast(m) : null);

    container.innerHTML = '<div class="fd-empty">Carregando FLOCK…</div>';

    async function loadOverview() {
      state.loading = true;
      state.error = '';
      render();
      try {
        state.overview = await client.get({ action: 'overview' });
        const guilds = state.overview.myGuilds.length ? state.overview.myGuilds : state.overview.guilds;
        if (!state.guildId && guilds.length) {
          state.guildId = guilds[0].id;
          state.channelId = guilds[0].channels[0] ? guilds[0].channels[0].id : '';
        }
      } catch (err) {
        state.error = err.message;
      }
      state.loading = false;
      render();
      if (state.guildId && state.channelId) loadChannel();
    }

    async function loadChannel() {
      if (!state.guildId || !state.channelId) return;
      try {
        state.data = await client.get({ action: 'channel', guildId: state.guildId, channelId: state.channelId });
      } catch (err) {
        toast(err.message);
      }
      render();
    }

    function activeGuild() {
      if (!state.overview) return null;
      return state.overview.guilds.find((g) => g.id === state.guildId) || null;
    }

    function fmtTime(ts) {
      try {
        return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      } catch {
        return '';
      }
    }

    function openShop() {
      const items = (state.overview && state.overview.shop) || [];
      const modal = document.createElement('div');
      modal.className = 'fd-modal';
      modal.innerHTML = `
        <div class="fd-card">
          <div class="fd-head" style="border:0;padding:0">
            <span>Loja da FLOCK · Decorações</span>
            <span style="color:#facc15;font-size:12px">Saldo: ${Number(state.overview.balance || 0)} V</span>
          </div>
          <div class="fd-shopgrid">
            ${items.map((i) => `
              <div class="fd-item">
                <div class="fd-swatch" style="background:linear-gradient(90deg,${esc((i.colors || ['#38bdf8']).join(','))})"></div>
                <strong style="font-size:13px;color:#e6f0ff">${esc(i.name)}</strong>
                <p style="font-size:11.5px;color:#8ea3c0;margin:6px 0">${esc(i.desc)}</p>
                <button class="fd-buy" data-item="${esc(i.id)}" ${i.owned ? 'disabled' : ''}>${i.owned ? 'Adquirido' : `${i.price} V`}</button>
              </div>`).join('')}
          </div>
          <button class="fd-buy" data-close="1" style="background:#1f2b3d;margin-top:14px">Fechar</button>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', async (e) => {
        if (e.target === modal || e.target.dataset.close) return modal.remove();
        const itemId = e.target.dataset.item;
        if (!itemId) return;
        try {
          const r = await client.post({ action: 'purchase', itemId });
          toast(r.purchase.alreadyOwned ? 'Você já possui este item.' : `Comprado: ${r.purchase.item.name}`);
          modal.remove();
          loadOverview();
        } catch (err) {
          toast(err.message);
        }
      });
    }

    async function sendMessage(text) {
      if (!text.trim() || !state.guildId || !state.channelId) return;
      try {
        await client.post({ action: 'send_message', guildId: state.guildId, channelId: state.channelId, text });
        await loadChannel();
        const box = container.querySelector('#fdInput');
        if (box) box.value = '';
        const msgs = container.querySelector('.fd-msgs');
        if (msgs) msgs.scrollTop = msgs.scrollHeight;
      } catch (err) {
        toast(err.message);
      }
    }

    function render() {
      if (state.loading) {
        container.innerHTML = '<div class="fd-empty">Carregando FLOCK…</div>';
        return;
      }
      if (state.error) {
        container.innerHTML = `<div class="fd-empty">${esc(state.error)}<br><button class="fd-buy" data-retry="1" style="max-width:180px;margin:14px auto 0">Tentar novamente</button></div>`;
        const btn = container.querySelector('[data-retry]');
        if (btn) btn.onclick = loadOverview;
        return;
      }
      const ov = state.overview || { guilds: [], myGuilds: [], shop: [], balance: 0 };
      const guild = activeGuild();
      const data = state.data && state.data.guild && state.data.guild.id === state.guildId ? state.data : null;
      const channels = guild ? guild.channels : [];
      const messages = data ? data.messages : [];
      const members = data ? data.members : [];

      container.innerHTML = `
        <div class="fd-wrap">
          <div class="fd-rail">
            ${ov.guilds.map((g) => `<button class="fd-guild ${g.id === state.guildId ? 'active' : ''}" data-guild="${esc(g.id)}" title="${esc(g.name)}">${esc(g.icon)}</button>`).join('')}
            <button class="fd-add" data-new-guild="1" title="Criar servidor">+</button>
          </div>
          <div class="fd-cols">
            <div class="fd-head"><span>${esc(guild ? guild.name : 'FLOCK')}</span><button class="fd-chan" data-new-channel="1" style="width:auto;padding:2px 6px" title="Criar canal">+</button></div>
            <div class="fd-channels">
              ${channels.map((c) => `<button class="fd-chan ${c.id === state.channelId ? 'active' : ''}" data-channel="${esc(c.id)}"># ${esc(c.name)}</button>`).join('') || '<div class="fd-empty">Sem canais</div>'}
            </div>
          </div>
          <div class="fd-main">
            <div class="fd-topic">${esc(data && data.channel ? `# ${data.channel.name} — ${data.channel.topic || 'sem tópico'}` : 'Selecione um canal')}</div>
            <div class="fd-msgs">
              ${messages.map((m) => `
                <div class="fd-msg">
                  <div class="fd-av">${m.authorName ? esc(String(m.authorName).slice(0, 2).toUpperCase()) : '?'}</div>
                  <div class="fd-body">
                    <div class="fd-author">${esc(m.authorName)}<span class="fd-time">${fmtTime(m.createdAt)}</span>${m.canDelete ? '<button class="fd-pill" data-del="' + esc(m.id) + '">apagar</button>' : ''}</div>
                    <div class="fd-text">${esc(m.text)}</div>
                    <div class="fd-react">
                      ${m.reactions.map((r) => `<button class="fd-pill ${r.mine ? 'mine' : ''}" data-react="${esc(m.id)}" data-emoji="${esc(r.emoji)}">${esc(r.emoji)} ${r.count}</button>`).join('')}
                      <button class="fd-pill" data-react="${esc(m.id)}" data-emoji="🔥">🔥</button>
                    </div>
                  </div>
                </div>`).join('') || '<div class="fd-empty">Nenhuma mensagem ainda. Diga olá 👋</div>'}
            </div>
            <div class="fd-composer">
              <input id="fdInput" placeholder="${esc(guild && guild.joined ? `Mensagem em #${(data && data.channel && data.channel.name) || 'canal'}` : 'Entre no servidor para enviar mensagens')}" ${guild && guild.joined ? '' : 'disabled'}>
              <button class="fd-send" data-send="1" ${guild && guild.joined ? '' : 'disabled'}>Enviar</button>
            </div>
          </div>
          <div class="fd-members">
            <div class="fd-mtitle">Membros — ${members.length}</div>
            ${members.map((m) => `<div class="fd-member"><span class="fd-dot" style="background:${m.status === 'online' ? '#22c55e' : m.status === 'idle' ? '#facc15' : m.status === 'dnd' ? '#ef4444' : '#64748b'}"></span>${esc(m.displayName)}${m.isCreator ? '<span class="fd-tag">CRIADOR</span>' : ''}</div>`).join('') || '<div class="fd-empty">—</div>'}
            <button class="fd-shopbtn" data-shop="1">🛍️ Loja · ${Number(ov.balance || 0)} V</button>
            ${guild && !guild.joined ? `<button class="fd-shopbtn" data-join="${esc(guild.id)}" style="background:#2563eb;margin-top:8px">Entrar no servidor</button>` : ''}
          </div>
        </div>`;

      container.querySelectorAll('[data-guild]').forEach((b) => {
        b.onclick = () => {
          state.guildId = b.dataset.guild;
          const g = ov.guilds.find((x) => x.id === state.guildId);
          state.channelId = g && g.channels[0] ? g.channels[0].id : '';
          loadChannel();
        };
      });
      container.querySelectorAll('[data-channel]').forEach((b) => {
        b.onclick = () => { state.channelId = b.dataset.channel; loadChannel(); };
      });
      container.querySelectorAll('[data-react]').forEach((b) => {
        b.onclick = async () => {
          try {
            await client.post({ action: 'react', messageId: b.dataset.react, emoji: b.dataset.emoji });
            loadChannel();
          } catch (err) { toast(err.message); }
        };
      });
      container.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = async () => {
          try {
            await client.post({ action: 'delete_message', messageId: b.dataset.del });
            loadChannel();
          } catch (err) { toast(err.message); }
        };
      });
      const shopBtn = container.querySelector('[data-shop]');
      if (shopBtn) shopBtn.onclick = openShop;
      const joinBtn = container.querySelector('[data-join]');
      if (joinBtn) {
        joinBtn.onclick = async () => {
          try {
            await client.post({ action: 'join_guild', guildId: joinBtn.dataset.join });
            toast('Você entrou no servidor.');
            await loadOverview();
          } catch (err) { toast(err.message); }
        };
      }
      const sendBtn = container.querySelector('[data-send]');
      const input = container.querySelector('#fdInput');
      if (sendBtn) sendBtn.onclick = () => sendMessage(input ? input.value : '');
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage(input.value);
          }
        };
      }
      const newGuild = container.querySelector('[data-new-guild]');
      if (newGuild) {
        newGuild.onclick = async () => {
          const name = window.prompt('Nome do novo servidor:');
          if (!name) return;
          try {
            const r = await client.post({ action: 'create_guild', name, icon: '✦' });
            state.guildId = r.guild.id;
            state.channelId = r.guild.channels[0] ? r.guild.channels[0].id : '';
            await loadOverview();
            toast('Servidor criado.');
          } catch (err) { toast(err.message); }
        };
      }
      const newChannel = container.querySelector('[data-new-channel]');
      if (newChannel) {
        newChannel.onclick = async () => {
          if (!state.guildId) return;
          const name = window.prompt('Nome do novo canal:');
          if (!name) return;
          try {
            const r = await client.post({ action: 'create_channel', guildId: state.guildId, name });
            state.channelId = r.channel.id;
            await loadOverview();
            toast('Canal criado.');
          } catch (err) { toast(err.message); }
        };
      }
    }

    loadOverview();
  }

  window.NexusFlockDiscord = { mountFlockView };
})();
