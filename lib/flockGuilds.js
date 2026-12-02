/**
 * FLOCK GUILDS — núcleo da FLOCK estilo Discord do NEXUS-ORION.
 *
 * Substitui a FLOCK antiga (feed de posts/TikTok) por servidores com canais de
 * texto, mensagens, reações, lista de membros e uma loja de decorações paga em
 * VEYRA. Tudo é sanitizado, limitado e persistido no mesmo store das contas.
 */
const crypto = require('node:crypto');
const Accounts = require('./accountsCore');
const Shop = require('./flockShopCore');

const FLOCK_VERSION = 'flock-discord-1';
const LIMITS = {
  guilds: 40,
  channelsPerGuild: 25,
  messagesPerChannel: 400,
  guildName: 40,
  channelName: 32,
  messageText: 2000,
  topic: 120,
  membersPerGuild: 500,
};

const THEMES = ['nexus', 'nebula', 'ember', 'forest', 'midnight', 'aurora'];

// O catálogo completo (coleções, mascotes, reações e temas) vive em flockShopCore.
const SHOP_CATALOG = Shop.SELLABLE_ITEMS;

function ensureFlock(store) {
  if (!store.flock || typeof store.flock !== 'object') {
    store.flock = { guilds: [], messages: [], purchases: [], seeded: false };
  }
  if (!Array.isArray(store.flock.guilds)) store.flock.guilds = [];
  if (!Array.isArray(store.flock.messages)) store.flock.messages = [];
  if (!Array.isArray(store.flock.purchases)) store.flock.purchases = [];
  return store.flock;
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function cleanText(value, maxLen) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function cleanChannelName(raw) {
  return cleanText(raw, LIMITS.channelName)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_.]/g, '')
    .replace(/^-+|-+$/g, '') || 'canal';
}

function themeOrDefault(raw) {
  const t = String(raw || '').toLowerCase();
  return THEMES.includes(t) ? t : 'nexus';
}

function findGuild(flock, guildId) {
  return flock.guilds.find((g) => g.id === guildId) || null;
}

function isGuildOwner(guild, user) {
  return Boolean(guild && user && guild.ownerId === user.id);
}

function isCreator(user) {
  return Accounts.isVerifiedCreatorUser(user);
}

function toPublicGuild(guild, userId) {
  const channels = Array.isArray(guild.channels) ? guild.channels : [];
  const members = Array.isArray(guild.memberIds) ? guild.memberIds : [];
  return {
    id: guild.id,
    name: guild.name,
    icon: guild.icon || '✦',
    theme: guild.theme,
    ownerId: guild.ownerId,
    isOwner: guild.ownerId === userId,
    joined: members.includes(userId),
    memberCount: members.length,
    channelCount: channels.length,
    channels: channels.map((c) => ({ id: c.id, name: c.name, topic: c.topic || '', type: 'text' })),
    createdAt: guild.createdAt,
  };
}

function toPublicMessage(msg, userId) {
  const reactions = Object.entries(msg.reactions || {}).map(([emoji, users]) => ({
    emoji,
    count: users.length,
    mine: Array.isArray(users) && users.includes(userId),
  }));
  return {
    id: msg.id,
    guildId: msg.guildId,
    channelId: msg.channelId,
    authorId: msg.authorId,
    authorName: msg.authorName,
    text: msg.text,
    createdAt: msg.createdAt,
    decorations: Array.isArray(msg.decorations) ? msg.decorations : [],
    reactions,
    canDelete: msg.authorId === userId,
  };
}

