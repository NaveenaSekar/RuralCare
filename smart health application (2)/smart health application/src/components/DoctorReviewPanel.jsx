import React, { useState, useEffect } from 'react';
import { AlertCircle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../services/api';
import RemediReviewCard from './RemediReviewCard';
import './DoctorReviewPanel.css';

const DoctorReviewPanel = ({ user }) => {
  const [remedies, setRemedies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    fetchPendingRemedies();
  }, [filter, page]);

  const fetchPendingRemedies = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/remedies/pending', {
        params: { page, limit: 10, filter: filter !== 'all' ? filter : '' }
      });
      setRemedies(response.data.remedies);
      setTotal(response.data.total);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load pending remedies');
    } finally {
      setLoading(false);
    }
  };

  const handleApproved = (updatedRemedy) => {
    setRemedies(remedies.filter(r => r._id !== updatedRemedy._id));
    setTotal(total - 1);
  };

  const handleRejected = (updatedRemedy) => {
    setRemedies(remedies.filter(r => r._id !== updatedRemedy._id));
    setTotal(total - 1);
  };

  // Don't show panel if not a doctor
  if (!user || user.role !== 'doctor') {
    return null;
  }

  return (
    <div className="doctor-review-panel">
      <div className="panel-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="header-left">
          <AlertCircle size={20} className="warning-icon" />
          <div className="header-info">
            <h3>Doctor Review Panel</h3>
            <span className="badge-count">{total} Pending</span>
          </div>
        </div>
        <div className="header-right">
          <button
            className="btn-refresh"
            onClick={(e) => {
              e.stopPropagation();
              fetchPendingRemedies();
            }}
            disabled={loading}
            title="Refresh pending remedies"
          >
            <RefreshCw size={18} className={loading ? 'spinning' : ''} />
          </button>
          <button
            className="btn-expand"
            aria-label={isExpanded ? 'Collapse panel' : 'Expand panel'}
          >
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* Filter Controls */}
          <div className="panel-filters">
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              disabled={loading}
            >
              <option value="all">All Diseases</option>
              <option value="cold">Common Cold</option>
              <option value="fever">Fever</option>
              <option value="cough">Cough</option>
              <option value="flu">Flu</option>
              <option value="headache">Headache</option>
              <option value="allergies">Allergies</option>
            </select>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="error-alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* No Pending Message */}
          {total === 0 && !loading && (
            <div className="no-pending">
              <div className="no-pending-icon">✓</div>
              <h4>All Caught Up!</h4>
              <p>All remedies have been reviewed. No pending submissions.</p>
            </div>
          )}

          {/* Loading State */}
          {loading && remedies.length === 0 && (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Loading pending remedies...</p>
            </div>
          )}

          {/* Remedies List */}
          {remedies.length > 0 && (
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
          )}

          {/* Pagination */}
          {total > 10 && remedies.length > 0 && (
            <div className="pagination">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1 || loading}
              >
                ← Previous
              </button>
              <span className="page-info">
                Page {page} of {Math.ceil(total / 10)}
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= Math.ceil(total / 10) || loading}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DoctorReviewPanel;
