const jwt = require('jsonwebtoken');
const { db } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'clutchd-dev-secret-change-in-prod';

function authRequired(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    const payload = jwt.verify(header.split(' ')[1], JWT_SECRET);
    const user = db.prepare(
      'SELECT id, username, email, avatar, bio, is_admin, is_banned FROM users WHERE id = ?'
    ).get(payload.userId);
    if (!user || user.is_banned) return res.status(401).json({ error: 'Unauthorized' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

function adminRequired(req, res, next) {
  authRequired(req, res, () => {
    if (!req.user.is_admin) return res.status(403).json({ error: 'Admin only' });
    next();
  });
}

module.exports = { authRequired, adminRequired, JWT_SECRET };
