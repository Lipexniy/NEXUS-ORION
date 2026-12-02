const { execFile } = require('node:child_process');
const crypto = require('node:crypto');
const Accounts = require('../lib/accountsCore');
const ArvionCore = require('../lib/arvionCore');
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
  return { data: body || {} };
}

function runSafeLocalCommand(commandKey) {
  const spec = ArvionCore.ALLOWED_LOCAL_COMMANDS[commandKey];
  if (!spec) {
    return Promise.reject(new Error('Comando não permitido na sandbox do ARVION.'));
  }
  return new Promise((resolve) => {
    const startedAt = Date.now();
    execFile(
      spec.cmd,
      spec.args,
      {
        cwd: ArvionCore.ROOT_DIR,
        timeout: 25_000,
        maxBuffer: 1024 * 1024,
        shell: false,
      },
      (err, stdout, stderr) => {
        const combined = `${stdout || ''}\n${stderr || ''}`.trim().slice(-6000);
        resolve({
          commandKey,
          label: spec.label,
          ok: !err,
          exitCode: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
          durationMs: Date.now() - startedAt,
          output: combined || '(sem saída)',
          ranAt: Date.now(),
        });
      },
    );
  });
}

function resolveConnectorTokens(store) {
  const ghToken = ArvionCore.decryptSecret(store.connectors?.github?.tokenEnc) || (process.env.GITHUB_TOKEN || '').trim();
  const vcToken = ArvionCore.decryptSecret(store.connectors?.vercel?.tokenEnc) || (process.env.VERCEL_TOKEN || '').trim();
  return { ghToken, vcToken };
}

async function syncProposalToGitHubBranch(store, proposal) {
  const { ghToken } = resolveConnectorTokens(store);
  const owner = store.connectors?.github?.owner || '';
  const repo = store.connectors?.github?.repo || '';
  const baseBranch = store.connectors?.github?.defaultBranch || 'main';
  if (!ghToken || !owner || !repo) {
    throw new Error('Conector GitHub incompleto (configure owner, repo e token com escopo repo).');
  }

  const headers = {
    Authorization: `Bearer ${ghToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'NEXUS-ARVION',
    'Content-Type': 'application/json',
  };

  const refRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(baseBranch)}`, {
    headers,
    signal: AbortSignal.timeout(12000),
  });
  const refData = await refRes.json().catch(() => ({}));
  if (!refRes.ok || !refData?.object?.sha) {
    throw new Error(`Não foi possível ler branch base ${baseBranch} no GitHub (${refData?.message || refRes.status}).`);
  }

  const branchName = proposal.branchName;
  const createRefRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ref: `refs/heads/${branchName}`,
      sha: refData.object.sha,
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!createRefRes.ok && createRefRes.status !== 422) {
    const errBody = await createRefRes.json().catch(() => ({}));
    throw new Error(`Falha ao criar branch ${branchName}: ${errBody?.message || createRefRes.status}`);
  }

  const commits = [];
  for (const file of proposal.files || []) {
    const fileUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${file.path.split('/').map(encodeURIComponent).join('/')}`;
    const existingRes = await fetch(`${fileUrl}?ref=${encodeURIComponent(branchName)}`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    const existingData = existingRes.ok ? await existingRes.json().catch(() => null) : null;

    const putRes = await fetch(fileUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `arvion: ${proposal.title} (${file.path})`,
        content: Buffer.from(String(file.newContent || ''), 'utf8').toString('base64'),
        branch: branchName,
        ...(existingData?.sha ? { sha: existingData.sha } : {}),
      }),
      signal: AbortSignal.timeout(12000),
    });
    const putData = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      throw new Error(`Erro ao enviar ${file.path} para branch ${branchName}: ${putData?.message || putRes.status}`);
    }
    commits.push({ path: file.path, sha: putData?.commit?.sha || '' });
  }

  return {
    owner,
    repo,
    branchName,
    branchUrl: `https://github.com/${owner}/${repo}/tree/${branchName}`,
    commits,
    syncedAt: Date.now(),
  };
}

