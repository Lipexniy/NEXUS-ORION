const test = require('node:test');
const assert = require('node:assert/strict');
const FlockCore = require('./flockCore');

const CREATOR = {
  id: 'usr_c',
  username: 'cane_wyizard',
  displayName: 'Criador',
  email: 'fellipealvesdossantosreidelas@gmail.com',
  emailVerified: true,
  role: 'creator',
  verified: true,
};
const USER_1 = { id: 'usr_1', username: 'user_one', displayName: 'User One', email: 'u1@example.com', role: 'member' };
const USER_2 = { id: 'usr_2', username: 'user_two', displayName: 'User Two', email: 'u2@example.com', role: 'member' };

test('FlockCore validates TikTok URLs and creates posts with reactions/comments', () => {
  assert.equal(FlockCore.parseOfficialTikTokUrl('https://bad.example.com/v/1').ok, false);
  const tt = FlockCore.parseOfficialTikTokUrl('https://www.tiktok.com/@creator/video/7400000000000000001');
  assert.equal(tt.ok, true);
  assert.equal(tt.videoId, '7400000000000000001');

  const store = FlockCore.readFlockStore('/tmp/nonexistent-flock-test.json');
  const post = FlockCore.createPost(store, USER_1, {
    text: 'Novo som no ecossistema',
    mediaType: 'tiktok',
    mediaUrl: tt.url,
  });

  const l1 = FlockCore.toggleLike(store, USER_2, post.id);
  assert.equal(l1.liked, true);
  assert.equal(l1.likesCount, 1);
  const l2 = FlockCore.toggleLike(store, USER_2, post.id);
  assert.equal(l2.liked, false);
  assert.equal(l2.likesCount, 0);

  FlockCore.addComment(store, USER_2, post.id, 'Ficou excelente!');
  assert.equal(post.comments.length, 1);
});

test('FlockCore blocks hide blocked authors and restricts moderation to Creator', () => {
  const store = FlockCore.readFlockStore('/tmp/nonexistent-flock-test.json');
  const post = FlockCore.createPost(store, USER_2, { text: 'Post de teste' });
  FlockCore.reportPost(store, USER_1, post.id, 'Spam');
  assert.equal(store.reports.length, 1);

  assert.throws(() => FlockCore.moderatePost(store, USER_1, post.id, 'remove'), /Acesso negado/i);

  FlockCore.toggleBlock(store, USER_1, USER_2.id);
  const feedBlocked = FlockCore.getFeed(store, { users: [CREATOR, USER_1, USER_2] }, USER_1);
  assert.equal(feedBlocked.length, 0);

  FlockCore.moderatePost(store, CREATOR, post.id, 'remove');
  assert.equal(store.posts.length, 0);
  assert.equal(store.reports[0].status, 'resolved');
});
