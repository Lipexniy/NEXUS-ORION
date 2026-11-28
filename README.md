# NEXUS-ORION

Assistente web instalável para Roblox Studio, Luau e programação, com interface em português brasileiro. Frontend estático e função serverless compatível com Vercel.

## Auditoria inicial

O repositório era um frontend sem dependências de build, com histórico local, endpoint `/api/chat`, PWA e um código de acesso compartilhado opcional/obrigatório. Não havia autenticação por usuário, banco de dados ou rate limit persistente. O endpoint não tinha validação de origem nem suporte explícito a limite de imagens; a tela não implementava compartilhamento. A interface não permitia apagar uma conversa individual, e as imagens do histórico podiam aumentar muito o armazenamento local. A arquitetura foi mantida sem framework/bundler para preservar o deploy estático e a função serverless.

## Recursos

- Chat separado por conversas, persistência local, pesquisa, exclusão individual e limpeza geral.
- Assistente Roblox com instruções para indicar tipo/local do script, dependências e segurança cliente-servidor.
- Markdown básico escapado contra HTML arbitrário, blocos de código e botão de cópia.
- Imagens PNG/JPG/WebP de até 5 MB cada, redimensionadas no navegador; OLHO precisa ser ativado e envio só acontece após enviar a mensagem.
- Vídeo MP4/WebM/MOV de até 50 MB: extração local de quadros em pontos selecionados; apenas imagens escolhidas são anexadas, nunca o vídeo original.
- VISÃO DE TELA através de `getDisplayMedia`, com permissão do navegador, indicador visível, capturas manuais e botão para parar. Requer contexto seguro (HTTPS/localhost) e suporte do navegador.
- Memória local opcional com limite de 30 itens, remoção individual e limite de 500 caracteres. Não é enviada ao modelo nesta versão.
- PWA com shell offline; chamadas de API não são armazenadas em cache.

## Configuração local

1. Use Node.js compatível com a versão atual de Vercel Functions e instale a CLI Vercel (`npm i -g vercel`) se ainda não estiver instalada.
2. Configure as variáveis de ambiente localmente (nunca no frontend ou em commits): `OPENAI_API_KEY`, `OPENAI_MODEL` e, opcionalmente, `NEXUS_ACCESS_CODE`.
3. Execute `vercel dev` na raiz do projeto. Abrir `index.html` diretamente permite visualizar parte da interface, mas não executa `/api/chat`.

## Deploy na Vercel

1. Importe `Lipexniy/NEXUS-ORION` na sua conta Vercel ou conecte o repositório pela integração Git.
2. Adicione `OPENAI_API_KEY` e `OPENAI_MODEL` nas Environment Variables do projeto. Configure `NEXUS_ACCESS_CODE` opcionalmente para restringir o endpoint a quem conhece um segredo compartilhado; isso **não** equivale a login ou autenticação real.
3. Defina escopos (Production/Preview/Development) conforme apropriado e faça deploy. O repositório não configura nem declara um deploy existente.
4. Para proteção de produção, adicione autenticação por usuário e rate limiting persistente via provedor apropriado ou middleware/plataforma; o processo serverless não implementa rate limit persistente. A origem permitida é validada quando o navegador envia o cabeçalho `Origin`, mas isso não substitui autenticação.

## Variáveis de ambiente

| Nome | Obrigatória | Uso |
| --- | --- | --- |
| `OPENAI_API_KEY` | Sim | Chave privada usada apenas pela função serverless. |
| `OPENAI_MODEL` | Sim | Modelo disponível na conta do provedor e com suporte a visão para imagens. |
| `NEXUS_ACCESS_CODE` | Não | Segredo compartilhado opcional. O nome legado `JARVIS_ACCESS_CODE` ainda é aceito temporariamente. |

## Privacidade e limitações conhecidas

Histórico e memória são locais ao navegador/dispositivo e não sincronizam. O histórico é limitado a 100 conversas e 200 mensagens por conversa; prévias de imagens não são guardadas no histórico. A memória não é incluída automaticamente no contexto. Não há login, CSRF com sessão (não existe sessão autenticada), armazenamento durável, rate limiting confiável, ferramenta de pesquisa web nem integração direta com Roblox Studio. O código de acesso compartilhado é uma barreira simples e não deve ser tratado como autenticação de aplicação pública. Não salve segredos/dados sensíveis na memória. A análise de vídeo depende de codecs e suporte do navegador e envia apenas quadros selecionados ao provedor de IA.

## Verificações

Não há suíte de testes automatizados nem dependências de build declaradas no projeto. Faça `node --check app.js` e `node --check api/chat.js`; valide também em `vercel dev` após cadastrar variáveis. A função usa a Responses API e encaminha imagens em formato data URL.