module.exports = async function handler(req, res) {
  const currentUser = getCurrentUser(req);
  if (!currentUser) {
    return sendJson(res, 401, { error: 'Autenticação necessária para acessar o ARVION.' });
  }
  if (!Accounts.isVerifiedCreatorUser(currentUser)) {
    return sendJson(res, 403, { error: 'Acesso restrito: operações de engenharia e conectores do ARVION são exclusivas do Criador verificado.' });
  }

  const url = new URL(req.url || '/api/arvion', 'http://localhost');
  const action = url.searchParams.get('action') || 'overview';
  const store = ArvionCore.readArvionStore();

  if (req.method === 'GET') {
    if (action === 'overview') {
      return sendJson(res, 200, {
        ok: true,
        connectors: ArvionCore.getConnectorsPublicStatus(store),
        proposals: store.proposals.map(ArvionCore.toPublicProposal),
        auditLog: store.auditLog.slice(0, 50),
        repoTree: ArvionCore.listRepoTree(ArvionCore.ROOT_DIR, 180),
        commands: Object.entries(ArvionCore.ALLOWED_LOCAL_COMMANDS).map(([id, spec]) => ({ id, label: spec.label })),
      });
    }

    if (action === 'file') {
      const filePath = url.searchParams.get('path') || '';
      try {
        const fileData = ArvionCore.readRepoFile(filePath, ArvionCore.ROOT_DIR);
        return sendJson(res, 200, { ok: true, file: fileData });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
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

  const parsed = parseBody(req);
  if (parsed.error) return sendJson(res, 400, { error: parsed.error });
  const body = parsed.data;
  const postAction = body.action || action;

  if (postAction === 'run_tests') {
    const commandKey = String(body.commandKey || 'test').trim();
    if (!ArvionCore.ALLOWED_LOCAL_COMMANDS[commandKey]) {
      return sendJson(res, 400, { error: 'Comando não permitido na lista segura.' });
    }
    const result = await runSafeLocalCommand(commandKey);
    if (body.proposalId) {
      const prop = store.proposals.find((p) => p.id === body.proposalId);
      if (prop) {
        prop.testResults = result;
        if (result.ok && prop.status === 'draft') prop.status = 'tested';
      }
    }
    ArvionCore.appendAudit(store, currentUser, `Execução ${commandKey}`, result.ok ? `Passou (${result.durationMs}ms)` : `Falhou (código ${result.exitCode})`);
    ArvionCore.writeArvionStore(store);
    return sendJson(res, 200, {
      ok: true,
      result,
      proposals: store.proposals.map(ArvionCore.toPublicProposal),
      auditLog: store.auditLog.slice(0, 50),
    });
  }

  if (postAction === 'create_proposal') {
    try {
      const prop = ArvionCore.createProposal(store, currentUser, body, ArvionCore.ROOT_DIR);
      ArvionCore.writeArvionStore(store);
      return sendJson(res, 201, {
        ok: true,
        proposal: ArvionCore.toPublicProposal(prop),
        proposals: store.proposals.map(ArvionCore.toPublicProposal),
        auditLog: store.auditLog.slice(0, 50),
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'apply_proposal') {
    try {
      const prop = ArvionCore.applyProposalLocally(store, currentUser, body.proposalId, ArvionCore.ROOT_DIR);
      ArvionCore.writeArvionStore(store);
      return sendJson(res, 200, {
        ok: true,
        proposal: ArvionCore.toPublicProposal(prop),
        proposals: store.proposals.map(ArvionCore.toPublicProposal),
        auditLog: store.auditLog.slice(0, 50),
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'revert_proposal') {
    try {
      const prop = ArvionCore.revertProposalLocally(store, currentUser, body.proposalId, ArvionCore.ROOT_DIR);
      ArvionCore.writeArvionStore(store);
      return sendJson(res, 200, {
        ok: true,
        proposal: ArvionCore.toPublicProposal(prop),
        proposals: store.proposals.map(ArvionCore.toPublicProposal),
        auditLog: store.auditLog.slice(0, 50),
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'reject_proposal') {
    const prop = store.proposals.find((p) => p.id === body.proposalId);
    if (!prop) return sendJson(res, 404, { error: 'Proposta não encontrada.' });
    prop.status = 'rejected';
    ArvionCore.appendAudit(store, currentUser, 'Proposta descartada', prop.title, { proposalId: prop.id });
    ArvionCore.writeArvionStore(store);
    return sendJson(res, 200, {
      ok: true,
      proposals: store.proposals.map(ArvionCore.toPublicProposal),
      auditLog: store.auditLog.slice(0, 50),
    });
  }

  if (postAction === 'push_github_branch') {
    const prop = store.proposals.find((p) => p.id === body.proposalId);
    if (!prop) return sendJson(res, 404, { error: 'Proposta não encontrada.' });
    try {
      const syncInfo = await syncProposalToGitHubBranch(store, prop);
      prop.githubSync = syncInfo;
      ArvionCore.appendAudit(store, currentUser, 'Branch criada no GitHub', `${syncInfo.owner}/${syncInfo.repo}@${syncInfo.branchName}`, { proposalId: prop.id });
      ArvionCore.writeArvionStore(store);
      return sendJson(res, 200, {
        ok: true,
        proposal: ArvionCore.toPublicProposal(prop),
        proposals: store.proposals.map(ArvionCore.toPublicProposal),
        auditLog: store.auditLog.slice(0, 50),
      });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (postAction === 'save_connector') {
    const kind = String(body.kind || '').trim();
    if (kind === 'github') {
      const owner = Accounts.sanitizeText(body.owner || '', 80);
      const repo = Accounts.sanitizeText(body.repo || '', 100);
      const defaultBranch = Accounts.sanitizeText(body.defaultBranch || 'main', 60) || 'main';
      if (!owner || !repo) return sendJson(res, 400, { error: 'Informe owner e repo do GitHub.' });
      store.connectors.github.owner = owner;
      store.connectors.github.repo = repo;
      store.connectors.github.defaultBranch = defaultBranch;
      if (body.token && String(body.token).trim()) {
        store.connectors.github.tokenEnc = ArvionCore.encryptSecret(String(body.token).trim());
      }
      store.connectors.github.updatedAt = Date.now();
      ArvionCore.appendAudit(store, currentUser, 'Conector GitHub atualizado', `${owner}/${repo} (${defaultBranch})`);
    } else if (kind === 'vercel') {
      const projectId = Accounts.sanitizeText(body.projectId || '', 120);
      const teamId = Accounts.sanitizeText(body.teamId || '', 120);
      if (!projectId) return sendJson(res, 400, { error: 'Informe o Project ID da Vercel.' });
      store.connectors.vercel.projectId = projectId;
      store.connectors.vercel.teamId = teamId;
      if (body.token && String(body.token).trim()) {
        store.connectors.vercel.tokenEnc = ArvionCore.encryptSecret(String(body.token).trim());
      }
      store.connectors.vercel.updatedAt = Date.now();
      ArvionCore.appendAudit(store, currentUser, 'Conector Vercel atualizado', projectId);
    } else if (kind === 'mcp') {
      const name = Accounts.sanitizeText(body.name || '', 80);
      const checkedUrl = ArvionCore.isSafeExternalUrl(body.url || '');
      if (name.length < 2) return sendJson(res, 400, { error: 'Informe o nome do servidor MCP.' });
      if (!checkedUrl.ok) return sendJson(res, 400, { error: checkedUrl.error });
      const tools = String(body.tools || '')
        .split(',')
        .map((t) => Accounts.sanitizeText(t, 60))
        .filter(Boolean)
        .slice(0, 24);
      const srv = {
        id: `mcp_${crypto.randomBytes(5).toString('hex')}`,
        name,
        url: checkedUrl.url,
        tools,
        enabled: true,
        tokenEnc: body.token && String(body.token).trim() ? ArvionCore.encryptSecret(String(body.token).trim()) : '',
        updatedAt: Date.now(),
      };
      store.connectors.mcpServers.unshift(srv);
      store.connectors.mcpServers = store.connectors.mcpServers.slice(0, 12);
      ArvionCore.appendAudit(store, currentUser, 'Servidor MCP adicionado', `${name} (${checkedUrl.host})`);
    } else if (kind === 'remove_mcp') {
      store.connectors.mcpServers = (store.connectors.mcpServers || []).filter((s) => s.id !== body.id);
      ArvionCore.appendAudit(store, currentUser, 'Servidor MCP removido', String(body.id || ''));
    } else {
      return sendJson(res, 400, { error: 'Tipo de conector inválido.' });
    }

    ArvionCore.writeArvionStore(store);
    return sendJson(res, 200, {
      ok: true,
      connectors: ArvionCore.getConnectorsPublicStatus(store),
      auditLog: store.auditLog.slice(0, 50),
    });
  }

  if (postAction === 'test_connector') {
    const kind = String(body.kind || '').trim();
    const { ghToken, vcToken } = resolveConnectorTokens(store);

    if (kind === 'github') {
      const gh = store.connectors?.github || {};
      if (!ghToken || !gh.owner || !gh.repo) {
        return sendJson(res, 400, { error: 'Configure owner, repo e token do GitHub antes de testar.' });
      }
      try {
        const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}`, {
          headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github+json', 'User-Agent': 'NEXUS-ARVION' },
          signal: AbortSignal.timeout(10000),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return sendJson(res, 502, { error: `GitHub retornou HTTP ${r.status}: ${data?.message || 'falha'}` });
        return sendJson(res, 200, {
          ok: true,
          message: `Conectado a ${data.full_name} (branch padrão: ${data.default_branch}, privado: ${data.private ? 'sim' : 'não'}).`,
        });
      } catch (err) {
        return sendJson(res, 502, { error: `Falha ao contatar GitHub: ${err.message}` });
      }
    }

    if (kind === 'vercel') {
      const vc = store.connectors?.vercel || {};
      if (!vcToken || !vc.projectId) {
        return sendJson(res, 400, { error: 'Configure Project ID e Token da Vercel antes de testar.' });
      }
      try {
        const teamQ = vc.teamId ? `?teamId=${encodeURIComponent(vc.teamId)}` : '';
        const r = await fetch(`https://api.vercel.com/v9/projects/${encodeURIComponent(vc.projectId)}${teamQ}`, {
          headers: { Authorization: `Bearer ${vcToken}` },
          signal: AbortSignal.timeout(10000),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return sendJson(res, 502, { error: `Vercel retornou HTTP ${r.status}: ${data?.error?.message || 'falha'}` });
        const latest = Array.isArray(data.latestDeployments) ? data.latestDeployments[0] : null;
        return sendJson(res, 200, {
          ok: true,
          message: `Projeto Vercel "${data.name || vc.projectId}" conectado.${latest?.url ? ` Último deploy: https://${latest.url}` : ''}`,
        });
      } catch (err) {
        return sendJson(res, 502, { error: `Falha ao contatar Vercel: ${err.message}` });
      }
    }

    if (kind === 'mcp') {
      const srv = (store.connectors?.mcpServers || []).find((s) => s.id === body.id);
      if (!srv) return sendJson(res, 404, { error: 'Servidor MCP não encontrado.' });
      const checked = ArvionCore.isSafeExternalUrl(srv.url);
      if (!checked.ok) return sendJson(res, 400, { error: checked.error });
      try {
        const token = ArvionCore.decryptSecret(srv.tokenEnc);
        const r = await fetch(checked.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
          signal: AbortSignal.timeout(10000),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return sendJson(res, 502, { error: `MCP "${srv.name}" retornou HTTP ${r.status}.` });
        const toolCount = Array.isArray(data?.result?.tools) ? data.result.tools.length : 0;
        return sendJson(res, 200, { ok: true, message: `MCP "${srv.name}" respondeu (${toolCount} ferramenta(s) anunciada(s)).` });
      } catch (err) {
        return sendJson(res, 502, { error: `Falha ao contatar MCP "${srv.name}": ${err.message}` });
      }
    }

    return sendJson(res, 400, { error: 'Conector desconhecido.' });
  }

  return sendJson(res, 400, { error: 'Ação POST desconhecida.' });
};
