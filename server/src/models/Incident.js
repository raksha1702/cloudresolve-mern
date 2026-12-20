const mongoose = require('mongoose');

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'In Progress', 'Resolved'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description must be at most 2000 characters'],
    },
    priority: {
      type: String,
      enum: { values: PRIORITIES, message: `Priority must be one of: ${PRIORITIES.join(', ')}` },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Open',
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [80, 'Assignee must be at most 80 characters'],
      default: 'Unassigned',
    },
    service: {
      type: String,
      trim: true,
      maxlength: [80, 'Service must be at most 80 characters'],
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, priority: 1 });
incidentSchema.index({ createdAt: -1 });

// Keep resolvedAt in sync with status on create / save.
incidentSchema.pre('save', function syncResolvedAt(next) {
  if (this.isModified('status')) {
    this.resolvedAt = this.status === 'Resolved' ? this.resolvedAt || new Date() : null;
  }
  if (!this.assignee) this.assignee = 'Unassigned';
  next();
});

// Keep resolvedAt in sync with status on findOneAndUpdate / findByIdAndUpdate.
incidentSchema.pre('findOneAndUpdate', function syncResolvedAtOnUpdate(next) {
  const update = this.getUpdate() || {};
  const set = update.$set || update;
  if (Object.prototype.hasOwnProperty.call(set, 'status')) {
    set.resolvedAt = set.status === 'Resolved' ? new Date() : null;
  }
  if (Object.prototype.hasOwnProperty.call(set, 'assignee') && !set.assignee) {
    set.assignee = 'Unassigned';
  }
  next();
});

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
