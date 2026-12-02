# Doctor Verification Workflow - Complete Design Document

## Overview
A complete role-based doctor verification system integrated into existing UI pages (no new dashboards). Doctors and patients see the SAME pages with conditional rendering of doctor-only controls.

---

## 1. DATABASE SCHEMA

### MongoDB Collection: `remedies`

```javascript
{
  _id: ObjectId,
  
  // Content Submission
  disease: String,           // e.g., "Common Cold"
  symptoms: [String],        // e.g., ["Cough", "Fever", "Sore Throat"]
  remedies: String,          // Full remedy text (can include both home and medical)
  image: {
    url: String,            // Cloudinary/S3 URL
    fileName: String,
    uploadedAt: Date
  },
  
  // Status & Verification
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING'
  },
  
  // Submission Metadata
  submittedBy: {
    userId: ObjectId,       // Ref to User model
    name: String,
    email: String,
    role: String           // 'user' or 'doctor'
  },
  
  // Doctor Review Metadata
  verifiedBy: {
    userId: ObjectId,       // Ref to User model (only set when approved)
    name: String,
    email: String,
    specialization: String  // Doctor's specialization
  },
  verifiedAt: Date,         // Timestamp when approved
  
  // Rejection Details
  rejectionReason: String,  // Why was it rejected?
  rejectedAt: Date,
  
  // Audit Trail
  createdAt: Date,
  updatedAt: Date,
  
  // Additional Fields
  tags: [String],          // Disease tags for categorization
  viewCount: { type: Number, default: 0 },
  helpfulCount: { type: Number, default: 0 }
}
```

### Update User Model

Add doctor specialization:
```javascript
// In User.js, add under doctor-specific fields:
specialization: {
  type: String,
  enum: [
    'General Practitioner',
    'Cardiologist',
    'Neurologist',
    'Pediatrician',
    'Dermatologist',
    'Orthopedist',
    'Other'
  ],
  required: function() { return this.role === 'doctor'; }
}
```

---

## 2. BACKEND API ENDPOINTS

### Base URL: `/api/remedies`

#### 1. **Submit Remedy (PATIENT & DOCTOR)**
```
POST /api/remedies/submit
Headers: Authorization: Bearer {token}
Body: {
  disease: String,
  symptoms: [String],
  remedies: String,
  image: File (multipart)
}
Response: {
  success: true,
  remedy: { _id, status: 'PENDING', ... }
}
```

#### 2. **Fetch Pending Remedies (DOCTOR ONLY)**
```
GET /api/remedies/pending
Headers: Authorization: Bearer {token}
Query: ?page=1&limit=10&filter=disease (optional)
Response: {
  success: true,
  remedies: [
    {
      _id, disease, symptoms, remedies, image, 
      submittedBy, status, createdAt
    }
  ],
  total: Number,
  pages: Number
}
Authorization: Must be doctor
```

#### 3. **Get Public Approved Remedies (PUBLIC)**
```
GET /api/remedies/public
Query: ?page=1&limit=20&search=disease&tags=fever
Response: {
  success: true,
  remedies: [
    {
      _id, disease, symptoms, remedies, image,
      verifiedBy: { name, specialization },
      verifiedAt,
      helpfulCount
    }
  ],
  total: Number
}
```

#### 4. **Get Remedy Details (PATIENT: Own, DOCTOR: All)**
```
GET /api/remedies/:id
Headers: Authorization: Bearer {token}
Response: {
  success: true,
  remedy: { ... full object ... },
  canEdit: Boolean,
  canApprove: Boolean
}
Authorization: Owner (patient) or Doctor
```

#### 5. **Approve Remedy (DOCTOR ONLY)**
```
POST /api/remedies/:id/approve
Headers: Authorization: Bearer {token}
Body: {
  notes: String (optional - medical clarity improvements)
}
Response: {
  success: true,
  remedy: { 
    _id, status: 'APPROVED', verifiedBy, verifiedAt, 
    remedies (updated if notes provided)
  }
}
Authorization: Doctor, NOT own submission
Validation: Cannot approve own remedies
```

#### 6. **Reject Remedy (DOCTOR ONLY)**
```
POST /api/remedies/:id/reject
Headers: Authorization: Bearer {token}
Body: {
  rejectionReason: String (required, min 10 chars)
}
Response: {
  success: true,
  remedy: { 
    _id, status: 'REJECTED', rejectionReason, 
    rejectedAt
  }
}
Authorization: Doctor
Validation: Cannot reject own remedies, reason required
```

