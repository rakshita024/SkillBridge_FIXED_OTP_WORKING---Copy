function decodeUserId(token, db) {
  if (!token) return '';
  
  // 1. Try direct match with user id (e.g. 'usr-1', 'usr-10')
  let user = db.get('users').find({ id: token }).value();
  if (user) return user.id;

  // 2. Try decoding base64 token ('usr-123:timestamp')
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    if (decoded.includes(':')) {
      const parts = decoded.split(':');
      const candidateId = parts[0];
      const found = db.get('users').find({ id: candidateId }).value();
      if (found) return found.id;
    }
  } catch (e) {}

  return token;
}

function authMiddleware(db) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    }

    const token = authHeader.split(' ')[1];
    const userId = decodeUserId(token, db);

    const user = db.get('users').find({ id: userId }).value();
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: User not found' });
    }

    if (user.role !== 'admin' && (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated' || user.accountStatus === 'rejected')) {
      return res.status(403).json({
        error: `Account Access Restricted: Your account status is currently '${user.accountStatus}'. ${user.statusReason ? `Reason: ${user.statusReason}` : 'Please contact platform administrator.'}`
      });
    }

    req.user = user;
    next();
  };
}

function optionalAuthMiddleware(db) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const userId = decodeUserId(token, db);
      const user = db.get('users').find({ id: userId }).value();
      if (user) {
        req.user = user;
      }
    }
    next();
  };
}

module.exports = { authMiddleware, optionalAuthMiddleware };
