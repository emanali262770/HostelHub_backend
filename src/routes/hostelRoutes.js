const express = require('express');
const router = express.Router();
const { getHostelInfo, updateHostelInfo } = require('../controllers/hostelController');
const { protect, authorize } = require('../middleware/auth');

router
  .route('/info')
  .get(getHostelInfo)
  .put(protect, authorize('admin'), updateHostelInfo);

module.exports = router;
