const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// @desc    Register a user (Admin can create accounts or setup initial admin)
// @route   POST /api/auth/register
// @access  Public / Admin
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, studentId } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student',
      studentId: studentId || null
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password'
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const token = generateToken(user._id);

    // If user is a student, ensure studentId is populated if it was linked or exists by email
    let studentId = user.studentId;
    if (user.role === 'student' && !studentId) {
      const Student = require('../models/Student');
      const studentDoc = await Student.findOne({ email: user.email });
      if (studentDoc) {
        studentId = studentDoc._id;
        user.studentId = studentDoc._id;
        await user.save();
      }
    }

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: studentId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change / Update password for logged-in user
// @route   PUT /api/auth/change-password  OR  PUT /api/students/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, password } = req.body;
    const targetNewPassword = newPassword || password;

    if (!targetNewPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide new password'
      });
    }

    if (targetNewPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password only if frontend provided it
    if (currentPassword) {
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }
    }

    // Hash and explicitly set the new password
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(targetNewPassword, salt);

    await User.findByIdAndUpdate(user._id, { password: hashedPassword });

    // Sync student model
    const Student = require('../models/Student');
    await Student.updateMany(
      { $or: [{ _id: user.studentId }, { email: user.email }] },
      { loginPassword: targetNewPassword }
    );

    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('studentId');
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};
