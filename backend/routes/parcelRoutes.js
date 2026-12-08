const express = require('express');
const {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.post('/', authGuard, authorize('customer'), validateParcel, createParcel); // customer
router.get('/my', authGuard, authorize('customer'), getMyParcels); // customer
router.patch('/:id/cancel', authGuard, cancelParcel); // owner only (checked in controller)
router.patch('/:id/status', authGuard, authorize('agent'), updateParcelStatus); // agent

module.exports = router;
