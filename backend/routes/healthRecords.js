import express from 'express';
import { protect } from '../middleware/auth.js';
import HealthRecord from '../models/HealthRecord.js';

const router = express.Router();

// @route   POST /api/health-records
// @desc    Create health record
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const record = await HealthRecord.create({
      user: req.user.id,
      ...req.body
    });

    res.status(201).json({ success: true, record });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/health-records
// @desc    Get user's health records
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const records = await HealthRecord.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, records, count: records.length });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/health-records/:id
// @desc    Get single health record
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const record = await HealthRecord.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/health-records/:id
// @desc    Update health record
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const record = await HealthRecord.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
