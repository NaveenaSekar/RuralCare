import mongoose from 'mongoose';

const healthRecordSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  symptoms: [{
    type: String,
    trim: true
  }],
  diagnosis: {
    type: String,
    trim: true
  },
  severity: {
    type: String,
    enum: ['mild', 'moderate', 'severe', 'critical'],
    default: 'mild'
  },
  remedies: [{
    remedy: String,
    tried: { type: Boolean, default: false },
    effective: { type: Boolean, default: false }
  }],
  chatbotConversation: {
    messages: [{
      role: { type: String, enum: ['user', 'bot'] },
      content: String,
      timestamp: { type: Date, default: Date.now }
    }]
  },
  vitalSigns: {
    temperature: Number,
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    heartRate: Number,
    oxygenLevel: Number
  },
  notes: {
    type: String,
    maxlength: 1000
  },
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: Date,
  status: {
    type: String,
    enum: ['active', 'resolved', 'monitoring'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Index for faster queries
healthRecordSchema.index({ user: 1, createdAt: -1 });

const HealthRecord = mongoose.model('HealthRecord', healthRecordSchema);

export default HealthRecord;
