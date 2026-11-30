const Visitor = require('../models/Visitor');
const Student = require('../models/Student');

// @desc    Register a new visitor check-in
// @route   POST /api/visitors
// @access  Private (Admin / Security)
exports.checkInVisitor = async (req, res, next) => {
  try {
    const { visitorName, relation, cnic, phone, studentId, studentName } = req.body;

    let targetStudentId = studentId;

    // Support looking up by student name or reg number if ID not sent directly
    if (!targetStudentId && studentName) {
      const student = await Student.findOne({
        name: { $regex: new RegExp(`^${studentName}$`, 'i') }
      });
      if (student) {
        targetStudentId = student._id;
      }
    }

    if (!targetStudentId) {
      return res.status(400).json({
        success: false,
        message: 'Valid student reference (studentId) is required'
      });
    }

    const visitor = await Visitor.create({
      visitorName,
      relation,
      cnic,
      phone,
      student: targetStudentId,
      visitDate: new Date(),
      checkIn: new Date(),
      status: 'Inside'
    });

    res.status(201).json({
      success: true,
      message: 'Visitor checked in successfully',
      data: visitor
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all visitor logs
// @route   GET /api/visitors
// @access  Private (Admin)
exports.getVisitors = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const visitors = await Visitor.find(filter)
      .populate('student', 'name room department phone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: visitors.length,
      data: visitors
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check-out visitor
// @route   PUT /api/visitors/:id/checkout
// @access  Private (Admin / Security)
exports.checkOutVisitor = async (req, res, next) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({
        success: false,
        message: 'Visitor record not found'
      });
    }

    if (visitor.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Visitor is already checked out'
      });
    }

    visitor.status = 'Completed';
    visitor.checkOut = new Date();
    await visitor.save();

    res.status(200).json({
      success: true,
      message: 'Visitor checked out successfully',
      data: visitor
    });
  } catch (error) {
    next(error);
  }
};
