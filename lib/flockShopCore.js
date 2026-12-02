/**
 * FLOCK SHOP CORE — loja de decorações da FLOCK (referência: Loja FLOCK).
 *
 * Catálogo com coleções (Sakura, Galáxia, Gótica, Gamer, Natureza, Retrô, Fofo,
 * Mística), molduras, banners, efeitos, placas, insígnias, mascotes, reações e
 * temas. Compras debitam VEYRA com ledger e as decorações podem ser equipadas
 * por slot (frame, banner, effect, nameplate, badge, mascot, reaction, theme).
 *
 * Os ids antigos da loja são preservados para não invalidar compras existentes.
 */
const crypto = require('node:crypto');
const Accounts = require('./accountsCore');

const SHOP_VERSION = 'flock-shop-2';

const CATEGORIES = [
  { id: 'destaques', name: 'Destaques' },
  { id: 'avatar', name: 'Avatar' },
  { id: 'banners', name: 'Banners' },
  { id: 'efeitos', name: 'Efeitos' },
  { id: 'molduras', name: 'Molduras' },
  { id: 'placas', name: 'Placas' },
  { id: 'colecoes', name: 'Coleções' },
  { id: 'mascotes', name: 'Mascotes' },
  { id: 'reacoes', name: 'Reações' },
  { id: 'temas', name: 'Temas' },
];

const COLLECTIONS = [
  { id: 'sakura', label: 'Sakura', name: 'Coleção Sakura', tagline: 'Flores que nunca caem.', emoji: '🌸', colors: ['#f9a8d4', '#db2777'] },
  { id: 'galaxia', label: 'Galáxia', name: 'Coleção Galáxia', tagline: 'Explore o infinito.', emoji: '🌌', colors: ['#7c3aed', '#22d3ee'] },
  { id: 'gotica', label: 'Gótica', name: 'Coleção Gótica', tagline: 'Beleza no escuro.', emoji: '🦇', colors: ['#6d28d9', '#111827'] },
  { id: 'gamer', label: 'Gamer', name: 'Coleção Gamer', tagline: 'Jogue com estilo.', emoji: '🎮', colors: ['#22c55e', '#0ea5e9'] },
  { id: 'natureza', label: 'Natureza', name: 'Coleção Natureza', tagline: 'Respire a calmaria.', emoji: '🌿', colors: ['#34d399', '#065f46'] },
  { id: 'retro', label: 'Retrô', name: 'Coleção Retrô', tagline: 'O passado vive aqui.', emoji: '📼', colors: ['#f59e0b', '#b45309'] },
  { id: 'fofo', label: 'Fofo', name: 'Coleção Fofo', tagline: 'Pequenos detalhes, grande charme.', emoji: '🧸', colors: ['#fda4af', '#f472b6'] },
  { id: 'mistica', label: 'Mística', name: 'Coleção Mística', tagline: 'Mistério em cada detalhe.', emoji: '🔮', colors: ['#8b5cf6', '#1e1b4b'] },
];

const SLOTS = ['frame', 'banner', 'effect', 'nameplate', 'badge', 'mascot', 'reaction', 'theme'];

const KIND_META = {
  frame: { category: 'molduras', slot: 'frame', label: 'Moldura' },
  banner: { category: 'banners', slot: 'banner', label: 'Banner' },
  effect: { category: 'efeitos', slot: 'effect', label: 'Efeito' },
  nameplate: { category: 'placas', slot: 'nameplate', label: 'Placa' },
  badge: { category: 'avatar', slot: 'badge', label: 'Insígnia' },
  mascot: { category: 'mascotes', slot: 'mascot', label: 'Mascote' },
  reaction: { category: 'reacoes', slot: 'reaction', label: 'Reação' },
  theme: { category: 'temas', slot: 'theme', label: 'Tema' },
};

const RARITIES = {
  comum: { id: 'comum', name: 'Comum', weight: 1 },
  raro: { id: 'raro', name: 'Raro', weight: 2 },
  epico: { id: 'epico', name: 'Épico', weight: 3 },
  lendario: { id: 'lendario', name: 'Lendário', weight: 4 },
};

function mk(id, kind, name, price, collection, emoji, desc, extra = {}) {
  const meta = KIND_META[kind];
  if (!meta) throw new Error(`Tipo de item inválido: ${kind}`);
  return {
    id,
    kind,
    slot: meta.slot,
    category: meta.category,
    name,
    price,
    collection,
    emoji: emoji || '✦',
    desc,
    rarity: extra.rarity || 'comum',
    colors: Array.isArray(extra.colors) ? extra.colors.slice(0, 3) : ['#7c3aed', '#22d3ee'],
    featured: Boolean(extra.featured),
    animated: extra.animated !== false,
  };
}

