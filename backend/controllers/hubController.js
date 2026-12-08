const Hub = require('../models/Hub');
const { cache, HUBS_CACHE_KEY } = require('../utils/cache');

// GET /api/v1/hubs  (public) - cached with node-cache for 60 s
// X-Cache: MISS -> data came from MongoDB, HIT -> data came from the cache
async function getHubs(req, res) {
  const cachedHubs = cache.get(HUBS_CACHE_KEY);
  if (cachedHubs) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, count: cachedHubs.length, hubs: cachedHubs });
  }

  const hubs = await Hub.find().sort({ name: 1 }).lean();
  cache.set(HUBS_CACHE_KEY, hubs);

  res.set('X-Cache', 'MISS');
  res.status(200).json({ success: true, count: hubs.length, hubs });
}

// PATCH /api/v1/hubs/:id  (agent) - toggles isOperational and invalidates the hubs cache
async function toggleHub(req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();

  cache.del(HUBS_CACHE_KEY); // next GET /hubs will be a MISS and read fresh data

  res.status(200).json({
    success: true,
    message: `Hub is now ${hub.isOperational ? 'operational' : 'not operational'}`,
    hub,
  });
}

module.exports = { getHubs, toggleHub };
