(function (root) {
  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  let localState = {
    tab: 'workspace',
    overview: null,
    loading: false,
    selectedPath: 'README.md',
    editorContent: '',
    editorLoadedPath: '',
    treeFilter: '',
    testOutput: null,
    connectorMsg: '',
  };

  async function apiJson(url, opts = {}, api) {
    const headers = {
      ...(api?.getAuthHeaders ? api.getAuthHeaders() : {}),
      ...(opts.headers || {}),
    };
    const res = await fetch(url, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function renderLockedGate(container, api, user) {
    const reason = !user
      ? 'Faça login com a conta oficial de Criador verificada para acessar o workspace ARVION.'
      : 'Sua conta atual é de membro padrão. Operações de leitura do repositório, conectores GitHub/Vercel/MCP e alteração de código são restritas ao Criador verificado.';
    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">ARVION · ENGENHARIA AUTÔNOMA</p>
          <h1>ARVION Workspace</h1>
          <p class="module-sub">Sistema independente de análise, diff em branch isolada, testes e conectores.</p>
        </div>
        <div class="module-actions">
          <button class="secondary-btn" id="arvionAskChatLocked" type="button">Consultar ARVION no Chat</button>
          <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
        </div>
      </div>
      <section class="holo-panel arvion-gate-card">
        <p class="eyebrow">CONTROLE DE ACESSO · CRIADOR</p>
        <h2>Acesso restrito ao Criador</h2>
        <p class="panel-note">${esc(reason)}</p>
        <div class="panel-actions">
          <button class="primary-btn" id="arvionOpenAuthBtn" type="button">${user ? 'Ver Perfil' : 'Entrar como Criador'}</button>
          <button class="secondary-btn" id="arvionBackCentralBtn" type="button">Voltar à Central</button>
        </div>
      </section>
    `;
    container.querySelector('#arvionOpenAuthBtn')?.addEventListener('click', () => {
      if (user) api.navigate('profile');
      else api.openAuth?.();
    });
    container.querySelector('#arvionBackCentralBtn')?.addEventListener('click', () => api.navigate('central'));
    container.querySelector('#arvionAskChatLocked')?.addEventListener('click', () => {
      const sel = document.getElementById('agentSelect');
      if (sel) sel.value = 'arvion';
      api.navigate('chat');
    });
    container.querySelectorAll('[data-nav-back]').forEach((b) => {
      b.onclick = () => api.navigate('central');
    });
  }

  function renderDiffHtml(diffRows) {
    if (!Array.isArray(diffRows) || !diffRows.length) {
      return '<p class="panel-note">Sem diferenças de linha registradas.</p>';
    }
    return `
      <div class="arvion-diff-box tabular-nums">
        ${diffRows.slice(0, 120).map((row) => {
          const kind = row.type === 'add' ? 'add' : (row.type === 'del' ? 'del' : 'same');
          const prefix = kind === 'add' ? '+' : (kind === 'del' ? '-' : ' ');
          return `<div class="arvion-diff-line ${kind}"><span class="diff-ln">${row.line ?? ''}</span><span class="diff-sig">${prefix}</span><code>${esc(row.text ?? '')}</code></div>`;
        }).join('')}
      </div>
    `;
  }

  function formatStatusBadge(status) {
    const map = {
      draft: { label: 'Rascunho', cls: 'tone-muted' },
      tested: { label: 'Testado', cls: 'tone-cyan' },
      applied: { label: 'Aplicado', cls: 'tone-ok' },
      reverted: { label: 'Revertido', cls: 'tone-warn' },
      rejected: { label: 'Descartado', cls: 'tone-err' },
    };
    const item = map[status] || { label: status || 'Rascunho', cls: 'tone-muted' };
    return `<span class="badge-chip ${item.cls}">${esc(item.label)}</span>`;
  }

  function renderWorkspaceTab(container, api) {
    const ov = localState.overview || { repoTree: [], proposals: [], commands: [] };
    const q = (localState.treeFilter || '').trim().toLowerCase();
    const filteredTree = (ov.repoTree || []).filter((item) => !q || item.path.toLowerCase().includes(q));
    const proposals = ov.proposals || [];

    return `
      <div class="arvion-workspace-grid">
        <section class="holo-panel arvion-tree-panel">
          <div class="panel-head-row">
            <h3>Repositório (${filteredTree.length})</h3>
            <button class="secondary-btn btn-xs" id="arvionReloadBtn" type="button">Atualizar</button>
          </div>
          <input id="arvionTreeSearch" type="search" value="${esc(localState.treeFilter)}" placeholder="Filtrar arquivos (ex.: modules/)" aria-label="Filtrar arquivos do repositório">
          <div class="arvion-tree-list">
            ${filteredTree.map((f) => `
              <button type="button" class="arvion-file-btn ${f.path === localState.selectedPath ? 'active' : ''}" data-arv-file="${esc(f.path)}">
                <span>${esc(f.path)}</span>
                <small class="tabular-nums">${Math.max(1, Math.round((f.size || 0) / 1024))} KB</small>
              </button>
            `).join('') || '<p class="empty-msg">Nenhum arquivo encontrado.</p>'}
          </div>
        </section>

        <section class="holo-panel arvion-editor-panel">
          <div class="panel-head-row">
            <h3>Editor de Proposta &amp; Sandbox</h3>
            <div class="inline-btns">
              <button class="secondary-btn btn-xs" data-arv-run="test" type="button">▶ npm test</button>
              <button class="secondary-btn btn-xs" data-arv-run="lint" type="button">✓ npm run lint</button>
            </div>
          </div>

          ${localState.testOutput ? `
            <div class="arvion-test-banner ${localState.testOutput.ok ? 'ok' : 'err'}">
              <div class="panel-head-row">
                <strong>${esc(localState.testOutput.label)} · ${localState.testOutput.ok ? 'PASSOU' : 'FALHOU'} (${localState.testOutput.durationMs} ms)</strong>
                <button class="icon-btn-xs" id="arvionCloseTestOut" type="button" aria-label="Fechar saída">×</button>
              </div>
              <pre class="arvion-cmd-pre">${esc(localState.testOutput.output)}</pre>
            </div>
          ` : ''}

          <div class="form-grid">
            <label>Caminho do arquivo
              <input id="arvionPropPath" type="text" value="${esc(localState.selectedPath)}" placeholder="Ex.: modules/exemplo.js">
            </label>
            <label>Título da proposta
              <input id="arvionPropTitle" type="text" placeholder="Ex.: Ajuste de validação no módulo X">
            </label>
          </div>
          <label>Resumo / Objetivo da alteração
            <input id="arvionPropSummary" type="text" placeholder="Explique brevemente o motivo técnico desta edição">
          </label>
          <label>Conteúdo proposto
            <textarea id="arvionPropContent" class="arvion-code-textarea" rows="11" spellcheck="false">${esc(localState.editorContent)}</textarea>
          </label>
          <div class="panel-actions">
            <button class="primary-btn" id="arvionCreatePropBtn" type="button">Gerar Diff em Branch Isolada</button>
            <button class="secondary-btn" id="arvionLoadSelectedBtn" type="button">Recarregar Arquivo Original</button>
          </div>
        </section>
      </div>

      <section class="holo-panel arvion-proposals-panel">
        <div class="panel-head-row">
          <h3>Propostas &amp; Aprovação do Criador (${proposals.length})</h3>
          <span class="panel-note">Nenhuma alteração modifica arquivos ou branches sem sua aprovação explícita.</span>
        </div>
        <div class="arvion-proposals-list">
          ${proposals.map((p) => `
            <article class="arvion-prop-card">
              <div class="panel-head-row">
                <div>
                  <strong>${esc(p.title)}</strong>
                  <div class="arvion-prop-meta tabular-nums">
                    <code>${esc(p.branchName)}</code>
                    <span>${esc((p.files || []).map((f) => f.path).join(', '))}</span>
                    <span>${new Date(p.createdAt).toLocaleString('pt-BR')}</span>
                  </div>
                </div>
                <div class="inline-btns">
                  ${formatStatusBadge(p.status)}
                  ${p.testResults ? `<span class="badge-chip ${p.testResults.ok ? 'tone-ok' : 'tone-err'}">${p.testResults.ok ? 'Testes OK' : 'Falha Testes'}</span>` : ''}
                </div>
              </div>
              ${p.summary ? `<p class="panel-note">${esc(p.summary)}</p>` : ''}
              ${(p.files || []).map((f) => `
                <details class="arvion-diff-details" open>
                  <summary>Diff: <code>${esc(f.path)}</code></summary>
                  ${renderDiffHtml(f.diff)}
                </details>
              `).join('')}
              ${p.githubSync?.branchUrl ? `<p class="panel-note tone-ok">Branch sincronizada no GitHub: <code>${esc(p.githubSync.branchName)}</code></p>` : ''}
              ${p.githubPullRequest?.number ? `<p class="panel-note tone-cyan">Pull Request aberto: <a href="${esc(p.githubPullRequest.url)}" target="_blank" rel="noopener noreferrer">PR #${esc(String(p.githubPullRequest.number))}</a> · <span class="badge-chip tone-muted">Revisão pendente — sem merge automático</span></p>` : ''}
              <div class="inline-btns arvion-prop-actions">
                <button class="secondary-btn btn-xs" data-prop-test="${esc(p.id)}" type="button">▶ Testar Proposta</button>
                <button class="secondary-btn btn-xs" data-prop-push="${esc(p.id)}" type="button">↗ Enviar Branch GitHub</button>
                ${p.githubSync?.branchName && !p.githubPullRequest?.number && p.testResults?.ok && p.status !== 'rejected' ? `<button class="secondary-btn btn-xs" data-prop-pr="${esc(p.id)}" type="button">⇅ Abrir Pull Request</button>` : ''}
                ${p.status !== 'applied' && p.status !== 'rejected' ? `<button class="primary-btn btn-xs" data-prop-apply="${esc(p.id)}" type="button">✓ Aprovar e Aplicar</button>` : ''}
                ${p.status === 'applied' ? `<button class="danger-btn btn-xs" data-prop-revert="${esc(p.id)}" type="button">↺ Reverter Snapshot</button>` : ''}
                ${p.status !== 'applied' && p.status !== 'rejected' ? `<button class="danger-btn btn-xs" data-prop-reject="${esc(p.id)}" type="button">Descartar</button>` : ''}
              </div>
            </article>
          `).join('') || '<p class="empty-msg">Nenhuma proposta criada ainda. Selecione um arquivo acima ou peça ao agente ARVION no Chat.</p>'}
        </div>
      </section>
    `;
  }

  function renderConnectorsTab() {
    const conn = localState.overview?.connectors || { github: {}, vercel: {}, mcpServers: [] };
    const gh = conn.github || {};
    const vc = conn.vercel || {};
    const mcps = conn.mcpServers || [];

    return `
      ${localState.connectorMsg ? `<div class="arvion-test-banner ok"><p style="margin:0">${esc(localState.connectorMsg)}</p></div>` : ''}
      <div class="split-2">
        <section class="holo-panel">
          <div class="panel-head-row">
            <h3>Conector GitHub</h3>
            <span class="badge-chip ${gh.configured ? 'tone-ok' : 'tone-warn'}">${gh.configured ? 'Configurado' : 'Pendente'}</span>
          </div>
          <p class="panel-note">Tokens são cifrados no servidor com AES-256-GCM e nunca retornam ao navegador${gh.tokenHint ? ` (atual: <code>${esc(gh.tokenHint)}</code>)` : ''}.</p>
          <label>Owner / Organização <input id="arvGhOwner" type="text" value="${esc(gh.owner || '')}" placeholder="ex.: seu-usuario"></label>
          <label>Repositório <input id="arvGhRepo" type="text" value="${esc(gh.repo || '')}" placeholder="ex.: nexus-orion"></label>
          <label>Branch Base <input id="arvGhBranch" type="text" value="${esc(gh.defaultBranch || 'main')}" placeholder="main"></label>
          <label>Personal Access Token (opcional se já salvo ou em GITHUB_TOKEN) <input id="arvGhToken" type="password" autocomplete="off" placeholder="ghp_..."></label>
          <div class="panel-actions">
            <button class="primary-btn" id="arvSaveGhBtn" type="button">Salvar GitHub</button>
            <button class="secondary-btn" id="arvTestGhBtn" type="button">Testar Conexão</button>
          </div>
        </section>

        <section class="holo-panel">
          <div class="panel-head-row">
            <h3>Conector Vercel</h3>
            <span class="badge-chip ${vc.configured ? 'tone-ok' : 'tone-warn'}">${vc.configured ? 'Configurado' : 'Pendente'}</span>
          </div>
          <p class="panel-note">Consulta status e pré-visualizações de deploy sem publicar produção automaticamente${vc.tokenHint ? ` (atual: <code>${esc(vc.tokenHint)}</code>)` : ''}.</p>
          <label>Project ID <input id="arvVcProj" type="text" value="${esc(vc.projectId || '')}" placeholder="prj_..."></label>
          <label>Team ID (opcional) <input id="arvVcTeam" type="text" value="${esc(vc.teamId || '')}" placeholder="team_..."></label>
          <label>Vercel Token (opcional se já salvo ou em VERCEL_TOKEN) <input id="arvVcToken" type="password" autocomplete="off" placeholder="Token Vercel"></label>
          <div class="panel-actions">
            <button class="primary-btn" id="arvSaveVcBtn" type="button">Salvar Vercel</button>
            <button class="secondary-btn" id="arvTestVcBtn" type="button">Testar Conexão</button>
          </div>
        </section>
      </div>

      <section class="holo-panel" style="margin-top:14px">
        <div class="panel-head-row">
          <h3>Servidores Compatíveis com MCP (${mcps.length})</h3>
        </div>
        <div class="form-grid">
          <label>Nome do Servidor <input id="arvMcpName" type="text" placeholder="Ex.: Docs / Repo MCP"></label>
          <label>Endpoint HTTPS (bloqueia IPs privados) <input id="arvMcpUrl" type="url" placeholder="https://mcp.exemplo.com/rpc"></label>
          <label>Ferramentas (vírgula) <input id="arvMcpTools" type="text" placeholder="search_docs, list_issues"></label>
          <label>Bearer Token (opcional) <input id="arvMcpToken" type="password" autocomplete="off" placeholder="Opcional"></label>
        </div>
        <div class="panel-actions">
          <button class="primary-btn" id="arvAddMcpBtn" type="button">Adicionar Servidor MCP</button>
        </div>
        <div class="list-stack" style="margin-top:12px">
          ${mcps.map((m) => `
            <div class="archive-item">
              <div class="panel-head-row">
                <strong>${esc(m.name)}</strong>
                <span class="tone-muted">${esc(m.url)}</span>
              </div>
              <p class="panel-note">Tools: ${esc((m.tools || []).join(', ') || 'Descoberta via tools/list')}${m.tokenHint ? ` · Token ${esc(m.tokenHint)}` : ''}</p>
              <div class="inline-btns">
                <button class="secondary-btn btn-xs" data-mcp-test="${esc(m.id)}" type="button">Testar tools/list</button>
                <button class="danger-btn btn-xs" data-mcp-del="${esc(m.id)}" type="button">Remover</button>
              </div>
            </div>
          `).join('') || '<p class="empty-msg">Nenhum servidor MCP cadastrado.</p>'}
        </div>
      </section>
    `;
  }

  function renderAuditTab() {
    const logs = localState.overview?.auditLog || [];
    return `
      <section class="holo-panel">
        <div class="panel-head-row">
          <h3>Registro de Auditoria &amp; Ações (${logs.length})</h3>
        </div>
        <div class="list-stack">
          ${logs.map((entry) => `
            <div class="archive-item">
              <div class="panel-head-row">
                <strong>${esc(entry.action)}</strong>
                <span class="tabular-nums tone-muted">${new Date(entry.at).toLocaleString('pt-BR')}</span>
              </div>
              <p class="panel-note">${esc(entry.detail || '')} · <span>@${esc(entry.actor || 'creator')}</span></p>
            </div>
          `).join('') || '<p class="empty-msg">Nenhuma operação registrada ainda.</p>'}
        </div>
      </section>
    `;
  }

  function render(container, api) {
    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">ARVION · SISTEMA DE ENGENHARIA DE SOFTWARE</p>
          <h1>ARVION Workspace</h1>
          <p class="module-sub">Análise de repositório, propostas com diff em branch isolada, testes automatizados, conectores GitHub/Vercel/MCP e reversão segura.</p>
        </div>
        <div class="module-actions">
          <button class="primary-btn" id="arvionOpenAgentBtn" type="button">Abrir ARVION no Chat</button>
          <button class="secondary-btn" data-nav-back="central" type="button">← Voltar</button>
        </div>
      </div>

      <div class="seg-tabs arvion-tabs" role="tablist">
        <button class="seg-tab ${localState.tab === 'workspace' ? 'active' : ''}" data-arv-tab="workspace" type="button">Workspace &amp; Diffs</button>
        <button class="seg-tab ${localState.tab === 'connectors' ? 'active' : ''}" data-arv-tab="connectors" type="button">Conectores (GitHub / Vercel / MCP)</button>
        <button class="seg-tab ${localState.tab === 'audit' ? 'active' : ''}" data-arv-tab="audit" type="button">Logs &amp; Auditoria</button>
      </div>

      <div id="arvionTabBody">
        ${localState.loading && !localState.overview
          ? '<section class="holo-panel"><p class="panel-note">Carregando repositório e estado do ARVION…</p></section>'
          : (localState.tab === 'connectors' ? renderConnectorsTab() : (localState.tab === 'audit' ? renderAuditTab() : renderWorkspaceTab(container, api)))}
      </div>
    `;

    container.querySelectorAll('[data-nav-back]').forEach((b) => {
      b.onclick = () => api.navigate('central');
    });
    container.querySelector('#arvionOpenAgentBtn')?.addEventListener('click', () => {
      const sel = document.getElementById('agentSelect');
      if (sel) sel.value = 'arvion';
      api.navigate('chat');
      api.toast('Agente ARVION selecionado no Chat.');
    });
    container.querySelectorAll('[data-arv-tab]').forEach((btn) => {
      btn.onclick = () => {
        localState.tab = btn.dataset.arvTab;
        render(container, api);
      };
    });

    if (localState.tab === 'workspace') wireWorkspaceEvents(container, api);
    else if (localState.tab === 'connectors') wireConnectorEvents(container, api);
  }

  function wireWorkspaceEvents(container, api) {
    container.querySelector('#arvionReloadBtn')?.addEventListener('click', () => loadOverviewAndRender(container, api));
    container.querySelector('#arvionCloseTestOut')?.addEventListener('click', () => {
      localState.testOutput = null;
      render(container, api);
    });
    const searchEl = container.querySelector('#arvionTreeSearch');
    if (searchEl) {
      searchEl.oninput = () => {
        localState.treeFilter = searchEl.value;
        render(container, api);
        const again = container.querySelector('#arvionTreeSearch');
        if (again) {
          again.focus();
          again.setSelectionRange(again.value.length, again.value.length);
        }
      };
    }

    container.querySelectorAll('[data-arv-file]').forEach((btn) => {
      btn.onclick = () => loadFileIntoEditor(btn.dataset.arvFile, container, api);
    });
    container.querySelector('#arvionLoadSelectedBtn')?.addEventListener('click', () => {
      const p = container.querySelector('#arvionPropPath')?.value.trim() || localState.selectedPath;
      loadFileIntoEditor(p, container, api);
    });

    container.querySelectorAll('[data-arv-run]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion?action=run_tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'run_tests', commandKey: btn.dataset.arvRun }),
          }, api);
          localState.testOutput = data.result;
          if (localState.overview) {
            localState.overview.proposals = data.proposals;
            localState.overview.auditLog = data.auditLog;
          }
          render(container, api);
          api.toast(data.result.ok ? 'Execução concluída com sucesso!' : 'Execução retornou falhas.');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    container.querySelector('#arvionCreatePropBtn')?.addEventListener('click', async () => {
      const filePath = container.querySelector('#arvionPropPath')?.value.trim();
      const title = container.querySelector('#arvionPropTitle')?.value.trim() || `Atualizar ${filePath}`;
      const summary = container.querySelector('#arvionPropSummary')?.value.trim();
      const newContent = container.querySelector('#arvionPropContent')?.value ?? '';
      if (!filePath) return api.toast('Informe o caminho do arquivo.');
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_proposal',
            title,
            summary,
            files: [{ path: filePath, newContent }],
          }),
        }, api);
        if (localState.overview) {
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
        }
        render(container, api);
        api.toast('Proposta gerada em branch isolada! Revise o diff abaixo.');
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelectorAll('[data-prop-test]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'run_tests', commandKey: 'test', proposalId: btn.dataset.propTest }),
          }, api);
          localState.testOutput = data.result;
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
          render(container, api);
          api.toast(data.result.ok ? 'Testes da proposta passaram!' : 'Testes falharam.');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    container.querySelectorAll('[data-prop-apply]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'apply_proposal', proposalId: btn.dataset.propApply }),
          }, api);
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
          render(container, api);
          api.toast('Proposta aprovada e aplicada com snapshot salvo para reversão.');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    container.querySelectorAll('[data-prop-revert]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'revert_proposal', proposalId: btn.dataset.propRevert }),
          }, api);
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
          render(container, api);
          api.toast('Alteração revertida a partir do snapshot original.');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    container.querySelectorAll('[data-prop-reject]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'reject_proposal', proposalId: btn.dataset.propReject }),
          }, api);
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
          render(container, api);
          api.toast('Proposta descartada.');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    container.querySelectorAll('[data-prop-push]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'push_github_branch', proposalId: btn.dataset.propPush }),
          }, api);
          localState.overview.proposals = data.proposals;
          localState.overview.auditLog = data.auditLog;
          render(container, api);
          api.toast('Branch isolada enviada ao GitHub!');
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });

    // ── ARVION PR WORKFLOW (infinall/arvion-pr-flow) ───────────────────────────
    // Abre um Pull Request draft no GitHub para a proposta. Nunca faz merge.
    // Visível apenas quando: branch enviada + testes OK + PR ainda não existe.
    container.querySelectorAll('[data-prop-pr]').forEach((btn) => {
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          const data = await apiJson('/api/arvion-workflow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'open_pull_request', proposalId: btn.dataset.propPr }),
          }, api);
          if (localState.overview) {
            const idx = localState.overview.proposals.findIndex((p) => p.id === data.proposal?.id);
            if (idx >= 0) localState.overview.proposals[idx] = data.proposal;
          }
          render(container, api);
          api.toast(`Pull Request #${data.pullRequest.number} aberto como rascunho — revisão pendente, sem merge automático.`);
        } catch (err) {
          api.toast(err.message);
          btn.disabled = false;
        }
      };
    });
    // ──────────────────────────────────────────────────────────────────────────
  }

  function wireConnectorEvents(container, api) {
    container.querySelector('#arvSaveGhBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'save_connector',
            kind: 'github',
            owner: container.querySelector('#arvGhOwner')?.value.trim(),
            repo: container.querySelector('#arvGhRepo')?.value.trim(),
            defaultBranch: container.querySelector('#arvGhBranch')?.value.trim(),
            token: container.querySelector('#arvGhToken')?.value,
          }),
        }, api);
        localState.overview.connectors = data.connectors;
        localState.overview.auditLog = data.auditLog;
        localState.connectorMsg = 'Conector GitHub salvo com criptografia no servidor.';
        render(container, api);
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelector('#arvTestGhBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'test_connector', kind: 'github' }),
        }, api);
        localState.connectorMsg = data.message;
        render(container, api);
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelector('#arvSaveVcBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'save_connector',
            kind: 'vercel',
            projectId: container.querySelector('#arvVcProj')?.value.trim(),
            teamId: container.querySelector('#arvVcTeam')?.value.trim(),
            token: container.querySelector('#arvVcToken')?.value,
          }),
        }, api);
        localState.overview.connectors = data.connectors;
        localState.overview.auditLog = data.auditLog;
        localState.connectorMsg = 'Conector Vercel salvo com criptografia no servidor.';
        render(container, api);
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelector('#arvTestVcBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'test_connector', kind: 'vercel' }),
        }, api);
        localState.connectorMsg = data.message;
        render(container, api);
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelector('#arvAddMcpBtn')?.addEventListener('click', async () => {
      try {
        const data = await apiJson('/api/arvion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'save_connector',
            kind: 'mcp',
            name: container.querySelector('#arvMcpName')?.value.trim(),
            url: container.querySelector('#arvMcpUrl')?.value.trim(),
            tools: container.querySelector('#arvMcpTools')?.value.trim(),
            token: container.querySelector('#arvMcpToken')?.value,
          }),
        }, api);
        localState.overview.connectors = data.connectors;
        localState.overview.auditLog = data.auditLog;
        localState.connectorMsg = 'Servidor MCP adicionado.';
        render(container, api);
      } catch (err) {
        api.toast(err.message);
      }
    });

    container.querySelectorAll('[data-mcp-test]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'test_connector', kind: 'mcp', id: btn.dataset.mcpTest }),
          }, api);
          localState.connectorMsg = data.message;
          render(container, api);
        } catch (err) {
          api.toast(err.message);
        }
      };
    });

    container.querySelectorAll('[data-mcp-del]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          const data = await apiJson('/api/arvion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'save_connector', kind: 'remove_mcp', id: btn.dataset.mcpDel }),
          }, api);
          localState.overview.connectors = data.connectors;
          localState.overview.auditLog = data.auditLog;
          localState.connectorMsg = 'Servidor MCP removido.';
          render(container, api);
        } catch (err) {
          api.toast(err.message);
        }
      };
    });
  }

  async function loadOverviewAndRender(container, api) {
    localState.loading = true;
    render(container, api);
    try {
      const data = await apiJson('/api/arvion?action=overview', {}, api);
      localState.overview = data;
      localState.loading = false;
      if (!localState.editorLoadedPath && data.repoTree?.length) {
        const initialFile = data.repoTree.find((f) => f.path === localState.selectedPath)?.path || data.repoTree[0].path;
        await loadFileIntoEditor(initialFile, container, api);
        return;
      }
      render(container, api);
    } catch (err) {
      localState.loading = false;
      render(container, api);
      api.toast(`Erro ao carregar ARVION: ${err.message}`);
    }
  }

  async function loadFileIntoEditor(filePath, container, api) {
    try {
      const data = await apiJson(`/api/arvion?action=file&path=${encodeURIComponent(filePath)}`, {}, api);
      localState.selectedPath = data.file.path;
      localState.editorLoadedPath = data.file.path;
      localState.editorContent = data.file.content || '';
      render(container, api);
    } catch (err) {
      api.toast(`Erro ao carregar arquivo: ${err.message}`);
    }
  }

  function mount(container, api, user) {
    if (!container) return;
    if (!user || !user.isCreator || !user.verified) {
      renderLockedGate(container, api, user);
      return;
    }
    loadOverviewAndRender(container, api);
  }

  root.NexusArvionPanel = { mount };
}(typeof window !== 'undefined' ? window : this));
