# NEXUS-ORION

Assistente web privado para Roblox Studio e programação. Interface estática com funções serverless Vercel.

## Atualização: autenticação e diagnóstico

O site agora está protegido por autenticação server-side: `middleware.js` bloqueia páginas, assets privados e endpoints sem cookie de sessão válido. Login usa `NEXUS_AUTH_PASSWORD`; sessão HMAC assinada em cookie `HttpOnly`, `SameSite=Strict`, `Secure` em produção, com expiração de 8 horas. O endpoint de chat também valida a sessão, além do middleware. Autenticação falha fechada quando as variáveis não estão configuradas.

### Configurar autenticação na Vercel (obrigatório)

Em **Project → Settings → Environment Variables**, cadastre no escopo Production (e Preview/Development se aplicável):

- `NEXUS_AUTH_PASSWORD`: senha longa e exclusiva (recomendado mínimo 16 caracteres).
- `NEXUS_SESSION_SECRET`: segredo aleatório de pelo menos 32 bytes. Gere localmente com `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`; não compartilhe nem faça commit.

Configure também:

- `OPENAI_API_KEY`: chave do provedor, somente no ambiente server-side.
- `OPENAI_MODEL`: modelo disponível na sua conta com suporte a visão, se for analisar imagens.

Salve as variáveis e faça novo deploy. Não há senha padrão. Se faltar qualquer segredo de sessão/senha, o acesso permanece bloqueado; `/login.html` fica acessível para explicar a configuração. O limite de tentativas do login é apenas em memória por instância e não substitui rate limiting persistente/WAF. Cookies não fornecem autenticação de identidade externa; é acesso individual por senha. Armazenamento de histórico/memória permanece local ao navegador.

## Recursos preservados e estado conhecido

- Chat, histórico local, memória, anexos de imagem e instruções especializadas (um agente lógico selecionado por solicitação, uma chamada ao modelo).
- Imagens: o OLHO exige ativação antes de preparar anexos; a requisição só envia conteúdo quando o usuário envia a mensagem.
- Visão de tela: `getDisplayMedia` exige HTTPS ou localhost, suporte do navegador e gesto explícito. Incompatível com vários navegadores Android; use captura manual. Não há garantia de suporte sem teste no dispositivo.
- Não existe integração web de pesquisa, conexão Roblox Studio, execução de código nem agentes de modelos independentes.
- A API informa variáveis ausentes sem expor seus valores.

## Desenvolvimento e deploy

Sem dependências de build. Para testar com funções e middleware, configure as variáveis localmente e use `vercel dev`; abrir HTML como `file://` não fornece API/cookies seguros. Em produção, configure variáveis na Vercel e faça redeploy. Testes automatizados ainda precisam ser executados no ambiente do projeto; não foi possível validar credenciais, deploy, navegador Android ou provedor de IA nesta alteração.
