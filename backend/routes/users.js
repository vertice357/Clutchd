const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../db');
const { authRequired } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '../uploads');
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase()))
      cb(null, true);
    else cb(new Error('Images only'));
  }
});

router.get('/:username', authRequired, (req, res) => {
  const user = db.prepare(`
    SELECT id, username, avatar, bio, created_at,
      (SELECT COUNT(*) FROM posts WHERE user_id = users.id AND is_approved = 1) as post_count,
      (SELECT COUNT(*) FROM follows WHERE following_id = users.id) as follower_count,
      (SELECT COUNT(*) FROM follows WHERE follower_id = users.id) as following_count,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ? AND following_id = users.id) as is_following
    FROM users WHERE username = ? AND is_banned = 0
  `).get(req.user.id, req.params.username);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 12;
  const offset = (page - 1) * limit;

  const posts = db.prepare(`
    SELECT p.*,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
      (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as user_liked
    FROM posts p WHERE p.user_id = ? AND p.is_approved = 1
    ORDER BY p.created_at DESC LIMIT ? OFFSET ?
  `).all(req.user.id, user.id, limit, offset);

  const postsWithImages = posts.map(p => ({
    ...p,
    images: db.prepare('SELECT * FROM post_images WHERE post_id = ? ORDER BY order_index').all(p.id)
  }));

  res.json({ user, posts: postsWithImages });
});

router.put('/me/profile', authRequired, avatarUpload.single('avatar'), (req, res) => {
  const { bio } = req.body;
  if (bio !== undefined && bio.length > 150) return res.status(400).json({ error: 'Bio max 150 chars' });

  let avatar = req.user.avatar;
  if (req.file) {
    if (avatar) fs.unlink(path.join(__dirname, '..', avatar), () => {});
    avatar = `/uploads/${req.file.filename}`;
  }

  db.prepare('UPDATE users SET avatar = ?, bio = ? WHERE id = ?')
    .run(avatar, bio ?? req.user.bio, req.user.id);

  const updated = db.prepare('SELECT id, username, email, avatar, bio, is_admin FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: updated });
});

router.post('/:username/follow', authRequired, (req, res) => {
  const target = db.prepare('SELECT id FROM users WHERE username = ?').get(req.params.username);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Cannot follow yourself' });

  const existing = db.prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, target.id);
  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, target.id);
    res.json({ following: false });
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, target.id);
    res.json({ following: true });
  }
});

module.exports = router;
