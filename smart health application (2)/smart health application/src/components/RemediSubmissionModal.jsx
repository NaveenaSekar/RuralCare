import React, { useState } from 'react';
import { X, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import './RemediSubmissionModal.css';

const RemediSubmissionModal = ({ isOpen, onClose, onSubmitted }) => {
  const [formData, setFormData] = useState({
    disease: '',
    symptoms: [],
    remedies: '',
    image: null
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [preview, setPreview] = useState(null);

  // Common disease categories
  const commonDiseases = [
    'Common Cold',
    'Fever',
    'Cough',
    'Flu',
    'Headache',
    'Allergies',
    'Digestive Issues',
    'Skin Conditions',
    'Joint Pain',
    'Asthma'
  ];

  // Common symptoms
  const commonSymptoms = [
    'Cough',
    'Fever',
    'Sore Throat',
    'Runny Nose',
    'Headache',
    'Fatigue',
    'Body Aches',
    'Sneezing',
    'Chills',
    'Congestion'
  ];

  const handleDiseaseSelect = (e) => {
    setFormData({ ...formData, disease: e.target.value });
    setError('');
  };

  const handleSymptomToggle = (symptom) => {
    const updated = formData.symptoms.includes(symptom)
      ? formData.symptoms.filter(s => s !== symptom)
      : [...formData.symptoms, symptom];

    if (updated.length <= 10) {
      setFormData({ ...formData, symptoms: updated });
      setError('');
    }
  };

  const handleRemedyChange = (e) => {
    const value = e.target.value;
    if (value.length <= 5000) {
      setFormData({ ...formData, remedies: value });
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validation
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be less than 5MB');
      return;
    }

    setFormData({ ...formData, image: file });

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    // Validation
    if (!formData.disease.trim()) {
      setError('Please select or enter a disease');
      return;
    }

    if (formData.disease.trim().length < 2 || formData.disease.trim().length > 50) {
      setError('Disease must be 2-50 characters');
      return;
    }

    if (formData.symptoms.length === 0) {
      setError('Please select at least one symptom');
      return;
    }

    if (!formData.remedies.trim()) {
      setError('Please enter remedy description');
      return;
    }

    if (formData.remedies.trim().length < 20) {
      setError('Remedy must be at least 20 characters');
      return;
    }

    setLoading(true);

    try {
      const submitFormData = new FormData();
      submitFormData.append('disease', formData.disease.trim());
      submitFormData.append('symptoms', JSON.stringify(formData.symptoms));
      submitFormData.append('remedies', formData.remedies.trim());

      if (formData.image) {
        submitFormData.append('image', formData.image);
      }

      const response = await api.post('/api/remedies/submit', submitFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess(true);
      setFormData({
        disease: '',
        symptoms: [],
        remedies: '',
        image: null
      });
      setPreview(null);

      if (onSubmitted) {
        onSubmitted(response.data.remedy);
      }

      // Close modal after 2 seconds
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit remedy');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Share a Health Remedy</h2>
          <button className="btn-close" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        {success ? (
          <div className="success-message">
            <CheckCircle size={48} className="success-icon" />
            <h3>Remedy Submitted!</h3>
            <p>Your remedy has been submitted for doctor review.</p>
            <p className="status">Status: <strong>Pending Review</strong></p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="remedy-form">
            {/* Disease Input */}
            <div className="form-group">
              <label>Disease / Condition *</label>
              <input
                type="text"
                placeholder="e.g., Common Cold, Fever, Cough"
                value={formData.disease}
                onChange={handleDiseaseSelect}
                maxLength="50"
              />
              <div className="disease-suggestions">
                {commonDiseases.map((disease) => (
                  <button
                    key={disease}
                    type="button"
                    className="suggestion-btn"
                    onClick={() => setFormData({ ...formData, disease })}
                  >
                    {disease}
                  </button>
                ))}
              </div>
              <small>{formData.disease.length}/50 characters</small>
            </div>

            {/* Symptoms Selection */}
            <div className="form-group">
              <label>Symptoms * ({formData.symptoms.length}/10)</label>
              <div className="symptoms-grid">
                {commonSymptoms.map((symptom) => (
                  <label key={symptom} className="symptom-checkbox">
                    <input
                      type="checkbox"
                      checked={formData.symptoms.includes(symptom)}
                      onChange={() => handleSymptomToggle(symptom)}
                      disabled={
                        formData.symptoms.length >= 10 &&
                        !formData.symptoms.includes(symptom)
                      }
                    />
                    <span>{symptom}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Remedy Description */}
            <div className="form-group">
              <label>Remedy Description *</label>
              <textarea
                placeholder="Describe the remedy, treatment, or tip. Include ingredients, instructions, dosage (if applicable), and any precautions..."
                value={formData.remedies}
                onChange={handleRemedyChange}
                rows="6"
              />
              <small>
                {formData.remedies.length}/5000 characters
                {formData.remedies.trim().length < 20 && (
                  <span className="warning"> (minimum 20 required)</span>
                )}
              </small>
            </div>

            {/* Image Upload */}
            <div className="form-group">
              <label>Image (Optional)</label>
              <div className="image-upload">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  id="image-input"
                />
                <label htmlFor="image-input" className="upload-area">
                  <Upload size={32} />
                  <span>Click to upload or drag and drop</span>
                  <small>PNG, JPG, GIF up to 5MB</small>
                </label>
              </div>

              {preview && (
                <div className="image-preview">
                  <img src={preview} alt="Preview" />
                  <button
                    type="button"
                    className="btn-remove-image"
                    onClick={() => {
                      setFormData({ ...formData, image: null });
                      setPreview(null);
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="error-alert">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {/* Form Actions */}
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit for Review'}
              </button>
            </div>

            {/* Info */}
            <div className="info-box">
              <p>
                <strong>Note:</strong> Your remedy will be reviewed by doctors before publication.
                Only approved remedies will be visible to other users.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RemediSubmissionModal;
