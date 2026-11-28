const STORAGE_KEY = 'jarvis-roblox-conversations-v1';
const ACCESS_KEY = 'jarvis-access-code';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_SIDE = 1600;

const $ = (id) => document.getElementById(id);
const state = { conversations: [], activeId: null, attachment: null, sending: false };

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.conversations = Array.isArray(saved.conversations) ? saved.conversations : [];
    state.activeId = saved.activeId || null;
  } catch { state.conversations = []; state.activeId = null; }
  if (!state.conversations.some((item) => item.id === state.activeId)) state.activeId = null;
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ conversations: state.conversations, activeId: state.activeId })); }
  catch { showToast('O armazenamento local está cheio. Apague conversas antigas ou remova imagens.'); }
}
function activeConversation() { return state.conversations.find((item) => item.id === state.activeId); }
function createConversation() {
  const item = { id: crypto.randomUUID(), title: 'Nova conversa', updatedAt: Date.now(), messages: [] };
  state.conversations.unshift(item); state.activeId = item.id; saveState(); render(); $('messageInput').focus();
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function formatText(text) {
  const safe = escapeHTML(text || '');
  return safe
    .replace(/```([\w+-]*)\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .split(/\n{2,}/).map((part) => part.startsWith('<pre>') ? part : `<p>${part.replace(/\n/g, '<br>')}</p>`).join('');
}
function renderMessages() {
  const conversation = activeConversation();
  $('messages').innerHTML = '';
  if (!conversation) return;
  for (const message of conversation.messages) {
    const row = document.createElement('article');
    row.className = `message ${message.role === 'user' ? 'user' : 'assistant'}`;
    const avatar = document.createElement('div'); avatar.className = 'message-avatar'; avatar.textContent = message.role === 'user' ? 'VOCÊ' : 'J';
    const content = document.createElement('div'); content.className = 'message-body';
    if (message.image) {
      const image = document.createElement('img'); image.className = 'message-image'; image.src = message.image; image.alt = 'Imagem anexada'; content.append(image);
    } else if (message.imageOmitted) {
      const note = document.createElement('div'); note.className = 'image-history-note'; note.textContent = 'Imagem enviada (prévia não salva).'; content.append(note);
    }
    if (message.text) content.insertAdjacentHTML('beforeend', formatText(message.text));
    const body = document.createElement('div'); body.append(content);
    const time = document.createElement('div'); time.className = 'message-time'; time.textContent = new Date(message.createdAt || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); body.append(time);
    row.append(avatar, body); $('messages').append(row);
  }
  $('messages').scrollTop = $('messages').scrollHeight;
}
function render() {
  const conversation = activeConversation();
  $('conversationCount').textContent = String(state.conversations.length);
  $('conversationList').innerHTML = '';
  for (const item of state.conversations) {
    const button = document.createElement('button'); button.className = `conversation-item${item.id === state.activeId ? ' selected' : ''}`;
    button.textContent = item.title || 'Nova conversa'; button.title = button.textContent;
    button.addEventListener('click', () => { state.activeId = item.id; saveState(); render(); closeSidebar(); });
    $('conversationList').append(button);
  }
  $('welcomePanel').hidden = Boolean(conversation);
  $('chatPanel').hidden = !conversation;
  if (conversation) { $('chatTitle').textContent = conversation.title || 'Conversa'; renderMessages(); }
}
function showToast(message) {
  const toast = $('toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 3200);
}
function openSettings() { $('settingsModal').hidden = false; $('accessCode').value = sessionStorage.getItem(ACCESS_KEY) || ''; $('accessCode').focus(); }
function closeSettings() { $('settingsModal').hidden = true; }
function closeSidebar() { $('sidebar').classList.remove('open'); $('scrim').classList.remove('show'); }
function setSending(value) { state.sending = value; $('sendButton').disabled = value; $('sendButton').textContent = value ? '…' : '➤'; }
function resizeTextarea() { const input = $('messageInput'); input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 160)}px`; $('charCount').textContent = `${input.value.length} / 12000`; }
async function processImage(file) {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Escolha uma imagem PNG, JPG ou WebP.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('A imagem precisa ter no máximo 5 MB.');
  const source = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Não foi possível ler a imagem.')); reader.readAsDataURL(file); });
  const image = await new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('Arquivo de imagem inválido.')); img.src = source; });
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}
async function chooseImage(file) {
  try {
    const data = await processImage(file); state.attachment = data;
    $('attachmentPreview').hidden = false; $('attachmentPreview').innerHTML = '';
    const img = document.createElement('img'); img.src = data; img.alt = 'Prévia da imagem anexada';
    const label = document.createElement('span'); label.textContent = 'Imagem pronta para envio';
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remover'; remove.addEventListener('click', clearAttachment);
    $('attachmentPreview').append(img, label, remove);
  } catch (error) { showToast(error.message); }
}
function clearAttachment() { state.attachment = null; $('imageInput').value = ''; $('attachmentPreview').hidden = true; $('attachmentPreview').replaceChildren(); }
function addMessage(role, text, image, imageOmitted = false) {
  const conversation = activeConversation();
  if (!conversation) return;
  conversation.messages.push({ role, text, image, imageOmitted, createdAt: Date.now() });
  if (role === 'user' && conversation.title === 'Nova conversa') conversation.title = (text || 'Imagem anexada').trim().slice(0, 42) || 'Imagem anexada';
  conversation.updatedAt = Date.now(); state.conversations.sort((a, b) => b.updatedAt - a.updatedAt); saveState(); render();
}
async function sendMessage() {
  if (state.sending) return;
  const text = $('messageInput').value.trim(); const image = state.attachment;
  if (!text && !image) return;
  if (!sessionStorage.getItem(ACCESS_KEY)) { openSettings(); $('accessStatus').textContent = 'Configure o código de acesso antes de enviar.'; return; }
  if (!activeConversation()) createConversation();
  const sentImage = image;
  $('messageInput').value = ''; resizeTextarea(); clearAttachment();
  addMessage('user', text, sentImage, false); setSending(true);
  const typing = document.createElement('article'); typing.className = 'message assistant'; typing.id = 'typingIndicator';
  typing.innerHTML = '<div class="message-avatar">J</div><div class="message-body"><div class="typing"><i></i><i></i><i></i></div></div>';
  $('messages').append(typing); $('messages').scrollTop = $('messages').scrollHeight;
  try {
    const history = activeConversation().messages.slice(-20).map((message) => {
      const content = [];
      if (message.text) content.push({ type: 'input_text', text: message.text });
      if (message.role === 'user' && message.image) content.push({ type: 'input_image', image_url: message.image });
      return { role: message.role, content: content.length ? content : [{ type: 'input_text', text: '[Imagem previamente enviada]' }] };
    });
    const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Jarvis-Access-Code': sessionStorage.getItem(ACCESS_KEY) }, body: JSON.stringify({ input: history }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Falha na solicitação (${response.status}).`);
    if (!result.reply) throw new Error('O servidor retornou uma resposta vazia.');
    addMessage('assistant', result.reply, null);
  } catch (error) {
    showToast(error.message || 'Não foi possível conectar ao servidor.');
    addMessage('assistant', `Não consegui concluir a solicitação. ${error.message || 'Verifique o servidor e tente novamente.'}`, null);
  } finally { $('typingIndicator')?.remove(); setSending(false); }
}
function searchHistory() {
  const query = prompt('Buscar em todas as conversas:'); if (!query) return;
  const needle = query.toLocaleLowerCase('pt-BR');
  const match = state.conversations.find((conversation) => conversation.messages.some((message) => (message.text || '').toLocaleLowerCase('pt-BR').includes(needle)) || (conversation.title || '').toLocaleLowerCase('pt-BR').includes(needle));
  if (!match) { showToast('Nenhum resultado encontrado.'); return; }
  state.activeId = match.id; saveState(); render(); closeSidebar(); showToast(`Conversa encontrada: ${match.title}`);
}
function clearCurrentConversation() {
  const conversation = activeConversation(); if (!conversation) { showToast('Não há conversa ativa para apagar.'); return; }
  if (!confirm('Apagar todas as mensagens desta conversa?')) return;
  conversation.messages = []; conversation.title = 'Nova conversa'; conversation.updatedAt = Date.now(); saveState(); render();
}

