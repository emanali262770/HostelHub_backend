const express = require('express');
const router = express.Router();
const {
  checkInVisitor,
  getVisitors,
  checkOutVisitor
} = require('../controllers/visitorController');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(protect, authorize('admin'), getVisitors)
  .post(protect, authorize('admin'), checkInVisitor);

router.put('/:id/checkout', protect, authorize('admin'), checkOutVisitor);

module.exports = router;
