const mongoose = require('mongoose');

const hostelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hostel Name is required'],
      default: 'HostelHub Residence',
      trim: true
    },
    tagline: {
      type: String,
      default: 'Smart Hostel Management System',
      trim: true
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true
    },
    emergencyContact: {
      type: String,
      default: '',
      trim: true
    },
    curfewTime: {
      type: String,
      default: '10:00 PM',
      trim: true
    },
    officialEmail: {
      type: String,
      default: '',
      trim: true
    },
    address: {
      type: String,
      default: 'Campus Hostel Block, Main Boulevard',
      trim: true
    },
    messSchedule: {
      type: String,
      default: '',
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hostel', hostelSchema);