const COLLECTION_ITEMS = COLLECTIONS.flatMap((col) => [
  mk(`deco_frame_${col.id}`, 'frame', `Moldura ${col.label}`, 620, col.id, col.emoji,
    `Moldura animada ${col.label.toLowerCase()} ao redor do avatar.`,
    { rarity: 'epico', colors: col.colors, featured: col.id === 'sakura' || col.id === 'galaxia' }),
  mk(`deco_banner_${col.id}`, 'banner', `Banner ${col.label}`, 480, col.id, col.emoji,
    `Banner animado no topo do perfil. ${col.tagline}`,
    { rarity: 'raro', colors: col.colors, featured: col.id === 'galaxia' }),
  mk(`deco_effect_${col.id}`, 'effect', `Efeito ${col.label}`, 560, col.id, col.emoji,
    `Efeito de perfil com partículas ${col.label.toLowerCase()}.`,
    { rarity: 'raro', colors: col.colors }),
  mk(`deco_theme_${col.id}`, 'theme', `Tema ${col.label}`, 700, col.id, col.emoji,
    `Tema de perfil completo inspirado em ${col.label}.`,
    { rarity: 'epico', colors: col.colors }),
]);

// Itens que já existiam na loja antiga: ids preservados.
const LEGACY_ITEMS = [
  mk('deco_banner_nebula', 'banner', 'Banner Nebulosa', 450, 'galaxia', '🌌',
    'Degradê cósmico no topo do seu perfil da FLOCK.', { rarity: 'raro', colors: ['#7c3aed', '#22d3ee'], featured: true }),
  mk('deco_banner_ember', 'banner', 'Banner Brasa', 380, 'retro', '🔥',
    'Fogo laranja intenso com brilho quente.', { rarity: 'raro', colors: ['#f97316', '#ef4444'] }),
  mk('deco_banner_aurora', 'banner', 'Banner Aurora', 520, 'natureza', '🌿',
    'Aurora verde-azulada suave.', { rarity: 'raro', colors: ['#22c55e', '#06b6d4'] }),
  mk('deco_badge_orion', 'badge', 'Selo ORION', 300, 'galaxia', '🛰️',
    'Selo de membro Orion ao lado do nome.', { rarity: 'comum', colors: ['#38bdf8'] }),
  mk('deco_badge_flock', 'badge', 'Selo FLOCK', 260, 'fofo', '🐦',
    'Selo oficial de morador da FLOCK.', { rarity: 'comum', colors: ['#a855f7'] }),
  mk('deco_plate_veya', 'nameplate', 'Placa VEYRA', 640, 'mistica', '🪙',
    'Placa dourada de destaque no chat.', { rarity: 'epico', colors: ['#facc15', '#f59e0b'], featured: true }),
  mk('deco_frame_glow', 'frame', 'Moldura Glow', 720, 'galaxia', '✨',
    'Moldura animada ao redor do avatar.', { rarity: 'epico', colors: ['#22d3ee', '#a855f7'], featured: true }),
];

