const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ArvionCore = require('./arvionCore');

const CREATOR = {
  id: 'usr_creator',
  username: 'cane_wyizard',
  email: 'fellipealvesdossantosreidelas@gmail.com',
  emailVerified: true,
  role: 'creator',
};

const MEMBER = {
  id: 'usr_member',
  username: 'player_one',
  email: 'player@example.com',
  emailVerified: true,
  role: 'member',
};

test('ARVION path confinement blocks traversal, .env, .data and secret paths', () => {
  assert.equal(ArvionCore.isSafeRepoRelativePath('.env'), false);
  assert.equal(ArvionCore.isSafeRepoRelativePath('.data/nexus-accounts.json'), false);
  assert.equal(ArvionCore.isSafeRepoRelativePath('../outside.js'), false);
  assert.equal(ArvionCore.isSafeRepoRelativePath('lib/orionCore.js'), true);

  assert.throws(() => ArvionCore.resolveRepoPath('.env'), /política de segurança/i);
  assert.throws(() => ArvionCore.resolveRepoPath('../../etc/passwd'), /política de segurança|limites/i);
});

test('ARVION URL validation rejects localhost and private IP SSRF targets', () => {
  assert.equal(ArvionCore.isSafeExternalUrl('http://127.0.0.1:8080/mcp').ok, false);
  assert.equal(ArvionCore.isSafeExternalUrl('http://169.254.169.254/latest').ok, false);
  assert.equal(ArvionCore.isSafeExternalUrl('http://192.168.1.50/api').ok, false);
  assert.equal(ArvionCore.isSafeExternalUrl('file:///etc/passwd').ok, false);
  assert.equal(ArvionCore.isSafeExternalUrl('https://mcp.example.com/sse').ok, true);
});

test('ARVION proposal lifecycle: create, apply, and revert atomically while blocking non-creators', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arvion-test-'));
  const targetRel = 'notes/sample.txt';
  fs.mkdirSync(path.join(tmpDir, 'notes'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, targetRel), 'linha original\n', 'utf8');

  const store = ArvionCore.readArvionStore(path.join(tmpDir, 'arvion-store.json'));

  assert.throws(() => ArvionCore.createProposal(store, MEMBER, {
    title: 'Tentativa não autorizada',
    files: [{ path: targetRel, newContent: 'hacked' }],
  }, tmpDir), /Acesso negado/i);

  const prop = ArvionCore.createProposal(store, CREATOR, {
    title: 'Atualizar nota de exemplo',
    summary: 'Teste controlado de patch e reversão',
    files: [{ path: targetRel, newContent: 'linha original\nlinha nova\n' }],
  }, tmpDir);

  assert.equal(prop.status, 'draft');
  assert.equal(prop.files[0].diffStats.added, 1);
  assert.match(prop.branchName, /^arvion\//);

  ArvionCore.applyProposalLocally(store, CREATOR, prop.id, tmpDir);
  assert.equal(prop.status, 'applied');
  assert.equal(fs.readFileSync(path.join(tmpDir, targetRel), 'utf8'), 'linha original\nlinha nova\n');

  ArvionCore.revertProposalLocally(store, CREATOR, prop.id, tmpDir);
  assert.equal(prop.status, 'reverted');
  assert.equal(fs.readFileSync(path.join(tmpDir, targetRel), 'utf8'), 'linha original\n');

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('ARVION secret encryption masks tokens in public connector status', () => {
  const enc = ArvionCore.encryptSecret('ghp_1234567890abcdef');
  assert.notEqual(enc, 'ghp_1234567890abcdef');
  assert.equal(ArvionCore.decryptSecret(enc), 'ghp_1234567890abcdef');

  const status = ArvionCore.getConnectorsPublicStatus({
    connectors: {
      github: { owner: 'cane', repo: 'nexus', defaultBranch: 'main', tokenEnc: enc },
      vercel: { projectId: '', teamId: '', tokenEnc: '' },
      mcpServers: [],
    },
  });
  assert.equal(status.github.configured, true);
  assert.equal(status.github.tokenHint, 'ghp_••••cdef');
  assert.equal(JSON.stringify(status).includes('ghp_1234567890abcdef'), false);
});
