const Accounts = require('../lib/accountsCore');
const Settings = require('../lib/settingsCore');
const { getCurrentUser, checkSameOrigin, setUserSessionCookie } = require('./auth');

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
  return { data: body || {} };
}

function applyProfilePatchToUser(user, patch = {}, store) {
  const errors = [];

  if (patch.displayName !== undefined) {
    const cleanName = Accounts.sanitizeText(patch.displayName, 36);
    if (cleanName.length < 2) errors.push('Nome de exibição deve ter pelo menos 2 caracteres.');
    else user.displayName = cleanName;
  }

  if (patch.username !== undefined) {
    const uname = Accounts.normalizeUsername(patch.username);
    if (!Accounts.isValidUsername(uname)) {
      errors.push('Username inválido. Use 3 a 24 caracteres (a-z, 0-9, ., _, -).');
    } else if (uname !== user.username && store.users.some((u) => u.id !== user.id && u.username === uname)) {
      errors.push('Este username já está em uso por outra conta.');
    } else {
      user.username = uname;
    }
  }

  if (patch.bio !== undefined) {
    user.bio = Accounts.sanitizeMultilineText(patch.bio, 400);
  }

  if (patch.region !== undefined) {
    if (Accounts.ALLOWED_REGIONS.includes(patch.region)) {
      user.region = patch.region;
    } else {
      errors.push('Região selecionada inválida.');
    }
  }

  if (patch.status !== undefined && typeof patch.status === 'object' && patch.status !== null) {
    const curStatus = user.status || { state: 'online', text: '' };
    const nextState = Accounts.ALLOWED_STATUSES.includes(patch.status.state) ? patch.status.state : curStatus.state;
    const nextText = patch.status.text !== undefined
      ? Accounts.sanitizeText(patch.status.text, 60)
      : curStatus.text;
    user.status = { state: nextState, text: nextText };
  }

  if (patch.avatar !== undefined) {
    const curAvatar = typeof user.avatar === 'object' && user.avatar !== null ? user.avatar : { url: typeof user.avatar === 'string' ? user.avatar : '', posX: 50, posY: 50, scale: 100 };
    if (typeof patch.avatar === 'object' && patch.avatar !== null) {
      const urlVal = patch.avatar.url !== undefined ? patch.avatar.url : curAvatar.url;
      if (!Accounts.isSafeImageDataUrl(urlVal)) {
        errors.push('Imagem de avatar inválida ou acima do limite.');
      } else {
        const posX = Math.max(0, Math.min(100, Math.round(Number(patch.avatar.posX ?? curAvatar.posX ?? 50))));
        const posY = Math.max(0, Math.min(100, Math.round(Number(patch.avatar.posY ?? curAvatar.posY ?? 50))));
        const scale = Math.max(50, Math.min(350, Math.round(Number(patch.avatar.scale ?? curAvatar.scale ?? 100))));
        user.avatar = { url: urlVal || '', posX, posY, scale };
      }
    } else {
      const urlVal = patch.avatar;
      if (!Accounts.isSafeImageDataUrl(urlVal)) {
        errors.push('Imagem de avatar inválida ou acima do limite.');
      } else {
        user.avatar = {
          url: urlVal || '',
          posX: curAvatar.posX ?? 50,
          posY: curAvatar.posY ?? 50,
          scale: curAvatar.scale ?? 100,
        };
      }
    }
  }

  if (patch.banner !== undefined && typeof patch.banner === 'object' && patch.banner !== null) {
    const curBanner = user.banner || { url: '', posX: 50, posY: 50, scale: 100 };
    const urlVal = patch.banner.url !== undefined ? patch.banner.url : curBanner.url;
    if (!Accounts.isSafeImageDataUrl(urlVal)) {
      errors.push('Imagem de banner inválida ou acima do limite.');
    } else {
      const posX = Math.max(0, Math.min(100, Math.round(Number(patch.banner.posX ?? curBanner.posX ?? 50))));
      const posY = Math.max(0, Math.min(100, Math.round(Number(patch.banner.posY ?? curBanner.posY ?? 50))));
      const scale = Math.max(50, Math.min(350, Math.round(Number(patch.banner.scale ?? curBanner.scale ?? 100))));
      user.banner = { url: urlVal || '', posX, posY, scale };
    }
  }

  if (patch.privacy !== undefined && typeof patch.privacy === 'object' && patch.privacy !== null) {
    const curP = user.privacy || {};
    user.privacy = {
      profileVisibility: patch.privacy.profileVisibility === 'restricted' ? 'restricted' : (patch.privacy.profileVisibility === 'public' ? 'public' : (curP.profileVisibility || 'public')),
      showRegion: patch.privacy.showRegion !== undefined ? Boolean(patch.privacy.showRegion) : curP.showRegion !== false,
      showInLeaderboard: patch.privacy.showInLeaderboard !== undefined ? Boolean(patch.privacy.showInLeaderboard) : curP.showInLeaderboard !== false,
      showStatus: patch.privacy.showStatus !== undefined ? Boolean(patch.privacy.showStatus) : curP.showStatus !== false,
      showLinked: patch.privacy.showLinked !== undefined ? Boolean(patch.privacy.showLinked) : curP.showLinked !== false,
    };
  }

  return errors;
}

