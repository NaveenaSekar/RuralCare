import express from 'express';
import { protect, admin } from '../middleware/auth.js';
import Donation from '../models/Donation.js';

const router = express.Router();

// @route   POST /api/donations
// @desc    Create new donation
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { amount, message, paymentMethod, purpose, isAnonymous } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ error: 'Invalid donation amount' });
    }

    const donation = await Donation.create({
      donor: req.user.id,
      donorName: isAnonymous ? 'Anonymous' : req.user.name,
      donorEmail: req.user.email,
      donorPhone: req.user.phone,
      amount,
      message,
      paymentMethod,
      purpose,
      isAnonymous,
      transactionId: `TXN${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    });

    res.status(201).json({ 
      success: true, 
      donation,
      message: 'Donation created successfully' 
    });
  } catch (error) {
    console.error('Donation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/donations
// @desc    Get all donations (admin) or user's donations
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const query = req.user.role === 'admin' ? {} : { donor: req.user.id };
    const donations = await Donation.find(query)
      .populate('donor', 'name email')
      .sort({ createdAt: -1 });

    const total = await Donation.aggregate([
      ...(req.user.role !== 'admin' ? [{ $match: { donor: req.user._id } }] : []),
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({ 
      success: true, 
      donations,
      totalAmount: total[0]?.total || 0,
      count: donations.length
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/donations/stats
// @desc    Get donation statistics
// @access  Admin
router.get('/stats', protect, admin, async (req, res) => {
  try {
    const stats = await Donation.aggregate([
      {
        $group: {
          _id: '$purpose',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
