const express = require('express');
const router = express.Router();
const {
  getStudents,
  getStudentById,
  getMyProfile,
  createStudent,
  updateStudent,
  deleteStudent,
  assignRoom,
  checkoutStudent
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');

// Student Portal: Logged-in student's own profile & room details (roommates etc.)
router.get('/me', protect, authorize('student'), getMyProfile);
router.put('/change-password', protect, require('../controllers/authController').changePassword);

router
  .route('/')
  .get(protect, authorize('admin'), getStudents)
  .post(protect, authorize('admin'), createStudent);

// Room allocation / checkout helpers
router.put('/assign', protect, authorize('admin'), assignRoom);
router.put('/checkout/:studentId', protect, authorize('admin'), checkoutStudent);

router
  .route('/:id')
  .get(protect, getStudentById)
  .put(protect, authorize('admin'), updateStudent)
  .delete(protect, authorize('admin'), deleteStudent);

module.exports = router;
