const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

/**
 * Computes parcel booking charge on the server:
 * base = 50 + 20 * weightKg; express = base * 1.5; rounded to nearest rupee.
 */
function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

/**
 * Generates a unique tracking ID in the format SP-<timestamp>-<random4>.
 */
function generateTrackingId() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `SP-${Date.now()}-${randomDigits}`;
}

/**
 * POST /api/v1/parcels
 * Customer-only: validates origin hub, calculates charge server-side, saves parcel,
 * emits parcel-booked event asynchronously, and returns 201 immediately.
 */
async function bookParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required',
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is currently not operational',
      });
    }

    const chosenService = serviceType || 'standard';
    const charge = calculateCharge(weightKg, chosenService);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType: chosenService,
      charge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Emit event asynchronously; API returns 201 without waiting for notification
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown',
    });

    return res.status(201).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 * Customer-only: returns logged-in customer's parcels sorted newest first, with hub details.
 */
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only: cancels a parcel if it belongs to the user and status is 'booked'.
 */
async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel with status '${parcel.status}'. Only 'booked' parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only: advances parcel strictly one step forward along STATUS_FLOW.
 */
async function updateParcelStatus(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    if (currentIndex === -1) {
      return res.status(400).json({
        success: false,
        message: `Parcel in status '${parcel.status}' cannot be updated`,
      });
    }

    const { status: nextStatus } = req.body;
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);

    if (!nextStatus || nextIndex !== currentIndex + 1) {
      const expectedNext = STATUS_FLOW[currentIndex + 1];
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition from '${parcel.status}' to '${nextStatus}'. Next allowed status is '${expectedNext}'.`
          : `Parcel is already '${parcel.status}' and cannot move further.`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/track/:trackingId
 * Public: looks up parcel tracking status and route details by trackingId.
 */
async function trackParcelByTrackingId(req, res, next) {
  try {
    const trackingId = String(req.params.trackingId || '').trim();
    const parcel = await Parcel.findOne({ trackingId })
      .populate('originHubId', 'name city pincode')
      .lean();

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: `No parcel found with tracking ID '${trackingId}'`,
      });
    }

    return res.status(200).json({
      success: true,
      parcel: {
        trackingId: parcel.trackingId,
        originHub: parcel.originHubId,
        destinationCity: parcel.destinationCity,
        weightKg: parcel.weightKg,
        serviceType: parcel.serviceType,
        charge: parcel.charge,
        status: parcel.status,
        createdAt: parcel.createdAt,
        updatedAt: parcel.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels
 * Agent-only: lists all parcels sorted newest first for status management.
 */
async function getAllParcels(req, res, next) {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
  trackParcelByTrackingId,
  getAllParcels,
};
