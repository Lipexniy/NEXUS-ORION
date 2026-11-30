const test = require('node:test');
const assert = require('node:assert/strict');
const chatHandler = require('../api/chat');
const systemHandler = require('../api/system');

function createMockRes() {
  const headers = {};
  let body = '';
  return {
    statusCode: 200,
    headers,
    setHeader(k, v) {
      headers[String(k).toLowerCase()] = v;
    },
    write(chunk) {
      body += chunk;
    },
    end(chunk) {
      if (chunk) body += chunk;
    },
    json() {
      return JSON.parse(body || '{}');
    },
    raw() {
      return body;
    },
  };
}

test('GET /api/chat reports capabilities and honest unconfigured status when keys are absent', async () => {
  const prevGem = process.env.GEMINI_API_KEY;
  const prevOai = process.env.OPENAI_API_KEY;
  const prevModel = process.env.OPENAI_MODEL;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;

  try {
    const req = { method: 'GET', headers: {} };
    const res = createMockRes();
    await chatHandler(req, res);
    assert.equal(res.statusCode, 200);
    const data = res.json();
    assert.equal(data.ok, true);
    assert.equal(data.configured, false);
    assert.ok(Array.isArray(data.capabilities));
    assert.ok(data.capabilities.includes('streaming'));
    assert.ok(data.capabilities.includes('thinking'));
    assert.ok(Array.isArray(data.modelMatrix));
    const modelIds = data.modelMatrix.map((m) => m.id);
    assert.ok(modelIds.includes('gemini-4-hydrogen'));
    assert.ok(modelIds.includes('gemini-4-neon'));
    assert.ok(modelIds.includes('gemini-4-carbon'));
    assert.ok(modelIds.includes('gemini-3.1-flash-lite'));
    assert.equal(modelIds.some((id) => /gemini-(1\.5|2\.0)/.test(id)), false);
    const lite = data.modelMatrix.find((m) => m.id === 'gemini-3.1-flash-lite');
    assert.equal(lite.supportedEfforts.includes('max'), false);
    assert.equal(lite.supportedEfforts.includes('extra_high'), false);
    assert.equal(data.effortTiers.length, 6);
    assert.deepEqual(data.effortTiers.map((t) => t.label), ['Padrão', 'Baixo', 'Médio', 'Alto', 'Extra alto', 'Máximo']);
  } finally {
    if (prevGem !== undefined) process.env.GEMINI_API_KEY = prevGem;
    if (prevOai !== undefined) process.env.OPENAI_API_KEY = prevOai;
    if (prevModel !== undefined) process.env.OPENAI_MODEL = prevModel;
  }
});

test('POST /api/chat provides neural simulation fallback response and natural-language profile proposal when no AI key is configured', async () => {
  const prevGem = process.env.GEMINI_API_KEY;
  const prevOai = process.env.OPENAI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  try {
    const req = {
      method: 'POST',
      headers: { host: 'localhost:3000' },
      socket: { remoteAddress: '127.0.0.1' },
      body: { input: [{ role: 'user', content: [{ type: 'input_text', text: 'Olá' }] }] },
    };
    const res = createMockRes();
    await chatHandler(req, res);
    assert.equal(res.statusCode, 200);
    const data = res.json();
    assert.equal(data.provider, 'nexus-neural-sim');
    assert.ok(typeof data.reply === 'string' && data.reply.length > 0);
    assert.equal(data.accountProposal, null);

    const reqProp = {
      method: 'POST',
      headers: { host: 'localhost:3000' },
      socket: { remoteAddress: '127.0.0.1' },
      body: { input: [{ role: 'user', content: [{ type: 'input_text', text: 'Mude minha bio para Arquiteto NEXUS' }] }] },
    };
    const resProp = createMockRes();
    await chatHandler(reqProp, resProp);
    assert.equal(resProp.statusCode, 200);
    const propData = resProp.json();
    assert.ok(propData.accountProposal);
    assert.equal(propData.accountProposal.changes.bio, 'Arquiteto NEXUS');
  } finally {
    if (prevGem !== undefined) process.env.GEMINI_API_KEY = prevGem;
    if (prevOai !== undefined) process.env.OPENAI_API_KEY = prevOai;
  }
});

test('POST /api/chat rejects mismatched Origin with 403 and invalid payload with 400', async () => {
  const prevGem = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'AIzaTestPlaceholderForUnitTestOnly123456';
  try {
    const reqBadOrigin = {
      method: 'POST',
      headers: { origin: 'https://evil.example', host: 'nexusorion.vercel.app' },
      socket: { remoteAddress: '127.0.0.1' },
      body: { input: [{ role: 'user', content: [{ type: 'input_text', text: 'Oi' }] }] },
    };
    const resOrigin = createMockRes();
    await chatHandler(reqBadOrigin, resOrigin);
    assert.equal(resOrigin.statusCode, 403);

    const reqBadBody = {
      method: 'POST',
      headers: { origin: 'https://nexusorion.vercel.app', host: 'nexusorion.vercel.app' },
      socket: { remoteAddress: '127.0.0.1' },
      body: { input: [{ role: 'system', content: [{ type: 'input_text', text: 'hack' }] }] },
    };
    const resBody = createMockRes();
    await chatHandler(reqBadBody, resBody);
    assert.equal(resBody.statusCode, 400);
  } finally {
    if (prevGem === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGem;
  }
});

test('GET /api/system reports diagnostics and integrity cleanly', async () => {
  const req = { method: 'GET', url: '/api/system', headers: {} };
  const res = createMockRes();
  await systemHandler(req, res);
  assert.equal(res.statusCode, 200);
  const data = res.json();
  assert.equal(data.ok, true);
  assert.equal(data.integrity.ok, true);
  assert.ok(['ephemeral-tmp', 'persistent-disk'].includes(data.storageMode));
});
