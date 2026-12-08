const mongoose = require('mongoose');

const PARCEL_STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
const SERVICE_TYPES = ['standard', 'express'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required'],
      unique: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [30, 'Weight cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: { values: SERVICE_TYPES, message: 'Service type must be standard or express' },
      default: 'standard',
    },
    charge: {
      type: Number,
      min: [0, 'Charge cannot be negative'],
    },
    status: {
      type: String,
      enum: { values: PARCEL_STATUSES, message: 'Invalid parcel status' },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Compound index: speeds up "my parcels, newest first" queries
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema);
module.exports.PARCEL_STATUSES = PARCEL_STATUSES;
module.exports.SERVICE_TYPES = SERVICE_TYPES;
