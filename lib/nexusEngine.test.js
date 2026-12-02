const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('./nexusEngine');

test('nexus-core: sempre disponível e sem dependência de provedor externo', () => {
  const status = Engine.getEngineStatus();
  assert.equal(status.alwaysAvailable, true);
  assert.equal(status.id, Engine.ENGINE_ID);
  assert.ok(status.knowledgeEntries > 0);
  assert.ok(status.recipes > 0);
});

test('nexus-core: responde Luau com receita executável', () => {
  const out = Engine.generateReply('como faço um script de leaderstats no Roblox Studio?', {
    agent: { id: 'nexus-prime' },
  });
  assert.ok(out.reply.length > 80);
  assert.match(out.reply.toLowerCase(), /lua|local|script|leaderstats/);
});

test('nexus-core: resolve matemática sem provedor', () => {
  const out = Engine.generateReply('quanto é 17 * 23 + 4?');
  assert.match(out.reply, /395/);
});

test('nexus-core: responde ajuda do próprio app', () => {
  const out = Engine.generateReply('como salvo minha foto de perfil?', { agent: { id: 'nexus-prime' } });
  assert.ok(out.reply.length > 40);
});

test('nexus-core: saída nunca é vazia para entrada arbitrária', () => {
  for (const text of ['oi', 'FLOCK', 'banco de dados', 'teste', '1234', '???']) {
    const out = Engine.generateReply(text);
    assert.equal(typeof out.reply, 'string');
    assert.ok(out.reply.trim().length > 0, `resposta vazia para: ${text}`);
  }
});

test('nexus-core: detecta intenção de código', () => {
  const intent = Engine.detectIntent('preciso de um script luau com RemoteEvent');
  assert.ok(intent && typeof intent.id === 'string');
});
