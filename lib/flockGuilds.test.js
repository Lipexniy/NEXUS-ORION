const test = require('node:test');
const assert = require('node:assert');
const Flock = require('./flockGuilds');

const CREATOR_EMAIL = 'fellipealvesdossantosreidelas@gmail.com';

function makeStore() {
  const creator = {
    id: 'u_creator',
    username: 'cane_wyizard',
    displayName: 'Fellipe',
    role: 'creator',
    email: CREATOR_EMAIL,
    emailVerified: true,
    veyra: { balance: 5000, ledger: [] },
  };
  const member = {
    id: 'u_member',
    username: 'orion',
    displayName: 'Orion',
    role: 'user',
    email: 'orion@example.com',
    emailVerified: true,
    veyra: { balance: 1000, ledger: [] },
  };
  const broke = {
    id: 'u_broke',
    username: 'novato',
    displayName: 'Novato',
    role: 'user',
    email: 'novato@example.com',
    veyra: { balance: 10, ledger: [] },
  };
  return { version: 1, users: [creator, member, broke] };
}

function seeded() {
  const store = makeStore();
  const creator = store.users[0];
  Flock.seedDefaults(store, creator);
  return { store, creator, member: store.users[1], broke: store.users[2] };
}

test('seedDefaults cria servidores padrão e visão geral do Criador', () => {
  const { store, creator } = seeded();
  const overview = Flock.listOverview(store, creator);
  assert.equal(overview.version, Flock.FLOCK_VERSION);
  assert.equal(overview.guilds.length, 2);
  assert.equal(overview.myGuilds.length, 2);
  assert.equal(overview.isCreator, true);
  assert.equal(overview.balance, 5000);
  assert.ok(overview.guilds[0].channels.length >= 2);
  assert.ok(overview.shop.length > 0);
  assert.ok(overview.shop.every((i) => i.owned === false));
});

test('seedDefaults é idempotente', () => {
  const { store, creator } = seeded();
  Flock.seedDefaults(store, creator);
  assert.equal(store.flock.guilds.length, 2);
});

test('createGuild cria servidor com dono, canais e membro', () => {
  const { store, member } = seeded();
  const guild = Flock.createGuild(store, member, { name: '  Estúdio Orion  ', theme: 'nebula' });
  assert.equal(guild.name, 'Estúdio Orion');
  assert.equal(guild.isOwner, true);
  assert.equal(guild.joined, true);
  assert.equal(guild.theme, 'nebula');
  assert.equal(guild.channels.length, 2);
  const overview = Flock.listOverview(store, member);
  assert.ok(overview.myGuilds.some((g) => g.id === guild.id));
});

test('createGuild valida nome curto', () => {
  const { store, member } = seeded();
  assert.throws(() => Flock.createGuild(store, member, { name: 'a' }), /muito curto/);
});

test('joinGuild e leaveGuild respeitam dono', () => {
  const { store, creator, member } = seeded();
  const guild = store.flock.guilds[0];
  const joined = Flock.joinGuild(store, member, guild.id);
  assert.equal(joined.joined, true);
  assert.equal(joined.memberCount, 2);
  assert.throws(() => Flock.leaveGuild(store, creator, guild.id), /dono/);
  const left = Flock.leaveGuild(store, member, guild.id);
  assert.equal(left.joined, false);
});

test('createChannel exige dono e evita duplicados', () => {
  const { store, creator, member } = seeded();
  const guild = store.flock.guilds[0];
  Flock.joinGuild(store, member, guild.id);
  assert.throws(
    () => Flock.createChannel(store, member, { guildId: guild.id, name: 'novo' }),
    /Apenas o dono/,
  );
  const channel = Flock.createChannel(store, creator, { guildId: guild.id, name: 'Novo Canal!' });
  assert.equal(channel.name, 'novo-canal');
  assert.throws(
    () => Flock.createChannel(store, creator, { guildId: guild.id, name: 'novo-canal' }),
    /Já existe/,
  );
});

