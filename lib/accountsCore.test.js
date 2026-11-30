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
