const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required']
    },
    month: {
      type: String, // e.g. "Nov 2026"
      required: [true, 'Billing month is required'],
      trim: true
    },
    amount: {
      type: Number,
      required: [true, 'Fee amount is required']
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required']
    },
    paidDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['Paid', 'Unpaid', 'Overdue'],
      default: 'Unpaid'
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank Transfer', 'Online', 'JazzCash', 'EasyPaisa', ''],
      default: ''
    },
    transactionId: {
      type: String,
      default: '',
      trim: true
    },
    receiptNo: {
      type: String,
      default: null,
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Fee', feeSchema);
