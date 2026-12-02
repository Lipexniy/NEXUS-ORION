const test = require('node:test');
const assert = require('node:assert/strict');
const Shop = require('./flockShopCore');
const Accounts = require('./accountsCore');

function makeUser(balance = 5000) {
  const user = { id: 'u_shop_1', email: 'loja@nexus.test', username: 'lojista' };
  user.veyra = Accounts.ensureUserVeyra(user);
  user.veyra.balance = balance;
  return user;
}

function makeStore(balance = 5000) {
  const user = makeUser(balance);
  return { users: [user], user };
}

test('ensureShop cria a estrutura da loja e é idempotente', () => {
  const store = makeStore();
  const first = Shop.ensureShop(store);
  const second = Shop.ensureShop(store);
  assert.equal(first, second);
  assert.ok(first.equipped && typeof first.equipped === 'object');
  assert.ok(first.version);
});

test('catálogo tem coleções, categorias e muitos itens vendáveis', () => {
  const stats = Shop.stats();
  assert.ok(stats.total >= 40, `esperado catálogo grande, obtido ${stats.total}`);
  assert.ok(stats.collections >= 8);
  assert.equal(Shop.COLLECTIONS.length, 8);
  assert.ok(Shop.CATEGORIES.some((c) => c.id === 'molduras'));
  assert.ok(Shop.CATEGORIES.some((c) => c.id === 'colecoes'));
  assert.ok(Shop.SELLABLE_ITEMS.length >= 40);
});

test('itens legados continuam resolvíveis (compatibilidade)', () => {
  for (const id of ['deco_frame_glow', 'deco_badge_orion', 'deco_banner_nebula']) {
    const item = Shop.findItem(id);
    assert.ok(item, `item legado ${id} deveria existir`);
    assert.equal(item.id, id);
  }
});

test('listCatalog filtra por categoria e devolve saldo e equipado', () => {
  const store = makeStore();
  const user = store.user;
  const data = Shop.listCatalog(store, user, { category: 'molduras' });
  assert.ok(Array.isArray(data.items));
  assert.ok(data.items.length > 0);
  assert.ok(data.items.every((i) => i.kind === 'frame'));
  assert.equal(typeof data.balance, 'number');
  assert.ok(data.categories.length >= 8);
});

test('listCatalog busca por nome', () => {
  const store = makeStore();
  const user = store.user;
  const target = Shop.SELLABLE_ITEMS[0];
  const data = Shop.listCatalog(store, user, { category: 'todos', query: target.name.slice(0, 4) });
  assert.ok(data.items.some((i) => i.id === target.id));
});

test('compra debita VEYRA uma única vez e registra no inventário', () => {
  const store = makeStore(3000);
  const user = store.user;
  const item = Shop.SELLABLE_ITEMS.find((i) => i.price <= 3000);
  const before = user.veyra.balance;

  const result = Shop.purchaseItem(store, user, item.id);
  assert.equal(result.owned, true);
  assert.equal(result.alreadyOwned, false);
  assert.equal(result.balance, before - item.price);
  assert.equal(user.veyra.balance, before - item.price);
  assert.ok(user.veyra.ledger.some((tx) => tx.reason === `flock_shop:${item.id}`));

  const again = Shop.purchaseItem(store, user, item.id);
  assert.equal(again.alreadyOwned, true);
  assert.equal(user.veyra.balance, before - item.price, 'não deve debitar duas vezes');

  const inv = Shop.getInventory(store, user);
  assert.ok(inv.some((i) => i.id === item.id && i.owned));
});

test('compra sem saldo suficiente é rejeitada', () => {
  const store = makeStore(0);
  const user = store.user;
  const item = Shop.SELLABLE_ITEMS[0];
  assert.throws(() => Shop.purchaseItem(store, user, item.id), /VEYRA insuficiente/i);
  assert.equal(user.veyra.balance, 0);
});

test('item inexistente é rejeitado', () => {
  const store = makeStore();
  assert.throws(() => Shop.purchaseItem(store, store.user, 'nao_existe'), /não encontrado|nao encontrado/i);
});

test('equipar exige posse e ocupa o slot correto', () => {
  const store = makeStore(9000);
  const user = store.user;
  const frame = Shop.SELLABLE_ITEMS.find((i) => i.kind === 'frame');
  const other = Shop.SELLABLE_ITEMS.find((i) => i.kind === 'frame' && i.id !== frame.id);

  assert.throws(() => Shop.equipItem(store, user, frame.id), /comprar|adquirir|possui/i);

  Shop.purchaseItem(store, user, frame.id);
  Shop.purchaseItem(store, user, other.id);

  const eq = Shop.equipItem(store, user, frame.id);
  assert.equal(eq.equipped.frame, frame.id);

  Shop.equipItem(store, user, other.id);
  const after = Shop.equippedDecorations(store, user.id);
  assert.equal(after.filter((id) => id === other.id).length, 1);
  assert.ok(!after.includes(frame.id), 'equipar outro item do mesmo slot substitui o anterior');

  const inv = Shop.getInventory(store, user);
  assert.ok(inv.find((i) => i.id === other.id).equipped);
  assert.ok(!inv.find((i) => i.id === frame.id).equipped);
});

test('remover decoração limpa o slot', () => {
  const store = makeStore(9000);
  const user = store.user;
  const badge = Shop.SELLABLE_ITEMS.find((i) => i.kind === 'badge');
  Shop.purchaseItem(store, user, badge.id);
  Shop.equipItem(store, user, badge.id);
  Shop.unequipSlot(store, user, 'badge');
  assert.ok(!Shop.equippedDecorations(store, user.id).includes(badge.id));
});

test('lista de itens por coleção devolve itens daquela coleção', () => {
  const store = makeStore();
  const collection = Shop.COLLECTIONS[0];
  const data = Shop.listCatalog(store, store.user, { category: 'todos', collection: collection.id });
  assert.ok(data.items.length > 0);
  assert.ok(data.items.every((i) => i.collection === collection.id));
});
