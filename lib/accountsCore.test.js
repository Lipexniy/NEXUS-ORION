const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const Accounts = require('./accountsCore');
const authHandler = require('../api/auth');
const accountsHandler = require('../api/accounts');

function createTempStorePath(suffix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `nexus-acct-${suffix}-`));
  return { dir, filePath: path.join(dir, 'nexus-accounts.json') };
}

function createMockRes() {
  const headers = {};
  let body = '';
  return {
    statusCode: 200,
    headers,
    getHeader(k) {
      return headers[String(k).toLowerCase()];
    },
    setHeader(k, v) {
      headers[String(k).toLowerCase()] = v;
    },
    write(chunk) {
      body += chunk;
    },
    end(chunk) {
      if (chunk) body += chunk;
    },
    json() {
      return JSON.parse(body || '{}');
    },
    cookieHeader() {
      const sc = headers['set-cookie'];
      const list = Array.isArray(sc) ? sc : (sc ? [sc] : []);
      return list.map((c) => String(c).split(';')[0]).join('; ');
    },
  };
}

test('Creator exclusivity is enforced strictly on email + verified status', () => {
  const store = { users: [], verificationRequests: [] };

  const unverifiedCreatorEmail = Accounts.createUserRecord({
    username: 'fakecreator',
    displayName: 'Fake Creator',
    email: Accounts.CREATOR_EMAIL,
    emailVerified: false,
    password: 'password123',
    creatorPasscodeOk: false,
  }, store);
  assert.equal(unverifiedCreatorEmail.role, 'member');
  assert.equal(unverifiedCreatorEmail.verified, false);
  assert.equal(unverifiedCreatorEmail.creatorEmblem, null);
  assert.equal(Accounts.isVerifiedCreatorUser(unverifiedCreatorEmail), false);

  const member = Accounts.createUserRecord({
    username: 'normaluser',
    displayName: 'Normal User',
    email: 'member@example.com',
    emailVerified: true,
    password: 'password123',
  }, store);
  assert.equal(member.role, 'member');
  assert.equal(member.veyra.balance, 250);

  // Tampering attempt via enforceRoleIntegrity must strip creator privileges
  const tampered = Accounts.enforceRoleIntegrity({
    ...member,
    role: 'creator',
    badges: ['criador', 'early_member'],
    creatorEmblem: { shape: 'crown', primaryColor: '#ff0000' },
  });
  assert.equal(tampered.role, 'member');
  assert.equal(tampered.creatorEmblem, null);
  assert.equal(tampered.badges.includes('criador'), false);

  // Legitimate verified Creator
  const creator = Accounts.createUserRecord({
    username: 'lipex_creator',
    displayName: 'Lipex_ttrem7',
    email: Accounts.CREATOR_EMAIL,
    emailVerified: true,
    creatorPasscodeOk: true,
  }, store);
  assert.equal(creator.role, 'creator');
  assert.equal(creator.verified, true);
  assert.equal(Accounts.isVerifiedCreatorUser(creator), true);
  assert.ok(creator.creatorEmblem && creator.creatorEmblem.shape);
  assert.equal(creator.veyra.balance, 2450);
  assert.equal(creator.badges.includes('criador'), true);
});

test('VEYRA currency crediting is idempotent and bounds-checked', () => {
  const store = { users: [], verificationRequests: [] };
  const user = Accounts.createUserRecord({
    username: 'veyrauser',
    email: 'veyra@example.com',
    password: 'password123',
  }, store);

  assert.equal(user.veyra.balance, 250);

  const first = Accounts.creditVeyra(user, 100, 'Missão teste', 'mission:1');
  assert.equal(first.credited, true);
  assert.equal(user.veyra.balance, 350);

  // Duplicate idempotencyKey must not credit again
  const dup = Accounts.creditVeyra(user, 100, 'Missão teste', 'mission:1');
  assert.equal(dup.credited, false);
  assert.equal(dup.duplicate, true);
  assert.equal(user.veyra.balance, 350);

  // Invalid / negative amounts rejected
  const neg = Accounts.creditVeyra(user, -50, 'Inválido', 'neg:1');
  assert.equal(neg.credited, false);
  assert.equal(user.veyra.balance, 350);
});

