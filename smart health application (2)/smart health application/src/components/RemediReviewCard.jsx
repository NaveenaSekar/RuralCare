import React, { useState } from 'react';
import { Check, X, ChevronDown, ChevronUp, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import './RemediReviewCard.css';

const getTimeAgo = (date) => {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'just now';
};

const RemediReviewCard = ({ remedy, onApproved, onRejected }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleApprove = async () => {
    if (!editNotes.trim()) {
      setError('Please add medical clarity notes before approving');
      return;
    }

    if (editNotes.trim().length < 5) {
      setError('Notes must be at least 5 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.post(`/api/remedies/${remedy._id}/approve`, {
        notes: editNotes
      });
      setSuccess('✓ Remedy approved and published');
      setTimeout(() => {
        onApproved(response.data.remedy);
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve remedy');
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
    setError('');

    try {
      const response = await api.post(`/api/remedies/${remedy._id}/reject`, {
        rejectionReason
      });
      setSuccess('✓ Remedy rejected');
      setTimeout(() => {
        onRejected(response.data.remedy);
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject remedy');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`remedy-review-card ${isExpanded ? 'expanded' : ''}`}>
      {/* Card Header - Always Visible */}
      <div
        className="card-header"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="header-left">
          <div className="disease-badge">{remedy.disease}</div>
          <div className="symptoms-preview">
            {remedy.symptoms.slice(0, 2).join(', ')}
            {remedy.symptoms.length > 2 && ` +${remedy.symptoms.length - 2} more`}
          </div>
        </div>
        <div className="header-right">
          <div className="submitter-info">
            <span className="submitted-by">by {remedy.submittedBy.name}</span>
            <span className="time-ago">{getTimeAgo(remedy.createdAt)}</span>
          </div>
          <button className="btn-toggle" aria-label="Toggle details">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
      </div>

      {/* Card Body - Expandable */}
      {isExpanded && (
        <div className="card-body">
          {/* Remedy Content */}
          <div className="section remedy-section">
            <h4>Submitted Remedy</h4>
            <p className="remedy-text">{remedy.remedies}</p>
          </div>

          {/* Image Display */}
          {remedy.image && (
            <div className="section image-section">
              <img src={remedy.image.url} alt={remedy.disease} />
            </div>
          )}

          {/* Submission Details */}
          <div className="section details-section">
            <div className="detail-item">
              <span className="detail-label">Submitted by:</span>
              <span className="detail-value">{remedy.submittedBy.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Email:</span>
              <span className="detail-value">{remedy.submittedBy.email}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date:</span>
              <span className="detail-value">
                {new Date(remedy.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* Doctor Actions */}
          {!showRejectForm ? (
            <div className="doctor-actions">
              {/* Approve Section */}
              <div className="action-section approve-section">
                <div className="section-header">
                  <h5>Review & Publish</h5>
                  <p className="section-hint">Add medical clarity notes (optional)</p>
                </div>
                <textarea
                  value={editNotes}
                  onChange={(e) => {
                    setEditNotes(e.target.value);
                    setError('');
                  }}
                  placeholder="Add medical clarifications, corrections, or improvements to the remedy..."
                  rows={4}
                  disabled={loading}
                  maxLength={1000}
                />
                <small className="char-count">
                  {editNotes.length}/1000 characters
                  {editNotes.trim().length < 5 && (
                    <span className="warning"> (minimum 5 required)</span>
                  )}
                </small>
                <button
                  className="btn btn-approve"
                  onClick={handleApprove}
                  disabled={loading || editNotes.trim().length < 5}
                >
                  <Check size={16} /> Approve & Publish
                </button>
              </div>

              {/* Reject Section */}
              <div className="action-section reject-section">
                <h5>Or Reject Submission</h5>
                <button
                  className="btn btn-reject"
                  onClick={() => {
                    setShowRejectForm(true);
                    setError('');
                  }}
                  disabled={loading}
                >
                  <X size={16} /> Reject
                </button>
              </div>
            </div>
          ) : (
            /* Rejection Form */
            <div className="section reject-form">
              <h5>Rejection Reason</h5>
              <p className="section-hint">
                Explain why this remedy cannot be approved. This will be sent to the submitter.
              </p>
              <textarea
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  setError('');
                }}
                placeholder="Be specific about why the remedy doesn't meet our standards. Suggest improvements if possible..."
                rows={4}
                disabled={loading}
                maxLength={500}
              />
              <small className="char-count">
                {rejectionReason.length}/500 characters
                {rejectionReason.trim().length < 10 && (
                  <span className="warning"> (minimum 10 required)</span>
                )}
              </small>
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
                  onClick={() => {
                    setShowRejectForm(false);
                    setRejectionReason('');
                    setError('');
                  }}
                  disabled={loading}
                >
                  Keep Reviewing
                </button>
              </div>
            </div>
          )}

          {/* Status Messages */}
          {error && (
            <div className="message error-message">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="message success-message">
              <CheckCircle size={18} />
              <span>{success}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RemediReviewCard;
