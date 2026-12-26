const bcrypt = require('bcryptjs');
const store = require('../services/store');
const { signToken } = require('../middleware/auth');

async function register(req, res, next) {
  try {
    const { name, email, password } = req.validatedBody;
    const existing = await store.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await store.createUser({ name, email, passwordHash, role: 'user' });
    const safeUser = store.sanitizeUser(user);
    const token = signToken(safeUser);

    await store.logAnalyticsEvent({ userId: safeUser.id, eventType: 'signup' });

    return res.status(201).json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.validatedBody;
    const user = await store.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const updated = await store.updateUser(user.id, { lastLoginAt: new Date() });
    const safeUser = store.sanitizeUser(updated || user);
    const token = signToken(safeUser);

    await store.logAnalyticsEvent({ userId: safeUser.id, eventType: 'login' });

    return res.json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.json({ user: req.user });
}

module.exports = { register, login, me };
