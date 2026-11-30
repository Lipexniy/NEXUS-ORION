# NEXUS-ORION v2.0

Central pessoal de inteligência artificial para **Roblox Studio, Luau e Engenharia de Software**, com arquitetura modular multiagente, 18 Skills integradas, 5 recursos de plataforma e NEXUS System Manager.

## O que foi corrigido e implementado

1. **Backend IA Dual (`/api/chat`)**:
   - Suporte nativo ao SDK `@google/genai` (`GEMINI_API_KEY`, modelo `gemini-4-hydrogen`) com grounding opcional via Google Search.
   - Fallback compatível com OpenAI Responses API (`OPENAI_API_KEY` + `OPENAI_MODEL`) para deployments Vercel.
   - Classificador multiagente (`ORION CORE` + 7 especialistas: `ROBLOX EXPERT`, `CODER`, `DEBUGGER`, `ARCHITECT`, `REVIEWER`, `RESEARCHER`, `PLANNER`), rate limiting e leitor de documentos.
2. **Autenticação Real (`/api/auth`)**:
   - Quando `NEXUS_ACCESS_CODE` está definido no servidor, o acesso é protegido por cookie `HttpOnly` assinado via HMAC-SHA256 e validação em todas as rotas `/api/*`.
3. **Visão de Tela Aprimorada**:
   - Diagnóstico automático de HTTPS, `getDisplayMedia` e limitações de navegadores Android.
   - Prévia local em `<video>`, captura manual sincronizada com `loadeddata`, encerramento automático no evento `ended` e botão de captura manual para Android.
4. **Globo Terrestre 3D Holográfico & Interface**:
   - Canvas 60 FPS com continentes reais, anéis orbitais e vibração nas bordas do planeta sincronizada com processamento e fala (TTS).
5. **18 Skills + 5 Recursos Extras + NEXUS System Manager**:
   - Command Matrix (`/`), Holo Designer, Code Diff Visualizer, Data Archive, Temporal Project Map, Simulation Lab, Flow Builder, Universal Translator, Knowledge Cards, Format Engine, Project Pulse, Audio Reactor, Adaptive Interface, Backup Protocol, Signal Center, Idea Constellation, Code Converter, Custom Deck, Modo Cinemático, HUD Personalizável, Quick Dock, Session Recap e Workspace Profiles.

## Variáveis de ambiente

| Variável | Obrigatória | Onde configurar |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sim (ou OpenAI) | AI Studio → **Settings > Secrets** |
| `OPENAI_API_KEY` | Alternativa | Vercel Environment Variables / `.env` |
| `OPENAI_MODEL` | Com OpenAI | Ex.: modelo multimodal disponível na conta |
| `NEXUS_ACCESS_CODE` | Recomendada | Segredo de login para tornar a central privada |
| `NEXUS_SESSION_SECRET` | Opcional | Segredo extra para assinar cookies de sessão |

## Limitações honestas e itens futuros

- **NEXUS BLENDER LINK**: Especificação arquitetural documentada em **Sobre**; requer add-on local no Blender ainda não conectado nesta versão web.
- **Visão de Tela contínua no Android**: Navegadores Android normalmente não suportam `getDisplayMedia`; use o botão de captura manual ou aguarde a versão APK nativa planejada.

## Como testar

```bash
npm test      # Testes unitários em lib/orionCore.test.js
npm run build # Verificação de sintaxe de todos os módulos
npm run dev   # Inicia servidor Express em http://0.0.0.0:3000
```
