const EventEmitter = require('events');

// Custom event emitter for parcel-related background work
class ParcelEvents extends EventEmitter {}

// Export ONE shared instance so the controller (emitter) and listeners use the same object
const parcelEvents = new ParcelEvents();

module.exports = parcelEvents;