#### 7. **Edit Remedy (PENDING ONLY, OWN SUBMISSION)**
```
PUT /api/remedies/:id
Headers: Authorization: Bearer {token}
Body: {
  disease?: String,
  symptoms?: [String],
  remedies?: String,
  image?: File
}
Response: { success: true, remedy: { ... } }
Authorization: Owner only
Validation: Status must be PENDING
```

#### 8. **Delete Remedy (PENDING ONLY, OWN SUBMISSION)**
```
DELETE /api/remedies/:id
Headers: Authorization: Bearer {token}
Response: { success: true, message: 'Deleted' }
Authorization: Owner only
Validation: Status must be PENDING or REJECTED
```

#### 9. **Mark Helpful (PUBLIC)**
```
POST /api/remedies/:id/helpful
Headers: Authorization: Bearer {token}
Response: { success: true, helpfulCount: Number }
Validation: User can mark helpful only once per remedy
```

---

## 3. AUTHORIZATION RULES

```javascript
// Middleware: doctorOnly.js
export const doctorOnly = (req, res, next) => {
  if (req.user.role !== 'doctor') {
    return res.status(403).json({ 
      error: 'Only doctors can access this resource' 
    });
  }
  next();
};

// Middleware: ownerOrDoctor.js
export const ownerOrDoctor = async (req, res, next) => {
  const remedy = await Remedy.findById(req.params.id);
  if (!remedy) return res.status(404).json({ error: 'Not found' });
  
  const isOwner = remedy.submittedBy.userId.toString() === req.user._id.toString();
  const isDoctor = req.user.role === 'doctor';
  
  if (!isOwner && !isDoctor) {
    return res.status(403).json({ error: 'Not authorized' });
  }
  
  req.remedy = remedy;
  next();
};

// Validation: Cannot approve own submission
export const cannotApproveOwn = (req, res, next) => {
  const isOwnSubmission = 
    req.remedy.submittedBy.userId.toString() === req.user._id.toString();
  
  if (isOwnSubmission) {
    return res.status(403).json({ 
      error: 'You cannot approve your own remedy submission' 
    });
  }
  next();
};
```

---

## 4. FRONTEND FLOW & UI INTEGRATION

### Architecture: Conditional Rendering Based on `user.role`

#### **Page Integration Points:**

**Wellness Page** (Where remedy feature lives):
- Existing UI stays unchanged
- Add new section: "Health Remedies Community"
  - **For Patients:** Show "Submit Remedy" button + "My Submissions" list
  - **For Doctors:** Show above + "Pending Reviews" panel

**Flow Diagram:**
```
┌─────────────────────────────────────────────┐
│           Wellness Page                      │
├─────────────────────────────────────────────┤
│  [Existing Wellness Content]                │
│  - Diet Advice                              │
│  - Exercise Routines                        │
│  - Mental Health Tips                       │
├─────────────────────────────────────────────┤
│  ┌─ REMEDIES SECTION ─────────────────────┐ │
│  │                                        │ │
│  │  [Submit Remedy Button] (All roles)   │ │
│  │                                        │ │
│  │  ┌─ MY SUBMISSIONS (Patient view)─────┐│ │
│  │  │ Disease | Status | Actions        ││ │
│  │  │                                   ││ │
│  │  └────────────────────────────────────┘│ │
│  │                                        │ │
│  │  ┌─ DOCTOR REVIEW PANEL (Doctor only)┐│ │
│  │  │ ⚠️ Pending Reviews: 5              ││ │
│  │  │                                   ││ │
│  │  │ [Review Card 1]                  ││ │
│  │  │ [Review Card 2]                  ││ │
│  │  │ ...                              ││ │
│  │  │ [Load More]                      ││ │
│  │  └────────────────────────────────────┘│ │
│  │                                        │ │
│  │  ┌─ PUBLIC APPROVED REMEDIES ────────┐│ │
│  │  │ Disease | Verified by | Actions  ││ │
│  │  │                                   ││ │
│  │  └────────────────────────────────────┘│ │
│  │                                        │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

---

## 5. FRONTEND COMPONENTS

### Component Structure

```
src/components/
├── RemediSubmissionModal.jsx
│   ├─ Disease input
│   ├─ Symptoms multi-select
│   ├─ Remedy textarea
│   ├─ Image upload
│   └─ Submit button
├── MyRemediSubmissions.jsx (Patient view)
│   ├─ List of user's remedies
│   ├─ Status badges
│   ├─ Edit/Delete buttons
│   └─ View details
├── DoctorReviewPanel.jsx (Doctor only)
│   ├─ Pending count
│   ├─ Filter controls
│   └─ Review cards list
├── RemediReviewCard.jsx (Doctor only)
│   ├─ Submission details
│   ├─ Approve button
│   ├─ Reject button
│   ├─ Edit notes input
│   └─ Validation icons
└── PublicApprovedRemedies.jsx (All users)
    ├─ Search/filter
    ├─ Disease list
    ├─ Verified badge
    └─ Helpful count