const EXTRA_ITEMS = [
  // Mascotes animados
  mk('deco_mascot_kitten', 'mascot', 'Gatinho Cósmico', 640, 'galaxia', '🐱', 'Gatinho flutuante que acompanha seu perfil.', { rarity: 'epico', colors: ['#a78bfa', '#22d3ee'], featured: true }),
  mk('deco_mascot_ghost', 'mascot', 'Fantasminha', 520, 'gotica', '👻', 'Fantasminha tímido com brilho suave.', { rarity: 'raro', colors: ['#c4b5fd', '#1e1b4b'] }),
  mk('deco_mascot_bunny', 'mascot', 'Coelhinho', 480, 'fofo', '🐰', 'Coelhinho fofo de orelhas caídas.', { rarity: 'raro', colors: ['#fda4af', '#f472b6'] }),
  mk('deco_mascot_dragon', 'mascot', 'Dragão Roxo', 980, 'mistica', '🐉', 'Dragão lendário que ronda o perfil.', { rarity: 'lendario', colors: ['#8b5cf6', '#1e1b4b'], featured: true }),
  mk('deco_mascot_fox', 'mascot', 'Raposa Dormindo', 720, 'natureza', '🦊', 'Raposa que dorme no rodapé do perfil.', { rarity: 'epico', colors: ['#fb923c', '#065f46'] }),
  mk('deco_mascot_owl', 'mascot', 'Coruja Sábia', 600, 'retro', '🦉', 'Coruja noturna com olhos brilhantes.', { rarity: 'raro', colors: ['#f59e0b', '#78350f'] }),
  // Reações personalizadas
  mk('deco_react_heart', 'reaction', 'Reação Coração', 180, 'fofo', '💖', 'Reação personalizada de coração.', { rarity: 'comum', colors: ['#f472b6'] }),
  mk('deco_react_star', 'reaction', 'Reação Estrela', 200, 'galaxia', '🌟', 'Reação personalizada de estrela.', { rarity: 'comum', colors: ['#facc15'] }),
  mk('deco_react_cat', 'reaction', 'Reação Gatinho', 240, 'sakura', '🐾', 'Reação personalizada de patinha.', { rarity: 'raro', colors: ['#f9a8d4'] }),
  mk('deco_react_skull', 'reaction', 'Reação Caveira', 260, 'gotica', '💀', 'Reação personalizada de caveira.', { rarity: 'raro', colors: ['#a78bfa'] }),
  mk('deco_react_paw', 'reaction', 'Reação Patinha', 220, 'natureza', '🐾', 'Reação personalizada de patinha verde.', { rarity: 'comum', colors: ['#34d399'] }),
  mk('deco_react_fire', 'reaction', 'Reação Fogo', 240, 'retro', '🔥', 'Reação personalizada de fogo.', { rarity: 'raro', colors: ['#f97316'] }),
  // Insígnias extras
  mk('deco_badge_creator', 'badge', 'Insígnia Creator', 0, 'mistica', '👑', 'Insígnia exclusiva do Criador (concedida, não vendida).', { rarity: 'lendario', colors: ['#facc15'], featured: false }),
  mk('deco_badge_beta', 'badge', 'Insígnia Beta', 340, 'gamer', '🧪', 'Selo de participante do beta da FLOCK.', { rarity: 'raro', colors: ['#22c55e'] }),
  // Placas extras
  mk('deco_plate_celestial', 'nameplate', 'Placa Celestial', 680, 'galaxia', '🌙', 'Placa com lua crescente e estrelas.', { rarity: 'epico', colors: ['#a78bfa', '#38bdf8'] }),
  mk('deco_plate_neon', 'nameplate', 'Placa Neon', 560, 'gamer', '⚡', 'Placa neon pulsante no chat.', { rarity: 'raro', colors: ['#22d3ee', '#a3e635'] }),
  mk('deco_plate_sakura', 'nameplate', 'Placa Sakura', 600, 'sakura', '🌸', 'Placa floral delicada.', { rarity: 'raro', colors: ['#f9a8d4', '#db2777'] }),
];

const ITEMS = [...LEGACY_ITEMS, ...COLLECTION_ITEMS, ...EXTRA_ITEMS];

// Insígnias de preço 0 não são compráveis pela loja.
const SELLABLE_ITEMS = ITEMS.filter((item) => item.price > 0);

function itemIndex() {
  const map = new Map();
  for (const item of ITEMS) map.set(item.id, item);
  return map;
}

const ITEM_BY_ID = itemIndex();

function findItem(itemId) {
  return ITEM_BY_ID.get(String(itemId || '')) || null;
}

