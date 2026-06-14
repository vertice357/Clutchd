const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../db');
const { authRequired } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(
      path.extname(file.originalname).toLowerCase()
    )) cb(null, true);
    else cb(new Error('Images only'));
  }
});

function withImages(posts, userId) {
  return posts.map(p => ({
    ...p,
    images: db.prepare('SELECT * FROM post_images WHERE post_id = ? ORDER BY order_index').all(p.id)
  }));
}

router.get('/feed', authRequired, (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const offset = (page - 1) * limit;

  const posts = db.prepare(`
    SELECT p.*, u.username, u.avatar,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.is_approved = 1 AND u.is_banned = 0
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(req.user.id, limit, offset);

  res.json({ posts: withImages(posts) });
});

router.post('/', authRequired, upload.array('images', 5), (req, res) => {
  const files = req.files || [];
  if (files.length === 0) return res.status(400).json({ error: 'At least 1 image required' });
  if (files.length > 5) return res.status(400).json({ error: 'Max 5 images' });

  const { description, sponsor_name, sponsor_url } = req.body;
  if (description && description.length > 280) {
    files.forEach(f => fs.unlink(f.path, () => {}));
    return res.status(400).json({ error: 'Description max 280 chars' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO posts (user_id, description, sponsor_name, sponsor_url) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, description || null, sponsor_name || null, sponsor_url || null);

    const postId = result.lastInsertRowid;
    const ins = db.prepare('INSERT INTO post_images (post_id, image_url, order_index) VALUES (?, ?, ?)');
    files.forEach((f, i) => ins.run(postId, `/uploads/${f.filename}`, i));

    const post = db.prepare(`
      SELECT p.*, u.username, u.avatar FROM posts p
      JOIN users u ON u.id = p.user_id WHERE p.id = ?
    `).get(postId);
    const images = db.prepare('SELECT * FROM post_images WHERE post_id = ? ORDER BY order_index').all(postId);

    res.json({ post: { ...post, images, like_count: 0, user_liked: 0 } });
  } catch (e) {
    files.forEach(f => fs.unlink(f.path, () => {}));
    res.status(500).json({ error: 'Failed to create post' });
  }
});

router.post('/:id/like', authRequired, (req, res) => {
  const postId = parseInt(req.params.id);
  const userId = req.user.id;
  const existing = db.prepare('SELECT id FROM likes WHERE user_id = ? AND post_id = ?').get(userId, postId);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(userId, postId);
  } else {
    try { db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(userId, postId); } catch {}
  }
  const { count } = db.prepare('SELECT COUNT(*) as count FROM likes WHERE post_id = ?').get(postId);
  res.json({ liked: !existing, like_count: count });
});

router.delete('/:id', authRequired, (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  if (post.user_id !== req.user.id && !req.user.is_admin) return res.status(403).json({ error: 'Forbidden' });

  const images = db.prepare('SELECT image_url FROM post_images WHERE post_id = ?').all(post.id);
  images.forEach(img => fs.unlink(path.join(__dirname, '..', img.image_url), () => {}));
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  res.json({ success: true });
});

router.get('/:id', authRequired, (req, res) => {
  const post = db.prepare(`
    SELECT p.*, u.username, u.avatar,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.id = ? AND p.is_approved = 1
  `).get(req.user.id, req.params.id);
  if (!post) return res.status(404).json({ error: 'Not found' });
  const images = db.prepare('SELECT * FROM post_images WHERE post_id = ? ORDER BY order_index').all(post.id);
  res.json({ post: { ...post, images } });
});

module.exports = router;
