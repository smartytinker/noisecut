const mongoose = require('mongoose');
const {
  notInFuture,
  maxLength,
  SHORT_TEXT,
  LONG_TEXT,
} = require('../utils/validators');

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

// One entry in a rule's tuning log: what was changed, and when.
const tuningSchema = new mongoose.Schema({
  note: {
    type: String,
    required: [true, 'Tuning note is required'],
    trim: true,
    maxlength: maxLength('Tuning note', LONG_TEXT),
  },
  date: {
    type: Date,
    required: [true, 'Tuning date is required'],
    validate: notInFuture,
  },
});

const ruleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: maxLength('Name', SHORT_TEXT),
    },
    // Where the rule runs, such as a SIEM or an endpoint tool.
    source: {
      type: String,
      required: [true, 'Source is required'],
      trim: true,
      maxlength: maxLength('Source', SHORT_TEXT),
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: SEVERITIES,
        message: `Severity must be one of: ${SEVERITIES.join(', ')}`,
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: maxLength('Description', LONG_TEXT),
      default: '',
    },
    tuningLog: [tuningSchema],
  },
  { timestamps: true }
);

const Rule = mongoose.model('Rule', ruleSchema);

module.exports = { Rule, SEVERITIES };
