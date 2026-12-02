(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NexusVoiceCore = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const DEFAULT_VOICE_CONFIG = {
    preset: 'reze_suave',
    voiceURI: '',
    rate: 0.92,
    pitch: 1.06,
    volume: 0.96,
  };

  // Perfis vocais calibrados para pt-BR feminino natural, inspirados na referência Reze (suave, acolhedor, expressivo e cativante)
  const VOICE_PRESETS = {
    reze_suave: {
      id: 'reze_suave',
      label: 'Reze · Suave & Cativante (pt-BR)',
      desc: 'Tom feminino leve, caloroso, expressivo e acolhedor com cadência natural (Referência de voz).',
      rate: 0.92,
      pitch: 1.06,
      volume: 0.96,
    },
    clara_conversa: {
      id: 'clara_conversa',
      label: 'Conversacional Clara (pt-BR)',
      desc: 'Ritmo levemente mais ágil mantendo suavidade e dicção nítida.',
      rate: 0.96,
      pitch: 1.04,
      volume: 0.95,
    },
    narracao_calma: {
      id: 'narracao_calma',
      label: 'Leitura Pausada (pt-BR)',
      desc: 'Cadência pausada e relaxante para respostas longas e estudos.',
      rate: 0.88,
      pitch: 1.02,
      volume: 0.92,
    },
  };

  // Perfis vocais masculinos — usados pelo NEXUS e pelos agentes técnicos.
  const MALE_VOICE_PRESETS = {
    orion_grave: {
      id: 'orion_grave',
      label: 'Orion · Grave & Firme (pt-BR)',
      desc: 'Voz masculina grave, estável e direta — voz oficial do NEXUS.',
      rate: 0.94,
      pitch: 0.84,
      volume: 0.98,
    },
    comando_firme: {
      id: 'comando_firme',
      label: 'Comando Firme (pt-BR)',
      desc: 'Masculina com dicção seca e ritmo levemente acelerado para instruções técnicas.',
      rate: 1.0,
      pitch: 0.88,
      volume: 0.97,
    },
    narrador_profundo: {
      id: 'narrador_profundo',
      label: 'Narrador Profundo (pt-BR)',
      desc: 'Masculina profunda e pausada, boa para leituras longas de código e relatórios.',
      rate: 0.9,
      pitch: 0.8,
      volume: 0.95,
    },
  };

  // Cada agente tem identidade vocal própria: o NEXUS nunca usa voz feminina.
  const AGENT_VOICE_PROFILES = {
    'nexus-prime': { agentId: 'nexus-prime', gender: 'male', preset: 'orion_grave' },
    nexus: { agentId: 'nexus', gender: 'male', preset: 'orion_grave' },
    coder: { agentId: 'coder', gender: 'male', preset: 'comando_firme' },
    arvion: { agentId: 'arvion', gender: 'male', preset: 'narrador_profundo' },
    veyra: { agentId: 'veyra', gender: 'female', preset: 'reze_suave' },
    default: { agentId: 'default', gender: 'female', preset: 'reze_suave' },
  };

  const ALL_PRESETS = Object.assign({}, VOICE_PRESETS, MALE_VOICE_PRESETS);

  const FEMALE_VOICE_HINTS = [
    'francisca',
    'thalita',
    'maria',
    'luciana',
    'fernanda',
    'camila',
    'vitoria',
    'vitória',
    'leticia',
    'letícia',
    'raquel',
    'heloisa',
    'heloísa',
    'elza',
    'giovanna',
    'leila',
    'manuela',
    'yara',
    'brenda',
    'ana',
    'juliana',
    'mariana',
    'beatriz',
    'sofia',
    'female',
    'feminina',
    'mulher',
    'woman',
    'google português do brasil',
    'google portugues do brasil',
  ];

  const MALE_VOICE_HINTS = [
    'daniel',
    'antonio',
    'antônio',
    'felipe',
    'ricardo',
    'thiago',
    'tiago',
    'fabio',
    'fábio',
    'humberto',
    'nicolau',
    'paulo',
    'jorge',
    'cristiano',
    'donato',
    'duarte',
    'valerio',
    'valério',
    'julio',
    'júlio',
    'male',
    'masculin',
    'homem',
  ];

  function normalizeVoiceConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const presetKey = VOICE_PRESETS[src.preset] ? src.preset : DEFAULT_VOICE_CONFIG.preset;
    const presetDefaults = VOICE_PRESETS[presetKey];
    const clamp = (v, min, max, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n * 100) / 100)) : fallback;
    };
    return {
      preset: presetKey,
      voiceURI: typeof src.voiceURI === 'string' ? src.voiceURI.slice(0, 220) : '',
      rate: clamp(src.rate, 0.72, 1.25, presetDefaults.rate),
      pitch: clamp(src.pitch, 0.82, 1.25, presetDefaults.pitch),
      volume: clamp(src.volume, 0.1, 1.0, presetDefaults.volume),
    };
  }

  function scoreVoiceCandidate(voice, preferredVoiceURI = '') {
    if (!voice || typeof voice !== 'object') return -999;
    const name = String(voice.name || '');
    const uri = String(voice.voiceURI || voice.name || '');
    const lang = String(voice.lang || '').toLowerCase().replace('_', '-');
    const lower = name.toLowerCase();

    let score = 0;

    if (preferredVoiceURI && (uri === preferredVoiceURI || name === preferredVoiceURI)) {
      score += 500;
    }

    if (lang === 'pt-br' || lang.startsWith('pt-br')) {
      score += 140;
    } else if (lang.startsWith('pt')) {
      score += 55;
    } else {
      score -= 220;
    }

    const isFemaleHint = FEMALE_VOICE_HINTS.some((h) => lower.includes(h));
    const isMaleHint = MALE_VOICE_HINTS.some((h) => new RegExp(`\\b${h}\\b`, 'i').test(lower) || lower.includes(h));

    if (isFemaleHint) score += 110;
    if (isMaleHint && !isFemaleHint) score -= 180;

    if (/(natural|neural|online|google|wavenet|studio)/i.test(lower)) {
      score += 35;
    }
    if (/espeak|mbrola/i.test(lower)) {
      score -= 85;
    }
    if (voice.localService === false && lang.startsWith('pt-br')) {
      score += 15;
    }

    return score;
  }

  function scoreVoiceForGender(voice, gender = 'female', preferredVoiceURI = '') {
    const base = scoreVoiceCandidate(voice, preferredVoiceURI);
    if (!voice || typeof voice !== 'object') return base;
    const lower = String(voice.name || '').toLowerCase();
    const isFemaleHint = FEMALE_VOICE_HINTS.some((h) => lower.includes(h));
    const isMaleHint = MALE_VOICE_HINTS.some((h) => lower.includes(h));
    if (gender === 'male') {
      if (isMaleHint) return base + 320;
      if (isFemaleHint) return base - 320;
      return base;
    }
    return base;
  }

  function resolveAgentVoiceProfile(agentId) {
    const key = String(agentId || '').toLowerCase();
    if (AGENT_VOICE_PROFILES[key]) return AGENT_VOICE_PROFILES[key];
    if (/prime|nexus/.test(key)) return AGENT_VOICE_PROFILES['nexus-prime'];
    if (/veyra/.test(key)) return AGENT_VOICE_PROFILES.veyra;
    if (/cod|arvion/.test(key)) return AGENT_VOICE_PROFILES.coder;
    return AGENT_VOICE_PROFILES.default;
  }

  /**
   * Config vocal efetiva de um agente: preset/pitch coerentes com o gênero do
   * agente, sem depender do que estiver salvo para outro agente.
   */
  function resolveAgentVoiceConfig(agentId, rawConfig) {
    const profile = resolveAgentVoiceProfile(agentId);
    const src = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
    const presetId = ALL_PRESETS[src.preset] && ALL_PRESETS[src.preset].gender !== undefined
      ? src.preset
      : (Object.prototype.hasOwnProperty.call(VOICE_PRESETS, src.preset) || Object.prototype.hasOwnProperty.call(MALE_VOICE_PRESETS, src.preset)
        ? src.preset
        : profile.preset);
    const cfg = normalizeVoiceConfig({ ...src, preset: presetId });
    const presetGender = Object.prototype.hasOwnProperty.call(MALE_VOICE_PRESETS, cfg.preset) ? 'male' : 'female';
    const gender = presetGender;
    const base = ALL_PRESETS[cfg.preset] || VOICE_PRESETS[cfg.preset] || MALE_VOICE_PRESETS[cfg.preset];
    const pitch = gender === 'male'
      ? Math.min(cfg.pitch, 0.95)
      : Math.max(cfg.pitch, 1.0);
    return {
      ...cfg,
      gender,
      agentId: profile.agentId,
      pitch: Math.round(pitch * 100) / 100,
      rate: cfg.rate || base.rate,
    };
  }

  /**
   * Seleção genérica por gênero. `selectPreferredFemaleVoice` continua existindo
   * para compatibilidade, mas todo agente usa esta função.
   */
  function selectPreferredVoice(voices, options = {}) {
    const gender = options.gender === 'male' ? 'male' : 'female';
    const preferredVoiceURI = typeof options.preferredVoiceURI === 'string' ? options.preferredVoiceURI : '';
    const list = Array.isArray(voices) ? voices.filter(Boolean) : [];
    if (list.length === 0) {
      return {
        voice: null,
        candidates: [],
        hasPtBrFemale: false,
        hasTargetGenderVoice: false,
        isFallbackDefault: true,
        gender,
        reason: 'Nenhuma voz instalada exposta pelo navegador.',
      };
    }

    const scored = list
      .map((voice) => ({
        voice,
        score: scoreVoiceForGender(voice, gender, preferredVoiceURI),
        lang: String(voice.lang || ''),
        name: String(voice.name || ''),
      }))
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    const bestLang = best.lang.toLowerCase().replace('_', '-');
    const bestLower = best.name.toLowerCase();
    const isFemale = FEMALE_VOICE_HINTS.some((h) => bestLower.includes(h));
    const isMale = MALE_VOICE_HINTS.some((h) => bestLower.includes(h));
    const genderMatch = gender === 'male' ? (isMale && !isFemale) : (isFemale && !isMale);
    const ptCandidates = scored.filter((item) => item.lang.toLowerCase().replace('_', '-').startsWith('pt'));

    return {
      voice: best.voice,
      candidates: (ptCandidates.length > 0 ? ptCandidates : scored).slice(0, 12),
      hasPtBrFemale: gender === 'female' && bestLang.startsWith('pt-br') && genderMatch,
      hasTargetGenderVoice: genderMatch,
      isFallbackDefault: !bestLang.startsWith('pt'),
      gender,
      reason: genderMatch
        ? `Voz ${gender === 'male' ? 'masculina' : 'feminina'} selecionada: ${best.name}`
        : (bestLang.startsWith('pt')
          ? `Voz em português selecionada: ${best.name} (prosódia ajustada para ${gender === 'male' ? 'masculino' : 'feminino'}).`
          : `Nenhuma voz pt-BR encontrada no navegador; usando fallback do sistema (${best.name || 'padrão'}).`),
    };
  }

  function selectPreferredFemaleVoice(voices, preferredVoiceURI = '') {
    const list = Array.isArray(voices) ? voices.filter(Boolean) : [];
    if (list.length === 0) {
      return {
        voice: null,
        candidates: [],
        hasPtBrFemale: false,
        isFallbackDefault: true,
        reason: 'Nenhuma voz instalada exposta pelo navegador.',
      };
    }

    const scored = list
      .map((voice) => ({
        voice,
        score: scoreVoiceCandidate(voice, preferredVoiceURI),
        lang: String(voice.lang || ''),
        name: String(voice.name || ''),
        voiceURI: String(voice.voiceURI || voice.name || ''),
      }))
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    const bestLang = best.lang.toLowerCase().replace('_', '-');
    const bestLower = best.name.toLowerCase();
    const isFemale = FEMALE_VOICE_HINTS.some((h) => bestLower.includes(h));
    const isMale = MALE_VOICE_HINTS.some((h) => bestLower.includes(h));
    const hasPtBrFemale = bestLang.startsWith('pt-br') && !isMale && (isFemale || best.score >= 140);

    const ptCandidates = scored.filter((item) => {
      const l = item.lang.toLowerCase().replace('_', '-');
      return l.startsWith('pt');
    });

    return {
      voice: best.voice,
      candidates: (ptCandidates.length > 0 ? ptCandidates : scored).slice(0, 12),
      hasPtBrFemale,
      isFallbackDefault: !bestLang.startsWith('pt'),
      reason: hasPtBrFemale
        ? `Voz feminina pt-BR selecionada: ${best.name}`
        : (bestLang.startsWith('pt')
          ? `Voz em português selecionada: ${best.name} (ajuste fino feminino aplicado via prosódia).`
          : `Nenhuma voz pt-BR encontrada no navegador; usando fallback do sistema (${best.name || 'padrão'}).`),
    };
  }

  function cleanTextForSpeech(rawText) {
    let text = String(rawText || '');
    if (!text.trim()) return '';

    // Remove raciocínio interno (<thought>...</thought>) para leitura fluida apenas da resposta final
    text = text.replace(/<thought>[\s\S]*?<\/thought>/gi, ' ');

    // Substitui blocos de código extensos por menção natural
    text = text.replace(/```[\s\S]*?```/g, ' Bloco de código disponível na tela. ');

    // Links markdown [texto](url) -> texto
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, '$1');

    // URLs soltas -> menção natural
    text = text.replace(/https?:\/\/[^\s)]+/gi, ' link disponível na tela ');

    // Limpa formatação markdown e separadores de tabela
    text = text
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•]+\s+/gm, '')
      .replace(/^\s*\d+\.\s+/gm, '')
      .replace(/\|+/g, ', ')
      .replace(/[*_~>]/g, '')
      .replace(/[✦◈◫⌘☻★◎⬡⊞☼⌖◉▣❖◇✓▤⚙☰ⓘ▲⚡●■▶✔✕]/g, ' ');

    // Normaliza quebras de linha em pausas naturais
    text = text
      .replace(/\n{2,}/g, '. ')
      .replace(/\n+/g, ', ')
      .replace(/\s+([,.;!?])/g, '$1')
      .replace(/([,.;!?]){2,}/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    return text;
  }

  function prepareSpeechChunks(rawText, maxChunkLen = 200, maxChunks = 24) {
    const cleaned = cleanTextForSpeech(rawText);
    if (!cleaned) return [];

    // Divide primeiro em frases preservando pontuação final para pausas orgânicas
    const sentences = cleaned.match(/[^.!?]+[.!?]*\s*/g) || [cleaned];
    const chunks = [];
    let current = '';

    const pushChunk = (val) => {
      const trimmed = val.trim();
      if (trimmed && chunks.length < maxChunks) {
        chunks.push(trimmed);
      }
    };

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if ((current ? `${current} ${sentence}` : sentence).length <= maxChunkLen) {
        current = current ? `${current} ${sentence}` : sentence;
        continue;
      }

      if (current) {
        pushChunk(current);
        current = '';
      }

      if (sentence.length <= maxChunkLen) {
        current = sentence;
      } else {
        // Quebra frases longas preferencialmente por vírgula ou ponto e vírgula
        const subParts = sentence.split(/(?<=[,;:])\s+/);
        let subCurrent = '';
        for (const part of subParts) {
          if (part.length > maxChunkLen) {
            if (subCurrent) {
              pushChunk(subCurrent);
              subCurrent = '';
            }
            const words = part.split(/\s+/);
            let wordBuf = '';
            for (const w of words) {
              if ((wordBuf ? `${wordBuf} ${w}` : w).length <= maxChunkLen) {
                wordBuf = wordBuf ? `${wordBuf} ${w}` : w;
              } else {
                pushChunk(wordBuf);
                wordBuf = w;
              }
            }
            if (wordBuf) subCurrent = wordBuf;
          } else if ((subCurrent ? `${subCurrent} ${part}` : part).length <= maxChunkLen) {
            subCurrent = subCurrent ? `${subCurrent} ${part}` : part;
          } else {
            pushChunk(subCurrent);
            subCurrent = part;
          }
        }
        if (subCurrent) current = subCurrent;
      }
      if (chunks.length >= maxChunks) break;
    }

    if (current && chunks.length < maxChunks) {
      pushChunk(current);
    }

    return chunks;
  }

  return {
    DEFAULT_VOICE_CONFIG,
    VOICE_PRESETS,
    MALE_VOICE_PRESETS,
    AGENT_VOICE_PROFILES,
    ALL_PRESETS,
    FEMALE_VOICE_HINTS,
    MALE_VOICE_HINTS,
    normalizeVoiceConfig,
    scoreVoiceCandidate,
    scoreVoiceForGender,
    resolveAgentVoiceProfile,
    resolveAgentVoiceConfig,
    selectPreferredVoice,
    selectPreferredFemaleVoice,
    cleanTextForSpeech,
    prepareSpeechChunks,
  };
}));
