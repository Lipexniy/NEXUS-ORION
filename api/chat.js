const MAX_TEXT_CHARS = 12000;
const MAX_IMAGE_DATA_CHARS = 7_000_000;

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && require('node:crypto').timingSafeEqual(left, right);
}
function validateInput(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 20) return false;
  return input.every((item) => {
    if (!item || !['user', 'assistant'].includes(item.role) || !Array.isArray(item.content)) return false;
    return item.content.length > 0 && item.content.every((part) => {
      if (!part || typeof part !== 'object') return false;
      if (part.type === 'input_text') return typeof part.text === 'string' && part.text.length <= MAX_TEXT_CHARS;
      if (part.type === 'input_image') return typeof part.image_url === 'string' && part.image_url.length <= MAX_IMAGE_DATA_CHARS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(part.image_url);
      return false;
    });
  });
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return sendJson(res, 200, { ok: true });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return sendJson(res, 405, { error: 'Método não permitido.' }); }

  const accessCode = process.env.JARVIS_ACCESS_CODE;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!accessCode || !apiKey) return sendJson(res, 503, { error: 'Servidor ainda não configurado. Peça ao responsável para verificar as variáveis de ambiente.' });
  const suppliedCode = req.headers['x-jarvis-access-code'];
  if (typeof suppliedCode !== 'string' || !safeEqual(suppliedCode, accessCode)) return sendJson(res, 401, { error: 'Código de acesso inválido. Confira as configurações.' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'Corpo JSON inválido.' }); }
  }
  const input = body?.input;
  if (!validateInput(input)) return sendJson(res, 400, { error: 'A mensagem está vazia, excede os limites ou contém conteúdo inválido.' });

  const model = process.env.OPENAI_MODEL;
  if (!model) return sendJson(res, 503, { error: 'O modelo da API ainda não foi configurado pelo responsável.' });

  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        instructions: 'Você é J.A.R.V.I.S., um assistente em português especializado em desenvolvimento para Roblox. Ajude com Luau, Roblox Studio, VFX, animações R6/R15 e modelagem. Antes de fornecer código, explique onde cada objeto deve ficar no Explorer. Priorize validação no servidor e segurança cliente-servidor. Não afirme que realizou pesquisa web, acessou Roblox Studio, Blender ou MCP: essas ferramentas não estão conectadas. Se o usuário pedir pesquisa atualizada na web, explique que a pesquisa não está disponível nesta versão e peça autorização antes de qualquer pesquisa futura. Seja claro sobre incertezas e recomende testar scripts em ambiente seguro.',
        input,
        max_output_tokens: 1800
      }),
      signal: AbortSignal.timeout(55000)
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('OpenAI Responses API returned status:', upstream.status);
      if (upstream.status === 401) return sendJson(res, 502, { error: 'A autenticação da API falhou. O responsável deve verificar a configuração da chave no servidor.' });
      if (upstream.status === 429) return sendJson(res, 429, { error: 'Limite ou cota da API atingido. Tente novamente mais tarde.' });
      return sendJson(res, 502, { error: 'O serviço de IA não conseguiu concluir a solicitação. Tente novamente.' });
    }
    const reply = (result.output || []).flatMap((item) => item.content || []).filter((part) => part.type === 'output_text').map((part) => part.text).join('\n').trim();
    if (!reply) return sendJson(res, 502, { error: 'O serviço de IA não retornou texto nesta resposta.' });
    return sendJson(res, 200, { reply });
  } catch (error) {
    console.error('Chat request failed:', error.name || 'Error');
    return sendJson(res, 502, { error: 'Falha ao conectar ao serviço de IA. Tente novamente.' });
  }
};
