import React, { useState, useEffect } from 'react';
import { Heart, ThumbsUp, Calendar, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './PublicApprovedRemedies.css';

const PublicApprovedRemedies = () => {
  const { user } = useAuth();
  const [remedies, setRemedies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchApprovedRemedies();
  }, [page, search]);

  const fetchApprovedRemedies = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/remedies/public', {
        params: {
          page,
          limit: 12,
          search: search || undefined
        }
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

  const handleMarkHelpful = async (remedyId, isCurrentlyMarked) => {
    if (!user) {
      alert('Please log in to mark remedies as helpful');
      return;
    }

    try {
      const response = await api.post(`/api/remedies/${remedyId}/helpful`);
      
      // Update remedy in state
      setRemedies(remedies.map(r =>
        r._id === remedyId
          ? {
              ...r,
              helpfulCount: response.data.helpfulCount,
              isMarkedHelpful: response.data.isMarkedHelpful
            }
          : r
      ));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update');
    }
  };

  return (
    <div className="public-remedies-section">
      <div className="section-header">
        <div>
          <h2>Verified Health Remedies</h2>
          <p className="section-subtitle">
            Approved by medical professionals • {total} remedies available
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="search-container">
        <input
          type="text"
          placeholder="Search remedies by disease or symptom..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="search-input"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="error-message">
          <p>{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && remedies.length === 0 && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading verified remedies...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && remedies.length === 0 && (
        <div className="empty-state">
          <p>No remedies found. Check back soon!</p>
        </div>
      )}

      {/* Remedies Grid */}
      {remedies.length > 0 && (
        <div className="remedies-grid">
          {remedies.map((remedy) => (
            <div key={remedy._id} className="remedy-card">
              {/* Image */}
              {remedy.image?.url && (
                <div className="remedy-image">
                  <img src={remedy.image.url} alt={remedy.disease} />
                </div>
              )}

              {/* Content */}
              <div className="remedy-content">
                <div className="disease-badge">{remedy.disease}</div>

                {/* Symptoms */}
                <div className="symptoms-list">
                  {remedy.symptoms.slice(0, 3).map((symptom, idx) => (
                    <span key={idx} className="symptom-tag">{symptom}</span>
                  ))}
                  {remedy.symptoms.length > 3 && (
                    <span className="symptom-tag more">
                      +{remedy.symptoms.length - 3} more
                    </span>
                  )}
                </div>

                {/* Description Preview */}
                <p className="remedy-preview">
                  {remedy.remedies.substring(0, 120)}...
                </p>

                {/* Verified Badge */}
                <div className="verified-info">
                  <CheckCircle size={16} />
                  <span>
                    Verified by Dr. {remedy.verifiedBy?.name}
                  </span>
                </div>

                {/* Date */}
                <div className="verified-date">
                  <Calendar size={14} />
                  <span>
                    {new Date(remedy.verifiedAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Actions */}
                <div className="remedy-actions">
                  <button
                    className={`btn-helpful ${remedy.isMarkedHelpful ? 'marked' : ''}`}
                    onClick={() => handleMarkHelpful(remedy._id, remedy.isMarkedHelpful)}
                    title="Mark as helpful"
                  >
                    <ThumbsUp size={16} />
                    <span>{remedy.helpfulCount}</span>
                  </button>

                  <button
                    className="btn-view"
                    onClick={() => {
                      // TODO: Open remedy detail modal/page
                      alert(`View remedy: ${remedy.disease}`);
                    }}
                  >
                    Read Full Remedy
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 12 && remedies.length > 0 && (
        <div className="pagination-container">
          <button
            className="btn-pagination"
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1 || loading}
          >
            ← Previous
          </button>
          <span className="page-indicator">
            Page {page} of {Math.ceil(total / 12)}
          </span>
          <button
            className="btn-pagination"
            onClick={() => setPage(page + 1)}
            disabled={page >= Math.ceil(total / 12) || loading}
          >
            Next →
          </button>
        </div>
      )}

      {/* Info Box */}
      <div className="info-banner">
        <h4>ℹ️ How This Works</h4>
        <ul>
          <li>All remedies are reviewed and approved by qualified doctors</li>
          <li>Only approved remedies are visible to ensure quality and safety</li>
          <li>Mark helpful remedies to help others find the best solutions</li>
          <li>Share your own remedy for doctor review - it may help thousands</li>
        </ul>
      </div>
    </div>
  );
};

export default PublicApprovedRemedies;
