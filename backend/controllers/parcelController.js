const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const calculateCharge = require('../utils/calculateCharge');
const parcelEvents = require('../events/parcelEvents');

// Allowed forward-only status flow
const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

// e.g. SP1765181234567482 -> "SP" + timestamp + 3 random digits
function generateTrackingId() {
  const random = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${random}`;
}

// POST /api/v1/parcels  (customer)
async function createParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId) {
    return res.status(400).json({ success: false, message: 'Origin hub is required' });
  }

  const hub = await Hub.findById(originHubId); // invalid ObjectId -> CastError -> 400
  if (!hub) {
    return res.status(400).json({ success: false, message: 'Origin hub not found' });
  }
  if (!hub.isOperational) {
    return res.status(400).json({ success: false, message: `${hub.name} is not operational right now` });
  }

  // Charge is always computed on the server; any "charge" sent by the client is ignored
  const charge = calculateCharge(weightKg, serviceType);

  const parcel = await Parcel.create({
    trackingId: generateTrackingId(),
    customerId: req.user.id,
    originHubId: hub._id,
    destinationCity,
    weightKg,
    serviceType,
    charge,
  });

  // Background work: emit an event and respond immediately - the 201 does NOT wait for the SMS
  const customer = await Customer.findById(req.user.id).select('email');
  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer ? customer.email : 'unknown',
  });

  res.status(201).json({ success: true, message: 'Parcel booked successfully', parcel });
}

// GET /api/v1/parcels/my  (customer) - newest first, with origin hub name and city
async function getMyParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');

  res.status(200).json({ success: true, count: parcels.length, parcels });
}

// PATCH /api/v1/parcels/:id/cancel  (owner only) - only allowed while "booked"
async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Forbidden: you can only cancel your own parcels' });
  }

  if (parcel.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Only booked parcels can be cancelled (current status: ${parcel.status})`,
    });
  }

  parcel.status = 'cancelled';
  await parcel.save();
  await parcel.populate('originHubId', 'name city');

  res.status(200).json({ success: true, message: 'Parcel cancelled', parcel });
}

// PATCH /api/v1/parcels/:id/status  (agent) - body { status }, forward one step only
async function updateParcelStatus(req, res) {
  const { status } = req.body || {};
  if (!status) {
    return res.status(400).json({ success: false, message: 'status is required in the request body' });
  }

  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }

  const expected = NEXT_STATUS[parcel.status];
  if (!expected) {
    return res.status(400).json({
      success: false,
      message: `Parcel is already ${parcel.status}; its status can no longer change`,
    });
  }

  if (status !== expected) {
    return res.status(400).json({
      success: false,
      message: `Invalid status change: ${parcel.status} can only move to ${expected}`,
    });
  }

  parcel.status = status;
  await parcel.save();
  await parcel.populate('originHubId', 'name city');

  res.status(200).json({ success: true, message: `Parcel moved to ${status}`, parcel });
}

module.exports = { createParcel, getMyParcels, cancelParcel, updateParcelStatus };
