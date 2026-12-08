const Hub = require('../models/Hub');

// GET /api/v1/hubs  (public)
async function getHubs(req, res) {
  const hubs = await Hub.find().sort({ name: 1 });
  res.status(200).json({ success: true, count: hubs.length, hubs });
}

// PATCH /api/v1/hubs/:id  (agent) - toggles isOperational
async function toggleHub(req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();

  res.status(200).json({
    success: true,
    message: `Hub is now ${hub.isOperational ? 'operational' : 'not operational'}`,
    hub,
  });
}

module.exports = { getHubs, toggleHub };
