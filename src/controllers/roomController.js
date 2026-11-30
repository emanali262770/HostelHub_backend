const Room = require('../models/Room');
const Student = require('../models/Student');

// Helper function to calculate all bed numbers and their availability
const calculateBedAvailability = (capacity, students) => {
  const occupiedBeds = students.map((s) => s.bedNumber).filter(Boolean);
  const allBeds = [];

  for (let i = 1; i <= capacity; i++) {
    const bedName = `Bed-${i}`;
    allBeds.push({
      bedNumber: bedName,
      isOccupied: occupiedBeds.includes(bedName)
    });
  }

  const availableBeds = allBeds
    .filter((b) => !b.isOccupied)
    .map((b) => b.bedNumber);

  return { allBeds, availableBeds };
};

// @desc    Get all rooms (enriched with available beds for frontend dropdowns)
// @route   GET /api/rooms
// @access  Private (Admin & Student)
exports.getRooms = async (req, res, next) => {
  try {
    const { status, floor } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (floor) filter.floor = floor;

    const rooms = await Room.find(filter).sort({ roomNumber: 1 });

    // Populate students to calculate available beds for each room
    const enrichedRooms = await Promise.all(
      rooms.map(async (room) => {
        const students = await Student.find({ room: room._id }, 'bedNumber name');
        
        // Auto-heal / sync occupiedBeds count with real students count in DB
        if (room.occupiedBeds !== students.length) {
          room.occupiedBeds = students.length;
          room.syncStatus();
          await room.save();
        }

        const { allBeds, availableBeds } = calculateBedAvailability(room.capacity, students);
        return {
          ...room.toObject(),
          allBeds,
          availableBeds // Direct list of free bed numbers: ["Bed-1", "Bed-2"]
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedRooms.length,
      data: enrichedRooms
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single room with allocated students and bed options
// @route   GET /api/rooms/:id
// @access  Private
exports.getRoomById = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const students = await Student.find({ room: room._id }, 'bedNumber name email registrationNo');
    
    // Auto-heal / sync occupiedBeds count with real students count in DB
    if (room.occupiedBeds !== students.length) {
      room.occupiedBeds = students.length;
      room.syncStatus();
      await room.save();
    }

    const { allBeds, availableBeds } = calculateBedAvailability(room.capacity, students);

    res.status(200).json({
      success: true,
      data: {
        ...room.toObject(),
        allBeds,
        availableBeds,
        students
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new room
// @route   POST /api/rooms
// @access  Private (Admin)
exports.createRoom = async (req, res, next) => {
  try {
    const { roomNumber, floor, capacity, monthlyRent, facilities } = req.body;

    const existing = await Room.findOne({ roomNumber });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Room ${roomNumber} already exists`
      });
    }

    const room = new Room({
      roomNumber,
      floor,
      capacity,
      monthlyRent,
      facilities: facilities || []
    });

    room.syncStatus();
    await room.save();

    res.status(201).json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update room details
// @route   PUT /api/rooms/:id
// @access  Private (Admin)
exports.updateRoom = async (req, res, next) => {
  try {
    let room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    const { roomNumber, floor, capacity, monthlyRent, status, facilities } = req.body;
    if (roomNumber !== undefined) room.roomNumber = roomNumber;
    if (floor !== undefined) room.floor = floor;
    if (capacity !== undefined) room.capacity = capacity;
    if (monthlyRent !== undefined) room.monthlyRent = monthlyRent;
    if (facilities !== undefined) room.facilities = facilities;

    // Recalculate occupiedBeds directly from actual students assigned to this room
    const studentsCount = await Student.countDocuments({ room: room._id });
    room.occupiedBeds = studentsCount;

    if (status !== undefined && status === 'Maintenance') {
      room.status = 'Maintenance';
    } else {
      room.syncStatus();
    }

    await room.save();

    const students = await Student.find({ room: room._id }, 'bedNumber name');
    const { allBeds, availableBeds } = calculateBedAvailability(room.capacity, students);

    res.status(200).json({
      success: true,
      data: {
        ...room.toObject(),
        allBeds,
        availableBeds
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete room
// @route   DELETE /api/rooms/:id
// @access  Private (Admin)
exports.deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    if (room.occupiedBeds > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room with allocated students. Deallocate students first.'
      });
    }

    await room.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Room deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
