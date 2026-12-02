const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const Accounts = require('./accountsCore');

const ROOT_DIR = path.resolve(__dirname, '..');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

function getFlockStorePath() {
  if (process.env.NEXUS_FLOCK_FILE) return process.env.NEXUS_FLOCK_FILE;
  const dir = IS_SERVERLESS ? path.join(os.tmpdir(), 'nexus-orion-data') : path.join(ROOT_DIR, '.data');
  return path.join(dir, 'nexus-flock.json');
}

function defaultFlockStore() {
  return {
    posts: [],    // { id, authorId, text, mediaType: 'none'|'soundcloud'|'tiktok', mediaUrl, mediaMeta, likes: [], comments: [], createdAt }
    follows: [],  // { followerId, targetId, at }
    blocks: [],   // { userId, blockedId, at }
    reports: [],  // { id, postId, reporterId, reason, status: 'pending'|'resolved'|'dismissed', resolvedBy, at }
    connections: {}, // userId -> { tiktok: { openId, displayName, connectedAt, tokenEnc } }
  };
}

function readFlockStore(filePath = getFlockStorePath()) {
  try {
    if (!fs.existsSync(filePath)) return defaultFlockStore();
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const base = defaultFlockStore();
    return {
      posts: Array.isArray(parsed?.posts) ? parsed.posts : base.posts,
      follows: Array.isArray(parsed?.follows) ? parsed.follows : base.follows,
      blocks: Array.isArray(parsed?.blocks) ? parsed.blocks : base.blocks,
      reports: Array.isArray(parsed?.reports) ? parsed.reports : base.reports,
      connections: parsed?.connections && typeof parsed.connections === 'object' ? parsed.connections : base.connections,
    };
  } catch {
    return defaultFlockStore();
  }
}

function writeFlockStore(store, filePath = getFlockStorePath()) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function parseOfficialTikTokUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return { ok: false, error: 'Informe uma URL válida do TikTok.' };
  }
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    return { ok: false, error: 'Protocolo inválido.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!['www.tiktok.com', 'tiktok.com', 'm.tiktok.com'].includes(host)) {
    return { ok: false, error: 'Use apenas links oficiais de tiktok.com.' };
  }
  const match = /\/video\/(\d{6,30})/.exec(parsed.pathname);
  return {
    ok: true,
    url: `https://www.tiktok.com${parsed.pathname}`,
    videoId: match ? match[1] : null,
  };
}

function createPost(store, user, payload = {}) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const text = Accounts.sanitizeMultilineText(payload.text || '', 600);
  const mediaType = ['soundcloud', 'tiktok'].includes(payload.mediaType) ? payload.mediaType : 'none';
  let mediaUrl = '';
  let mediaMeta = null;

  if (mediaType === 'tiktok') {
    const tt = parseOfficialTikTokUrl(payload.mediaUrl);
    if (!tt.ok) throw new Error(tt.error);
    mediaUrl = tt.url;
    mediaMeta = {
      videoId: tt.videoId,
      title: Accounts.sanitizeText(payload.mediaTitle || 'Vídeo TikTok', 120),
      author: Accounts.sanitizeText(payload.mediaAuthor || '', 80),
      thumbnailUrl: /^https:\/\//i.test(String(payload.mediaThumb || '')) ? String(payload.mediaThumb).slice(0, 500) : '',
    };
  } else if (mediaType === 'soundcloud') {
    let scUrl;
    try {
      const u = new URL(String(payload.mediaUrl || '').trim());
      if (!['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com'].includes(u.hostname.toLowerCase())) {
        throw new Error('Link inválido');
      }
      scUrl = `https://soundcloud.com${u.pathname.replace(/\/+$/, '')}`;
    } catch {
      throw new Error('Informe um link oficial do SoundCloud.');
    }
    mediaUrl = scUrl;
    mediaMeta = {
      title: Accounts.sanitizeText(payload.mediaTitle || 'Faixa SoundCloud', 120),
      author: Accounts.sanitizeText(payload.mediaAuthor || '', 80),
    };
  }

  if (text.length < 2 && mediaType === 'none') {
    throw new Error('Escreva uma publicação ou anexe uma faixa SoundCloud / vídeo TikTok.');
  }

  const post = {
    id: `flk_${crypto.randomBytes(6).toString('hex')}`,
    authorId: user.id,
    text,
    mediaType,
    mediaUrl,
    mediaMeta,
    likes: [],
    comments: [],
    createdAt: Date.now(),
  };

  store.posts.unshift(post);
  store.posts = store.posts.slice(0, 250);
  return post;
}

function toggleLike(store, user, postId) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const post = store.posts.find((p) => p.id === postId);
  if (!post) throw new Error('Publicação não encontrada.');
  if (!Array.isArray(post.likes)) post.likes = [];
  const idx = post.likes.indexOf(user.id);
  let liked = false;
  if (idx >= 0) {
    post.likes.splice(idx, 1);
  } else {
    post.likes.push(user.id);
    liked = true;
  }
  return { post, liked, likesCount: post.likes.length };
}

function addComment(store, user, postId, rawText) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const post = store.posts.find((p) => p.id === postId);
  if (!post) throw new Error('Publicação não encontrada.');
  const text = Accounts.sanitizeMultilineText(rawText || '', 300);
  if (text.length < 1) throw new Error('Comentário vazio.');
  if (!Array.isArray(post.comments)) post.comments = [];
  const comment = {
    id: `cmt_${crypto.randomBytes(5).toString('hex')}`,
    authorId: user.id,
    text,
    createdAt: Date.now(),
  };
  post.comments.push(comment);
  post.comments = post.comments.slice(-60);
  return comment;
}

