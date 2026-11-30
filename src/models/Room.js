const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      unique: true,
      trim: true
    },
    floor: {
      type: mongoose.Schema.Types.Mixed, // Accepts both 1 (Number) and "1st Floor" / "Ground Floor" (String)
      required: [true, 'Floor is required']
    },
    capacity: {
      type: Number,
      required: [true, 'Room capacity is required'],
      min: [1, 'Capacity must be at least 1']
    },
    occupiedBeds: {
      type: Number,
      default: 0,
      min: 0
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required']
    },
    status: {
      type: String,
      enum: ['Available', 'Partially Occupied', 'Full', 'Maintenance'],
      default: 'Available'
    },
    facilities: [
      {
        type: String,
        trim: true
      }
    ]
  },
  { timestamps: true }
);

// Auto-sync status based on occupiedBeds
roomSchema.methods.syncStatus = function () {
  if (this.status === 'Maintenance') return;

  if (this.occupiedBeds >= this.capacity) {
    this.status = 'Full';
  } else if (this.occupiedBeds > 0) {
    this.status = 'Partially Occupied';
  } else {
    this.status = 'Available';
  }
};

module.exports = mongoose.model('Room', roomSchema);
