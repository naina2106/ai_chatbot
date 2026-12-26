const store = require('../services/store');
const cacheService = require('../services/cacheService');
const { getDbMode } = require('../config/db');
const env = require('../config/env');

async function getAnalytics(req, res, next) {
  try {
    const dashboard = await store.getAdminDashboardData();
    return res.json({
      ...dashboard,
      system: {
        dbMode: getDbMode(),
        activeAiProvider: env.resolveActiveProvider(),
        cache: cacheService.stats(),
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function clearCache(req, res) {
  cacheService.clear();
  return res.json({ success: true, cache: cacheService.stats() });
}

module.exports = {
  getAnalytics,
  clearCache,
};
