const Student = require('../models/Student');
const Room = require('../models/Room');
const User = require('../models/User');

// @desc    Get logged in student's dashboard & room details (Student Portal)
// @route   GET /api/students/me
// @access  Private (Student)
exports.getMyProfile = async (req, res, next) => {
  try {
    let studentId = req.user.studentId;
    if (!studentId) {
      const foundStudent = await Student.findOne({ email: req.user.email });
      if (foundStudent) studentId = foundStudent._id;
    }

    if (!studentId) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found for this user'
      });
    }

    const student = await Student.findById(studentId).populate('room');
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found'
      });
    }

    // Roommates info (same room students excluding current student)
    let roommates = [];
    if (student.room) {
      roommates = await Student.find(
        { room: student.room._id, _id: { $ne: student._id } },
        'name department semester bedNumber'
      );
    }

    res.status(200).json({
      success: true,
      data: {
        student,
        roommates
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private (Admin)
exports.getStudents = async (req, res, next) => {
  try {
    const { status, department } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (department) filter.department = department;

    const students = await Student.find(filter)
      .populate('room', 'roomNumber floor monthlyRent')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
exports.getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id).populate('room');
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new student
// @route   POST /api/students
// @access  Private (Admin)
exports.createStudent = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      cnic,
      gender,
      bloodGroup,
      dob,
      department,
      semester,
      registrationNo,
      guardianName,
      guardianPhone,
      guardianRelation,
      address,
      roomId,
      bedNumber
    } = req.body;

    // Check if email already registered in User collection
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user account with this email already exists'
      });
    }

    const student = new Student({
      name,
      email,
      phone,
      cnic,
      gender: gender || '',
      bloodGroup: bloodGroup || '',
      dob: dob || '',
      department,
      semester,
      registrationNo,
      guardianName,
      guardianPhone,
      guardianRelation: guardianRelation || 'Guardian',
      address,
      status: 'Active'
    });

    // If initial room is specified during admission
    if (roomId) {
      const room = await Room.findById(roomId);
      if (!room) {
        return res.status(404).json({
          success: false,
          message: 'Specified room not found'
        });
      }

      // Synchronize actual occupied beds count with real students in DB
      const currentStudentsCount = await Student.countDocuments({ room: room._id });
      room.occupiedBeds = currentStudentsCount;

      if (room.occupiedBeds >= room.capacity) {
        room.syncStatus();
        await room.save();
        return res.status(400).json({
          success: false,
          message: 'Selected room is already full'
        });
      }

      student.room = room._id;
      student.bedNumber = bedNumber || `Bed-${room.occupiedBeds + 1}`;

      // Increment room beds & update status
      room.occupiedBeds += 1;
      room.syncStatus();
      await room.save();
    }

    // Create User login account with the password provided in the form
    const studentPassword = req.body.password || phone || 'student123456';

    student.loginPassword = studentPassword;
    await student.save();

    const userAccount = await User.create({
      name,
      email,
      password: studentPassword,
      role: 'student',
      studentId: student._id
    });

    res.status(201).json({
      success: true,
      message: 'Student admitted and login credentials created successfully',
      data: student,
      credentials: {
        email: userAccount.email,
        password: studentPassword,
        role: userAccount.role
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update student details
// @route   PUT /api/students/:id
// @access  Private (Admin)
exports.updateStudent = async (req, res, next) => {
  try {
    let student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Normal info update
    student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('room', 'roomNumber floor');

    res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Assign or Reassign Room & Bed to Student
// @route   PUT /api/allocations/assign
// @access  Private (Admin)
exports.assignRoom = async (req, res, next) => {
  try {
    const { studentId, roomId, bedNumber } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const newRoom = await Room.findById(roomId);
    if (!newRoom) {
      return res.status(404).json({
        success: false,
        message: 'New room not found'
      });
    }

    // Check if new room has space (unless student is already in this room)
    const currentStudentsInNewRoom = await Student.countDocuments({ room: newRoom._id });
    newRoom.occupiedBeds = currentStudentsInNewRoom;

    const isSameRoom = student.room && student.room.toString() === newRoom._id.toString();
    if (!isSameRoom && newRoom.occupiedBeds >= newRoom.capacity) {
      newRoom.syncStatus();
      await newRoom.save();
      return res.status(400).json({
        success: false,
        message: 'Target room is already full'
      });
    }

    // If student was already assigned to another room, decrement previous room's occupiedBeds
    if (student.room && !isSameRoom) {
      const oldRoom = await Room.findById(student.room);
      if (oldRoom) {
        oldRoom.occupiedBeds = Math.max(0, oldRoom.occupiedBeds - 1);
        oldRoom.syncStatus();
        await oldRoom.save();
      }
    }

    // If new room allocation, increment occupiedBeds
    if (!isSameRoom) {
      newRoom.occupiedBeds += 1;
      newRoom.syncStatus();
      await newRoom.save();
    }

    student.room = newRoom._id;
    student.bedNumber = bedNumber || `Bed-${newRoom.occupiedBeds}`;
    await student.save();

    res.status(200).json({
      success: true,
      message: 'Room assigned successfully',
      data: student
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Deallocate / Checkout Student from Room
// @route   PUT /api/allocations/checkout/:studentId
// @access  Private (Admin)
exports.checkoutStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    if (!student.room) {
      return res.status(400).json({
        success: false,
        message: 'Student has no room allocated'
      });
    }

    const room = await Room.findById(student.room);
    if (room) {
      room.occupiedBeds = Math.max(0, room.occupiedBeds - 1);
      room.syncStatus();
      await room.save();
    }

    student.room = null;
    student.bedNumber = null;
    await student.save();

    res.status(200).json({
      success: true,
      message: 'Student checked out from room successfully',
      data: student
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete student permanently (also frees up room bed and deletes user account)
// @route   DELETE /api/students/:id
// @access  Private (Admin)
exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // 1. Agar student ko koi room assign tha, to us room ka occupied bed -1 karein aur status sync karein
    if (student.room) {
      const room = await Room.findById(student.room);
      if (room) {
        room.occupiedBeds = Math.max(0, room.occupiedBeds - 1);
        room.syncStatus();
        await room.save();
      }
    }

    // 2. Student ka User login account bhi delete karein (taake login credentials orphan na rahein)
    await User.deleteMany({
      $or: [
        { studentId: student._id },
        { email: student.email }
      ]
    });

    // 3. Delete student record
    await student.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Student record and login account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