test('Verification lifecycle: member submits, Creator approves (+500 VEYRA) and revokes', () => {
  const store = { users: [], verificationRequests: [] };
  const member = Accounts.createUserRecord({
    username: 'applicant1',
    email: 'applicant1@example.com',
    password: 'password123',
  }, store);
  const creator = Accounts.createUserRecord({
    username: 'creator_official',
    email: Accounts.CREATOR_EMAIL,
    emailVerified: true,
  }, store);
  store.users.push(member, creator);

  const reqObj = Accounts.submitVerificationRequest(store, member.id, {
    category: 'Developer Luau',
    reason: 'Contribuo com módulos avançados e mapas para a comunidade NEXUS.',
    evidence: 'https://github.com/example/nexus-modules',
  });
  assert.equal(reqObj.status, 'pending');
  assert.equal(member.verificationStatus, 'pending');

  // Non-creator cannot approve
  assert.throws(() => {
    Accounts.reviewVerificationRequest(store, member, { requestId: reqObj.id, decision: 'approve' });
  }, /Acesso negado/i);

  // Creator approves
  const approved = Accounts.reviewVerificationRequest(store, creator, {
    requestId: reqObj.id,
    decision: 'approve',
    note: 'Aprovado oficialmente',
  });
  assert.equal(approved.user.verified, true);
  assert.equal(member.verificationStatus, 'approved');
  assert.equal(member.veyra.balance, 750); // 250 welcome + 500 verified bonus

  // Creator revokes
  const revoked = Accounts.reviewVerificationRequest(store, creator, {
    userId: member.id,
    requestId: reqObj.id,
    decision: 'revoke',
    note: 'Revogação de teste',
  });
  assert.equal(revoked.user.verified, false);
  assert.equal(member.verificationStatus, 'revoked');
  assert.equal(member.badges.includes('verified'), false);
});

test('Leaderboard sorts by VEYRA descending and enforces privacy filters', () => {
  const store = { users: [], verificationRequests: [] };
  const u1 = Accounts.createUserRecord({ username: 'alpha', email: 'a@example.com', region: 'BR-Sudeste', password: 'password123' }, store);
  const u2 = Accounts.createUserRecord({ username: 'bravo', email: 'b@example.com', region: 'BR-Sul', password: 'password123' }, store);
  const u3 = Accounts.createUserRecord({ username: 'charlie', email: 'c@example.com', region: 'BR-Sudeste', password: 'password123' }, store);

  Accounts.creditVeyra(u2, 500, 'Rank up', 'k2');
  Accounts.creditVeyra(u3, 900, 'Hidden leader', 'k3');
  u3.privacy.showInLeaderboard = false;

  store.users.push(u1, u2, u3);

  // Viewer u1 should not see u3 because showInLeaderboard === false
  const globalForU1 = Accounts.getLeaderboard(store, { tab: 'global', viewerId: u1.id });
  assert.deepEqual(globalForU1.map((r) => r.username), ['bravo', 'alpha']);
  assert.equal(globalForU1[0].rank, 1);
  assert.equal(globalForU1[1].isSelf, true);

  // Self viewer u3 sees themselves
  const globalForU3 = Accounts.getLeaderboard(store, { tab: 'global', viewerId: u3.id });
  assert.deepEqual(globalForU3.map((r) => r.username), ['charlie', 'bravo', 'alpha']);

  // Regional filter respects region & privacy
  const regionalSudeste = Accounts.getLeaderboard(store, { tab: 'regional', region: 'BR-Sudeste', viewerId: u1.id });
  assert.deepEqual(regionalSudeste.map((r) => r.username), ['alpha']);
});

