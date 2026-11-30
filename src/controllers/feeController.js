const Fee = require('../models/Fee');
const Student = require('../models/Student');

// Helper to generate receipt number: REC-XXXXXX
const generateReceiptNo = () => {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `REC-${randomNum}`;
};

// @desc    Generate monthly fee invoice for student(s)
// @route   POST /api/fees
// @access  Private (Admin)
exports.generateFee = async (req, res, next) => {
  try {
    const { studentId, month, amount, dueDate } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Check if fee for the same month already exists
    const existingFee = await Fee.findOne({ student: studentId, month });
    if (existingFee) {
      return res.status(400).json({
        success: false,
        message: `Fee invoice for ${month} already exists for this student`
      });
    }

    const fee = await Fee.create({
      student: studentId,
      month,
      amount,
      dueDate,
      status: 'Unpaid'
    });

    res.status(201).json({
      success: true,
      message: 'Fee invoice generated successfully',
      data: fee
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all fees with filter
// @route   GET /api/fees
// @access  Private (Admin)
exports.getAllFees = async (req, res, next) => {
  try {
    const { status, month } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (month) filter.month = month;

    const fees = await Fee.find(filter)
      .populate('student', 'name email department room registrationNo')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: fees.length,
      data: fees
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get fees for logged-in student
// @route   GET /api/fees/my-fees
// @access  Private (Student)
exports.getMyFees = async (req, res, next) => {
  try {
    // If studentId is attached on user doc, use that. Or match by user's email with student doc.
    let studentId = req.user.studentId;
    if (!studentId) {
      const student = await Student.findOne({ email: req.user.email });
      if (student) {
        studentId = student._id;
      }
    }

    if (!studentId) {
      return res.status(404).json({
        success: false,
        message: 'Student record not linked to this user'
      });
    }

    const fees = await Fee.find({ student: studentId })
      .populate('student', 'name department room')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: fees.length,
      data: fees
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Collect payment & mark fee as Paid
// @route   PUT /api/fees/:id/pay
// @access  Private (Admin)
exports.payFee = async (req, res, next) => {
  try {
    const { paymentMethod, transactionId } = req.body;

    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee record not found'
      });
    }

    if (fee.status === 'Paid') {
      return res.status(400).json({
        success: false,
        message: 'Fee is already marked as Paid'
      });
    }

    fee.status = 'Paid';
    fee.paidDate = new Date();
    fee.paymentMethod = paymentMethod || 'Cash';
    fee.transactionId = transactionId || '';
    fee.receiptNo = generateReceiptNo();

    await fee.save();

    res.status(200).json({
      success: true,
      message: 'Payment received successfully',
      data: fee
    });
  } catch (error) {
    next(error);
  }
};
