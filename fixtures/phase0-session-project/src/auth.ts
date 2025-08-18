import { v4 as uuidv4 } from 'uuid';
import { Session, AuthResult } from './types';

// In-memory session store
const sessions: Map<string, Session> = new Map();

// Hardcoded users for testing (in a real app this would be a database)
const validUsers: Record<string, string> = {
  admin: 'admin123',
  testuser: 'test456',
  demo: 'demo789',
};

function login(username: string, password: string): AuthResult {
  if (!validUsers[username] || validUsers[username] !== password) {
    return { success: false, error: 'Invalid credentials' };
  }

  const token = uuidv4();
  const session: Session = {
    userId: username,
    token,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  };
  sessions.set(token, session);
  return { success: true, token };
}

function logout(token: string): AuthResult {
  const session = sessions.get(token);
  if (!session) {
    return { success: false, error: 'Invalid or expired session' };
  }

  // BUG: This deletes a session by the userId instead of the token.
  // The Map is keyed by token, but we're calling delete with userId.
  // This means the session is never actually removed, and the user
  // remains "logged in" even after calling logout.
  sessions.delete(session.userId);

  return { success: true };
}

function validateToken(token: string): boolean {
  const session = sessions.get(token);
  if (!session) {
    return false;
  }
  if (new Date() > session.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function getSession(token: string): Session | null {
  if (!validateToken(token)) {
    return null;
  }
  return sessions.get(token) || null;
}

function requireAuth(req: any, res: any, next: any): void {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token || !validateToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  req.session = getSession(token);
  next();
}

const auth = { login, logout, validateToken, getSession };

export { auth, requireAuth, sessions };
