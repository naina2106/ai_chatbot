const store = require('../services/store');

async function getPreferences(req, res) {
  return res.json({ preferences: req.user.preferences });
}

async function updatePreferences(req, res, next) {
  try {
    const updated = await store.updateUserPreferences(req.user.id, req.validatedBody);
    if (!updated) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const safeUser = store.sanitizeUser(updated);
    return res.json({ user: safeUser, preferences: safeUser.preferences });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPreferences,
  updatePreferences,
};
