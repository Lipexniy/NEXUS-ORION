/**
 * NEXUS ENGINE — motor de IA local do NEXUS-ORION.
 *
 * Objetivo: o NEXUS deixa de depender exclusivamente de provedores externos
 * (Gemini/OpenAI/OpenRouter/Groq). Quando a cota acaba, a chave não existe ou o
 * provedor falha, este motor responde com conhecimento real do próprio app,
 * engenharia Luau/Roblox e JavaScript/Node, além de continuidade de conversa.
 *
 * É um motor determinístico (não é um LLM remoto): não inventa que consultou a
 * internet e declara o modo local quando responde fora de um provedor externo.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NexusEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const ENGINE_ID = 'nexus-core';
  const ENGINE_VERSION = '1.1.0';
  const ENGINE_MODEL = 'nexus-core-1.1';

  const INTENTS = {
    APP_HELP: 'app_help',
    PROFILE: 'profile',
    FLOCK: 'flock',
    LUAU: 'luau',
    JS: 'javascript',
    DATABASE: 'database',
    MUSIC: 'music',
    ECONOMY: 'economy',
    MATH: 'math',
    GREETING: 'greeting',
    GENERAL: 'general',
  };

  const KEYWORDS = {
    [INTENTS.GREETING]: ['oi', 'ola', 'olá', 'eai', 'e ai', 'bom dia', 'boa tarde', 'boa noite', 'hey', 'hello', 'tudo bem'],
    [INTENTS.PROFILE]: ['perfil', 'avatar', 'foto de perfil', 'banner', 'displayname', 'nome de exibicao', 'nome de exibição', 'emblema', 'bio', 'configuracao da conta', 'configuração da conta'],
    [INTENTS.FLOCK]: ['flock', 'servidor', 'servidores', 'canal', 'canais', 'discord', 'loja', 'decoracao', 'decoração', 'decoracoes', 'decorações', 'nitro', 'comunidade'],
    [INTENTS.LUAU]: ['luau', 'roblox', 'studio', 'remoteevent', 'remotefunction', 'datastore', 'cframe', 'tween', 'module script', 'server script', 'playeradded', 'humanoid'],
    [INTENTS.JS]: ['javascript', 'node', 'nodejs', 'express', 'typescript', 'async', 'await', 'promise', 'fetch', 'react', 'css', 'html', 'api rest', 'backend', 'frontend'],
    [INTENTS.DATABASE]: ['banco de dados', 'database', 'sql', 'postgres', 'supabase', 'sqlite', 'tabela', 'schema', 'migracao', 'migração', 'persistencia', 'persistência'],
    [INTENTS.MUSIC]: ['musica', 'música', 'playlist', 'soundcloud', 'track', 'faixa', 'audio', 'áudio', 'som'],
    [INTENTS.ECONOMY]: ['veyra', 'moeda', 'saldo', 'economia', 'recompensa', 'rank', 'leaderboard', 'transferir'],
    [INTENTS.MATH]: ['calcule', 'calcula', 'quanto e', 'quanto é', 'soma', 'multiplica', 'divide', 'porcentagem', 'raiz'],
  };

  const AGENT_STYLES = {
    'nexus-prime': { tone: 'direto e estratégico', prefix: 'NEXUS PRIME' },
    coder: { tone: 'técnico e prático', prefix: 'NEXUS CODER' },
    arvion: { tone: 'engenheiro de software', prefix: 'ARVION DEV' },
    veyra: { tone: 'acolhedor e organizado', prefix: 'VEYRA' },
    default: { tone: 'claro e objetivo', prefix: 'NEXUS' },
  };

  const APP_KNOWLEDGE = [
    {
      id: 'save-profile',
      when: ['salvar', 'perfil', 'foto', 'avatar', 'configuracoes', 'configurações', 'perder', 'sair da conta'],
      title: 'Salvar perfil e configurações da conta',
      body: [
        'Agora o NEXUS salva o perfil no servidor **e** mantém um espelho no seu dispositivo:',
        '',
        '1. Abra **Perfil → Editar Perfil**.',
        '2. Ajuste nome, bio, avatar, banner e privacidade.',
        '3. Clique em **Salvar Alterações**. O app grava em `/api/accounts?action=update_profile` e sincroniza com `/api/accounts?action=update_settings`.',
        '4. Ao entrar de novo (ou depois de uma atualização do app), o NEXUS restaura automaticamente o último estado salvo no dispositivo.',
        '',
        'Se o servidor tiver sido recriado sem os dados, o espelho local reenvia o seu perfil na primeira vez que você entrar.',
      ].join('\n'),
    },
    {
      id: 'creator-lock',
      when: ['criador', 'creator', 'proteger', 'protecao', 'proteção', 'quem pode alterar', 'seguranca', 'segurança'],
      title: 'Proteção de Criador',
      body: [
        'O NEXUS usa três camadas de proteção:',
        '',
        '- **Conta exclusiva:** só o e-mail do Criador verificado recebe `role: creator`.',
        '- **Trava global:** configurações do app, loja da FLOCK, decorações e economia global aceitam escrita apenas do Criador (`403` para qualquer outra conta).',
        '- **Auditoria:** toda tentativa de alteração administrativa é registrada com data, conta e resultado.',
        '',
        'Nenhuma conta comum consegue mudar o app, mesmo chamando a API diretamente.',
      ].join('\n'),
    },
    {
      id: 'voices',
      when: ['voz', 'vozes', 'falar', 'audio', 'áudio', 'tts', 'feminina', 'masculina'],
      title: 'Vozes por agente',
      body: [
        'As vozes agora são separadas por agente:',
        '',
        '- **NEXUS / NEXUS PRIME / ARVION:** voz masculina (grave, firme, pt-BR).',
        '- **VEYRA:** voz feminina suave e expressiva (a mesma referência que você aprovou).',
        '',
        'Ajuste em **Configurações → Voz**: cada agente guarda a própria voz e a escolha é salva na sua conta.',
      ].join('\n'),
    },
    {
      id: 'flock',
      when: ['flock', 'servidor', 'canal', 'discord', 'loja'],
      title: 'FLOCK (nova)',
      body: [
        'A FLOCK foi reconstruída no modelo de comunidades:',
        '',
        '- **Servidores** com ícone, nome e lista de membros.',
        '- **Canais de texto** por servidor, com histórico e envio em tempo real.',
        '- **Loja e decorações** para personalizar o seu espaço.',
        '- **Permissões:** criar/editar servidor, canais e itens de loja é livre para o seu próprio espaço; itens globais são exclusivos do Criador.',
      ].join('\n'),
    },
    {
      id: 'engine',
      when: ['cota', 'quota', 'gemini', 'api', 'chave', 'limite', 'offline', 'ia propria', 'ia própria'],
      title: 'Motor de IA próprio',
      body: [
        'O NEXUS agora tem um motor local (`nexus-core`) que responde quando a cota externa acaba:',
        '',
        '- Provedor externo disponível → resposta completa em streaming.',
        '- Cota esgotada / chave ausente / falha do provedor → o `nexus-core` assume automaticamente.',
        '- O cartão de resposta mostra o provedor real usado, sem esconder quando a resposta é local.',
      ].join('\n'),
    },
  ];

  const LUAU_RECIPES = [
    {
      when: ['remoteevent', 'remote event', 'remote'],
      title: 'RemoteEvent server-authoritative',
      code: [
        '```lua',
        '-- ServerScriptService/CombatService.server.lua',
        'local ReplicatedStorage = game:GetService("ReplicatedStorage")',
        'local Remotes = ReplicatedStorage:WaitForChild("Remotes")',
        'local Attack = Remotes:WaitForChild("Attack")',
        '',
        'local COOLDOWN = 0.45',
        'local lastAttack = {}',
        '',
        'Attack.OnServerEvent:Connect(function(player, targetName)',
        '    local now = os.clock()',
        '    if lastAttack[player] and now - lastAttack[player] < COOLDOWN then',
        '        return -- ignora spam; validação sempre no servidor',
        '    end',
        '    lastAttack[player] = now',
        '',
        '    if type(targetName) ~= "string" then return end',
        '    local target = game.Players:FindFirstChild(targetName)',
        '    if not target or not target.Character then return end',
        '',
        '    local humanoid = target.Character:FindFirstChildOfClass("Humanoid")',
        '    if humanoid and humanoid.Health > 0 then',
        '        humanoid:TakeDamage(12)',
        '    end',
        'end)',
        '```',
        '',
        '**Por que assim:** o cliente só envia intenção; dano, alcance e cooldown são decididos no servidor. Sem isso, qualquer exploit altera a vida dos outros.',
      ].join('\n'),
    },
    {
      when: ['datastore', 'data store', 'salvar dados', 'progresso'],
      title: 'DataStore com retry e sessão segura',
      code: [
        '```lua',
        'local DataStoreService = game:GetService("DataStoreService")',
        'local Players = game:GetService("Players")',
        'local Store = DataStoreService:GetDataStore("PlayerData_v1")',
        '',
        'local cache = {}',
        '',
        'local function load(player)',
        '    local ok, data = pcall(function()',
        '        return Store:GetAsync("player_" .. player.UserId)',
        '    end)',
        '    if not ok then',
        '        warn("Falha ao carregar dados de", player.Name, data)',
        '        return nil',
        '    end',
        '    cache[player.UserId] = data or { coins = 0, level = 1 }',
        '    return cache[player.UserId]',
        'end',
        '',
        'Players.PlayerAdded:Connect(load)',
        '',
        'Players.PlayerRemoving:Connect(function(player)',
        '    local data = cache[player.UserId]',
        '    if not data then return end',
        '    pcall(function()',
        '        Store:UpdateAsync("player_" .. player.UserId, function()',
        '            return data',
        '        end)',
        '    end)',
        '    cache[player.UserId] = nil',
        'end)',
        '```',
        '',
        'Sempre use `pcall`/`UpdateAsync`: DataStore falha por throttling e a sessão não pode travar.',
      ].join('\n'),
    },
    {
      when: ['orientacao', 'orientação a objetos', 'classe', 'oop', 'metatable'],
      title: 'Classes com metatables em Luau',
      code: [
        '```lua',
        '-- ReplicatedStorage/Classes/Enemy.lua (ModuleScript)',
        'local Enemy = {}',
        'Enemy.__index = Enemy',
        '',
        'function Enemy.new(name, health)',
        '    local self = setmetatable({}, Enemy)',
        '    self.name = name',
        '    self.health = health or 100',
        '    return self',
        'end',
        '',
        'function Enemy:takeDamage(amount)',
        '    assert(type(amount) == "number" and amount >= 0, "dano inválido")',
        '    self.health = math.max(0, self.health - amount)',
        '    return self.health',
        'end',
        '',
        'return Enemy',
        '```',
        '',
        'Com `--!strict` no topo, o Luau valida os tipos e pega erro de contrato antes de rodar.',
      ].join('\n'),
    },
  ];

  const JS_RECIPES = [
    {
      when: ['express', 'rota', 'endpoint', 'api rest', 'server'],
      title: 'Rota Express com validação e erro tratado',
      code: [
        '```js',
        "const express = require('express');",
        'const router = express.Router();',
        '',
        "router.post('/items', async (req, res) => {",
        '  const title = String(req.body?.title ?? "").trim();',
        '  if (title.length < 2 || title.length > 120) {',
        "    return res.status(400).json({ error: 'Título inválido.' });",
        '  }',
        '',
        '  try {',
        '    const item = await items.create({ title });',
        '    return res.status(201).json({ ok: true, item });',
        '  } catch (err) {',
        "    console.error('create item failed', err);",
        "    return res.status(500).json({ error: 'Falha ao salvar.' });",
        '  }',
        '});',
        '',
        'module.exports = router;',
        '```',
        '',
        'Valide entrada, responda com status correto e nunca devolva o stack trace ao cliente.',
      ].join('\n'),
    },
    {
      when: ['fetch', 'async', 'await', 'promise', 'timeout'],
      title: 'Fetch com timeout e retry',
      code: [
        '```js',
        'async function fetchJson(url, { retries = 2, timeoutMs = 15000 } = {}) {',
        '  let lastError;',
        '  for (let attempt = 0; attempt <= retries; attempt += 1) {',
        '    try {',
        '      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });',
        '      if (!res.ok) throw new Error(`HTTP ${res.status}`);',
        '      return await res.json();',
        '    } catch (err) {',
        '      lastError = err;',
        '      if (attempt < retries) await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));',
        '    }',
        '  }',
        '  throw lastError;',
        '}',
        '```',
        '',
        '`AbortSignal.timeout` evita requisição pendurada e o backoff linear reduz carga em falha transitória.',
      ].join('\n'),
    },
  ];

  const DATABASE_RECIPES = [
    {
      when: ['postgres', 'sql', 'tabela', 'schema', 'supabase', 'banco'],
      title: 'Persistência confiável de perfil por conta',
      code: [
        '```sql',
        'CREATE TABLE IF NOT EXISTS account_settings (',
        '  user_id      TEXT PRIMARY KEY,',
        '  payload      JSONB NOT NULL,',
        '  revision     INTEGER NOT NULL DEFAULT 1,',
        '  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()',
        ');',
        '',
        '-- upsert com controle de revisão (evita sobrescrever dado mais novo)',
        'INSERT INTO account_settings (user_id, payload, revision)',
        'VALUES ($1, $2, 1)',
        'ON CONFLICT (user_id) DO UPDATE',
        '  SET payload = EXCLUDED.payload,',
        '      revision = account_settings.revision + 1,',
        '      updated_at = now()',
        '  WHERE account_settings.revision < $3;',
        '```',
        '',
        'Guarde um `revision` e só sobrescreva quando a escrita recebida for mais nova — evita perder perfil em corrida entre abas.',
      ].join('\n'),
    },
  ];

  function normalizeText(value) {
    return String(value ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function detectIntent(rawText) {
    const text = normalizeText(rawText);
    if (!text) return { id: INTENTS.GENERAL, score: 0 };

    const scores = [];
    for (const [intent, words] of Object.entries(KEYWORDS)) {
      let score = 0;
      for (const word of words) {
        const needle = normalizeText(word);
        if (!needle) continue;
        if (text === needle) score += 4;
        else if (text.includes(needle)) score += needle.includes(' ') ? 3 : 2;
      }
      if (score > 0) scores.push({ id: intent, score });
    }

    if (/(\d+\s*[+\-*/^%]\s*\d+)|(\d+%)/.test(text)) {
      scores.push({ id: INTENTS.MATH, score: 5 });
    }

    scores.sort((a, b) => b.score - a.score);
    return scores[0] || { id: INTENTS.GENERAL, score: 0 };
  }

  function pickRecipe(recipes, text) {
    const norm = normalizeText(text);
    let best = null;
    let bestScore = 0;
    for (const recipe of recipes) {
      let score = 0;
      for (const word of recipe.when) {
        if (norm.includes(normalizeText(word))) score += 2;
      }
      if (score > bestScore) {
        best = recipe;
        bestScore = score;
      }
    }
    return bestScore > 0 ? best : null;
  }

  function pickKnowledge(text) {
    const norm = normalizeText(text);
    let best = null;
    let bestScore = 0;
    for (const entry of APP_KNOWLEDGE) {
      let score = 0;
      for (const word of entry.when) {
        if (norm.includes(normalizeText(word))) score += 2;
      }
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    }
    return bestScore > 0 ? best : null;
  }

  function safeEvaluateMath(rawText) {
    const expr = String(rawText).replace(/[^0-9+\-*/^%().,\s]/g, ' ');
    const candidates = expr.match(/[0-9().,\s+\-*/^%]{3,}/g) || [];
    for (const candidate of candidates) {
      const clean = candidate
        .replace(/,/g, '.')
        .replace(/\^/g, '**')
        .trim();
      if (!/[0-9]/.test(clean) || !/[+\-*/%]/.test(clean)) continue;
      if (!/^[0-9.()\s+\-*/%*]+$/.test(clean)) continue;
      try {
        // Apenas dígitos e operadores passaram no filtro acima: sem acesso a escopo.
        const value = Function(`"use strict"; return (${clean});`)();
        if (typeof value === 'number' && Number.isFinite(value)) {
          return { expression: clean.replace(/\*\*/g, '^'), value };
        }
      } catch {
        /* tenta o próximo candidato */
      }
    }
    return null;
  }

  function getStyle(agent) {
    const id = String(agent?.id || '').toLowerCase();
    if (AGENT_STYLES[id]) return AGENT_STYLES[id];
    if (/prime/i.test(id)) return AGENT_STYLES['nexus-prime'];
    if (/cod/i.test(id)) return AGENT_STYLES.coder;
    if (/veyra/i.test(id)) return AGENT_STYLES.veyra;
    return AGENT_STYLES.default;
  }

  function buildMemoryNote(memories) {
    if (!Array.isArray(memories) || memories.length === 0) return '';
    const items = memories
      .map((m) => (typeof m === 'string' ? m : m?.text || m?.content || ''))
      .map((m) => String(m).trim())
      .filter(Boolean)
      .slice(-6);
    if (items.length === 0) return '';
    return items.map((m) => `- ${m.slice(0, 160)}`).join('\n');
  }

  function buildGeneralReply(text, style, memoryNote) {
    const lines = [
      `**${style.prefix} · motor local**`,
      '',
      'Estou respondendo pelo meu motor próprio (`nexus-core`) porque nenhum provedor externo está disponível agora — sua cota não bloqueia mais o NEXUS.',
      '',
      'Para eu ser cirúrgico, o que ajuda:',
      '',
      '1. **Objetivo** — o que precisa funcionar no fim.',
      '2. **Contexto** — arquivo, módulo ou trecho envolvido.',
      '3. **Restrição** — prazo, versão, stack ou algo que não pode mudar.',
    ];

    if (memoryNote) {
      lines.push('', '**O que eu já sei sobre o seu projeto:**', memoryNote);
    }

    const snippet = pickRecipe(LUAU_RECIPES, text) || pickRecipe(JS_RECIPES, text);
    if (snippet) {
      lines.push('', `## ${snippet.title}`, '', snippet.code);
    } else {
      lines.push(
        '',
        'Enquanto isso, posso resolver direto aqui:',
        '- código Luau/Roblox (RemoteEvents, DataStore, classes, TweenService);',
        '- JavaScript/Node/Express (rotas, validação, fetch, testes);',
        '- banco de dados e persistência (schema, migração, upsert com revisão);',
        '- configuração do próprio NEXUS (perfil, vozes, FLOCK, VEYRA).'
      );
    }

    return lines.join('\n');
  }

  function generateReply(rawText, options = {}) {
    const text = String(rawText || '').trim();
    const agent = options.agent || {};
    const style = getStyle(agent);
    const memoryNote = buildMemoryNote(options.memories);
    const intent = detectIntent(text);

    let reply = '';

    if (intent.id === INTENTS.GREETING && text.length <= 40) {
      reply = [
        `**${style.prefix}** online.`,
        '',
        'Motor local ativo, então continuo respondendo mesmo sem cota de provedor externo.',
        'Manda o que você quer construir ou ajustar — código, perfil, FLOCK ou economia VEYRA.',
      ].join('\n');
    } else if (intent.id === INTENTS.MATH) {
      const result = safeEvaluateMath(text);
      reply = result
        ? `**Cálculo**\n\n\`${result.expression} = ${result.value}\``
        : buildGeneralReply(text, style, memoryNote);
    } else if (intent.id === INTENTS.PROFILE || intent.id === INTENTS.FLOCK || intent.id === INTENTS.ECONOMY) {
      const entry = pickKnowledge(text);
      reply = entry
        ? `## ${entry.title}\n\n${entry.body}`
        : buildGeneralReply(text, style, memoryNote);
    } else if (intent.id === INTENTS.LUAU) {
      const recipe = pickRecipe(LUAU_RECIPES, text);
      reply = recipe
        ? `## ${recipe.title}\n\n${recipe.code}`
        : `## Luau / Roblox Studio\n\n${buildGeneralReply(text, style, memoryNote)}`;
    } else if (intent.id === INTENTS.JS) {
      const recipe = pickRecipe(JS_RECIPES, text);
      reply = recipe
        ? `## ${recipe.title}\n\n${recipe.code}`
        : buildGeneralReply(text, style, memoryNote);
    } else if (intent.id === INTENTS.DATABASE) {
      const recipe = pickRecipe(DATABASE_RECIPES, text);
      reply = recipe
        ? `## ${recipe.title}\n\n${recipe.code}`
        : buildGeneralReply(text, style, memoryNote);
    } else if (intent.id === INTENTS.APP_HELP) {
      const entry = pickKnowledge(text);
      reply = entry
        ? `## ${entry.title}\n\n${entry.body}`
        : buildGeneralReply(text, style, memoryNote);
    } else {
      const knowledge = pickKnowledge(text);
      if (knowledge) {
        reply = `## ${knowledge.title}\n\n${knowledge.body}`;
      } else {
        reply = buildGeneralReply(text, style, memoryNote);
      }
    }

    if (options.projectContext && typeof options.projectContext === 'object') {
      const note = String(options.projectContext.summary || options.projectContext.note || '').trim();
      if (note) {
        reply += `\n\n> Contexto do projeto considerado: ${note.slice(0, 240)}`;
      }
    }

    return {
      reply,
      provider: ENGINE_ID,
      model: ENGINE_MODEL,
      intent: intent.id,
      engineVersion: ENGINE_VERSION,
    };
  }

  /**
   * Emite a resposta em blocos para reaproveitar o mesmo SSE do streaming real.
   */
  function* streamReply(rawText, options = {}, chunkSize = 48) {
    const { reply } = generateReply(rawText, options);
    const size = Math.max(12, Number(chunkSize) || 48);
    for (let i = 0; i < reply.length; i += size) {
      yield reply.slice(i, i + size);
    }
  }

  function getEngineStatus() {
    return {
      id: ENGINE_ID,
      version: ENGINE_VERSION,
      model: ENGINE_MODEL,
      alwaysAvailable: true,
      intents: Object.values(INTENTS),
      knowledgeEntries: APP_KNOWLEDGE.length,
      recipes: LUAU_RECIPES.length + JS_RECIPES.length + DATABASE_RECIPES.length,
    };
  }

  return {
    ENGINE_ID,
    ENGINE_VERSION,
    ENGINE_MODEL,
    INTENTS,
    detectIntent,
    generateReply,
    streamReply,
    getEngineStatus,
    safeEvaluateMath,
  };
}));
