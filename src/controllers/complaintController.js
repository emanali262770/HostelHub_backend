const Complaint = require('../models/Complaint');
const Student = require('../models/Student');

// @desc    Submit a new complaint
// @route   POST /api/complaints
// @access  Private (Student)
exports.createComplaint = async (req, res, next) => {
  try {
    const { roomNumber, category, title, description, priority } = req.body;

    // Find student ID
    let studentId = req.user.studentId;
    let room = roomNumber;

    if (!studentId) {
      const student = await Student.findOne({ email: req.user.email }).populate('room');
      if (student) {
        studentId = student._id;
        if (!room && student.room) {
          room = student.room.roomNumber;
        }
      }
    }

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'No student profile linked to this account'
      });
    }

    const complaint = await Complaint.create({
      student: studentId,
      roomNumber: room || 'N/A',
      category,
      title,
      description,
      priority: priority || 'Medium',
      status: 'Pending'
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: complaint
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Private (Admin)
exports.getComplaints = async (req, res, next) => {
  try {
    const { status, category, priority } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    const complaints = await Complaint.find(filter)
      .populate('student', 'name email phone room')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in student's complaints
// @route   GET /api/complaints/my-complaints
// @access  Private (Student)
exports.getMyComplaints = async (req, res, next) => {
  try {
    let studentId = req.user.studentId;
    if (!studentId) {
      const student = await Student.findOne({ email: req.user.email });
      if (student) studentId = student._id;
    }

    if (!studentId) {
      return res.status(404).json({
        success: false,
        message: 'Student record not linked to this user'
      });
    }

    const complaints = await Complaint.find({ student: studentId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update complaint status & admin remarks
// @route   PUT /api/complaints/:id/status
// @access  Private (Admin)
exports.updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, adminRemarks } = req.body;

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    if (status) complaint.status = status;
    if (adminRemarks !== undefined) complaint.adminRemarks = adminRemarks;

    await complaint.save();

    res.status(200).json({
      success: true,
      message: 'Complaint updated successfully',
      data: complaint
    });
  } catch (error) {
    next(error);
  }
};