function seedDefaults(store, creatorUser) {
  const flock = ensureFlock(store);
  if (flock.seeded || flock.guilds.length > 0) {
    flock.seeded = true;
    return flock;
  }
  const ownerId = creatorUser ? creatorUser.id : 'system';
  const ownerName = creatorUser ? creatorUser.username : 'NEXUS';
  const now = Date.now();

  const main = {
    id: makeId('gld'),
    name: 'NEXUS ORION',
    icon: '🛰️',
    theme: 'nexus',
    ownerId,
    createdAt: now,
    memberIds: creatorUser ? [ownerId] : [],
    channels: [
      { id: makeId('chn'), name: 'geral', topic: 'Conversa geral da FLOCK', createdAt: now },
      { id: makeId('chn'), name: 'anuncios', topic: 'Avisos oficiais do Criador', createdAt: now },
      { id: makeId('chn'), name: 'dev-luau', topic: 'Roblox Studio, Luau e engenharia', createdAt: now },
      { id: makeId('chn'), name: 'loja', topic: 'Decorações e itens da FLOCK', createdAt: now },
    ],
  };
  const lounge = {
    id: makeId('gld'),
    name: 'FLOCK Lounge',
    icon: '🌌',
    theme: 'nebula',
    ownerId,
    createdAt: now,
    memberIds: creatorUser ? [ownerId] : [],
    channels: [
      { id: makeId('chn'), name: 'bate-papo', topic: 'Papo livre', createdAt: now },
      { id: makeId('chn'), name: 'midia', topic: 'Clipes, prints e projetos', createdAt: now },
    ],
  };
  flock.guilds.push(main, lounge);
  flock.messages.push({
    id: makeId('msg'),
    guildId: main.id,
    channelId: main.channels[0].id,
    authorId: ownerId,
    authorName: ownerName,
    text: 'Bem-vindo à FLOCK. Crie seu servidor, abra canais e decore seu perfil na loja.',
    createdAt: now,
    reactions: { '🔥': creatorUser ? [ownerId] : [] },
    decorations: [],
  });
  flock.seeded = true;
  return flock;
}

function listOverview(store, user) {
  const flock = ensureFlock(store);
  const guilds = flock.guilds.map((g) => toPublicGuild(g, user ? user.id : ''));
  const myGuilds = guilds.filter((g) => g.joined);
  const purchased = flock.purchases.filter((p) => user && p.userId === user.id).map((p) => p.itemId);
  return {
    version: FLOCK_VERSION,
    guilds,
    myGuilds,
    discover: guilds.filter((g) => !g.joined),
    shop: SHOP_CATALOG.map((item) => ({ ...item, owned: purchased.includes(item.id) })),
    balance: user && user.veyra ? Number(user.veyra.balance || 0) : 0,
    canCreateGuild: guilds.filter((g) => g.isOwner).length < 5,
    isCreator: isCreator(user),
  };
}

function createGuild(store, user, payload = {}) {
  if (!user) throw new Error('Autenticação necessária.');
  const flock = ensureFlock(store);
  if (flock.guilds.length >= LIMITS.guilds) throw new Error('Limite de servidores atingido.');
  const owned = flock.guilds.filter((g) => g.ownerId === user.id).length;
  if (owned >= 5 && !isCreator(user)) throw new Error('Você já criou o máximo de 5 servidores.');
  const name = cleanText(payload.name, LIMITS.guildName);
  if (name.length < 2) throw new Error('Nome do servidor muito curto.');
  const now = Date.now();
  const guild = {
    id: makeId('gld'),
    name,
    icon: cleanText(payload.icon, 4) || '✦',
    theme: themeOrDefault(payload.theme),
    ownerId: user.id,
    createdAt: now,
    memberIds: [user.id],
    channels: [
      { id: makeId('chn'), name: 'geral', topic: 'Canal principal', createdAt: now },
      { id: makeId('chn'), name: 'regras', topic: 'Regras do servidor', createdAt: now },
    ],
  };
  flock.guilds.push(guild);
  Accounts.appendSecurityEvent(user, 'flock_create_guild', name);
  return toPublicGuild(guild, user.id);
}

function joinGuild(store, user, guildId) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  if (!guild.memberIds.includes(user.id)) {
    if (guild.memberIds.length >= LIMITS.membersPerGuild) throw new Error('Servidor cheio.');
    guild.memberIds.push(user.id);
  }
  return toPublicGuild(guild, user.id);
}

function leaveGuild(store, user, guildId) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  if (guild.ownerId === user.id) throw new Error('O dono não pode sair do próprio servidor.');
  guild.memberIds = guild.memberIds.filter((id) => id !== user.id);
  return toPublicGuild(guild, user.id);
}

function createChannel(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, payload.guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  if (!isGuildOwner(guild, user) && !isCreator(user)) {
    throw new Error('Apenas o dono do servidor pode criar canais.');
  }
  if (guild.channels.length >= LIMITS.channelsPerGuild) throw new Error('Limite de canais atingido.');
  const name = cleanChannelName(payload.name);
  if (guild.channels.some((c) => c.name === name)) throw new Error('Já existe um canal com esse nome.');
  const channel = {
    id: makeId('chn'),
    name,
    topic: cleanText(payload.topic, LIMITS.topic),
    createdAt: Date.now(),
  };
  guild.channels.push(channel);
  return { id: channel.id, name: channel.name, topic: channel.topic, type: 'text' };
}