test('cleanChannelName normaliza e mantém fallback', () => {
  assert.equal(Flock.cleanChannelName('  Dev Luau  '), 'dev-luau');
  assert.equal(Flock.cleanChannelName('###'), 'canal');
});

test('sendMessage exige associação e sanitiza texto', () => {
  const { store, creator, member } = seeded();
  const guild = store.flock.guilds[0];
  const channel = guild.channels[0];
  assert.throws(
    () => Flock.sendMessage(store, member, { guildId: guild.id, channelId: channel.id, text: 'oi' }),
    /Entre no servidor/,
  );
  Flock.joinGuild(store, member, guild.id);
  const msg = Flock.sendMessage(store, member, { guildId: guild.id, channelId: channel.id, text: '  olá FLOCK  ' });
  assert.equal(msg.text, 'olá FLOCK');
  assert.equal(msg.authorName, 'Orion');
  assert.throws(
    () => Flock.sendMessage(store, creator, { guildId: guild.id, channelId: channel.id, text: '   ' }),
    /vazia/,
  );
  const listing = Flock.listMessages(store, creator, { guildId: guild.id, channelId: channel.id });
  assert.ok(listing.messages.some((m) => m.id === msg.id));
  assert.equal(listing.members.length, 2);
});

test('reactMessage alterna reação do usuário', () => {
  const { store, creator } = seeded();
  const guild = store.flock.guilds[0];
  const channel = guild.channels[0];
  const msg = Flock.sendMessage(store, creator, { guildId: guild.id, channelId: channel.id, text: 'reagir' });
  const on = Flock.reactMessage(store, creator, { messageId: msg.id, emoji: '🔥' });
  const fire = on.reactions.find((r) => r.emoji === '🔥');
  assert.equal(fire.count, 1);
  assert.equal(fire.mine, true);
  const off = Flock.reactMessage(store, creator, { messageId: msg.id, emoji: '🔥' });
  assert.equal(off.reactions.find((r) => r.emoji === '🔥'), undefined);
});

test('deleteMessage só permite autor ou Criador', () => {
  const { store, creator, member } = seeded();
  const guild = store.flock.guilds[0];
  const channel = guild.channels[0];
  Flock.joinGuild(store, member, guild.id);
  const msg = Flock.sendMessage(store, member, { guildId: guild.id, channelId: channel.id, text: 'apagar' });
  assert.throws(
    () => Flock.deleteMessage(store, creator === member ? creator : store.users[2], { messageId: msg.id }),
    /próprias mensagens/,
  );
  assert.equal(Flock.deleteMessage(store, creator, { messageId: msg.id }).deleted, true);
});

test('purchaseItem debita VEYRA, impede compra duplicada e registra decoração', () => {
  const { store, member, broke } = seeded();
  const item = Flock.SHOP_CATALOG.find((i) => i.id === 'deco_badge_flock');
  const purchase = Flock.purchaseItem(store, member, { itemId: item.id });
  assert.equal(purchase.alreadyOwned, false);
  assert.equal(purchase.balance, 1000 - item.price);
  assert.equal(member.veyra.balance, 1000 - item.price);
  assert.ok(member.veyra.ledger[0].reason.includes(item.id));
  const again = Flock.purchaseItem(store, member, { itemId: item.id });
  assert.equal(again.alreadyOwned, true);
  assert.equal(member.veyra.balance, 1000 - item.price);
  assert.throws(() => Flock.purchaseItem(store, broke, { itemId: 'deco_frame_glow' }), /VEYRA insuficiente/);
  const decos = Flock.myDecorations(store, member).map((i) => i.id);
  assert.deepEqual(decos, [item.id]);
});

test('mensagens carregam decorações compradas no autor', () => {
  const { store, creator } = seeded();
  Flock.purchaseItem(store, creator, { itemId: 'deco_badge_orion' });
  const guild = store.flock.guilds[0];
  const msg = Flock.sendMessage(store, creator, {
    guildId: guild.id,
    channelId: guild.channels[0].id,
    text: 'com selo',
  });
  assert.ok(msg.decorations.includes('deco_badge_orion'));
});
