/**
 * FLOCK SHOP UI — loja de decorações no estilo da referência enviada.
 *
 * Três colunas: navegação de categorias/coleções, vitrine central com busca,
 * destaque e abas, e painel de inventário com equipar/remover por slot.
 */
(function () {
  const STYLE_ID = 'flockShopStyles';
  const API = '/api/flock-shop';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    return Number(n || 0).toLocaleString('pt-BR');
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fs-wrap{display:grid;grid-template-columns:216px 1fr 268px;gap:14px;min-height:calc(100vh - 200px);color:#e8edf7}
      @media(max-width:1180px){.fs-wrap{grid-template-columns:1fr}.fs-side,.fs-inv{max-height:none}}
      .fs-panel{background:linear-gradient(180deg,rgba(20,26,44,.96),rgba(11,16,24,.98));border:1px solid #232c44;border-radius:16px;overflow:hidden}
      .fs-side{display:flex;flex-direction:column;padding:14px 12px;gap:14px}
      .fs-brand{display:flex;align-items:center;gap:9px;font-weight:700;letter-spacing:.4px}
      .fs-brand span{font-size:18px}
      .fs-slogan{font-size:10px;color:#8fa3c4;letter-spacing:.6px;text-transform:uppercase}
      .fs-balance{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:12px;background:rgba(250,204,21,.1);border:1px solid rgba(250,204,21,.32);font-size:13px;color:#fde68a}
      .fs-sec-title{font-size:10px;text-transform:uppercase;letter-spacing:.9px;color:#7f93b4;margin:4px 0 2px}
      .fs-cat{display:flex;align-items:center;gap:9px;width:100%;padding:8px 10px;border-radius:10px;border:1px solid transparent;background:transparent;color:#a9bad4;font-size:13px;cursor:pointer;text-align:left}
      .fs-cat:hover{background:#182234;color:#e8edf7}
      .fs-cat.active{background:linear-gradient(90deg,rgba(124,58,237,.35),rgba(34,211,238,.12));border-color:#5b4bd6;color:#fff}
      .fs-col{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;border:1px solid #202a40;background:#101827;color:#b7c6de;font-size:12px;cursor:pointer;text-align:left;width:100%}
      .fs-col:hover{border-color:#3b82f6;color:#fff}
      .fs-main{display:flex;flex-direction:column;gap:12px;min-width:0}
      .fs-hero{position:relative;border-radius:16px;overflow:hidden;border:1px solid #2a3452;padding:20px 22px;background:radial-gradient(circle at 82% 18%,rgba(124,58,237,.55),transparent 55%),radial-gradient(circle at 12% 82%,rgba(34,211,238,.32),transparent 60%),linear-gradient(135deg,#151b2e,#0b1120)}
      .fs-hero h2{margin:0;font-size:24px;letter-spacing:.6px}
      .fs-hero p{margin:6px 0 0;color:#9db0cd;font-size:12px}
      .fs-hero .fs-hero-badge{display:inline-flex;align-items:center;gap:6px;margin-top:12px;padding:6px 12px;border-radius:999px;background:rgba(34,211,238,.14);border:1px solid rgba(34,211,238,.4);color:#a5f3fc;font-size:11px;letter-spacing:.5px}
      .fs-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .fs-search{flex:1;min-width:180px;display:flex;align-items:center;gap:8px;background:#0e1624;border:1px solid #24304a;border-radius:12px;padding:9px 12px}
      .fs-search input{flex:1;background:transparent;border:0;outline:0;color:#e8edf7;font-size:13px}
      .fs-chip{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:12px;background:#101a29;border:1px solid #24304a;font-size:12px;color:#c7d5ea}
      .fs-tabs{display:flex;gap:7px;flex-wrap:wrap}
      .fs-tab{padding:7px 12px;border-radius:999px;border:1px solid #24304a;background:#0f1726;color:#a9bad4;font-size:12px;cursor:pointer}
      .fs-tab:hover{color:#fff;border-color:#3b82f6}
      .fs-tab.active{background:linear-gradient(90deg,#7c3aed,#22d3ee);border-color:transparent;color:#08101c;font-weight:700}
      .fs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:11px}
      .fs-card{display:flex;flex-direction:column;gap:8px;padding:11px;border-radius:14px;background:#0f1726;border:1px solid #202b41;transition:.15s}
      .fs-card:hover{transform:translateY(-2px);border-color:#3b82f6;box-shadow:0 10px 26px rgba(0,0,0,.32)}
      .fs-card.owned{border-color:rgba(52,211,153,.42)}
      .fs-thumb{height:76px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:30px;border:1px solid rgba(255,255,255,.08)}
      .fs-card h4{margin:0;font-size:13px;line-height:1.25}
      .fs-card p{margin:0;font-size:11px;color:#8ea3c0;line-height:1.35;min-height:29px}
      .fs-rarity{font-size:10px;text-transform:uppercase;letter-spacing:.6px}
      .fs-rarity.comum{color:#94a3b8}.fs-rarity.raro{color:#38bdf8}.fs-rarity.epico{color:#c084fc}.fs-rarity.lendario{color:#facc15}
      .fs-price{display:flex;align-items:center;gap:5px;font-size:12px;color:#fde68a}
      .fs-btn{border:0;border-radius:10px;padding:8px 10px;font-size:12px;font-weight:600;cursor:pointer;background:linear-gradient(90deg,#7c3aed,#22d3ee);color:#08101c}
      .fs-btn:disabled{background:#1b2536;color:#6b7f9c;cursor:not-allowed}
      .fs-btn.ghost{background:#16202f;color:#c7d5ea;border:1px solid #2b3a52}
      .fs-cols-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:11px}
      .fs-colcard{padding:13px;border-radius:14px;border:1px solid #26314c;background:#0f1726;display:flex;flex-direction:column;gap:7px;cursor:pointer}
      .fs-colcard:hover{border-color:#7c3aed;transform:translateY(-2px)}
      .fs-colcard strong{font-size:13px}
      .fs-colcard small{color:#8ea3c0;font-size:11px;line-height:1.35}
      .fs-inv{display:flex;flex-direction:column;gap:10px;padding:14px 12px}
      .fs-inv h3{margin:0;font-size:12px;text-transform:uppercase;letter-spacing:.8px;color:#8fa3c4}
      .fs-slot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:#0f1726;border:1px solid #202b41;font-size:12px;color:#c7d5ea}
      .fs-slot button{border:0;background:transparent;color:#f87171;font-size:11px;cursor:pointer}
      .fs-invitem{display:flex;align-items:center;gap:8px;padding:8px;border-radius:10px;background:#0d1523;border:1px solid #1d2739;font-size:12px}
      .fs-invitem span.fs-e{font-size:16px}
      .fs-empty{font-size:12px;color:#7f93b4;padding:10px;border:1px dashed #26314c;border-radius:10px;text-align:center}
      .fs-toast{position:sticky;bottom:0;align-self:center;padding:8px 14px;border-radius:999px;background:#111c2c;border:1px solid #2b3a52;color:#a5f3fc;font-size:12px;opacity:0;transition:.2s}
      .fs-toast.show{opacity:1}
      .fs-foot{margin-top:auto;font-size:11px;color:#7f93b4;text-align:center;line-height:1.5}
    `;
    document.head.appendChild(style);
  }

  function client() {
    const headers = { 'Content-Type': 'application/json' };
    return {
      async get(params) {
        const qs = new URLSearchParams(params || {}).toString();
        const res = await fetch(`${API}?${qs}`, { credentials: 'same-origin', headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Falha ao carregar a loja.');
        return data;
      },
      async post(body) {
        const res = await fetch(API, {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify(body || {}),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Falha na loja.');
        return data;
      },
    };
  }

  function mountShopView(container, ctx) {
    if (!container) return;
    injectStyles();

    const api = client();
    const state = { category: 'destaques', query: '', collection: '', catalog: null, inventory: [] };

    container.innerHTML = `
      <div class="fs-wrap">
        <aside class="fs-panel fs-side">
          <div>
            <div class="fs-brand"><span>🐦</span> FLOCK</div>
            <div class="fs-slogan">Conecte • Personalize • Viva</div>
          </div>
          <div class="fs-balance"><span>🪙 <strong data-balance>0</strong> VEYRA</span><span>saldo</span></div>
          <div>
            <div class="fs-sec-title">Categorias</div>
            <div data-cats></div>
          </div>
          <div>
            <div class="fs-sec-title">Coleções</div>
            <div data-collections style="display:flex;flex-direction:column;gap:6px"></div>
          </div>
          <div class="fs-foot">FLOCK ♡<br>Mais que um app, um lugar seu.</div>
        </aside>

        <main class="fs-main">
          <section class="fs-hero">
            <h2>Loja FLOCK</h2>
            <p>Decore seu perfil, suas mensagens e seus servidores.</p>
            <div class="fs-hero-badge" data-hero-badge>✦ Destaques da semana</div>
          </section>
          <div class="fs-toolbar">
            <label class="fs-search">🔍
              <input type="search" placeholder="Buscar itens..." data-search aria-label="Buscar itens" />
            </label>
            <span class="fs-chip" data-owned>0 itens</span>
          </div>
          <div class="fs-tabs" data-tabs></div>
          <div data-content></div>
          <div class="fs-toast" data-toast></div>
        </main>

        <aside class="fs-panel fs-inv">
          <h3>Equipado</h3>
          <div data-equipped style="display:flex;flex-direction:column;gap:6px"></div>
          <h3>Inventário</h3>
          <div data-inventory style="display:flex;flex-direction:column;gap:6px;overflow-y:auto;max-height:46vh"></div>
        </aside>
      </div>
    `;

    const $ = (sel) => container.querySelector(sel);
    let toastTimer = null;
    function toast(msg) {
      const el = $('[data-toast]');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
    }

    const SLOT_LABELS = {
      frame: 'Moldura', banner: 'Banner', effect: 'Efeito', nameplate: 'Placa',
      badge: 'Insígnia', mascot: 'Mascote', reaction: 'Reação', theme: 'Tema',
    };

    function renderCategories() {
      const cats = state.catalog?.categories || [];
      $('[data-cats]').innerHTML = cats.map((c) => `
        <button class="fs-cat${state.category === c.id && !state.collection ? ' active' : ''}" data-cat="${esc(c.id)}" type="button">
          <span>${esc(catIcon(c.id))}</span><span>${esc(c.name)}</span>
        </button>`).join('');
      container.querySelectorAll('[data-cat]').forEach((btn) => {
        btn.onclick = () => {
          state.category = btn.dataset.cat;
          state.collection = '';
          load();
        };
      });
    }

    function catIcon(id) {
      return ({
        destaques: '✨', avatar: '🧑‍🎨', banners: '🖼️', efeitos: '🌠', molduras: '🪞',
        placas: '🏷️', colecoes: '📚', mascotes: '🐾', reacoes: '💗', temas: '🎨',
      })[id] || '✦';
    }

    function renderCollections() {
      const cols = state.catalog?.collections || [];
      $('[data-collections]').innerHTML = cols.slice(0, 8).map((c) => `
        <button class="fs-col" data-col="${esc(c.id)}" type="button" title="${esc(c.tagline)}">
          <span>${esc(c.emoji)}</span><span>${esc(c.label)}</span>
        </button>`).join('');
      container.querySelectorAll('[data-col]').forEach((btn) => {
        btn.onclick = () => {
          state.collection = btn.dataset.col;
          state.category = 'todos';
          load();
        };
      });
    }

    function renderTabs() {
      const cats = (state.catalog?.categories || []).filter((c) => c.id !== 'colecoes');
      $('[data-tabs]').innerHTML = cats.map((c) => `
        <button class="fs-tab${state.category === c.id && !state.collection ? ' active' : ''}" data-tab="${esc(c.id)}" type="button">${esc(c.name)}</button>
      `).join('');
      container.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.onclick = () => {
          state.category = btn.dataset.tab;
          state.collection = '';
          load();
        };
      });
    }

    function itemCard(item) {
      const grad = `background:linear-gradient(135deg,${esc(item.colors[0] || '#7c3aed')},${esc(item.colors[1] || '#22d3ee')});`;
      const action = item.equipped
        ? '<button class="fs-btn ghost" disabled type="button">Equipado</button>'
        : item.owned
          ? `<button class="fs-btn" data-equip="${esc(item.id)}" type="button">Equipar</button>`
          : `<button class="fs-btn" data-buy="${esc(item.id)}" type="button">Comprar · ${money(item.price)}</button>`;
      return `
        <article class="fs-card${item.owned ? ' owned' : ''}">
          <div class="fs-thumb" style="${grad}">${esc(item.emoji)}</div>
          <h4>${esc(item.name)}</h4>
          <p>${esc(item.desc)}</p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span class="fs-rarity ${esc(item.rarity)}">${esc(item.rarity)}</span>
            <span class="fs-price">🪙 ${money(item.price)}</span>
          </div>
          ${action}
        </article>`;
    }

    function renderContent() {
      const items = state.catalog?.items || [];
      const box = $('[data-content]');
      const badge = $('[data-hero-badge]');
      if (badge) {
        const col = (state.catalog?.collections || []).find((c) => c.id === state.collection);
        badge.textContent = col ? `${col.emoji} ${col.name} — ${col.tagline}` : '✦ Destaques da semana';
      }
      if (!items.length) {
        box.innerHTML = '<div class="fs-empty">Nenhum item encontrado para este filtro.</div>';
        return;
      }
      if (state.category === 'colecoes' && !state.collection) {
        box.innerHTML = `<div class="fs-cols-grid">${(state.catalog.collections || []).map((c) => `
          <article class="fs-colcard" data-colcard="${esc(c.id)}">
            <div style="font-size:24px">${esc(c.emoji)}</div>
            <strong>${esc(c.name)}</strong>
            <small>${esc(c.tagline)}</small>
            <small style="color:#a5f3fc">${c.itemCount} itens · Ver coleção →</small>
          </article>`).join('')}</div>`;
        container.querySelectorAll('[data-colcard]').forEach((el) => {
          el.onclick = () => {
            state.collection = el.dataset.colcard;
            state.category = 'todos';
            load();
          };
        });
        return;
      }
      box.innerHTML = `<div class="fs-grid">${items.map(itemCard).join('')}</div>`;
      container.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            const r = await api.post({ action: 'purchase', itemId: btn.dataset.buy });
            toast(r.purchase?.alreadyOwned ? 'Você já possui este item.' : 'Item comprado!');
            await load();
          } catch (err) {
            toast(err.message);
            btn.disabled = false;
          }
        };
      });
      container.querySelectorAll('[data-equip]').forEach((btn) => {
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            await api.post({ action: 'equip', itemId: btn.dataset.equip });
            toast('Decoração equipada.');
            await load();
          } catch (err) {
            toast(err.message);
            btn.disabled = false;
          }
        };
      });
    }

    function renderInventory() {
      const items = state.inventory || [];
      $('[data-owned]').textContent = `${items.length} ${items.length === 1 ? 'item' : 'itens'}`;
      const equipped = state.catalog?.equipped || {};
      const slots = Object.entries(equipped)
        .map(([slot, id]) => {
          const item = items.find((i) => i.id === id);
          if (!item) return '';
          return `<div class="fs-slot"><span>${esc(item.emoji)} ${esc(SLOT_LABELS[slot] || slot)}: ${esc(item.name)}</span>
            <button data-unequip="${esc(slot)}" type="button">remover</button></div>`;
        })
        .filter(Boolean)
        .join('');
      $('[data-equipped]').innerHTML = slots || '<div class="fs-empty">Nada equipado ainda.</div>';
      container.querySelectorAll('[data-unequip]').forEach((btn) => {
        btn.onclick = async () => {
          try {
            await api.post({ action: 'unequip', slot: btn.dataset.unequip });
            toast('Decoração removida.');
            await load();
          } catch (err) {
            toast(err.message);
          }
        };
      });

      $('[data-inventory]').innerHTML = items.length
        ? items.map((i) => `<div class="fs-invitem"><span class="fs-e">${esc(i.emoji)}</span><span style="flex:1">${esc(i.name)}</span>
            <span style="color:${i.equipped ? '#34d399' : '#6b7f9c'};font-size:11px">${i.equipped ? 'ativo' : 'guardado'}</span></div>`).join('')
        : '<div class="fs-empty">Compre decorações para montar seu perfil.</div>';
    }

    async function load() {
      try {
        const params = { action: 'catalog', category: state.category };
        if (state.collection) params.collection = state.collection;
        if (state.query) params.query = state.query;
        const [catalog, inv] = await Promise.all([
          api.get(params),
          api.get({ action: 'inventory' }),
        ]);
        state.catalog = catalog;
        state.inventory = inv.items || [];
        $('[data-balance]').textContent = money(catalog.balance);
        renderCategories();
        renderCollections();
        renderTabs();
        renderContent();
        renderInventory();
      } catch (err) {
        $('[data-content]').innerHTML = `<div class="fs-empty">${esc(err.message)}</div>`;
      }
    }

    let searchTimer = null;
    const search = $('[data-search]');
    if (search) {
      search.oninput = () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          state.query = search.value.trim();
          load();
        }, 280);
      };
    }

    load();
  }

  window.NexusFlockShop = { mountShopView };
})();
