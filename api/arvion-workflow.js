const Accounts = require('../lib/accountsCore');
const ArvionCore = require('../lib/arvionCore');
const ArvionWorkflow = require('../lib/arvionWorkflow');
const { getCurrentUser, checkSameOrigin } = require('./auth');

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  const user = getCurrentUser(req);
  if (!user) return sendJson(res, 401, { error: 'Autenticação necessária.' });
  if (!Accounts.isVerifiedCreatorUser(user)) return sendJson(res, 403, { error: 'Acesso restrito ao Criador verificado.' });
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Método não permitido.' });
  }
  if (!checkSameOrigin(req)) return sendJson(res, 403, { error: 'Origem da solicitação não permitida.' });

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'JSON inválido.' }); }
  }
  if (body.action !== 'open_pull_request') return sendJson(res, 400, { error: 'Ação desconhecida.' });

  const store = ArvionCore.readArvionStore();
  const proposal = store.proposals.find((item) => item.id === body.proposalId);
  if (!proposal) return sendJson(res, 404, { error: 'Proposta não encontrada.' });

  try {
    ArvionWorkflow.validatePullRequestReadiness(proposal);
    const github = store.connectors?.github || {};
    const token = ArvionCore.decryptSecret(github.tokenEnc) || String(process.env.GITHUB_TOKEN || '').trim();
    const pullRequest = await ArvionWorkflow.createPullRequest({
      token,
      owner: github.owner,
      repo: github.repo,
      baseBranch: github.defaultBranch || 'main',
      proposal,
    });
    proposal.githubPullRequest = pullRequest;
    proposal.changeReport = ArvionWorkflow.buildChangeReport(proposal);
    ArvionCore.appendAudit(store, user, 'Pull Request aberto', `${github.owner}/${github.repo}#${pullRequest.number}`, { proposalId: proposal.id });
    ArvionCore.writeArvionStore(store);
    return sendJson(res, 201, {
      ok: true,
      pullRequest,
      report: proposal.changeReport,
      proposal: ArvionCore.toPublicProposal(proposal),
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message });
  }
};