$('newChat').addEventListener('click', createConversation);
$('sendButton').addEventListener('click', sendMessage);
$('messageInput').addEventListener('input', resizeTextarea);
$('messageInput').addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } });
$('attachButton').addEventListener('click', () => $('imageInput').click());
$('imageInput').addEventListener('change', (event) => { if (event.target.files?.[0]) chooseImage(event.target.files[0]); });
$('searchMemory').addEventListener('click', searchHistory);
$('clearChat').addEventListener('click', clearCurrentConversation);
$('settingsTop').addEventListener('click', openSettings); $('settingsButton').addEventListener('click', openSettings); $('settingsButton2').addEventListener('click', openSettings);
$('closeSettings').addEventListener('click', closeSettings);
$('settingsModal').addEventListener('click', (event) => { if (event.target === $('settingsModal')) closeSettings(); });
$('saveAccess').addEventListener('click', () => {
  const code = $('accessCode').value.trim(); if (!code) { $('accessStatus').textContent = 'Digite o código de acesso.'; return; }
  sessionStorage.setItem(ACCESS_KEY, code); $('accessStatus').textContent = 'Código guardado apenas nesta sessão do navegador.'; closeSettings(); showToast('Código de acesso salvo nesta sessão.');
});
$('forgetAccess').addEventListener('click', () => { sessionStorage.removeItem(ACCESS_KEY); $('accessCode').value = ''; $('accessStatus').textContent = 'Código esquecido. Você precisará informá-lo novamente.'; showToast('Código removido desta sessão.'); });
$('menuButton').addEventListener('click', () => { $('sidebar').classList.add('open'); $('scrim').classList.add('show'); });
$('closeSidebar').addEventListener('click', closeSidebar); $('scrim').addEventListener('click', closeSidebar);
document.querySelectorAll('.quick-card').forEach((button) => button.addEventListener('click', () => { $('messageInput').value = button.dataset.prompt || ''; resizeTextarea(); $('messageInput').focus(); }));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeSettings(); closeSidebar(); } });

loadState(); render(); resizeTextarea();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
