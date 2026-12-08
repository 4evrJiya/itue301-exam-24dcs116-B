const parcelEvents = require('../events/parcelEvents');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending a booking SMS (takes 2 seconds) without blocking the HTTP response
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} - sending SMS for ${trackingId} to ${email}`);
    await wait(2000); // pretend to call an SMS gateway
    console.log(
      `[NOTIFY] done  ${new Date().toISOString()} - SMS sent: parcel ${trackingId} to ${destinationCity} is booked`
    );
  } catch (err) {
    // The listener handles its own errors so a failed SMS never crashes the server
    console.error(`[NOTIFY] failed ${new Date().toISOString()} - ${err.message}`);
  }
});