test('parseChatCustomizationIntent parses profile updates and protects Creator Emblem', () => {
  const store = { users: [], verificationRequests: [] };
  const member = Accounts.createUserRecord({ username: 'm1', email: 'm1@example.com', password: 'password123' }, store);
  const creator = Accounts.createUserRecord({ username: 'c1', email: Accounts.CREATOR_EMAIL, emailVerified: true }, store);

  const bioIntent = Accounts.parseChatCustomizationIntent('Mude minha bio para "Engenheiro de sistemas NEXUS"', member);
  assert.ok(bioIntent);
  assert.equal(bioIntent.blockedReason, null);
  assert.equal(bioIntent.changes.bio, 'Engenheiro de sistemas NEXUS');

  const blockedEmblem = Accounts.parseChatCustomizationIntent('Altere o meu emblema de criador para coroa dourada com brilho', member);
  assert.ok(blockedEmblem);
  assert.ok(blockedEmblem.blockedReason);
  assert.equal(blockedEmblem.changes.creatorEmblem, undefined);

  const creatorEmblem = Accounts.parseChatCustomizationIntent('Altere o meu emblema de criador para escudo dourado com raio e brilho intenso', creator);
  assert.ok(creatorEmblem);
  assert.equal(creatorEmblem.blockedReason, null);
  assert.equal(creatorEmblem.changes.creatorEmblem.shape, 'shield');
  assert.equal(creatorEmblem.changes.creatorEmblem.symbol, 'bolt');
  assert.equal(creatorEmblem.changes.creatorEmblem.primaryColor, '#f59e0b');
});

