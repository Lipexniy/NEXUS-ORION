const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const OrionCore = require('./orionCore');
const Accounts = require('./accountsCore');

const ROOT_DIR = path.resolve(__dirname, '..');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const FORBIDDEN_PATH_PATTERNS = [
  /^\.env(\.|$)/i,
  /\.data(\/|$)/i,
  /node_modules(\/|$)/i,
  /\.git(\/|$)/i,
  /\.playwright-cli(\/|$)/i,
  /^\.session_secret$/i,
  /(\/|\\)\.session_secret$/i,
];

const ALLOWED_WRITE_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.html', '.css', '.json', '.md', '.txt', '.yml', '.yaml',
  '.svg', '.webmanifest',
]);

const ALLOWED_LOCAL_COMMANDS = {
  test: { cmd: 'npm', args: ['test'], label: 'Suíte de Testes Unitários (npm test)' },
  lint: { cmd: 'npm', args: ['run', 'lint'], label: 'Verificação Sintática (npm run lint)' },
  build: { cmd: 'npm', args: ['run', 'build'], label: 'Verificação de Build (npm run build)' },
};

function getArvionStorePath() {
  if (process.env.NEXUS_ARVION_FILE) return process.env.NEXUS_ARVION_FILE;
  const dir = IS_SERVERLESS ? path.join(os.tmpdir(), 'nexus-orion-data') : path.join(ROOT_DIR, '.data');
  return path.join(dir, 'nexus-arvion.json');
}

function getSecretKey() {
  const raw = process.env.NEXUS_SESSION_SECRET || process.env.NEXUS_ACCESS_CODE || 'nexus-arvion-local-key';
  return crypto.createHash('sha256').update(`arvion-store:${raw}`).digest();
}

function encryptSecret(plaintext) {
  const value = String(plaintext || '').trim();
  if (!value) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getSecretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload) {
  if (!payload || typeof payload !== 'string' || !payload.includes(':')) return '';
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getSecretKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return dec.toString('utf8');
  } catch {
    return '';
  }
}

function maskSecret(secret) {
  const s = String(secret || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '••••';
  return `${s.slice(0, 4)}••••${s.slice(-4)}`;
}

function isSafeRepoRelativePath(relPath) {
  const clean = String(relPath || '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('\0')) return false;
  return !FORBIDDEN_PATH_PATTERNS.some((rx) => rx.test(clean));
}

function resolveRepoPath(relPath, baseDir = ROOT_DIR) {
  const clean = String(relPath || '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!isSafeRepoRelativePath(clean)) {
    throw new Error('Caminho bloqueado pela política de segurança do ARVION.');
  }
  const resolvedBase = path.resolve(baseDir);
  const target = path.resolve(resolvedBase, clean);
  if (target !== resolvedBase && !target.startsWith(resolvedBase + path.sep)) {
    throw new Error('Caminho fora dos limites do repositório.');
  }
  return { relPath: clean, fullPath: target };
}

function isSafeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { ok: false, error: 'URL vazia.' };
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'URL inválida.' };
  }
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    return { ok: false, error: 'Apenas URLs HTTP/HTTPS são permitidas.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost'
    || host === '127.0.0.1'
    || host === '::1'
    || host === '0.0.0.0'
    || host.endsWith('.local')
    || host.startsWith('10.')
    || host.startsWith('192.168.')
    || host.startsWith('169.254.')
    || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return { ok: false, error: 'Endereços locais ou privados não são permitidos em conectores externos.' };
  }
  return { ok: true, url: parsed.toString(), host };
}

function defaultStore() {
  return {
    connectors: {
      github: { owner: '', repo: '', defaultBranch: 'main', tokenEnc: '', updatedAt: null },
      vercel: { projectId: '', teamId: '', tokenEnc: '', updatedAt: null },
      mcpServers: [],
    },
    proposals: [],
    auditLog: [],
  };
}

function readArvionStore(filePath = getArvionStorePath()) {
  try {
    if (!fs.existsSync(filePath)) return defaultStore();
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const base = defaultStore();
    return {
      connectors: {
        github: { ...base.connectors.github, ...(raw?.connectors?.github || {}) },
        vercel: { ...base.connectors.vercel, ...(raw?.connectors?.vercel || {}) },
        mcpServers: Array.isArray(raw?.connectors?.mcpServers) ? raw.connectors.mcpServers : [],
      },
      proposals: Array.isArray(raw?.proposals) ? raw.proposals : [],
      auditLog: Array.isArray(raw?.auditLog) ? raw.auditLog : [],
    };
  } catch {
    return defaultStore();
  }
}

function writeArvionStore(store, filePath = getArvionStorePath()) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function appendAudit(store, actor, action, detail, meta = {}) {
  store.auditLog.unshift({
    id: `aud_${crypto.randomBytes(6).toString('hex')}`,
    at: Date.now(),
    actorId: actor?.id || 'system',
    actorUsername: actor?.username || 'system',
    action: Accounts.sanitizeText(action, 80),
    detail: Accounts.sanitizeText(detail, 220),
    meta,
  });
  store.auditLog = store.auditLog.slice(0, 120);
}