function toggleFollow(store, user, targetUserId) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  if (!targetUserId || targetUserId === user.id) {
    throw new Error('Não é possível seguir a si mesmo.');
  }
  const idx = store.follows.findIndex((f) => f.followerId === user.id && f.targetId === targetUserId);
  if (idx >= 0) {
    store.follows.splice(idx, 1);
    return { following: false };
  }
  store.follows.push({ followerId: user.id, targetId: targetUserId, at: Date.now() });
  return { following: true };
}

function toggleBlock(store, user, blockedId) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  if (!blockedId || blockedId === user.id) throw new Error('Alvo de bloqueio inválido.');
  const idx = store.blocks.findIndex((b) => b.userId === user.id && b.blockedId === blockedId);
  if (idx >= 0) {
    store.blocks.splice(idx, 1);
    return { blocked: false };
  }
  store.blocks.push({ userId: user.id, blockedId, at: Date.now() });
  return { blocked: true };
}

function reportPost(store, user, postId, reason) {
  if (!user || !user.id) throw new Error('Autenticação necessária.');
  const post = store.posts.find((p) => p.id === postId);
  if (!post) throw new Error('Publicação não encontrada.');
  const cleanReason = Accounts.sanitizeText(reason || 'Conteúdo impróprio', 200);
  const existing = store.reports.find((r) => r.postId === postId && r.reporterId === user.id && r.status === 'pending');
  if (existing) throw new Error('Você já enviou uma denúncia para esta publicação.');
  const rep = {
    id: `rep_${crypto.randomBytes(5).toString('hex')}`,
    postId,
    reporterId: user.id,
    reason: cleanReason,
    status: 'pending',
    resolvedBy: null,
    at: Date.now(),
  };
  store.reports.unshift(rep);
  store.reports = store.reports.slice(0, 120);
  return rep;
}

function moderatePost(store, actorUser, postId, decision = 'remove') {
  if (!Accounts.isVerifiedCreatorUser(actorUser)) {
    throw new Error('Acesso negado: moderação restrita ao Criador verificado.');
  }
  const postIdx = store.posts.findIndex((p) => p.id === postId);
  if (decision === 'remove' && postIdx >= 0) {
    store.posts.splice(postIdx, 1);
  }
  store.reports.forEach((r) => {
    if (r.postId === postId && r.status === 'pending') {
      r.status = decision === 'dismiss' ? 'dismissed' : 'resolved';
      r.resolvedBy = actorUser.username;
    }
  });
  return { ok: true };
}

function getFeed(store, accountsStore, viewerUser, options = {}) {
  const usersById = new Map((accountsStore?.users || []).map((u) => [u.id, Accounts.toPublicProfile(u)]));
  const viewerId = viewerUser?.id || null;
  const blockedSet = new Set(
    viewerId ? store.blocks.filter((b) => b.userId === viewerId).map((b) => b.blockedId) : [],
  );
  const followingSet = new Set(
    viewerId ? store.follows.filter((f) => f.followerId === viewerId).map((f) => f.targetId) : [],
  );
  const filter = options.filter || 'all';
  const query = String(options.q || '').trim().toLowerCase();

  return store.posts
    .filter((p) => !blockedSet.has(p.authorId))
    .filter((p) => {
      if (filter === 'following') return followingSet.has(p.authorId) || p.authorId === viewerId;
      if (filter === 'music') return p.mediaType === 'soundcloud';
      if (filter === 'tiktok') return p.mediaType === 'tiktok';
      return true;
    })
    .filter((p) => {
      if (!query) return true;
      const author = usersById.get(p.authorId);
      return p.text.toLowerCase().includes(query)
        || String(author?.username || '').toLowerCase().includes(query)
        || String(author?.displayName || '').toLowerCase().includes(query);
    })
    .slice(0, 60)
    .map((p) => {
      const author = usersById.get(p.authorId) || {
        id: p.authorId,
        username: 'membro',
        displayName: 'Membro NEXUS',
        avatar: null,
        verified: false,
        isCreator: false,
      };
      return {
        id: p.id,
        text: p.text,
        mediaType: p.mediaType,
        mediaUrl: p.mediaUrl,
        mediaMeta: p.mediaMeta,
        createdAt: p.createdAt,
        author,
        isFollowingAuthor: followingSet.has(p.authorId),
        canDelete: Boolean(viewerUser && (viewerUser.id === p.authorId || Accounts.isVerifiedCreatorUser(viewerUser))),
        likedByMe: Boolean(viewerId && (p.likes || []).includes(viewerId)),
        likesCount: (p.likes || []).length,
        comments: (p.comments || []).map((c) => {
          const cAuthor = usersById.get(c.authorId);
          return {
            id: c.id,
            text: c.text,
            createdAt: c.createdAt,
            authorUsername: cAuthor?.username || 'membro',
            authorDisplayName: cAuthor?.displayName || 'Membro',
            authorVerified: Boolean(cAuthor?.verified),
            authorIsCreator: Boolean(cAuthor?.isCreator),
          };
        }),
      };
    });
}

module.exports = {
  getFlockStorePath,
  readFlockStore,
  writeFlockStore,
  parseOfficialTikTokUrl,
  createPost,
  toggleLike,
  addComment,
  toggleFollow,
  toggleBlock,
  reportPost,
  moderatePost,
  getFeed,
};