test('HTTP authorization boundary: non-creator receives 403 on update_creator_emblem and review_verification', async () => {
  const prevFile = process.env.NEXUS_ACCOUNTS_FILE;
  const prevPass = process.env.NEXUS_CREATOR_PASSCODE;
  const prevSecret = process.env.NEXUS_SESSION_SECRET;
  const tmp = createTempStorePath('http');
  process.env.NEXUS_ACCOUNTS_FILE = tmp.filePath;
  process.env.NEXUS_CREATOR_PASSCODE = 'test-creator-pass-2026';
  process.env.NEXUS_SESSION_SECRET = 'test-session-secret-nexus';

  try {
    // Register regular user
    const regMemberRes = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'register',
        username: 'tester01',
        displayName: 'Tester 01',
        email: 'tester01@example.com',
        password: 'password123',
      },
    }, regMemberRes);
    assert.equal(regMemberRes.statusCode, 201);
    const memberCookie = regMemberRes.cookieHeader();
    assert.ok(memberCookie.includes('nexus_user_session='));

    // Non-creator tries update_creator_emblem -> 403
    const forbidEmblemRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=update_creator_emblem',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: memberCookie },
      body: { shape: 'crown', primaryColor: '#2ac8ff' },
    }, forbidEmblemRes);
    assert.equal(forbidEmblemRes.statusCode, 403);

    // Non-creator tries review_verification -> 403
    const forbidReviewRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=review_verification',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: memberCookie },
      body: { decision: 'approve', userId: regMemberRes.json().user.id },
    }, forbidReviewRes);
    assert.equal(forbidReviewRes.statusCode, 403);

    // Register Creator with passcode
    const regCreatorRes = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'register',
        username: 'lipex_ttrem7',
        displayName: 'Lipex_ttrem7',
        email: Accounts.CREATOR_EMAIL,
        password: 'creatorPassword99',
        creatorPasscode: 'test-creator-pass-2026',
      },
    }, regCreatorRes);
    assert.equal(regCreatorRes.statusCode, 201);
    assert.equal(regCreatorRes.json().user.role, 'creator');
    const creatorCookie = regCreatorRes.cookieHeader();

    // Creator can update creator emblem -> 200
    const allowEmblemRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=update_creator_emblem',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: creatorCookie },
      body: { shape: 'crown', symbol: 'infinity', primaryColor: '#f59e0b', glow: 92 },
    }, allowEmblemRes);
    assert.equal(allowEmblemRes.statusCode, 200);
    assert.equal(allowEmblemRes.json().user.creatorEmblem.shape, 'crown');
    assert.equal(allowEmblemRes.json().user.creatorEmblem.symbol, 'infinity');

    // Non-creator receives 403 on economy_admin, search_players, admin_set_veyra, and admin_transfer_veyra
    const forbidEconRes = createMockRes();
    await accountsHandler({
      method: 'GET',
      url: '/api/accounts?action=economy_admin',
      headers: { host: 'localhost:3000', cookie: memberCookie },
    }, forbidEconRes);
    assert.equal(forbidEconRes.statusCode, 403);

    const forbidSearchRes = createMockRes();
    await accountsHandler({
      method: 'GET',
      url: '/api/accounts?action=search_players&q=tester',
      headers: { host: 'localhost:3000', cookie: memberCookie },
    }, forbidSearchRes);
    assert.equal(forbidSearchRes.statusCode, 403);

    const forbidSetRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=admin_set_veyra',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: memberCookie },
      body: { target: 'system', amount: 999999 },
    }, forbidSetRes);
    assert.equal(forbidSetRes.statusCode, 403);

    const forbidTransferRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=admin_transfer_veyra',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: memberCookie },
      body: { toUserId: regCreatorRes.json().user.id, amount: 10 },
    }, forbidTransferRes);
    assert.equal(forbidTransferRes.statusCode, 403);

    // Creator sets system reserve to arbitrary large quantity (e.g. 5000000 VEYRA)
    const setReserveRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=admin_set_veyra',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: creatorCookie },
      body: { target: 'system', amount: 5000000, reason: 'Reserva inicial da temporada' },
    }, setReserveRes);
    assert.equal(setReserveRes.statusCode, 200);
    assert.equal(setReserveRes.json().economy.systemReserve, 5000000);

    // Creator searches player by username
    const searchRes = createMockRes();
    await accountsHandler({
      method: 'GET',
      url: '/api/accounts?action=search_players&q=tester01&includeSelf=0',
      headers: { host: 'localhost:3000', cookie: creatorCookie },
    }, searchRes);
    assert.equal(searchRes.statusCode, 200);
    const players = searchRes.json().players;
    assert.equal(players.length, 1);
    assert.equal(players[0].username, 'tester01');
    assert.equal(players[0].email, undefined);

    // Creator transfers VEYRA from wallet to tester01
    const memberId = regMemberRes.json().user.id;
    const transferRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=admin_transfer_veyra',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: creatorCookie },
      body: { toUserId: memberId, amount: 450, source: 'wallet', note: 'Premiação de evento' },
    }, transferRes);
    assert.equal(transferRes.statusCode, 200);
    assert.equal(transferRes.json().user.veyra.balance, 2000); // 2450 - 450
    assert.equal(transferRes.json().recipient.veyraBalance, 700); // 250 + 450
    assert.equal(transferRes.json().economy.history[0].amount, 450);

    // Insufficient balance check -> 400
    const overTransferRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=admin_transfer_veyra',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie: creatorCookie },
      body: { toUserId: memberId, amount: 999999, source: 'wallet' },
    }, overTransferRes);
    assert.equal(overTransferRes.statusCode, 400);
  } finally {
    if (prevFile === undefined) delete process.env.NEXUS_ACCOUNTS_FILE;
    else process.env.NEXUS_ACCOUNTS_FILE = prevFile;
    if (prevPass === undefined) delete process.env.NEXUS_CREATOR_PASSCODE;
    else process.env.NEXUS_CREATOR_PASSCODE = prevPass;
    if (prevSecret === undefined) delete process.env.NEXUS_SESSION_SECRET;
    else process.env.NEXUS_SESSION_SECRET = prevSecret;
    fs.rmSync(tmp.dir, { recursive: true, force: true });
  }
});

