const express = require('express');
const {
  bookParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
  trackParcelByTrackingId,
  getAllParcels,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.get('/track/:trackingId', trackParcelByTrackingId);
router.get('/', authGuard, authorize('agent'), getAllParcels);
router.post('/', authGuard, authorize('customer'), validateParcel, bookParcel);
router.get('/my', authGuard, authorize('customer'), getMyParcels);
router.patch('/:id/cancel', authGuard, cancelParcel);
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus);

module.exports = router;
