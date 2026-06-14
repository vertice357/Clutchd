const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { db } = require('../db');
const { adminRequired } = require('../middleware/auth');

router.get('/stats', adminRequired, (req, res) => {
  res.json({
    total_users: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
    total_posts: db.prepare('SELECT COUNT(*) as c FROM posts').get().c,
    total_likes: db.prepare('SELECT COUNT(*) as c FROM likes').get().c,
    banned_users: db.prepare('SELECT COUNT(*) as c FROM users WHERE is_banned = 1').get().c,
    hidden_posts: db.prepare('SELECT COUNT(*) as c FROM posts WHERE is_approved = 0').get().c,
  });
});

router.get('/users', adminRequired, (req, res) => {
  const { page = 1, search = '' } = req.query;
  const q = `%${search}%`;
  const limit = 20;
  const offset = (page - 1) * limit;

  const users = db.prepare(`
    SELECT id, username, email, avatar, is_admin, is_banned, created_at,
      (SELECT COUNT(*) FROM posts WHERE user_id = users.id) as post_count
    FROM users WHERE username LIKE ? OR email LIKE ?
    ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).all(q, q, limit, offset);

  const total = db.prepare('SELECT COUNT(*) as c FROM users WHERE username LIKE ? OR email LIKE ?').get(q, q).c;
  res.json({ users, total });
});

router.put('/users/:id/ban', adminRequired, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (user.is_admin) return res.status(400).json({ error: 'Cannot ban admin' });
  const newVal = user.is_banned ? 0 : 1;
  db.prepare('UPDATE users SET is_banned = ? WHERE id = ?').run(newVal, user.id);
  res.json({ is_banned: !!newVal });
});

router.put('/users/:id/admin', adminRequired, (req, res) => {
  db.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.get('/posts', adminRequired, (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;

  const posts = db.prepare(`
    SELECT p.*, u.username,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count
    FROM posts p JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC LIMIT ? OFFSET ?
  `).all(limit, offset);

  const withImages = posts.map(p => ({
    ...p,
    images: db.prepare('SELECT * FROM post_images WHERE post_id = ? ORDER BY order_index').all(p.id)
  }));

  const total = db.prepare('SELECT COUNT(*) as c FROM posts').get().c;
  res.json({ posts: withImages, total });
});

router.put('/posts/:id/approve', adminRequired, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  const newVal = post.is_approved ? 0 : 1;
  db.prepare('UPDATE posts SET is_approved = ? WHERE id = ?').run(newVal, post.id);
  res.json({ is_approved: !!newVal });
});

router.delete('/posts/:id', adminRequired, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  const images = db.prepare('SELECT image_url FROM post_images WHERE post_id = ?').all(post.id);
  images.forEach(img => fs.unlink(path.join(__dirname, '..', img.image_url), () => {}));
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  res.json({ success: true });
});

module.exports = router;