```

### Key Component: RemediReviewCard.jsx (Doctor View)

```jsx
import React, { useState } from 'react';
import { Check, X, Edit2, Clock, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

const RemediReviewCard = ({ remedy, onApproved, onRejected }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleApprove = async () => {
    if (!editNotes.trim()) {
      setError('Please add medical clarity notes');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post(`/api/remedies/${remedy._id}/approve`, {
        notes: editNotes
      });
      onApproved(response.data.remedy);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (rejectionReason.trim().length < 10) {
      setError('Rejection reason must be at least 10 characters');
      return;
    }
    
    setLoading(true);
    try {
      const response = await api.post(`/api/remedies/${remedy._id}/reject`, {
        rejectionReason
      });
      onRejected(response.data.remedy);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="remedy-review-card">
      <div className="card-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="header-left">
          <div className="disease-badge">{remedy.disease}</div>
          <div className="symptoms-preview">
            {remedy.symptoms.slice(0, 2).join(', ')}
            {remedy.symptoms.length > 2 && ` +${remedy.symptoms.length - 2}`}
          </div>
        </div>
        <div className="header-right">
          <span className="submitted-by">
            by {remedy.submittedBy.name}
          </span>
          <span className="time-ago">
            <Clock size={14} /> {getTimeAgo(remedy.createdAt)}
          </span>
        </div>
      </div>

      {isExpanded && (
        <div className="card-body">
          <div className="remedy-content">
            <h4>Submitted Remedy:</h4>
            <p>{remedy.remedies}</p>
          </div>

          {remedy.image && (
            <div className="remedy-image">
              <img src={remedy.image.url} alt={remedy.disease} />
            </div>
          )}

          <div className="doctor-actions">
            {!showRejectForm ? (
              <>
                <div className="approve-section">
                  <h5>Medical Clarity Notes (Optional)</h5>
                  <textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add medical clarity, corrections, or improvements..."
                    rows={4}
                    disabled={loading}
                  />
                  <button
                    className="btn btn-approve"
                    onClick={handleApprove}
                    disabled={loading}
                  >
                    <Check size={16} /> Approve & Publish
                  </button>
                </div>

                <div className="reject-section">
                  <button
                    className="btn btn-reject"
                    onClick={() => setShowRejectForm(true)}
                    disabled={loading}
                  >
                    <X size={16} /> Reject
                  </button>
                </div>
              </>
            ) : (
              <div className="reject-form">
                <h5>Rejection Reason</h5>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this remedy cannot be approved (min 10 characters)..."
                  rows={4}
                  disabled={loading}
                />
                <div className="form-actions">
                  <button
                    className="btn btn-confirm"
                    onClick={handleReject}
                    disabled={loading || rejectionReason.trim().length < 10}
                  >
                    Confirm Rejection
                  </button>
                  <button
                    className="btn btn-cancel"
                    onClick={() => setShowRejectForm(false)}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="error-message">
              <AlertCircle size={16} /> {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RemediReviewCard;
```

### Key Component: DoctorReviewPanel.jsx

```jsx
import React, { useState, useEffect } from 'react';
import { AlertCircle, Filter, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import RemediReviewCard from './RemediReviewCard';

const DoctorReviewPanel = ({ user }) => {
  const [remedies, setRemedies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPendingRemedies();
  }, [filter, page]);

  const fetchPendingRemedies = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/remedies/pending', {
        params: { page, limit: 10, filter }
      });
      setRemedies(response.data.remedies);
      setTotal(response.data.total);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load remedies');
    } finally {
      setLoading(false);
    }
  };

  const handleApproved = (updatedRemedy) => {
    setRemedies(remedies.filter(r => r._id !== updatedRemedy._id));
  };

  const handleRejected = (updatedRemedy) => {
    setRemedies(remedies.filter(r => r._id !== updatedRemedy._id));
  };

  if (!user || user.role !== 'doctor') return null;

  return (
    <div className="doctor-review-panel">
      <div className="panel-header">
        <div className="header-content">
          <AlertCircle size={20} className="warning-icon" />
          <h3>Doctor Review Panel</h3>
          <span className="badge-count">{total}</span>
        </div>
        <button
          className="btn-refresh"
          onClick={fetchPendingRemedies}
          disabled={loading}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && (
        <div className="error-alert">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {total === 0 && !loading && (
        <div className="no-pending">
          <p>✓ All remedies reviewed! No pending submissions.</p>
        </div>
      )}

      {loading && remedies.length === 0 && (
        <div className="loading-spinner">Loading pending remedies...</div>
      )}

      <div className="remedies-list">
        {remedies.map((remedy) => (
          <RemediReviewCard
            key={remedy._id}
            remedy={remedy}
            onApproved={handleApproved}
            onRejected={handleRejected}
          />
        ))}
      </div>

      {total > 10 && (
        <div className="pagination">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <span>{page} of {Math.ceil(total / 10)}</span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= Math.ceil(total / 10)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default DoctorReviewPanel;
```

---

## 6. EDGE CASES & VALIDATIONS

### Frontend Validations

1. **Remedy Submission:**
   - Disease: Required, 2-50 characters
   - Symptoms: At least 1, max 10
   - Remedies: Required, min 20 characters, max 5000
   - Image: Optional, < 5MB, image/* only

2. **Doctor Approval:**
   - Cannot approve own submissions
   - Edit notes optional but if provided, min 5 chars
   - Cannot approve REJECTED remedies

3. **Doctor Rejection:**
   - Reason required, min 10 characters, max 500
   - Cannot reject already APPROVED
   - Rejection is final (cannot undo)

### Backend Validations

```javascript
// Remedy.js - Schema validation
const remedySchema = new mongoose.Schema({
  disease: {
    type: String,
    required: [true, 'Disease is required'],
    minlength: [2, 'Disease must be at least 2 characters'],
    maxlength: [50, 'Disease must not exceed 50 characters'],
    trim: true
  },
  symptoms: {
    type: [String],
    required: [true, 'At least one symptom is required'],
    validate: {
      validator: (v) => v.length > 0 && v.length <= 10,
      message: 'Between 1 and 10 symptoms required'
    }
  },
  remedies: {
    type: String,
    required: [true, 'Remedy description is required'],
    minlength: [20, 'Remedy must be at least 20 characters'],
    maxlength: [5000, 'Remedy must not exceed 5000 characters']
  },
  rejectionReason: {
    type: String,
    minlength: [10, 'Reason must be at least 10 characters'],
    maxlength: [500, 'Reason must not exceed 500 characters']
  }
});

// Status transitions validation
remedySchema.pre('save', function(next) {
  if (this.isModified('status')) {
    // PENDING -> APPROVED: OK
    if (this.status === 'APPROVED' && this.constructor.status !== 'APPROVED') {
      if (!this.verifiedBy) {
        return next(new Error('Verification required for approval'));
      }
    }
    // PENDING -> REJECTED: OK
    if (this.status === 'REJECTED' && !this.rejectionReason) {
      return next(new Error('Rejection reason required'));
    }
    // Cannot change APPROVED status
    if (this.constructor.status === 'APPROVED') {
      return next(new Error('Cannot modify approved remedies'));
    }
  }
  next();
});
```

### Business Logic Validations

```javascript
// In remedy controller
export const approveRemedy = async (req, res) => {
  try {
    const remedy = await Remedy.findById(req.params.id);
    
    // Validation 1: Remedy must exist
    if (!remedy) {
      return res.status(404).json({ error: 'Remedy not found' });
    }
    
    // Validation 2: Must be PENDING
    if (remedy.status !== 'PENDING') {
      return res.status(400).json({ 
        error: `Cannot approve ${remedy.status.toLowerCase()} remedy` 
      });
    }
    
    // Validation 3: Cannot approve own submission
    if (remedy.submittedBy.userId.toString() === req.user._id.toString()) {
      return res.status(403).json({ 
        error: 'You cannot approve your own remedy submission' 
      });
    }
    
    // Validation 4: Doctor must have valid specialization
    if (!req.user.specialization) {
      return res.status(400).json({ 
        error: 'Please complete your doctor profile with specialization' 
      });
    }
    
    // Proceed with approval
    remedy.status = 'APPROVED';
    remedy.verifiedBy = {
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email,
      specialization: req.user.specialization
    };
    remedy.verifiedAt = new Date();
    
    if (req.body.notes) {
      remedy.remedies = req.body.notes + '\n\n--- Original ---\n' + remedy.remedies;
    }
    
    await remedy.save();
    res.json({ success: true, remedy });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
```

---

## 7. ROLE-BASED RENDERING LOGIC

### In React Components

```jsx
// Example: Conditional rendering in Wellness page
import { useAuth } from '../context/AuthContext';

export const WellnessRemediesSection = () => {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const isPatient = user?.role === 'user' || user?.role === 'patient';

  return (
    <section className="remedies-section">
      <h2>Health Remedies Community</h2>
      
      {/* Available to all authenticated users */}
      {user && (
        <RemediSubmissionModal user={user} />
      )}
      
      {/* Patient-specific view */}
      {isPatient && (
        <MyRemediSubmissions />
      )}
      
      {/* Doctor-specific view */}
      {isDoctor && (
        <DoctorReviewPanel user={user} />
      )}
      
      {/* Available to all (approved remedies only) */}
      <PublicApprovedRemedies />
    </section>
  );
};
```

### Conditional UI Elements

```jsx
// Render doctor button only for doctors
{isDoctor && (
  <button className="btn-doctor-action">
    {actionLabel}
  </button>
)}

// Show status badge with different colors
const getStatusBadgeColor = (status) => {
  switch (status) {
    case 'APPROVED': return 'green';
    case 'REJECTED': return 'red';
    case 'PENDING': return 'yellow';
    default: return 'gray';
  }
};

// Show verified badge only for approved remedies
{remedy.status === 'APPROVED' && (
  <div className="verified-badge">
    <CheckCircle size={16} />
    Verified by Dr. {remedy.verifiedBy.name}
    <span className="date">{formatDate(remedy.verifiedAt)}</span>
  </div>
)}
```

---

## 8. IMPLEMENTATION CHECKLIST

### Database
- [ ] Create Remedy model/collection
- [ ] Update User model with doctor specialization
- [ ] Create indexes on status, submittedBy.userId, verifiedBy.userId

### Backend APIs
- [ ] POST /api/remedies/submit
- [ ] GET /api/remedies/pending (doctor only)
- [ ] POST /api/remedies/:id/approve (doctor only)
- [ ] POST /api/remedies/:id/reject (doctor only)
- [ ] GET /api/remedies/public
- [ ] PUT /api/remedies/:id (edit own pending)
- [ ] DELETE /api/remedies/:id (delete own pending)
- [ ] POST /api/remedies/:id/helpful

### Middleware
- [ ] doctorOnly.js
- [ ] ownerOrDoctor.js
- [ ] cannotApproveOwn.js
- [ ] Update protect.js for role checking

### Frontend Components
- [ ] RemediSubmissionModal.jsx
- [ ] MyRemediSubmissions.jsx
- [ ] DoctorReviewPanel.jsx
- [ ] RemediReviewCard.jsx
- [ ] PublicApprovedRemedies.jsx

### Frontend Pages
- [ ] Update Wellness.js with remedies section
- [ ] Add conditional rendering for doctor controls

### Testing
- [ ] Patient can submit remedy
- [ ] Doctor cannot see patient submissions until PENDING
- [ ] Doctor cannot approve own remedy
- [ ] Rejection requires reason
- [ ] Only APPROVED remedies visible publicly
- [ ] Verified badge shows correctly

---

## 9. DEPLOYMENT NOTES

### Environment Variables
```
MONGODB_URI=
JWT_SECRET=<generate-a-long-random-secret>
CLOUDINARY_API_KEY= (for image uploads)
CLOUDINARY_API_SECRET=
NODE_ENV=production
```

### Database Indexes (for performance)
```javascript
db.remedies.createIndex({ status: 1 });
db.remedies.createIndex({ "submittedBy.userId": 1 });
db.remedies.createIndex({ "verifiedBy.userId": 1 });
db.remedies.createIndex({ createdAt: -1 });
db.remedies.createIndex({ disease: 1, status: 1 });
```

### Security Considerations
1. **Image Upload:** Validate MIME types, scan for malware
2. **SQL Injection:** Use parameterized queries (Mongoose does this by default)
3. **Role Spoofing:** Verify role from JWT token, never trust client role
4. **Privilege Escalation:** Check authorization on every endpoint
5. **Rate Limiting:** Add rate limiter for submissions (prevent spam)

---

## 10. FUTURE ENHANCEMENTS

1. **AI Similarity Check:** Auto-flag similar remedies before doctor review
2. **Specialty Routing:** Route remedies to matching specialty doctors first
3. **Comments:** Doctors can add private notes, patients get final summary
4. **Audit Log:** Complete history of all status changes
5. **Analytics:** Track approval rate, doctor workload, popular diseases
6. **Notifications:** Email when remedy approved/rejected
7. **Search:** Full-text search on disease + symptoms
8. **Translation:** Auto-translate between Tamil and English

---

**This design ensures:**
✅ Doctors and patients use the SAME UI (no separate dashboards)  
✅ Role-based conditional rendering (clean separation)  
✅ Production-ready validations  
✅ Healthcare-safe workflow  
✅ Scalable architecture  
✅ Complete audit trail  

