import express from 'express';
import { body, validationResult, query } from 'express-validator';
import { protect } from '../middleware/auth.js';
import {
  doctorOnly,
  ownerOrDoctor,
  cannotApproveOwn,
  isPending,
  doctorProfileComplete
} from '../middleware/doctorAuth.js';
import Remedy from '../models/Remedy.js';
import User from '../models/User.js';

const router = express.Router();

// ============================================================================
// @route   POST /api/remedies/submit
// @desc    Submit a new remedy (Patient or Doctor)
// @access  Private
// ============================================================================
router.post('/submit', protect, [
  body('disease')
    .trim()
    .notEmpty()
    .withMessage('Disease name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Disease must be 2-50 characters'),
  
  body('symptoms')
    .isArray({ min: 1, max: 10 })
    .withMessage('Select 1-10 symptoms'),
  
  body('remedies')
    .trim()
    .notEmpty()
    .withMessage('Remedy description is required')
    .isLength({ min: 20, max: 5000 })
    .withMessage('Remedy must be 20-5000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { disease, symptoms, remedies } = req.body;

    // Create new remedy (status defaults to PENDING)
    const newRemedy = new Remedy({
      disease: disease.toLowerCase(),
      symptoms: symptoms.map(s => s.toLowerCase()),
      remedies,
      status: 'PENDING',
      submittedBy: {
        userId: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
      }
    });

    // Add image if provided (in multipart request)
    if (req.file) {
      newRemedy.image = {
        fileName: req.file.filename,
        uploadedAt: new Date(),
        url: req.file.path // Cloudinary URL
      };
    }

    await newRemedy.save();

    res.status(201).json({
      success: true,
      message: 'Remedy submitted successfully',
      remedy: newRemedy
    });
  } catch (error) {
    console.error('Submit remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   GET /api/remedies/pending
// @desc    Get all pending remedies (Doctor only)
// @access  Private/Doctor
// ============================================================================
router.get('/pending', protect, doctorOnly, [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  query('filter').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const skip = (page - 1) * limit;
    const filter = req.query.filter ? { disease: new RegExp(req.query.filter, 'i') } : {};

    const remedies = await Remedy.find({
      status: 'PENDING',
      ...filter
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('submittedBy.userId', 'name email')
      .lean();

    const total = await Remedy.countDocuments({
      status: 'PENDING',
      ...filter
    });

    res.json({
      success: true,
      remedies,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Fetch pending remedies error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   GET /api/remedies/public
// @desc    Get all approved remedies (Public)
// @access  Public
// ============================================================================
router.get('/public', [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  query('search').optional().trim(),
  query('tags').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const skip = (page - 1) * limit;

    let query = { status: 'APPROVED' };

    if (req.query.search) {
      query = {
        ...query,
        $or: [
          { disease: new RegExp(req.query.search, 'i') },
          { symptoms: new RegExp(req.query.search, 'i') }
        ]
      };
    }

    if (req.query.tags) {
      query.tags = { $in: [req.query.tags.split(',')].flat() };
    }

    const remedies = await Remedy.find(query)
      .sort({ verifiedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('disease symptoms remedies image verifiedBy verifiedAt viewCount helpfulCount')
      .lean();

    const total = await Remedy.countDocuments(query);

    res.json({
      success: true,
      remedies,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Fetch public remedies error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   GET /api/remedies/:id
// @desc    Get remedy details
// @access  Private (Owner or Doctor) / Public (if approved)
// ============================================================================
router.get('/:id', async (req, res) => {
  try {
    const remedy = await Remedy.findById(req.params.id)
      .populate('submittedBy.userId', 'name email')
      .populate('verifiedBy.userId', 'name email specialization');

    if (!remedy) {
      return res.status(404).json({ error: 'Remedy not found' });
    }

    // Check access permissions
    if (remedy.status === 'PENDING' || remedy.status === 'REJECTED') {
      // Only owner or doctor can view pending/rejected
      if (!req.user) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const isOwner = remedy.submittedBy.userId._id.toString() === req.user._id.toString();
      const isDoctor = req.user.role === 'doctor';

      if (!isOwner && !isDoctor) {
        return res.status(403).json({ error: 'Not authorized to view this remedy' });
      }
    }

    // Increment view count for approved remedies
    if (remedy.status === 'APPROVED') {
      remedy.viewCount += 1;
      await remedy.save();
    }

    const canEdit = req.user &&
      remedy.submittedBy.userId._id.toString() === req.user._id.toString() &&
      remedy.status === 'PENDING';

    const canApprove = req.user &&
      req.user.role === 'doctor' &&
      remedy.status === 'PENDING' &&
      remedy.submittedBy.userId._id.toString() !== req.user._id.toString();

    res.json({
      success: true,
      remedy,
      canEdit,
      canApprove
    });
  } catch (error) {
    console.error('Get remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   PUT /api/remedies/:id
// @desc    Edit remedy (Owner, PENDING only)
// @access  Private
// ============================================================================
router.put('/:id', protect, ownerOrDoctor, isPending, [
  body('disease')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Disease must be 2-50 characters'),
  
  body('symptoms')
    .optional()
    .isArray({ min: 1, max: 10 })
    .withMessage('Select 1-10 symptoms'),
  
  body('remedies')
    .optional()
    .trim()
    .isLength({ min: 20, max: 5000 })
    .withMessage('Remedy must be 20-5000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const isOwner = req.remedy.submittedBy.userId.toString() === req.user._id.toString();
    if (!isOwner) {
      return res.status(403).json({ 
        error: 'Only the original submitter can edit this remedy' 
      });
    }

    // Update only provided fields
    if (req.body.disease) req.remedy.disease = req.body.disease.toLowerCase();
    if (req.body.symptoms) req.remedy.symptoms = req.body.symptoms;
    if (req.body.remedies) req.remedy.remedies = req.body.remedies;

    // Update image if provided
    if (req.file) {
      req.remedy.image = {
        fileName: req.file.filename,
        uploadedAt: new Date(),
        url: req.file.path
      };
    }

    await req.remedy.save();

    res.json({
      success: true,
      message: 'Remedy updated successfully',
      remedy: req.remedy
    });
  } catch (error) {
    console.error('Update remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   DELETE /api/remedies/:id
// @desc    Delete remedy (Owner, PENDING or REJECTED only)
// @access  Private
// ============================================================================
router.delete('/:id', protect, ownerOrDoctor, async (req, res) => {
  try {
    const isOwner = req.remedy.submittedBy.userId.toString() === req.user._id.toString();
    if (!isOwner) {
      return res.status(403).json({ 
        error: 'Only the original submitter can delete this remedy' 
      });
    }

    // Can only delete PENDING or REJECTED
    if (!['PENDING', 'REJECTED'].includes(req.remedy.status)) {
      return res.status(400).json({ 
        error: 'Cannot delete approved remedies' 
      });
    }

    // TODO: Delete image from Cloudinary if exists
    await Remedy.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Remedy deleted successfully'
    });
  } catch (error) {
    console.error('Delete remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   POST /api/remedies/:id/approve
// @desc    Approve remedy (Doctor only, cannot be own submission)
// @access  Private/Doctor
// ============================================================================
router.post('/:id/approve', protect, doctorOnly, doctorProfileComplete, ownerOrDoctor, isPending, cannotApproveOwn, [
  body('notes')
    .optional()
    .trim()
    .isLength({ min: 5, max: 1000 })
    .withMessage('Notes must be 5-1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Update remedy status
    req.remedy.status = 'APPROVED';
    req.remedy.verifiedBy = {
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email,
      specialization: req.user.specialization
    };
    req.remedy.verifiedAt = new Date();

    // If doctor provided clarification notes, append them
    if (req.body.notes) {
      req.remedy.remedies = `[Doctor's Clarification]\n${req.body.notes}\n\n[Original Submission]\n${req.remedy.remedies}`;
    }

    await req.remedy.save();

    res.json({
      success: true,
      message: 'Remedy approved and published successfully',
      remedy: req.remedy
    });
  } catch (error) {
    console.error('Approve remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   POST /api/remedies/:id/reject
// @desc    Reject remedy (Doctor only)
// @access  Private/Doctor
// ============================================================================
router.post('/:id/reject', protect, doctorOnly, ownerOrDoctor, isPending, cannotApproveOwn, [
  body('rejectionReason')
    .trim()
    .notEmpty()
    .withMessage('Rejection reason is required')
    .isLength({ min: 10, max: 500 })
    .withMessage('Reason must be 10-500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    req.remedy.status = 'REJECTED';
    req.remedy.rejectionReason = req.body.rejectionReason;
    req.remedy.rejectedAt = new Date();

    await req.remedy.save();

    // TODO: Send email to submitter with rejection reason

    res.json({
      success: true,
      message: 'Remedy rejected successfully',
      remedy: req.remedy
    });
  } catch (error) {
    console.error('Reject remedy error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   POST /api/remedies/:id/helpful
// @desc    Mark remedy as helpful (User can mark once)
// @access  Private
// ============================================================================
router.post('/:id/helpful', protect, async (req, res) => {
  try {
    const remedy = await Remedy.findById(req.params.id);

    if (!remedy) {
      return res.status(404).json({ error: 'Remedy not found' });
    }

    if (remedy.status !== 'APPROVED') {
      return res.status(400).json({ 
        error: 'Can only mark approved remedies as helpful' 
      });
    }

    // Check if user already marked as helpful
    const alreadyMarked = remedy.helpfulUsers.includes(req.user._id);

    if (alreadyMarked) {
      // Remove helpful mark
      remedy.helpfulUsers = remedy.helpfulUsers.filter(
        id => id.toString() !== req.user._id.toString()
      );
      remedy.helpfulCount = Math.max(0, remedy.helpfulCount - 1);
    } else {
      // Add helpful mark
      remedy.helpfulUsers.push(req.user._id);
      remedy.helpfulCount += 1;
    }

    await remedy.save();

    res.json({
      success: true,
      message: alreadyMarked ? 'Removed helpful mark' : 'Marked as helpful',
      helpfulCount: remedy.helpfulCount,
      isMarkedHelpful: !alreadyMarked
    });
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// @route   GET /api/remedies/user/:userId
// @desc    Get remedies submitted by a user
// @access  Private (own submissions, or doctor for all)
// ============================================================================
router.get('/user/:userId', protect, [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt()
], async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const skip = (page - 1) * limit;

    // Check if user can view another user's submissions
    const isOwn = req.user._id.toString() === req.params.userId;
    const isDoctor = req.user.role === 'doctor';

    if (!isOwn && !isDoctor) {
      return res.status(403).json({ 
        error: 'Not authorized to view other users\' submissions' 
      });
    }

    let query = { 'submittedBy.userId': req.params.userId };

    // Patients only see their own, doctors see all
    if (!isDoctor) {
      query.status = 'PENDING'; // Show all statuses to owner
    }

    const remedies = await Remedy.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Remedy.countDocuments(query);

    res.json({
      success: true,
      remedies,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get user remedies error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