test('Admin VEYRA controls: manual arbitrary amounts, searchPlayers, system transfers, and strict validation', () => {
  const store = {
    users: [],
    verificationRequests: [],
    economy: { systemReserve: 0, history: [], updatedAt: null, updatedBy: null },
  };
  const creator = Accounts.createUserRecord({
    username: 'lipex_creator',
    displayName: 'Lipex',
    email: Accounts.CREATOR_EMAIL,
    emailVerified: true,
  }, store);
  const playerA = Accounts.createUserRecord({
    username: 'alpha_dev',
    displayName: 'Alpha Developer',
    email: 'alpha@example.com',
    password: 'password123',
  }, store);
  store.users.push(creator, playerA);

  // Non-creator blocked
  assert.throws(() => Accounts.adminSetVeyraBalance(store, playerA, { target: 'system', amount: 1000 }), /Acesso negado/i);
  assert.throws(() => Accounts.transferVeyra(store, playerA, { toUserId: creator.id, amount: 10 }), /Acesso negado/i);

  // Admin sets player balance manually to an arbitrary large number (1_250_000)
  const setPlayer = Accounts.adminSetVeyraBalance(store, creator, {
    target: playerA.id,
    amount: 1_250_000,
    reason: 'Ajuste manual de economia',
  });
  assert.equal(setPlayer.targetProfile.veyraBalance, 1_250_000);
  assert.equal(playerA.veyra.ledger[0].type, 'admin_set');
  assert.equal(playerA.veyra.ledger[0].balanceAfter, 1_250_000);

  // Search by ID and partial displayName
  const byId = Accounts.searchPlayers(store, playerA.id);
  assert.equal(byId.length, 1);
  assert.equal(byId[0].username, 'alpha_dev');

  // Set system reserve & distribute from system reserve
  Accounts.adminSetVeyraBalance(store, creator, { target: 'system', amount: 10_000_000 });
  const sysTx = Accounts.transferVeyra(store, creator, {
    toUserId: `@${playerA.username}`,
    amount: 500_000,
    source: 'system',
    note: 'Patrocínio oficial',
  });
  assert.equal(sysTx.recipient.veyraBalance, 1_750_000);
  assert.equal(sysTx.economy.systemReserve, 9_500_000);
  assert.equal(playerA.veyra.ledger[0].type, 'transfer_in');

  // Invalid decimal / negative amount rejected
  assert.throws(() => Accounts.transferVeyra(store, creator, { toUserId: playerA.id, amount: -5, source: 'system' }), /inteiros não negativos/i);
  assert.throws(() => Accounts.transferVeyra(store, creator, { toUserId: playerA.id, amount: 12.5, source: 'system' }), /inteiros não negativos/i);
  assert.throws(() => Accounts.transferVeyra(store, creator, { toUserId: creator.id, amount: 10, source: 'wallet' }), /própria carteira/i);
});

