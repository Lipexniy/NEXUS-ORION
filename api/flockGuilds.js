/**
 * API da FLOCK estilo Discord.
 * GET  ?action=overview | channel | shop
 * POST { action: create_guild | join_guild | leave_guild | create_channel |
 *        update_guild | send_message | react | delete_message | purchase }
 */
const Accounts = require('../lib/accountsCore');
const Flock = require('../lib/flockGuilds');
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

function findCreator(store) {
  return store.users.find((u) => Accounts.isVerifiedCreatorUser(u)) || null;
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const action = url.searchParams.get('action') || 'overview';
  const sessionUser = getCurrentUser(req);

  if (!sessionUser) {
    return sendJson(res, 401, { error: 'Entre na sua conta para usar a FLOCK.' });
  }

  if (req.method === 'GET') {
    if (!checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Origem da solicitação não permitida.' });
    }
    const store = Accounts.readStore();
    const user = resolveStoreUser(store, sessionUser);
    const flock = Flock.ensureFlock(store);
    if (!flock.seeded || flock.guilds.length === 0) {
      Flock.seedDefaults(store, findCreator(store) || user);
      Accounts.writeStore(store);
    }

    try {
      if (action === 'overview') {
        return sendJson(res, 200, { ok: true, ...Flock.listOverview(store, user) });
      }
      if (action === 'channel') {
        const data = Flock.listMessages(store, user, {
          guildId: url.searchParams.get('guildId') || '',
          channelId: url.searchParams.get('channelId') || '',
        });
        return sendJson(res, 200, { ok: true, ...data });
      }
      if (action === 'shop') {
        const purchased = Flock.myDecorations(store, user).map((i) => i.id);
        return sendJson(res, 200, {
          ok: true,
          balance: Number(user.veyra?.balance || 0),
          items: Flock.SHOP_CATALOG.map((item) => ({ ...item, owned: purchased.includes(item.id) })),
        });
      }
      return sendJson(res, 400, { error: 'Ação GET inválida.' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Falha na FLOCK.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { error: 'Origem da solicitação não permitida.' });
  }

  const parsed = parseBody(req);
  if (parsed.error) return sendJson(res, 400, { error: parsed.error });
  const body = parsed.body;
  const postAction = String(body.action || action);

  const store = Accounts.readStore();
  const user = resolveStoreUser(store, sessionUser);
  if (!user) return sendJson(res, 401, { error: 'Conta não encontrada.' });
  Flock.ensureFlock(store);

  try {
    let result;
    switch (postAction) {
      case 'create_guild':
        result = { guild: Flock.createGuild(store, user, body) };
        break;
      case 'join_guild':
        result = { guild: Flock.joinGuild(store, user, body.guildId) };
        break;
      case 'leave_guild':
        result = { guild: Flock.leaveGuild(store, user, body.guildId) };
        break;
      case 'create_channel':
        result = { channel: Flock.createChannel(store, user, body) };
        break;
      case 'update_guild':
        result = { guild: Flock.updateGuild(store, user, body) };
        break;
      case 'send_message':
        result = { message: Flock.sendMessage(store, user, body) };
        break;
      case 'react':
        result = { message: Flock.reactMessage(store, user, body) };
        break;
      case 'delete_message':
        result = { deletion: Flock.deleteMessage(store, user, body) };
        break;
      case 'purchase':
        result = { purchase: Flock.purchaseItem(store, user, body) };
        break;
      default:
        return sendJson(res, 400, { error: 'Ação POST inválida.' });
    }
    Accounts.writeStore(store);
    return sendJson(res, 200, { ok: true, ...result, balance: Number(user.veyra?.balance || 0) });
  } catch (err) {
    const message = err.message || 'Falha na FLOCK.';
    const forbidden = /apenas|somente|dono|permiss/i.test(message);
    return sendJson(res, forbidden ? 403 : 400, { error: message });
  }
}

module.exports = handler;