function ensureShop(store) {
  if (!store || typeof store !== 'object') throw new Error('Store inválido.');
  if (!store.flock || typeof store.flock !== 'object') {
    store.flock = { guilds: [], messages: [], purchases: [], seeded: false };
  }
  const flock = store.flock;
  if (!Array.isArray(flock.purchases)) flock.purchases = [];
  if (!flock.equipped || typeof flock.equipped !== 'object') flock.equipped = {};
  if (!flock.version) flock.version = SHOP_VERSION;
  return flock;
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function ownedIds(store, userId) {
  const flock = ensureShop(store);
  return flock.purchases.filter((p) => p.userId === userId).map((p) => p.itemId);
}

function equippedMap(store, userId) {
  const flock = ensureShop(store);
  const current = flock.equipped[userId];
  return current && typeof current === 'object' ? current : {};
}

function decorate(item, owned, equipped) {
  const equippedSlot = equipped[item.slot];
  return {
    ...item,
    owned: owned.includes(item.id),
    equipped: equippedSlot === item.id,
    canBuy: item.price > 0 && !owned.includes(item.id),
  };
}

function listCatalog(store, user, filters = {}) {
  const userId = user ? user.id : '';
  const owned = ownedIds(store, userId);
  const equipped = equippedMap(store, userId);
  const category = String(filters.category || 'destaques').toLowerCase();
  const collection = String(filters.collection || '').toLowerCase();
  const query = String(filters.query || '').trim().toLowerCase().slice(0, 60);

  let items = SELLABLE_ITEMS;
  if (category === 'destaques') items = items.filter((i) => i.featured);
  else if (category !== 'todos' && category !== 'colecoes') items = items.filter((i) => i.category === category);
  if (collection) items = items.filter((i) => i.collection === collection);
  if (query) {
    items = items.filter((i) =>
      `${i.name} ${i.desc} ${i.rarity} ${i.collection}`.toLowerCase().includes(query));
  }

  const balance = user && user.veyra ? Number(user.veyra.balance || 0) : 0;
  return {
    version: SHOP_VERSION,
    categories: CATEGORIES,
    collections: COLLECTIONS.map((col) => ({
      ...col,
      itemCount: SELLABLE_ITEMS.filter((i) => i.collection === col.id).length,
    })),
    items: items.map((item) => decorate(item, owned, equipped)),
    equipped,
    balance,
    totalItems: SELLABLE_ITEMS.length,
    ownedCount: owned.length,
  };
}

function getInventory(store, user) {
  const owned = ownedIds(store, user ? user.id : '');
  const equipped = equippedMap(store, user ? user.id : '');
  return ITEMS.filter((item) => owned.includes(item.id)).map((item) => decorate(item, owned, equipped));
}

function purchaseItem(store, user, itemId) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const item = findItem(itemId);
  if (!item) throw new Error('Item não encontrado na loja.');
  if (item.price <= 0) throw new Error('Este item não está à venda.');
  const flock = ensureShop(store);
  const already = flock.purchases.some((p) => p.userId === user.id && p.itemId === item.id);
  const veyra = Accounts.ensureUserVeyra(user);
  if (already) {
    return { owned: true, alreadyOwned: true, balance: Number(veyra.balance || 0), item };
  }
  if (Number(veyra.balance || 0) < item.price) {
    throw new Error(`VEYRA insuficiente: faltam ${item.price - Number(veyra.balance || 0)} V.`);
  }
  veyra.balance = Number(veyra.balance || 0) - item.price;
  if (!Array.isArray(veyra.ledger)) veyra.ledger = [];
  veyra.ledger.unshift({
    id: makeId('tx'),
    amount: -item.price,
    reason: `flock_shop:${item.id}`,
    at: Date.now(),
  });
  if (veyra.ledger.length > 200) veyra.ledger = veyra.ledger.slice(0, 200);
  flock.purchases.push({ id: makeId('buy'), userId: user.id, itemId: item.id, at: Date.now() });
  if (typeof Accounts.appendSecurityEvent === 'function') {
    Accounts.appendSecurityEvent(user, 'flock_purchase', item.id);
  }
  return { owned: true, alreadyOwned: false, balance: veyra.balance, item };
}

function equipItem(store, user, itemId) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const item = findItem(itemId);
  if (!item) throw new Error('Item não encontrado na loja.');
  const flock = ensureShop(store);
  const owns = flock.purchases.some((p) => p.userId === user.id && p.itemId === item.id)
    || (item.id === 'deco_badge_creator' && Accounts.isVerifiedCreatorUser(user));
  if (!owns) throw new Error('Você precisa comprar este item antes de equipar.');
  if (!flock.equipped[user.id] || typeof flock.equipped[user.id] !== 'object') flock.equipped[user.id] = {};
  flock.equipped[user.id][item.slot] = item.id;
  return { equipped: { ...flock.equipped[user.id] }, item };
}

function unequipSlot(store, user, slot) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const cleanSlot = String(slot || '').toLowerCase();
  if (!SLOTS.includes(cleanSlot)) throw new Error('Slot de decoração inválido.');
  const flock = ensureShop(store);
  if (flock.equipped[user.id] && flock.equipped[user.id][cleanSlot]) {
    delete flock.equipped[user.id][cleanSlot];
  }
  return { equipped: { ...(flock.equipped[user.id] || {}) }, slot: cleanSlot };
}

function equippedDecorations(store, userId) {
  const equipped = equippedMap(store, userId);
  return Object.values(equipped).filter((id) => Boolean(findItem(id)));
}

function stats() {
  return {
    version: SHOP_VERSION,
    total: SELLABLE_ITEMS.length,
    collections: COLLECTIONS.length,
    categories: CATEGORIES.length,
    cheapest: SELLABLE_ITEMS.reduce((min, i) => Math.min(min, i.price), Infinity),
    priciest: SELLABLE_ITEMS.reduce((max, i) => Math.max(max, i.price), 0),
  };
}

module.exports = {
  SHOP_VERSION,
  CATEGORIES,
  COLLECTIONS,
  SLOTS,
  KIND_META,
  RARITIES,
  ITEMS,
  SELLABLE_ITEMS,
  findItem,
  ensureShop,
  listCatalog,
  getInventory,
  purchaseItem,
  equipItem,
  unequipSlot,
  equippedDecorations,
  stats,
};