function updateGuild(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, payload.guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  if (!isGuildOwner(guild, user) && !isCreator(user)) {
    throw new Error('Apenas o dono do servidor pode alterar configurações.');
  }
  if (payload.name !== undefined) {
    const name = cleanText(payload.name, LIMITS.guildName);
    if (name.length < 2) throw new Error('Nome do servidor muito curto.');
    guild.name = name;
  }
  if (payload.icon !== undefined) guild.icon = cleanText(payload.icon, 4) || guild.icon;
  if (payload.theme !== undefined) guild.theme = themeOrDefault(payload.theme);
  return toPublicGuild(guild, user.id);
}

function listMessages(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, payload.guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  const channel = guild.channels.find((c) => c.id === payload.channelId);
  if (!channel) throw new Error('Canal não encontrado.');
  const members = guild.memberIds
    .map((id) => store.users.find((u) => u.id === id))
    .filter(Boolean)
    .map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName || u.username,
      avatar: Accounts.isSafeImageDataUrl(u.avatar) ? u.avatar : '',
      status: u.status?.state || 'online',
      isCreator: isCreator(u),
    }));
  const messages = flock.messages
    .filter((m) => m.guildId === guild.id && m.channelId === channel.id)
    .slice(-120)
    .map((m) => toPublicMessage(m, user.id));
  return {
    guild: toPublicGuild(guild, user.id),
    channel: { id: channel.id, name: channel.name, topic: channel.topic || '' },
    members,
    messages,
  };
}

function sendMessage(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const guild = findGuild(flock, payload.guildId);
  if (!guild) throw new Error('Servidor não encontrado.');
  if (!guild.memberIds.includes(user.id)) throw new Error('Entre no servidor para enviar mensagens.');
  const channel = guild.channels.find((c) => c.id === payload.channelId);
  if (!channel) throw new Error('Canal não encontrado.');
  const text = cleanText(payload.text, LIMITS.messageText);
  if (!text) throw new Error('Mensagem vazia.');
  const inChannel = flock.messages.filter((m) => m.channelId === channel.id);
  if (inChannel.length >= LIMITS.messagesPerChannel) {
    const oldest = inChannel[0];
    flock.messages = flock.messages.filter((m) => m.id !== oldest.id);
  }
  const decorations = Shop.getInventory(store, user)
    .filter((i) => i.owned && i.kind !== 'banner')
    .map((i) => i.id);
  const message = {
    id: makeId('msg'),
    guildId: guild.id,
    channelId: channel.id,
    authorId: user.id,
    authorName: user.displayName || user.username,
    text,
    createdAt: Date.now(),
    reactions: {},
    decorations,
  };
  flock.messages.push(message);
  return toPublicMessage(message, user.id);
}

function reactMessage(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const msg = flock.messages.find((m) => m.id === payload.messageId);
  if (!msg) throw new Error('Mensagem não encontrada.');
  const guild = findGuild(flock, msg.guildId);
  if (!guild || !guild.memberIds.includes(user.id)) throw new Error('Entre no servidor para reagir.');
  const emoji = cleanText(payload.emoji, 8) || '🔥';
  if (!msg.reactions) msg.reactions = {};
  const users = Array.isArray(msg.reactions[emoji]) ? msg.reactions[emoji] : [];
  msg.reactions[emoji] = users.includes(user.id) ? users.filter((id) => id !== user.id) : [...users, user.id];
  if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
  return toPublicMessage(msg, user.id);
}

function deleteMessage(store, user, payload = {}) {
  const flock = ensureFlock(store);
  const msg = flock.messages.find((m) => m.id === payload.messageId);
  if (!msg) throw new Error('Mensagem não encontrada.');
  if (msg.authorId !== user.id && !isCreator(user)) {
    throw new Error('Você só pode apagar suas próprias mensagens.');
  }
  flock.messages = flock.messages.filter((m) => m.id !== msg.id);
  return { deleted: true, id: msg.id };
}

function purchaseItem(store, user, payload = {}) {
  ensureFlock(store);
  return Shop.purchaseItem(store, user, payload.itemId);
}

function myDecorations(store, user) {
  ensureFlock(store);
  return Shop.getInventory(store, user);
}

module.exports = {
  FLOCK_VERSION,
  LIMITS,
  THEMES,
  SHOP_CATALOG,
  ensureFlock,
  seedDefaults,
  listOverview,
  createGuild,
  joinGuild,
  leaveGuild,
  createChannel,
  updateGuild,
  listMessages,
  sendMessage,
  reactMessage,
  deleteMessage,
  purchaseItem,
  myDecorations,
  cleanChannelName,
};