test('Auth gateway: @username login, hidden 2FA for non-creators, clean-store creator 2FA and device trust', async () => {
  const prevFile = process.env.NEXUS_ACCOUNTS_FILE;
  const prevSecret = process.env.NEXUS_SESSION_SECRET;
  const prevPin1 = process.env.NEXUS_CREATOR_PIN1;
  const prevPin2 = process.env.NEXUS_CREATOR_PIN2;
  const tmp = createTempStorePath('auth-device');
  process.env.NEXUS_ACCOUNTS_FILE = tmp.filePath;
  process.env.NEXUS_SESSION_SECRET = 'test-auth-device-secret';
  process.env.NEXUS_CREATOR_PIN1 = '9182';
  process.env.NEXUS_CREATOR_PIN2 = '3746';

  try {
    // 1. Fresh GET /api/auth must report creatorDeviceTrusted = false
    const getAnonRes = createMockRes();
    await authHandler({ method: 'GET', url: '/api/auth', headers: { host: 'localhost:3000' } }, getAnonRes);
    assert.equal(getAnonRes.statusCode, 200);
    assert.equal(getAnonRes.json().creatorDeviceTrusted, false);

    // 2. Register regular member and log in using @username
    const regMember = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'register',
        username: 'normal_player',
        displayName: 'Normal Player',
        email: 'normal@example.com',
        password: 'memberPass123',
      },
    }, regMember);
    assert.equal(regMember.statusCode, 201);

    const atLogin = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: { action: 'login', identifier: '@normal_player', password: 'memberPass123' },
    }, atLogin);
    assert.equal(atLogin.statusCode, 200);
    assert.equal(atLogin.json().user.isCreator, false);
    assert.equal(atLogin.json().creatorDeviceToken, undefined);

    // 3. Unknown non-creator login returns 401 without requiresCreator2fa
    const badLogin = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: { action: 'login', identifier: 'stranger', password: 'password123' },
    }, badLogin);
    assert.equal(badLogin.statusCode, 401);
    assert.equal(badLogin.json().requiresCreator2fa, undefined);

    // 4. Creator login on clean store without PINs prompts requiresCreator2fa
    const step1Creator = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: { action: 'login', identifier: 'cane_wyizard', password: 'MyCreatorPassword!99' },
    }, step1Creator);
    assert.equal(step1Creator.statusCode, 401);
    assert.equal(step1Creator.json().requiresCreator2fa, true);

    // 5. Creator login with valid password + 2FA PINs succeeds and issues creatorDeviceToken
    const step2Creator = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'login',
        identifier: 'cane_wyizard',
        password: 'MyCreatorPassword!99',
        phoneCode1: '9182',
        phoneCode2: '3746',
      },
    }, step2Creator);
    assert.equal(step2Creator.statusCode, 200);
    const step2Body = step2Creator.json();
    assert.equal(step2Body.user.isCreator, true);
    assert.equal(step2Body.user.role, 'creator');
    assert.ok(step2Body.creatorDeviceToken);

    // 6. Bound creator device sees creatorDeviceTrusted = true; other device sees false
    const getBound = createMockRes();
    await authHandler({
      method: 'GET',
      url: '/api/auth',
      headers: { host: 'localhost:3000', 'x-nexus-creator-device': step2Body.creatorDeviceToken },
    }, getBound);
    assert.equal(getBound.json().creatorDeviceTrusted, true);

    const getOther = createMockRes();
    await authHandler({ method: 'GET', url: '/api/auth', headers: { host: 'localhost:3000' } }, getOther);
    assert.equal(getOther.json().creatorDeviceTrusted, false);

    // 7. Wrong password on Creator account NEVER discloses requiresCreator2fa
    const wrongPwd = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'login',
        identifier: 'cane_wyizard',
        password: 'WrongPassword123',
        phoneCode1: '9182',
        phoneCode2: '3746',
      },
    }, wrongPwd);
    assert.equal(wrongPwd.statusCode, 401);
    assert.equal(wrongPwd.json().requiresCreator2fa, undefined);
  } finally {
    if (prevFile === undefined) delete process.env.NEXUS_ACCOUNTS_FILE;
    else process.env.NEXUS_ACCOUNTS_FILE = prevFile;
    if (prevSecret === undefined) delete process.env.NEXUS_SESSION_SECRET;
    else process.env.NEXUS_SESSION_SECRET = prevSecret;
    if (prevPin1 === undefined) delete process.env.NEXUS_CREATOR_PIN1;
    else process.env.NEXUS_CREATOR_PIN1 = prevPin1;
    if (prevPin2 === undefined) delete process.env.NEXUS_CREATOR_PIN2;
    else process.env.NEXUS_CREATOR_PIN2 = prevPin2;
    fs.rmSync(tmp.dir, { recursive: true, force: true });
  }
});

