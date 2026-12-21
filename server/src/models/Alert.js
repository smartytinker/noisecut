const mongoose = require('mongoose');
const {
  notInFuture,
  maxLength,
  wholeMinutes,
  SHORT_TEXT,
  LONG_TEXT,
} = require('../utils/validators');

const VERDICTS = ['Pending', 'True Positive', 'False Positive'];

const alertSchema = new mongoose.Schema(
  {
    // The detection rule that raised this alert.
    rule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rule',
      required: [true, 'Rule is required'],
    },
    // The computer, account or service the alert is about.
    asset: {
      type: String,
      required: [true, 'Asset is required'],
      trim: true,
      maxlength: maxLength('Asset', SHORT_TEXT),
    },
    triggeredAt: {
      type: Date,
      required: [true, 'Triggered time is required'],
      validate: notInFuture,
    },
    verdict: {
      type: String,
      required: [true, 'Verdict is required'],
      enum: {
        values: VERDICTS,
        message: `Verdict must be one of: ${VERDICTS.join(', ')}`,
      },
      default: 'Pending',
    },
    minutesSpent: {
      type: Number,
      validate: wholeMinutes,
      // Required once someone has decided on a verdict. 0 is allowed.
      // This must be a normal function, not an arrow function, because it
      // uses `this` to read the alert being saved. For the same reason,
      // change alerts with save(), not findByIdAndUpdate().
      required: [
        function () {
          return this.verdict !== 'Pending';
        },
        'Minutes spent is required unless the verdict is Pending',
      ],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: maxLength('Notes', LONG_TEXT),
      default: '',
    },
  },
  { timestamps: true }
);

// Makes it quick to find one rule's alerts in time order.
alertSchema.index({ rule: 1, triggeredAt: -1 });

const Alert = mongoose.model('Alert', alertSchema);

module.exports = { Alert, VERDICTS };
