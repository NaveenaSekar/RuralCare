import mongoose from 'mongoose';

const remediSchema = new mongoose.Schema({
  // Content Submission
  disease: {
    type: String,
    required: [true, 'Disease name is required'],
    minlength: [2, 'Disease must be at least 2 characters'],
    maxlength: [50, 'Disease must not exceed 50 characters'],
    trim: true,
    lowercase: true,
    index: true
  },

  symptoms: {
    type: [String],
    required: [true, 'At least one symptom is required'],
    validate: {
      validator: function(v) {
        return v && v.length > 0 && v.length <= 10;
      },
      message: 'Must have between 1 and 10 symptoms'
    }
  },

  remedies: {
    type: String,
    required: [true, 'Remedy description is required'],
    minlength: [20, 'Remedy must be at least 20 characters'],
    maxlength: [5000, 'Remedy must not exceed 5000 characters']
  },

  image: {
    url: String,
    fileName: String,
    uploadedAt: Date,
    publicId: String // For Cloudinary
  },

  // Status & Verification
  status: {
    type: String,
    enum: {
      values: ['PENDING', 'APPROVED', 'REJECTED'],
      message: 'Status must be PENDING, APPROVED, or REJECTED'
    },
    default: 'PENDING',
    index: true
  },

  // Submission Metadata
  submittedBy: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: String,
    email: String,
    role: String // 'user' or 'doctor'
  },

  // Doctor Review Metadata (only set on approval)
  verifiedBy: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    name: String,
    email: String,
    specialization: String // Doctor's specialization
  },

  verifiedAt: Date,

  // Rejection Details
  rejectionReason: {
    type: String,
    minlength: [10, 'Reason must be at least 10 characters'],
    maxlength: [500, 'Reason must not exceed 500 characters']
  },

  rejectedAt: Date,

  // Additional Fields
  tags: [String], // Disease tags for categorization
  viewCount: {
    type: Number,
    default: 0
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  helpfulUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Audit Trail
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },

  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for performance
remediSchema.index({ disease: 1, status: 1 });
remediSchema.index({ 'submittedBy.userId': 1, status: 1 });
remediSchema.index({ 'verifiedBy.userId': 1 });
remediSchema.index({ status: 1, createdAt: -1 });

// Validation: Cannot modify approved remedies
remediSchema.pre('save', function(next) {
  const originalStatus = this.constructor.findById(this._id);

  if (this.isModified('status')) {
    // Status can only transition: PENDING -> APPROVED or PENDING -> REJECTED
    if (this.status === 'APPROVED') {
      if (!this.verifiedBy || !this.verifiedBy.userId) {
        return next(new Error('Verification required for approval'));
      }
    }

    if (this.status === 'REJECTED') {
      if (!this.rejectionReason) {
        return next(new Error('Rejection reason is required'));
      }
    }
  }

  this.updatedAt = new Date();
  next();
});

// Populate references when needed
remediSchema.pre(/^find/, function(next) {
  if (this.getOptions()._recursed) {
    return next();
  }

  this.populate({
    path: 'submittedBy.userId',
    select: 'name email role'
  }).populate({
    path: 'verifiedBy.userId',
    select: 'name email role specialization'
  });

  next();
});

export default mongoose.model('Remedy', remediSchema);
