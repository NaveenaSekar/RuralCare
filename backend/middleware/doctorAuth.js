// middleware/doctorAuth.js
// Authorization middleware for doctor-only endpoints

export const doctorOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Authentication required' 
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({ 
      error: 'Only doctors can access this resource' 
    });
  }

  next();
};

// Middleware to check if user is owner of remedy or is a doctor
export const ownerOrDoctor = async (req, res, next) => {
  try {
    const { Remedy } = await import('../models/index.js');
    const remedy = await Remedy.findById(req.params.id);

    if (!remedy) {
      return res.status(404).json({ 
        error: 'Remedy not found' 
      });
    }

    const isOwner = remedy.submittedBy.userId.toString() === req.user._id.toString();
    const isDoctor = req.user.role === 'doctor';

    if (!isOwner && !isDoctor) {
      return res.status(403).json({ 
        error: 'Not authorized to access this remedy' 
      });
    }

    req.remedy = remedy;
    next();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Middleware to ensure doctor cannot approve their own submission
export const cannotApproveOwn = (req, res, next) => {
  const isOwnSubmission = 
    req.remedy.submittedBy.userId.toString() === req.user._id.toString();

  if (isOwnSubmission) {
    return res.status(403).json({ 
      error: 'You cannot approve your own remedy submission. Please ask another doctor to review it.' 
    });
  }

  next();
};

// Middleware to check if remedy is in PENDING status
export const isPending = (req, res, next) => {
  if (req.remedy.status !== 'PENDING') {
    return res.status(400).json({ 
      error: `Cannot perform action on ${req.remedy.status.toLowerCase()} remedy` 
    });
  }

  next();
};

// Middleware to check if doctor has completed profile
export const doctorProfileComplete = (req, res, next) => {
  if (!req.user.specialization) {
    return res.status(400).json({ 
      error: 'Please complete your doctor profile with specialization before approving remedies' 
    });
  }

  next();
};
