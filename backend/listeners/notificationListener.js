const parcelEvents = require('../events/parcelEvents');

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Registers the parcel-booked event listener once when required at server startup.
 * Simulates an asynchronous 2-second SMS notification without blocking the HTTP response.
 */
parcelEvents.on('parcel-booked', async (payload) => {
  try {
    const { trackingId, destinationCity, customerEmail } = payload || {};
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | parcel=${trackingId} | dest=${destinationCity} | email=${customerEmail}`
    );

    await wait(2000);

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | parcel=${trackingId} | email=${customerEmail}`
    );
  } catch (err) {
    console.error(
      `[NOTIFY] error | ${new Date().toISOString()} | ${err.message}`
    );
  }
});