function listRepoTree(baseDir = ROOT_DIR, maxFiles = 180) {
  const results = [];
  const skipDirs = new Set(['node_modules', '.git', '.data', '.playwright-cli', '.gmp_cache', 'public']);

  function walk(currentDir, relPrefix = '') {
    if (results.length >= maxFiles) return;
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (results.length >= maxFiles) break;
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        if (skipDirs.has(ent.name) || ent.name.startsWith('.')) continue;
        walk(path.join(currentDir, ent.name), rel);
      } else if (ent.isFile() && isSafeRepoRelativePath(rel)) {
        let size = 0;
        try { size = fs.statSync(path.join(currentDir, ent.name)).size; } catch {}
        results.push({ path: rel, size });
      }
    }
  }

  walk(baseDir);
  return results;
}

function readRepoFile(relPath, baseDir = ROOT_DIR) {
  const { relPath: clean, fullPath } = resolveRepoPath(relPath, baseDir);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Arquivo não encontrado: ${clean}`);
  }
  const stat = fs.statSync(fullPath);
  if (!stat.isFile()) throw new Error('O caminho selecionado não é um arquivo.');
  if (stat.size > 260_000) {
    throw new Error('Arquivo excede o limite de leitura direta (260 KB).');
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  return { path: clean, size: stat.size, lines: content.split(/\r?\n/).length, content };
}

function createProposal(store, actorUser, payload = {}, baseDir = ROOT_DIR) {
  if (!Accounts.isVerifiedCreatorUser(actorUser)) {
    throw new Error('Acesso negado: apenas a conta do Criador pode criar propostas ARVION.');
  }
  const title = Accounts.sanitizeText(payload.title || '', 120);
  if (title.length < 4) {
    throw new Error('Informe um título descritivo para a alteração (mínimo 4 caracteres).');
  }
  const summary = Accounts.sanitizeMultilineText(payload.summary || '', 800);
  const rawFiles = Array.isArray(payload.files) ? payload.files : [];
  if (rawFiles.length === 0 || rawFiles.length > 8) {
    throw new Error('Inclua entre 1 e 8 arquivos na proposta.');
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'update';
  const branchName = `arvion/${new Date().toISOString().slice(0, 10)}-${slug}-${crypto.randomBytes(2).toString('hex')}`;

  const preparedFiles = rawFiles.map((f) => {
    const { relPath, fullPath } = resolveRepoPath(f.path, baseDir);
    const ext = path.extname(relPath).toLowerCase();
    if (!ALLOWED_WRITE_EXTENSIONS.has(ext)) {
      throw new Error(`Extensão não permitida para edição pelo ARVION: ${relPath}`);
    }
    const newContent = String(f.newContent ?? '');
    if (newContent.length > 260_000) {
      throw new Error(`Conteúdo excede 260 KB em ${relPath}.`);
    }
    const existed = fs.existsSync(fullPath);
    const oldContent = existed ? fs.readFileSync(fullPath, 'utf8') : '';
    const diff = OrionCore.computeLineDiff(oldContent, newContent);
    return {
      path: relPath,
      action: existed ? 'modify' : 'create',
      existed,
      oldContent,
      newContent,
      diffStats: {
        added: diff.added,
        removed: diff.removed,
        unchanged: diff.unchanged,
      },
      diffOps: diff.ops.slice(0, 160),
    };
  });

  const proposal = {
    id: `arv_${crypto.randomBytes(6).toString('hex')}`,
    title,
    summary,
    branchName,
    status: 'draft',
    files: preparedFiles,
    testResults: null,
    previewInfo: null,
    githubSync: null,
    createdAt: Date.now(),
    createdBy: actorUser.username,
    approvedAt: null,
    approvedBy: null,
    appliedAt: null,
    revertedAt: null,
  };

  store.proposals.unshift(proposal);
  store.proposals = store.proposals.slice(0, 40);
  appendAudit(store, actorUser, 'Proposta criada', `${proposal.title} (${proposal.branchName})`, { proposalId: proposal.id });
  return proposal;
}

function applyProposalLocally(store, actorUser, proposalId, baseDir = ROOT_DIR) {
  if (!Accounts.isVerifiedCreatorUser(actorUser)) {
    throw new Error('Acesso negado: aprovação exclusiva do Criador.');
  }
  const prop = store.proposals.find((p) => p.id === proposalId);
  if (!prop) throw new Error('Proposta não encontrada.');
  if (prop.status === 'applied') throw new Error('Esta proposta já foi aplicada.');
  if (IS_SERVERLESS && path.resolve(baseDir) === ROOT_DIR) {
    throw new Error('Ambiente serverless read-only: use a sincronização de branch via conector GitHub.');
  }

  for (const file of prop.files) {
    const { fullPath } = resolveRepoPath(file.path, baseDir);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, file.newContent, 'utf8');
  }

  prop.status = 'applied';
  prop.approvedAt = prop.approvedAt || Date.now();
  prop.approvedBy = actorUser.username;
  prop.appliedAt = Date.now();
  appendAudit(store, actorUser, 'Proposta aplicada com aprovação', `${prop.title} (${prop.files.length} arquivo(s))`, { proposalId: prop.id });
  return prop;
}

function revertProposalLocally(store, actorUser, proposalId, baseDir = ROOT_DIR) {
  if (!Accounts.isVerifiedCreatorUser(actorUser)) {
    throw new Error('Acesso negado: reversão exclusiva do Criador.');
  }
  const prop = store.proposals.find((p) => p.id === proposalId);
  if (!prop) throw new Error('Proposta não encontrada.');
  if (prop.status !== 'applied') throw new Error('Apenas propostas aplicadas podem ser revertidas.');
  if (IS_SERVERLESS && path.resolve(baseDir) === ROOT_DIR) {
    throw new Error('Ambiente serverless read-only: reverta a branch diretamente pelo conector GitHub.');
  }

  for (const file of prop.files) {
    const { fullPath } = resolveRepoPath(file.path, baseDir);
    if (file.existed) {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, file.oldContent, 'utf8');
    } else if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  prop.status = 'reverted';
  prop.revertedAt = Date.now();
  appendAudit(store, actorUser, 'Alteração revertida', prop.title, { proposalId: prop.id });
  return prop;
}

function getConnectorsPublicStatus(store) {
  const gh = store.connectors?.github || {};
  const vc = store.connectors?.vercel || {};
  const envGhToken = (process.env.GITHUB_TOKEN || '').trim();
  const envVcToken = (process.env.VERCEL_TOKEN || '').trim();
  const ghToken = decryptSecret(gh.tokenEnc) || envGhToken;
  const vcToken = decryptSecret(vc.tokenEnc) || envVcToken;

  return {
    github: {
      configured: Boolean(ghToken && gh.owner && gh.repo),
      owner: gh.owner || '',
      repo: gh.repo || '',
      defaultBranch: gh.defaultBranch || 'main',
      tokenHint: ghToken ? maskSecret(ghToken) : '',
      source: decryptSecret(gh.tokenEnc) ? 'connector-store' : (envGhToken ? 'env' : 'none'),
      updatedAt: gh.updatedAt || null,
    },
    vercel: {
      configured: Boolean(vcToken && vc.projectId),
      projectId: vc.projectId || '',
      teamId: vc.teamId || '',
      tokenHint: vcToken ? maskSecret(vcToken) : '',
      source: decryptSecret(vc.tokenEnc) ? 'connector-store' : (envVcToken ? 'env' : 'none'),
      updatedAt: vc.updatedAt || null,
    },
    mcpServers: (store.connectors?.mcpServers || []).map((srv) => ({
      id: srv.id,
      name: srv.name,
      url: srv.url,
      tools: srv.tools || [],
      enabled: srv.enabled !== false,
      hasAuthToken: Boolean(srv.tokenEnc),
      tokenHint: srv.tokenEnc ? maskSecret(decryptSecret(srv.tokenEnc)) : '',
      updatedAt: srv.updatedAt || null,
    })),
    storageMode: IS_SERVERLESS ? 'ephemeral-readonly' : 'local-workspace',
  };
}

function toPublicProposal(prop) {
  return {
    id: prop.id,
    title: prop.title,
    summary: prop.summary,
    branchName: prop.branchName,
    status: prop.status,
    files: (prop.files || []).map((f) => ({
      path: f.path,
      action: f.action,
      existed: f.existed,
      diffStats: f.diffStats,
      diffOps: (f.diffOps || []).slice(0, 100),
    })),
    testResults: prop.testResults || null,
    previewInfo: prop.previewInfo || null,
    githubSync: prop.githubSync || null,
    createdAt: prop.createdAt,
    createdBy: prop.createdBy,
    approvedAt: prop.approvedAt,
    approvedBy: prop.approvedBy,
    appliedAt: prop.appliedAt,
    revertedAt: prop.revertedAt,
  };
}

module.exports = {
  ROOT_DIR,
  IS_SERVERLESS,
  ALLOWED_LOCAL_COMMANDS,
  ALLOWED_WRITE_EXTENSIONS,
  getArvionStorePath,
  encryptSecret,
  decryptSecret,
  maskSecret,
  isSafeRepoRelativePath,
  resolveRepoPath,
  isSafeExternalUrl,
  readArvionStore,
  writeArvionStore,
  appendAudit,
  listRepoTree,
  readRepoFile,
  createProposal,
  applyProposalLocally,
  revertProposalLocally,
  getConnectorsPublicStatus,
  toPublicProposal,
};