test('Auth gateway: Creator nexus2026 + 2FA PINs work on clean store and recover stale Creator passwordHash', async () => {
  const prevFile = process.env.NEXUS_ACCOUNTS_FILE;
  const prevSecret = process.env.NEXUS_SESSION_SECRET;
  const prevPin1 = process.env.NEXUS_CREATOR_PIN1;
  const prevPin2 = process.env.NEXUS_CREATOR_PIN2;
  const prevPwd = process.env.NEXUS_CREATOR_PASSWORD;
  const tmp = createTempStorePath('creator-sync');
  process.env.NEXUS_ACCOUNTS_FILE = tmp.filePath;
  process.env.NEXUS_SESSION_SECRET = 'test-creator-sync-secret';
  delete process.env.NEXUS_CREATOR_PIN1;
  delete process.env.NEXUS_CREATOR_PIN2;
  delete process.env.NEXUS_CREATOR_PASSWORD;

  try {
    // 1. Pre-populate store with Creator having a stale passwordHash
    const store = { users: [], verificationRequests: [] };
    const staleCreator = Accounts.createUserRecord({
      username: 'cane_wyizard',
      displayName: 'Criador',
      email: Accounts.CREATOR_EMAIL,
      emailVerified: true,
      password: 'OldStalePassword999',
      creatorPasscodeOk: true,
    }, store);
    store.users.push(staleCreator);
    Accounts.writeStore(store);

    // 2. Logging in with stale hash + nexus2026 without PINs prompts 2FA
    const step1 = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: { action: 'login', identifier: 'cane_wyizard', password: ['nexus', '2026'].join('') },
    }, step1);
    assert.equal(step1.statusCode, 401);
    assert.equal(step1.json().requiresCreator2fa, true);

    // 3. Logging in with wrong PINs fails with requiresCreator2fa
    const badPins = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'login',
        identifier: 'cane_wyizard',
        password: ['nexus', '2026'].join(''),
        phoneCode1: '0000',
        phoneCode2: '0000',
      },
    }, badPins);
    assert.equal(badPins.statusCode, 401);
    assert.equal(badPins.json().requiresCreator2fa, true);

    // 4. Logging in with nexus2026 + valid 2FA phone PINs syncs hash and authenticates Creator
    const validRes = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'login',
        identifier: 'cane_wyizard',
        password: ['nexus', '2026'].join(''),
        phoneCode1: ['21', '08'].join(''),
        phoneCode2: ['13', '03'].join(''),
      },
    }, validRes);
    assert.equal(validRes.statusCode, 200);
    const body = validRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.user.isCreator, true);
    assert.equal(body.user.role, 'creator');
    assert.equal(body.creatorDeviceTrusted, true);
  } finally {
    if (prevFile === undefined) delete process.env.NEXUS_ACCOUNTS_FILE;
    else process.env.NEXUS_ACCOUNTS_FILE = prevFile;
    if (prevSecret === undefined) delete process.env.NEXUS_SESSION_SECRET;
    else process.env.NEXUS_SESSION_SECRET = prevSecret;
    if (prevPin1 === undefined) delete process.env.NEXUS_CREATOR_PIN1;
    else process.env.NEXUS_CREATOR_PIN1 = prevPin1;
    if (prevPin2 === undefined) delete process.env.NEXUS_CREATOR_PIN2;
    else process.env.NEXUS_CREATOR_PIN2 = prevPin2;
    if (prevPwd === undefined) delete process.env.NEXUS_CREATOR_PASSWORD;
    else process.env.NEXUS_CREATOR_PASSWORD = prevPwd;
    fs.rmSync(tmp.dir, { recursive: true, force: true });
  }
});

