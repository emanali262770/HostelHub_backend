const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getComplaints,
  getMyComplaints,
  updateComplaintStatus
} = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/')
  .get(protect, authorize('admin'), getComplaints)
  .post(protect, authorize('student'), createComplaint);

router.get('/my-complaints', protect, authorize('student'), getMyComplaints);
router.put('/:id/status', protect, authorize('admin'), updateComplaintStatus);

module.exports = router;
