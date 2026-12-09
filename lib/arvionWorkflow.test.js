const test = require('node:test');
const assert = require('node:assert/strict');
const Workflow = require('./arvionWorkflow');

function proposal(overrides = {}) {
  return {
    id: 'arv_test',
    title: 'Adicionar fluxo de PR',
    summary: 'Preserva o fluxo atual e adiciona revisão.',
    status: 'tested',
    files: [{ path: 'api/arvion.js', action: 'modify', diffStats: { added: 12, removed: 2 } }],
    testResults: { ok: true, label: 'npm test' },
    githubSync: { branchName: 'arvion/update-test' },
    ...overrides,
  };
}

test('ARVION gera relatório determinístico com arquivos, impacto e testes', () => {
  const report = Workflow.buildChangeReport(proposal());
  assert.match(report, /api\/arvion\.js/);
  assert.match(report, /\+12\/-2 linhas/);
  assert.match(report, /PASSOU: npm test/);
  assert.match(report, /sem merge automático/i);
});

test('ARVION bloqueia PR sem testes aprovados', () => {
  assert.throws(() => Workflow.validatePullRequestReadiness(proposal({ testResults: { ok: false } })), /testes.+sucesso/i);
});

test('ARVION bloqueia PR antes da sincronização da branch', () => {
  assert.throws(() => Workflow.validatePullRequestReadiness(proposal({ githubSync: null })), /branch isolada/i);
});

test('ARVION bloqueia PR duplicado e propostas descartadas', () => {
  assert.throws(() => Workflow.validatePullRequestReadiness(proposal({ githubPullRequest: { number: 7 } })), /já registrado/i);
  assert.throws(() => Workflow.validatePullRequestReadiness(proposal({ status: 'rejected' })), /descartadas/i);
});