module.exports = async function handler(req, res) {
  const url = new URL(req.url || '/api/accounts', 'http://localhost');
  const action = url.searchParams.get('action') || '';
  const currentUser = getCurrentUser(req);

  if (req.method === 'GET') {
    const store = Accounts.readStore();

    if (action === 'me') {
      if (!currentUser) return sendJson(res, 401, { error: 'Autenticação necessária.' });
      const isCreator = Accounts.isVerifiedCreatorUser(currentUser);
      const pendingVerifications = isCreator
        ? store.verificationRequests.filter((r) => r.status === 'pending').length
        : 0;
      return sendJson(res, 200, {
        ok: true,
        user: Accounts.toPrivateProfile(currentUser),
        pendingVerifications,
      });
    }

    if (action === 'profile') {
      const username = Accounts.normalizeUsername(url.searchParams.get('username') || '');
      if (!username) return sendJson(res, 400, { error: 'Username obrigatório.' });
      const target = store.users.find((u) => u.username === username);
      if (!target) return sendJson(res, 404, { error: 'Perfil não encontrado.' });
      const isSelf = Boolean(currentUser && currentUser.id === target.id);
      const isCreator = Accounts.isVerifiedCreatorUser(currentUser);
      if (target.privacy?.profileVisibility === 'restricted' && !isSelf && !isCreator) {
        return sendJson(res, 200, {
          ok: true,
          restricted: true,
          profile: {
            id: target.id,
            username: target.username,
            displayName: target.displayName,
            role: Accounts.enforceRoleIntegrity(target).role,
            isCreator: Accounts.isVerifiedCreatorUser(target),
            verified: Boolean(target.verified),
            profileVisibility: 'restricted',
          },
        });
      }
      return sendJson(res, 200, {
        ok: true,
        restricted: false,
        profile: Accounts.toPublicProfile(target),
      });
    }

    if (action === 'leaderboard') {
      const tab = url.searchParams.get('tab') === 'regional' ? 'regional' : 'global';
      const region = url.searchParams.get('region') || '';
      const rows = Accounts.getLeaderboard(store, {
        tab,
        region,
        viewerId: currentUser ? currentUser.id : null,
      });
      return sendJson(res, 200, {
        ok: true,
        tab,
        region: region || 'Todas',
        currency: {
          name: Accounts.CURRENCY_NAME,
          code: Accounts.CURRENCY_CODE,
          symbol: Accounts.CURRENCY_SYMBOL,
        },
        regions: Accounts.ALLOWED_REGIONS,
        entries: rows,
      });
    }

    if (action === 'verifications') {
      if (!currentUser) return sendJson(res, 401, { error: 'Autenticação necessária.' });
      const isCreator = Accounts.isVerifiedCreatorUser(currentUser);
      const mine = store.verificationRequests.filter((r) => r.userId === currentUser.id);
      if (!isCreator) {
        return sendJson(res, 200, {
          ok: true,
          isCreator: false,
          verificationStatus: currentUser.verificationStatus || (currentUser.verified ? 'approved' : 'none'),
          myRequests: mine,
          queue: [],
        });
      }
      return sendJson(res, 200, {
        ok: true,
        isCreator: true,
        verificationStatus: currentUser.verificationStatus || 'approved',
        myRequests: mine,
        queue: store.verificationRequests.slice(0, 80),
        verifiedAccounts: store.users
          .filter((u) => u.verified && !Accounts.isVerifiedCreatorUser(u))
          .map((u) => Accounts.toPublicProfile(u)),
      });
    }

    if (action === 'economy_admin') {
      if (!currentUser) return sendJson(res, 401, { error: 'Autenticação necessária.' });
      if (!Accounts.isVerifiedCreatorUser(currentUser)) {
        return sendJson(res, 403, { error: 'Acesso negado: permissão administrativa exclusiva do Criador verificado.' });
      }
      return sendJson(res, 200, {
        ok: true,
        economy: Accounts.getEconomySummary(store),
        selfBalance: Math.max(0, Number(currentUser.veyra?.balance || 0)),
      });
    }

    if (action === 'search_players') {
      if (!currentUser) return sendJson(res, 401, { error: 'Autenticação necessária.' });
      if (!Accounts.isVerifiedCreatorUser(currentUser)) {
        return sendJson(res, 403, { error: 'Acesso negado: pesquisa administrativa restrita ao Criador verificado.' });
      }
      const q = url.searchParams.get('q') || '';
      const includeSelf = url.searchParams.get('includeSelf') !== '0';
      const players = Accounts.searchPlayers(store, q, {
        limit: 20,
        excludeUserId: includeSelf ? null : currentUser.id,
      });
      return sendJson(res, 200, { ok: true, players });
    }

    if (action === 'settings') {
      if (!currentUser) return sendJson(res, 401, { error: 'Autenticação necessária.' });
      const settings = Settings.normalizeSettings(currentUser.settings);
      return sendJson(res, 200, {
        ok: true,
        settings,
        revision: settings.revision,
        isCreator: Accounts.isVerifiedCreatorUser(currentUser),
        canManageGlobal: Accounts.canManageGlobalConfig(currentUser),
        global: Accounts.getGlobalConfig(store),
        snapshot: Settings.buildDeviceSnapshot({ user: currentUser, settings }),
      });
    }

    if (action === 'global_config') {
      return sendJson(res, 200, {
        ok: true,
        global: Accounts.getGlobalConfig(store),
        canManage: Accounts.canManageGlobalConfig(currentUser),
      });
    }

    return sendJson(res, 400, { error: 'Ação GET inválida.' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { error: 'Origem da solicitação não permitida.' });
  }

  if (!currentUser) {
    return sendJson(res, 401, { error: 'Autenticação necessária para alterar dados da conta.' });
  }

  const parsed = parseBody(req);
  if (parsed.error) return sendJson(res, 400, { error: parsed.error });
  const body = parsed.data;
  const postAction = body.action || action;

  const store = Accounts.readStore();
  const idx = store.users.findIndex((u) => u.id === currentUser.id);
  if (idx < 0) return sendJson(res, 404, { error: 'Conta não encontrada.' });
  let user = Accounts.enforceRoleIntegrity(store.users[idx]);

  if (postAction === 'update_settings') {
    const merged = Settings.mergeSettings(user.settings, body.settings || body.patch || {});
    if (!Settings.isWithinSizeLimit(merged)) {
      return sendJson(res, 413, { error: 'Configurações acima do limite permitido.' });
    }
    user.settings = merged;
    user.updatedAt = Date.now();
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      settings: merged,
      revision: merged.revision,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'restore_settings') {
    // Restauração a partir do espelho do dispositivo. Só preenche o que o
    // servidor perdeu (container recriado); nunca sobrescreve dados mais novos.
    const snapshot = body.snapshot && typeof body.snapshot === 'object' ? body.snapshot : null;
    if (!snapshot) return sendJson(res, 400, { error: 'Snapshot ausente.' });
    const restored = { profile: false, settings: false };
    const serverProfileEmpty = !user.displayName && !Settings.hasProfileMedia(user);
    if (serverProfileEmpty && snapshot.profile && typeof snapshot.profile === 'object') {
      const errors = applyProfilePatchToUser(user, snapshot.profile, store);
      if (errors.length === 0) restored.profile = true;
    }
    const serverSettings = Settings.normalizeSettings(user.settings);
    const snapSettings = Settings.normalizeSettings(snapshot.settings);
    if (serverSettings.revision === 0 || snapSettings.revision > serverSettings.revision) {
      user.settings = { ...snapSettings, revision: serverSettings.revision + 1, updatedAt: Date.now() };
      restored.settings = true;
    }
    user.updatedAt = Date.now();
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      restored,
      settings: user.settings,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'admin_global_config') {
    if (!Accounts.canManageGlobalConfig(currentUser)) {
      return sendJson(res, 403, { error: 'Somente o Criador pode alterar as configurações globais do app.' });
    }
    let global;
    try {
      global = Accounts.setGlobalConfig(store, currentUser, body.config || body.patch || {});
    } catch (err) {
      return sendJson(res, 403, { error: err.message });
    }
    Accounts.writeStore(store);
    return sendJson(res, 200, { ok: true, global });
  }

  if (postAction === 'update_profile') {
    const errors = applyProfilePatchToUser(user, body, store);
    if (errors.length > 0) {
      return sendJson(res, 400, { error: errors[0] });
    }
    if (user.bio && user.bio.length >= 10 && user.displayName) {
      Accounts.creditVeyra(user, 100, 'Perfil completo no NEXUS', `profile-complete:${user.id}`);
    }
    if (user.avatar && user.banner?.url) {
      Accounts.creditVeyra(user, 75, 'Avatar e banner personalizados', `profile-media:${user.id}`);
    }
    user.updatedAt = Date.now();
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'update_password') {
    const newPassword = String(body.newPassword || '');
    const curPassword = String(body.currentPassword || '');
    if (user.passwordHash && !Accounts.verifyPassword(curPassword, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Senha atual incorreta.' });
    }
    try {
      user.passwordHash = Accounts.hashPassword(newPassword);
      user.sessionVersion = Number(user.sessionVersion || 1) + 1;
      Accounts.appendSecurityEvent(user, 'Senha atualizada', 'Alteração realizada nas configurações da conta');
      user.updatedAt = Date.now();
      store.users[idx] = Accounts.enforceRoleIntegrity(user);
      Accounts.writeStore(store);
      setUserSessionCookie(res, req, store.users[idx]);
      return sendJson(res, 200, { ok: true, user: Accounts.toPrivateProfile(store.users[idx]) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'update_creator_emblem') {
    if (!Accounts.isVerifiedCreatorUser(user)) {
      return sendJson(res, 403, {
        error: 'Acesso negado: apenas a conta exclusiva do Criador verificada pode editar o Emblema de Criador.',
      });
    }
    user.creatorEmblem = Accounts.sanitizeCreatorEmblem(body.creatorEmblem || body, user.creatorEmblem);
    user.updatedAt = Date.now();
    Accounts.appendSecurityEvent(user, 'Emblema de Criador atualizado', `${user.creatorEmblem.shape} · ${user.creatorEmblem.primaryColor}`);
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'apply_verification') {
    try {
      const reqObj = Accounts.submitVerificationRequest(store, user.id, body);
      Accounts.writeStore(store);
      const updated = store.users.find((u) => u.id === user.id);
      return sendJson(res, 201, {
        ok: true,
        request: reqObj,
        user: Accounts.toPrivateProfile(updated),
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'review_verification') {
    try {
      const result = Accounts.reviewVerificationRequest(store, user, body);
      Accounts.writeStore(store);
      return sendJson(res, 200, {
        ok: true,
        ...result,
      });
    } catch (err) {
      const code = /Acesso negado/i.test(err.message) ? 403 : 400;
      return sendJson(res, code, { error: err.message });
    }
  }

  if (postAction === 'veyra_reward') {
    const milestone = Accounts.sanitizeText(body.milestone || '', 48);
    const allowedRewards = {
      mission_completed: { amount: 120, reason: 'Missão concluída no NEXUS' },
      system_check: { amount: 40, reason: 'Verificação de integridade do sistema' },
      mine_pc_visit: { amount: 30, reason: 'Exploração inicial do modo Mine PC' },
    };
    const spec = allowedRewards[milestone];
    if (!spec) return sendJson(res, 400, { error: 'Marco de recompensa VEYRA inválido.' });
    const credit = Accounts.creditVeyra(user, spec.amount, spec.reason, `${milestone}:${user.id}:${body.refId || 'once'}`);
    user.updatedAt = Date.now();
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      credited: credit.credited,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'apply_chat_proposal') {
    const changes = body.changes && typeof body.changes === 'object' ? body.changes : null;
    if (!changes) return sendJson(res, 400, { error: 'Proposta de personalização inválida.' });

    if (changes.creatorEmblem !== undefined && !Accounts.isVerifiedCreatorUser(user)) {
      return sendJson(res, 403, {
        error: 'Apenas a conta exclusiva do Criador verificada pode aplicar alterações no Emblema de Criador.',
      });
    }

    const errors = applyProfilePatchToUser(user, changes, store);
    if (errors.length > 0) {
      return sendJson(res, 400, { error: errors[0] });
    }
    if (changes.creatorEmblem && Accounts.isVerifiedCreatorUser(user)) {
      user.creatorEmblem = Accounts.sanitizeCreatorEmblem(changes.creatorEmblem, user.creatorEmblem);
    }
    Accounts.appendSecurityEvent(user, 'Personalização via Chat aplicada', 'Alterações confirmadas pelo usuário');
    user.updatedAt = Date.now();
    store.users[idx] = Accounts.enforceRoleIntegrity(user);
    Accounts.writeStore(store);
    return sendJson(res, 200, {
      ok: true,
      user: Accounts.toPrivateProfile(store.users[idx]),
    });
  }

  if (postAction === 'admin_set_veyra') {
    try {
      const result = Accounts.adminSetVeyraBalance(store, user, body);
      Accounts.writeStore(store);
      const updatedActor = store.users.find((u) => u.id === user.id);
      return sendJson(res, 200, {
        ok: true,
        ...result,
        user: Accounts.toPrivateProfile(updatedActor),
      });
    } catch (err) {
      const code = /Acesso negado/i.test(err.message)
        ? 403
        : (/não encontrad/i.test(err.message) ? 404 : 400);
      return sendJson(res, code, { error: err.message });
    }
  }

  if (postAction === 'admin_transfer_veyra') {
    try {
      const result = Accounts.transferVeyra(store, user, body);
      Accounts.writeStore(store);
      return sendJson(res, 200, {
        ok: true,
        entry: result.entry,
        economy: result.economy,
        user: result.sender,
        recipient: result.recipient,
      });
    } catch (err) {
      const code = /Acesso negado/i.test(err.message)
        ? 403
        : (/não encontrad/i.test(err.message) ? 404 : 400);
      return sendJson(res, code, { error: err.message });
    }
  }

  return sendJson(res, 400, { error: 'Ação POST desconhecida.' });
};
