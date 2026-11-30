const express = require('express');
const router = express.Router();
const {
  generateFee,
  getAllFees,
  getMyFees,
  payFee
} = require('../controllers/feeController');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(protect, authorize('admin'), getAllFees)
  .post(protect, authorize('admin'), generateFee);

router.get('/my-fees', protect, authorize('student'), getMyFees);
router.put('/:id/pay', protect, authorize('admin'), payFee);

module.exports = router;
