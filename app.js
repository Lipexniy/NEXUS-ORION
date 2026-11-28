const STORAGE_KEY = 'nexus-orion-conversations-v2';
const LEGACY_KEY = 'jarvis-roblox-conversations-v1';
const ACCESS_KEY = 'nexus-orion-access-code';
const MEMORY_KEY = 'nexus-orion-memory-v1';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_SIDE = 1600;
const MAX_ATTACHMENTS = 4;
const $ = (id) => document.getElementById(id);
const state = { conversations: [], activeId: null, attachments: [], sending: false, controller: null, eyeEnabled: false, stream: null, frameCandidates: [] };

function loadState() {
  try {
    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved) { const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || '{}'); saved = { conversations: legacy.conversations || [], activeId: legacy.activeId || null }; }
    state.conversations = Array.isArray(saved?.conversations) ? saved.conversations.slice(0, 100) : [];
    state.activeId = saved?.activeId || null;
    state.conversations = state.conversations.map((c) => ({ ...c, messages: Array.isArray(c.messages) ? c.messages.slice(-200).map((m) => ({ ...m, image: null, images: null, imageOmitted: Boolean(m.image || m.images || m.imageOmitted) })) : [] }));
  } catch { state.conversations = []; state.activeId = null; }
  if (!state.conversations.some((item) => item.id === state.activeId)) state.activeId = null;
}
function saveState() {
  try {
    const conversations = state.conversations.map((c) => ({ ...c, messages: c.messages.map(({ image, images, ...m }) => ({ ...m, imageOmitted: Boolean(image || images || m.imageOmitted) })) }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ conversations, activeId: state.activeId }));
  } catch { showToast('Armazenamento local cheio. Apague conversas antigas.'); }
}
function activeConversation() { return state.conversations.find((item) => item.id === state.activeId); }
function createConversation() { const item = { id: crypto.randomUUID(), title: 'Nova conversa', updatedAt: Date.now(), messages: [] }; state.conversations.unshift(item); state.activeId = item.id; saveState(); render(); $('messageInput').focus(); }
function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function markdown(text) {
  let safe = escapeHTML(text);
  const code = [];
  safe = safe.replace(/```([\w+-]*)\n?([\s\S]*?)```/g, (_, lang, source) => { const i = code.push(`<pre><code>${source}</code><button class="copy-code" type="button">Copiar</button></pre>`) - 1; return `%%CODE${i}%%`; });
  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>').replace(/^\s*[-*] (.+)$/gm, '<li>$1</li>').replace(/(?:<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  safe = safe.split(/\n{2,}/).map((part) => /^%%CODE\d+%%$/.test(part) || /^<(h[1-3]|ul)/.test(part) ? part : `<p>${part.replace(/\n/g, '<br>')}</p>`).join('');
  return safe.replace(/%%CODE(\d+)%%/g, (_, i) => code[Number(i)] || '');
}
function renderMessages() {
  const conversation = activeConversation(); $('messages').replaceChildren(); if (!conversation) return;
  for (const message of conversation.messages) {
    const row = document.createElement('article'); row.className = `message ${message.role === 'user' ? 'user' : 'assistant'}`;
    const avatar = document.createElement('div'); avatar.className = 'message-avatar'; avatar.textContent = message.role === 'user' ? 'VOCÊ' : 'N';
    const content = document.createElement('div'); content.className = 'message-body';
    if (message.imageOmitted) { const note = document.createElement('div'); note.className = 'image-history-note'; note.textContent = 'Anexo enviado (prévia não armazenada).'; content.append(note); }
    if (message.text) content.insertAdjacentHTML('beforeend', markdown(message.text));
    const time = document.createElement('div'); time.className = 'message-time'; time.textContent = new Date(message.createdAt || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); content.append(time); row.append(avatar, content); $('messages').append(row);
  }
  $('messages').scrollTop = $('messages').scrollHeight;
}
function render() {
  const query = $('historySearch').value.trim().toLocaleLowerCase('pt-BR'); const list = $('conversationList'); list.replaceChildren();
  const filtered = state.conversations.filter((c) => !query || (c.title || '').toLocaleLowerCase('pt-BR').includes(query) || c.messages.some((m) => (m.text || '').toLocaleLowerCase('pt-BR').includes(query)));
  $('conversationCount').textContent = String(state.conversations.length);
  for (const item of filtered) {
    const row = document.createElement('div'); row.className = `conversation-row${item.id === state.activeId ? ' selected' : ''}`;
    const button = document.createElement('button'); button.className = 'conversation-item'; button.textContent = item.title || 'Nova conversa'; button.title = button.textContent;
    button.addEventListener('click', () => { state.activeId = item.id; saveState(); render(); closeSidebar(); });
    const del = document.createElement('button'); del.className = 'delete-chat'; del.textContent = '×'; del.title = 'Excluir conversa'; del.setAttribute('aria-label', `Excluir ${button.textContent}`); del.addEventListener('click', () => deleteConversation(item.id)); row.append(button, del); list.append(row);
  }
  const conversation = activeConversation(); $('welcomePanel').hidden = Boolean(conversation); $('chatPanel').hidden = !conversation;
  if (conversation) { $('chatTitle').textContent = conversation.title || 'Conversa'; renderMessages(); }
}
function showToast(message) { const toast = $('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 3500); }
function openSettings() { $('settingsModal').hidden = false; $('accessCode').value = sessionStorage.getItem(ACCESS_KEY) || ''; $('accessStatus').textContent = ''; $('accessCode').focus(); checkHealth(); }
function closeModal(id) { $(id).hidden = true; }
function closeSidebar() { $('sidebar').classList.remove('open'); $('scrim').classList.remove('show'); }
function setSending(value) { state.sending = value; $('sendButton').hidden = value; $('stopButton').hidden = !value; $('sendButton').disabled = value; }
function resizeTextarea() { const input = $('messageInput'); input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 160)}px`; $('charCount').textContent = `${input.value.length} / 12000`; }
async function processImage(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Use uma imagem PNG, JPG ou WebP.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Cada imagem pode ter no máximo 5 MB.');
  const src = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('Não foi possível ler a imagem.')); r.readAsDataURL(file); });
  const img = await new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('Arquivo de imagem inválido.')); image.src = src; });
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height)); const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale)); canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); return canvas.toDataURL('image/jpeg', .82);
}
function renderAttachments() {
  const box = $('attachmentPreview'); box.replaceChildren(); box.hidden = !state.attachments.length;
  state.attachments.forEach((data, index) => { const item = document.createElement('div'); item.className = 'attachment-chip'; const img = document.createElement('img'); img.src = data; img.alt = `Prévia do anexo ${index + 1}`; const label = document.createElement('span'); label.textContent = `Imagem ${index + 1}`; const remove = document.createElement('button'); remove.textContent = '×'; remove.setAttribute('aria-label', 'Remover anexo'); remove.onclick = () => { state.attachments.splice(index, 1); renderAttachments(); }; item.append(img, label, remove); box.append(item); });
}
async function addImageFiles(files) { if (!state.eyeEnabled) { showToast('Ative o OLHO para anexar conteúdo visual.'); return; } try { for (const file of files) { if (state.attachments.length >= MAX_ATTACHMENTS) throw new Error('Limite de 4 imagens por mensagem.'); state.attachments.push(await processImage(file)); } renderAttachments(); showToast('Anexos preparados. Serão enviados somente quando você enviar a mensagem.'); } catch (e) { showToast(e.message); } }
function addMessage(role, text, images = []) { const c = activeConversation(); if (!c) return; c.messages.push({ role, text, imageOmitted: images.length > 0, createdAt: Date.now() }); if (role === 'user' && c.title === 'Nova conversa') c.title = (text || 'Análise visual').trim().slice(0, 48) || 'Análise visual'; c.updatedAt = Date.now(); state.conversations.sort((a, b) => b.updatedAt - a.updatedAt); saveState(); render(); }
async function sendMessage() {
  if (state.sending) return; const text = $('messageInput').value.trim(); const images = [...state.attachments]; if (!text && !images.length) return;
  const access = sessionStorage.getItem(ACCESS_KEY); if (!activeConversation()) createConversation(); $('messageInput').value = ''; resizeTextarea(); state.attachments = []; renderAttachments(); addMessage('user', text, images); setSending(true);
  const typing = document.createElement('article'); typing.className = 'message assistant'; typing.id = 'typingIndicator'; typing.innerHTML = '<div class="message-avatar">N</div><div class="message-body"><div class="typing"><i></i><i></i><i></i></div></div>'; $('messages').append(typing); $('messages').scrollTop = $('messages').scrollHeight;
  try {
    const c = activeConversation(); const history = c.messages.slice(-20).map((m) => ({ role: m.role, content: [{ type: 'input_text', text: m.text || (m.imageOmitted ? '[Anexo visual previamente enviado]' : '') }, ...(m.role === 'user' && m.createdAt === c.messages.at(-1).createdAt ? images.map((image_url) => ({ type: 'input_image', image_url })) : [])].filter((part) => part.text || part.image_url) }));
    const headers = { 'Content-Type': 'application/json' }; if (access) headers['X-Nexus-Access-Code'] = access;
    state.controller = new AbortController(); const response = await fetch('/api/chat', { method: 'POST', headers, body: JSON.stringify({ input: history }), signal: state.controller.signal }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || `Falha na solicitação (${response.status}).`); if (!result.reply) throw new Error('O servidor retornou resposta vazia.'); addMessage('assistant', result.reply);
  } catch (error) { if (error.name === 'AbortError') showToast('Resposta interrompida.'); else { showToast(error.message || 'Falha ao conectar.'); addMessage('assistant', `Não consegui concluir. ${error.message || 'Verifique a configuração do servidor e tente novamente.'}`); } }
  finally { $('typingIndicator')?.remove(); state.controller = null; setSending(false); }
}
function deleteConversation(id) { const c = state.conversations.find((item) => item.id === id); if (!c || !confirm(`Excluir a conversa “${c.title}”?`)) return; state.conversations = state.conversations.filter((item) => item.id !== id); if (state.activeId === id) state.activeId = state.conversations[0]?.id || null; saveState(); render(); }
function clearHistory() { if (!confirm('Apagar permanentemente todas as conversas deste navegador?')) return; state.conversations = []; state.activeId = null; saveState(); render(); closeModal('settingsModal'); showToast('Histórico apagado.'); }
function getMemory() { try { const items = JSON.parse(localStorage.getItem(MEMORY_KEY) || '[]'); return Array.isArray(items) ? items.slice(0, 30) : []; } catch { return []; } }
function renderMemory() { const box = $('memoryList'); box.replaceChildren(); getMemory().forEach((item, index) => { const row = document.createElement('div'); row.className = 'memory-item'; const text = document.createElement('span'); text.textContent = `${item.category}: ${item.text}`; const del = document.createElement('button'); del.textContent = 'Apagar'; del.onclick = () => { const items = getMemory(); items.splice(index, 1); localStorage.setItem(MEMORY_KEY, JSON.stringify(items)); renderMemory(); }; row.append(text, del); box.append(row); }); }
function openMemory() { $('memoryModal').hidden = false; renderMemory(); }
function saveMemory() { const text = $('memoryInput').value.trim(); if (!text) return; if (/password|senha|api[_ -]?key|token|cpf|cart[aã]o/i.test(text)) { showToast('Evite salvar senhas, chaves ou dados sensíveis na memória.'); return; } const items = getMemory(); if (items.length >= 30) { showToast('Limite de 30 itens de memória atingido.'); return; } items.push({ category: $('memoryCategory').value, text, createdAt: Date.now() }); localStorage.setItem(MEMORY_KEY, JSON.stringify(items)); $('memoryInput').value = ''; renderMemory(); showToast('Informação guardada apenas neste dispositivo.'); }
function setEye(enabled) { state.eyeEnabled = enabled; $('eyeToggle').setAttribute('aria-pressed', String(enabled)); $('eyeState').textContent = enabled ? 'ATIVADO' : 'DESATIVADO'; $('eyeToggle').classList.toggle('active', enabled); if (!enabled) { state.attachments = []; renderAttachments(); } }
async function startScreenShare() { if (!navigator.mediaDevices?.getDisplayMedia) { showToast('Compartilhamento de tela não é suportado neste navegador/dispositivo.'); return; } try { state.stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); $('shareBanner').hidden = false; $('screenDot').classList.add('active'); state.stream.getVideoTracks()[0].addEventListener('ended', stopScreenShare); showToast('Tela compartilhada. A captura continua sendo manual.'); } catch (e) { if (e.name !== 'NotAllowedError') showToast('Não foi possível iniciar o compartilhamento.'); } }
function stopScreenShare() { state.stream?.getTracks().forEach((track) => track.stop()); state.stream = null; $('shareBanner').hidden = true; $('screenDot').classList.remove('active'); }
async function captureSharedScreen() { if (!state.eyeEnabled) return showToast('Ative o OLHO antes de analisar uma captura.'); if (!state.stream) return showToast('Inicie primeiro a Visão de tela.'); const video = document.createElement('video'); video.srcObject = state.stream; video.muted = true; await video.play(); const track = state.stream.getVideoTracks()[0]; const settings = track.getSettings(); const canvas = document.createElement('canvas'); canvas.width = Math.min(settings.width || 1280, MAX_IMAGE_SIDE); canvas.height = Math.round(canvas.width * (settings.height || 720) / (settings.width || 1280)); canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height); state.attachments.push(canvas.toDataURL('image/jpeg', .82)); video.pause(); video.srcObject = null; renderAttachments(); showToast('Captura manual pronta. Ela só será enviada ao enviar sua mensagem.'); }
async function extractVideo(file) { if (!state.eyeEnabled) return showToast('Ative o OLHO para extrair quadros.'); if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) return showToast('Formato não suportado. Use MP4, WebM ou MOV.'); if (file.size > 50 * 1024 * 1024) return showToast('O vídeo deve ter até 50 MB.'); const url = URL.createObjectURL(file); const video = document.createElement('video'); video.preload = 'metadata'; video.muted = true; video.src = url;
  try { await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = () => reject(new Error('Não foi possível ler este vídeo no navegador.')); }); if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('Duração do vídeo inválida.'); const times = [...new Set([0, video.duration * .25, video.duration * .5, video.duration * .75].filter((t) => t < video.duration))]; state.frameCandidates = []; for (const time of times) { video.currentTime = time; await new Promise((resolve) => { video.onseeked = resolve; }); const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(video.videoWidth, video.videoHeight)); const canvas = document.createElement('canvas'); canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale); canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height); state.frameCandidates.push({ time, data: canvas.toDataURL('image/jpeg', .78), selected: false }); } renderFrameChoices(); $('framesModal').hidden = false; } catch (e) { showToast(e.message); } finally { URL.revokeObjectURL(url); video.removeAttribute('src'); video.load(); } }
function renderFrameChoices() { const box = $('frameChoices'); box.replaceChildren(); state.frameCandidates.forEach((frame, i) => { const label = document.createElement('label'); label.className = 'frame-choice'; const image = document.createElement('img'); image.src = frame.data; image.alt = `Quadro em ${frame.time.toFixed(1)} segundos`; const input = document.createElement('input'); input.type = 'checkbox'; input.checked = frame.selected; input.onchange = () => { state.frameCandidates[i].selected = input.checked; }; const caption = document.createElement('span'); caption.textContent = `${frame.time.toFixed(1)}s`; label.append(image, input, caption); box.append(label); }); }
function confirmFrames() { const picked = state.frameCandidates.filter((f) => f.selected); if (!picked.length) return showToast('Selecione pelo menos um quadro.'); if (picked.length + state.attachments.length > MAX_ATTACHMENTS) return showToast('Limite total de 4 imagens por mensagem.'); state.attachments.push(...picked.map((f) => f.data)); renderAttachments(); closeModal('framesModal'); showToast('Quadros preparados localmente; o vídeo original não foi enviado.'); }
async function checkHealth() { try { const r = await fetch('/api/chat', { headers: { Accept: 'application/json' } }); const data = await r.json(); const ok = r.ok && data.ok; $('aiStatus').textContent = ok ? (data.configured ? 'Serviço disponível' : 'Servidor não configurado') : 'Serviço indisponível'; $('aiStatus').classList.toggle('online', ok && data.configured); $('appStatus').textContent = data.configured ? 'API configurada no servidor.' : 'API ainda depende de OPENAI_API_KEY e OPENAI_MODEL no ambiente do servidor.'; } catch { $('aiStatus').textContent = 'API não acessível'; $('appStatus').textContent = 'Não foi possível verificar a API. Use Vercel Dev ou uma implantação configurada.'; } }

$('newChat').onclick = createConversation; $('sendButton').onclick = sendMessage; $('stopButton').onclick = () => state.controller?.abort(); $('messageInput').addEventListener('input', resizeTextarea); $('messageInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
$('attachButton').onclick = () => { $('attachMenu').hidden = !$('attachMenu').hidden; }; $('imageAction').onclick = () => { $('attachMenu').hidden = true; $('imageInput').click(); }; $('videoAction').onclick = () => { $('attachMenu').hidden = true; $('videoInput').click(); }; $('captureAction').onclick = () => { $('attachMenu').hidden = true; captureSharedScreen(); }; $('imageInput').onchange = (e) => { addImageFiles([...e.target.files]); e.target.value = ''; }; $('videoInput').onchange = (e) => { if (e.target.files?.[0]) extractVideo(e.target.files[0]); e.target.value = ''; };
$('historySearch').oninput = render; $('deleteConversation').onclick = () => { const c = activeConversation(); if (c) deleteConversation(c.id); }; $('settingsTop').onclick = openSettings; $('settingsTop2').onclick = openSettings; $('closeSettings').onclick = () => closeModal('settingsModal'); $('settingsModal').onclick = (e) => { if (e.target === $('settingsModal')) closeModal('settingsModal'); }; $('saveAccess').onclick = () => { const value = $('accessCode').value.trim(); if (value) sessionStorage.setItem(ACCESS_KEY, value); else sessionStorage.removeItem(ACCESS_KEY); $('accessStatus').textContent = 'Código guardado somente nesta sessão.'; closeModal('settingsModal'); }; $('forgetAccess').onclick = () => { sessionStorage.removeItem(ACCESS_KEY); $('accessCode').value = ''; $('accessStatus').textContent = 'Código removido desta sessão.'; }; $('clearHistory').onclick = clearHistory;
$('memoryButton').onclick = openMemory; $('manageMemory').onclick = () => { closeModal('settingsModal'); openMemory(); }; $('closeMemory').onclick = () => closeModal('memoryModal'); $('addMemory').onclick = saveMemory; $('screenButton').onclick = startScreenShare; $('screenTop').onclick = startScreenShare; $('stopShare').onclick = stopScreenShare; $('eyeToggle').onclick = () => setEye(!state.eyeEnabled); $('closeFrames').onclick = () => closeModal('framesModal'); $('confirmFrames').onclick = confirmFrames;
$('menuButton').onclick = () => { $('sidebar').classList.add('open'); $('scrim').classList.add('show'); }; $('closeSidebar').onclick = closeSidebar; $('scrim').onclick = closeSidebar; document.querySelectorAll('.quick-card').forEach((b) => b.onclick = () => { $('messageInput').value = b.dataset.prompt; resizeTextarea(); $('messageInput').focus(); });
$('messages').addEventListener('click', async (e) => { const button = e.target.closest('.copy-code'); if (!button) return; const text = button.parentElement.querySelector('code').textContent; try { await navigator.clipboard.writeText(text); button.textContent = 'Copiado!'; setTimeout(() => button.textContent = 'Copiar', 1500); } catch { showToast('Não foi possível copiar.'); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal('settingsModal'); closeModal('memoryModal'); closeModal('framesModal'); closeSidebar(); $('attachMenu').hidden = true; } });
loadState(); render(); resizeTextarea(); checkHealth(); if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