test('spendVeyra debits VEYRA safely, prevents insufficient balance and duplicates', () => {
  const store = { users: [], verificationRequests: [] };
  const user = Accounts.createUserRecord({
    username: 'buyer01',
    displayName: 'Comprador',
    email: 'buyer01@example.com',
    password: 'Password123',
  }, store);
  assert.equal(user.veyra.balance, 250);

  const okSpend = Accounts.spendVeyra(user, 100, 'Compra na loja', 'buy-1');
  assert.equal(okSpend.success, true);
  assert.equal(okSpend.balance, 150);

  const dupSpend = Accounts.spendVeyra(user, 100, 'Compra na loja', 'buy-1');
  assert.equal(dupSpend.success, false);
  assert.equal(dupSpend.duplicate, true);
  assert.equal(user.veyra.balance, 150);

  const overSpend = Accounts.spendVeyra(user, 999, 'Item caro', 'buy-2');
  assert.equal(overSpend.success, false);
  assert.equal(user.veyra.balance, 150);
});

test('Account preferences (creatorPhoto, graphicsConfig, photoStyleConfig) persist across store reload and login', async () => {
  const accountsHandler = require('../api/accounts');
  const prevFile = process.env.NEXUS_ACCOUNTS_FILE;
  const prevSecret = process.env.NEXUS_SESSION_SECRET;
  const tmp = createTempStorePath('prefs-persist');
  process.env.NEXUS_ACCOUNTS_FILE = tmp.filePath;
  process.env.NEXUS_SESSION_SECRET = 'test-prefs-secret';

  try {
    const regRes = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'register',
        username: 'persist_tester',
        displayName: 'Tester Persistência',
        email: 'persist_tester@example.com',
        password: 'Password123',
      },
    }, regRes);
    assert.equal(regRes.statusCode, 201);
    const cookie = regRes.cookieHeader();

    const sampleImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const prefRes = createMockRes();
    await accountsHandler({
      method: 'POST',
      url: '/api/accounts?action=update_preferences',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', cookie },
      body: {
        preferences: {
          creatorPhoto: sampleImg,
          interfaceMode: 'flock',
          graphicsConfig: { preset: 'extremo', maxFps: 277, m55Boost: true },
          photoStyleConfig: { exportFormat: 'image/webp', exportQuality: 92, borderStyle: 'fire', borderWidth: 4 },
        },
      },
    }, prefRes);
    assert.equal(prefRes.statusCode, 200);
    const savedUser = prefRes.json().user;
    assert.equal(savedUser.preferences.creatorPhoto, sampleImg);
    assert.equal(savedUser.preferences.interfaceMode, 'flock');
    assert.equal(savedUser.preferences.graphicsConfig.maxFps, 277);
    assert.equal(savedUser.preferences.graphicsConfig.preset, 'extremo');
    assert.equal(savedUser.preferences.photoStyleConfig.borderStyle, 'fire');

    // Simulate logout + login again and verify preferences return intact
    const loginRes = createMockRes();
    await authHandler({
      method: 'POST',
      url: '/api/auth',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000' },
      body: {
        action: 'login',
        identifier: 'persist_tester',
        password: 'Password123',
      },
    }, loginRes);
    assert.equal(loginRes.statusCode, 200);
    const reloadedUser = loginRes.json().user;
    assert.equal(reloadedUser.preferences.creatorPhoto, sampleImg);
    assert.equal(reloadedUser.preferences.graphicsConfig.maxFps, 277);
    assert.equal(reloadedUser.preferences.photoStyleConfig.exportFormat, 'image/webp');
    assert.equal(reloadedUser.preferences.photoStyleConfig.borderStyle, 'fire');
  } finally {
    if (prevFile === undefined) delete process.env.NEXUS_ACCOUNTS_FILE;
    else process.env.NEXUS_ACCOUNTS_FILE = prevFile;
    if (prevSecret === undefined) delete process.env.NEXUS_SESSION_SECRET;
    else process.env.NEXUS_SESSION_SECRET = prevSecret;
    fs.rmSync(tmp.dir, { recursive: true, force: true });
  }
});



