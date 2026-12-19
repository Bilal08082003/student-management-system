import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'student-management' });
    const user = await User.findById(payload.sub);
    if (!user?.active) return res.status(401).json({ error: 'Account unavailable' });
    req.user = user;
    next();
  } catch { return res.status(401).json({ error: 'Invalid or expired session' }); }
}
export function allow(...roles) {
  return (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Insufficient permissions' });
}
