const express = require('express');
const router = express.Router();
const { assignRoom, checkoutStudent } = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');

// Dedicated /api/allocations routes as requested in frontend flow
router.put('/assign', protect, authorize('admin'), assignRoom);
router.put('/checkout/:studentId', protect, authorize('admin'), checkoutStudent);

module.exports = router;
