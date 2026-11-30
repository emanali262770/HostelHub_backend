const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema(
  {
    visitorName: {
      type: String,
      required: [true, 'Visitor name is required'],
      trim: true
    },
    relation: {
      type: String,
      required: [true, 'Relation with student is required'],
      trim: true
    },
    cnic: {
      type: String,
      required: [true, 'Visitor CNIC is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Visitor phone is required'],
      trim: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Visited student reference is required']
    },
    visitDate: {
      type: Date,
      default: Date.now
    },
    checkIn: {
      type: Date,
      default: Date.now
    },
    checkOut: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['Inside', 'Completed'],
      default: 'Inside'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Visitor', visitorSchema);
