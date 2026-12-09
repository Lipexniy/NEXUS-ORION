const Accounts = require('./accountsCore');

function sanitizeReportText(value, max = 6000) {
  return Accounts.sanitizeMultilineText(String(value || ''), max);
}

function buildChangeReport(proposal) {
  if (!proposal || !proposal.id) throw new Error('Proposta ARVION inválida.');
  const files = Array.isArray(proposal.files) ? proposal.files : [];
  const totals = files.reduce((acc, file) => {
    acc.added += Number(file?.diffStats?.added || 0);
    acc.removed += Number(file?.diffStats?.removed || 0);
    return acc;
  }, { added: 0, removed: 0 });
  const checks = proposal.testResults
    ? `${proposal.testResults.ok ? 'PASSOU' : 'FALHOU'}: ${proposal.testResults.label || proposal.testResults.commandKey || 'testes'}`
    : 'NÃO EXECUTADOS';
  const fileRows = files.length
    ? files.map((file) => `- \`${file.path}\` (${file.action || 'modify'}; +${Number(file?.diffStats?.added || 0)}/-${Number(file?.diffStats?.removed || 0)})`).join('\n')
    : '- Nenhum arquivo registrado';

  return sanitizeReportText([
    '## Resumo ARVION',
    proposal.summary || proposal.title,
    '',
    '## Arquivos alterados',
    fileRows,
    '',
    '## Impacto',
    `- ${files.length} arquivo(s)`,
    `- +${totals.added}/-${totals.removed} linhas`,
    '',
    '## Verificações',
    `- ${checks}`,
    '',
    '## Segurança operacional',
    '- Branch isolada; sem merge automático.',
    '- Revisão humana obrigatória antes de integrar à branch base.',
  ].join('\n'));
}

function validatePullRequestReadiness(proposal) {
  if (!proposal) throw new Error('Proposta não encontrada.');
  if (['rejected', 'reverted'].includes(proposal.status)) throw new Error('Propostas descartadas ou revertidas não podem abrir Pull Request.');
  if (!proposal.testResults?.ok) throw new Error('Execute os testes da proposta com sucesso antes de abrir o Pull Request.');
  if (!proposal.githubSync?.branchName) throw new Error('Envie a branch isolada ao GitHub antes de abrir o Pull Request.');
  if (proposal.githubPullRequest?.number) throw new Error(`Pull Request #${proposal.githubPullRequest.number} já registrado para esta proposta.`);
  return true;
}

async function githubRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'NEXUS-ARVION',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    signal: options.signal || AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`GitHub retornou HTTP ${response.status}: ${data?.message || 'falha'}`);
  return data;
}

async function createPullRequest({ token, owner, repo, baseBranch, proposal }) {
  validatePullRequestReadiness(proposal);
  if (!token || !owner || !repo) throw new Error('Conector GitHub incompleto.');
  const title = sanitizeReportText(`[ARVION] ${proposal.title}`, 180);
  const report = buildChangeReport(proposal);
  const data = await githubRequest(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`, token, {
    method: 'POST',
    body: JSON.stringify({
      title,
      body: report,
      head: proposal.githubSync.branchName,
      base: baseBranch || 'main',
      draft: true,
      maintainer_can_modify: true,
    }),
  });
  return {
    number: data.number,
    url: data.html_url,
    state: data.state,
    draft: Boolean(data.draft),
    title: data.title || title,
    baseBranch: data.base?.ref || baseBranch || 'main',
    headBranch: data.head?.ref || proposal.githubSync.branchName,
    openedAt: Date.now(),
  };
}

module.exports = { buildChangeReport, validatePullRequestReadiness, createPullRequest };
