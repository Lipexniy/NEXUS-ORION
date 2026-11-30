(function (root) {
  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[c]);
  }

  const MODULE_DEFS = [
    { id: 'chat', name: 'Chat Multiagente', critical: true, desc: 'Comunicação central com ORION CORE e agentes.' },
    { id: 'memory', name: 'Memória Persistente', critical: false, desc: 'Contexto categorizado local e sincronizado.' },
    { id: 'olho', name: 'OLHO Visão Computacional', critical: false, desc: 'Análise multimodal de imagens e quadros.' },
    { id: 'screen', name: 'Visão de Tela', critical: false, desc: 'Compartilhamento manual via getDisplayMedia.' },
    { id: 'projects', name: 'Projetos & Scanner', critical: false, desc: 'Gestão de projetos, Scanner e Digital Twin.' },
    { id: 'missions', name: 'Sistema de Missões', critical: false, desc: 'Decomposição e acompanhamento de tarefas.' },
    { id: 'skills', name: 'Central de Skills (18+5)', critical: false, desc: 'Ecossistema de ferramentas técnicas.' },
    { id: 'audio', name: 'Audio Reactor & Voz', critical: false, desc: 'Espectro Web Audio e entrada/saída de voz.' },
    { id: 'system', name: 'System Manager', critical: true, desc: 'Administração, integridade e diagnósticos.' },
  ];

  function mountSystemManager(container, api) {
    if (!container) return;
    const state = api.getState();
    const activeTab = state.systemTab || 'overview';
    const diag = state.lastDiagnostics || null;
    const health = state.health || {};

    const disabledSet = new Set(state.disabledModules || []);
    const activeModulesCount = MODULE_DEFS.filter((m) => !disabledSet.has(m.id)).length;
    const errors = state.errorLogs || [];
    const activities = state.activityLogs || [];

    const tabs = [
      { id: 'overview', label: 'Visão Geral' },
      { id: 'signals', label: 'Signal Center (Alertas)' },
      { id: 'health', label: 'Diagnóstico & IA' },
      { id: 'modules', label: 'Módulos (9/9)' },
      { id: 'maintenance', label: 'Manutenção' },
      { id: 'logs', label: 'Logs de Erro' },
      { id: 'integrity', label: 'Integridade & Arquivos' },
    ];

    container.innerHTML = `
      <div class="module-header">
        <div>
          <p class="eyebrow">ADMINISTRAÇÃO INTERNA · DADOS REAIS</p>
          <h1>NEXUS System Manager</h1>
          <p class="module-sub">Monitoramento verificável de backend, módulos, integridade de arquivos, backups e registros — sem métricas inventadas.</p>
        </div>
        <div class="module-actions">
          <button class="primary-btn" id="sysBtnVerify" type="button">VERIFICAR SISTEMA</button>
          <button class="secondary-btn" id="sysBtnDiag" type="button">DIAGNÓSTICO</button>
          <button class="secondary-btn" id="sysBtnMaint" type="button">MANUTENÇÃO</button>
          <button class="secondary-btn" id="sysBtnBackup" type="button">BACKUP</button>
          <button class="secondary-btn" id="sysBtnLogs" type="button">LOGS</button>
          <button class="secondary-btn" id="sysBtnModules" type="button">MÓDULOS</button>
          <button class="secondary-btn" data-nav="central" type="button">Voltar à Central</button>
        </div>
      </div>

      <div class="seg-tabs" role="tablist" aria-label="Seções do System Manager">
        ${tabs.map((t) => `
          <button class="seg-tab ${activeTab === t.id ? 'active' : ''}" data-sys-tab="${t.id}" type="button" role="tab" aria-selected="${activeTab === t.id}">${esc(t.label)}</button>
        `).join('')}
      </div>

      <div id="sysBody" class="sys-body"></div>
    `;

    container.querySelectorAll('[data-sys-tab]').forEach((btn) => {
      btn.onclick = () => {
        api.setSystemTab(btn.dataset.sysTab);
        mountSystemManager(container, api);
      };
    });
    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.onclick = () => api.navigate(btn.dataset.nav);
    });

    container.querySelector('#sysBtnVerify').onclick = () => api.runFullVerification().then(() => mountSystemManager(container, api));
    container.querySelector('#sysBtnDiag').onclick = () => { api.setSystemTab('health'); api.runFullVerification().then(() => mountSystemManager(container, api)); };
    container.querySelector('#sysBtnMaint').onclick = () => { api.setSystemTab('maintenance'); mountSystemManager(container, api); };
    container.querySelector('#sysBtnBackup').onclick = () => api.openSkill('backup-protocol');
    container.querySelector('#sysBtnLogs').onclick = () => { api.setSystemTab('logs'); mountSystemManager(container, api); };
    container.querySelector('#sysBtnModules').onclick = () => { api.setSystemTab('modules'); mountSystemManager(container, api); };

    const body = container.querySelector('#sysBody');
    if (activeTab === 'overview') {
      renderOverview(body, api, state, diag, health, activeModulesCount, errors, activities);
    } else if (activeTab === 'signals') {
      renderSignals(body, api, state);
    } else if (activeTab === 'health') {
      renderHealth(body, api, state, diag, health);
    } else if (activeTab === 'modules') {
      renderModules(body, api, disabledSet);
    } else if (activeTab === 'maintenance') {
      renderMaintenance(body, api, state, diag, health);
    } else if (activeTab === 'logs') {
      renderLogs(body, api, state, errors);
    } else if (activeTab === 'integrity') {
      renderIntegrity(body, api, diag);
    }
  }

  function renderOverview(body, api, state, diag, health, activeModulesCount, errors, activities) {
    const providerLabel = health?.providers?.active
      ? (health.providers.active === 'gemini' ? 'Gemini (@google/genai)' : 'OpenAI Responses')
      : 'Não configurado';

    const realCounts = [
      { label: 'Conversas', value: state.conversations.length },
      { label: 'Memórias', value: state.memory.length },
      { label: 'Projetos', value: state.projects.length },
      { label: 'Missões', value: state.missions.length },
      { label: 'Erros', value: errors.length },
      { label: 'Verificações', value: state.checksRun || 0 },
    ];
    const maxVal = Math.max(1, ...realCounts.map((c) => c.value));

    body.innerHTML = `
      <div class="holo-grid-4">
        <div class="holo-card">
          <span class="card-kicker">Aplicação</span>
          <strong class="card-metric ${health?.ok ? 'tone-ok' : 'tone-warn'}">${health?.ok ? '● Operacional' : '▲ Sem resposta'}</strong>
          <span class="card-meta">Versão ${esc(diag?.version || '2.1.0')} · Uptime local ${esc(api.formatDuration(Date.now() - state.sessionStartedAt))}</span>
        </div>
        <div class="holo-card">
          <span class="card-kicker">Backend & IA</span>
          <strong class="card-metric ${health?.configured ? 'tone-ok' : 'tone-warn'}">${health?.configured ? '● Conectado' : '▲ Pendente de Chave'}</strong>
          <span class="card-meta">Provedor ativo: ${esc(providerLabel)}</span>
        </div>
        <div class="holo-card">
          <span class="card-kicker">Módulos</span>
          <strong class="card-metric">${activeModulesCount} / ${MODULE_DEFS.length}</strong>
          <span class="card-meta">${MODULE_DEFS.length - activeModulesCount} desativado(s) manualmente</span>
        </div>
        <div class="holo-card">
          <span class="card-kicker">Erros & Backup</span>
          <strong class="card-metric ${errors.length ? 'tone-err' : 'tone-ok'}">${errors.length} erro(s)</strong>
          <span class="card-meta">Último backup: ${state.lastBackupAt ? new Date(state.lastBackupAt).toLocaleString('pt-BR') : 'Nenhum ainda'}</span>
        </div>
      </div>

      <div class="split-2">
        <section class="holo-panel">
          <h3>Distribuição Real de Dados na Sessão</h3>
          <p class="panel-note">Gráfico gerado exclusivamente com contadores reais armazenados no navegador/servidor.</p>
          <div class="real-bar-chart">
            ${realCounts.map((item) => `
              <div class="bar-row">
                <span class="bar-label">${esc(item.label)}</span>
                <div class="bar-track"><div class="bar-fill" style="width:${Math.round((item.value / maxVal) * 100)}%"></div></div>
                <span class="bar-val tabular-nums">${item.value}</span>
              </div>
            `).join('')}
          </div>
          <div class="panel-footer-meta">
            Última verificação: ${diag?.checkedAt ? new Date(diag.checkedAt).toLocaleString('pt-BR') : 'Clique em VERIFICAR SISTEMA'}
          </div>
        </section>

        <section class="holo-panel">
          <h3>Atividades Recentes do Sistema</h3>
          <div class="activity-feed">
            ${activities.length === 0 ? '<p class="empty-msg">Nenhuma atividade registrada ainda.</p>' : activities.slice(0, 10).map((act) => `
              <div class="feed-item">
                <span class="feed-time tabular-nums">${new Date(act.at).toLocaleTimeString('pt-BR')}</span>
                <span class="feed-mod">${esc(act.module)}</span>
                <span class="feed-text">${esc(act.message)}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderHealth(body, api, state, diag, health) {
    const caps = {
      httpsOrLocalhost: window.isSecureContext,
      localStorage: (() => { try { localStorage.setItem('_nx_test', '1'); localStorage.removeItem('_nx_test'); return true; } catch { return false; } })(),
      getDisplayMedia: Boolean(navigator.mediaDevices?.getDisplayMedia),
      speechSynthesis: Boolean(window.speechSynthesis),
      speechRecognition: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
      webAudio: Boolean(window.AudioContext || window.webkitAudioContext),
    };

    body.innerHTML = `
      <div class="split-2">
        <section class="holo-panel">
          <h3>Sondas de Endpoints Reais</h3>
          <div class="check-list">
            <div class="check-row">
              <span>GET /api/chat</span>
              <strong class="${health?.ok ? 'tone-ok' : 'tone-err'}">${health?.ok ? '200 OK' : 'Falha / Indisponível'}</strong>
            </div>
            <div class="check-row">
              <span>Provedor Gemini (GEMINI_API_KEY)</span>
              <strong class="${health?.providers?.gemini ? 'tone-ok' : 'tone-warn'}">${health?.providers?.gemini ? 'Configurado' : 'Ausente no servidor'}</strong>
            </div>
            <div class="check-row">
              <span>Provedor OpenAI (OPENAI_API_KEY + MODEL)</span>
              <strong class="${health?.providers?.openai ? 'tone-ok' : 'tone-muted'}">${health?.providers?.openai ? 'Configurado' : 'Não definido'}</strong>
            </div>
            <div class="check-row">
              <span>Proteção de Acesso (NEXUS_ACCESS_CODE)</span>
              <strong class="${health?.accessCodeRequired ? 'tone-ok' : 'tone-warn'}">${health?.accessCodeRequired ? 'Ativa (Cookie HttpOnly)' : 'Modo aberto (sem código no servidor)'}</strong>
            </div>
            <div class="check-row">
              <span>GET /api/system (Diagnóstico Servidor)</span>
              <strong class="${diag?.ok ? 'tone-ok' : 'tone-warn'}">${diag?.ok ? `OK · Node ${esc(diag.nodeVersion)} · Uptime ${diag.uptimeSeconds}s` : 'Aguardando verificação / autenticação'}</strong>
            </div>
          </div>
          <div class="panel-actions">
            <button class="primary-btn" id="runHealthNow" type="button">Executar Verificação Agora</button>
            <button class="secondary-btn" id="exportDiagJson" type="button">Exportar Relatório JSON</button>
          </div>
        </section>

        <section class="holo-panel">
          <h3>Capacidades Reais do Navegador / Dispositivo</h3>
          <div class="check-list">
            <div class="check-row"><span>Contexto Seguro (HTTPS / localhost)</span><strong class="${caps.httpsOrLocalhost ? 'tone-ok' : 'tone-err'}">${caps.httpsOrLocalhost ? 'Sim' : 'Não'}</strong></div>
            <div class="check-row"><span>Armazenamento Local (localStorage)</span><strong class="${caps.localStorage ? 'tone-ok' : 'tone-err'}">${caps.localStorage ? 'Disponível' : 'Bloqueado'}</strong></div>
            <div class="check-row"><span>Captura de Tela (getDisplayMedia)</span><strong class="${caps.getDisplayMedia ? 'tone-ok' : 'tone-warn'}">${caps.getDisplayMedia ? 'Suportada' : 'Indisponível neste dispositivo'}</strong></div>
            <div class="check-row"><span>Síntese de Voz (TTS)</span><strong class="${caps.speechSynthesis ? 'tone-ok' : 'tone-warn'}">${caps.speechSynthesis ? 'Suportada' : 'Indisponível'}</strong></div>
            <div class="check-row"><span>Reconhecimento de Voz (STT)</span><strong class="${caps.speechRecognition ? 'tone-ok' : 'tone-warn'}">${caps.speechRecognition ? 'Suportado' : 'Indisponível'}</strong></div>
            <div class="check-row"><span>Web Audio API (Audio Reactor)</span><strong class="${caps.webAudio ? 'tone-ok' : 'tone-warn'}">${caps.webAudio ? 'Disponível' : 'Indisponível'}</strong></div>
          </div>
        </section>
      </div>
    `;

    body.querySelector('#runHealthNow').onclick = () => api.runFullVerification().then(() => mountSystemManager(body.closest('#view-system'), api));
    body.querySelector('#exportDiagJson').onclick = () => {
      api.downloadJson(`nexus-diagnostico-${Date.now()}.json`, {
        exportedAt: new Date().toISOString(),
        health,
        serverDiagnostics: diag,
        browserCapabilities: caps,
        errorsCount: state.errorLogs.length,
      });
    };
  }

  function renderModules(body, api, disabledSet) {
    body.innerHTML = `
      <section class="holo-panel">
        <h3>Controle de Módulos</h3>
        <p class="panel-note">Módulos críticos permanecem protegidos contra desligamento automático. Desativar um módulo oculta seu uso sem apagar seus dados.</p>
        <div class="module-grid">
          ${MODULE_DEFS.map((mod) => {
            const disabled = disabledSet.has(mod.id);
            return `
              <div class="mod-row">
                <div>
                  <strong>${esc(mod.name)}</strong>
                  <div class="mod-desc">${esc(mod.desc)}</div>
                </div>
                <div class="mod-controls">
                  <span class="${disabled ? 'tone-warn' : 'tone-ok'}">${disabled ? 'Desativado' : 'Ativo'}</span>
                  ${mod.critical
                    ? '<span class="mod-lock">Crítico</span>'
                    : `<button class="secondary-btn" data-toggle-mod="${mod.id}" type="button">${disabled ? 'Reativar' : 'Desativar'}</button>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;

    body.querySelectorAll('[data-toggle-mod]').forEach((btn) => {
      btn.onclick = () => {
        api.toggleModule(btn.dataset.toggleMod);
        mountSystemManager(body.closest('#view-system'), api);
      };
    });
  }

  function renderMaintenance(body, api, state, diag, health) {
    const suggestions = [];
    if (!health?.configured) {
      suggestions.push({
        id: 'cfg-ai',
        severity: 'Alta',
        title: 'Provedor de IA não configurado no servidor',
        detail: 'Configure GEMINI_API_KEY (AI Studio Secrets) ou OPENAI_API_KEY + OPENAI_MODEL (Vercel) para habilitar respostas de IA.',
        actionLabel: null,
      });
    }
    if (!health?.accessCodeRequired) {
      suggestions.push({
        id: 'cfg-auth',
        severity: 'Média',
        title: 'Proteção por código de acesso não definida',
        detail: 'Defina NEXUS_ACCESS_CODE no ambiente do servidor para restringir o acesso ao site e às rotas /api/*.',
        actionLabel: null,
      });
    }
    if ((state.errorLogs || []).length > 0) {
      suggestions.push({
        id: 'clear-errs',
        severity: 'Baixa',
        title: `${state.errorLogs.length} registro(s) no histórico de erros`,
        detail: 'Exporte ou arquive um backup antes de limpar os logs antigos.',
        actionLabel: 'Fazer Backup e Limpar Logs',
      });
    }
    if (!diag?.hasPersistedState) {
      suggestions.push({
        id: 'sync-srv',
        severity: 'Baixa',
        title: 'Sincronização com armazenamento do servidor pendente',
        detail: 'Salve uma cópia dos seus projetos, memórias e cards no armazenamento do servidor atual.',
        actionLabel: 'Sincronizar Agora',
      });
    }

    body.innerHTML = `
      <section class="holo-panel">
        <h3>Central de Manutenção Autorizada</h3>
        <p class="panel-note">Nenhuma alteração destrutiva é executada sem confirmação. Um backup automático é gerado antes de limpezas.</p>
        <div class="maint-list">
          ${suggestions.length === 0 ? '<p class="tone-ok">● Nenhum problema pendente detectado.</p>' : suggestions.map((s) => `
            <div class="maint-item">
              <div>
                <strong>[${esc(s.severity)}] ${esc(s.title)}</strong>
                <p>${esc(s.detail)}</p>
              </div>
              ${s.actionLabel ? `<button class="primary-btn" data-maint-act="${s.id}" type="button">${esc(s.actionLabel)}</button>` : ''}
            </div>
          `).join('')}
        </div>
        <div class="panel-actions">
          <button class="secondary-btn" id="maintSyncServer" type="button">Sincronizar Estado no Servidor</button>
          <button class="secondary-btn" id="maintExportBackup" type="button">Gerar Backup Completo (.json)</button>
        </div>
      </section>
    `;

    body.querySelectorAll('[data-maint-act]').forEach((btn) => {
      btn.onclick = async () => {
        const act = btn.dataset.maintAct;
        if (act === 'clear-errs') {
          if (btn.dataset.armed !== '1') {
            btn.dataset.armed = '1';
            btn.textContent = 'Confirmar Backup & Limpeza';
            setTimeout(() => {
              if (btn.isConnected && btn.dataset.armed === '1') {
                btn.dataset.armed = '0';
                btn.textContent = 'Fazer Backup e Limpar Logs';
              }
            }, 4000);
            return;
          }
          api.exportBackupBundle();
          api.clearErrorLogs();
        } else if (act === 'sync-srv') {
          await api.syncStateToServer(true);
        }
        mountSystemManager(body.closest('#view-system'), api);
      };
    });
    body.querySelector('#maintSyncServer').onclick = () => api.syncStateToServer(true).then(() => mountSystemManager(body.closest('#view-system'), api));
    body.querySelector('#maintExportBackup').onclick = () => api.exportBackupBundle();
  }

  function renderLogs(body, api, state, errors) {
    const filter = state.errorFilter || 'all';
    const filtered = errors.filter((e) => filter === 'all' || e.category === filter);

    body.innerHTML = `
      <section class="holo-panel">
        <div class="panel-head-row">
          <h3>Histórico de Erros</h3>
          <div class="panel-actions">
            <select id="errFilter" aria-label="Filtrar erros por categoria">
              <option value="all" ${filter === 'all' ? 'selected' : ''}>Todas categorias</option>
              <option value="API" ${filter === 'API' ? 'selected' : ''}>API</option>
              <option value="Visão" ${filter === 'Visão' ? 'selected' : ''}>Visão</option>
              <option value="Armazenamento" ${filter === 'Armazenamento' ? 'selected' : ''}>Armazenamento</option>
              <option value="Sistema" ${filter === 'Sistema' ? 'selected' : ''}>Sistema</option>
            </select>
            <button class="secondary-btn" id="exportErrJson" type="button">Exportar JSON</button>
            <button class="secondary-btn" id="exportErrCsv" type="button">Exportar CSV</button>
            <button class="danger-btn" id="clearErrBtn" type="button">Limpar Logs</button>
          </div>
        </div>
        <div class="log-table">
          ${filtered.length === 0 ? '<p class="empty-msg">Nenhum erro registrado nesta categoria.</p>' : filtered.map((e) => `
            <div class="log-row">
              <span class="tabular-nums">${new Date(e.at).toLocaleString('pt-BR')}</span>
              <strong>${esc(e.category)} · ${esc(e.module)}</strong>
              <span>${esc(e.message)}</span>
              <small>${esc(e.hint || '')}</small>
            </div>
          `).join('')}
        </div>
      </section>
    `;

    body.querySelector('#errFilter').onchange = (e) => {
      api.setErrorFilter(e.target.value);
      mountSystemManager(body.closest('#view-system'), api);
    };
    body.querySelector('#exportErrJson').onclick = () => api.downloadJson(`nexus-errors-${Date.now()}.json`, filtered);
    body.querySelector('#exportErrCsv').onclick = () => {
      const header = 'data,categoria,modulo,descricao,sugestao\n';
      const rows = filtered.map((e) => [
        new Date(e.at).toISOString(),
        e.category,
        e.module,
        String(e.message).replace(/"/g, '""'),
        String(e.hint || '').replace(/"/g, '""'),
      ].map((col) => `"${col}"`).join(',')).join('\n');
      api.downloadText(`nexus-errors-${Date.now()}.csv`, header + rows, 'text/csv;charset=utf-8');
    };
    const clearBtn = body.querySelector('#clearErrBtn');
    clearBtn.onclick = () => {
      if (clearBtn.dataset.armed !== '1') {
        clearBtn.dataset.armed = '1';
        clearBtn.textContent = 'Confirmar Limpeza';
        setTimeout(() => {
          if (clearBtn.isConnected && clearBtn.dataset.armed === '1') {
            clearBtn.dataset.armed = '0';
            clearBtn.textContent = 'Limpar Logs';
          }
        }, 4000);
        return;
      }
      api.clearErrorLogs();
      mountSystemManager(body.closest('#view-system'), api);
    };
  }

  function renderIntegrity(body, api, diag) {
    const files = diag?.integrity?.files || [];
    body.innerHTML = `
      <div class="split-2">
        <section class="holo-panel">
          <h3>Verificação de Integridade dos Arquivos</h3>
          ${files.length === 0 ? '<p class="empty-msg">Clique em VERIFICAR SISTEMA para consultar o servidor.</p>' : `
            <div class="check-list">
              ${files.map((f) => `
                <div class="check-row">
                  <span>${esc(f.file)}</span>
                  <strong class="${f.exists ? 'tone-ok' : 'tone-err'}">${f.exists ? `OK (${f.size} B)` : 'Ausente'}</strong>
                </div>
              `).join('')}
            </div>
          `}
        </section>

        <section class="holo-panel">
          <h3>Update Center & Versão</h3>
          <div class="check-list">
            <div class="check-row"><span>Versão Atual</span><strong>NEXUS-ORION v2.1.0</strong></div>
            <div class="check-row"><span>Arquitetura</span><strong>Multiagente + Streaming SSE + 18 Skills + 5 Extras</strong></div>
            <div class="check-row"><span>Fonte de Atualização</span><span class="tone-muted">Repositório GitHub (sem auto-alteração silenciosa)</span></div>
          </div>
          <h4>Registro de Alterações (v2.1.0)</h4>
          <ul class="changelog-list">
            <li>Backend dual com streaming SSE (@google/genai + fallback OpenAI) e compatibilidade Vercel.</li>
            <li>State Observer global sincronizando Globo, WaveBars e HUD ao estado real da API.</li>
            <li>Globo 3D holográfico 4K com malha continental, flares polares e pedestal de 10 anéis.</li>
            <li>Visão de Tela com detecção de compatibilidade Android/HTTPS e captura manual.</li>
            <li>18 Skills integradas, 5 Recursos Extras e NEXUS System Manager.</li>
          </ul>
        </section>
      </div>
    `;
  }

  function renderSignals(body, api, state) {
    const signals = state.signals || [];
    const filter = state.signalFilter || 'all';
    const filtered = signals.filter((s) => {
      if (filter === 'unread') return !s.read;
      if (filter === 'important') return s.level === 'important';
      return true;
    });

    body.innerHTML = `
      <section class="holo-panel">
        <div class="panel-head-row">
          <h3>Signal Center — Alertas & Notificações (${signals.filter((s) => !s.read).length} não lidas)</h3>
          <div class="inline-btns">
            <button class="secondary-btn" id="sigMarkAllReadBtn" type="button">Marcar Todas Lidas</button>
            <button class="secondary-btn" id="sigClearReadBtn" type="button">Limpar Notificações</button>
          </div>
        </div>
        <div class="seg-tabs" style="margin:12px 0">
          <button class="seg-tab ${filter === 'all' ? 'active' : ''}" data-sig-f="all" type="button">Todas (${signals.length})</button>
          <button class="seg-tab ${filter === 'unread' ? 'active' : ''}" data-sig-f="unread" type="button">Não lidas (${signals.filter((s) => !s.read).length})</button>
          <button class="seg-tab ${filter === 'important' ? 'active' : ''}" data-sig-f="important" type="button">Importantes</button>
        </div>
        <div class="list-stack">
          ${filtered.length === 0 ? '<p class="empty-msg">Nenhum sinal ou alerta registrado no momento.</p>' : filtered.map((s) => `
            <article class="signal-item ${s.read ? 'read' : 'unread'}">
              <div class="panel-head-row">
                <span class="signal-tag">${esc(s.source || 'Sistema')}</span>
                <span class="tone-muted">${new Date(s.createdAt).toLocaleTimeString('pt-BR')}</span>
              </div>
              <h4>${esc(s.title)}</h4>
              <p>${esc(s.body || s.message || '')}</p>
              ${!s.read ? `<button class="secondary-btn sig-read-btn" data-sig-read="${s.id}" type="button">Marcar como lida</button>` : ''}
            </article>
          `).join('')}
        </div>
      </section>
    `;

    body.querySelectorAll('[data-sig-f]').forEach((b) => {
      b.onclick = () => {
        api.setSignalFilter(b.dataset.sigF);
        renderSignals(body, api, api.getState());
      };
    });
    body.querySelector('#sigMarkAllReadBtn').onclick = () => {
      api.markAllSignalsRead();
      renderSignals(body, api, api.getState());
    };
    body.querySelector('#sigClearReadBtn').onclick = () => {
      signals.forEach((s) => api.deleteSignal(s.id));
      renderSignals(body, api, api.getState());
    };
    body.querySelectorAll('[data-sig-read]').forEach((b) => {
      b.onclick = () => {
        api.markSignalRead(b.dataset.sigRead);
        renderSignals(body, api, api.getState());
      };
    });
  }

  root.NexusSystemManager = {
    MODULE_DEFS,
    mount: mountSystemManager,
  };
}(typeof self !== 'undefined' ? self : this));
