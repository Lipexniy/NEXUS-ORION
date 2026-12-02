/**
 * API da LOJA FLOCK.
 * GET  ?action=catalog|inventory [&category=&collection=&query=]
 * POST { action: purchase | equip | unequip, itemId | slot }
 */
const Accounts = require('../lib/accountsCore');
const Shop = require('../lib/flockShopCore');
const { getCurrentUser, checkSameOrigin } = require('./auth');

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return { error: 'JSON inválido.' };
    }
  }
  if (!body || typeof body !== 'object') return { error: 'Corpo da requisição ausente.' };
  return { body };
}

function resolveStoreUser(store, sessionUser) {
  if (!sessionUser) return null;
  return store.users.find((u) => u.id === sessionUser.id) || sessionUser;
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const action = url.searchParams.get('action') || 'catalog';
  const sessionUser = getCurrentUser(req);

  if (!sessionUser) {
    return sendJson(res, 401, { error: 'Entre na sua conta para acessar a Loja FLOCK.' });
  }
  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { error: 'Origem da solicitação não permitida.' });
  }

  const store = Accounts.readStore();
  const user = resolveStoreUser(store, sessionUser);
  if (!user) return sendJson(res, 401, { error: 'Conta não encontrada.' });
  Shop.ensureShop(store);

  if (req.method === 'GET') {
    try {
      if (action === 'inventory') {
        return sendJson(res, 200, {
          ok: true,
          items: Shop.getInventory(store, user),
          balance: Number(user.veyra?.balance || 0),
          equipped: Shop.ensureShop(store).equipped[user.id] || {},
        });
      }
      if (action === 'catalog') {
        const data = Shop.listCatalog(store, user, {
          category: url.searchParams.get('category') || 'destaques',
          collection: url.searchParams.get('collection') || '',
          query: url.searchParams.get('query') || '',
        });
        return sendJson(res, 200, { ok: true, ...data });
      }
      return sendJson(res, 400, { error: 'Ação GET inválida.' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Falha na loja.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  const parsed = parseBody(req);
  if (parsed.error) return sendJson(res, 400, { error: parsed.error });
  const body = parsed.body;
  const postAction = String(body.action || '');

  try {
    let result;
    switch (postAction) {
      case 'purchase':
        result = { purchase: Shop.purchaseItem(store, user, body.itemId) };
        break;
      case 'equip':
        result = { equip: Shop.equipItem(store, user, body.itemId) };
        break;
      case 'unequip':
        result = { equip: Shop.unequipSlot(store, user, body.slot) };
        break;
      default:
        return sendJson(res, 400, { error: 'Ação POST inválida.' });
    }
    Accounts.writeStore(store);
    return sendJson(res, 200, { ok: true, ...result, balance: Number(user.veyra?.balance || 0) });
  } catch (err) {
    const message = err.message || 'Falha na loja.';
    const forbidden = /precisa comprar|apenas|permiss/i.test(message);
    return sendJson(res, forbidden ? 403 : 400, { error: message });
  }
}

module.exports = handler;
